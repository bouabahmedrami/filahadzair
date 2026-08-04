// components/ui/OfflineBanner.tsx
'use client'

import { WifiOff, Wifi, RefreshCw, CloudOff, CheckCircle } from 'lucide-react'
import { useSync } from '@/hooks/useSync'

export default function OfflineBanner() {
  const { isOnline, status, progress, lastSync, sync } = useSync()

  // Fully online + idle = show nothing
  if (isOnline && status === 'idle') return null
  if (isOnline && status === 'success') return null

  // Syncing in progress
  if (isOnline && status === 'syncing') {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 bg-blue-700 text-white rounded-2xl shadow-xl text-sm font-semibold animate-in slide-in-from-top-2">
        <RefreshCw size={16} className="animate-spin" />
        <span>
          Synchronisation en cours
          {progress.total > 0 && ` — ${progress.done}/${progress.total}`}
        </span>
      </div>
    )
  }

  // Offline
  if (!isOnline) {
    return (
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 px-4 py-2.5 bg-amber-600 text-white text-sm font-medium">
        <div className="flex items-center gap-2">
          <WifiOff size={16} />
          <span>Mode hors-ligne — Vos modifications seront synchronisées à la reconnexion</span>
        </div>
        <div className="flex items-center gap-2 text-amber-200 text-xs">
          <CloudOff size={14} />
          <span>Données en cache</span>
        </div>
      </div>
    )
  }

  // Sync error
  if (status === 'error') {
    return (
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 px-4 py-2.5 bg-red-600 text-white text-sm font-medium">
        <div className="flex items-center gap-2">
          <WifiOff size={16} />
          <span>Erreur de synchronisation</span>
        </div>
        <button onClick={() => sync(false)}
          className="flex items-center gap-1.5 px-3 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-semibold transition-colors">
          <RefreshCw size={12} />
          Réessayer
        </button>
      </div>
    )
  }

  return null
}
