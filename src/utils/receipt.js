import { formatCurrency } from './currency'
import { format } from 'date-fns'

function getBusinessDetails(business) {
  if (typeof business === 'string') return { business_name: business }
  return business || {}
}

export function generateReceiptHTML(sale, items, business = 'My Shop') {
  const businessDetails = getBusinessDetails(business)
  const businessName = businessDetails.business_name || 'My Shop'
  const date = format(new Date(sale.created_at || new Date()), 'dd/MM/yyyy HH:mm')
  const receiptNumber = sale.receipt_number || sale.id || 'Pending'
  const itemRows = items.map(item => `
    <tr>
      <td style="padding:4px 0">${item.name || item.product_id}</td>
      <td style="text-align:center">${item.quantity}</td>
      <td style="text-align:right">${formatCurrency(item.price)}</td>
      <td style="text-align:right">${formatCurrency(item.price * item.quantity)}</td>
    </tr>
  `).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Receipt ${receiptNumber}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Courier New', monospace; font-size: 12px; width: 300px; padding: 16px; }
        h1 { font-size: 18px; text-align: center; margin-bottom: 4px; }
        .center { text-align: center; }
        .muted { color: #333; }
        .divider { border-top: 1px dashed #000; margin: 8px 0; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; font-weight: bold; padding: 4px 0; border-bottom: 1px solid #000; }
        .total-row td { font-weight: bold; padding: 4px 0; font-size: 14px; }
        .footer { text-align: center; margin-top: 12px; font-size: 11px; }
      </style>
    </head>
    <body>
      <h1>${businessName}</h1>
      ${businessDetails.phone ? `<p class="center muted">${businessDetails.phone}</p>` : ''}
      ${businessDetails.address ? `<p class="center muted">${businessDetails.address}</p>` : ''}
      ${businessDetails.tax_number ? `<p class="center muted">Tax/VAT: ${businessDetails.tax_number}</p>` : ''}
      <p class="center">ZimPOS Receipt</p>
      <p class="center">Receipt: ${receiptNumber}</p>
      <p class="center">${date}</p>
      <div class="divider"></div>
      <table>
        <thead><tr>
          <th>Item</th><th style="text-align:center">Qty</th>
          <th style="text-align:right">Price</th><th style="text-align:right">Total</th>
        </tr></thead>
        <tbody>${itemRows}</tbody>
      </table>
      <div class="divider"></div>
      <table>
        <tr class="total-row">
          <td colspan="3">TOTAL</td>
          <td style="text-align:right">${formatCurrency(sale.total)}</td>
        </tr>
      </table>
      <div class="divider"></div>
      <p class="footer">Thank you for your business!</p>
      <p class="footer">Powered by ZimPOS</p>
    </body>
    </html>
  `
}

export function printReceipt(sale, items, business) {
  const html = generateReceiptHTML(sale, items, business)
  const win = window.open('', '_blank', 'width=350,height=600')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => { win.print(); win.close() }, 500)
}

export function shareViaWhatsApp(sale, items, business) {
  const businessDetails = getBusinessDetails(business)
  const businessName = businessDetails.business_name || 'My Shop'
  const itemList = items.map(i => `${i.name} x${i.quantity} = ${formatCurrency(i.price * i.quantity)}`).join('\n')
  const detailLines = [
    sale.receipt_number ? `Receipt: ${sale.receipt_number}` : '',
    businessDetails.phone ? `Phone: ${businessDetails.phone}` : '',
    businessDetails.address ? `Address: ${businessDetails.address}` : '',
    businessDetails.tax_number ? `Tax/VAT: ${businessDetails.tax_number}` : '',
  ].filter(Boolean).join('\n')
  const text = `*${businessName} Receipt*\n${detailLines ? `${detailLines}\n` : ''}\n${itemList}\n\n*TOTAL: ${formatCurrency(sale.total)}*\n\nThank you!`
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`
  window.open(url, '_blank')
}
