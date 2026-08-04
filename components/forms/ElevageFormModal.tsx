// components/forms/ElevageFormModal.tsx
'use client'

import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import L from 'leaflet'
import { createElevage } from '@/lib/api/elevage'
import { WILAYAS, RACES_BOVINES } from '@/lib/algeria'
import { toast } from 'sonner'

interface Props {
  latlng: L.LatLng
  onSuccess: () => void
  onClose: () => void
}

export default function ElevageFormModal({ latlng, onSuccess, onClose }: Props) {
  const [form, setForm] = useState({
    nom: '',
    proprietaire: '',
    type: 'mixte' as 'laitier' | 'viande' | 'mixte',
    race: '',
    nombre_tetes: 10,
    superficie_paturage: 0,
    wilaya: '',
    commune: '',
    notes: '',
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
      await createElevage({
        ...form,
        latitude: latlng.lat,
        longitude: latlng.lng,
      })
      toast.success(`Élevage "${form.nom}" créé avec succès !`)
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la création')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">🐄 Nouvel élevage</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Nom de l'élevage *</label>
              <input value={form.nom} onChange={e => u('nom', e.target.value)} className="form-input" placeholder="Ex: Étable principale" />
            </div>
            <div>
              <label className="form-label">Propriétaire *</label>
              <input value={form.proprietaire} onChange={e => u('proprietaire', e.target.value)} className="form-input" placeholder="Nom complet" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(['laitier', 'viande', 'mixte'] as const).map(t => (
              <button key={t} type="button" onClick={() => u('type', t)}
                className={`py-2 rounded-xl text-sm font-semibold border-2 transition-all ${
                  form.type === t ? 'border-orange-600 bg-orange-50 text-orange-800' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}>
                {t === 'laitier' ? '🥛 Laitier' : t === 'viande' ? '🥩 Viande' : '🐄 Mixte'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Nombre de têtes *</label>
              <input type="number" min="1" value={form.nombre_tetes} onChange={e => u('nombre_tetes', parseInt(e.target.value))} className="form-input" />
            </div>
            <div>
              <label className="form-label">Race</label>
              <select value={form.race} onChange={e => u('race', e.target.value)} className="form-select">
                <option value="">Sélectionner...</option>
                {RACES_BOVINES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="form-label">Superficie du pâturage (ha)</label>
            <input type="number" min="0" step="0.1" value={form.superficie_paturage}
              onChange={e => u('superficie_paturage', parseFloat(e.target.value))} className="form-input" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Wilaya *</label>
              <select value={form.wilaya} onChange={e => u('wilaya', e.target.value)} className="form-select">
                <option value="">Sélectionner...</option>
                {WILAYAS.map(w => <option key={w.code} value={w.nom}>{w.code} - {w.nom}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Commune *</label>
              <input value={form.commune} onChange={e => u('commune', e.target.value)} className="form-input" placeholder="Votre commune" />
            </div>
          </div>

          <div className="bg-orange-50 rounded-xl p-3 text-sm text-orange-800 border border-orange-100">
            📍 Position : {latlng.lat.toFixed(5)}, {latlng.lng.toFixed(5)}
          </div>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="btn-secondary flex-1">Annuler</button>
          <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Enregistrement...' : "Enregistrer l'élevage"}
          </button>
        </div>
      </div>
    </div>
  )
}
