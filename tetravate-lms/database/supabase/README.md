# Supabase migration

The application keeps its existing PostgreSQL schema as the operational
contract (the Express API queries those tables directly). On top of it, these
migrations add every table, column, index, view, trigger and policy described
by `Database design.docx` so the database matches the design without breaking
any existing module.

## Files

| File | Purpose |
| --- | --- |
| `migrations/00_extensions.sql` | `pgcrypto` (UUID generation on Supabase). |
| `migrations/10_design_alignment.sql` | Modules 01-05: foundation, RBAC, courses, enrollment, assessment. |
| `migrations/11_design_alignment_ai_billing_ops.sql` | Modules 06-09: AI, certificates/notifications/analytics, billing, platform ops. |
| `migrations/20_compat_views.sql` | Read-only design views over existing app tables. |
| `migrations/30_indexes.sql` | Supplementary indexes on the new tables/FKs. |
| `migrations/40_triggers.sql` | `updated_at`, certificate defaults, progress/enrollment linkage, instructor sync. |
| `migrations/50_rls.sql` | Row Level Security on every table with a `service_role` policy. |
| `migrations/90_seed_reference.sql` | System roles, permissions, plans, feature flags, certificate templates. |
| `apply.mjs` | Runs the app schema, then the design migrations, then optional seeds. |
| `verify.mjs` | Confirms every required table/column/view exists and prints row counts. |

Every file is idempotent. Applied files are tracked in `schema_migrations`
(filename + checksum) and re-applied when their content changes.

## Run

```bash
npm run db:plan      # print the ordered plan
npm run db:migrate   # apply schema + design migrations
npm run db:seed      # also load the demo fixtures
npm run db:verify    # prove the design is in place
```

Credentials come from `backend/.env`:

- `DIRECT_URL` - session-mode pooler (port 5432), used for DDL.
- `DATABASE_URL` - transaction-mode pooler (port 6543), used by the API.

The backend applies the same files automatically on start
(`AUTO_DB_BOOTSTRAP`), so `npm run start:backend` is enough on a fresh
database.

## Design mapping notes

Some design tables share a name with an existing application table but mean
something different. Rather than rename either side, the design names are
exposed as read-only views:

| Design object | Backed by |
| --- | --- |
| `organization_subscriptions` | `subscriptions` |
| `certificate_issuances` | `certificates` (the app table stores issuances) |
| `attempt_answers` | `assessment_answers` |
| `platform_administrators` | `users` where `role = 'PLATFORM_ADMIN'` |

The design's certificate *template* concept lives in
`certificate_templates`, because `certificates` already holds the issued
certificate records used by the API.

Role codes follow the application's `users.role` values
(`PLATFORM_ADMIN`, `ORG_ADMIN`, `INSTRUCTOR`, `LEARNER`) so a single value
keeps working across authorization checks, `membership_roles` and the design
entities.

Status `CHECK` constraints accept both the application values (`ACTIVE`,
`REMOVED`, `PUBLISHED`, `IN_PROGRESS`, `SUBMITTED`, `PRESENT`) and the design
values (`DRAFT`, `ARCHIVED`, `COMPLETED`, `ABSENT`, ...), so no module has to
change the strings it writes.

## Row Level Security

RLS is enabled on every table. The API connects with the project owner role
and the server uses the service role, both of which bypass RLS; the
`service_role` policy plus grants keep Supabase-managed clients working. No
`anon`/`authenticated` write policies are created, so direct PostgREST access
cannot read tenant data until explicit policies are added.

## Troubleshooting

If `apply.mjs` reports `timeout expired`, the network cannot reach the
Postgres pooler ports (5432/6543). Check on the Supabase dashboard under
Project Settings > Database that the project is not paused, then retry from a
network that allows outbound 5432/6543. Ports 443 (REST) and the dashboard
keep working even when these are blocked.

A fresh project created after the design migrations exist may report
`type "..." does not exist`; run `npm run db:migrate` twice - the extensions
migration runs first and the remaining files are idempotent.
