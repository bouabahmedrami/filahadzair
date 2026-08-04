'use client'

import { useState, useEffect } from 'react'
import { Download, FileText, Table, Carrot, Beef, Wheat, BarChart2, MapPin, Filter, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { toast } from 'sonner'

const SECTIONS = [
  { id: 'cultures',     label: 'Légumes & Fruits', icon: Carrot,   color: '#f97316', desc: 'Espèces, superficie, production' },
  { id: 'elevage',      label: 'Élevage',           icon: Beef,     color: '#b45309', desc: 'Cheptels, races, têtes, production' },
  { id: 'cereales',     label: 'Céréales',           icon: Wheat,    color: '#a16207', desc: 'Espèces, variétés, superficie' },
  { id: 'statistiques', label: 'Statistiques',       icon: BarChart2, color: '#0369a1', desc: 'Résumé global et indicateurs' },
]

type FilterLevel = 'wilaya' | 'commune'

export default function ExportPage() {
  const { profile } = useAuth()
  const supabase = createClient()

  const [format, setFormat] = useState<'pdf' | 'excel'>('pdf')
  const [sections, setSections] = useState<string[]>(['cultures', 'elevage', 'cereales', 'statistiques'])
  const [filterLevel, setFilterLevel] = useState<FilterLevel>('wilaya')
  const [selectedWilaya, setSelectedWilaya] = useState(profile?.wilaya || '')
  const [selectedCommune, setSelectedCommune] = useState('')
  const [communes, setCommunes] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)

  // Load communes for user's wilaya
  useEffect(() => {
    if (!selectedWilaya) return
    const loadCommunes = async () => {
      const [c, e, cer] = await Promise.all([
        supabase.from('cultures_maraicheres').select('commune').eq('wilaya', selectedWilaya),
        supabase.from('elevage_new').select('commune').eq('wilaya', selectedWilaya),
        supabase.from('cereales').select('commune').eq('wilaya', selectedWilaya),
      ])
      const all = [...(c.data||[]), ...(e.data||[]), ...(cer.data||[])].map((r:any) => r.commune).filter(Boolean)
      setCommunes(Array.from(new Set(all)).sort())
    }
    loadCommunes()
  }, [selectedWilaya])

  // Set default wilaya from profile
  useEffect(() => {
    if (profile?.wilaya) setSelectedWilaya(profile.wilaya)
  }, [profile])

  const toggleSection = (id: string) =>
    setSections(p => p.includes(id) ? p.filter(s => s !== id) : [...p, id])

  const filterLabel = filterLevel === 'commune' && selectedCommune
    ? `Commune : ${selectedCommune}`
    : `Wilaya : ${selectedWilaya}`

  const handleExport = async () => {
    if (sections.length === 0) { toast.error('Sélectionnez au moins une section'); return }
    if (!selectedWilaya) { toast.error('Wilaya non définie'); return }
    if (filterLevel === 'commune' && !selectedCommune) { toast.error('Sélectionnez une commune'); return }

    setExporting(true)
    try {
      // Fetch data based on filter
      const filter = filterLevel === 'commune' && selectedCommune
        ? (q: any) => q.eq('wilaya', selectedWilaya).eq('commune', selectedCommune)
        : (q: any) => q.eq('wilaya', selectedWilaya)

      const [c, e, cer, prod] = await Promise.all([
        sections.includes('cultures') ? filter(supabase.from('cultures_maraicheres').select('*')) : Promise.resolve({data:[]}),
        sections.includes('elevage')  ? filter(supabase.from('elevage_new').select('*'))          : Promise.resolve({data:[]}),
        sections.includes('cereales') ? filter(supabase.from('cereales').select('*'))             : Promise.resolve({data:[]}),
        supabase.from('exploitation_produits').select('*'),
      ])

      const culturesData  = c.data    || []
      const elevageData   = e.data    || []
      const cerealesData  = cer.data  || []
      const produitsData  = prod.data || []

      if (format === 'excel') {
        await exportExcel(culturesData, elevageData, cerealesData, produitsData)
      } else {
        await exportPDF(culturesData, elevageData, cerealesData, produitsData)
      }
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    } finally { setExporting(false) }
  }

  const exportExcel = async (cultures: any[], elevage: any[], cereales: any[], produits: any[] = []) => {
    const XLSX = await import('xlsx')
    const wb = XLSX.utils.book_new()

    const addSheet = (data: any[], name: string, cols: string[]) => {
      if (data.length === 0) return
      const rows = data.map(r => cols.reduce((obj, col) => ({...obj, [col]: r[col] ?? ''}), {}))
      const ws = XLSX.utils.json_to_sheet(rows)
      // Column widths
      ws['!cols'] = cols.map(() => ({wch: 20}))
      XLSX.utils.book_append_sheet(wb, ws, name)
    }

    addSheet(cultures, 'Légumes & Fruits', ['nom','proprietaire','id_proprietaire','nationalite','wilaya','commune','type','espece','mode_calcul','superficie','nombre_arbres','production_3mois','unite_production','created_by','created_at','updated_by','updated_at'])
    addSheet(elevage, 'Élevage', ['nom','proprietaire','id_proprietaire','nationalite','wilaya','commune','type_elevage','race','nombre_tetes','produit_principal','superficie_paturage','production_3mois','unite_production','created_by','created_at','updated_by','updated_at'])
    addSheet(cereales, 'Céréales', ['nom','proprietaire','id_proprietaire','nationalite','wilaya','commune','espece','variete','superficie','production_3mois','unite_production','created_by','created_at','updated_by','updated_at'])

    // Stats sheet
    if (sections.includes('statistiques')) {
      const statsRows = [
        { Indicateur: 'Wilaya', Valeur: selectedWilaya },
        { Indicateur: filterLevel==='commune'?'Commune':'Niveau', Valeur: filterLevel==='commune'?selectedCommune:'Wilaya entière' },
        { Indicateur: '---', Valeur: '---' },
        { Indicateur: 'Total Légumes & Fruits', Valeur: cultures.length },
        { Indicateur: 'Superficie Légumes & Fruits (ha)', Valeur: cultures.reduce((s,r)=>s+(parseFloat(r.superficie)||0),0).toFixed(2) },
        { Indicateur: 'Production Légumes & Fruits (T/3mois)', Valeur: cultures.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(2) },
        { Indicateur: '---', Valeur: '---' },
        { Indicateur: 'Total Élevage', Valeur: elevage.length },
        { Indicateur: 'Nombre de têtes total', Valeur: elevage.reduce((s,r)=>s+(parseInt(r.nombre_tetes)||0),0) },
        { Indicateur: 'Production Élevage (T/3mois)', Valeur: elevage.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(2) },
        { Indicateur: '---', Valeur: '---' },
        { Indicateur: 'Total Céréales', Valeur: cereales.length },
        { Indicateur: 'Superficie Céréales (ha)', Valeur: cereales.reduce((s,r)=>s+(parseFloat(r.superficie)||0),0).toFixed(2) },
        { Indicateur: 'Production Céréales (T/3mois)', Valeur: cereales.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(2) },
        { Indicateur: '---', Valeur: '---' },
        { Indicateur: 'Date export', Valeur: new Date().toLocaleString('fr-DZ') },
        { Indicateur: 'Exporté par', Valeur: profile?.full_name || '' },
      ]
      const ws = XLSX.utils.json_to_sheet(statsRows)
      ws['!cols'] = [{wch:35},{wch:25}]
      XLSX.utils.book_append_sheet(wb, ws, 'Statistiques')
    }

    // Produits sheet
    if (produits.length > 0) {
      const produitsRows = produits.map(p => ({
        'Exploitation': p.record_nom || '—',
        'Secteur': p.record_type || '—',
        'Produit': p.nom_produit,
        'Catégorie': p.categorie || '—',
        'Quantité': p.quantite || 0,
        'Unité': p.unite || '—',
        'Prix/unité (DA)': p.prix_unitaire || 0,
        'Valeur totale (DA)': (parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0),
        'Saison': p.saison || '—',
        'Date récolte': p.date_recolte || '—',
        'Notes': p.notes || '—',
      }))
      const wsProduits = XLSX.utils.json_to_sheet(produitsRows)
      wsProduits['!cols'] = Array(11).fill({wch: 20})
      XLSX.utils.book_append_sheet(wb, wsProduits, 'Produits')
    }

    const filename = `FilahaDzair_${filterLabel.replace(' : ','_').replace(' ','_')}_${new Date().toISOString().slice(0,10)}.xlsx`
    XLSX.writeFile(wb, filename)
    toast.success('✅ Excel exporté !')
  }

  const exportPDF = async (cultures: any[], elevage: any[], cereales: any[], produits: any[] = []) => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

    const pageW = 210
    let y = 15

    // Header
    doc.setFillColor(13, 43, 26)
    doc.rect(0, 0, pageW, 30, 'F')
    doc.setTextColor(201, 168, 76)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text('FilahaDzair', 15, 13)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('Rapport agricole — ' + filterLabel, 15, 21)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(9)
    doc.text('Date: ' + new Date().toLocaleDateString('fr-DZ') + '   |   Exporté par: ' + (profile?.full_name || ''), 15, 27)

    y = 40

    const addSection = (title: string, data: any[], cols: {key:string;label:string}[], color: [number,number,number]) => {
      if (data.length === 0) return
      if (y > 240) { doc.addPage(); y = 15 }

      // Section title
      doc.setFillColor(...color)
      doc.rect(10, y, pageW - 20, 8, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.text(title + ` (${data.length} enregistrement(s))`, 13, y + 5.5)
      y += 11

      // Table header
      doc.setFillColor(240, 240, 240)
      doc.rect(10, y, pageW - 20, 7, 'F')
      doc.setTextColor(50, 50, 50)
      doc.setFontSize(7)
      const colW = (pageW - 20) / cols.length
      cols.forEach((col, i) => {
        doc.setFont('helvetica', 'bold')
        doc.text(col.label, 12 + i * colW, y + 5)
      })
      y += 8

      // Table rows
      data.forEach((row, ri) => {
        if (y > 270) { doc.addPage(); y = 15 }
        if (ri % 2 === 1) { doc.setFillColor(250, 250, 250); doc.rect(10, y, pageW-20, 6, 'F') }
        doc.setTextColor(60, 60, 60)
        doc.setFont('helvetica', 'normal')
        cols.forEach((col, i) => {
          const val = String(row[col.key] ?? '—').substring(0, 20)
          doc.text(val, 12 + i * colW, y + 4.5)
        })
        y += 6
      })
      y += 6
    }

    if (sections.includes('cultures')) {
      addSection('Légumes & Fruits', cultures, [
        {key:'nom',label:'Nom'},{key:'proprietaire',label:'Propriétaire'},{key:'espece',label:'Espèce'},
        {key:'superficie',label:'Sup. (ha)'},{key:'production_3mois',label:'Prod. (T)'},{key:'commune',label:'Commune'},
      ], [234, 88, 12])
    }

    if (sections.includes('elevage')) {
      addSection('Élevage', elevage, [
        {key:'nom',label:'Nom'},{key:'proprietaire',label:'Propriétaire'},{key:'type_elevage',label:'Type'},
        {key:'race',label:'Race'},{key:'nombre_tetes',label:'Têtes'},{key:'commune',label:'Commune'},
      ], [180, 83, 9])
    }

    if (sections.includes('cereales')) {
      addSection('Céréales', cereales, [
        {key:'nom',label:'Nom'},{key:'proprietaire',label:'Propriétaire'},{key:'espece',label:'Espèce'},
        {key:'variete',label:'Variété'},{key:'superficie',label:'Sup. (ha)'},{key:'commune',label:'Commune'},
      ], [161, 98, 7])
    }

    if (sections.includes('statistiques')) {
      if (y > 200) { doc.addPage(); y = 15 }
      doc.setFillColor(13, 43, 26)
      doc.rect(10, y, pageW-20, 8, 'F')
      doc.setTextColor(201, 168, 76)
      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.text('Statistiques — ' + filterLabel, 13, y + 5.5)
      y += 12

      const stats = [
        ['Légumes & Fruits', cultures.length + ' enreg.', cultures.reduce((s,r)=>s+(parseFloat(r.superficie)||0),0).toFixed(1)+' ha', cultures.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(1)+' T'],
        ['Élevage', elevage.length + ' enreg.', elevage.reduce((s,r)=>s+(parseInt(r.nombre_tetes)||0),0)+' têtes', elevage.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(1)+' T'],
        ['Céréales', cereales.length + ' enreg.', cereales.reduce((s,r)=>s+(parseFloat(r.superficie)||0),0).toFixed(1)+' ha', cereales.reduce((s,r)=>s+(parseFloat(r.production_3mois)||0),0).toFixed(1)+' T'],
      ]
      const headers = ['Filière','Enregistrements','Superficie / Têtes','Production/3mois']
      const cw = (pageW-20)/4

      doc.setFillColor(240,240,240)
      doc.rect(10,y,pageW-20,7,'F')
      doc.setTextColor(50,50,50)
      doc.setFontSize(8)
      headers.forEach((h,i) => { doc.setFont('helvetica','bold'); doc.text(h,12+i*cw,y+5) })
      y += 8

      stats.forEach((row,ri) => {
        if (ri%2===1){doc.setFillColor(250,250,250);doc.rect(10,y,pageW-20,7,'F')}
        doc.setFont('helvetica','normal'); doc.setTextColor(60,60,60)
        row.forEach((v,i) => doc.text(v,12+i*cw,y+5))
        y += 7
      })
    }

    // Footer
    const pageCount = doc.getNumberOfPages()
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i)
      doc.setFillColor(13,43,26)
      doc.rect(0, 287, 210, 10, 'F')
      doc.setTextColor(201,168,76)
      doc.setFontSize(7)
      doc.text('FilahaDzair — Plateforme de Gestion Agricole Algérienne', 10, 293)
      doc.text(`Page ${i}/${pageCount}`, 185, 293)
    }

    const filename = `FilahaDzair_${filterLabel.replace(' : ','_').replace(/ /g,'_')}_${new Date().toISOString().slice(0,10)}.pdf`
    doc.save(filename)
    toast.success('✅ PDF exporté !')
  }

  const totalRecords = async () => { /* computed below */ }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <Download size={26} style={{color:'#c9a84c'}}/> Exporter les données
        </h1>
        <p className="text-sm text-gray-500 mt-1">Téléchargez vos données agricoles en PDF ou Excel</p>
      </div>

      <div className="space-y-5">

        {/* ── FORMAT ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-3">Format d'export</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              {v:'pdf', label:'PDF', icon:FileText, desc:'Rapport imprimable A4 avec tableaux', color:'#dc2626'},
              {v:'excel', label:'Excel (.xlsx)', icon:Table, desc:'Classeur multi-feuilles avec totaux', color:'#16a34a'},
            ].map(f => (
              <button key={f.v} onClick={() => setFormat(f.v as any)}
                className="flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all"
                style={{borderColor:format===f.v?f.color:'#e5e7eb', background:format===f.v?f.color+'10':'white'}}>
                <f.icon size={22} style={{color:f.color}}/>
                <div>
                  <div className="font-bold text-sm text-gray-800">{f.label}</div>
                  <div className="text-xs text-gray-400">{f.desc}</div>
                </div>
                {format===f.v && <CheckCircle size={18} className="ml-auto" style={{color:f.color}}/>}
              </button>
            ))}
          </div>
        </div>

        {/* ── FILTER BY WILAYA/COMMUNE ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><Filter size={16} style={{color:'#c9a84c'}}/> Périmètre géographique</h2>

          <div className="flex gap-2 mb-4">
            {[
              {v:'wilaya', label:'📍 Wilaya entière'},
              {v:'commune', label:'🏘️ Par commune'},
            ].map(l => (
              <button key={l.v} onClick={() => { setFilterLevel(l.v as FilterLevel); setSelectedCommune('') }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all"
                style={{borderColor:filterLevel===l.v?'#c9a84c':'#e5e7eb', background:filterLevel===l.v?'rgba(201,168,76,.1)':'white', color:filterLevel===l.v?'#0d2b1a':'#6b7280'}}>
                {l.label}
              </button>
            ))}
          </div>

          {/* Wilaya — locked to user's wilaya */}
          <div className="flex items-center gap-3 p-3 rounded-xl mb-3" style={{background:'rgba(13,43,26,.06)'}}>
            <MapPin size={16} style={{color:'#0d2b1a'}}/>
            <div>
              <div className="text-xs font-semibold text-gray-500">Wilaya (votre wilaya)</div>
              <div className="font-bold text-gray-800">{selectedWilaya || '—'}</div>
            </div>
            <span className="ml-auto text-xs px-2 py-1 rounded-full font-semibold bg-green-100 text-green-700">🔒 Votre accès</span>
          </div>

          {/* Commune selector */}
          {filterLevel === 'commune' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Commune</label>
              <select value={selectedCommune} onChange={e => setSelectedCommune(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-yellow-300 text-sm font-medium focus:outline-none bg-yellow-50">
                <option value="">Sélectionner une commune...</option>
                {communes.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* ── SECTIONS ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800">Sections à inclure</h2>
            <div className="flex gap-3 text-sm">
              <button onClick={() => setSections(SECTIONS.map(s=>s.id))} className="font-semibold hover:underline" style={{color:'#c9a84c'}}>Tout</button>
              <span className="text-gray-300">|</span>
              <button onClick={() => setSections([])} className="font-semibold text-gray-400 hover:underline">Aucun</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {SECTIONS.map(s => (
              <button key={s.id} onClick={() => toggleSection(s.id)}
                className="flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all"
                style={{borderColor:sections.includes(s.id)?s.color:'#e5e7eb', background:sections.includes(s.id)?s.color+'10':'white'}}>
                <s.icon size={20} style={{color:s.color}}/>
                <div className="flex-1">
                  <div className="font-bold text-sm text-gray-800">{s.label}</div>
                  <div className="text-xs text-gray-400">{s.desc}</div>
                </div>
                {sections.includes(s.id) && <CheckCircle size={16} style={{color:s.color}}/>}
              </button>
            ))}
          </div>
        </div>

        {/* ── EXPORT BUTTON ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-semibold text-gray-700">Prêt à exporter</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {format.toUpperCase()} · {filterLabel} · {sections.length} section(s)
              </p>
            </div>
          </div>
          <button onClick={handleExport} disabled={exporting || sections.length === 0}
            className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-bold text-base shadow-lg hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{background:'#c9a84c', color:'#0d2b1a'}}>
            <Download size={20}/>
            {exporting ? 'Export en cours...' : `Exporter en ${format.toUpperCase()}`}
          </button>
        </div>

      </div>
    </div>
  )
}
