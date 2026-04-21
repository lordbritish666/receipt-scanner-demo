import express from 'express'
import { readFile } from 'fs/promises'
import { createRequire } from 'module'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(express.json({ limit: '20mb' }))

// Load env from .env.local
const require = createRequire(import.meta.url)
try {
  const envContent = await readFile(path.join(__dirname, '.env.local'), 'utf8')
  for (const line of envContent.split('\n')) {
    const [key, ...vals] = line.split('=')
    if (key && vals.length) process.env[key.trim()] = vals.join('=').trim()
  }
} catch {}

app.post('/api/scan', async (req, res) => {
  const { default: handler } = await import('./api/scan.js?' + Date.now())
  return handler(req, res)
})

app.get('/api/result', async (req, res) => {
  const { default: handler } = await import('./api/result.js?' + Date.now())
  return handler(req, res)
})

app.post('/api/result', async (req, res) => {
  const { default: handler } = await import('./api/result.js?' + Date.now())
  return handler(req, res)
})

app.listen(3001, () => console.log('API server on http://localhost:3001'))
