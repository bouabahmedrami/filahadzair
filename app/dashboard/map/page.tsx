'use client'

import dynamic from 'next/dynamic'
import { useState, useEffect } from 'react'
import { Layers, Carrot, Beef, Wheat, Search, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type MapLayer = 'all' | 'cultures' | 'elevage' | 'cereales'
type DrawMode = 'cultures' | 'elevage' | 'cereales' | null

const MapComponent = dynamic(() => import('@/components/map/MapComponentNew'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100">
      <div className="text-center text-gray-500">
        <div className="w-12 h-12 border-4 border-yellow-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
        <p className="text-sm">Chargement de la carte...</p>
      </div>
    </div>
  ),
})

const LAYER_OPTIONS = [
  { value: 'all' as MapLayer,      label: 'Tout',             icon: Layers, color: '#c9a84c' },
  { value: 'cultures' as MapLayer, label: 'Légumes & Fruits',  icon: Carrot, color: '#f97316' },
  { value: 'elevage' as MapLayer,  label: 'Élevage',           icon: Beef,   color: '#b45309' },
  { value: 'cereales' as MapLayer, label: 'Céréales',           icon: Wheat,  color: '#ca8a04' },
]

export default function MapPage() {
  const supabase = createClient()
  const [activeLayer, setActiveLayer] = useState<MapLayer>('all')
  const [drawMode, setDrawMode] = useState<DrawMode>(null)
  const [focusData, setFocusData] = useState<{id: string; type: string} | null>(null)
  const [editData, setEditData] = useState<any>(null)
  const [falahFilter, setFalahFilter] = useState<{name:string, ids: Record<string,string[]>} | null>(null)

  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [showResults, setShowResults] = useState(false)
  const [searching, setSearching] = useState(false)

  // Read sessionStorage on mount
  useEffect(() => {
    const dm = sessionStorage.getItem('mapDrawMode') as DrawMode
    const focusId = sessionStorage.getItem('mapFocusId')
    const focusType = sessionStorage.getItem('mapFocusType')
    const editId = sessionStorage.getItem('mapEditId')
    const editType = sessionStorage.getItem('mapEditType')
    const editDataStr = sessionStorage.getItem('mapEditData')
    const falahName = sessionStorage.getItem('mapFalahName')
    const falahIdsCultures = sessionStorage.getItem('mapFalahIds_cultures')
    const falahIdsElevage  = sessionStorage.getItem('mapFalahIds_elevage')
    const falahIdsCereales = sessionStorage.getItem('mapFalahIds_cereales')

    if (dm) { setDrawMode(dm); setActiveLayer(dm as MapLayer); sessionStorage.removeItem('mapDrawMode') }
    if (focusId && focusType) {
      setFocusData({ id: focusId, type: focusType })
      setActiveLayer(focusType as MapLayer)
      sessionStorage.removeItem('mapFocusId'); sessionStorage.removeItem('mapFocusType')
    }
    if (editId && editType && editDataStr) {
      setEditData({ id: editId, type: editType, data: JSON.parse(editDataStr) })
      setActiveLayer(editType as MapLayer)
      sessionStorage.removeItem('mapEditId'); sessionStorage.removeItem('mapEditType'); sessionStorage.removeItem('mapEditData')
    }
    if (falahName) {
      setFalahFilter({
        name: falahName,
        ids: {
          cultures: falahIdsCultures ? JSON.parse(falahIdsCultures) : [],
          elevage:  falahIdsElevage  ? JSON.parse(falahIdsElevage)  : [],
          cereales: falahIdsCereales ? JSON.parse(falahIdsCereales) : [],
        }
      })
      sessionStorage.removeItem('mapFalahName')
      sessionStorage.removeItem('mapFalahFilter')
      sessionStorage.removeItem('mapFalahIds_cultures')
      sessionStorage.removeItem('mapFalahIds_elevage')
      sessionStorage.removeItem('mapFalahIds_cereales')
    }
  }, [])

  // Search across all 3 tables
  const handleSearch = async (q: string) => {
    setSearchQuery(q)
    if (!q.trim()) { setSearchResults([]); setShowResults(false); return }
    setSearching(true)
    setShowResults(true)
    const ql = q.toLowerCase()
    try {
      const [c, e, cer] = await Promise.all([
        supabase.from('cultures_maraicheres').select('id,nom,proprietaire,espece,commune,wilaya'),
        supabase.from('elevage_new').select('id,nom,proprietaire,type_elevage,commune,wilaya'),
        supabase.from('cereales').select('id,nom,proprietaire,espece,commune,wilaya'),
      ])
      const match = (r: any) =>
        r.nom?.toLowerCase().includes(ql) || r.proprietaire?.toLowerCase().includes(ql) ||
        r.espece?.toLowerCase().includes(ql) || r.type_elevage?.toLowerCase().includes(ql) ||
        r.commune?.toLowerCase().includes(ql) || r.wilaya?.toLowerCase().includes(ql)

      setSearchResults([
        ...(c.data||[]).filter(match).map(r=>({...r,type:'cultures'})),
        ...(e.data||[]).filter(match).map(r=>({...r,type:'elevage'})),
        ...(cer.data||[]).filter(match).map(r=>({...r,type:'cereales'})),
      ].slice(0, 10))
    } finally { setSearching(false) }
  }

  const focusResult = (r: any) => {
    setFocusData({ id: r.id, type: r.type })
    setActiveLayer(r.type as MapLayer)
    setShowResults(false)
    setSearchQuery(r.nom)
  }

  const TYPE_ICON: Record<string, any> = { cultures: Carrot, elevage: Beef, cereales: Wheat }
  const TYPE_COLOR: Record<string, string> = { cultures: '#f97316', elevage: '#b45309', cereales: '#a16207' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '24px', gap: '12px' }}>

      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: '12px' }}>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Carte interactive</h1>
          <p className="text-sm text-gray-500">Vue satellite — Légumes, Élevage & Céréales</p>
        </div>

        {/* Search bar */}
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input
            value={searchQuery}
            onChange={e => handleSearch(e.target.value)}
            onFocus={() => searchResults.length > 0 && setShowResults(true)}
            placeholder="Rechercher sur la carte..."
            className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 bg-white shadow-sm"
          />
          {searchQuery && (
            <button onClick={() => { setSearchQuery(''); setSearchResults([]); setShowResults(false) }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14}/>
            </button>
          )}
          {/* Dropdown results */}
          {showResults && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden max-h-72 overflow-y-auto">
              {searching ? (
                <div className="p-3 text-center text-sm text-gray-400">Recherche...</div>
              ) : searchResults.length === 0 ? (
                <div className="p-3 text-center text-sm text-gray-400">Aucun résultat</div>
              ) : searchResults.map(r => {
                const Icon = TYPE_ICON[r.type]
                const color = TYPE_COLOR[r.type]
                return (
                  <button key={r.id} onClick={() => focusResult(r)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left border-b border-gray-50 last:border-0">
                    <Icon size={16} style={{color, flexShrink: 0}}/>
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-800 text-sm truncate">{r.nom}</div>
                      <div className="text-xs text-gray-400 truncate">{r.proprietaire} · {r.commune}, {r.wilaya}</div>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded-full ml-auto flex-shrink-0 font-medium" style={{background:color+'18',color}}>{r.type}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Layer filters */}
        <div className="flex items-center gap-1 bg-white rounded-xl border border-gray-200 p-1 shadow-sm flex-shrink-0">
          {LAYER_OPTIONS.map(l => (
            <button key={l.value} onClick={() => setActiveLayer(l.value)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all"
              style={{
                background: activeLayer === l.value ? 'rgba(201,168,76,0.15)' : 'transparent',
                color: activeLayer === l.value ? '#0d2b1a' : '#6b7280',
                fontWeight: activeLayer === l.value ? '700' : '500',
              }}>
              <l.icon size={14} style={{color: activeLayer === l.value ? l.color : '#9ca3af'}}/>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Falah filter banner */}
      {falahFilter && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold flex-shrink-0"
          style={{background:'rgba(201,168,76,0.15)', border:'1px solid #c9a84c', color:'#92700a'}}>
          <span>📍 Affichage des exploitations de : <strong>{falahFilter.name}</strong></span>
          <button onClick={() => setFalahFilter(null)}
            className="ml-4 hover:opacity-70 transition-opacity">
            <X size={16}/>
          </button>
        </div>
      )}

      {/* Add buttons */}
      <div style={{ display: 'flex', gap: '10px', flexShrink: 0, flexWrap: 'wrap' }}>
        {[
          { mode: 'cultures' as DrawMode, label: 'Légumes & Fruits', activeLabel: '✓ Dessinez le polygone', color: '#f97316', icon: Carrot },
          { mode: 'elevage' as DrawMode,  label: 'Élevage',           activeLabel: '✓ Cliquez sur la carte', color: '#b45309', icon: Beef },
          { mode: 'cereales' as DrawMode, label: 'Céréales',           activeLabel: '✓ Dessinez le polygone', color: '#a16207', icon: Wheat },
        ].map(btn => (
          <button key={btn.mode} onClick={() => setDrawMode(drawMode === btn.mode ? null : btn.mode)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all"
            style={{
              background: drawMode === btn.mode ? btn.color : 'white',
              color: drawMode === btn.mode ? 'white' : btn.color,
              borderColor: btn.color,
            }}>
            <btn.icon size={15}/>
            {drawMode === btn.mode ? btn.activeLabel : `+ ${btn.label}`}
          </button>
        ))}
        {drawMode && (
          <div className="flex items-center px-4 py-2 rounded-xl text-sm font-medium bg-amber-50 border border-amber-200 text-amber-700 animate-pulse">
            {drawMode === 'elevage' ? '📍 Cliquez sur la carte pour placer' : '✏️ Dessinez le polygone — double-clic pour terminer'}
          </div>
        )}
      </div>

      {/* Map */}
      <div style={{ flex: 1, borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb', minHeight: 0 }}>
        <MapComponent
          activeLayer={activeLayer}
          drawMode={drawMode}
          onDrawModeChange={setDrawMode}
          focusData={focusData}
          editData={editData}
          falahFilter={falahFilter}
        />
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Légende :</span>
        <div className="flex items-center gap-2 text-xs text-gray-600"><div className="w-4 h-3 rounded" style={{background:'#f97316',opacity:.7}}/> Légumes & Fruits</div>
        <div className="flex items-center gap-2 text-xs text-gray-600"><div className="w-4 h-4 rounded-full" style={{background:'#b45309'}}/> Élevage</div>
        <div className="flex items-center gap-2 text-xs text-gray-600"><div className="w-4 h-3 rounded" style={{background:'#ca8a04',opacity:.7}}/> Céréales</div>
      </div>
    </div>
  )
}
