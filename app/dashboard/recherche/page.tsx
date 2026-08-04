'use client'

import { useState } from 'react'
import { Search, Carrot, Beef, Wheat, Map, MapPin, User, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type ResultType = 'cultures' | 'elevage' | 'cereales'

interface Result {
  id: string
  type: ResultType
  nom: string
  proprietaire: string
  id_proprietaire?: string
  nationalite?: string
  wilaya: string
  commune: string
  espece?: string
  type_elevage?: string
  nombre_tetes?: number
  superficie?: number
  production_3mois?: number
  unite_production?: string
  created_by?: string
  created_at?: string
  photo_proprietaire_url?: string
  geometry?: any
  latitude?: number
  longitude?: number
}

const TYPE_CONFIG = {
  cultures: { label: 'Légumes & Fruits', icon: Carrot, color: '#f97316', bg: '#fff7ed' },
  elevage:  { label: 'Élevage',           icon: Beef,   color: '#b45309', bg: '#fef3c7' },
  cereales: { label: 'Céréales',           icon: Wheat,  color: '#a16207', bg: '#fefce8' },
}

export default function RecherchePage() {
  const supabase = createClient()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [filter, setFilter] = useState<ResultType | 'all'>('all')

  const handleSearch = async () => {
    if (!query.trim()) return
    setLoading(true)
    setSearched(true)

    const q = query.trim().toLowerCase()

    try {
      const [c, e, cer] = await Promise.all([
        supabase.from('cultures_maraicheres').select('*'),
        supabase.from('elevage_new').select('*'),
        supabase.from('cereales').select('*'),
      ])

      const matchCultures: Result[] = (c.data || [])
        .filter(r =>
          r.nom?.toLowerCase().includes(q) ||
          r.proprietaire?.toLowerCase().includes(q) ||
          r.espece?.toLowerCase().includes(q) ||
          r.commune?.toLowerCase().includes(q) ||
          r.wilaya?.toLowerCase().includes(q) ||
          r.id_proprietaire?.toLowerCase().includes(q)
        )
        .map(r => ({ ...r, type: 'cultures' as ResultType }))

      const matchElevage: Result[] = (e.data || [])
        .filter(r =>
          r.nom?.toLowerCase().includes(q) ||
          r.proprietaire?.toLowerCase().includes(q) ||
          r.type_elevage?.toLowerCase().includes(q) ||
          r.race?.toLowerCase().includes(q) ||
          r.commune?.toLowerCase().includes(q) ||
          r.wilaya?.toLowerCase().includes(q) ||
          r.id_proprietaire?.toLowerCase().includes(q)
        )
        .map(r => ({ ...r, type: 'elevage' as ResultType }))

      const matchCereales: Result[] = (cer.data || [])
        .filter(r =>
          r.nom?.toLowerCase().includes(q) ||
          r.proprietaire?.toLowerCase().includes(q) ||
          r.espece?.toLowerCase().includes(q) ||
          r.variete?.toLowerCase().includes(q) ||
          r.commune?.toLowerCase().includes(q) ||
          r.wilaya?.toLowerCase().includes(q) ||
          r.id_proprietaire?.toLowerCase().includes(q)
        )
        .map(r => ({ ...r, type: 'cereales' as ResultType }))

      setResults([...matchCultures, ...matchElevage, ...matchCereales])
    } finally {
      setLoading(false)
    }
  }

  const goToMap = (r: Result) => {
    sessionStorage.setItem('mapFocusId', r.id)
    sessionStorage.setItem('mapFocusType', r.type)
    router.push('/dashboard/map')
  }

  const filtered = filter === 'all' ? results : results.filter(r => r.type === filter)

  const counts = {
    all: results.length,
    cultures: results.filter(r => r.type === 'cultures').length,
    elevage: results.filter(r => r.type === 'elevage').length,
    cereales: results.filter(r => r.type === 'cereales').length,
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <Search size={26} style={{color:'#c9a84c'}}/> Recherche intelligente
        </h1>
        <p className="text-sm text-gray-500 mt-1">Recherchez dans Légumes & Fruits, Élevage et Céréales</p>
      </div>

      {/* Search bar */}
      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="Nom, propriétaire, commune, espèce, N° ID..."
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-gray-200 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
          />
        </div>
        <button onClick={handleSearch} disabled={loading}
          className="flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm shadow hover:scale-105 transition-all"
          style={{background:'#c9a84c', color:'#0d2b1a', opacity: loading ? 0.7 : 1}}>
          <Search size={16}/> {loading ? 'Recherche...' : 'Rechercher'}
        </button>
      </div>

      {/* Filter tabs */}
      {searched && (
        <div className="flex gap-2 mb-5 flex-wrap">
          {([['all','Tout',null],['cultures','Légumes & Fruits',Carrot],['elevage','Élevage',Beef],['cereales','Céréales',Wheat]] as any[]).map(([v,l,Icon]) => (
            <button key={v} onClick={() => setFilter(v)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all"
              style={{
                borderColor: filter===v ? '#c9a84c' : '#e5e7eb',
                background: filter===v ? 'rgba(201,168,76,0.12)' : 'white',
                color: filter===v ? '#0d2b1a' : '#6b7280',
              }}>
              {Icon && <Icon size={14}/>}
              {l} <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs" style={{background:'rgba(0,0,0,0.06)'}}>{counts[v as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Results */}
      {!searched ? (
        <div className="text-center py-20 text-gray-300">
          <div className="text-6xl mb-4">🔍</div>
          <p className="font-semibold text-gray-400">Lancez une recherche</p>
          <p className="text-sm mt-1 text-gray-300">Tapez un mot-clé et appuyez sur Entrée</p>
        </div>
      ) : loading ? (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
          <p className="text-sm text-gray-400">Recherche en cours...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">😕</div>
          <p className="font-semibold">Aucun résultat pour "<span className="text-gray-600">{query}</span>"</p>
          <p className="text-sm mt-1">Essayez un autre mot-clé</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-500 mb-3"><b>{filtered.length}</b> résultat(s) pour "<b>{query}</b>"</p>
          {filtered.map(r => {
            const cfg = TYPE_CONFIG[r.type]
            return (
              <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-4 flex items-center gap-4">
                {/* Type badge */}
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:cfg.bg}}>
                  <cfg.icon size={22} style={{color:cfg.color}}/>
                </div>

                {/* Photo */}
                {r.photo_proprietaire_url && (
                  <img src={r.photo_proprietaire_url} className="w-10 h-10 rounded-full object-cover border-2 flex-shrink-0" style={{borderColor:cfg.color+'44'}}/>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900">{r.nom}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{background:cfg.bg, color:cfg.color}}>{cfg.label}</span>
                    {r.espece && <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{r.espece}</span>}
                    {r.type_elevage && <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{r.type_elevage}</span>}
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 flex-wrap">
                    <span className="flex items-center gap-1"><User size={11}/> {r.proprietaire}{r.id_proprietaire ? ` · ID: ${r.id_proprietaire}` : ''}</span>
                    <span className="flex items-center gap-1"><MapPin size={11}/> {r.commune}, {r.wilaya}</span>
                    {r.production_3mois ? <span>📦 {r.production_3mois} {r.unite_production}/3mois</span> : null}
                    {r.nombre_tetes ? <span>🔢 {r.nombre_tetes} têtes</span> : null}
                    {r.superficie ? <span>📐 {r.superficie} ha</span> : null}
                    {r.created_by && <span className="flex items-center gap-1"><Calendar size={11}/> {r.created_by}</span>}
                  </div>
                </div>

                {/* Actions */}
                <button onClick={() => goToMap(r)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border-2 flex-shrink-0 hover:scale-105 transition-all"
                  style={{borderColor:cfg.color, color:cfg.color, background:cfg.bg}}>
                  <Map size={13}/> Voir sur carte
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
