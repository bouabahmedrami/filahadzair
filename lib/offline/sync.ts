// lib/offline/sync.ts
// Sync pending offline operations to Supabase when back online

import { createClient } from '@/lib/supabase/client'
import { offlineDB, type PendingOp } from './db'

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error'

export interface SyncResult {
  synced: number
  failed: number
  errors: string[]
}

async function execOp(supabase: ReturnType<typeof createClient>, op: PendingOp): Promise<void> {
  const { type, store, data, recordId } = op

  if (type === 'create') {
    const { error } = await supabase.from(store).insert(data)
    if (error) throw error
  } else if (type === 'update') {
    if (!recordId) throw new Error('Missing recordId for update')
    const { error } = await supabase.from(store).update(data).eq('id', recordId)
    if (error) throw error
  } else if (type === 'delete') {
    if (!recordId) throw new Error('Missing recordId for delete')
    const { error } = await supabase.from(store).delete().eq('id', recordId)
    if (error) throw error
  }
}

export async function syncPendingOps(
  onProgress?: (done: number, total: number) => void
): Promise<SyncResult> {
  const supabase = createClient()
  const ops      = await offlineDB.getPendingOps()

  if (ops.length === 0) return { synced: 0, failed: 0, errors: [] }

  // Sort by timestamp to preserve order
  ops.sort((a, b) => a.timestamp - b.timestamp)

  let synced = 0
  let failed = 0
  const errors: string[] = []

  for (const op of ops) {
    try {
      await execOp(supabase, op)
      await offlineDB.removePendingOp(op.id)
      synced++
    } catch (e: any) {
      failed++
      errors.push(`${op.type} ${op.store}: ${e.message}`)
    }
    onProgress?.(synced + failed, ops.length)
  }

  return { synced, failed, errors }
}

// Pull fresh data from Supabase and cache locally
export async function pullAndCache(): Promise<void> {
  const supabase = createClient()

  const [p, r, e] = await Promise.all([
    supabase.from('parcelles').select('*'),
    supabase.from('ruchers').select('*'),
    supabase.from('elevage').select('*'),
  ])

  await Promise.all([
    p.data && offlineDB.saveParcelles(p.data),
    r.data && offlineDB.saveRuchers(r.data),
    e.data && offlineDB.saveElevages(e.data),
  ])
}

// Full sync: push pending ops then pull fresh data
export async function fullSync(
  onProgress?: (done: number, total: number) => void
): Promise<SyncResult> {
  const result = await syncPendingOps(onProgress)
  await pullAndCache()
  return result
}
