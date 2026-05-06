# Fitness Tracker

A personal fitness tracking app for logging meals, workouts, daily steps, and water intake. Includes an AI food scanner tab.

## Run & Operate

- **Frontend**: `npm run dev` → port 5000 (webview)
- **Backend**: `node server.js` → port 3001 (console)
- **Both**: Use the "Project" workflow which runs both in parallel
- **Required env vars**: `DATABASE_URL` (auto-set by Replit DB), `OPENAI_API_KEY` (optional, for AI food scanner)

## Stack

- **Frontend**: React 18, Vite 6, TailwindCSS, shadcn/ui, TanStack Query, React Router v6, Framer Motion
- **Backend**: Node.js (ESM), Express, pg (PostgreSQL)
- **Database**: Replit-managed PostgreSQL
- **AI**: OpenAI GPT-4o (vision) for food analysis

## Where things live

- `src/pages/` — Dashboard, Meals, Workouts, AICamera
- `src/components/` — UI components (meals/, workouts/, dashboard/, layout/, ui/)
- `src/api/base44Client.js` — Local API client (mirrors old Base44 interface)
- `src/lib/AuthContext.jsx` — Simplified (no auth, always authenticated)
- `server.js` — Express backend with all REST endpoints
- `uploads/` — Uploaded food images

## Architecture decisions

- Originally built on Base44 platform; migrated to a self-hosted Express + PostgreSQL backend
- Auth completely bypassed — single-user personal app, no login needed
- Vite proxies `/api` and `/uploads` to the backend on port 3001
- AI food scanner calls OpenAI GPT-4o with vision; gracefully errors if `OPENAI_API_KEY` not set
- DailyLog uses `ON CONFLICT (date) DO UPDATE` upsert pattern keyed on date

## Product

- Dashboard: step counter ring, calories eaten/burned, water glasses, recent activity
- Meals: log meals with macros, group by date, delete entries
- Workouts: log workouts with type/duration/calories, delete entries
- AI Scan: take or upload a food photo, AI estimates calories and macros, pre-fills meal form

## User preferences

- Single user only — no authentication needed
- Prefers self-hosted, no external platform dependencies

## Gotchas

- Backend must be running (port 3001) before frontend makes API calls
- `uploads/` directory must exist for file upload to work (created at setup)
- AI scanner requires `OPENAI_API_KEY` secret to be set

## Pointers

- DB schema: see `server.js` (tables: `meal_logs`, `workouts`, `daily_logs`)
- API routes: all in `server.js` under `/api/`
