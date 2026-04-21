import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

function getOrCreateSessionId() {
  let id = sessionStorage.getItem('receipt_session')
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem('receipt_session', id)
  }
  return id
}

export function useSessionId() {
  return useRef(getOrCreateSessionId()).current
}

export default function SessionSync({ sessionId, onResult }) {
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [waiting, setWaiting] = useState(true)
  const [dots, setDots] = useState('.')
  const pollRef = useRef()

  const url = `${window.location.origin}${window.location.pathname}?session=${sessionId}`

  useEffect(() => {
    QRCode.toDataURL(url, { width: 200, margin: 2, color: { dark: '#1C1917', light: '#FFFFFF' } })
      .then(setQrDataUrl)
  }, [url])

  // Animated ellipsis
  useEffect(() => {
    const t = setInterval(() => setDots(d => d.length >= 3 ? '.' : d + '.'), 600)
    return () => clearInterval(t)
  }, [])

  // Poll Redis
  useEffect(() => {
    let active = true
    async function poll() {
      try {
        const res = await fetch(`/api/result?session=${sessionId}`)
        if (!res.ok) return
        const data = await res.json()
        if (data.result && active) {
          active = false
          clearInterval(pollRef.current)
          setWaiting(false)
          onResult(data.result, data.imageDataUrl)
        }
      } catch {}
    }
    pollRef.current = setInterval(poll, 3000)
    return () => { active = false; clearInterval(pollRef.current) }
  }, [sessionId, onResult])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, padding: '8px 0' }}>
      <div className="ticket" style={{ padding: 24, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="pulse-dot" />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 500, color: 'var(--text-2)', letterSpacing: '0.1em' }}>
            LIVE
          </span>
        </div>

        {qrDataUrl
          ? <img src={qrDataUrl} alt="QR code" style={{ width: 180, height: 180, borderRadius: 8 }} />
          : <div style={{ width: 180, height: 180, background: 'var(--border)', borderRadius: 8 }} />
        }

        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 13, color: 'var(--text-2)', margin: 0, textAlign: 'center' }}>
          Scan with your phone camera
        </p>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', margin: 0, wordBreak: 'break-all', maxWidth: 200, textAlign: 'center' }}>
          {url}
        </p>
      </div>

      {waiting && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-3)', fontSize: 13, fontFamily: 'var(--font-ui)' }}>
          <div className="spinner" />
          Waiting for phone upload{dots}
        </div>
      )}
    </div>
  )
}
