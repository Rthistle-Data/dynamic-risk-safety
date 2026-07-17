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
npm run dev
```

Open the URL shown in the terminal (typically http://localhost:5173).

## Demo accounts

| Email | Password |
|-------|----------|
| admin@dynamicrisksafety.com | AdminPass123! |
| safety.lead@dynamicrisksafety.com | Safety2026! |

## Key flows

1. **Marketing site** → Sign up / Login
2. **Load Sample Dataset** (Upload Center or Overview tour)
3. **Analytics & Insights** — filters, charts, 5×5 risk heatmap, calendar density, insights panel
4. **Reports** — generate PDF templates
5. **Pricing / Settings** — mock Stripe checkout upgrades plan

## Production integration points

Commented in code:

- Auth → Supabase / Firebase / Auth0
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
