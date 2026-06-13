import { getSetting, saveSetting } from '../storage/settingsStore'

export const CURRENCIES = {
  USD: { code: 'USD', symbol: '$' },
  ZIG: { code: 'ZIG', symbol: 'ZiG' },
}

let currentCurrency = 'USD'

export async function hydrateCurrency() {
  currentCurrency = (await getSetting('currency')) || 'USD'
  return currentCurrency
}

export function getCurrency() {
  return currentCurrency
}

export async function setCurrency(code) {
  currentCurrency = CURRENCIES[code] ? code : 'USD'
  await saveSetting('currency', currentCurrency)
  return currentCurrency
}

export function formatCurrency(amount, currency = currentCurrency) {
  const numeric = Number(amount || 0)
  const config = CURRENCIES[currency] || CURRENCIES.USD
  return `${config.symbol}${numeric.toFixed(2)}`
}
