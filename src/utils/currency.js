export const CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar', code: 'USD' },
  ZIG: { symbol: 'ZiG', name: 'Zimbabwe Gold', code: 'ZIG' },
}

let currentCurrency = localStorage.getItem('zimpos_currency') || 'USD'

export function setCurrency(code) {
  currentCurrency = code
  localStorage.setItem('zimpos_currency', code)
}

export function getCurrency() {
  return currentCurrency
}

export function formatCurrency(amount, currency = null) {
  const cur = currency || currentCurrency
  const { symbol } = CURRENCIES[cur] || CURRENCIES.USD
  const num = parseFloat(amount) || 0
  return `${symbol}${num.toFixed(2)}`
}

export function formatNumber(num) {
  return new Intl.NumberFormat().format(num || 0)
}
