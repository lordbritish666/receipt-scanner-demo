import { useState } from 'react'
import UploadZone from './components/UploadZone.jsx'
import ResultTable from './components/ResultTable.jsx'
import SessionSync, { useSessionId } from './components/SessionSync.jsx'
import Dashboard, { appendLog } from './components/Dashboard.jsx'

const isPhone = new URLSearchParams(window.location.search).has('session')
const phoneSessionId = new URLSearchParams(window.location.search).get('session')

// ─── Phone view ──────────────────────────────────────────────────────────────
function PhoneApp() {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  function handleResult() { setDone(true) }

  if (done) {
    return (
      <div style={pageCenter}>
        <div className="fade-up" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 56 }}>✓</div>
          <h2 style={displayH2}>Receipt sent!</h2>
          <p style={{ fontFamily: 'var(--font-ui)', color: 'var(--text-2)', fontSize: 15 }}>
            Check your PC — it should appear within a few seconds.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={pageCenter}>
      <div className="fade-up" style={{ width: '100%', maxWidth: 420, padding: '0 20px' }}>
        <h1 style={{ ...displayH1, textAlign: 'center', marginBottom: 8 }}>Scan Receipt</h1>
        <p style={{ fontFamily: 'var(--font-ui)', color: 'var(--text-2)', textAlign: 'center', fontSize: 15, marginBottom: 24 }}>
          Upload your receipt — it'll appear on your PC automatically.
        </p>
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <div className="spinner" style={{ width: 28, height: 28 }} />
          </div>
        )}
        <UploadZone sessionId={phoneSessionId} onResult={handleResult} onLoading={setLoading} />
        {error && <p style={{ color: 'var(--red)', fontSize: 13, marginTop: 8 }}>{error}</p>}
      </div>
    </div>
  )
}

// ─── PC view ─────────────────────────────────────────────────────────────────
const TABS = ['Scan via Phone', 'Upload from PC']

function PCApp() {
  const sessionId = useSessionId()
  const [tab, setTab] = useState(0)
  const [result, setResult] = useState(null)
  const [imageDataUrl, setImageDataUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [logRefresh, setLogRefresh] = useState(0)

  function handleResult(res, img) {
    setResult(res)
    setImageDataUrl(img || null)
  }

  function handleSave(row) {
    appendLog(row)
    setLogRefresh(r => r + 1)
  }

  function handleClear() {
    setResult(null)
    setImageDataUrl(null)
  }

  return (
    <div style={{ minHeight: '100vh', padding: '0 20px 60px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        {/* Hero */}
        <header style={{ padding: '48px 0 32px', textAlign: 'center' }}>
          <h1 className="fade-up-1" style={displayH1}>
            <em>Receipt Scanner</em>
          </h1>
          <p className="fade-up-2" style={{ fontFamily: 'var(--font-ui)', color: 'var(--text-2)', fontSize: 16, margin: 0 }}>
            Scan a receipt → copy a perfect Excel row
          </p>
        </header>

        {/* Steps */}
        {!result && (
          <div className="fade-up-2" style={{ display: 'flex', gap: 0, marginBottom: 32, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
            {[
              { n: '1', label: 'Upload or scan', desc: 'Drag a photo or use your phone camera' },
              { n: '2', label: 'AI extracts fields', desc: 'GPT-4o reads all 8 expense fields' },
              { n: '3', label: 'Copy for Excel', desc: 'Paste a perfectly formatted TSV row' },
            ].map((s, i) => (
              <div key={i} style={{ flex: 1, padding: '18px 20px', borderRight: i < 2 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', marginBottom: 4 }}>Step {s.n}</div>
                <div style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 2 }}>{s.label}</div>
                <div style={{ fontFamily: 'var(--font-ui)', fontSize: 12, color: 'var(--text-2)' }}>{s.desc}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tab bar */}
        {!result && (
          <div className="fade-up-3" style={{ display: 'flex', gap: 0, marginBottom: 20, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
            {TABS.map((t, i) => (
              <button
                key={t}
                onClick={() => setTab(i)}
                style={{
                  flex: 1, padding: '9px 0',
                  background: tab === i ? 'var(--text)' : 'transparent',
                  color: tab === i ? '#fff' : 'var(--text-2)',
                  border: 'none', borderRadius: 7,
                  fontFamily: 'var(--font-ui)', fontSize: 14, fontWeight: tab === i ? 600 : 400,
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Scanner / QR */}
        {!result && (
          <div className="fade-up-3">
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '24px 0', color: 'var(--text-2)', fontFamily: 'var(--font-ui)', fontSize: 14 }}>
                <div className="spinner" />
                Extracting fields with GPT-4o…
              </div>
            )}
            {!loading && (
              tab === 0
                ? <SessionSync sessionId={sessionId} onResult={handleResult} />
                : <UploadZone sessionId={null} onResult={handleResult} onLoading={setLoading} />
            )}
          </div>
        )}

        {/* Result */}
        {result && (
          <ResultTable
            result={result}
            imageDataUrl={imageDataUrl}
            onSave={handleSave}
            onClear={handleClear}
          />
        )}

        {/* Dashboard */}
        <Dashboard refreshToken={logRefresh} />
      </div>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  return isPhone ? <PhoneApp /> : <PCApp />
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const displayH1 = {
  fontFamily: 'var(--font-display)',
  fontSize: 'clamp(28px, 5vw, 42px)',
  fontWeight: 600,
  fontStyle: 'italic',
  color: 'var(--text)',
  margin: '0 0 8px',
}

const displayH2 = {
  fontFamily: 'var(--font-display)',
  fontSize: 28,
  fontStyle: 'italic',
  color: 'var(--text)',
  margin: '12px 0 8px',
}

const pageCenter = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 20px',
}
