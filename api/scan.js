import OpenAI from 'openai'

const SYSTEM_PROMPT = `You are a receipt data extractor. Extract fields from the receipt image and return ONLY valid JSON with exactly these keys:
{
  "date": "YYYY-MM-DD or empty string",
  "merchant": "merchant/vendor name or empty string",
  "category": "one of: Meals, Transport, Accommodation, Office Supplies, Entertainment, Utilities, Other",
  "description": "brief description of purchase or empty string",
  "subtotal": "numeric string or empty string",
  "tax": "numeric string or empty string",
  "total": "numeric string or empty string",
  "currency": "3-letter ISO code e.g. USD, SGD or empty string"
}
Return ONLY the JSON object, no markdown, no explanation.`

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { imageBase64, mimeType, sessionId } = req.body
  if (!imageBase64 || !mimeType) return res.status(400).json({ error: 'imageBase64 and mimeType required' })

  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY not configured' })

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  const completion = await client.chat.completions.create({
    model: 'gpt-4o',
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: SYSTEM_PROMPT },
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: 'high' },
          },
        ],
      },
    ],
    max_tokens: 512,
  })

  const result = JSON.parse(completion.choices[0].message.content)

  // Push to Redis directly if session sync requested (result only — image is too large for Upstash free tier)
  if (sessionId && process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const payload = JSON.stringify({ result })
    const redisRes = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/set/receipt:${sessionId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([payload, 'EX', 3600]),
    })
    if (!redisRes.ok) console.error('Redis write failed:', await redisRes.text())
  }

  return res.status(200).json(result)
}
