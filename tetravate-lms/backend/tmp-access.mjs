process.env.DEMO_DB_MODE='2';
const { learnerConvenienceService } = await import('./services/learnerConvenienceService.js');
const saved = await learnerConvenienceService.saveAccessibility({ userId: '10000000-0000-0000-0000-000000000004', organizationId: '11111111-1111-1111-1111-111111111111', input: { fontScale: 105, reducedMotion: true } });
console.log(JSON.stringify(saved));
const restored = await learnerConvenienceService.saveAccessibility({ userId: '10000000-0000-0000-0000-000000000004', organizationId: '11111111-1111-1111-1111-111111111111', input: { fontScale: 100, reducedMotion: false } });
console.log(JSON.stringify(restored));