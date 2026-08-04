// hooks/useSync.ts
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useOnlineStatus } from './useOnlineStatus'
import { fullSync, type SyncResult, type SyncStatus } from '@/lib/offline/sync'
import { pullAndCache } from '@/lib/offline/sync'
import { toast } from 'sonner'

export function useSync() {
  const { isOnline, wasOffline, resetWasOffline } = useOnlineStatus()
  const [status, setStatus]     = useState<SyncStatus>('idle')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [lastSync, setLastSync] = useState<Date | null>(null)
  const syncLock = useRef(false)

  const sync = useCallback(async (silent = false) => {
    if (syncLock.current || !isOnline) return
    syncLock.current = true
    setStatus('syncing')
    setProgress({ done: 0, total: 0 })

    try {
      const result = await fullSync((done, total) => setProgress({ done, total }))
      setStatus('success')
      setLastSync(new Date())

      if (!silent) {
        if (result.synced > 0) {
          toast.success(`✅ ${result.synced} opération(s) synchronisée(s)`)
        } else {
          toast.success('✅ Données à jour')
        }
        if (result.failed > 0) {
          toast.error(`⚠️ ${result.failed} opération(s) échouée(s)`)
        }
      }
    } catch (e: any) {
      setStatus('error')
      if (!silent) toast.error('Erreur de synchronisation')
    } finally {
      syncLock.current = false
    }
  }, [isOnline])

  // Auto-sync when back online
  useEffect(() => {
    if (wasOffline && isOnline) {
      resetWasOffline()
      toast.info('🌐 Connexion rétablie — synchronisation en cours...')
      sync(true)
    }
  }, [isOnline, wasOffline, resetWasOffline, sync])

  // Initial cache pull on mount (silent)
  useEffect(() => {
    if (isOnline) {
      pullAndCache().catch(() => {}) // silent
    }
  }, [])

  return { isOnline, status, progress, lastSync, sync }
}
