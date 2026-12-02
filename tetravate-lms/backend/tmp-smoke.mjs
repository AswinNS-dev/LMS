process.env.DEMO_DB_MODE = '2';
const { learnerWorkspaceService } = await import('./services/learnerWorkspaceService.js');
const { learnerPracticeSessionService } = await import('./services/learnerPracticeSessionService.js');
const { learnerEngagementService } = await import('./services/learnerEngagementService.js');
const { learnerAiExperienceService } = await import('./services/learnerAiExperienceService.js');
const ctx = { userId: '10000000-0000-0000-0000-000000000004', organizationId: '11111111-1111-1111-1111-111111111111' };
const checks = [
  ['calendar', () => learnerWorkspaceService.getCalendar({ ...ctx, from: '2026-12-01', to: '2026-12-31' })],
  ['practice', () => learnerPracticeSessionService.practiceOverview(ctx)],
  ['leaderboard', () => learnerEngagementService.getLeaderboard(ctx)],
  ['learningPath', () => learnerAiExperienceService.getLearningPath(ctx)],
];
for (const [name, run] of checks) {
  try { const result = await run(); console.log(name, 'OK', JSON.stringify(result).slice(0, 120)); }
  catch (error) { console.log(name, 'FAIL code=' + error.code + ' message=' + error.message); console.log(error.stack); }
}
process.exit(0);
