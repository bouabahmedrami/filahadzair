// app/dashboard/parcelles/page.tsx
'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import {
  Plus, MapPin, Search, Filter, Pencil, Trash2,
  Sprout, Loader2, Grid3X3, List, ChevronDown
} from 'lucide-react'
import { getParcelles, deleteParcelle } from '@/lib/api/parcelles'
import { formatSuperficie, formatDate, getTypeColor, getTypeLabel } from '@/lib/utils'
import { WILAYAS, CULTURES_PRINCIPALES } from '@/lib/algeria'
import { toast } from 'sonner'
import type { Parcelle } from '@/types'
import EditParcelleModal from '@/components/forms/EditParcelleModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import EmptyState from '@/components/ui/EmptyState'

type ViewMode = 'grid' | 'list'

export default function ParcellsPage() {
  const [parcelles, setParcelles] = useState<Parcelle[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')

  // Filters
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterWilaya, setFilterWilaya] = useState('')
  const [filterCulture, setFilterCulture] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Modals
  const [editTarget, setEditTarget] = useState<Parcelle | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Parcelle | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setParcelles(await getParcelles())
    } catch { toast.error('Erreur de chargement') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    return parcelles.filter(p => {
      const q = search.toLowerCase()
      const matchSearch = !q ||
        p.nom.toLowerCase().includes(q) ||
        p.proprietaire.toLowerCase().includes(q) ||
        p.commune.toLowerCase().includes(q) ||
        (p.culture_principale || '').toLowerCase().includes(q)
      const matchType = !filterType || p.type === filterType
      const matchWilaya = !filterWilaya || p.wilaya === filterWilaya
      const matchCulture = !filterCulture || p.culture_principale === filterCulture
      return matchSearch && matchType && matchWilaya && matchCulture
    })
  }, [parcelles, search, filterType, filterWilaya, filterCulture])

  const totalSuperficie = filtered.reduce((s, p) => s + (p.superficie || 0), 0)

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteParcelle(deleteTarget.id)
      toast.success(`"${deleteTarget.nom}" supprimée`)
      setDeleteTarget(null)
      load()
    } catch { toast.error('Erreur lors de la suppression') }
    finally { setDeleteLoading(false) }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Sprout className="text-green-600" size={26} /> Mes Parcelles
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {parcelles.length} parcelle{parcelles.length !== 1 ? 's' : ''} · {formatSuperficie(totalSuperficie)} au total
          </p>
        </div>
        <Link href="/dashboard/map"
          className="flex items-center gap-2 px-5 py-3 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
          <Plus size={16} /> Nouvelle parcelle
        </Link>
      </div>

      {/* Search + filters bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="form-input pl-9 text-sm"
              placeholder="Rechercher par nom, propriétaire, commune..." />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${showFilters ? 'bg-green-50 border-green-300 text-green-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            <Filter size={15} /> Filtres
            <ChevronDown size={14} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex border border-gray-200 rounded-xl overflow-hidden">
            <button onClick={() => setViewMode('grid')}
              className={`px-3 py-2 transition-colors ${viewMode === 'grid' ? 'bg-green-50 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}>
              <Grid3X3 size={16} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`px-3 py-2 transition-colors ${viewMode === 'list' ? 'bg-green-50 text-green-700' : 'text-gray-500 hover:bg-gray-50'}`}>
              <List size={16} />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            <div>
              <label className="form-label text-xs">Type</label>
              <select value={filterType} onChange={e => setFilterType(e.target.value)} className="form-select text-sm">
                <option value="">Tous les types</option>
                <option value="culture">Culture</option>
                <option value="paturage">Pâturage</option>
                <option value="verger">Verger</option>
                <option value="jachère">Jachère</option>
              </select>
            </div>
            <div>
              <label className="form-label text-xs">Wilaya</label>
              <select value={filterWilaya} onChange={e => setFilterWilaya(e.target.value)} className="form-select text-sm">
                <option value="">Toutes les wilayas</option>
                {WILAYAS.map(w => <option key={w.code} value={w.nom}>{w.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label text-xs">Culture</label>
              <select value={filterCulture} onChange={e => setFilterCulture(e.target.value)} className="form-select text-sm">
                <option value="">Toutes les cultures</option>
                {CULTURES_PRINCIPALES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        )}

        {(search || filterType || filterWilaya || filterCulture) && (
          <p className="text-xs text-gray-500">
            {filtered.length} résultat{filtered.length !== 1 ? 's' : ''} ·{' '}
            <button onClick={() => { setSearch(''); setFilterType(''); setFilterWilaya(''); setFilterCulture('') }}
              className="text-green-700 font-medium hover:underline">
              Effacer les filtres
            </button>
          </p>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={32} className="animate-spin text-green-600" />
        </div>
      ) : filtered.length === 0 && parcelles.length === 0 ? (
        <EmptyState
          emoji="🌾"
          title="Aucune parcelle enregistrée"
          description="Dessinez votre première parcelle sur la carte interactive"
          actionLabel="Aller sur la carte"
          actionHref="/dashboard/map"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">🔍</p>
          <p className="font-semibold">Aucun résultat</p>
          <p className="text-sm">Modifiez vos filtres pour voir d'autres parcelles</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(p => (
            <ParcelleCard key={p.id} parcelle={p}
              onEdit={() => setEditTarget(p)}
              onDelete={() => setDeleteTarget(p)} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Nom</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Propriétaire</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Type / Culture</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Superficie</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Localisation</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-gray-900">{p.nom}</td>
                  <td className="px-4 py-3 text-gray-600">{p.proprietaire}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                      style={{ background: getTypeColor(p.type) + '20', color: getTypeColor(p.type) }}>
                      {getTypeLabel(p.type)}
                    </span>
                    {p.culture_principale && (
                      <span className="ml-2 text-xs text-gray-500">{p.culture_principale}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700 font-medium">
                    {p.superficie ? formatSuperficie(p.superficie) : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    <span className="flex items-center gap-1"><MapPin size={12} /> {p.commune}, {p.wilaya}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => setEditTarget(p)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeleteTarget(p)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {editTarget && (
        <EditParcelleModal parcelle={editTarget}
          onSuccess={() => { setEditTarget(null); load() }}
          onClose={() => setEditTarget(null)} />
      )}
      {deleteTarget && (
        <ConfirmModal
          title="Supprimer la parcelle"
          message={`Êtes-vous sûr de vouloir supprimer "${deleteTarget.nom}" ? Cette action est irréversible.`}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)} />
      )}
    </div>
  )
}

function ParcelleCard({ parcelle: p, onEdit, onDelete }: { parcelle: Parcelle; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
      {/* Color header */}
      <div className="h-2 rounded-t-2xl" style={{ background: getTypeColor(p.type) }} />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 truncate">{p.nom}</h3>
            <p className="text-sm text-gray-500 truncate">👤 {p.proprietaire}</p>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
            <button onClick={onEdit}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
              <Pencil size={14} />
            </button>
            <button onClick={onDelete}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
              style={{ background: getTypeColor(p.type) + '20', color: getTypeColor(p.type) }}>
              {getTypeLabel(p.type)}
            </span>
            <span className="text-lg font-extrabold text-gray-900">
              {p.superficie ? formatSuperficie(p.superficie) : '—'}
            </span>
          </div>

          {p.culture_principale && (
            <p className="text-sm text-green-700 font-medium">🌱 {p.culture_principale}</p>
          )}

          <div className="flex items-center gap-1 text-xs text-gray-400 pt-1 border-t border-gray-50">
            <MapPin size={11} />
            <span className="truncate">{p.commune}, {p.wilaya}</span>
          </div>

          {p.notes && (
            <p className="text-xs text-gray-400 italic truncate">{p.notes}</p>
          )}
        </div>
      </div>
    </div>
  )
}
