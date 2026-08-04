// app/partage/[token]/page.tsx
// Public read-only view — no authentication required
'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Leaf, Sprout, Hexagon, Beef, BarChart3,
  MapPin, Calendar, Eye, Clock, Shield,
  Loader2, AlertTriangle, User, ChevronDown, ChevronUp
} from 'lucide-react'
import { getSharedData } from '@/lib/api/sharing'
import { formatDate, formatSuperficie } from '@/lib/utils'
import type { SharedData } from '@/types'

// Lazy-load the map so SSR doesn't break
const SharedMapView = dynamic(() => import('@/components/map/SharedMapView'), { ssr: false })

export default function SharedPage() {
  const { token } = useParams<{ token: string }>()
  const [data, setData]     = useState<SharedData | null>(null)
  const [error, setError]   = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'map' | 'parcelles' | 'ruchers' | 'elevage' | 'stats'>('map')

  useEffect(() => {
    getSharedData(token)
      .then(d => {
        setData(d)
        // Auto-select first available tab
        if (!d.link.share_parcelles && !d.link.share_ruchers && !d.link.share_elevage) setActiveTab('stats')
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3 animate-pulse">
          <Leaf size={28} className="text-green-700" />
        </div>
        <p className="text-gray-500 font-medium">Chargement des données partagées...</p>
      </div>
    </div>
  )

  if (error || !data) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center border border-red-100">
        <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={28} className="text-red-500" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Lien invalide ou expiré</h2>
        <p className="text-gray-500 text-sm">{error || 'Ce lien de partage n\'existe pas ou n\'est plus actif.'}</p>
        <div className="mt-6 p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs text-gray-400">
          <Shield size={12} className="inline mr-1" />
          FilahaDzair — Plateforme agricole sécurisée
        </div>
      </div>
    </div>
  )

  const { link, owner, parcelles, ruchers, elevage } = data
  const totalSup   = parcelles.reduce((s, p) => s + (p.superficie || 0), 0)
  const totalRuches = ruchers.reduce((s, r) => s + r.nombre_ruches, 0)
  const totalTetes  = elevage.reduce((s, e) => s + e.nombre_tetes, 0)

  const availableTabs = [
    { key: 'map'      as const, label: 'Carte',        icon: MapPin    },
    link.share_parcelles && { key: 'parcelles' as const, label: `Parcelles (${parcelles.length})`, icon: Sprout },
    link.share_ruchers   && { key: 'ruchers'   as const, label: `Ruchers (${ruchers.length})`,     icon: Hexagon },
    link.share_elevage   && { key: 'elevage'   as const, label: `Élevage (${elevage.length})`,     icon: Beef },
    link.share_stats     && { key: 'stats'     as const, label: 'Statistiques',                    icon: BarChart3 },
  ].filter(Boolean) as { key: typeof activeTab; label: string; icon: any }[]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-green-700 rounded-xl flex items-center justify-center shrink-0">
              <Leaf size={18} className="text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-tight">{link.label}</p>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <User size={10} /> {owner.full_name}
                {owner.wilaya && <><span className="text-gray-300">•</span><MapPin size={10} /> {owner.wilaya}</>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 bg-green-50 text-green-700 rounded-full font-medium border border-green-100">
              <Shield size={11} /> Lecture seule
            </span>
            <span className="flex items-center gap-1">
              <Eye size={12} /> {link.view_count} vue{link.view_count !== 1 ? 's' : ''}
            </span>
            {link.expires_at && (
              <span className="hidden sm:flex items-center gap-1 text-amber-600">
                <Clock size={12} /> Expire {formatDate(link.expires_at)}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        {link.description && (
          <div className="max-w-6xl mx-auto px-4 pb-2">
            <p className="text-xs text-gray-500 italic">"{link.description}"</p>
          </div>
        )}

        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto pb-0">
          {availableTabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                activeTab === tab.key
                  ? 'border-green-600 text-green-800'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}>
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* KPI strip */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-6 overflow-x-auto">
          {link.share_parcelles && (
            <>
              <KpiPill icon={Sprout} value={String(parcelles.length)} label="parcelles" color="green" />
              <KpiPill icon={MapPin}  value={formatSuperficie(totalSup)} label="superficie" color="blue" />
            </>
          )}
          {link.share_ruchers && (
            <KpiPill icon={Hexagon} value={String(totalRuches)} label="ruches" color="yellow" />
          )}
          {link.share_elevage && (
            <KpiPill icon={Beef} value={String(totalTetes)} label="têtes bétail" color="orange" />
          )}
          <div className="ml-auto text-xs text-gray-400 flex items-center gap-1 shrink-0">
            <Calendar size={11} />
            Données du {new Date().toLocaleDateString('fr-DZ')}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'map' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ height: '60vh' }}>
            <SharedMapView parcelles={parcelles} ruchers={ruchers} elevage={elevage} />
          </div>
        )}

        {activeTab === 'parcelles' && link.share_parcelles && (
          <SharedTable
            title="Parcelles agricoles"
            icon={<Sprout size={18} className="text-green-700" />}
            headers={['Nom', 'Type', 'Culture', 'Superficie', 'Wilaya', 'Commune']}
            rows={parcelles.map(p => [
              p.nom, p.type, p.culture_principale || '—',
              formatSuperficie(p.superficie), p.wilaya, p.commune
            ])}
            empty="Aucune parcelle partagée"
          />
        )}

        {activeTab === 'ruchers' && link.share_ruchers && (
          <SharedTable
            title="Ruchers apicoles"
            icon={<Hexagon size={18} className="text-yellow-700" />}
            headers={['Nom', 'Nb ruches', 'Type ruche', 'Miel', 'Transhumance', 'Wilaya']}
            rows={ruchers.map(r => [
              r.nom, String(r.nombre_ruches), r.type_ruche || '—',
              r.type_miel || '—', r.transhumance ? 'Oui' : 'Non', r.wilaya
            ])}
            empty="Aucun rucher partagé"
          />
        )}

        {activeTab === 'elevage' && link.share_elevage && (
          <SharedTable
            title="Élevage bovin"
            icon={<Beef size={18} className="text-orange-700" />}
            headers={['Nom', 'Type', 'Race', 'Nb têtes', 'Pâturage', 'Wilaya']}
            rows={elevage.map(e => [
              e.nom, e.type, e.race || '—', String(e.nombre_tetes),
              e.superficie_paturage ? formatSuperficie(e.superficie_paturage) : '—', e.wilaya
            ])}
            empty="Aucun élevage partagé"
          />
        )}

        {activeTab === 'stats' && link.share_stats && (
          <SharedStats parcelles={parcelles} ruchers={ruchers} elevage={elevage} />
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-gray-400 border-t border-gray-100">
        <p className="flex items-center justify-center gap-1.5">
          <Leaf size={12} className="text-green-600" />
          Partagé via <strong className="text-green-700">FilahaDzair</strong> — Geo Dzair Solutions
          <span className="text-gray-300">•</span>
          <Shield size={11} /> Accès en lecture seule
        </p>
      </footer>
    </div>
  )
}

// ─── KPI pill ──────────────────────────────────────────────────────────────────
function KpiPill({ icon: Icon, value, label, color }: { icon: any; value: string; label: string; color: string }) {
  const colors: Record<string, string> = {
    green:  'bg-green-50  text-green-800  border-green-100',
    blue:   'bg-blue-50   text-blue-800   border-blue-100',
    yellow: 'bg-yellow-50 text-yellow-800 border-yellow-100',
    orange: 'bg-orange-50 text-orange-800 border-orange-100',
  }
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shrink-0 ${colors[color]}`}>
      <Icon size={13} />
      <span>{value}</span>
      <span className="font-normal opacity-70">{label}</span>
    </div>
  )
}

// ─── Shared data table ────────────────────────────────────────────────────────
function SharedTable({ title, icon, headers, rows, empty }: {
  title: string; icon: React.ReactNode
  headers: string[]; rows: string[][]
  empty: string
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-gray-50">
        {icon}
        <h2 className="font-bold text-gray-800">{title}</h2>
        <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">{rows.length}</span>
      </div>
      {rows.length === 0 ? (
        <div className="text-center py-10 text-gray-400 text-sm">{empty}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {headers.map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'}>
                  {row.map((cell, j) => (
                    <td key={j} className={`px-5 py-3 text-gray-700 ${j === 0 ? 'font-semibold' : ''}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Stats view ───────────────────────────────────────────────────────────────
function SharedStats({ parcelles, ruchers, elevage }: { parcelles: any[]; ruchers: any[]; elevage: any[] }) {
  const totalSup    = parcelles.reduce((s, p) => s + (p.superficie || 0), 0)
  const totalRuches = ruchers.reduce((s, r) => s + r.nombre_ruches, 0)
  const totalTetes  = elevage.reduce((s, e) => s + e.nombre_tetes, 0)

  const cultures: Record<string, number> = {}
  parcelles.forEach(p => {
    const c = p.culture_principale || 'Autre'
    cultures[c] = (cultures[c] || 0) + (p.superficie || 0)
  })

  const kpis = [
    { label: 'Parcelles',       value: String(parcelles.length), unit: 'parcelles',  color: 'bg-green-100 text-green-800',  icon: Sprout },
    { label: 'Superficie tot.', value: totalSup.toFixed(1),      unit: 'hectares',   color: 'bg-blue-100 text-blue-800',    icon: MapPin },
    { label: 'Total ruches',    value: String(totalRuches),      unit: 'ruches',     color: 'bg-yellow-100 text-yellow-800',icon: Hexagon },
    { label: 'Têtes bétail',    value: String(totalTetes),       unit: 'têtes',      color: 'bg-orange-100 text-orange-800',icon: Beef },
  ]

  return (
    <div className="space-y-6">
      {/* KPIs grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`rounded-2xl p-5 ${k.color} border border-white/50`}>
            <k.icon size={20} className="mb-2 opacity-70" />
            <p className="text-3xl font-extrabold">{k.value}</p>
            <p className="text-xs font-medium opacity-70 mt-0.5">{k.unit}</p>
            <p className="text-xs font-semibold mt-2">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Cultures breakdown */}
      {Object.keys(cultures).length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-gray-50">
            <Sprout size={16} className="text-green-700" />
            <h3 className="font-bold text-gray-800 text-sm">Répartition des cultures</h3>
          </div>
          <div className="p-5 space-y-3">
            {Object.entries(cultures)
              .sort(([,a], [,b]) => b - a)
              .map(([culture, sup]) => (
                <div key={culture} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700 w-36 shrink-0 truncate">{culture}</span>
                  <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${(sup / totalSup) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-20 text-right shrink-0">
                    {sup.toFixed(1)} ha ({((sup / totalSup) * 100).toFixed(0)}%)
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Wilayas */}
      {parcelles.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-gray-50">
            <MapPin size={16} className="text-blue-600" />
            <h3 className="font-bold text-gray-800 text-sm">Zones géographiques</h3>
          </div>
          <div className="px-6 py-4 flex flex-wrap gap-2">
            {[...new Set([
              ...parcelles.map(p => p.wilaya),
              ...ruchers.map(r => r.wilaya),
              ...elevage.map(e => e.wilaya),
            ])].filter(Boolean).map(w => (
              <span key={w} className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full border border-blue-100">
                📍 {w}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
