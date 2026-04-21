const HEADERS = ['Date', 'Merchant / Vendor', 'Category', 'Description', 'Subtotal', 'Tax', 'Total', 'Currency']

export function toTSV(rows, includeHeader) {
  const lines = []
  if (includeHeader) lines.push(HEADERS.join('\t'))
  for (const r of rows) {
    lines.push([
      r.date, r.merchant, r.category, r.description,
      r.subtotal, r.tax, r.total, r.currency,
    ].join('\t'))
  }
  return lines.join('\n')
}

export async function copyToClipboard(text) {
  await navigator.clipboard.writeText(text)
}
