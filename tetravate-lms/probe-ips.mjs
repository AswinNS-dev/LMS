import net from 'node:net';
import dns from 'node:dns/promises';
const ips = (await dns.resolve4('aws-0-ap-northeast-1.pooler.supabase.com'));
console.log('ips:', ips);
const tcp = (host, port) => new Promise((resolve) => {
  const started = Date.now();
  const s = net.connect({ host, port, timeout: 10000 }, () => { s.destroy(); resolve('OK ' + (Date.now() - started) + 'ms'); });
  s.on('error', (e) => resolve('ERR ' + e.code));
  s.on('timeout', () => { s.destroy(); resolve('TIMEOUT'); });
});
for (const ip of ips) console.log(ip + ':5432 ->', await tcp(ip, 5432));
for (const ip of ips) console.log(ip + ':6543 ->', await tcp(ip, 6543));