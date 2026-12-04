import net from 'node:net';
const tcp = (host, port, t = 6000) => new Promise((resolve) => {
  const s = net.connect({ host, port, timeout: t }, () => { s.destroy(); resolve('OK'); });
  s.on('error', (e) => resolve('ERR ' + (e.code || e.message)));
  s.on('timeout', () => { s.destroy(); resolve('TIMEOUT'); });
});
const results = [];
for (let i = 0; i < 3; i++) {
  const a = await tcp('aws-0-ap-northeast-1.pooler.supabase.com', 5432);
  const b = await tcp('aws-0-ap-northeast-1.pooler.supabase.com', 6543);
  const c = await tcp('portquiz.net', 5432);
  results.push('attempt ' + (i + 1) + ': pooler5432=' + a + ' pooler6543=' + b + ' portquiz5432=' + c);
  if (a === 'OK') break;
  await new Promise((r) => setTimeout(r, 8000));
}
console.log(results.join('\n'));