import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Supabase Root 2021 CA (self-signed, valid 2021-2031). Connections to the
// project are verified against this bundle, so TLS cannot be downgraded or
// intercepted: ssl = { ca, rejectUnauthorized: true }.
//
// The certificate is resolved from the process working directory first
// (backend/certs/prod-ca-2021.crt when started from the repository root) and
// falls back to the copy next to this module, so `npm --prefix backend start`
// and scripts launched from other directories still find it.
const here = path.dirname(fileURLToPath(import.meta.url));

// Both `certs/` (as used in the connection snippet) and the repository's
// existing `cert/` folder are accepted, so the path works whether the API
// was launched with `npm start` from backend/ or from the repository root.
const CA_CANDIDATES = [
  path.resolve(process.cwd(), 'backend/certs/prod-ca-2021.crt'),
  path.resolve(process.cwd(), 'backend/cert/prod-ca-2021.crt'),
  path.resolve(here, '../certs/prod-ca-2021.crt'),
  path.resolve(here, '../cert/prod-ca-2021.crt'),
];

export function isLocalDatabase(url) {
  return /^postgres(ql)?:\/\/[^@]*@(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/.test(url || '');
}

let cached;

export function getSslConfig() {
  if (cached) return cached;

  const caPath = CA_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (!caPath) {
    throw new Error(
      'Supabase CA certificate (prod-ca-2021.crt) not found. Looked in: ' +
      CA_CANDIDATES.join(', ')
    );
  }

  cached = {
    ca: fs.readFileSync(caPath, 'utf8'),
    rejectUnauthorized: true,
  };

  return cached;
}

// Local development databases usually run without TLS; hosted PostgreSQL
// (Supabase) always gets the verified CA configuration.
export function sslFor(url) {
  return url && !isLocalDatabase(url) ? getSslConfig() : undefined;
}
