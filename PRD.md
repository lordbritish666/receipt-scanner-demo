# Receipt Scanner — Full PRD & Build Guide

## Overview
A lightweight web app that scans receipt images using GPT-4o Vision, extracts expense fields, and produces a tab-separated row you can paste directly into Excel. Built with React + Vite on the frontend, Node.js/Express serverless functions on the backend, deployed on Vercel. Cross-device: scan on phone, copy on PC.

---

## Problem
Manually transcribing receipts into expense reports is slow and error-prone. People need a fast way to go from a physical receipt to a structured Excel row.

---

## User Flow

### PC (primary)
1. Open the Vercel URL on a PC/laptop
2. See the hero landing with a 3-step explainer
3. Choose input method via tab bar:
   - **Scan via Phone** → QR code appears; scan with phone camera
   - **Upload from PC** → drag-and-drop or file picker
4. Result table appears with all extracted fields (editable)
5. Fix any fields if needed, tick "Include header row", click **Copy for Excel**
6. Paste into Excel — columns and rows align perfectly
7. Activity log accumulates below for the session

### Phone (via QR)
1. Scan QR code shown on PC
2. Phone opens same URL with `?session=<id>` appended
3. Phone shows upload zone only (no QR)
4. Upload receipt photo → GPT-4o processes it
5. Result pushed to Redis → PC picks it up automatically within ~3s
6. Phone shows "Receipt sent to your PC!" confirmation

---

## Output Table Columns
| Date | Merchant / Vendor | Category | Description | Subtotal | Tax | Total | Currency |

---

## Features

### Core
- Receipt upload: drag-and-drop or file picker (JPEG/PNG/WEBP/PDF)
- GPT-4o Vision extracts all 8 fields with `response_format: json_object`
- Editable result form: all fields editable; category is a dropdown
- Copy for Excel: formats as TSV (tab-separated), optional header row
- One receipt at a time; "Clear & scan new" resets

### Cross-device sync
- PC generates UUID session ID (stored in `sessionStorage`)
- QR code links to `<origin>/?session=<id>`
- Phone scan result + image stored in Upstash Redis (TTL 1 hour)
- PC polls `/api/result?session=<id>` every 3 seconds
- On match: result table auto-populates, receipt image preview shown

### Activity dashboard
- Every "Copy for Excel" action saves row to `localStorage`
- Dashboard shows all rows in a table below the scanner
- Running total displayed (same currency)
- "Copy all rows" exports full history as TSV
- "Clear log" wipes localStorage

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + Vite 8 |
| Styling | Tailwind CSS v4 + inline styles |
| AI | OpenAI GPT-4o (`gpt-4o`) via `openai` npm package |
| Session store | Upstash Redis (free tier, REST API — no SDK) |
| Backend | Vercel Serverless Functions (ESM) |
| Deployment | Vercel (auto-deploy on git push) |
| State | React `useState` + `localStorage` + `sessionStorage` |

---

## Design System ("Clean Ledger")

**Fonts** (Google Fonts):
- `Cormorant Garamond` — display/headings (italic for brand feel)
- `Outfit` — UI text, labels, buttons
- `JetBrains Mono` — amounts, table data, badges

**CSS Variables:**
```css
--bg: #F9F7F4         /* warm ivory page background */
--surface: #FFFFFF    /* cards */
--border: #E2DDD6
--border-strong: #C8C0B4
--text: #1C1917       /* near-black warm */
--text-2: #78716C
--text-3: #A8A29E
--green: #166534      /* money amounts */
--green-bg: #DCFCE7
--amber: #B45309
--amber-bg: #FEF3C7
--red: #DC2626
--red-bg: #FEE2E2
```

**Animations:** `fadeUp` staggered entrance, `pulseDot` for live indicator, CSS spinner

**QR card:** Styled as a physical ticket with perforated CSS edges (`radial-gradient` dot pattern), animated "LIVE" indicator, ellipsis waiting state

**Category pills:** Each category has its own color pair (bg + text):
- Meals → yellow, Transport → blue, Accommodation → purple,
- Office Supplies → green, Entertainment → pink, Utilities → amber, Other → slate

---

## Project Structure

```
receipt-scanner/
├── api/
│   ├── scan.js          # POST: base64 image → GPT-4o → JSON fields
│   └── result.js        # GET/POST: Upstash Redis session store
├── src/
│   ├── App.jsx          # PCApp + PhoneApp + TabBar + Step components
│   ├── components/
│   │   ├── UploadZone.jsx    # Drag-drop / file picker, base64 encode, calls /api/scan
│   │   ├── ResultTable.jsx   # Editable fields, category dropdown, TSV copy
│   │   ├── Dashboard.jsx     # localStorage history table, copy-all, totals
│   │   └── SessionSync.jsx   # QR code display, Redis polling, receipt preview
│   ├── lib/
│   │   └── clipboard.js      # toTSV(), copyToClipboard()
│   ├── index.css        # Tailwind import + CSS variables + animations
│   └── main.jsx
├── server.js            # Local dev Express server (mirrors Vercel functions)
├── index.html           # Google Fonts preconnect + links
├── vite.config.js       # Tailwind plugin + /api proxy to :3001
├── vercel.json          # API rewrites
├── .env.local           # OPENAI_API_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
└── package.json         # "dev": concurrently node server.js + vite
```

---

## Environment Variables

| Variable | Where to get |
|---|---|
| `OPENAI_API_KEY` | platform.openai.com → API Keys |
| `UPSTASH_REDIS_REST_URL` | upstash.com → Database → REST API tab |
| `UPSTASH_REDIS_REST_TOKEN` | upstash.com → Database → REST API tab |
| `VERCEL_URL` | Auto-set by Vercel (used in scan.js for internal fetch) |

Add all three to `.env.local` locally and to **Vercel → Settings → Environment Variables** for production.

---

## Key Implementation Details

### `api/scan.js`
- Accepts `{ imageBase64, mimeType, sessionId? }`
- Calls `gpt-4o` with the image as a base64 data URL and a structured JSON prompt
- If `sessionId` present AND `UPSTASH_REDIS_REST_URL` set: fire-and-forget POST to `/api/result` to push result to Redis
- Returns extracted JSON to caller regardless

### `api/result.js`
- Uses Upstash REST API directly via `fetch` (no SDK)
- GET `?session=<id>` → returns `{ result, imageDataUrl }` or `{ result: null }`
- POST `{ sessionId, result, imageDataUrl }` → stores with 3600s TTL
- Returns 503 if env vars not configured (graceful degradation)

### `src/App.jsx`
- Detects phone mode via `?session=` URL param at module level
- PC: renders hero + TabBar + (SessionSync | UploadZone) + ResultTable + Dashboard
- Phone: renders minimal upload UI → success confirmation
- Tab state controls whether QR or file upload is shown

### `src/components/SessionSync.jsx`
- Generates/persists session ID in `sessionStorage`
- Polls `/api/result` every 3s; stops on first hit
- Exposes `useSessionId()` hook used by App for the session ID

---

## NPM Scripts

```bash
npm run dev      # Start local dev (API server on :3001 + Vite on :5173)
npm run build    # Production build
npm run preview  # Serve dist locally
```

---

## Deploy Checklist
- [ ] `git push` → Vercel auto-deploys
- [ ] `OPENAI_API_KEY` set in Vercel env vars
- [ ] `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` set in Vercel env vars
- [ ] Test: upload a receipt image → fields populate
- [ ] Test: QR scan on phone → result appears on PC within 3s
- [ ] Test: Copy for Excel → paste into Excel → columns align
- [ ] Test: Activity log persists after page refresh
