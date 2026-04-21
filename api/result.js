export default async function handler(req, res) {
  const { UPSTASH_REDIS_REST_URL: URL, UPSTASH_REDIS_REST_TOKEN: TOKEN } = process.env

  if (!URL || !TOKEN || URL.includes('your_upstash')) {
    return res.status(503).json({ error: 'Redis not configured' })
  }

  const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }

  try {
    if (req.method === 'GET') {
      const { session } = req.query
      if (!session) return res.status(400).json({ error: 'session param required' })

      const r = await fetch(`${URL}/get/receipt:${session}`, { headers })
      const json = await r.json()

      if (!json.result) return res.status(200).json({ result: null })

      const data = JSON.parse(json.result)
      return res.status(200).json(data)
    }

    if (req.method === 'POST') {
      const { sessionId, result, imageDataUrl } = req.body
      if (!sessionId || !result) return res.status(400).json({ error: 'sessionId and result required' })

      const payload = JSON.stringify({ result, imageDataUrl })
      await fetch(`${URL}/set/receipt:${sessionId}`, {
        method: 'POST',
        headers,
        body: JSON.stringify([payload, 'EX', 3600]),
      })

      return res.status(200).json({ ok: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
}
