'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users, BarChart2, MapPin, Shield, UserCheck, UserX, Package,
  Search, Filter, Edit2, Trash2, Plus, Eye, TrendingUp,
  Carrot, Beef, Wheat, AlertTriangle, RefreshCw, Crown,
  CheckCircle, XCircle, Clock
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  agent:       { label: 'Agent DSA',          color: '#0369a1', bg: '#e0f2fe' },
  inspecteur:  { label: 'Inspecteur',         color: '#7c3aed', bg: '#ede9fe' },
  superviseur: { label: 'Superviseur Wilaya', color: '#c9a84c', bg: 'rgba(201,168,76,0.15)' },
  admin:       { label: 'Admin National',     color: '#0d2b1a', bg: 'rgba(13,43,26,0.1)' },
}

type AdminTab = 'overview' | 'agents' | 'activity'

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<AdminTab>('overview')
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/auth/login'); return }
      const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!p || !['admin', 'superviseur'].includes(p.role)) {
        toast.error('Accès refusé — Admin seulement')
        router.push('/dashboard')
        return
      }
      setProfile(p)
      setLoading(false)
    }
    checkAccess()
  }, [])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"/>
    </div>
  )

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Crown size={26} style={{color:'#c9a84c'}}/> Administration
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {profile.role === 'admin' ? 'Vue nationale — tous les agents et wilayas' : `Superviseur — Wilaya ${profile.wilaya}`}
          </p>
        </div>
        <span className="px-4 py-2 rounded-xl text-sm font-bold" style={{background:ROLE_CONFIG[profile.role]?.bg, color:ROLE_CONFIG[profile.role]?.color}}>
          {ROLE_CONFIG[profile.role]?.label}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-2xl mb-6 w-fit">
        {[
          { id: 'overview', label: 'Vue globale',    icon: BarChart2 },
          { id: 'agents',   label: 'Agents',         icon: Users },
          { id: 'activity', label: 'Activité',       icon: Clock },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id as AdminTab)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: tab === t.id ? 'white' : 'transparent',
              color: tab === t.id ? '#0d2b1a' : '#6b7280',
              boxShadow: tab === t.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}>
            <t.icon size={15}/> {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab profile={profile}/>}
      {tab === 'agents'   && <AgentsTab   profile={profile}/>}
      {tab === 'activity' && <ActivityTab profile={profile}/>}
    </div>
  )
}

