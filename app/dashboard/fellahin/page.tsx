'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import {
  User, Search, Carrot, Beef, Wheat, Package,
  TrendingUp, MapPin, X, Download, Loader2, Eye, Hash, Map
} from 'lucide-react'
import { toast } from 'sonner'

interface Falah {
  id_proprietaire: string
  proprietaire: string
  nationalite: string
  wilaya: string
  commune: string
  cultures: any[]
  elevages: any[]
  cereales: any[]
  produits: any[]
}

export default function FellahinPage() {
  const supabase = createClient()
  const { profile } = useAuth()

  const [fellahin, setFellahin] = useState<Falah[]>([])
  const [filtered, setFiltered] = useState<Falah[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Falah | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => { loadAll() }, [profile])

  useEffect(() => {
    const q = search.toLowerCase()
    setFiltered(
      q ? fellahin.filter(f =>
        f.proprietaire?.toLowerCase().includes(q) ||
        f.id_proprietaire?.toLowerCase().includes(q) ||
        f.commune?.toLowerCase().includes(q)
      ) : fellahin
    )
  }, [search, fellahin])

  const loadAll = async () => {
    if (!profile?.wilaya) return
    setLoading(true)
    try {
      const [cRes, eRes, cerRes, prodRes] = await Promise.all([
        supabase.from('cultures_maraicheres').select('*').eq('wilaya', profile.wilaya),
        supabase.from('elevage_new').select('*').eq('wilaya', profile.wilaya),
        supabase.from('cereales').select('*').eq('wilaya', profile.wilaya),
        supabase.from('exploitation_produits').select('*'),
      ])

      const cultures = cRes.data  || []
      const elevages = eRes.data  || []
      const cereales = cerRes.data || []
      const produits = prodRes.data || []

      // Group by id_proprietaire
      const map: Record<string, Falah> = {}

      const addRecord = (r: any, sector: 'cultures' | 'elevages' | 'cereales') => {
        const key = r.id_proprietaire || r.proprietaire || 'inconnu'
        if (!map[key]) {
          map[key] = {
            id_proprietaire: r.id_proprietaire || '',
            proprietaire: r.proprietaire || '—',
            nationalite: r.nationalite || '',
            wilaya: r.wilaya || '',
            commune: r.commune || '',
            cultures: [], elevages: [], cereales: [], produits: [],
          }
        }
        map[key][sector].push(r)
      }

      cultures.forEach(r => addRecord(r, 'cultures'))
      elevages.forEach(r => addRecord(r, 'elevages'))
      cereales.forEach(r => addRecord(r, 'cereales'))

      // Link produits by record_id
      produits.forEach(p => {
        Object.values(map).forEach(f => {
          const allRecords = [...f.cultures, ...f.elevages, ...f.cereales]
          if (allRecords.some(r => r.id === p.record_id)) {
            if (!f.produits.find((x: any) => x.id === p.id)) f.produits.push(p)
          }
        })
      })

      const list = Object.values(map).sort((a, b) =>
        a.proprietaire.localeCompare(b.proprietaire, 'fr')
      )
      setFellahin(list)
      setFiltered(list)
    } finally { setLoading(false) }
  }

  const totalProd = (f: Falah) => {
    const s = (arr: any[]) => arr.reduce((acc, r) => acc + (parseFloat(r.production_3mois) || 0), 0)
    return s(f.cultures) + s(f.elevages) + s(f.cereales)
  }
  const totalSup = (f: Falah) => {
    const s = (arr: any[]) => arr.reduce((acc, r) => acc + (parseFloat(r.superficie) || 0), 0)
    return s(f.cultures) + s(f.cereales)
  }
  const sectorsCount = (f: Falah) =>
    (f.cultures.length > 0 ? 1 : 0) +
    (f.elevages.length > 0 ? 1 : 0) +
    (f.cereales.length > 0 ? 1 : 0)

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <User size={26} style={{color:'#c9a84c'}}/> Fellahin
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {fellahin.length} agriculteur(s) enregistré(s) — {profile?.wilaya || '—'}
          </p>
        </div>
        {/* Summary stats */}
        <div className="hidden md:flex gap-4 text-center">
          {[
            { label: 'Multi-secteurs', value: fellahin.filter(f => sectorsCount(f) > 1).length, color: '#c9a84c' },
            { label: 'Prod. totale', value: fellahin.reduce((s,f)=>s+totalProd(f),0).toFixed(0)+' T', color: '#0d2b1a' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl px-4 py-2 border border-gray-100 shadow-sm text-center">
              <p className="text-lg font-extrabold" style={{color:s.color}}>{s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par nom, ID ou commune..."
          className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 bg-white shadow-sm"/>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_,i) => (
            <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-40 border border-gray-100"/>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-300">
          <User size={48} className="mx-auto mb-3 opacity-30"/>
          <p className="text-sm">Aucun agriculteur trouvé</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(f => {
            const key = f.id_proprietaire || f.proprietaire
            const sc = sectorsCount(f)
            return (
              <button key={key} onClick={() => setSelected(f)}
                className="bg-white rounded-2xl p-5 text-left border border-gray-100 shadow-sm hover:shadow-md hover:scale-[1.01] transition-all group">

                {/* Top row */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 truncate">{f.proprietaire}</p>
                    {f.id_proprietaire && (
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <Hash size={10}/>{f.id_proprietaire}
                      </p>
                    )}
                  </div>
                  {/* Multi-sector badge */}
                  {sc > 1 && (
                    <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0"
                      style={{background:'rgba(201,168,76,0.15)', color:'#92700a'}}>
                      {sc} secteurs
                    </span>
                  )}
                </div>

                {/* Commune */}
                {f.commune && (
                  <p className="text-xs text-gray-400 flex items-center gap-1 mb-3">
                    <MapPin size={10}/>{f.commune}
                    {f.nationalite && <span className="ml-2">· {f.nationalite}</span>}
                  </p>
                )}

                {/* Sector badges */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {f.cultures.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-600">
                      🥕 {f.cultures.length}
                    </span>
                  )}
                  {f.elevages.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                      🐄 {f.elevages.length}
                    </span>
                  )}
                  {f.cereales.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                      🌾 {f.cereales.length}
                    </span>
                  )}
                  {f.produits.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                      📦 {f.produits.length}
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center justify-between border-t border-gray-50 pt-2.5">
                  <div className="flex gap-4 text-xs text-gray-500">
                    <span><span className="font-bold text-gray-800">{totalProd(f).toFixed(1)}</span> T</span>
                    <span><span className="font-bold text-gray-800">{totalSup(f).toFixed(1)}</span> ha</span>
                  </div>
                  <span className="text-xs text-gray-300 group-hover:text-yellow-500 transition-colors font-semibold">
                    Voir fiche →
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* FICHE MODAL */}
      {selected && (
        <FicheModal
          falah={selected}
          profile={profile}
          onClose={() => setSelected(null)}
          totalProd={totalProd}
          totalSup={totalSup}
        />
      )}
    </div>
  )
}

// ── Fiche Modal ────────────────────────────────────────────────────────────────
function FicheModal({ falah: f, profile, onClose, totalProd, totalSup }: any) {
  const router = useRouter()
  const [exporting, setExporting] = useState(false)
  const [activeTab, setActiveTab] = useState<'apercu'|'cultures'|'elevage'|'cereales'|'produits'>('apercu')

  const tabs = [
    { id: 'apercu',   label: 'Aperçu',    show: true },
    { id: 'cultures', label: `🥕 Cultures (${f.cultures.length})`,  show: f.cultures.length > 0 },
    { id: 'elevage',  label: `🐄 Élevage (${f.elevages.length})`,   show: f.elevages.length > 0 },
    { id: 'cereales', label: `🌾 Céréales (${f.cereales.length})`,  show: f.cereales.length > 0 },
    { id: 'produits', label: `📦 Produits (${f.produits.length})`,  show: f.produits.length > 0 },
  ].filter(t => t.show)

  const viewOnMap = () => {
    // Store falah filter in sessionStorage then go to map
    sessionStorage.setItem('mapFalahFilter', f.id_proprietaire || f.proprietaire)
    sessionStorage.setItem('mapFalahName', f.proprietaire)
    sessionStorage.setItem('mapFalahIds_cultures', JSON.stringify(f.cultures.map((r:any)=>r.id)))
    sessionStorage.setItem('mapFalahIds_elevage', JSON.stringify(f.elevages.map((r:any)=>r.id)))
    sessionStorage.setItem('mapFalahIds_cereales', JSON.stringify(f.cereales.map((r:any)=>r.id)))
    router.push('/dashboard/map')
  }

  const handleExport = async () => {
    setExporting(true)
    try { await exportFalahPDF(f, profile) }
    catch (e: any) { toast.error('❌ ' + e.message) }
    finally { setExporting(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{background:'rgba(0,0,0,0.55)'}}>
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl text-white flex-shrink-0"
              style={{background:'#0d2b1a'}}>
              {f.proprietaire?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h2 className="font-extrabold text-gray-900 text-lg leading-tight">{f.proprietaire}</h2>
              <div className="flex flex-wrap gap-3 text-xs text-gray-400 mt-0.5">
                {f.id_proprietaire && <span className="flex items-center gap-1"><Hash size={10}/>{f.id_proprietaire}</span>}
                {f.commune && <span className="flex items-center gap-1"><MapPin size={10}/>{f.commune}, {f.wilaya}</span>}
                {f.nationalite && <span>{f.nationalite}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleExport} disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all"
              style={{background:'#0d2b1a', color:'#c9a84c'}}>
              {exporting ? <Loader2 size={14} className="animate-spin"/> : <Download size={14}/>}
              PDF
            </button>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100">
              <X size={18} className="text-gray-500"/>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-5 pt-3 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all"
              style={{
                background: activeTab === t.id ? '#0d2b1a' : 'transparent',
                color: activeTab === t.id ? '#c9a84c' : '#6b7280',
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          {/* APERCU TAB */}
          {activeTab === 'apercu' && (
            <>
              {/* KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  {label:'Production', value: totalProd(f).toFixed(1)+' T', color:'#0d2b1a', bg:'#f0fdf4'},
                  {label:'Superficie', value: totalSup(f).toFixed(1)+' ha', color:'#0369a1', bg:'#eff6ff'},
                  {label:'Exploitations', value: f.cultures.length+f.elevages.length+f.cereales.length, color:'#7c3aed', bg:'#ede9fe'},
                  {label:'Produits', value: f.produits.length, color:'#c9a84c', bg:'#fefce8'},
                ].map(k => (
                  <div key={k.label} className="rounded-xl p-3 text-center" style={{background:k.bg}}>
                    <p className="text-xl font-extrabold" style={{color:k.color}}>{k.value}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{k.label}</p>
                  </div>
                ))}
              </div>

              {/* Sector summary */}
              <div className="space-y-2">
                {f.cultures.length > 0 && (
                  <SectorSummary
                    icon="🥕" title="Légumes & Fruits" color="#f97316" bg="#fff7ed"
                    count={f.cultures.length}
                    sup={f.cultures.reduce((s:number,r:any)=>s+(parseFloat(r.superficie)||0),0)}
                    prod={f.cultures.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)}
                    especes={Array.from(new Set(f.cultures.map((r:any)=>r.espece).filter(Boolean)))}
                  />
                )}
                {f.elevages.length > 0 && (
                  <SectorSummary
                    icon="🐄" title="Élevage" color="#b45309" bg="#fef3c7"
                    count={f.elevages.length}
                    tetes={f.elevages.reduce((s:number,r:any)=>s+(parseInt(r.nombre_tetes)||0),0)}
                    prod={f.elevages.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)}
                    especes={Array.from(new Set(f.elevages.map((r:any)=>r.type_elevage).filter(Boolean)))}
                  />
                )}
                {f.cereales.length > 0 && (
                  <SectorSummary
                    icon="🌾" title="Céréales" color="#a16207" bg="#fefce8"
                    count={f.cereales.length}
                    sup={f.cereales.reduce((s:number,r:any)=>s+(parseFloat(r.superficie)||0),0)}
                    prod={f.cereales.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)}
                    especes={Array.from(new Set(f.cereales.map((r:any)=>r.espece).filter(Boolean)))}
                  />
                )}
              </div>
            </>
          )}

          {/* CULTURES TAB */}
          {activeTab === 'cultures' && (
            <SectorTable
              data={f.cultures}
              cols={['nom','espece','type','superficie','production_3mois','unite_production','commune']}
              headers={['Nom exploit.','Espèce','Type','Sup. (ha)','Prod./3mois','Unité','Commune']}
            />
          )}

          {/* ELEVAGE TAB */}
          {activeTab === 'elevage' && (
            <SectorTable
              data={f.elevages}
              cols={['nom','type_elevage','race','nombre_tetes','produit_principal','production_3mois','commune']}
              headers={['Nom exploit.','Type','Race','Têtes','Produit','Prod./3mois','Commune']}
            />
          )}

          {/* CEREALES TAB */}
          {activeTab === 'cereales' && (
            <SectorTable
              data={f.cereales}
              cols={['nom','espece','variete','superficie','production_3mois','unite_production','commune']}
              headers={['Nom exploit.','Espèce','Variété','Sup. (ha)','Prod./3mois','Unité','Commune']}
            />
          )}

          {/* PRODUITS TAB */}
          {activeTab === 'produits' && (
            <div className="space-y-2">
              {f.produits.map((p: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-purple-50 border border-purple-100">
                  <span className="w-7 h-7 rounded-full bg-purple-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-800">{p.nom_produit}</p>
                    <p className="text-xs text-gray-400">{p.categorie || '—'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-purple-700">{p.quantite} {p.unite}</p>
                    {p.prix_unitaire && (
                      <p className="text-xs text-green-600">
                        {((parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0)).toLocaleString('fr-DZ')} DA
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SectorSummary({ icon, title, color, bg, count, sup, tetes, prod, especes }: any) {
  return (
    <div className="rounded-xl p-4 flex items-center gap-4" style={{background:bg}}>
      <span className="text-2xl">{icon}</span>
      <div className="flex-1">
        <p className="font-bold text-sm" style={{color}}>{title}</p>
        <p className="text-xs text-gray-500 mt-0.5">
          {especes?.slice(0,3).join(', ')}{especes?.length > 3 ? '...' : ''}
        </p>
      </div>
      <div className="text-right text-xs text-gray-600 space-y-0.5">
        <p><span className="font-bold">{count}</span> exploitation(s)</p>
        {sup !== undefined && <p><span className="font-bold">{sup.toFixed(1)}</span> ha</p>}
        {tetes !== undefined && <p><span className="font-bold">{tetes}</span> têtes</p>}
        <p><span className="font-bold">{prod?.toFixed(1)}</span> T/3mois</p>
      </div>
    </div>
  )
}

function SectorTable({ data, cols, headers }: any) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50">
            {headers.map((h: string) => (
              <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((r: any, i: number) => (
            <tr key={i} className={i%2===0?'bg-white':'bg-gray-50/50'}>
              {cols.map((c: string) => (
                <td key={c} className="px-3 py-2 text-xs text-gray-700">{r[c] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── PDF Export ─────────────────────────────────────────────────────────────────
async function exportFalahPDF(f: Falah, profile: any) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210
  let y = 0

  const checkY = (n: number) => { if (y + n > 270) { doc.addPage(); y = 15 } }

  // ── COVER ──
  doc.setFillColor(13, 43, 26)
  doc.rect(0, 0, W, 40, 'F')
  doc.setFillColor(201, 168, 76)
  doc.rect(0, 40, W, 2.5, 'F')

  doc.setTextColor(201, 168, 76); doc.setFontSize(8); doc.setFont('helvetica','bold')
  doc.text('REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE', W/2, 9, {align:'center'})
  doc.setTextColor(255,255,255); doc.setFontSize(7); doc.setFont('helvetica','normal')
  doc.text('Ministère de l\'Agriculture, du Développement Rural et de la Pêche', W/2, 15, {align:'center'})
  doc.setTextColor(201,168,76); doc.setFontSize(8); doc.setFont('helvetica','bold')
  doc.text('DIRECTION DES SERVICES AGRICOLES (DSA)', W/2, 22, {align:'center'})
  doc.setTextColor(255,255,255); doc.setFontSize(7); doc.setFont('helvetica','normal')
  doc.text(`Wilaya de ${profile?.wilaya || '—'}`, W/2, 28, {align:'center'})

  // Title box
  doc.setFillColor(245, 245, 240)
  doc.roundedRect(20, 48, 170, 28, 3, 3, 'F')
  doc.setDrawColor(201,168,76); doc.setLineWidth(0.5)
  doc.roundedRect(20, 48, 170, 28, 3, 3, 'S')
  doc.setTextColor(13,43,26); doc.setFontSize(14); doc.setFont('helvetica','bold')
  doc.text('FICHE AGRICULTEUR', W/2, 59, {align:'center'})
  doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.setTextColor(100,100,100)
  doc.text('Rapport individuel — Exploitation agricole', W/2, 67, {align:'center'})

  // Falah info
  y = 85
  const infoRows = [
    ['Nom complet',     f.proprietaire],
    ['ID Propriétaire', f.id_proprietaire || '—'],
    ['Nationalité',     f.nationalite || '—'],
    ['Wilaya',          f.wilaya || profile?.wilaya || '—'],
    ['Commune',         f.commune || '—'],
    ['Date rapport',    new Date().toLocaleDateString('fr-DZ', {day:'numeric',month:'long',year:'numeric'})],
    ['Établi par',      profile?.full_name || '—'],
    ['Référence',       `DSA-${(profile?.wilaya||'').slice(0,3).toUpperCase()}-FALAH-${f.id_proprietaire||f.proprietaire.slice(0,6)}`],
  ]

  doc.setFillColor(13,43,26)
  doc.rect(20, y, 170, 8, 'F')
  doc.setTextColor(201,168,76); doc.setFontSize(9); doc.setFont('helvetica','bold')
  doc.text('INFORMATIONS GENERALES', W/2, y+5.5, {align:'center'})
  y += 10

  infoRows.forEach((row, i) => {
    doc.setFillColor(i%2===0 ? 250 : 245, i%2===0 ? 250 : 245, i%2===0 ? 255 : 250)
    doc.rect(20, y, 170, 7, 'F')
    doc.setDrawColor(220,220,220); doc.setLineWidth(0.2)
    doc.rect(20, y, 170, 7, 'S')
    doc.setTextColor(100,100,100); doc.setFontSize(8); doc.setFont('helvetica','normal')
    doc.text(row[0], 25, y+5)
    doc.setTextColor(13,43,26); doc.setFont('helvetica','bold')
    doc.text(row[1], 100, y+5)
    y += 7
  })

  // KPI boxes
  y += 8
  const totalProdVal = [
    ...f.cultures.map((r:any)=>parseFloat(r.production_3mois)||0),
    ...f.elevages.map((r:any)=>parseFloat(r.production_3mois)||0),
    ...f.cereales.map((r:any)=>parseFloat(r.production_3mois)||0),
  ].reduce((a,b)=>a+b,0)
  const totalSupVal = [
    ...f.cultures.map((r:any)=>parseFloat(r.superficie)||0),
    ...f.cereales.map((r:any)=>parseFloat(r.superficie)||0),
  ].reduce((a,b)=>a+b,0)
  const totalTetes = f.elevages.reduce((s:number,r:any)=>s+(parseInt(r.nombre_tetes)||0),0)

  const boxes = [
    {label:'Exploitations', value: String(f.cultures.length+f.elevages.length+f.cereales.length), color:[13,43,26] as [number,number,number]},
    {label:'Prod./3mois (T)', value: totalProdVal.toFixed(1), color:[249,115,22] as [number,number,number]},
    {label:'Superficie (ha)', value: totalSupVal.toFixed(1), color:[3,105,161] as [number,number,number]},
    {label:'Tetes elevage', value: String(totalTetes), color:[180,83,9] as [number,number,number]},
  ]
  const bw = 38; const bg2 = 6
  boxes.forEach((b, i) => {
    const bx = 20 + i*(bw+bg2)
    doc.setFillColor(...b.color)
    doc.roundedRect(bx, y, bw, 18, 2, 2, 'F')
    doc.setTextColor(255,255,255)
    doc.setFontSize(14); doc.setFont('helvetica','bold')
    doc.text(b.value, bx+bw/2, y+9, {align:'center'})
    doc.setFontSize(6); doc.setFont('helvetica','normal')
    doc.text(b.label, bx+bw/2, y+14, {align:'center'})
  })
  y += 25

  // ── SECTORS ──
  const addSector = (title: string, data: any[], cols: string[], headers: string[], color: [number,number,number]) => {
    if (data.length === 0) return
    checkY(20)
    doc.setFillColor(...color)
    doc.rect(0, y, W, 10, 'F')
    doc.setTextColor(255,255,255); doc.setFontSize(10); doc.setFont('helvetica','bold')
    doc.text(`${title} — ${data.length} exploitation(s)`, 15, y+7)
    y += 12

    // table header
    const colW = Math.floor(160 / headers.length)
    doc.setFillColor(13,43,26)
    let cx = 20
    headers.forEach(h => {
      doc.rect(cx, y, colW, 7, 'F')
      doc.setTextColor(201,168,76); doc.setFontSize(7); doc.setFont('helvetica','bold')
      doc.text(h, cx+2, y+5)
      cx += colW
    })
    y += 7

    data.forEach((r, ri) => {
      checkY(7)
      cx = 20
      doc.setFillColor(ri%2===0?255:248, ri%2===0?255:248, ri%2===0?255:248)
      doc.rect(20, y, colW*headers.length, 6.5, 'F')
      doc.setDrawColor(220,220,220); doc.setLineWidth(0.1)
      doc.rect(20, y, colW*headers.length, 6.5, 'S')
      cols.forEach(c => {
        doc.setTextColor(50,50,50); doc.setFontSize(7); doc.setFont('helvetica','normal')
        doc.text(String(r[c]??'—').slice(0,18), cx+2, y+4.5)
        cx += colW
      })
      y += 6.5
    })

    // sub-total
    checkY(8)
    doc.setFillColor(240,248,240)
    doc.rect(20, y, 170, 7, 'F')
    doc.setTextColor(...color); doc.setFontSize(7.5); doc.setFont('helvetica','bold')
    const prodSum = data.reduce((s:number,r:any)=>s+(parseFloat(r.production_3mois)||0),0)
    const supSum  = data.reduce((s:number,r:any)=>s+(parseFloat(r.superficie)||0),0)
    const tetesSum= data.reduce((s:number,r:any)=>s+(parseInt(r.nombre_tetes)||0),0)
    let subText = `TOTAL: ${data.length} exploitation(s)`
    if (supSum > 0)   subText += ` — ${supSum.toFixed(1)} ha`
    if (tetesSum > 0) subText += ` — ${tetesSum} tetes`
    if (prodSum > 0)  subText += ` — ${prodSum.toFixed(1)} T/3mois`
    doc.text(subText, 23, y+4.5)
    y += 11
  }

  addSector('LEGUMES & FRUITS', f.cultures,
    ['nom','espece','superficie','production_3mois','commune'],
    ['Nom','Espece','Sup.(ha)','Prod.3mois','Commune'],
    [249,115,22])

  addSector('ELEVAGE', f.elevages,
    ['nom','type_elevage','race','nombre_tetes','production_3mois','commune'],
    ['Nom','Type','Race','Tetes','Prod.3mois','Commune'],
    [180,83,9])

  addSector('CEREALES', f.cereales,
    ['nom','espece','variete','superficie','production_3mois','commune'],
    ['Nom','Espece','Variete','Sup.(ha)','Prod.3mois','Commune'],
    [161,98,7])

  // Produits
  if (f.produits.length > 0) {
    checkY(20)
    doc.setFillColor(124,58,237)
    doc.rect(0, y, W, 10, 'F')
    doc.setTextColor(255,255,255); doc.setFontSize(10); doc.setFont('helvetica','bold')
    doc.text(`PRODUITS — ${f.produits.length} enregistrement(s)`, 15, y+7)
    y += 12
    f.produits.forEach((p: any, i: number) => {
      checkY(7)
      doc.setFillColor(i%2===0?255:248, i%2===0?255:248, i%2===0?255:255)
      doc.rect(20, y, 170, 6.5, 'F')
      doc.setTextColor(50,50,50); doc.setFontSize(7); doc.setFont('helvetica','normal')
      doc.text(`${i+1}. ${p.nom_produit} — ${p.categorie||'—'} — ${p.quantite||'—'} ${p.unite||''}`, 23, y+4.5)
      if (p.prix_unitaire) {
        const val = (parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0)
        doc.text(`${val.toLocaleString('fr-DZ')} DA`, 185, y+4.5, {align:'right'})
      }
      y += 6.5
    })
    y += 5
  }

  // Signature
  checkY(50)
  if (y > 220) { doc.addPage(); y = 20 }
  y += 10
  doc.setDrawColor(200,200,200); doc.setLineWidth(0.3)
  doc.line(15, y, 195, y)
  y += 8
  doc.setTextColor(13,43,26); doc.setFontSize(9); doc.setFont('helvetica','bold')
  doc.text('Le Directeur des Services Agricoles', 55, y, {align:'center'})
  doc.text('Cachet Officiel DSA', 155, y, {align:'center'})
  doc.setFont('helvetica','normal'); doc.setFontSize(7); doc.setTextColor(120,120,120)
  doc.text('Signature', 55, y+6, {align:'center'})
  doc.setDrawColor(180,180,180); doc.setLineWidth(0.3)
  doc.roundedRect(25, y+8, 60, 28, 2, 2, 'S')
  doc.setDrawColor(13,43,26); doc.setLineWidth(0.4)
  doc.circle(155, y+22, 16, 'S')
  doc.circle(155, y+22, 12, 'S')
  doc.setFontSize(6); doc.setTextColor(13,43,26)
  doc.text('DSA', 155, y+20, {align:'center'})
  doc.text(profile?.wilaya||'', 155, y+25, {align:'center'})

  // Footer on all pages
  const totalPages = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFillColor(13,43,26)
    doc.rect(0, 287, W, 10, 'F')
    doc.setTextColor(201,168,76); doc.setFontSize(6.5); doc.setFont('helvetica','normal')
    doc.text(`FilahaDzair — DSA ${profile?.wilaya||''} — Fiche Agriculteur: ${f.proprietaire} — ${new Date().toLocaleDateString('fr-DZ')}`, W/2, 293, {align:'center'})
    doc.setTextColor(255,255,255)
    doc.text(`${i}/${totalPages}`, W-12, 293, {align:'right'})
  }

  doc.save(`Fiche_Falah_${f.proprietaire.replace(/\s+/g,'_')}_DSA_${profile?.wilaya||''}.pdf`)
}
