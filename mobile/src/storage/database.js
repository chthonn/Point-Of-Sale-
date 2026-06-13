import * as SQLite from 'expo-sqlite'

let dbPromise

async function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('zimpos_mobile.db')
  }
  const db = await dbPromise
  await db.execAsync(`
    create table if not exists products (
      id text primary key not null,
      payload text not null
    );
    create table if not exists sales_cache (
      id text primary key not null,
      payload text not null
    );
    create table if not exists offline_sales (
      local_id integer primary key autoincrement,
      payload text not null,
      synced integer not null default 0,
      queued_at text not null
    );
    create table if not exists settings (
      key text primary key not null,
      payload text
    );
  `)
  return db
}

export async function dbGetAll(table) {
  const db = await getDb()
  const rows = await db.getAllAsync(`select * from ${table}`)
  return rows.map((row) => JSON.parse(row.payload))
}

export async function dbPut(table, id, value) {
  const db = await getDb()
  await db.runAsync(
    `insert or replace into ${table} (id, payload) values (?, ?)`,
    [id, JSON.stringify(value)]
  )
}

export async function dbDelete(table, id) {
  const db = await getDb()
  await db.runAsync(`delete from ${table} where id = ?`, [id])
}

export async function dbClear(table) {
  const db = await getDb()
  await db.runAsync(`delete from ${table}`)
}

export async function dbSetSetting(key, value) {
  const db = await getDb()
  await db.runAsync(
    'insert or replace into settings (key, payload) values (?, ?)',
    [key, JSON.stringify(value)]
  )
}

export async function dbGetSetting(key) {
  const db = await getDb()
  const row = await db.getFirstAsync('select payload from settings where key = ?', [key])
  return row?.payload ? JSON.parse(row.payload) : null
}

export async function dbQueueSale(record) {
  const db = await getDb()
  const queuedAt = new Date().toISOString()
  const result = await db.runAsync(
    'insert into offline_sales (payload, synced, queued_at) values (?, 0, ?)',
    [JSON.stringify(record), queuedAt]
  )
  return { ...record, local_id: result.lastInsertRowId, queued_at: queuedAt, synced: false }
}

export async function dbGetPendingSales() {
  const db = await getDb()
  const rows = await db.getAllAsync('select * from offline_sales where synced = 0 order by local_id asc')
  return rows.map((row) => ({
    ...JSON.parse(row.payload),
    local_id: row.local_id,
    queued_at: row.queued_at,
    synced: row.synced === 1,
  }))
}

export async function dbMarkSaleSynced(localId) {
  const db = await getDb()
  await db.runAsync('update offline_sales set synced = 1 where local_id = ?', [localId])
}

export async function dbExportAll() {
  const db = await getDb()
  const [products, sales, offlineSales, settings] = await Promise.all([
    db.getAllAsync('select * from products'),
    db.getAllAsync('select * from sales_cache'),
    db.getAllAsync('select * from offline_sales'),
    db.getAllAsync('select * from settings'),
  ])
  return {
    exported_at: new Date().toISOString(),
    stores: {
      products: products.map((r) => JSON.parse(r.payload)),
      sales: sales.map((r) => JSON.parse(r.payload)),
      offline_sales: offlineSales.map((r) => ({
        local_id: r.local_id,
        synced: r.synced === 1,
        queued_at: r.queued_at,
        ...JSON.parse(r.payload),
      })),
      settings: settings.map((r) => ({ key: r.key, value: r.payload ? JSON.parse(r.payload) : null })),
    },
  }
}

export async function dbClearLocalData() {
  const db = await getDb()
  await db.execAsync('delete from products; delete from sales_cache; delete from offline_sales; delete from settings;')
}
