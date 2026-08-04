// lib/offline/db.ts
// IndexedDB wrapper for offline data storage

const DB_NAME = 'filahadzair-offline'
const DB_VERSION = 1

const STORES = {
  parcelles:  'parcelles',
  ruchers:    'ruchers',
  elevage:    'elevage',
  pendingOps: 'pending_ops', // operations to sync when back online
} as const

export type PendingOp = {
  id: string
  type: 'create' | 'update' | 'delete'
  store: 'parcelles' | 'ruchers' | 'elevage'
  data?: any
  recordId?: string
  timestamp: number
}

let db: IDBDatabase | null = null

async function openDB(): Promise<IDBDatabase> {
  if (db) return db

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)

    req.onupgradeneeded = (e) => {
      const database = (e.target as IDBOpenDBRequest).result

      if (!database.objectStoreNames.contains(STORES.parcelles)) {
        database.createObjectStore(STORES.parcelles, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.ruchers)) {
        database.createObjectStore(STORES.ruchers, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.elevage)) {
        database.createObjectStore(STORES.elevage, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(STORES.pendingOps)) {
        database.createObjectStore(STORES.pendingOps, { keyPath: 'id' })
      }
    }

    req.onsuccess = () => { db = req.result; resolve(req.result) }
    req.onerror  = () => reject(req.error)
  })
}

// Generic get all
async function getAll<T>(storeName: string): Promise<T[]> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx  = database.transaction(storeName, 'readonly')
    const req = tx.objectStore(storeName).getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror   = () => reject(req.error)
  })
}

// Generic put (upsert)
async function putRecord(storeName: string, record: any): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx  = database.transaction(storeName, 'readwrite')
    const req = tx.objectStore(storeName).put(record)
    req.onsuccess = () => resolve()
    req.onerror   = () => reject(req.error)
  })
}

// Generic put many
async function putMany(storeName: string, records: any[]): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx    = database.transaction(storeName, 'readwrite')
    const store = tx.objectStore(storeName)
    records.forEach(r => store.put(r))
    tx.oncomplete = () => resolve()
    tx.onerror    = () => reject(tx.error)
  })
}

// Generic delete
async function deleteRecord(storeName: string, id: string): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx  = database.transaction(storeName, 'readwrite')
    const req = tx.objectStore(storeName).delete(id)
    req.onsuccess = () => resolve()
    req.onerror   = () => reject(req.error)
  })
}

// Clear a store
async function clearStore(storeName: string): Promise<void> {
  const database = await openDB()
  return new Promise((resolve, reject) => {
    const tx  = database.transaction(storeName, 'readwrite')
    const req = tx.objectStore(storeName).clear()
    req.onsuccess = () => resolve()
    req.onerror   = () => reject(req.error)
  })
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const offlineDB = {
  // Parcelles
  getParcelles:  () => getAll(STORES.parcelles),
  saveParcelles: (data: any[]) => putMany(STORES.parcelles, data),
  putParcelle:   (p: any) => putRecord(STORES.parcelles, p),
  deleteParcelle:(id: string) => deleteRecord(STORES.parcelles, id),

  // Ruchers
  getRuchers:    () => getAll(STORES.ruchers),
  saveRuchers:   (data: any[]) => putMany(STORES.ruchers, data),
  putRucher:     (r: any) => putRecord(STORES.ruchers, r),
  deleteRucher:  (id: string) => deleteRecord(STORES.ruchers, id),

  // Elevage
  getElevages:   () => getAll(STORES.elevage),
  saveElevages:  (data: any[]) => putMany(STORES.elevage, data),
  putElevage:    (e: any) => putRecord(STORES.elevage, e),
  deleteElevage: (id: string) => deleteRecord(STORES.elevage, id),

  // Pending ops (for sync)
  getPendingOps:   (): Promise<PendingOp[]> => getAll(STORES.pendingOps),
  addPendingOp:    (op: PendingOp) => putRecord(STORES.pendingOps, op),
  removePendingOp: (id: string) => deleteRecord(STORES.pendingOps, id),
  clearPendingOps: () => clearStore(STORES.pendingOps),
}
