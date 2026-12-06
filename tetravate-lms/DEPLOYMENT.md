# TETRAVATE LMS — Vercel Deployment Guide

## 1. Project Architecture
TETRAVATE LMS is a multi-tenant full-stack application located under `tetravate-lms/`:
- **Frontend (`tetravate-lms/frontend/`):** React 18 + Vite 5 + React Router 6 SPA built to `frontend/dist`.
- **Backend API (`tetravate-lms/backend/`):** Express 4 REST API (`type: "module"`) mounted at `/api/v1`, exposed on Vercel via the serverless entrypoint `tetravate-lms/api/index.js`.
- **Database (`tetravate-lms/database/`):** PostgreSQL (recommended: Supabase Postgres with Transaction Pooler `6543` for API queries and Session Pooler `5432` for migrations, verified with `backend/cert/prod-ca-2021.crt`).

---

## 2. Framework & Build Configuration
Configured in [vercel.json](file:///c:/Users/aswin/OneDrive/Documents/Tetravate-Projects/LMS/tetravate-lms/vercel.json):
- **Root Directory:** `tetravate-lms`
- **Framework Preset:** `Other` (or Vite; `vercel.json` specifies exact commands)
- **Install Command:** `npm --prefix frontend install && npm --prefix backend install`
- **Build Command:** `npm --prefix frontend run build`
- **Output Directory:** `frontend/dist`
- **Rewrites:**
  - `/api/(.*)` → `/api/index.js` (Express serverless API)
  - `/((?!api/).*)` → `/index.html` (React Router SPA fallback)

---

## 3. Required Environment Variables

### Backend / Serverless Function (Vercel Project Environment Variables)
| Variable | Required | Example / Notes |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `DATABASE_URL` | Yes | `postgresql://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | Yes (for migrations) | `postgresql://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:5432/postgres` |
| `JWT_SECRET` | Yes | Strong random 32+ character secret (never use the dev fallback) |
| `CORS_ORIGIN` | Recommended | Comma-separated allowed origins (e.g., `https://lms.yourdomain.com`). Vercel preview & production URLs (`VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL`) are also allowed automatically. |
| `PGSSLROOTCERT` | Recommended | `backend/cert/prod-ca-2021.crt` |
| `API_PREFIX` | Optional | `/api/v1` (default) |
| `DB_POOL_MAX` | Optional | `5` (recommended for serverless) |
| `AUTO_DB_BOOTSTRAP` | Optional | `false` in steady-state production (set `true` only on first deploy if you want serverless bootstrap) |
| `AI_API_KEY` | Optional | OpenAI-compatible key (leave empty to keep AI assistant disabled) |
| `AI_BASE_URL` | Optional | `https://api.openai.com/v1` |
| `AI_MODEL` | Optional | `gpt-4o-mini` |

### Frontend (Vite Build-Time Environment Variables)
| Variable | Required | Value |
|---|---|---|
| `VITE_API_BASE_URL` | Optional | `/api/v1` (default when frontend & serverless API are deployed together on Vercel; set to `https://api.yourdomain.com/api/v1` only if hosting the backend separately) |

---

## 4. Vercel Project Setup & GitHub Connection
1. Push your repository to GitHub (e.g., `main` or `feature/Instructor`).
2. Log in to **Vercel** → **Add New… → Project**.
3. Import your GitHub repository (`Tetravate/LMS`).
4. Under **Root Directory**, click **Edit** and select **`tetravate-lms`**.
5. Leave **Build and Output Settings** to use `vercel.json` (or confirm Install: `npm --prefix frontend install && npm --prefix backend install`, Build: `npm --prefix frontend run build`, Output: `frontend/dist`).
6. Open **Environment Variables**, add all required variables from Section 3 for **Production** (and **Preview** if desired).
7. Click **Deploy**.

---

## 5. Database & Migration Setup
1. Provision a PostgreSQL database (e.g., Supabase).
2. Run the schema migrations against `DIRECT_URL` (session pooler port `5432`, not transaction pooler `6543`) before or during initial rollout:
   ```bash
   npm --prefix tetravate-lms run db:migrate
   ```
3. Ensure `009_instructor_messaging.sql` is also applied if not yet run on the target database.
4. *(Optional)* To seed demo data in a staging database:
   ```bash
   npm --prefix tetravate-lms run db:seed
   node tetravate-lms/database/seed/011_instructor_rich_demo_seed.mjs
   ```

---

## 6. Domain Connection Instructions
1. In your Vercel project, go to **Settings → Domains**.
2. Add your custom domain (e.g., `lms.yourdomain.com`).
3. Configure the `A` / `CNAME` DNS records shown by Vercel at your DNS provider.
4. Add `https://lms.yourdomain.com` to `CORS_ORIGIN` in Vercel **Environment Variables** and redeploy.

---

## 7. Post-Deployment Verification Checklist
- [ ] `GET https://<your-domain>/api/v1/health` returns `200 OK` with database connectivity confirmed.
- [ ] `https://<your-domain>/login` loads cleanly with no console errors.
- [ ] Hard-refreshing deep SPA routes (e.g., `/instructor/analytics`, `/instructor/messages`, `/learner/courses`) returns `200` (not `404`).
- [ ] Sign in as Instructor/Learner/Admin succeeds and JWT-protected API requests return `200`.
- [ ] Dark/Light theme toggle, Analytics charts, CSV export, and Messages work as expected.

---

## 8. Common Deployment Errors & Solutions
- **`500 SERVER_CONFIG_ERROR: JWT_SECRET is not set`:** Add `JWT_SECRET` in Vercel **Settings → Environment Variables** and redeploy.
- **`404 NOT_FOUND` on page refresh:** Ensure **Root Directory** is set to `tetravate-lms` so `vercel.json` SPA rewrites are active.
- **`Supabase CA certificate (prod-ca-2021.crt) not found`:** Confirm `vercel.json` includes `"includeFiles": "{backend/cert/**,database/**}"` under `functions["api/index.js"]`.
- **Database connection errors / pool exhaustion:** Use Supabase transaction pooler (`:6543?pgbouncer=true`) for `DATABASE_URL` and set `DB_POOL_MAX=5`.
- **CORS blocked on custom domain:** Add `https://your-custom-domain.com` to `CORS_ORIGIN` in Vercel Environment Variables.
