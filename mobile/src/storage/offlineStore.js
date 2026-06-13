import {
  dbClear,
  dbClearLocalData,
  dbDelete,
  dbExportAll,
  dbGetAll,
  dbGetPendingSales,
  dbMarkSaleSynced,
  dbPut,
  dbQueueSale,
} from './database'

export async function cacheProducts(products) {
  await dbClear('products')
  await Promise.all(products.map((product) => dbPut('products', product.id, product)))
}

export function getCachedProducts() {
  return dbGetAll('products')
}

export function updateCachedProduct(product) {
  return dbPut('products', product.id, product)
}

export function deleteCachedProduct(id) {
  return dbDelete('products', id)
}

export async function cacheSales(sales) {
  await dbClear('sales_cache')
  await Promise.all(sales.map((sale) => dbPut('sales_cache', sale.id, sale)))
}

export function getCachedSales() {
  return dbGetAll('sales_cache')
}

export function queueOfflineSale(record) {
  return dbQueueSale(record)
}

export function getPendingOfflineSales() {
  return dbGetPendingSales()
}

export function markOfflineSaleSynced(localId) {
  return dbMarkSaleSynced(localId)
}

export const exportAllData = dbExportAll
export const clearAllData = dbClearLocalData
