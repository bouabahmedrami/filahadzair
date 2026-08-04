// app/offline/page.tsx
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { WifiOff, RefreshCw, Map, Sprout, Hexagon, Beef, BarChart3 } from 'lucide-react'

export default function OfflinePage() {
  const [retrying, setRetrying] = useState(false)

  const handleRetry = () => {
    setRetrying(true)
    setTimeout(() => {
      window.location.href = '/dashboard'
    }, 500)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-950 via-green-900 to-green-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="w-24 h-24 bg-green-800/50 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-green-700/50">
          <WifiOff size={40} className="text-green-300" />
        </div>

        <h1 className="text-3xl font-extrabold text-white mb-3">Mode hors-ligne</h1>
        <p className="text-green-300 mb-8 leading-relaxed">
          Vous êtes actuellement sans connexion internet. Vos données mises en cache
          restent accessibles — reconnectez-vous pour synchroniser.
        </p>

        {/* Cached pages */}
        <div className="bg-green-800/30 rounded-2xl border border-green-700/30 p-5 mb-6 text-left">
          <p className="text-green-300 text-sm font-semibold mb-3 uppercase tracking-wide">
            Pages disponibles hors-ligne :
          </p>
          <div className="space-y-2">
            {[
              { href: '/dashboard',            icon: BarChart3, label: 'Tableau de bord' },
              { href: '/dashboard/map',         icon: Map,       label: 'Carte interactive' },
              { href: '/dashboard/parcelles',   icon: Sprout,    label: 'Mes parcelles' },
              { href: '/dashboard/apiculture',  icon: Hexagon,   label: 'Apiculture' },
              { href: '/dashboard/elevage',     icon: Beef,      label: 'Élevage' },
            ].map(item => (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 px-4 py-2.5 bg-green-700/30 hover:bg-green-700/50 rounded-xl transition-colors">
                <item.icon size={16} className="text-green-400" />
                <span className="text-white text-sm font-medium">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Retry button */}
        <button onClick={handleRetry} disabled={retrying}
          className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-green-400 text-green-950 rounded-xl font-bold hover:bg-green-300 transition-all disabled:opacity-70">
          <RefreshCw size={18} className={retrying ? 'animate-spin' : ''} />
          {retrying ? 'Reconnexion...' : 'Réessayer la connexion'}
        </button>

        <p className="text-green-500 text-xs mt-6">
          FilahaDzair — Geo Dzair Solutions
        </p>
      </div>
    </div>
  )
}