// ─── OVERVIEW TAB ──────────────────────────────────────────────────────────────
function OverviewTab({ profile }: { profile: any }) {
  const supabase = createClient()
  const [stats, setStats] = useState<any[]>([])
  const [totals, setTotals] = useState<any>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const isAdmin = profile.role === 'admin'

        const [c, e, cer, agents, prod] = await Promise.all([
          isAdmin
            ? supabase.from('cultures_maraicheres').select('wilaya, superficie, production_3mois')
            : supabase.from('cultures_maraicheres').select('wilaya, superficie, production_3mois').eq('wilaya', profile.wilaya),
          isAdmin
            ? supabase.from('elevage_new').select('wilaya, nombre_tetes, production_3mois')
            : supabase.from('elevage_new').select('wilaya, nombre_tetes, production_3mois').eq('wilaya', profile.wilaya),
          isAdmin
            ? supabase.from('cereales').select('wilaya, superficie, production_3mois')
            : supabase.from('cereales').select('wilaya, superficie, production_3mois').eq('wilaya', profile.wilaya),
          isAdmin
            ? supabase.from('profiles').select('wilaya, role, is_active')
            : supabase.from('profiles').select('wilaya, role, is_active').eq('wilaya', profile.wilaya),
          supabase.from('exploitation_produits').select('record_type, quantite, prix_unitaire'),
        ])

        const cData = c.data || []
        const eData = e.data || []
        const cerData = cer.data || []
        const aData = agents.data || []

        // Group by wilaya
        const wilayas = [...new Set([...cData, ...eData, ...cerData, ...aData].map(r => r.wilaya).filter(Boolean))]
        const byWilaya = wilayas.map(w => ({
          wilaya: w,
          cultures: cData.filter(r => r.wilaya === w).length,
          elevage: eData.filter(r => r.wilaya === w).length,
          cereales: cerData.filter(r => r.wilaya === w).length,
          agents: aData.filter(r => r.wilaya === w).length,
          production: [
            ...cData.filter(r => r.wilaya === w).map(r => parseFloat(r.production_3mois) || 0),
            ...eData.filter(r => r.wilaya === w).map(r => parseFloat(r.production_3mois) || 0),
            ...cerData.filter(r => r.wilaya === w).map(r => parseFloat(r.production_3mois) || 0),
          ].reduce((a, b) => a + b, 0),
        })).sort((a, b) => (b.cultures + b.elevage + b.cereales) - (a.cultures + a.elevage + a.cereales))

        setStats(byWilaya)
        const prodData = prod.data || []
        const totalProduits = prodData.length
        const valeurProduits = prodData.reduce((s:number,p:any)=>(s+(parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0)),0)

        setTotals({
          cultures: cData.length,
          produits: totalProduits,
          valeurProduits,
          elevage: eData.length,
          cereales: cerData.length,
          agents: aData.length,
          active_agents: aData.filter(a => a.is_active !== false).length,
          production: [...cData, ...eData, ...cerData].reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0),
        })
      } finally { setLoading(false) }
    }
    load()
  }, [])

  if (loading) return <div className="text-center py-12"><div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto"/></div>

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Agents', value: totals.agents, sub: `${totals.active_agents} actifs`, icon: Users, color: '#0369a1', bg: '#e0f2fe' },
          { label: 'Légumes & Fruits', value: totals.cultures, sub: 'enregistrements', icon: Carrot, color: '#f97316', bg: '#fff7ed' },
          { label: 'Élevage', value: totals.elevage, sub: 'exploitations', icon: Beef, color: '#b45309', bg: '#fef3c7' },
          { label: 'Céréales', value: totals.cereales, sub: 'parcelles', icon: Wheat, color: '#a16207', bg: '#fefce8' },
          { label: 'Total enreg.', value: totals.cultures + totals.elevage + totals.cereales, sub: 'tous secteurs', icon: BarChart2, color: '#0d2b1a', bg: 'rgba(13,43,26,0.08)' },
          { label: 'Produits', value: totals.produits ?? 0, sub: totals.valeurProduits>0?(totals.valeurProduits/1000).toFixed(0)+' kDA':'tous secteurs', icon: Package, color: '#7c3aed', bg: '#ede9fe' },
          { label: 'Production', value: totals.production?.toFixed(0) + ' T', sub: 'par trimestre', icon: TrendingUp, color: '#c9a84c', bg: 'rgba(201,168,76,0.12)' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{background:k.bg}}>
              <k.icon size={18} style={{color:k.color}}/>
            </div>
            <div className="text-2xl font-extrabold text-gray-900">{k.value}</div>
            <div className="text-xs font-semibold text-gray-600 mt-0.5">{k.label}</div>
            <div className="text-xs text-gray-400">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Wilaya table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-800 flex items-center gap-2">
            <MapPin size={16} style={{color:'#c9a84c'}}/> Répartition par wilaya
          </h2>
          <span className="text-xs text-gray-400">{stats.length} wilaya(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead style={{background:'#0d2b1a'}}>
              <tr>
                {['Wilaya','Agents','Légumes & Fruits','Élevage','Céréales','Total','Production (T/3mois)'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap" style={{color:'#c9a84c'}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.map((w, i) => (
                <tr key={w.wilaya} className={`${i%2===0?'bg-white':'bg-gray-50'} hover:bg-yellow-50 transition-colors`}>
                  <td className="px-4 py-3 font-bold text-gray-800 flex items-center gap-2">
                    <MapPin size={13} style={{color:'#c9a84c'}}/> {w.wilaya}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-blue-700 font-semibold">
                      <Users size={13}/> {w.agents}
                    </span>
                  </td>
                  <td className="px-4 py-3"><span className="px-2 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700">{w.cultures}</span></td>
                  <td className="px-4 py-3"><span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">{w.elevage}</span></td>
                  <td className="px-4 py-3"><span className="px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">{w.cereales}</span></td>
                  <td className="px-4 py-3 font-bold text-gray-700">{w.cultures + w.elevage + w.cereales}</td>
                  <td className="px-4 py-3 font-bold" style={{color:'#c9a84c'}}>{w.production.toFixed(1)} T</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── AGENTS TAB ────────────────────────────────────────────────────────────────
function AgentsTab({ profile }: { profile: any }) {
  const supabase = createClient()
  const [agents, setAgents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('all')
  const [filterWilaya, setFilterWilaya] = useState(profile.role === 'admin' ? 'all' : profile.wilaya)
  const [editAgent, setEditAgent] = useState<any>(null)
  const [showAdd, setShowAdd] = useState(false)

  const load = async () => {
    setLoading(true)
    let q = supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (profile.role !== 'admin') q = q.eq('wilaya', profile.wilaya)
    const { data } = await q
    setAgents(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const toggleActive = async (agent: any) => {
    await supabase.from('profiles').update({ is_active: !agent.is_active }).eq('id', agent.id)
    toast.success(agent.is_active ? '🔒 Agent désactivé' : '✅ Agent activé')
    load()
  }

  const deleteAgent = async (id: string) => {
    if (!confirm('Supprimer cet agent ?')) return
    await supabase.from('profiles').delete().eq('id', id)
    toast.success('🗑️ Agent supprimé')
    load()
  }

  const wilayas = [...new Set(agents.map(a => a.wilaya).filter(Boolean))].sort()

  const filtered = agents.filter(a => {
    const matchSearch = a.full_name?.toLowerCase().includes(search.toLowerCase()) || a.email?.toLowerCase().includes(search.toLowerCase())
    const matchRole = filterRole === 'all' || a.role === filterRole
    const matchWilaya = filterWilaya === 'all' || a.wilaya === filterWilaya
    return matchSearch && matchRole && matchWilaya
  })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un agent..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
        </div>
        <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
          className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
          <option value="all">Tous les rôles</option>
          {Object.entries(ROLE_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
        </select>
        {profile.role === 'admin' && (
          <select value={filterWilaya} onChange={e => setFilterWilaya(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
            <option value="all">Toutes les wilayas</option>
            {wilayas.map(w => <option key={w}>{w}</option>)}
          </select>
        )}
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all ml-auto"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          <Plus size={14}/> Ajouter agent
        </button>
        <button onClick={load} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''}/>
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total', value: filtered.length, color: '#0d2b1a' },
          { label: 'Actifs', value: filtered.filter(a => a.is_active !== false).length, color: '#16a34a' },
          { label: 'Inactifs', value: filtered.filter(a => a.is_active === false).length, color: '#dc2626' },
          { label: 'Wilayas', value: [...new Set(filtered.map(a => a.wilaya))].filter(Boolean).length, color: '#c9a84c' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 p-3 text-center shadow-sm">
            <div className="text-xl font-extrabold" style={{color:s.color}}>{s.value}</div>
            <div className="text-xs text-gray-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Agents table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead style={{background:'#0d2b1a'}}>
            <tr>
              {['Agent','Rôle','Wilaya','Données saisies','Statut','Inscrit le','Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap" style={{color:'#c9a84c'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Chargement...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-gray-400">
                <Users size={40} className="mx-auto mb-2 opacity-20"/>
                <p>Aucun agent trouvé</p>
              </td></tr>
            ) : filtered.map((a, i) => {
              const rc = ROLE_CONFIG[a.role] || ROLE_CONFIG.agent
              const initials = a.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0,2) || '?'
              return (
                <tr key={a.id} className={`${i%2===0?'bg-white':'bg-gray-50'} hover:bg-yellow-50 transition-colors ${a.is_active===false?'opacity-60':''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {a.avatar_url
                        ? <img src={a.avatar_url} className="w-9 h-9 rounded-xl object-cover"/>
                        : <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-xs flex-shrink-0"
                            style={{background:'linear-gradient(135deg,#1a4a2e,#0d2b1a)'}}>{initials}</div>
                      }
                      <div>
                        <div className="font-semibold text-gray-800">{a.full_name}</div>
                        <div className="text-xs text-gray-400">{a.email}</div>
                        {a.phone && <div className="text-xs text-gray-400">{a.phone}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs font-bold" style={{background:rc.bg, color:rc.color}}>
                      {rc.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-gray-700">
                      <MapPin size={12} className="text-gray-400"/> {a.wilaya || '—'}
                    </div>
                    {a.commune && <div className="text-xs text-gray-400 ml-4">{a.commune}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-orange-50 text-orange-600 font-semibold">
                        <Carrot size={10}/> {a.cultures_count || 0}
                      </span>
                      <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-amber-50 text-amber-600 font-semibold">
                        <Beef size={10}/> {a.elevage_count || 0}
                      </span>
                      <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-yellow-50 text-yellow-600 font-semibold">
                        <Wheat size={10}/> {a.cereales_count || 0}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {a.is_active !== false
                      ? <span className="flex items-center gap-1 text-xs font-bold text-green-600"><CheckCircle size={13}/> Actif</span>
                      : <span className="flex items-center gap-1 text-xs font-bold text-red-500"><XCircle size={13}/> Inactif</span>
                    }
                    {a.last_seen && <div className="text-xs text-gray-400 mt-0.5">Vu: {new Date(a.last_seen).toLocaleDateString('fr-DZ')}</div>}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {a.created_at ? new Date(a.created_at).toLocaleDateString('fr-DZ') : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button onClick={() => setEditAgent(a)} className="p-1.5 rounded-lg hover:bg-yellow-50" style={{color:'#c9a84c'}} title="Modifier">
                        <Edit2 size={14}/>
                      </button>
                      <button onClick={() => toggleActive(a)}
                        className={`p-1.5 rounded-lg ${a.is_active!==false?'hover:bg-red-50 text-red-400':'hover:bg-green-50 text-green-500'}`}
                        title={a.is_active!==false?'Désactiver':'Activer'}>
                        {a.is_active!==false ? <UserX size={14}/> : <UserCheck size={14}/>}
                      </button>
                      {profile.role === 'admin' && (
                        <button onClick={() => deleteAgent(a.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400" title="Supprimer">
                          <Trash2 size={14}/>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {editAgent && <EditAgentModal agent={editAgent} onClose={() => setEditAgent(null)} onSaved={load} callerRole={profile.role}/>}
      {showAdd && <AddAgentModal onClose={() => setShowAdd(false)} onSaved={load} defaultWilaya={profile.role!=='admin'?profile.wilaya:''}/>}
    </div>
  )
}

// ─── EDIT AGENT MODAL ──────────────────────────────────────────────────────────
function EditAgentModal({ agent, onClose, onSaved, callerRole }: { agent: any; onClose: () => void; onSaved: () => void; callerRole: string }) {
  const supabase = createClient()
  const [form, setForm] = useState({ full_name: agent.full_name||'', role: agent.role||'agent', wilaya: agent.wilaya||'', notes: agent.notes||'' })
  const [saving, setSaving] = useState(false)
  const u = (f: string, v: string) => setForm(p => ({...p, [f]: v}))

  const handleSave = async () => {
    setSaving(true)
    try {
      const { error } = await supabase.from('profiles').update(form).eq('id', agent.id)
      if (error) throw error
      toast.success('✅ Agent mis à jour !')
      onSaved(); onClose()
    } catch (e: any) { toast.error(e.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Edit2 size={16} style={{color:'#c9a84c'}}/> Modifier agent</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Nom complet</label>
            <input value={form.full_name} onChange={e=>u('full_name',e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
          </div>
          {callerRole === 'admin' && (
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Rôle</label>
              <select value={form.role} onChange={e=>u('role',e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
                {Object.entries(ROLE_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
            <textarea value={form.notes} onChange={e=>u('notes',e.target.value)} rows={2}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 resize-none" placeholder="Notes internes..."/>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">Annuler</button>
          <button onClick={handleSave} disabled={saving}
            className="px-6 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
            style={{background:'#c9a84c', color:'#0d2b1a'}}>
            {saving ? 'Enregistrement...' : 'Sauvegarder'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── ADD AGENT MODAL ───────────────────────────────────────────────────────────
function AddAgentModal({ onClose, onSaved, defaultWilaya }: { onClose: () => void; onSaved: () => void; defaultWilaya: string }) {
  const supabase = createClient()
  const [form, setForm] = useState({ email: '', full_name: '', role: 'agent', wilaya: defaultWilaya, password: '' })
  const [saving, setSaving] = useState(false)
  const u = (f: string, v: string) => setForm(p => ({...p, [f]: v}))

  const handleCreate = async () => {
    if (!form.email || !form.full_name || !form.password) { toast.error('Remplissez tous les champs'); return }
    if (form.password.length < 6) { toast.error('Mot de passe min 6 caractères'); return }
    setSaving(true)
    try {
      // Create user via Supabase admin (needs service role — here we use signUp)
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.full_name, role: form.role, wilaya: form.wilaya }
        }
      })
      if (error) throw error
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email: form.email,
          full_name: form.full_name,
          role: form.role,
          wilaya: form.wilaya,
        })
      }
      toast.success('✅ Agent créé ! Il doit confirmer son email.')
      onSaved(); onClose()
    } catch (e: any) { toast.error(e.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.5)'}}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Plus size={16} style={{color:'#c9a84c'}}/> Ajouter un agent</h3>
        <div className="space-y-3">
          {[
            { key:'full_name', label:'Nom complet', type:'text', placeholder:'Ahmed Bouabid' },
            { key:'email',     label:'Email',       type:'email', placeholder:'agent@dsa.dz' },
            { key:'password',  label:'Mot de passe', type:'password', placeholder:'Min 6 caractères' },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">{f.label}</label>
              <input type={f.type} value={(form as any)[f.key]} onChange={e=>u(f.key,e.target.value)}
                placeholder={f.placeholder}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
            </div>
          ))}
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Rôle</label>
            <select value={form.role} onChange={e=>u('role',e.target.value)} className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
              {Object.entries(ROLE_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
            </select>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-600">
            💡 L'agent recevra un email de confirmation. Il peut ensuite se connecter avec ces identifiants.
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">Annuler</button>
          <button onClick={handleCreate} disabled={saving}
            className="px-6 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
            style={{background:'#c9a84c', color:'#0d2b1a'}}>
            {saving ? 'Création...' : 'Créer agent'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── ACTIVITY TAB ──────────────────────────────────────────────────────────────
function ActivityTab({ profile }: { profile: any }) {
  const supabase = createClient()
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      let q = supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(100)
      if (profile.role !== 'admin') q = q.eq('user_wilaya', profile.wilaya)
      const { data } = await q
      setLogs(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const ACTION_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    create: { label: 'Création',     color: '#16a34a', bg: '#f0fdf4' },
    update: { label: 'Modification', color: '#d97706', bg: '#fffbeb' },
    delete: { label: 'Suppression',  color: '#dc2626', bg: '#fef2f2' },
    login:  { label: 'Connexion',    color: '#0369a1', bg: '#e0f2fe' },
    export: { label: 'Export',       color: '#7c3aed', bg: '#ede9fe' },
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="font-bold text-gray-800 flex items-center gap-2">
          <Clock size={16} style={{color:'#c9a84c'}}/> Journal d'activité
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">100 dernières actions</p>
      </div>
      {loading ? (
        <div className="text-center py-12"><div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto"/></div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Clock size={40} className="mx-auto mb-2 opacity-20"/>
          <p>Aucune activité enregistrée</p>
          <p className="text-xs mt-1">Les actions des agents apparaîtront ici</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-50">
          {logs.map(log => {
            const ac = ACTION_CONFIG[log.action] || { label: log.action, color: '#6b7280', bg: '#f9fafb' }
            return (
              <div key={log.id} className="px-6 py-3 flex items-start gap-4 hover:bg-gray-50">
                <span className="px-2 py-1 rounded-lg text-xs font-bold mt-0.5 flex-shrink-0" style={{background:ac.bg, color:ac.color}}>
                  {ac.label}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-gray-800">{log.user_name}</span>
                    {log.user_wilaya && <span className="text-xs text-gray-400 flex items-center gap-1"><MapPin size={10}/>{log.user_wilaya}</span>}
                    {log.table_name && <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{log.table_name}</span>}
                  </div>
                  {log.record_nom && <p className="text-xs text-gray-500 mt-0.5">→ {log.record_nom}</p>}
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap flex-shrink-0">
                  {new Date(log.created_at).toLocaleString('fr-DZ')}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
