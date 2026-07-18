# Dynamic Risk Safety

Premium safety intelligence SaaS — upload FLHAs and incident reports, auto-compile into a central store, and power heatmaps, trends, and actionable insights.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Recharts, Framer Motion, Lucide, Sonner
- jsPDF for report generation
- localStorage for demo persistence

## Quick start

```bash
cd app
npm install
cp .env.example .env   # add Supabase + XAI_API_KEY
npm run dev            # Vite UI + extraction API (proxied /api)
```

Open the URL shown in the terminal (typically http://localhost:5173).

### AI document extraction (SpaceXAI)

Upload Center → **FLHA** or **Incident** → drop PDF/DOCX/images/CSV → **Extract with AI**.

- Server route: `POST /api/extract` (Node, key never shipped to the browser)
- Env: `XAI_API_KEY` from [console.x.ai](https://console.x.ai) (optional `XAI_MODEL`, default `grok-4.5`)
- Production start: `npm start` → serves `dist` + API on `$PORT`
- **Trial** plans: simulated extraction only
- **Professional / Enterprise**: real SpaceXAI + durable file storage

### Railway volume (Pro/Enterprise uploads)

1. Railway service → **Volumes** → add volume, mount path **`/data`**
2. Optional env: `STORAGE_PATH=/data/uploads` (default in production)
3. Uploads for Pro/Enterprise users are written under that path and served at `/api/files/:id`

Locally, files land in `./data/uploads` when the API server is running.

## Real email auth (Supabase)

Signup confirmation and password-reset **emails** use Supabase Auth.

```bash
cp .env.example .env
# set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
```

Full steps (Auth URLs, SMTP, Railway vars): see **[supabase/README.md](./supabase/README.md)**.

Without those env vars the app still runs with **local** hashed accounts (no outbound email).

## Demo accounts (local mode only)

| Email | Password |
|-------|----------|
| admin@dynamicrisksafety.com | AdminPass123! |
| safety.lead@dynamicrisksafety.com | Safety2026! |

## Key flows

1. **Marketing site** → Sign up / Login (email confirmation when Supabase is set)
2. **Crews** → create or join with a code; submit personal FLHAs / shared tailgates
3. **Load Sample Dataset** (Upload Center or Overview tour)
4. **Analytics & Insights** — heatmaps, trends, insights
5. **Reports** — PDF templates
6. **Pricing / Settings** — plan + password change

## Production integration points

- **Auth** → Supabase Auth (implemented)
- Data store → Postgres + RLS
- File storage → S3 / Supabase Storage
- AI document parsing → OCR + LLM extraction pipeline
- Billing → Stripe Checkout Sessions + webhooks

## Build

```bash
npm run build
npm run preview
```

## Deploy on Railway

This app is a static SPA. Railway builds with Vite, then serves `dist` on `$PORT`.

### Option A — Railway dashboard (GitHub)

1. Push this `app` folder (or monorepo) to GitHub.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**.
3. Select the repo.
4. If the repo root is the parent `Dynamic Risk` folder, set **Root Directory** to `app`.
5. Railway should pick up `railway.toml` / `nixpacks.toml`:
   - **Build:** `npm run build`
   - **Start:** `npm start`
6. Click **Generate Domain** under Settings → Networking.
7. Open the `*.up.railway.app` URL.

### Option B — Railway CLI

```bash
cd app
npm i -g @railway/cli   # or: npx @railway/cli
railway login
railway init
railway up
railway domain
```

### Option C — Dockerfile

In Railway service settings, set builder to **Dockerfile** (uses the included `Dockerfile`). Root directory must still be `app` if applicable.

### Notes

- No env vars required for the demo (auth/data use `localStorage` in the browser).
- Node **20+** is required (`engines` in `package.json`).
- Production start command: `serve -s dist -l tcp://0.0.0.0:$PORT`
