// components/forms/EditParcelleModal.tsx
'use client'

import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { updateParcelle } from '@/lib/api/parcelles'
import { WILAYAS, CULTURES_PRINCIPALES } from '@/lib/algeria'
import { toast } from 'sonner'
import type { Parcelle } from '@/types'

interface Props {
  parcelle: Parcelle
  onSuccess: () => void
  onClose: () => void
}

export default function EditParcelleModal({ parcelle, onSuccess, onClose }: Props) {
  const [form, setForm] = useState({
    nom: parcelle.nom,
    proprietaire: parcelle.proprietaire,
    type: parcelle.type,
    culture_principale: parcelle.culture_principale || '',
    wilaya: parcelle.wilaya,
    commune: parcelle.commune,
    notes: parcelle.notes || '',
  })
  const [loading, setLoading] = useState(false)
  const u = (field: string, val: string) => setForm(p => ({ ...p, [field]: val }))

  const handleSubmit = async () => {
    if (!form.nom || !form.proprietaire || !form.wilaya || !form.commune) {
      toast.error('Veuillez remplir les champs obligatoires')
      return
    }
    setLoading(true)
    try {
      await updateParcelle(parcelle.id, form)
      toast.success('Parcelle mise à jour !')
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la mise à jour')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">✏️ Modifier la parcelle</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Nom *</label>
              <input value={form.nom} onChange={e => u('nom', e.target.value)} className="form-input" />
            </div>
            <div>
              <label className="form-label">Propriétaire *</label>
              <input value={form.proprietaire} onChange={e => u('proprietaire', e.target.value)} className="form-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Type</label>
              <select value={form.type} onChange={e => u('type', e.target.value)} className="form-select">
                <option value="culture">Culture</option>
                <option value="paturage">Pâturage</option>
                <option value="verger">Verger</option>
                <option value="jachère">Jachère</option>
              </select>
            </div>
            {form.type === 'culture' && (
              <div>
                <label className="form-label">Culture principale</label>
                <select value={form.culture_principale} onChange={e => u('culture_principale', e.target.value)} className="form-select">
                  <option value="">Sélectionner...</option>
                  {CULTURES_PRINCIPALES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Wilaya *</label>
              <select value={form.wilaya} onChange={e => u('wilaya', e.target.value)} className="form-select">
                {WILAYAS.map(w => <option key={w.code} value={w.nom}>{w.code} - {w.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Commune *</label>
              <input value={form.commune} onChange={e => u('commune', e.target.value)} className="form-input" />
            </div>
          </div>
          <div>
            <label className="form-label">Notes</label>
            <textarea value={form.notes} onChange={e => u('notes', e.target.value)}
              className="form-input resize-none" rows={3} />
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="btn-secondary flex-1">Annuler</button>
          <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  )
}
