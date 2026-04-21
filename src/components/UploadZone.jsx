import { useRef, useState } from 'react'

const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'

export default function UploadZone({ sessionId, onResult, onLoading }) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef()

  async function processFile(file) {
    if (!file) return
    setError('')
    onLoading(true)

    try {
      const base64 = await toBase64(file)
      const imageBase64 = base64.split(',')[1]
      const mimeType = file.type || 'image/jpeg'

      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType, sessionId }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `Server error ${res.status}`)
      }

      const result = await res.json()
      onResult(result, base64)
    } catch (e) {
      setError(e.message)
    } finally {
      onLoading(false)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    processFile(e.dataTransfer.files[0])
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragging ? 'var(--text-2)' : 'var(--border-strong)'}`,
          borderRadius: 12,
          padding: '48px 32px',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragging ? 'var(--border)' : 'var(--surface)',
          transition: 'all 0.2s',
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 12 }}>🧾</div>
        <p style={{ fontFamily: 'var(--font-ui)', color: 'var(--text-2)', margin: 0, fontSize: 15 }}>
          Drag & drop a receipt here
        </p>
        <p style={{ color: 'var(--text-3)', margin: '6px 0 0', fontSize: 13 }}>
          JPEG · PNG · WEBP · PDF
        </p>
        <button
          style={{
            marginTop: 16,
            padding: '8px 20px',
            background: 'var(--text)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontFamily: 'var(--font-ui)',
            fontSize: 14,
            cursor: 'pointer',
          }}
          onClick={e => { e.stopPropagation(); inputRef.current.click() }}
        >
          Browse file
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          style={{ display: 'none' }}
          onChange={e => processFile(e.target.files[0])}
        />
      </div>
      {error && (
        <p style={{ color: 'var(--red)', fontFamily: 'var(--font-ui)', fontSize: 13, marginTop: 8 }}>
          {error}
        </p>
      )}
    </div>
  )
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
