// app/dashboard/apiculture/page.tsx
'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, MapPin, Search, Pencil, Trash2, Loader2, Grid3X3, List, Filter, ChevronDown } from 'lucide-react'
import { getRuchers, deleteRucher } from '@/lib/api/ruchers'
import { WILAYAS } from '@/lib/algeria'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { Rucher } from '@/types'
import EditRucherModal from '@/components/forms/EditRucherModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import EmptyState from '@/components/ui/EmptyState'

export default function ApiculturePage() {
  const [ruchers, setRuchers] = useState<Rucher[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const [search, setSearch] = useState('')
  const [filterWilaya, setFilterWilaya] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterTranshumance, setFilterTranshumance] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  const [editTarget, setEditTarget] = useState<Rucher | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Rucher | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try { setRuchers(await getRuchers()) }
    catch { toast.error('Erreur de chargement') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    return ruchers.filter(r => {
      const q = search.toLowerCase()
      const matchSearch = !q ||
        r.nom.toLowerCase().includes(q) ||
        r.proprietaire.toLowerCase().includes(q) ||
        r.commune.toLowerCase().includes(q) ||
        (r.type_miel || '').toLowerCase().includes(q)
      const matchWilaya = !filterWilaya || r.wilaya === filterWilaya
      const matchType = !filterType || r.type_ruche === filterType
      const matchTranshumance = !filterTranshumance ||
        (filterTranshumance === 'oui' ? r.transhumance : !r.transhumance)
      return matchSearch && matchWilaya && matchType && matchTranshumance
    })
  }, [ruchers, search, filterWilaya, filterType, filterTranshumance])

  const totalRuches = filtered.reduce((s, r) => s + r.nombre_ruches, 0)

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteRucher(deleteTarget.id)
      toast.success(`"${deleteTarget.nom}" supprimé`)
      setDeleteTarget(null)
      load()
    } catch { toast.error('Erreur lors de la suppression') }
    finally { setDeleteLoading(false) }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            🐝 Apiculture
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {ruchers.length} rucher{ruchers.length !== 1 ? 's' : ''} · {totalRuches} ruches au total
          </p>
        </div>
        <Link href="/dashboard/map"
          className="flex items-center gap-2 px-5 py-3 bg-yellow-600 text-white rounded-xl text-sm font-semibold hover:bg-yellow-700 transition-colors">
          <Plus size={16} /> Nouveau rucher
        </Link>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-yellow-50 rounded-2xl p-4 border border-yellow-100">
          <p className="text-2xl font-extrabold text-yellow-800">{ruchers.length}</p>
          <p className="text-sm text-yellow-700 font-medium">Ruchers</p>
        </div>
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
          <p className="text-2xl font-extrabold text-amber-800">{totalRuches}</p>
          <p className="text-sm text-amber-700 font-medium">Ruches total</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100">
          <p className="text-2xl font-extrabold text-orange-800">
            {ruchers.filter(r => r.transhumance).length}
          </p>
          <p className="text-sm text-orange-700 font-medium">🚚 Transhumants</p>
        </div>
      </div>

      {/* Search + filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="form-input pl-9 text-sm"
              placeholder="Nom, propriétaire, commune, type de miel..." />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${showFilters ? 'bg-yellow-50 border-yellow-300 text-yellow-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            <Filter size={15} /> Filtres
            <ChevronDown size={14} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex border border-gray-200 rounded-xl overflow-hidden">
            <button onClick={() => setViewMode('grid')}
              className={`px-3 py-2 transition-colors ${viewMode === 'grid' ? 'bg-yellow-50 text-yellow-700' : 'text-gray-500 hover:bg-gray-50'}`}>
              <Grid3X3 size={16} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`px-3 py-2 transition-colors ${viewMode === 'list' ? 'bg-yellow-50 text-yellow-700' : 'text-gray-500 hover:bg-gray-50'}`}>
              <List size={16} />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            <div>
              <label className="form-label text-xs">Type de ruche</label>
              <select value={filterType} onChange={e => setFilterType(e.target.value)} className="form-select text-sm">
                <option value="">Tous les types</option>
                <option value="moderne">Moderne</option>
                <option value="traditionnelle">Traditionnelle</option>
                <option value="mixte">Mixte</option>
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
              <label className="form-label text-xs">Transhumance</label>
              <select value={filterTranshumance} onChange={e => setFilterTranshumance(e.target.value)} className="form-select text-sm">
                <option value="">Tous</option>
                <option value="oui">Transhumants uniquement</option>
                <option value="non">Fixes uniquement</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 size={32} className="animate-spin text-yellow-600" />
        </div>
      ) : filtered.length === 0 && ruchers.length === 0 ? (
        <EmptyState
          emoji="🐝"
          title="Aucun rucher enregistré"
          description="Placez votre premier rucher sur la carte interactive"
          actionLabel="Aller sur la carte"
          actionHref="/dashboard/map"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">🔍</p>
          <p className="font-semibold">Aucun résultat</p>
          <p className="text-sm">Modifiez vos filtres</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(r => (
            <RucherCard key={r.id} rucher={r}
              onEdit={() => setEditTarget(r)}
              onDelete={() => setDeleteTarget(r)} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Nom</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Propriétaire</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ruches</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Type / Miel</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Localisation</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">{r.nom}</p>
                    {r.transhumance && <span className="text-xs text-blue-600">🚚 Transhumant</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.proprietaire}</td>
                  <td className="px-4 py-3">
                    <span className="text-xl font-extrabold text-yellow-700">{r.nombre_ruches}</span>
                    <span className="text-xs text-gray-400 ml-1">ruches</span>
                  </td>
                  <td className="px-4 py-3">
                    {r.type_ruche && (
                      <span className="px-2 py-1 bg-yellow-50 text-yellow-800 rounded-full text-xs font-medium">
                        {r.type_ruche}
                      </span>
                    )}
                    {r.type_miel && <p className="text-xs text-gray-500 mt-0.5">🍯 {r.type_miel}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    <span className="flex items-center gap-1"><MapPin size={11} /> {r.commune}, {r.wilaya}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => setEditTarget(r)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeleteTarget(r)}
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

      {editTarget && (
        <EditRucherModal rucher={editTarget}
          onSuccess={() => { setEditTarget(null); load() }}
          onClose={() => setEditTarget(null)} />
      )}
      {deleteTarget && (
        <ConfirmModal
          title="Supprimer le rucher"
          message={`Êtes-vous sûr de vouloir supprimer "${deleteTarget.nom}" ?`}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)} />
      )}
    </div>
  )
}

function RucherCard({ rucher: r, onEdit, onDelete }: { rucher: Rucher; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group overflow-hidden">
      <div className="h-2 bg-gradient-to-r from-yellow-400 to-amber-500" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 truncate flex items-center gap-2">
              🐝 {r.nom}
              {r.transhumance && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">🚚 Transhumant</span>
              )}
            </h3>
            <p className="text-sm text-gray-500">👤 {r.proprietaire}</p>
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
            <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
              <Pencil size={14} />
            </button>
            <button onClick={onDelete} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-3xl font-extrabold text-yellow-700">{r.nombre_ruches}</p>
            <p className="text-xs text-gray-400">ruches</p>
          </div>
          <div className="text-right">
            {r.type_ruche && (
              <span className="px-2.5 py-1 bg-yellow-50 text-yellow-800 rounded-full text-xs font-semibold">
                {r.type_ruche}
              </span>
            )}
          </div>
        </div>

        {r.type_miel && (
          <p className="text-sm text-amber-700 font-medium mb-2">🍯 {r.type_miel}</p>
        )}

        <div className="flex items-center gap-1 text-xs text-gray-400 pt-2 border-t border-gray-50">
          <MapPin size={11} />
          <span className="truncate">{r.commune}, {r.wilaya}</span>
        </div>
      </div>
    </div>
  )
}
