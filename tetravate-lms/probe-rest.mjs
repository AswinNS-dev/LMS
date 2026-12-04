import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('./backend/.env', 'utf8').split(/\r?\n/)
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const url = env.SUPABASE_URL || env.DATABASE_URL;
const key = env.SUPABASE_ANON_KEY;
const headers = { apikey: key, Authorization: 'Bearer ' + key };
for (const path of ['/rest/v1/users?select=id,email', '/rest/v1/', '/rest/v1/organizations?select=id,name']) {
  try {
    const res = await fetch(url.replace(/\/$/, '') + path, { headers });
    const text = await res.text();
    console.log(path, 'status=' + res.status, text.slice(0, 160));
  } catch (e) { console.log(path, 'ERR ' + e.message); }
}