import { readFileSync } from 'node:fs';
const env = Object.fromEntries(readFileSync('./backend/.env', 'utf8').split(/\r?\n/)
  .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
  .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
for (const k of Object.keys(env)) {
  if (!k.startsWith('SUPABASE')) continue;
  const v = env[k];
  console.log(k, v.length === 0 ? '(empty)' : 'len=' + v.length + ' jwtheader=' + (v.startsWith('eyJ') ? v.slice(0, 10) : 'n/a'));
}