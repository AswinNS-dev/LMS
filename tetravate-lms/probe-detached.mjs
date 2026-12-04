import net from 'node:net';
import { writeFileSync } from 'node:fs';
const tcp = (host, port, t = 8000) => new Promise((resolve) => {
  const s = net.connect({ host, port, timeout: t }, () => { s.destroy(); resolve('OK'); });
  s.on('error', (e) => resolve('ERR ' + (e.code || e.message)));
  s.on('timeout', () => { s.destroy(); resolve('TIMEOUT'); });
});
const result = await tcp('aws-0-ap-northeast-1.pooler.supabase.com', 5432);
writeFileSync('.tmp-net-probe.txt', 'detached result: ' + result);