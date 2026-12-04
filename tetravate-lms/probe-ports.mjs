import net from 'node:net';
const tcp = (host, port, t = 8000) => new Promise((resolve) => {
  const s = net.connect({ host, port, timeout: t }, () => { s.destroy(); resolve('OK'); });
  s.on('error', (e) => resolve('ERR ' + (e.code || e.message)));
  s.on('timeout', () => { s.destroy(); resolve('TIMEOUT'); });
});
const targets = [
  ['35.79.125.133', 5432], ['54.64.190.72', 5432], ['52.68.3.1', 5432],
  ['35.79.125.133', 6543],
  ['db.uoqpzicsezsyurjkjykr.supabase.co', 5432],
  ['portquiz.net', 5432],
  ['portquiz.net', 80],
  ['uoqpzicsezsyurjkjykr.supabase.co', 443],
];
for (const [h, p] of targets) console.log(h + ':' + p, await tcp(h, p));