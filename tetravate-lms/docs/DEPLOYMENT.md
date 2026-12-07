# TETRAVATE LMS — CI/CD & Deployment Guide

## 1. Architecture Overview
- **CI Quality Gates:** GitHub Actions (`.github/workflows/ci.yml`)
- **Hosting & Deployment:** Vercel (`vercel.json` + `tetravate-lms/vercel.json` + `tetravate-lms/api/index.js`)
- **Database:** Supabase PostgreSQL

## 2. How CI Works (`.github/workflows/ci.yml`)
Triggered on:
- `push` to `main`, `feature/**`, `fix/**`, `hotfix/**`
- `pull_request` targeting `main`

Pipeline jobs (`.github/workflows/ci.yml`):
1. **Static Quality & Syntax Checks (`static-checks`):** Runs `npm --prefix backend ci` & `npm --prefix frontend ci`, then executes `node --check` on all backend JS files and esbuild JSX/plain-JS verification on all frontend files.
2. **Automated Tests (`automated-tests`):** Runs `npm --prefix backend test` (`node --test`) in isolated `DEMO_DB_MODE=2`, covering startup/health, 4-role authentication, RBAC boundaries, and LMS workflows/CRUD.
3. **Frontend Production Build (`production-build`):** Runs `npm --prefix frontend run build` (`vite build`) and verifies `frontend/dist/index.html` exists.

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
