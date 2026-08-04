'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { WILAYAS, getCommunesByWilaya } from '@/lib/algeria'
import { toast } from 'sonner'

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', password: '', wilaya: '', commune: '',
  })
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const update = (field: string, value: string) => {
    setForm(prev => ({
      ...prev,
      [field]: value,
      // reset commune when wilaya changes
      ...(field === 'wilaya' ? { commune: '' } : {})
    }))
  }

  const communes = getCommunesByWilaya(form.wilaya)

  const handleRegister = async () => {
    if (!form.fullName || !form.email || !form.password) {
      toast.error('Veuillez remplir les champs obligatoires')
      return
    }
    if (form.password.length < 6) {
      toast.error('Le mot de passe doit avoir au moins 6 caractères')
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.fullName,
            phone: form.phone,
            role: 'agent',
            wilaya: form.wilaya,
            commune: form.commune,
          }
        }
      })
      if (error) throw error
      toast.success('Compte créé ! Vérifiez votre email.')
      router.push('/auth/login')
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de la création du compte')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{background: 'linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 50%, #0d2b1a 100%)'}}>
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <Image src="/logo.png" alt="FilahaDzair" width={80} height={80} className="mx-auto mb-4 rounded-2xl shadow-xl" />
          <h1 className="text-3xl font-extrabold" style={{color: '#c9a84c'}}>FilahaDzair</h1>
          <p className="mt-1" style={{color: 'rgba(201,168,76,0.6)'}}>Plateforme de gestion agricole</p>
        </div>

        {/* Form card */}
        <div className="rounded-3xl p-8 shadow-2xl bg-white">
          <h2 className="text-xl font-bold mb-6" style={{color: '#0d2b1a'}}>Créer un compte</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Nom complet *</label>
                <input type="text" value={form.fullName} onChange={e => update('fullName', e.target.value)}
                  className="form-input" placeholder="Ahmed Benali" />
              </div>
              <div>
                <label className="form-label">Téléphone</label>
                <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)}
                  className="form-input" placeholder="0555 123 456" />
              </div>
            </div>

            <div>
              <label className="form-label">Email *</label>
              <input type="email" value={form.email} onChange={e => update('email', e.target.value)}
                className="form-input" placeholder="vous@exemple.dz" />
            </div>

            <div>
              <label className="form-label">Mot de passe *</label>
              <input type="password" value={form.password} onChange={e => update('password', e.target.value)}
                className="form-input" placeholder="Minimum 6 caractères" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Wilaya</label>
                <select value={form.wilaya} onChange={e => update('wilaya', e.target.value)} className="form-select">
                  <option value="">Sélectionner...</option>
                  {WILAYAS.map(w => (
                    <option key={w.code} value={w.nom}>{w.code} - {w.nom}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Commune</label>
                {communes.length > 0 ? (
                  <select value={form.commune} onChange={e => update('commune', e.target.value)} className="form-select">
                    <option value="">Sélectionner...</option>
                    {communes.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={form.commune} onChange={e => update('commune', e.target.value)}
                    className="form-input" placeholder="Votre commune" />
                )}
              </div>
            </div>
          </div>

          <button onClick={handleRegister} disabled={loading}
            className="w-full mt-6 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all"
            style={{background: '#c9a84c', color: '#0d2b1a'}}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Création...' : 'Créer mon compte'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-6">
            Déjà un compte ?{' '}
            <Link href="/auth/login" className="font-semibold hover:underline" style={{color: '#1a4a2e'}}>
              Se connecter
            </Link>
          </p>
        </div>

        <p className="text-center text-xs mt-6" style={{color: 'rgba(201,168,76,0.4)'}}>
          © 2026 FilahaDzair — Geo Dzair Solutions
        </p>
      </div>
    </div>
  )
}
