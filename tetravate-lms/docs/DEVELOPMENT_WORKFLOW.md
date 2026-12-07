# TETRAVATE LMS — Git & Development Workflow

## 1. Branching Strategy
- **`main`**: Production-ready branch. Protected by CI checks; Vercel deploys `main` automatically.
- **`feature/<name>`**: New features (e.g., `feature/course-analytics`).
- **`fix/<name>`**: Bug fixes (e.g., `fix/org-logout`).
- **`hotfix/<name>`**: Urgent production fixes branched from `main`.

## 2. Standard Development Flow
1. Sync with latest `main`: `git checkout main && git pull origin main`
2. Create a branch: `git checkout -b feature/<name>`
3. Inspect affected modules and follow `AGENTS.md` rules.
4. Implement changes and run local checks:
   - `npm --prefix tetravate-lms/backend run lint`
   - `npm --prefix tetravate-lms/frontend run lint`
   - `npm --prefix tetravate-lms/backend test`
   - `npm --prefix tetravate-lms/frontend run build`
5. Commit using conventional commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`, `perf:`, `ci:`).
6. Push branch and open a Pull Request targeting `main`.
7. Wait for GitHub Actions CI (`TETRAVATE LMS CI`) and Vercel preview checks to pass before merging.

## 3. Conflict Prevention
- Never force-push (`git push --force`) to `main`.
- Never duplicate existing shared services, hooks, or UI components.
- Keep database schema changes in additive numbered migrations under `tetravate-lms/database/schema/`.
