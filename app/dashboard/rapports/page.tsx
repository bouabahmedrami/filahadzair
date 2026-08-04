'use client'

import { useState, useEffect } from 'react'
import {
  FileText, Download, Loader2, Carrot, Beef, Wheat,
  MapPin, Calendar, User, Building2, ChevronDown, Printer
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const RAPPORT_TYPES = [
  { id: 'trimestriel',  label: 'Rapport Trimestriel',    labelAr: '',       desc: 'Production des 3 derniers mois par secteur' },
  { id: 'annuel',       label: 'Rapport Annuel',          labelAr: '',        desc: 'Bilan complet de l\'année agricole' },
  { id: 'cultures',     label: 'Rapport Légumes & Fruits',labelAr: '', desc: 'Détail cultures maraîchères et arboriculture' },
  { id: 'elevage',      label: 'Rapport Élevage',         labelAr: '',  desc: 'Cheptels, races et production animale' },
  { id: 'cereales',     label: 'Rapport Céréales',        labelAr: '',         desc: 'Superficies et production céréalière' },
  { id: 'inventaire',   label: 'Fiche d\'Inventaire',    labelAr: '',          desc: 'Liste complète des exploitations agricoles' },
]

const TRIMESTRES = [
  { id: 'T1', label: '1er Trimestre (Jan–Mar)' },
  { id: 'T2', label: '2ème Trimestre (Avr–Jun)' },
  { id: 'T3', label: '3ème Trimestre (Jul–Sep)' },
  { id: 'T4', label: '4ème Trimestre (Oct–Déc)' },
]

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = [CURRENT_YEAR, CURRENT_YEAR - 1, CURRENT_YEAR - 2]

export default function RapportsPage() {
  const supabase = createClient()
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  const [rapportType, setRapportType] = useState('trimestriel')
  const [trimestre, setTrimestre] = useState('T1')
  const [annee, setAnnee] = useState(CURRENT_YEAR)
  const [showSignature, setShowSignature] = useState(true)
  const [showCachet, setShowCachet] = useState(true)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(p)
      setLoading(false)
    }
    load()
  }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      // Fetch all data
      const [cRes, eRes, cerRes, prodRes] = await Promise.all([
        supabase.from('cultures_maraicheres').select('*').eq('wilaya', profile?.wilaya || ''),
        supabase.from('elevage_new').select('*').eq('wilaya', profile?.wilaya || ''),
        supabase.from('cereales').select('*').eq('wilaya', profile?.wilaya || ''),
        supabase.from('exploitation_produits').select('*'),
      ])
      const cultures = cRes.data || []
      const elevages = eRes.data || []
      const cereales = cerRes.data || []
      const produits = prodRes.data || []

      await generateOfficialPDF({
        profile, rapportType, trimestre, annee,
        cultures, elevages, cereales, produits,
        showSignature, showCachet, notes
      })
      toast.success('✅ Rapport généré !')
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    } finally { setGenerating(false) }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin text-yellow-500" size={32}/>
    </div>
  )

  const selectedType = RAPPORT_TYPES.find(r => r.id === rapportType)

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <FileText size={26} style={{color:'#c9a84c'}}/> Rapports Officiels DSA
          </h1>
          <p className="text-sm text-gray-500 mt-1">Générer des rapports au format officiel algérien</p>
        </div>
        <div className="text-right text-xs text-gray-400">
          <p className="font-semibold text-gray-600">{profile?.wilaya || '—'}</p>
          <p>Direction des Services Agricoles</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Config */}
        <div className="lg:col-span-2 space-y-5">

          {/* Rapport type */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <FileText size={15} style={{color:'#c9a84c'}}/> Type de rapport
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {RAPPORT_TYPES.map(r => (
                <button key={r.id} onClick={() => setRapportType(r.id)}
                  className="flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all hover:scale-[1.01]"
                  style={{
                    borderColor: rapportType === r.id ? '#c9a84c' : '#e5e7eb',
                    background:  rapportType === r.id ? 'rgba(201,168,76,0.08)' : 'white',
                  }}>
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{background: rapportType===r.id?'#c9a84c':'#d1d5db'}}/>
                  <div>
                    <p className="font-semibold text-xs text-gray-800">{r.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-tight">{r.labelAr}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Period */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar size={15} style={{color:'#c9a84c'}}/> Période
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-2">Année</label>
                <select value={annee} onChange={e => setAnnee(parseInt(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-yellow-400">
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              {(rapportType === 'trimestriel') && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-2">Trimestre</label>
                  <select value={trimestre} onChange={e => setTrimestre(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-yellow-400">
                    {TRIMESTRES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Options */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Printer size={15} style={{color:'#c9a84c'}}/> Options du document
            </h2>
            <div className="space-y-3">
              {[
                { key: 'showSignature', label: 'Espace signature du Directeur', state: showSignature, setter: setShowSignature },
                { key: 'showCachet',    label: 'Espace cachet officiel DSA',    state: showCachet,    setter: setShowCachet },
              ].map(opt => (
                <label key={opt.key} className="flex items-center gap-3 cursor-pointer">
                  <div onClick={() => opt.setter(!opt.state)}
                    className="w-10 h-6 rounded-full transition-all relative flex-shrink-0"
                    style={{background: opt.state ? '#c9a84c' : '#d1d5db', cursor:'pointer'}}>
                    <span className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
                      style={{left: opt.state ? '18px' : '2px'}}/>
                  </div>
                  <span className="text-sm text-gray-700">{opt.label}</span>
                </label>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">Observations / Notes (optionnel)</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                  placeholder="Ajouter des observations au rapport..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 resize-none"/>
              </div>
            </div>
          </div>
        </div>

        {/* Right — Preview + Generate */}
        <div className="space-y-4">
          {/* Preview card */}
          <div className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-5">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Aperçu du rapport</p>

            {/* Mini document preview */}
            <div className="bg-gray-50 rounded-xl p-4 text-xs space-y-2 font-mono border border-gray-200">
              {/* Header */}
              <div className="text-center border-b border-gray-300 pb-2 mb-2">
                <p className="font-bold text-gray-700" style={{fontSize:'9px'}}>   </p>
                <p className="text-gray-500" style={{fontSize:'8px'}}>République Algérienne Démocratique et Populaire</p>
                <p className="font-bold text-gray-700 mt-1" style={{fontSize:'9px'}}>   </p>
                <p className="text-gray-500" style={{fontSize:'8px'}}>Ministère de l'Agriculture et du Développement Rural</p>
                <div className="my-1 h-0.5 bg-gray-400"/>
                <p className="font-bold" style={{fontSize:'9px', color:'#0d2b1a'}}>  </p>
                <p className="text-gray-600 font-bold" style={{fontSize:'8px'}}>Direction des Services Agricoles</p>
                <p className="font-semibold" style={{fontSize:'8px', color:'#c9a84c'}}> {profile?.wilaya || '—'} — Wilaya de {profile?.wilaya || '—'}</p>
              </div>
              <div className="text-center">
                <p className="font-bold" style={{fontSize:'9px', color:'#0d2b1a'}}>{selectedType?.label}</p>
                <p className="text-gray-500" style={{fontSize:'7px'}}>
                  {rapportType === 'trimestriel' ? `${trimestre} ${annee}` : `Année ${annee}`}
                </p>
              </div>
              <div className="border-t border-gray-200 pt-2 space-y-1">
                <div className="flex justify-between" style={{fontSize:'7px'}}>
                  <span className="text-gray-500">Secteur</span>
                  <span className="font-bold">Agricole</span>
                </div>
                <div className="flex justify-between" style={{fontSize:'7px'}}>
                  <span className="text-gray-500">Rédigé par</span>
                  <span className="font-bold">{profile?.full_name?.split('')[0] || '—'}</span>
                </div>
                <div className="flex justify-between" style={{fontSize:'7px'}}>
                  <span className="text-gray-500">Date</span>
                  <span className="font-bold">{new Date().toLocaleDateString('fr-DZ')}</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-gray-400 text-center mt-3">Format A4 — PDF officiel</p>
          </div>

          {/* Info */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Contenu inclus</p>
            {[
              rapportType === 'trimestriel' || rapportType === 'cultures'  ? '🥕 Légumes & Fruits' : null,
              rapportType === 'trimestriel' || rapportType === 'elevage'   ? '🐄 Élevage' : null,
              rapportType === 'trimestriel' || rapportType === 'cereales'  ? '🌾 Céréales' : null,
              rapportType === 'annuel'      ? '📊 Bilan annuel complet' : null,
              rapportType === 'inventaire'  ? '📋 Liste exploitations' : null,
              showSignature ? '✍️ Espace signature' : null,
              showCachet    ? '🔵 Espace cachet' : null,
              notes         ? '📝 Observations' : null,
            ].filter(Boolean).map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{background:'#c9a84c'}}/>
                {item}
              </div>
            ))}
          </div>

          {/* Generate button */}
          <button onClick={handleGenerate} disabled={generating}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-base shadow-lg hover:scale-[1.02] transition-all disabled:opacity-60"
            style={{background:'#0d2b1a', color:'#c9a84c'}}>
            {generating
              ? <><Loader2 size={20} className="animate-spin"/> Génération...</>
              : <><Download size={20}/> Générer le rapport PDF</>
            }
          </button>
          <p className="text-xs text-center text-gray-400">Le fichier sera téléchargé automatiquement</p>
        </div>
      </div>
    </div>
  )
}

// ── PDF Generation ─────────────────────────────────────────────────────────────
async function generateOfficialPDF({ profile, rapportType, trimestre, annee, cultures, elevages, cereales, produits, showSignature, showCachet, notes }: any) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210; const H = 297
  let y = 0

  const addPage = () => { doc.addPage(); y = 15 }
  const checkY = (needed: number) => { if (y + needed > 270) addPage() }

  // ── PAGE 1: COVER ──────────────────────────────────────────────────────────
  // Top stripe — green
  doc.setFillColor(13, 43, 26)
  doc.rect(0, 0, W, 45, 'F')
  // Gold stripe
  doc.setFillColor(201, 168, 76)
  doc.rect(0, 45, W, 3, 'F')

  // Republic header
  doc.setTextColor(201, 168, 76)
  doc.setFontSize(11); doc.setFont('helvetica', 'bold')
  doc.text('', W/2, 12, {align:'center'})
  doc.setFontSize(9); doc.setFont('helvetica', 'normal')
  doc.setTextColor(255,255,255)
  doc.text('République Algérienne Démocratique et Populaire', W/2, 18, {align:'center'})
  doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(201,168,76)
  doc.text('', W/2, 26, {align:'center'})
  doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(255,255,255)
  doc.text('Ministère de l\'Agriculture, du Développement Rural et de la Pêche', W/2, 31, {align:'center'})
  doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(201,168,76)
  doc.text('', W/2, 39, {align:'center'})
  doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(255,255,255)
  doc.text(`Direction des Services Agricoles — Wilaya de ${profile?.wilaya || '—'}`, W/2, 43, {align:'center'})

  // Wilaya badge
  doc.setFillColor(201, 168, 76)
  doc.roundedRect(70, 52, 70, 12, 3, 3, 'F')
  doc.setTextColor(13, 43, 26)
  doc.setFontSize(10); doc.setFont('helvetica', 'bold')
  doc.text(`Wilaya de ${profile?.wilaya || '—'}`, W/2, 60, {align:'center'})

  // Report title box
  doc.setFillColor(245, 245, 240)
  doc.roundedRect(20, 72, 170, 35, 4, 4, 'F')
  doc.setDrawColor(201, 168, 76)
  doc.setLineWidth(0.5)
  doc.roundedRect(20, 72, 170, 35, 4, 4, 'S')

  const rtype = RAPPORT_TYPES_MAP[rapportType] || rapportType
  doc.setTextColor(13, 43, 26)
  doc.setFontSize(16); doc.setFont('helvetica', 'bold')
  doc.text(rtype.label, W/2, 84, {align:'center'})
  doc.setFontSize(12); doc.setFont('helvetica', 'normal')
  doc.setTextColor(201, 168, 76)
  doc.text(rtype.labelAr, W/2, 92, {align:'center'})
  doc.setTextColor(100, 100, 100)
  doc.setFontSize(10)
  doc.text(rapportType === 'trimestriel' ? `${trimestre} — Année ${annee}` : `Année agricole ${annee}`, W/2, 100, {align:'center'})

  // Info table
  y = 115
  const infoRows = [
    ['Wilaya', profile?.wilaya || '—', ''],
    ['Rédigé par', profile?.full_name || '—', ''],
    ['Fonction', ROLES_MAP[profile?.role] || profile?.role || '—', ''],
    ['Date de rédaction', new Date().toLocaleDateString('fr-DZ', {day:'numeric', month:'long', year:'numeric'}), ''],
    ['Référence', `DSA-${profile?.wilaya?.slice(0,3).toUpperCase() || 'XX'}-${annee}-${rapportType.slice(0,3).toUpperCase()}`, ''],
  ]

  doc.setFillColor(13, 43, 26)
  doc.rect(20, y, 170, 8, 'F')
  doc.setTextColor(201, 168, 76)
  doc.setFontSize(9); doc.setFont('helvetica', 'bold')
  doc.text('', W/2, y+5.5, {align:'center'})
  y += 10

  infoRows.forEach((row, i) => {
    doc.setFillColor(i%2===0 ? 250 : 245, i%2===0 ? 250 : 245, i%2===0 ? 250 : 240)
    doc.rect(20, y, 170, 7, 'F')
    doc.setDrawColor(220, 220, 220); doc.setLineWidth(0.2)
    doc.rect(20, y, 170, 7, 'S')
    doc.setTextColor(100, 100, 100); doc.setFontSize(8); doc.setFont('helvetica', 'normal')
    doc.text(row[0], 25, y+5)
    doc.setTextColor(13, 43, 26); doc.setFont('helvetica', 'bold')
    doc.text(row[1], 80, y+5)
    doc.setTextColor(100, 100, 100); doc.setFont('helvetica', 'normal')
    doc.text(row[2], 175, y+5, {align:'right'})
    y += 7
  })

  // Summary stats boxes
  y += 10
  const statBoxes = [
    { label: 'Légumes & Fruits', labelAr: '', value: cultures.length, unit: 'exploitation(s)', color: [249,115,22] as [number,number,number] },
    { label: 'Élevage',           labelAr: '', value: elevages.length, unit: 'exploitation(s)', color: [180,83,9] as [number,number,number] },
    { label: 'Céréales',          labelAr: '',           value: cereales.length, unit: 'parcelle(s)',    color: [161,98,7] as [number,number,number] },
    { label: 'Produits',          labelAr: '',         value: produits.length, unit: 'enregistré(s)', color: [124,58,237] as [number,number,number] },
  ]

  const boxW = 38; const boxGap = 6; const startX = 20
  statBoxes.forEach((b, i) => {
    const bx = startX + i*(boxW+boxGap)
    doc.setFillColor(...b.color)
    doc.roundedRect(bx, y, boxW, 22, 2, 2, 'F')
    doc.setTextColor(255,255,255)
    doc.setFontSize(18); doc.setFont('helvetica', 'bold')
    doc.text(String(b.value), bx+boxW/2, y+11, {align:'center'})
    doc.setFontSize(7); doc.setFont('helvetica', 'normal')
    doc.text(b.label, bx+boxW/2, y+16, {align:'center'})
    if (b.labelAr) { doc.setFontSize(6); doc.text(b.labelAr, bx+boxW/2, y+20, {align:'center'}) }
  })
  y += 30

  // Production summary
  const totalProd = [
    ...cultures.map((r:any) => parseFloat(r.production_3mois)||0),
    ...elevages.map((r:any) => parseFloat(r.production_3mois)||0),
    ...cereales.map((r:any) => parseFloat(r.production_3mois)||0),
  ].reduce((a,b)=>a+b,0)

  const totalSup = [
    ...cultures.map((r:any) => parseFloat(r.superficie)||0),
    ...cereales.map((r:any) => parseFloat(r.superficie)||0),
  ].reduce((a,b)=>a+b,0)

  doc.setFillColor(240, 248, 240)
  doc.roundedRect(20, y, 170, 18, 2, 2, 'F')
  doc.setDrawColor(13,43,26); doc.setLineWidth(0.3)
  doc.roundedRect(20, y, 170, 18, 2, 2, 'S')
  doc.setTextColor(13, 43, 26); doc.setFontSize(8); doc.setFont('helvetica', 'bold')
  doc.text(`Production totale estimée: ${totalProd.toFixed(1)} T/trimestre`, 105, y+7, {align:'center'})
  doc.text(`Superficie agricole totale: ${totalSup.toFixed(1)} ha`, 105, y+13, {align:'center'})
  y += 25

  // ── PAGE 2+: DATA SECTIONS ─────────────────────────────────────────────────
  const addSectionHeader = (title: string, titleAr: string, color: [number,number,number], count: number) => {
    checkY(20)
    doc.setFillColor(...color)
    doc.rect(0, y, W, 12, 'F')
    doc.setTextColor(255,255,255)
    doc.setFontSize(11); doc.setFont('helvetica', 'bold')
    doc.text(`${title} (${count})`, 15, y+8)
    if (titleAr) { doc.setFontSize(9); doc.text(titleAr, W-15, y+8, {align:'right'}) }
    y += 14
  }

  const addTable = (headers: string[], rows: string[][], colWidths: number[]) => {
    checkY(12)
    // Header row
    doc.setFillColor(13, 43, 26)
    let cx = 15
    headers.forEach((h, i) => {
      doc.rect(cx, y, colWidths[i], 7, 'F')
      doc.setTextColor(201, 168, 76); doc.setFontSize(7); doc.setFont('helvetica', 'bold')
      doc.text(h, cx+2, y+5)
      cx += colWidths[i]
    })
    y += 7

    rows.forEach((row, ri) => {
      checkY(7)
      cx = 15
      doc.setFillColor(ri%2===0 ? 255 : 248, ri%2===0 ? 255 : 248, ri%2===0 ? 255 : 248)
      const rowH = 6.5
      doc.rect(15, y, colWidths.reduce((a,b)=>a+b,0), rowH, 'F')
      doc.setDrawColor(220,220,220); doc.setLineWidth(0.1)
      doc.rect(15, y, colWidths.reduce((a,b)=>a+b,0), rowH, 'S')
      row.forEach((cell, ci) => {
        doc.setTextColor(50,50,50); doc.setFontSize(7); doc.setFont('helvetica', 'normal')
        const text = String(cell || '—').slice(0, 25)
        doc.text(text, cx+2, y+4.5)
        cx += colWidths[ci]
      })
      y += rowH
    })
    y += 4
  }

  // CULTURES section
  if (rapportType !== 'elevage' && rapportType !== 'cereales') {
    addPage()
    addSectionHeader('LÉGUMES & FRUITS', '', [249,115,22], cultures.length)
    if (cultures.length > 0) {
      addTable(
        ['Nom','Propriétaire','Espèce','Superficie','Production/3mois','Commune'],
        cultures.map((r:any) => [r.nom, r.proprietaire, r.espece, (r.superficie||'—')+' ha', (r.production_3mois||'—')+''+r.unite_production, r.commune]),
        [35, 35, 30, 25, 30, 25]
      )
      // Sub-totals
      const supTotal = cultures.reduce((s:number,r:any)=>s+(parseFloat(r.superficie)||0),0)
      const prodTotal = cultures.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)
      checkY(10)
      doc.setFillColor(255, 247, 237)
      doc.rect(15, y, 165, 8, 'F')
      doc.setTextColor(249,115,22); doc.setFontSize(8); doc.setFont('helvetica','bold')
      doc.text(`TOTAL: ${cultures.length} exploitations — ${supTotal.toFixed(1)} ha — ${prodTotal.toFixed(1)} T/3mois`, 18, y+5.5)
      y += 12
    }
  }

  // ELEVAGE section
  if (rapportType !== 'cultures' && rapportType !== 'cereales') {
    checkY(30); if (y > 200) addPage()
    addSectionHeader('ÉLEVAGE', '', [180,83,9], elevages.length)
    if (elevages.length > 0) {
      addTable(
        ['Nom','Propriétaire','Type','Race','Nb têtes','Production/3mois','Commune'],
        elevages.map((r:any) => [r.nom, r.proprietaire, r.type_elevage, r.race, String(r.nombre_tetes||'—'), (r.production_3mois||'—')+''+r.unite_production, r.commune]),
        [28, 28, 22, 22, 18, 28, 24]
      )
      const tetesTotal = elevages.reduce((s:number,r:any)=>s+(parseInt(r.nombre_tetes)||0),0)
      const prodTotal  = elevages.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)
      checkY(10)
      doc.setFillColor(254, 243, 199)
      doc.rect(15, y, 165, 8, 'F')
      doc.setTextColor(180,83,9); doc.setFontSize(8); doc.setFont('helvetica','bold')
      doc.text(`TOTAL: ${elevages.length} exploitations — ${tetesTotal} têtes — ${prodTotal.toFixed(1)} T/3mois`, 18, y+5.5)
      y += 12
    }
  }

  // CEREALES section
  if (rapportType !== 'cultures' && rapportType !== 'elevage') {
    checkY(30); if (y > 200) addPage()
    addSectionHeader('CÉRÉALES', '', [161,98,7], cereales.length)
    if (cereales.length > 0) {
      addTable(
        ['Nom','Propriétaire','Espèce','Variété','Superficie','Production/3mois','Commune'],
        cereales.map((r:any) => [r.nom, r.proprietaire, r.espece, r.variete||'—', (r.superficie||'—')+' ha', (r.production_3mois||'—')+''+r.unite_production, r.commune]),
        [28, 28, 22, 22, 22, 28, 25]
      )
      const supTotal  = cereales.reduce((s:number,r:any)=>s+(parseFloat(r.superficie)||0),0)
      const prodTotal = cereales.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)
      checkY(10)
      doc.setFillColor(254, 252, 232)
      doc.rect(15, y, 165, 8, 'F')
      doc.setTextColor(161,98,7); doc.setFontSize(8); doc.setFont('helvetica','bold')
      doc.text(`TOTAL: ${cereales.length} parcelles — ${supTotal.toFixed(1)} ha — ${prodTotal.toFixed(1)} T/3mois`, 18, y+5.5)
      y += 12
    }
  }

  // NOTES section
  if (notes) {
    checkY(20); if (y > 230) addPage()
    doc.setFillColor(245, 245, 245)
    doc.roundedRect(15, y, 180, 4 + notes.length/50 * 5 + 10, 2, 2, 'F')
    doc.setDrawColor(200,200,200); doc.setLineWidth(0.3)
    doc.roundedRect(15, y, 180, 4 + notes.length/50 * 5 + 10, 2, 2, 'S')
    doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
    doc.text('', 18, y+6)
    doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(60,60,60)
    const lines = doc.splitTextToSize(notes, 170)
    lines.forEach((line: string, i: number) => { doc.text(line, 18, y+12+i*5) })
    y += 16 + lines.length * 5
  }

  // ── LAST PAGE: SIGNATURE ───────────────────────────────────────────────────
  if (showSignature || showCachet) {
    checkY(60); if (y > 210) addPage()
    y += 10

    doc.setDrawColor(200,200,200); doc.setLineWidth(0.3)
    doc.line(15, y, 195, y)
    y += 8

    if (showSignature && showCachet) {
      // Two columns
      doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
      doc.text('Le Directeur des Services Agricoles', 50, y, {align:'center'})
      doc.text('', 50, y+6, {align:'center'})
      doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(100,100,100)
      doc.text('Signature et cachet', 50, y+12, {align:'center'})

      // Signature box
      doc.setDrawColor(180,180,180); doc.setLineWidth(0.3)
      doc.roundedRect(20, y+16, 60, 30, 2, 2, 'S')

      doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
      doc.text('Cachet Officiel DSA', 150, y, {align:'center'})
      doc.text('', 150, y+6, {align:'center'})
      // Cachet circle
      doc.setDrawColor(13,43,26); doc.setLineWidth(0.5)
      doc.circle(150, y+31, 18, 'S')
      doc.circle(150, y+31, 14, 'S')
      doc.setFontSize(6)
      doc.text('DSA', 150, y+28, {align:'center'})
      doc.text(profile?.wilaya || '', 150, y+33, {align:'center'})
      doc.text('', 150, y+38, {align:'center'})
    } else if (showSignature) {
      doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
      doc.text('Le Directeur des Services Agricoles', W/2, y, {align:'center'})
      doc.text('', W/2, y+6, {align:'center'})
      doc.setDrawColor(180,180,180); doc.setLineWidth(0.3)
      doc.roundedRect(75, y+12, 60, 30, 2, 2, 'S')
    } else {
      doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
      doc.text('Cachet Officiel DSA', W/2, y, {align:'center'})
      doc.circle(W/2, y+22, 18, 'S')
    }
    y += 55

    // Prepared by line
    doc.setTextColor(100,100,100); doc.setFontSize(8); doc.setFont('helvetica','normal')
    doc.text(`Établi par: ${profile?.full_name || '—'} — ${ROLES_MAP[profile?.role] || ''} — ${new Date().toLocaleDateString('fr-DZ')}`, W/2, y, {align:'center'})
  }

  // Page numbers
  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFillColor(13, 43, 26)
    doc.rect(0, H-10, W, 10, 'F')
    doc.setTextColor(201, 168, 76); doc.setFontSize(7); doc.setFont('helvetica','normal')
    doc.text(`FilahaDzair — DSA ${profile?.wilaya || ''} — Document officiel — ${new Date().toLocaleDateString('fr-DZ')}`, W/2, H-4, {align:'center'})
    doc.setTextColor(255,255,255)
    doc.text(`Page ${i} / ${pageCount}`, W-15, H-4, {align:'right'})
  }

  // Save
  const filename = `Rapport_DSA_${profile?.wilaya || 'Wilaya'}_${rapportType}_${annee}.pdf`
  doc.save(filename)
}

const RAPPORT_TYPES_MAP: Record<string, {label:string, labelAr:string}> = {
  trimestriel: { label: 'Rapport Trimestriel de Production Agricole', labelAr: '' },
  annuel:      { label: 'Rapport Annuel de la Campagne Agricole',    labelAr: '' },
  cultures:    { label: 'Rapport des Cultures Maraîchères',          labelAr: '' },
  elevage:     { label: 'Rapport du Secteur de l\'Élevage',          labelAr: '' },
  cereales:    { label: 'Rapport de la Production Céréalière',       labelAr: '' },
  inventaire:  { label: 'Fiche d\'Inventaire des Exploitations',     labelAr: '' },
}

const ROLES_MAP: Record<string, string> = {
  agent:       'Agent de la DSA',
  inspecteur:  'Inspecteur Agricole',
  superviseur: 'Superviseur de Wilaya',
  admin:       'Administrateur National',
}


