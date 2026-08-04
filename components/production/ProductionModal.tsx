'use client'

import { useState, useEffect } from 'react'
import { X, TrendingUp, History, Save, ArrowUp, ArrowDown, Minus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Props {
  record: any
  recordType: 'cultures' | 'elevage' | 'cereales'
  onClose: () => void
  onSaved: () => void
}

export default function ProductionModal({ record, recordType, onClose, onSaved }: Props) {
  const supabase = createClient()
  const [newValue, setNewValue] = useState(record.production_3mois?.toString() || '0')
  const [notes, setNotes] = useState('')
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<'edit' | 'history'>('edit')

  useEffect(() => { loadHistory() }, [])

  const loadHistory = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('production_history')
      .select('*')
      .eq('record_id', record.id)
      .eq('record_type', recordType)
      .order('changed_at', { ascending: false })
    setHistory(data || [])
    setLoading(false)
  }

  const handleSave = async () => {
    const val = parseFloat(newValue)
    if (isNaN(val) || val < 0) { toast.error('Valeur invalide'); return }
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single()
      const userName = profile?.full_name || user.email || 'Inconnu'

      const { error } = await supabase.rpc('update_production', {
        p_record_id: record.id,
        p_record_type: recordType,
        p_new_value: val,
        p_unite: record.unite_production || 'Tonne',
        p_notes: notes,
        p_user_id: user.id,
        p_user_name: userName,
      })
      if (error) throw error
      toast.success('✅ Production mise à jour !')
      onSaved()
      onClose()
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    } finally { setSaving(false) }
  }

  const diff = parseFloat(newValue) - (record.production_3mois || 0)
  const diffPercent = record.production_3mois ? ((diff / record.production_3mois) * 100).toFixed(1) : null
  const TYPE_COLOR: Record<string, string> = { cultures: '#f97316', elevage: '#b45309', cereales: '#ca8a04' }
  const color = TYPE_COLOR[recordType]

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.6)'}}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">

        <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'rgba(201,168,76,.2)'}}>
          <div>
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp size={18} style={{color}}/> Production — {record.nom}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">{record.proprietaire} · {record.commune}, {record.wilaya}</p>
          </div>
          <button onClick={onClose}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
        </div>

        <div className="flex border-b border-gray-100">
          {[['edit','✏️ Modifier'],['history','📋 Historique']].map(([v,l]) => (
            <button key={v} onClick={() => setTab(v as any)}
              className="flex-1 py-3 text-sm font-semibold transition-all"
              style={{borderBottom: tab===v?`3px solid ${color}`:'3px solid transparent', color:tab===v?'#0d2b1a':'#9ca3af'}}>
              {l} {v==='history' && history.length>0 && <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full" style={{background:color+'20',color}}>{history.length}</span>}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'edit' && (
            <div className="space-y-5">
              <div className="rounded-2xl p-4" style={{background:color+'10',border:`1px solid ${color}30`}}>
                <p className="text-xs font-semibold text-gray-500 mb-1">Valeur actuelle</p>
                <p className="text-3xl font-extrabold" style={{color}}>
                  {record.production_3mois || 0}
                  <span className="text-base font-normal text-gray-400 ml-2">{record.unite_production}</span>
                </p>
                <p className="text-xs text-gray-400 mt-1">par trimestre (3 mois)</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Nouvelle valeur *</label>
                <div className="flex items-center gap-3">
                  <input type="number" min="0" step="0.1" value={newValue} onChange={e=>setNewValue(e.target.value)}
                    className="flex-1 px-4 py-3 text-xl font-bold rounded-xl border-2 focus:outline-none"
                    style={{borderColor:color+'60',color}}/>
                  <span className="text-sm font-medium text-gray-500 whitespace-nowrap">{record.unite_production}</span>
                </div>
              </div>

              {newValue && parseFloat(newValue) !== (record.production_3mois || 0) && (
                <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold ${diff>0?'bg-green-50 text-green-700':diff<0?'bg-red-50 text-red-700':'bg-gray-50 text-gray-600'}`}>
                  {diff>0?<ArrowUp size={16}/>:diff<0?<ArrowDown size={16}/>:<Minus size={16}/>}
                  {diff>0?'+':''}{diff.toFixed(1)} {record.unite_production}
                  {diffPercent && <span className="ml-1 opacity-70">({diff>0?'+':''}{diffPercent}%)</span>}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Note (optionnel)</label>
                <textarea value={notes} onChange={e=>setNotes(e.target.value)}
                  placeholder="Ex: Récolte d'automne, conditions climatiques..."
                  rows={3} className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 resize-none"/>
              </div>

              {history.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 rounded-xl px-4 py-2">
                  <History size={12}/>
                  Dernière modif: <b>{history[0].changed_by}</b> le {new Date(history[0].changed_at).toLocaleString('fr-DZ')}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div>
              {loading ? (
                <div className="text-center py-8 text-gray-400">Chargement...</div>
              ) : history.length === 0 ? (
                <div className="text-center py-12 text-gray-300">
                  <History size={40} className="mx-auto mb-3 opacity-30"/>
                  <p className="font-medium">Aucun historique</p>
                  <p className="text-xs mt-1 text-gray-300">Les modifications apparaîtront ici</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((h, i) => {
                    const d = (h.new_value||0) - (h.old_value||0)
                    return (
                      <div key={h.id} className="rounded-2xl border border-gray-100 p-4 bg-white shadow-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-gray-400">{h.old_value ?? '—'}</span>
                          <span className="text-gray-300">→</span>
                          <span className="font-extrabold text-lg" style={{color}}>{h.new_value}</span>
                          <span className="text-sm text-gray-400">{h.unite}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${d>0?'bg-green-100 text-green-700':d<0?'bg-red-100 text-red-700':'bg-gray-100 text-gray-600'}`}>
                            {d>0?'+':''}{d.toFixed(1)}
                          </span>
                          {i===0 && <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">Actuel</span>}
                        </div>
                        {h.notes && <p className="text-xs text-gray-500 mt-1.5 italic">"{h.notes}"</p>}
                        <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                          <span>👤 <b className="text-gray-600">{h.changed_by}</b></span>
                          <span>🕐 {new Date(h.changed_at).toLocaleString('fr-DZ')}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {tab === 'edit' && (
          <div className="px-6 py-4 border-t flex justify-end gap-3" style={{borderColor:'rgba(201,168,76,.2)'}}>
            <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50">Annuler</button>
            <button onClick={handleSave} disabled={saving || parseFloat(newValue)===(record.production_3mois||0)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{background:'#c9a84c',color:'#0d2b1a'}}>
              <Save size={15}/> {saving?'Enregistrement...':'Mettre à jour'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
