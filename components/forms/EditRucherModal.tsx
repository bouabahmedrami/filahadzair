// components/forms/EditRucherModal.tsx
'use client'

import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { updateRucher } from '@/lib/api/ruchers'
import { WILAYAS, TYPES_MIEL } from '@/lib/algeria'
import { toast } from 'sonner'
import type { Rucher } from '@/types'

interface Props {
  rucher: Rucher
  onSuccess: () => void
  onClose: () => void
}

export default function EditRucherModal({ rucher, onSuccess, onClose }: Props) {
  const [form, setForm] = useState({
    nom: rucher.nom,
    proprietaire: rucher.proprietaire,
    nombre_ruches: rucher.nombre_ruches,
    type_miel: rucher.type_miel || '',
    type_ruche: rucher.type_ruche || 'moderne',
    transhumance: rucher.transhumance,
    wilaya: rucher.wilaya,
    commune: rucher.commune,
    notes: rucher.notes || '',
  })
  const [loading, setLoading] = useState(false)
  const u = (field: string, val: any) => setForm(p => ({ ...p, [field]: val }))

  const handleSubmit = async () => {
    if (!form.nom || !form.proprietaire || !form.wilaya || !form.commune) {
      toast.error('Veuillez remplir les champs obligatoires')
      return
    }
    setLoading(true)
    try {
      await updateRucher(rucher.id, form)
      toast.success('Rucher mis à jour !')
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
          <h2 className="text-lg font-bold text-gray-900">✏️ Modifier le rucher</h2>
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
              <label className="form-label">Nombre de ruches</label>
              <input type="number" min="1" value={form.nombre_ruches}
                onChange={e => u('nombre_ruches', parseInt(e.target.value))} className="form-input" />
            </div>
            <div>
              <label className="form-label">Type de ruche</label>
              <select value={form.type_ruche} onChange={e => u('type_ruche', e.target.value)} className="form-select">
                <option value="moderne">Moderne</option>
                <option value="traditionnelle">Traditionnelle</option>
                <option value="mixte">Mixte</option>
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Type de miel</label>
            <select value={form.type_miel} onChange={e => u('type_miel', e.target.value)} className="form-select">
              <option value="">Sélectionner...</option>
              {TYPES_MIEL.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <input type="checkbox" id="transhumance" checked={form.transhumance}
              onChange={e => u('transhumance', e.target.checked)} className="w-4 h-4 text-green-600 rounded" />
            <label htmlFor="transhumance" className="text-sm font-medium text-gray-700">
              🚚 Rucher transhumant
            </label>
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
              className="form-input resize-none" rows={2} />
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
