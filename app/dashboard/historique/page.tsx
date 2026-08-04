'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  History, Search, Filter, Carrot, Beef, Wheat,
  Plus, Edit2, Trash2, MapPin, Clock, User,
  ChevronDown, ChevronUp, RefreshCw, Eye
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const ACTION_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  create: { label: 'Création',     color: '#16a34a', bg: '#f0fdf4', icon: Plus   },
  update: { label: 'Modification', color: '#d97706', bg: '#fffbeb', icon: Edit2  },
  delete: { label: 'Suppression',  color: '#dc2626', bg: '#fef2f2', icon: Trash2 },
}

const TABLE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  cultures_maraicheres: { label: 'Légumes & Fruits', color: '#f97316', bg: '#fff7ed', icon: Carrot },
  elevage_new:          { label: 'Élevage',           color: '#b45309', bg: '#fef3c7', icon: Beef   },
  cereales:             { label: 'Céréales',           color: '#a16207', bg: '#fefce8', icon: Wheat  },
}

function diffObjects(oldObj: any, newObj: any) {
  if (!oldObj || !newObj) return []
  const skip = ['updated_at', 'created_at', 'updated_by', 'created_by', 'updated_by_id', 'created_by_id']
  const keys = [...new Set([...Object.keys(oldObj), ...Object.keys(newObj)])]
  return keys
    .filter(k => !skip.includes(k) && JSON.stringify(oldObj[k]) !== JSON.stringify(newObj[k]))
    .map(k => ({ key: k, old: oldObj[k], new: newObj[k] }))
}

