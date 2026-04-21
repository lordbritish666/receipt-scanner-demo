import { useState } from 'react'
import { toTSV, copyToClipboard } from '../lib/clipboard.js'

const STORAGE_KEY = 'receipt_log'

export function loadLog() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}

export function appendLog(row) {
  const log = loadLog()
  log.push({ ...row, _ts: Date.now() })
  localStorage.setItem(STORAGE_KEY, JSON.stringify(log))
}

export default function Dashboard({ refreshToken }) {
  const rows = loadLog()
  const [copied, setCopied] = useState(false)

  if (rows.length === 0) return null

  const currencies = [...new Set(rows.map(r => r.currency).filter(Boolean))]
  const totals = currencies.map(cur => {
    const sum = rows.filter(r => r.currency === cur).reduce((acc, r) => acc + (parseFloat(r.total) || 0), 0)
    return `${cur} ${sum.toFixed(2)}`
  })

  async function handleCopyAll() {
    await copyToClipboard(toTSV(rows, true))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleClear() {
    localStorage.removeItem(STORAGE_KEY)
    window.location.reload()
  }

  return (
    <div className="fade-up" style={{ marginTop: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 22, margin: 0, color: 'var(--text)' }}>
          Activity Log
        </h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-3)' }}>
          {rows.length} receipt{rows.length !== 1 ? 's' : ''}
        </span>
        <div style={{ flex: 1 }} />
        {totals.length > 0 && (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--green)', fontWeight: 500 }}>
            {totals.join(' · ')}
          </span>
        )}
        <button onClick={handleCopyAll} style={btnStyle('primary')}>
          {copied ? '✓ Copied!' : 'Copy all rows'}
        </button>
        <button onClick={handleClear} style={btnStyle('ghost')}>
          Clear log
        </button>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Date', 'Merchant', 'Category', 'Description', 'Subtotal', 'Tax', 'Total', 'Currency'].map(h => (
                <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontFamily: 'var(--font-ui)', fontWeight: 600, color: 'var(--text-3)', fontSize: 11, letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ borderBottom: i < rows.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <td style={cell()}>{r.date || '—'}</td>
                <td style={cell(true)}>{r.merchant || '—'}</td>
                <td style={cell()}>
                  {r.category && (
                    <span className={`cat-${(r.category).replace(/\s+/g, '-')}`} style={{ padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500 }}>
                      {r.category}
                    </span>
                  )}
                </td>
                <td style={cell(true)}>{r.description || '—'}</td>
                <td style={{ ...cell(), fontFamily: 'var(--font-mono)' }}>{r.subtotal || '—'}</td>
                <td style={{ ...cell(), fontFamily: 'var(--font-mono)' }}>{r.tax || '—'}</td>
                <td style={{ ...cell(), fontFamily: 'var(--font-mono)', color: 'var(--green)', fontWeight: 500 }}>{r.total || '—'}</td>
                <td style={{ ...cell(), fontFamily: 'var(--font-mono)' }}>{r.currency || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function cell(truncate = false) {
  return {
    padding: '10px 14px',
    color: 'var(--text)',
    whiteSpace: truncate ? 'nowrap' : 'normal',
    maxWidth: truncate ? 160 : 'auto',
    overflow: truncate ? 'hidden' : 'visible',
    textOverflow: truncate ? 'ellipsis' : 'clip',
  }
}

function btnStyle(variant) {
  if (variant === 'primary') return {
    padding: '7px 14px', background: 'var(--text)', color: '#fff', border: 'none',
    borderRadius: 8, fontFamily: 'var(--font-ui)', fontSize: 13, cursor: 'pointer',
  }
  return {
    padding: '7px 14px', background: 'transparent', color: 'var(--text-2)',
    border: '1px solid var(--border)', borderRadius: 8, fontFamily: 'var(--font-ui)', fontSize: 13, cursor: 'pointer',
  }
}
