// hooks/useOfflineData.ts
// Offline-aware data hooks — use Supabase when online, IndexedDB when offline

'use client'

import { useEffect, useState, useCallback } from 'react'
import { useOnlineStatus } from './useOnlineStatus'
import { offlineDB } from '@/lib/offline/db'
import { getParcelles, createParcelle, updateParcelle, deleteParcelle } from '@/lib/api/parcelles'
import { getRuchers, createRucher, updateRucher, deleteRucher } from '@/lib/api/ruchers'
import { getElevages, createElevage, updateElevage, deleteElevage } from '@/lib/api/elevage'
import type { Parcelle, Rucher, Elevage } from '@/types'
import { toast } from 'sonner'
const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0
        const v = c === 'x' ? r : (r & 0x3 | 0x8)
        return v.toString(16)
      })

// ─── Parcelles ─────────────────────────────────────────────────────────────

export function useOfflineParcelles() {
  const { isOnline } = useOnlineStatus()
  const [parcelles, setParcelles] = useState<Parcelle[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isOnline) {
        const data = await getParcelles()
        setParcelles(data)
        await offlineDB.saveParcelles(data) // cache locally
      } else {
        const data = await offlineDB.getParcelles() as Parcelle[]
        setParcelles(data)
        toast.info('📦 Données chargées depuis le cache hors-ligne')
      }
    } catch (e) {
      // Fallback to cache on any error
      try {
        const data = await offlineDB.getParcelles() as Parcelle[]
        setParcelles(data)
      } catch { /* empty */ }
    } finally {
      setLoading(false)
    }
  }, [isOnline])

  useEffect(() => { load() }, [load])

  const addParcelle = useCallback(async (data: any) => {
    if (isOnline) {
      const created = await createParcelle(data)
      setParcelles(prev => [created, ...prev])
      await offlineDB.putParcelle(created)
      return created
    } else {
      // Queue for sync
      const tempId = `offline_${Date.now()}`
      const tempRecord = { ...data, id: tempId, created_at: new Date().toISOString() }
      await offlineDB.putParcelle(tempRecord)
      await offlineDB.addPendingOp({ id: tempId, type: 'create', store: 'parcelles', data, timestamp: Date.now() })
      setParcelles(prev => [tempRecord as Parcelle, ...prev])
      toast.warning('📥 Parcelle enregistrée hors-ligne — sera synchronisée à la reconnexion')
      return tempRecord
    }
  }, [isOnline])

  const removeParcelle = useCallback(async (id: string) => {
    if (isOnline) {
      await deleteParcelle(id)
    } else {
      await offlineDB.addPendingOp({ id: `del_${id}_${Date.now()}`, type: 'delete', store: 'parcelles', recordId: id, timestamp: Date.now() })
      toast.warning('🗑️ Suppression mise en file — sera synchronisée à la reconnexion')
    }
    await offlineDB.deleteParcelle(id)
    setParcelles(prev => prev.filter(p => p.id !== id))
  }, [isOnline])

  return { parcelles, loading, load, addParcelle, removeParcelle }
}

// ─── Ruchers ───────────────────────────────────────────────────────────────

export function useOfflineRuchers() {
  const { isOnline } = useOnlineStatus()
  const [ruchers, setRuchers] = useState<Rucher[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isOnline) {
        const data = await getRuchers()
        setRuchers(data)
        await offlineDB.saveRuchers(data)
      } else {
        const data = await offlineDB.getRuchers() as Rucher[]
        setRuchers(data)
      }
    } catch {
      const data = await offlineDB.getRuchers() as Rucher[]
      setRuchers(data)
    } finally {
      setLoading(false)
    }
  }, [isOnline])

  useEffect(() => { load() }, [load])

  const addRucher = useCallback(async (data: any) => {
    if (isOnline) {
      const created = await createRucher(data)
      setRuchers(prev => [created, ...prev])
      await offlineDB.putRucher(created)
      return created
    } else {
      const tempId = `offline_${Date.now()}`
      const temp = { ...data, id: tempId, created_at: new Date().toISOString() }
      await offlineDB.putRucher(temp)
      await offlineDB.addPendingOp({ id: tempId, type: 'create', store: 'ruchers', data, timestamp: Date.now() })
      setRuchers(prev => [temp as Rucher, ...prev])
      toast.warning('📥 Rucher enregistré hors-ligne')
      return temp
    }
  }, [isOnline])

  const removeRucher = useCallback(async (id: string) => {
    if (isOnline) {
      await deleteRucher(id)
    } else {
      await offlineDB.addPendingOp({ id: `del_${id}_${Date.now()}`, type: 'delete', store: 'ruchers', recordId: id, timestamp: Date.now() })
    }
    await offlineDB.deleteRucher(id)
    setRuchers(prev => prev.filter(r => r.id !== id))
  }, [isOnline])

  return { ruchers, loading, load, addRucher, removeRucher }
}

// ─── Elevage ───────────────────────────────────────────────────────────────

export function useOfflineElevages() {
  const { isOnline } = useOnlineStatus()
  const [elevages, setElevages] = useState<Elevage[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isOnline) {
        const data = await getElevages()
        setElevages(data)
        await offlineDB.saveElevages(data)
      } else {
        const data = await offlineDB.getElevages() as Elevage[]
        setElevages(data)
      }
    } catch {
      const data = await offlineDB.getElevages() as Elevage[]
      setElevages(data)
    } finally {
      setLoading(false)
    }
  }, [isOnline])

  useEffect(() => { load() }, [load])

  const addElevage = useCallback(async (data: any) => {
    if (isOnline) {
      const created = await createElevage(data)
      setElevages(prev => [created, ...prev])
      await offlineDB.putElevage(created)
      return created
    } else {
      const tempId = `offline_${Date.now()}`
      const temp = { ...data, id: tempId, created_at: new Date().toISOString() }
      await offlineDB.putElevage(temp)
      await offlineDB.addPendingOp({ id: tempId, type: 'create', store: 'elevage', data, timestamp: Date.now() })
      setElevages(prev => [temp as Elevage, ...prev])
      toast.warning('📥 Élevage enregistré hors-ligne')
      return temp
    }
  }, [isOnline])

  const removeElevage = useCallback(async (id: string) => {
    if (isOnline) {
      await deleteElevage(id)
    } else {
      await offlineDB.addPendingOp({ id: `del_${id}_${Date.now()}`, type: 'delete', store: 'elevage', recordId: id, timestamp: Date.now() })
    }
    await offlineDB.deleteElevage(id)
    setElevages(prev => prev.filter(e => e.id !== id))
  }, [isOnline])

  return { elevages, loading, load, addElevage, removeElevage }
}