export default function HistoriquePage() {
  const supabase = createClient()
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<any>(null)

  // Filters
  const [search, setSearch] = useState('')
  const [filterAction, setFilterAction] = useState('all')
  const [filterTable, setFilterTable] = useState('all')
  const [filterDate, setFilterDate] = useState('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const PER_PAGE = 30

  const loadLogs = useCallback(async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(p)

      let q = supabase
        .from('activity_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500)

      // Non-admins see only their wilaya
      if (!['admin', 'superviseur'].includes(p?.role)) {
        q = q.eq('user_id', user.id)
      } else if (p?.role === 'superviseur') {
        q = q.eq('user_wilaya', p.wilaya)
      }

      const { data } = await q
      setLogs(data || [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { loadLogs() }, [loadLogs])

  // Filter logic
  const filtered = logs.filter(log => {
    const matchSearch = !search ||
      log.record_nom?.toLowerCase().includes(search.toLowerCase()) ||
      log.user_name?.toLowerCase().includes(search.toLowerCase())
    const matchAction = filterAction === 'all' || log.action === filterAction
    const matchTable  = filterTable  === 'all' || log.table_name === filterTable
    const matchDate = filterDate === 'all' || (() => {
      const d = new Date(log.created_at)
      const now = new Date()
      if (filterDate === 'today') return d.toDateString() === now.toDateString()
      if (filterDate === 'week')  return (now.getTime() - d.getTime()) < 7 * 86400000
      if (filterDate === 'month') return (now.getTime() - d.getTime()) < 30 * 86400000
      return true
    })()
    return matchSearch && matchAction && matchTable && matchDate
  })

  const paginated = filtered.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
  const totalPages = Math.ceil(filtered.length / PER_PAGE)

  // Stats
  const stats = {
    creates: filtered.filter(l => l.action === 'create').length,
    updates: filtered.filter(l => l.action === 'update').length,
    deletes: filtered.filter(l => l.action === 'delete').length,
    agents:  [...new Set(filtered.map(l => l.user_name).filter(Boolean))].length,
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <History size={26} style={{color:'#c9a84c'}}/> Historique des modifications
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Toutes les actions — qui a changé quoi, quand
          </p>
        </div>
        <button onClick={loadLogs} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 bg-white hover:bg-gray-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''}/> Actualiser
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Créations',     value: stats.creates, color: '#16a34a', bg: '#f0fdf4', icon: Plus   },
          { label: 'Modifications', value: stats.updates, color: '#d97706', bg: '#fffbeb', icon: Edit2  },
          { label: 'Suppressions',  value: stats.deletes, color: '#dc2626', bg: '#fef2f2', icon: Trash2 },
          { label: 'Agents actifs', value: stats.agents,  color: '#0369a1', bg: '#e0f2fe', icon: User   },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:s.bg}}>
              <s.icon size={18} style={{color:s.color}}/>
            </div>
            <div>
              <div className="text-2xl font-extrabold text-gray-900">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(0) }}
            placeholder="Rechercher par nom, agent..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
        </div>

        <select value={filterAction} onChange={e => { setFilterAction(e.target.value); setPage(0) }}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
          <option value="all">Toutes actions</option>
          <option value="create">Créations</option>
          <option value="update">Modifications</option>
          <option value="delete">Suppressions</option>
        </select>

        <select value={filterTable} onChange={e => { setFilterTable(e.target.value); setPage(0) }}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
          <option value="all">Tous secteurs</option>
          <option value="cultures_maraicheres">Légumes & Fruits</option>
          <option value="elevage_new">Élevage</option>
          <option value="cereales">Céréales</option>
        </select>

        <select value={filterDate} onChange={e => { setFilterDate(e.target.value); setPage(0) }}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
          <option value="all">Toute période</option>
          <option value="today">Aujourd'hui</option>
          <option value="week">7 derniers jours</option>
          <option value="month">30 derniers jours</option>
        </select>

        <div className="flex items-center gap-1 text-xs text-gray-400 ml-auto">
          <Filter size={12}/> {filtered.length} résultat(s)
        </div>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
          <p className="text-sm text-gray-400">Chargement...</p>
        </div>
      ) : paginated.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <History size={48} className="mx-auto mb-3 text-gray-200"/>
          <p className="font-bold text-gray-500">Aucune activité trouvée</p>
          <p className="text-sm text-gray-400 mt-1">Les modifications apparaîtront ici automatiquement</p>
        </div>
      ) : (
        <div className="space-y-2">
          {paginated.map(log => {
            const ac = ACTION_CONFIG[log.action] || ACTION_CONFIG.update
            const tc = TABLE_CONFIG[log.table_name] || { label: log.table_name, color: '#6b7280', bg: '#f9fafb', icon: History }
            const isExpanded = expanded === log.id
            const changes = log.action === 'update' ? diffObjects(log.old_data, log.new_data) : []

            return (
              <div key={log.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all">
                {/* Main row */}
                <div className="flex items-center gap-4 px-5 py-4">
                  {/* Action badge */}
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:ac.bg}}>
                    <ac.icon size={16} style={{color:ac.color}}/>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-800">{log.record_nom || '—'}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{background:ac.bg, color:ac.color}}>
                        {ac.label}
                      </span>
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold" style={{background:tc.bg, color:tc.color}}>
                        <tc.icon size={10}/> {tc.label}
                      </span>
                      {log.action === 'update' && changes.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                          {changes.length} champ(s) modifié(s)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-gray-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <User size={11}/> <b className="text-gray-600">{log.user_name || '—'}</b>
                      </span>
                      {log.user_wilaya && (
                        <span className="flex items-center gap-1">
                          <MapPin size={11}/> {log.user_wilaya}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={11}/> {new Date(log.created_at).toLocaleString('fr-DZ')}
                      </span>
                    </div>
                  </div>

                  {/* Expand button */}
                  {(changes.length > 0 || log.action === 'create' || log.action === 'delete') && (
                    <button onClick={() => setExpanded(isExpanded ? null : log.id)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 hover:bg-gray-50 flex-shrink-0">
                      <Eye size={12}/> Détails
                      {isExpanded ? <ChevronUp size={12}/> : <ChevronDown size={12}/>}
                    </button>
                  )}
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="px-5 pb-4 border-t border-gray-100 pt-3">
                    {log.action === 'update' && changes.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-2">Champs modifiés :</p>
                        <div className="space-y-1.5">
                          {changes.map(ch => (
                            <div key={ch.key} className="flex items-start gap-3 text-xs bg-gray-50 rounded-xl px-3 py-2">
                              <span className="font-semibold text-gray-600 min-w-32 flex-shrink-0">{ch.key}</span>
                              <span className="line-through text-red-400 flex-1 truncate">{String(ch.old ?? '—')}</span>
                              <span className="text-gray-400 flex-shrink-0">→</span>
                              <span className="font-semibold text-green-600 flex-1 truncate">{String(ch.new ?? '—')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {log.action === 'create' && log.new_data && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-2">Données créées :</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.entries(log.new_data)
                            .filter(([k]) => !['id','user_id','geometry','created_at','updated_at'].includes(k) && log.new_data[k])
                            .slice(0, 12)
                            .map(([k, v]) => (
                              <div key={k} className="flex gap-2 text-xs bg-green-50 rounded-lg px-3 py-1.5">
                                <span className="text-gray-500 font-medium">{k}:</span>
                                <span className="text-green-700 font-semibold truncate">{String(v)}</span>
                              </div>
                            ))
                          }
                        </div>
                      </div>
                    )}
                    {log.action === 'delete' && log.old_data && (
                      <div>
                        <p className="text-xs font-semibold text-gray-500 mb-2">Données supprimées :</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {Object.entries(log.old_data)
                            .filter(([k]) => !['id','user_id','geometry','created_at','updated_at'].includes(k) && log.old_data[k])
                            .slice(0, 12)
                            .map(([k, v]) => (
                              <div key={k} className="flex gap-2 text-xs bg-red-50 rounded-lg px-3 py-1.5">
                                <span className="text-gray-500 font-medium">{k}:</span>
                                <span className="text-red-600 font-semibold truncate">{String(v)}</span>
                              </div>
                            ))
                          }
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => setPage(p => Math.max(0, p-1))} disabled={page === 0}
            className="px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
            ← Précédent
          </button>
          <span className="text-sm text-gray-500 px-4">
            Page {page + 1} / {totalPages} — {filtered.length} entrée(s)
          </span>
          <button onClick={() => setPage(p => Math.min(totalPages-1, p+1))} disabled={page >= totalPages-1}
            className="px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 disabled:opacity-40 hover:bg-gray-50">
            Suivant →
          </button>
        </div>
      )}
    </div>
  )
}
