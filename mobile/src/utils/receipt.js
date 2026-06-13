import { Share } from 'react-native'
import { format } from 'date-fns'
import { formatCurrency } from './currency'

export function createReceiptNumber() {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `RCPT-${stamp}-${random}`
}

export function buildReceiptText(sale, items, business = {}) {
  const businessName = business?.business_name || 'My Shop'
  const detailLines = [
    sale.receipt_number ? `Receipt: ${sale.receipt_number}` : '',
    business?.phone ? `Phone: ${business.phone}` : '',
    business?.address ? `Address: ${business.address}` : '',
    business?.tax_number ? `Tax/VAT: ${business.tax_number}` : '',
    `Date: ${format(new Date(sale.created_at || new Date()), 'dd/MM/yyyy HH:mm')}`,
  ].filter(Boolean)
  const itemLines = items.map((item) => {
    const name = item.name || item.products?.name || item.product_id || 'Product'
    return `${name} x${item.quantity} = ${formatCurrency(item.price * item.quantity)}`
  })
  return [
    `*${businessName} Receipt*`,
    ...detailLines,
    '',
    ...itemLines,
    '',
    `*TOTAL: ${formatCurrency(sale.total)}*`,
    '',
    'Thank you!',
  ].join('\n')
}

export function shareReceipt(sale, items, business) {
  return Share.share({ message: buildReceiptText(sale, items, business) })
}
