import net from 'node:net';
const tcp = (host, port) => new Promise((resolve) => {
  const s = net.connect({ host, port, timeout: 8000 }, () => { s.destroy(); resolve(true); });
  s.on('error', () => resolve(false));
  s.on('timeout', () => { s.destroy(); resolve(false); });
});
for (const [h, p] of [['aws-0-ap-northeast-1.pooler.supabase.com', 5432], ['aws-0-ap-northeast-1.pooler.supabase.com', 6543], ['db.uoqpzicsezsyurjkjykr.supabase.co', 5432], ['supabase.com', 443]]) {
  console.log(h + ':' + p, await tcp(h, p));
}
for (const url of ['https://supabase.com', 'https://uoqpzicsezsyurjkjykr.supabase.co/rest/v1/']) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    console.log(url, res.status);
  } catch (e) { console.log(url, 'fetch error:', e.message); }
}