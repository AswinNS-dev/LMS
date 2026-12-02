process.env.DEMO_DB_MODE='2';
const { learnerService } = await import('./services/learnerService.js');
try {
 const d = await learnerService.getDashboard('10000000-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111');
 console.log('dashboard OK', JSON.stringify({courses:d.courses?.length, assessments:d.assessments?.length, notifications:d.notifications?.length, stats:d.stats}));
} catch (e) { console.error('DASHBOARD FAIL', e.message); console.error(e.stack?.split('\n').slice(0,7).join('\n')); process.exitCode = 1; }