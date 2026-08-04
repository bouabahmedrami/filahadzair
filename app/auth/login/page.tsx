'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async () => {
    if (!email || !password) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      toast.success('Connexion réussie !')
      router.push('/dashboard')
    } catch (err: any) {
      toast.error(err.message || 'Erreur de connexion')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{background: 'linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 50%, #0d2b1a 100%)'}}>
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Image src="/logo.png" alt="FilahaDzair" width={80} height={80} className="mx-auto mb-4 rounded-2xl shadow-xl" />
          <h1 className="text-3xl font-extrabold" style={{color: '#c9a84c'}}>FilahaDzair</h1>
          <p className="mt-1" style={{color: 'rgba(201,168,76,0.6)'}}>Connexion à votre espace agricole</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 shadow-2xl">
          <h2 className="text-xl font-bold mb-6" style={{color: '#0d2b1a'}}>Se connecter</h2>

          <div className="space-y-4">
            <div>
              <label className="form-label">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="form-input" placeholder="vous@exemple.dz"
                onKeyDown={e => e.key === 'Enter' && handleLogin()} />
            </div>
            <div>
              <label className="form-label">Mot de passe</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="form-input pr-12" placeholder="••••••••"
                  onKeyDown={e => e.key === 'Enter' && handleLogin()} />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>

          <button onClick={handleLogin} disabled={loading}
            className="w-full mt-6 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all"
            style={{background: '#c9a84c', color: '#0d2b1a'}}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-6">
            Pas encore de compte ?{' '}
            <Link href="/auth/register" className="font-semibold hover:underline" style={{color: '#1a4a2e'}}>
              Créer un compte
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
