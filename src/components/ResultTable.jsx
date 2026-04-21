import { useState } from 'react'
import { toTSV, copyToClipboard } from '../lib/clipboard.js'

const CATEGORIES = ['Meals', 'Transport', 'Accommodation', 'Office Supplies', 'Entertainment', 'Utilities', 'Other']

const FIELD_CONFIG = [
  { key: 'date',        label: 'Date',              type: 'text',     placeholder: 'YYYY-MM-DD' },
  { key: 'merchant',   label: 'Merchant / Vendor', type: 'text',     placeholder: 'Merchant name' },
  { key: 'category',   label: 'Category',          type: 'select' },
  { key: 'description',label: 'Description',       type: 'text',     placeholder: 'What was purchased' },
  { key: 'subtotal',   label: 'Subtotal',          type: 'text',     placeholder: '0.00', mono: true },
  { key: 'tax',        label: 'Tax',               type: 'text',     placeholder: '0.00', mono: true },
  { key: 'total',      label: 'Total',             type: 'text',     placeholder: '0.00', mono: true },
  { key: 'currency',   label: 'Currency',          type: 'text',     placeholder: 'USD', mono: true },
]

export default function ResultTable({ result, imageDataUrl, onSave, onClear }) {
  const [fields, setFields] = useState(result)
  const [includeHeader, setIncludeHeader] = useState(true)
  const [copied, setCopied] = useState(false)

  function set(key, val) { setFields(f => ({ ...f, [key]: val })) }

  async function handleCopy() {
    const tsv = toTSV([fields], includeHeader)
    await copyToClipboard(tsv)
    onSave(fields)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const catClass = `cat-${(fields.category || 'Other').replace(/\s+/g, '-')}`

  return (
    <div className="fade-up" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
      {imageDataUrl && (
        <div style={{ borderBottom: '1px solid var(--border)', padding: 16, display: 'flex', justifyContent: 'center' }}>
          <img src={imageDataUrl} alt="Receipt" style={{ maxHeight: 220, maxWidth: '100%', borderRadius: 8, objectFit: 'contain' }} />
        </div>
      )}

      <div style={{ padding: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {FIELD_CONFIG.map(f => (
            <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', color: 'var(--text-3)', textTransform: 'uppercase' }}>
                {f.label}
              </label>
              {f.type === 'select' ? (
                <select
                  value={fields.category || 'Other'}
                  onChange={e => set('category', e.target.value)}
                  style={inputStyle()}
                >
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              ) : (
                <input
                  type="text"
                  value={fields[f.key] || ''}
                  onChange={e => set(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  style={inputStyle(f.mono)}
                />
              )}
            </div>
          ))}
        </div>

        {fields.category && (
          <div style={{ marginTop: 12 }}>
            <span className={catClass} style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
              {fields.category}
            </span>
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid var(--border)', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-2)', cursor: 'pointer' }}>
          <input type="checkbox" checked={includeHeader} onChange={e => setIncludeHeader(e.target.checked)} />
          Include header row
        </label>
        <div style={{ flex: 1 }} />
        <button onClick={onClear} style={btnStyle('ghost')}>
          Clear & scan new
        </button>
        <button onClick={handleCopy} style={btnStyle('primary')}>
          {copied ? '✓ Copied!' : 'Copy for Excel'}
        </button>
      </div>
    </div>
  )
}

function inputStyle(mono = false) {
  return {
    padding: '7px 10px',
    border: '1px solid var(--border)',
    borderRadius: 8,
    fontSize: 14,
    fontFamily: mono ? 'var(--font-mono)' : 'var(--font-ui)',
    color: 'var(--text)',
    background: 'var(--bg)',
    outline: 'none',
    width: '100%',
  }
}

function btnStyle(variant) {
  if (variant === 'primary') return {
    padding: '8px 18px',
    background: 'var(--text)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontFamily: 'var(--font-ui)',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
  }
  return {
    padding: '8px 18px',
    background: 'transparent',
    color: 'var(--text-2)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    fontFamily: 'var(--font-ui)',
    fontSize: 14,
    cursor: 'pointer',
  }
}
