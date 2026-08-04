// lib/export/excel.ts
// Client-side Excel generation using SheetJS (xlsx)
// Install: npm install xlsx

import * as XLSX from 'xlsx'
import type { Parcelle, Rucher, Elevage } from '@/types'

interface ExportData {
  parcelles: Parcelle[]
  ruchers:   Rucher[]
  elevage:   Elevage[]
  userName?: string
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-DZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// ─── Sheet builders ───────────────────────────────────────────────────────────
function buildResumeSheet(data: ExportData): XLSX.WorkSheet {
  const totalSuperficie = data.parcelles.reduce((s, p) => s + (p.superficie || 0), 0)
  const totalRuches     = data.ruchers.reduce((s, r) => s + r.nombre_ruches, 0)
  const totalTetes      = data.elevage.reduce((s, e) => s + e.nombre_tetes, 0)

  const rows = [
    ['FilahaDzair — Rapport d\'exploitation agricole'],
    [`Généré le ${new Date().toLocaleDateString('fr-DZ')}`, '', '', `Utilisateur: ${data.userName || '—'}`],
    [],
    ['INDICATEUR', 'VALEUR', 'UNITÉ'],
    ['Nombre de parcelles',          data.parcelles.length,     'parcelles'],
    ['Superficie totale',            +totalSuperficie.toFixed(2), 'hectares'],
    ['Superficie moyenne',           +(totalSuperficie / Math.max(data.parcelles.length, 1)).toFixed(2), 'ha/parcelle'],
    ['Nombre de ruchers',            data.ruchers.length,       'ruchers'],
    ['Total ruches',                 totalRuches,                'ruches'],
    ['Ruchers transhumants',         data.ruchers.filter(r => r.transhumance).length, 'ruchers'],
    ['Nombre d\'élevages',           data.elevage.length,       'élevages'],
    ['Total têtes de bétail',        totalTetes,                 'têtes'],
    ['Superficie pâturage totale',   +data.elevage.reduce((s, e) => s + (e.superficie_paturage || 0), 0).toFixed(2), 'hectares'],
  ]

  const ws = XLSX.utils.aoa_to_sheet(rows)

  // Column widths
  ws['!cols'] = [{ wch: 35 }, { wch: 14 }, { wch: 16 }, { wch: 24 }]

  // Merge title cell
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
  ]

  return ws
}

function buildParcellesSheet(data: ExportData): XLSX.WorkSheet {
  const headers = ['Nom', 'Propriétaire', 'Type', 'Culture principale', 'Superficie (ha)', 'Wilaya', 'Commune', 'Notes', 'Date création']
  const rows = data.parcelles.map(p => [
    p.nom,
    p.proprietaire,
    p.type,
    p.culture_principale || '—',
    p.superficie,
    p.wilaya,
    p.commune,
    p.notes || '',
    formatDate(p.created_at),
  ])

  // Total row
  const totalSup = data.parcelles.reduce((s, p) => s + (p.superficie || 0), 0)
  rows.push(['TOTAL', '', '', '', +totalSup.toFixed(2), '', '', '', ''])

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 24 }, { wch: 14 }]
  return ws
}

function buildRuchersSheet(data: ExportData): XLSX.WorkSheet {
  const headers = ['Nom du rucher', 'Propriétaire', 'Nb ruches', 'Type ruche', 'Type de miel', 'Transhumance', 'Wilaya', 'Commune', 'Date création']
  const rows = data.ruchers.map(r => [
    r.nom,
    r.proprietaire,
    r.nombre_ruches,
    r.type_ruche || '—',
    r.type_miel  || '—',
    r.transhumance ? 'Oui' : 'Non',
    r.wilaya,
    r.commune,
    formatDate(r.created_at),
  ])

  const totalRuches = data.ruchers.reduce((s, r) => s + r.nombre_ruches, 0)
  rows.push(['TOTAL', '', totalRuches, '', '', '', '', '', ''])

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 10 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 14 }]
  return ws
}

function buildElevageSheet(data: ExportData): XLSX.WorkSheet {
  const headers = ['Nom', 'Propriétaire', 'Type', 'Race', 'Nb têtes', 'Pâturage (ha)', 'Wilaya', 'Commune', 'Date création']
  const rows = data.elevage.map(e => [
    e.nom,
    e.proprietaire,
    e.type,
    e.race || '—',
    e.nombre_tetes,
    e.superficie_paturage || 0,
    e.wilaya,
    e.commune,
    formatDate(e.created_at),
  ])

  const totalTetes    = data.elevage.reduce((s, e) => s + e.nombre_tetes, 0)
  const totalPaturage = data.elevage.reduce((s, e) => s + (e.superficie_paturage || 0), 0)
  rows.push(['TOTAL', '', '', '', totalTetes, +totalPaturage.toFixed(2), '', '', ''])

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = [{ wch: 22 }, { wch: 18 }, { wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 14 }]
  return ws
}

// ─── Main export function ─────────────────────────────────────────────────────
export function exportToExcel(data: ExportData) {
  const wb = XLSX.utils.book_new()

  XLSX.utils.book_append_sheet(wb, buildResumeSheet(data),     '📊 Résumé')
  XLSX.utils.book_append_sheet(wb, buildParcellesSheet(data),  '🌾 Parcelles')
  XLSX.utils.book_append_sheet(wb, buildRuchersSheet(data),    '🐝 Apiculture')
  XLSX.utils.book_append_sheet(wb, buildElevageSheet(data),    '🐄 Élevage')

  const filename = `FilahaDzair_${new Date().toISOString().split('T')[0]}.xlsx`
  XLSX.writeFile(wb, filename)
}
