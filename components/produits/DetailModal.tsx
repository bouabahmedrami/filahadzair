'use client'

import { useState, useEffect } from 'react'
import {
  X, Plus, Edit2, Trash2, Save, Loader2,
  Package, TrendingUp, MapPin, User, Calendar,
  Carrot, Beef, Wheat, ChevronDown, ChevronUp,
  Camera, DollarSign, Scale
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Props {
  record: any
  recordType: 'cultures' | 'elevage' | 'cereales'
  onClose: () => void
  onOpenPhotos?: () => void
}

const TYPE_COLOR = {
  cultures: { color: '#f97316', bg: '#fff7ed', icon: Carrot, label: 'Légumes & Fruits' },
  elevage:  { color: '#b45309', bg: '#fef3c7', icon: Beef,   label: 'Élevage' },
  cereales: { color: '#a16207', bg: '#fefce8', icon: Wheat,  label: 'Céréales' },
}

const UNITES = ['kg', 'tonne', 'litre', 'quintal', 'unité', 'caisse', 'sac', 'tête']

const CATEGORIES: Record<string, string[]> = {
  cultures: ['Légume', 'Fruit', 'Légumineuse', 'Aromate', 'Autre'],
  elevage:  ['Viande', 'Lait', 'Œufs', 'Laine', 'Miel', 'Autre'],
  cereales: ['Blé dur', 'Blé tendre', 'Orge', 'Maïs', 'Sorgho', 'Avoine', 'Autre'],
}

const SAISONS = ['Printemps', 'Été', 'Automne', 'Hiver', 'Annuel']

const EMPTY_FORM = {
  nom_produit: '', categorie: '', quantite: '', unite: 'kg',
  prix_unitaire: '', superficie_ha: '', saison: '', date_recolte: '', notes: ''
}

export default function DetailModal({ record, recordType, onClose, onOpenPhotos }: Props) {
  const supabase = createClient()
  const tc = TYPE_COLOR[recordType]
  const [produits, setProduits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<any>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const loadProduits = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('exploitation_produits')
      .select('*')
      .eq('record_id', record.id)
      .eq('record_type', recordType)
      .order('created_at', { ascending: false })
    setProduits(data || [])
    setLoading(false)
  }

  useEffect(() => { loadProduits() }, [])

  const u = (f: string, v: any) => setForm((p: any) => ({ ...p, [f]: v }))

  const openAdd = () => {
    setEditId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  const openEdit = (p: any) => {
    setEditId(p.id)
    setForm({
      nom_produit:   p.nom_produit   || '',
      categorie:     p.categorie     || '',
      quantite:      p.quantite      || '',
      unite:         p.unite         || 'kg',
      prix_unitaire: p.prix_unitaire || '',
      superficie_ha: p.superficie_ha || '',
      saison:        p.saison        || '',
      date_recolte:  p.date_recolte  || '',
      notes:         p.notes         || '',
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.nom_produit.trim()) { toast.error('Nom du produit requis'); return }
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const payload = {
        ...form,
        quantite:      form.quantite      ? parseFloat(form.quantite)      : null,
        prix_unitaire: form.prix_unitaire ? parseFloat(form.prix_unitaire) : null,
        superficie_ha: form.superficie_ha ? parseFloat(form.superficie_ha) : null,
        record_id:   record.id,
        record_type: recordType,
        record_nom:  record.nom,
        user_id:     user.id,
        updated_at:  new Date().toISOString(),
      }
      if (editId) {
        const { error } = await supabase.from('exploitation_produits').update(payload).eq('id', editId)
        if (error) throw error
        toast.success('✅ Produit modifié !')
      } else {
        const { error } = await supabase.from('exploitation_produits').insert(payload)
        if (error) throw error
        toast.success('✅ Produit ajouté !')
      }
      setShowForm(false)
      setEditId(null)
      setForm(EMPTY_FORM)
      loadProduits()
    } catch (err: any) { toast.error('❌ ' + err.message)
    } finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce produit ?')) return
    await supabase.from('exploitation_produits').delete().eq('id', id)
    toast.success('🗑️ Produit supprimé')
    loadProduits()
  }

  // Totals
  const totalQte = produits.reduce((s, p) => s + (parseFloat(p.quantite) || 0), 0)
  const totalVal = produits.reduce((s, p) => s + ((parseFloat(p.quantite) || 0) * (parseFloat(p.prix_unitaire) || 0)), 0)

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.6)'}}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col">

        {/* Header */}
        <div className="px-6 py-4 flex items-start justify-between flex-shrink-0" style={{background:'#0d2b1a'}}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{background:tc.bg}}>
              <tc.icon size={22} style={{color:tc.color}}/>
            </div>
            <div>
              <h2 className="font-extrabold text-white text-lg">{record.nom}</h2>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{background:tc.bg, color:tc.color}}>{tc.label}</span>
                {record.wilaya && <span className="flex items-center gap-1 text-xs text-white/60"><MapPin size={10}/>{record.wilaya}</span>}
                {record.commune && <span className="text-xs text-white/60">{record.commune}</span>}
              </div>
            </div>
          </div>
          <button onClick={onClose}><X size={22} className="text-white/60 hover:text-white mt-1"/></button>
        </div>

        {/* Record info bar */}
        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500 bg-gray-50 flex-shrink-0">
          {record.proprietaire && <span className="flex items-center gap-1"><User size={11}/> {record.proprietaire}</span>}
          {record.superficie   && <span className="flex items-center gap-1"><MapPin size={11}/> {record.superficie} ha</span>}
          {record.production_3mois && <span className="flex items-center gap-1"><TrendingUp size={11}/> {record.production_3mois} {record.unite_production} / 3 mois</span>}
          {record.created_at   && <span className="flex items-center gap-1"><Calendar size={11}/> Créé: {new Date(record.created_at).toLocaleDateString('fr-DZ')}</span>}
          {onOpenPhotos && (
            <button onClick={onOpenPhotos} className="flex items-center gap-1 px-2 py-1 rounded-lg font-semibold hover:bg-gray-200 transition-all" style={{color:tc.color}}>
              <Camera size={11}/> Photos
            </button>
          )}
        </div>

        {/* Products section */}
        <div className="flex-1 overflow-y-auto">
          {/* Products header */}
          <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-3">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Package size={16} style={{color:tc.color}}/> Produits
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{background:tc.bg, color:tc.color}}>
                {produits.length}
              </span>
            </div>
            <button onClick={openAdd}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all"
              style={{background:'#c9a84c', color:'#0d2b1a'}}>
              <Plus size={14}/> Ajouter produit
            </button>
          </div>

          {/* Summary totals */}
          {produits.length > 0 && (
            <div className="px-6 py-3 flex gap-4 bg-gray-50 border-b border-gray-100">
              <div className="flex items-center gap-2 text-xs">
                <Scale size={13} style={{color:tc.color}}/>
                <span className="text-gray-500">Total quantité:</span>
                <span className="font-bold text-gray-700">{totalQte.toLocaleString('fr-DZ')} unités</span>
              </div>
              {totalVal > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <DollarSign size={13} style={{color:'#16a34a'}}/>
                  <span className="text-gray-500">Valeur estimée:</span>
                  <span className="font-bold text-green-700">{totalVal.toLocaleString('fr-DZ')} DA</span>
                </div>
              )}
            </div>
          )}

          {/* Add/Edit form */}
          {showForm && (
            <div className="mx-6 my-4 p-5 rounded-2xl border-2" style={{borderColor:tc.color+'40', background:tc.bg+'80'}}>
              <h4 className="font-bold text-sm mb-4" style={{color:tc.color}}>
                {editId ? '✏️ Modifier produit' : '➕ Nouveau produit'}
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Nom du produit *</label>
                  <input value={form.nom_produit} onChange={e => u('nom_produit', e.target.value)}
                    placeholder="Ex: Tomate, Lait de vache, Blé dur..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Catégorie</label>
                  <select value={form.categorie} onChange={e => u('categorie', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
                    <option value="">Sélectionner...</option>
                    {(CATEGORIES[recordType] || []).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Saison</label>
                  <select value={form.saison} onChange={e => u('saison', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
                    <option value="">Sélectionner...</option>
                    {SAISONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Quantité</label>
                  <input type="number" value={form.quantite} onChange={e => u('quantite', e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Unité</label>
                  <select value={form.unite} onChange={e => u('unite', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
                    {UNITES.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Prix unitaire (DA)</label>
                  <input type="number" value={form.prix_unitaire} onChange={e => u('prix_unitaire', e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Superficie (ha)</label>
                  <input type="number" value={form.superficie_ha} onChange={e => u('superficie_ha', e.target.value)}
                    placeholder="0.0"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Date récolte</label>
                  <input type="date" value={form.date_recolte} onChange={e => u('date_recolte', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Notes</label>
                  <input value={form.notes} onChange={e => u('notes', e.target.value)}
                    placeholder="Observations, qualité, variété..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => { setShowForm(false); setEditId(null) }}
                  className="px-4 py-2 rounded-xl text-sm border border-gray-200 text-gray-600 hover:bg-gray-50">
                  Annuler
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
                  style={{background:'#c9a84c', color:'#0d2b1a'}}>
                  {saving ? <Loader2 size={14} className="animate-spin"/> : <Save size={14}/>}
                  {editId ? 'Modifier' : 'Ajouter'}
                </button>
              </div>
            </div>
          )}

          {/* Products list */}
          <div className="px-6 pb-6">
            {loading ? (
              <div className="text-center py-10">
                <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"/>
                <p className="text-sm text-gray-400">Chargement...</p>
              </div>
            ) : produits.length === 0 && !showForm ? (
              <div className="text-center py-12">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{background:tc.bg}}>
                  <Package size={26} style={{color:tc.color}} className="opacity-50"/>
                </div>
                <p className="font-semibold text-gray-500">Aucun produit enregistré</p>
                <p className="text-sm text-gray-400 mt-1">Cliquez sur "Ajouter produit" pour commencer</p>
              </div>
            ) : (
              <div className="space-y-2 mt-4">
                {produits.map((p, i) => {
                  const valeur = (parseFloat(p.quantite) || 0) * (parseFloat(p.prix_unitaire) || 0)
                  const isExpanded = expandedId === p.id
                  return (
                    <div key={p.id} className="rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                      {/* Row */}
                      <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-all">
                        {/* Number badge */}
                        <div className="w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
                          style={{background:tc.color}}>
                          {i + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-gray-800">{p.nom_produit}</span>
                            {p.categorie && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{background:tc.bg, color:tc.color}}>
                                {p.categorie}
                              </span>
                            )}
                            {p.saison && (
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700">
                                {p.saison}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-0.5 text-xs text-gray-500 flex-wrap">
                            {p.quantite && <span className="font-semibold text-gray-700">{parseFloat(p.quantite).toLocaleString('fr-DZ')} {p.unite}</span>}
                            {p.prix_unitaire && <span>{parseFloat(p.prix_unitaire).toLocaleString('fr-DZ')} DA/{p.unite}</span>}
                            {valeur > 0 && <span className="font-bold text-green-600">{valeur.toLocaleString('fr-DZ')} DA</span>}
                            {p.superficie_ha && <span>{p.superficie_ha} ha</span>}
                            {p.date_recolte && <span>📅 {new Date(p.date_recolte).toLocaleDateString('fr-DZ')}</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {p.notes && (
                            <button onClick={() => setExpandedId(isExpanded ? null : p.id)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                              {isExpanded ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                            </button>
                          )}
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-yellow-50" style={{color:'#c9a84c'}}>
                            <Edit2 size={14}/>
                          </button>
                          <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400">
                            <Trash2 size={14}/>
                          </button>
                        </div>
                      </div>
                      {/* Notes expand */}
                      {isExpanded && p.notes && (
                        <div className="px-4 pb-3 text-xs text-gray-500 bg-gray-50 border-t border-gray-100">
                          📝 {p.notes}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
