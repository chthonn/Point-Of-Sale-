import { formatCurrency } from './currency'
import { format } from 'date-fns'

export function generateReceiptHTML(sale, items, businessName = 'My Shop') {
  const date = format(new Date(sale.created_at || new Date()), 'dd/MM/yyyy HH:mm')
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
      <title>Receipt</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family: 'Courier New', monospace; font-size: 12px; width: 300px; padding: 16px; }
        h1 { font-size: 18px; text-align: center; margin-bottom: 4px; }
        .center { text-align: center; }
        .divider { border-top: 1px dashed #000; margin: 8px 0; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; font-weight: bold; padding: 4px 0; border-bottom: 1px solid #000; }
        .total-row td { font-weight: bold; padding: 4px 0; font-size: 14px; }
        .footer { text-align: center; margin-top: 12px; font-size: 11px; }
      </style>
    </head>
    <body>
      <h1>${businessName}</h1>
      <p class="center">ZimPOS Receipt</p>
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

export function printReceipt(sale, items, businessName) {
  const html = generateReceiptHTML(sale, items, businessName)
  const win = window.open('', '_blank', 'width=350,height=600')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => { win.print(); win.close() }, 500)
}

export function shareViaWhatsApp(sale, items, businessName) {
  const itemList = items.map(i => `• ${i.name} x${i.quantity} = ${formatCurrency(i.price * i.quantity)}`).join('\n')
  const text = `*${businessName} Receipt*\n\n${itemList}\n\n*TOTAL: ${formatCurrency(sale.total)}*\n\nThank you! 🙏`
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`
  window.open(url, '_blank')
}
