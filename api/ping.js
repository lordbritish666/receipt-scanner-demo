export default async function handler(req, res) {
  const { UPSTASH_REDIS_REST_URL: URL, UPSTASH_REDIS_REST_TOKEN: TOKEN, OPENAI_API_KEY } = process.env

  const checks = {
    openai: !!OPENAI_API_KEY,
    redisUrl: URL || '(missing)',
    redisToken: TOKEN ? TOKEN.slice(0, 6) + '...' : '(missing)',
    redisWrite: null,
    redisRead: null,
  }

  if (URL && TOKEN) {
    try {
      const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }
      const w = await fetch(`${URL}/set/ping_test`, {
        method: 'POST', headers,
        body: JSON.stringify(['pong', 'EX', 60]),
      })
      const wj = await w.json()
      checks.redisWrite = wj

      const r = await fetch(`${URL}/get/ping_test`, { headers })
      const rj = await r.json()
      checks.redisRead = rj
    } catch (e) {
      checks.redisError = e.message
    }
  }

  return res.status(200).json(checks)
}
