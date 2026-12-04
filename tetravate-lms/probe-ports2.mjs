import net from 'node:net';
const tcp = (host, port, t = 6000) => new Promise((resolve) => {
  const s = net.connect({ host, port, timeout: t }, () => { s.destroy(); resolve('OK'); });
  s.on('error', (e) => resolve('ERR ' + (e.code || e.message)));
  s.on('timeout', () => { s.destroy(); resolve('TIMEOUT'); });
});
for (const p of [80, 443, 8443, 5432, 3306, 6379]) console.log('portquiz:' + p, await tcp('portquiz.net', p));