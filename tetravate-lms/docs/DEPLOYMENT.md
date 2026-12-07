# TETRAVATE LMS — CI/CD & Deployment Guide

## 1. Architecture Overview
- **CI Quality Gates:** GitHub Actions (`.github/workflows/ci.yml`)
- **Hosting & Deployment:** Vercel (`vercel.json` + `tetravate-lms/vercel.json` + `tetravate-lms/api/index.js`)
- **Database:** Supabase PostgreSQL

## 2. How CI Works (`.github/workflows/ci.yml`)
Triggered on:
- `push` to `main`, `feature/**`, `fix/**`, `hotfix/**`
- `pull_request` targeting `main`

Pipeline stages:
1. **Environment Setup:** Checks out code, sets up Node.js 24, runs `npm ci` in `backend/`, `frontend/`, and `api/`.
2. **Static Quality Checks:** Runs `npm --prefix backend run lint` (`node --check` on all backend JS files) and `npm --prefix frontend run lint` (esbuild parse check on all `.js`/`.jsx` files + verifies zero `.ts`/`.tsx` files).
3. **Automated Testing:** Runs `npm --prefix backend test` (`node --test tests/*.test.js`) in isolated `DEMO_DB_MODE=2`.
4. **Production Build:** Runs `npm --prefix frontend run build` (`vite build`) and verifies `frontend/dist/index.html` exists.

## 3. Deployments (Vercel)
Vercel's Git integration automatically:
- Creates **Preview Deployments** for Pull Requests.
- Creates **Production Deployments** when changes are merged into `main`.

> GitHub Actions intentionally does **not** run a duplicate Vercel CLI deploy step so deployments remain single-sourced through Vercel Git integration.

## 4. Environment Variables (Configure in Vercel Project Settings)
- `NODE_ENV=production`
- `DATABASE_URL` (Supabase pooled connection string)
- `JWT_SECRET` (strong random secret)
- `DEMO_DB_MODE=1`
- `CORS_ORIGIN` (production Vercel domain)
- Optional AI: `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`

## 5. Investigating Failures & Rollback
- **Failed CI:** Open the **Actions** tab on GitHub, inspect the failing stage (`lint`, `test`, or `build`), fix locally, and push a new commit.
- **Rollback Production:** In the Vercel Dashboard → **Deployments**, select the previous healthy deployment and click **Promote to Production**.
