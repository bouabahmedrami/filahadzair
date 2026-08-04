// lib/export/pdf.ts
import type { Parcelle, Rucher, Elevage } from '@/types'

interface ExportData {
  parcelles: Parcelle[]
  ruchers:   Rucher[]
  elevage:   Elevage[]
  userName?: string
  wilaya?:   string
}

const GREEN_DARK  = [13,  79,  42]  as [number, number, number]
const GREEN_MED   = [22, 101, 52]   as [number, number, number]
const GREEN_LIGHT = [209, 250, 229] as [number, number, number]
const YELLOW      = [254, 243, 199] as [number, number, number]
const ORANGE      = [255, 237, 213] as [number, number, number]
const GRAY_DARK   = [51,  65,  85]  as [number, number, number]
const GRAY_LIGHT  = [248, 250, 252] as [number, number, number]
const WHITE       = [255, 255, 255] as [number, number, number]

export async function exportToPDF(data: ExportData) {
  // Dynamic imports to avoid SSR issues
  const jsPDF = (await import('jspdf')).default
  const autoTable = (await import('jspdf-autotable')).default

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.width
  const dateStr = new Date().toLocaleDateString('fr-DZ', { day: '2-digit', month: 'long', year: 'numeric' })
  let y = 14

  // Header
  doc.setFillColor(...GREEN_DARK)
  doc.rect(0, 0, pageW, 30, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('FilahaDzair', pageW / 2, 13, { align: 'center' })
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(167, 243, 208)
  doc.text("Rapport d'exploitation agricole", pageW / 2, 20, { align: 'center' })
  doc.setFontSize(8)
  doc.setTextColor(110, 231, 183)
  doc.text(`Généré le ${dateStr}${data.userName ? `  •  ${data.userName}` : ''}`, pageW / 2, 26, { align: 'center' })
  y = 40

  // KPIs
  const totalSup    = data.parcelles.reduce((s, p) => s + (p.superficie || 0), 0)
  const totalRuches = data.ruchers.reduce((s, r) => s + r.nombre_ruches, 0)
  const totalTetes  = data.elevage.reduce((s, e) => s + e.nombre_tetes, 0)

  const kpis = [
    { label: 'Parcelles', value: String(data.parcelles.length), color: GREEN_LIGHT },
    { label: 'Superficie', value: `${totalSup.toFixed(1)} ha`, color: [219, 234, 254] as [number,number,number] },
    { label: 'Ruches', value: String(totalRuches), color: YELLOW },
    { label: 'Têtes bétail', value: String(totalTetes), color: ORANGE },
  ]
  const cardW = (pageW - 28 - 12) / 4
  kpis.forEach((k, i) => {
    const x = 14 + i * (cardW + 4)
    doc.setFillColor(...k.color)
    doc.roundedRect(x, y, cardW, 18, 3, 3, 'F')
    doc.setTextColor(...GREEN_DARK)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(k.value, x + cardW / 2, y + 10, { align: 'center' })
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...GRAY_DARK)
    doc.text(k.label, x + cardW / 2, y + 15.5, { align: 'center' })
  })
  y += 24

  // Parcelles
  doc.setFillColor(...GREEN_MED)
  doc.rect(14, y, pageW - 28, 8, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Parcelles Agricoles', 18, y + 5.5)
  y += 10

  autoTable(doc, {
    startY: y,
    head: [['Nom', 'Propriétaire', 'Type', 'Culture', 'Sup. (ha)', 'Wilaya']],
    body: data.parcelles.map(p => [
      p.nom, p.proprietaire, p.type, p.culture_principale || '—',
      p.superficie.toFixed(2), p.wilaya,
    ]),
    headStyles: { fillColor: GREEN_MED, textColor: WHITE, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: GRAY_DARK },
    alternateRowStyles: { fillColor: GREEN_LIGHT },
    margin: { left: 14, right: 14 },
    styles: { cellPadding: 2.5 },
  })

  y = (doc as any).lastAutoTable.finalY + 6

  // Ruchers
  if (y > 220) { doc.addPage(); y = 14 }
  doc.setFillColor(133, 77, 14)
  doc.rect(14, y, pageW - 28, 8, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Apiculture — Ruchers', 18, y + 5.5)
  y += 10

  autoTable(doc, {
    startY: y,
    head: [['Nom', 'Propriétaire', 'Nb ruches', 'Type miel', 'Transhumance', 'Wilaya']],
    body: data.ruchers.map(r => [
      r.nom, r.proprietaire, r.nombre_ruches, r.type_miel || '—',
      r.transhumance ? 'Oui' : 'Non', r.wilaya,
    ]),
    headStyles: { fillColor: [133, 77, 14], textColor: WHITE, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: GRAY_DARK },
    alternateRowStyles: { fillColor: YELLOW },
    margin: { left: 14, right: 14 },
    styles: { cellPadding: 2.5 },
  })

  y = (doc as any).lastAutoTable.finalY + 6

  // Elevage
  if (y > 220) { doc.addPage(); y = 14 }
  doc.setFillColor(124, 45, 18)
  doc.rect(14, y, pageW - 28, 8, 'F')
  doc.setTextColor(...WHITE)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('Elevage', 18, y + 5.5)
  y += 10

  autoTable(doc, {
    startY: y,
    head: [['Nom', 'Propriétaire', 'Type', 'Race', 'Têtes', 'Wilaya']],
    body: data.elevage.map(e => [
      e.nom, e.proprietaire, e.type, e.race || '—',
      e.nombre_tetes, e.wilaya,
    ]),
    headStyles: { fillColor: [124, 45, 18], textColor: WHITE, fontStyle: 'bold', fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: GRAY_DARK },
    alternateRowStyles: { fillColor: ORANGE },
    margin: { left: 14, right: 14 },
    styles: { cellPadding: 2.5 },
  })

  // Footer
  const pageH = doc.internal.pageSize.height
  doc.setFillColor(...GRAY_LIGHT)
  doc.rect(0, pageH - 10, pageW, 10, 'F')
  doc.setTextColor(148, 163, 184)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.text(`FilahaDzair — Geo Dzair Solutions  •  ${dateStr}`, pageW / 2, pageH - 3.5, { align: 'center' })

  doc.save(`FilahaDzair_${new Date().toISOString().split('T')[0]}.pdf`)
}
