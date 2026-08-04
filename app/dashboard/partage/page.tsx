'use client'

import { useState, useEffect } from 'react'
import { Share2, Plus, Copy, ExternalLink, Trash2, RefreshCw, Eye, EyeOff, Check, Carrot, Beef, Wheat, BarChart2, Map } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { toast } from 'sonner'

const SECTIONS = [
  { id: 'cultures',     label: 'Légumes & Fruits', icon: Carrot,   color: '#f97316' },
  { id: 'elevage',      label: 'Élevage',           icon: Beef,     color: '#b45309' },
  { id: 'cereales',     label: 'Céréales',           icon: Wheat,    color: '#a16207' },
  { id: 'statistiques', label: 'Statistiques',       icon: BarChart2, color: '#0369a1' },
  { id: 'carte',        label: 'Carte',              icon: Map,      color: '#0d2b1a' },
]

export default function PartagePage() {
  const { profile } = useAuth()
  const supabase = createClient()
  const [links, setLinks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [newForm, setNewForm] = useState({
    nom: '',
    sections: [] as string[],
  })

  const loadLinks = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('shared_links')
      .select('*')
      .order('created_at', { ascending: false })
    setLinks(data || [])
    setLoading(false)
  }

  useEffect(() => { loadLinks() }, [])

  const toggleSection = (id: string) => {
    setNewForm(p => ({
      ...p,
      sections: p.sections.includes(id) ? p.sections.filter(s => s !== id) : [...p.sections, id]
    }))
  }

  const generateToken = () => Math.random().toString(36).substring(2, 14) + Math.random().toString(36).substring(2, 14)

  const handleCreate = async () => {
    if (!newForm.nom.trim()) { toast.error('Donnez un nom au lien'); return }
    if (newForm.sections.length === 0) { toast.error('Sélectionnez au moins une section'); return }
    setCreating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const token = generateToken()
      const { error } = await supabase.from('shared_links').insert({
        user_id: user.id,
        nom: newForm.nom,
        token,
        sections: newForm.sections,
        actif: true,
        vues: 0,
      })
      if (error) throw error
      toast.success('✅ Lien créé !')
      setShowNew(false)
      setNewForm({ nom: '', sections: [] })
      loadLinks()
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    } finally { setCreating(false) }
  }

  const copyLink = (token: string, id: string) => {
    const url = `${window.location.origin}/partage/${token}`
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    toast.success('🔗 Lien copié !')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const toggleActif = async (link: any) => {
    await supabase.from('shared_links').update({ actif: !link.actif }).eq('id', link.id)
    toast.success(link.actif ? '🔒 Lien désactivé' : '✅ Lien activé')
    loadLinks()
  }

  const renewToken = async (id: string) => {
    const token = generateToken()
    await supabase.from('shared_links').update({ token }).eq('id', id)
    toast.success('🔄 Nouveau token généré')
    loadLinks()
  }

  const deleteLink = async (id: string) => {
    if (!confirm('Supprimer ce lien de partage ?')) return
    await supabase.from('shared_links').delete().eq('id', id)
    toast.success('🗑️ Supprimé')
    loadLinks()
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Share2 size={26} style={{color:'#c9a84c'}}/> Partage coopératif
          </h1>
          <p className="text-sm text-gray-500 mt-1">Partagez vos données en lecture seule avec la DSA ou partenaires</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow hover:scale-105 transition-all"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          <Plus size={16}/> Nouveau lien
        </button>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6">
        <Eye size={18} className="text-blue-500 mt-0.5 flex-shrink-0"/>
        <div>
          <p className="text-sm font-semibold text-blue-700">Accès en lecture seule</p>
          <p className="text-xs text-blue-500 mt-0.5">Les personnes avec votre lien peuvent consulter vos données mais ne peuvent rien modifier. Vous contrôlez quelles sections sont visibles.</p>
        </div>
      </div>

      {/* New link form */}
      {showNew && (
        <div className="bg-white rounded-2xl border-2 border-yellow-200 shadow-lg p-6 mb-6">
          <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Plus size={16} style={{color:'#c9a84c'}}/> Nouveau lien de partage</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nom du lien *</label>
              <input value={newForm.nom} onChange={e=>setNewForm(p=>({...p,nom:e.target.value}))}
                placeholder="Ex: DSA Jijel, Coopérative El Aouana..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Sections à partager *</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SECTIONS.map(s => (
                  <button key={s.id} type="button" onClick={() => toggleSection(s.id)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-sm font-medium transition-all"
                    style={{
                      borderColor: newForm.sections.includes(s.id) ? s.color : '#e5e7eb',
                      background: newForm.sections.includes(s.id) ? s.color+'15' : 'white',
                      color: newForm.sections.includes(s.id) ? s.color : '#6b7280',
                    }}>
                    <s.icon size={15}/>
                    {s.label}
                    {newForm.sections.includes(s.id) && <Check size={13} className="ml-auto"/>}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowNew(false); setNewForm({nom:'',sections:[]}) }}
                className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50">
                Annuler
              </button>
              <button onClick={handleCreate} disabled={creating}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
                style={{background:'#c9a84c', color:'#0d2b1a'}}>
                <Plus size={15}/> {creating ? 'Création...' : 'Créer le lien'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Links list */}
      {loading ? (
        <div className="text-center py-12">
          <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
          <p className="text-sm text-gray-400">Chargement...</p>
        </div>
      ) : links.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <Share2 size={44} className="mx-auto mb-3 opacity-20"/>
          <p className="font-bold text-gray-600">Aucun lien de partage</p>
          <p className="text-sm text-gray-400 mt-1">Cliquez sur "Nouveau lien" pour commencer</p>
        </div>
      ) : (
        <div className="space-y-4">
          {links.map(link => {
            const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/partage/${link.token}`
            return (
              <div key={link.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                {/* Link header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-gray-800">{link.nom}</h3>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${link.actif ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {link.actif ? '✅ Actif' : '🔒 Inactif'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Eye size={13}/> {link.vues || 0} vues
                    <span className="ml-2">📅 {link.created_at ? new Date(link.created_at).toLocaleDateString('fr-DZ') : '—'}</span>
                  </div>
                </div>

                {/* URL */}
                <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-4 py-2.5 mb-3 border border-gray-100">
                  <span className="text-xs text-gray-500 flex-1 truncate font-mono">{url}</span>
                  <button onClick={() => copyLink(link.token, link.id)}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
                    style={{color: copiedId===link.id ? '#16a34a' : '#c9a84c', background: copiedId===link.id ? '#f0fdf4' : 'rgba(201,168,76,.1)'}}>
                    {copiedId===link.id ? <Check size={13}/> : <Copy size={13}/>}
                    {copiedId===link.id ? 'Copié !' : 'Copier'}
                  </button>
                  <a href={url} target="_blank" rel="noopener noreferrer"
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                    <ExternalLink size={14}/>
                  </a>
                </div>

                {/* Sections badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {(link.sections || []).map((sId: string) => {
                    const s = SECTIONS.find(x => x.id === sId)
                    if (!s) return null
                    return (
                      <span key={sId} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                        style={{background:s.color+'15', color:s.color}}>
                        <s.icon size={12}/> {s.label}
                      </span>
                    )
                  })}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={() => toggleActif(link)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-gray-200 hover:bg-gray-50 transition-all">
                    {link.actif ? <><EyeOff size={13}/> Désactiver</> : <><Eye size={13}/> Activer</>}
                  </button>
                  <button onClick={() => renewToken(link.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-gray-200 hover:bg-gray-50 transition-all">
                    <RefreshCw size={13}/> Nouveau token
                  </button>
                  <button onClick={() => deleteLink(link.id)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-red-100 text-red-500 hover:bg-red-50 transition-all ml-auto">
                    <Trash2 size={13}/> Supprimer
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
