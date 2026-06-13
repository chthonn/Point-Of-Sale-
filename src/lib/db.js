import { openDB } from 'idb'

const DB_NAME = 'zimpos_offline'
const DB_VERSION = 1

let dbPromise = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Products store
        if (!db.objectStoreNames.contains('products')) {
          const productStore = db.createObjectStore('products', { keyPath: 'id' })
          productStore.createIndex('name', 'name', { unique: false })
        }

        // Offline sales queue
        if (!db.objectStoreNames.contains('offline_sales')) {
          const salesStore = db.createObjectStore('offline_sales', {
            keyPath: 'local_id',
            autoIncrement: true,
          })
          salesStore.createIndex('synced', 'synced', { unique: false })
        }

        // Sales cache
        if (!db.objectStoreNames.contains('sales')) {
          db.createObjectStore('sales', { keyPath: 'id' })
        }

        // App settings / user cache
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' })
        }
      },
    })
  }
  return dbPromise
}

// ─── Products ──────────────────────────────────────────────
export async function cacheProducts(products) {
  const db = await getDB()
  const tx = db.transaction('products', 'readwrite')
  await Promise.all([
    ...products.map((p) => tx.store.put(p)),
    tx.done,
  ])
}

export async function getCachedProducts() {
  const db = await getDB()
  return db.getAll('products')
}

export async function updateCachedProduct(product) {
  const db = await getDB()
  await db.put('products', product)
}

export async function deleteCachedProduct(id) {
  const db = await getDB()
  await db.delete('products', id)
}

// ─── Offline Sales Queue ────────────────────────────────────
export async function queueOfflineSale(saleData) {
  const db = await getDB()
  const record = {
    ...saleData,
    synced: false,
    queued_at: new Date().toISOString(),
  }
  const id = await db.add('offline_sales', record)
  return { ...record, local_id: id }
}

export async function getPendingOfflineSales() {
  const db = await getDB()
  const all = await db.getAll('offline_sales')
  return all.filter((s) => !s.synced)
}

export async function markOfflineSaleSynced(localId) {
  const db = await getDB()
  const tx = db.transaction('offline_sales', 'readwrite')
  const record = await tx.store.get(localId)
  if (record) {
    record.synced = true
    await tx.store.put(record)
  }
  await tx.done
}

export async function clearSyncedSales() {
  const db = await getDB()
  const all = await db.getAll('offline_sales')
  const synced = all.filter((s) => s.synced)
  const tx = db.transaction('offline_sales', 'readwrite')
  await Promise.all([
    ...synced.map((s) => tx.store.delete(s.local_id)),
    tx.done,
  ])
}

// ─── Settings ──────────────────────────────────────────────
export async function saveSetting(key, value) {
  const db = await getDB()
  await db.put('settings', { key, value })
}

export async function getSetting(key) {
  const db = await getDB()
  const record = await db.get('settings', key)
  return record ? record.value : null
}

export async function exportAllData() {
  const db = await getDB()
  const [products, offlineSales, sales, settings] = await Promise.all([
    db.getAll('products'),
    db.getAll('offline_sales'),
    db.getAll('sales'),
    db.getAll('settings'),
  ])

  return {
    exported_at: new Date().toISOString(),
    stores: {
      products,
      offline_sales: offlineSales,
      sales,
      settings,
    },
  }
}

export async function clearAllData() {
  const db = await getDB()
  const tx = db.transaction(['products', 'offline_sales', 'sales', 'settings'], 'readwrite')
  await Promise.all([
    tx.objectStore('products').clear(),
    tx.objectStore('offline_sales').clear(),
    tx.objectStore('sales').clear(),
    tx.objectStore('settings').clear(),
    tx.done,
  ])
}

