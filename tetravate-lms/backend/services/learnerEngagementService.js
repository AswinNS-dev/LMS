import { learnerEngagementModel } from '../models/learnerEngagementModel.js';
import { learnerWorkspaceModel } from '../models/learnerWorkspaceModel.js';
import {
  addDays,
  boolOf,
  daysBetween,
  httpError,
  isoDate,
  num,
  round,
  startOfWeek,
} from './learnerExperienceHelpers.js';

// Achievement catalog thresholds map to real, countable learner activity.
const ACHIEVEMENT_RULES = {
  FIRST_LESSON: { metric: 'lessonsCompleted', target: 1 },
  FIVE_LESSONS: { metric: 'lessonsCompleted', target: 5 },
  TEN_LESSONS: { metric: 'lessonsCompleted', target: 10 },
  FIRST_COURSE: { metric: 'coursesCompleted', target: 1 },
  FIRST_ASSESSMENT_PASSED: { metric: 'assessmentsPassed', target: 1 },
  PERFECT_PRACTICE: { metric: 'perfectPractice', target: 1 },
  FIRST_STUDY_PLAN: { metric: 'plannerCompleted', target: 1 },
  CONSISTENT_LEARNER: { metric: 'currentStreak', target: 7 },
};

// Points are intentionally simple and documented on the leaderboard page.
// Repetition-heavy activities are capped so a learner cannot farm the board.
const SCORE_WEIGHTS = {
  lessons: { points: 10, label: 'Lessons completed' },
  courses: { points: 100, label: 'Courses completed' },
  assessmentsPassed: { points: 50, label: 'Assessments passed' },
  studySessions: { points: 5, label: 'Planned study sessions completed' },
  practiceSessions: { points: 3, label: 'Practice sessions completed', cap: 50 },
  achievements: { points: 25, label: 'Achievements earned' },
};

export const SCORE_EXPLANATION =
  'Lessons 10 pts, courses 100 pts, passed assessments 50 pts, planned study ' +
  'sessions 5 pts, practice sessions 3 pts (max 50 counted), achievements 25 pts.';

function periodStart(period) {
  const today = isoDate();
  if (period === 'WEEKLY' || period === 'WEEK') return startOfWeek(today);
  if (period === 'MONTHLY' || period === 'MONTH') return today.slice(0, 8) + '01';
  return '1970-01-01';
}

function utcMidnightIso(dateIso) {
  return dateIso + 'T00:00:00.000Z';
}

function scoreFor(row) {
  const counts = {
    lessons: num(row.lessons),
    courses: num(row.courses),
    assessmentsPassed: num(row.assessmentsPassed),
    studySessions: num(row.studySessions),
    practiceSessions: Math.min(num(row.practiceSessions), SCORE_WEIGHTS.practiceSessions.cap),
    achievements: num(row.achievements),
  };
  let total = 0;
  for (const [key, weight] of Object.entries(SCORE_WEIGHTS)) {
    total += counts[key] * weight.points;
  }
  return { total, counts };
}

function displayNameFor(row, viewerId) {
  const isSelf = row.learnerId === viewerId;
  if (!boolOf(row.isEnabled)) return isSelf ? 'You' : null;
  if (row.displayMode === 'ANONYMOUS') {
    return 'Learner ' + String(row.learnerId).slice(0, 4).toUpperCase();
  }
  const chosen = (row.displayName || '').trim();
  if (row.displayMode === 'CUSTOM' && chosen) return chosen;
  const first = (row.firstName || '').trim();
  const last = (row.lastName || '').trim();
  if (!first && !last) return 'Learner';
  return last ? first + ' ' + last.charAt(0) + '.' : first;
}

export const learnerEngagementService = {
  /**
   * Records one qualifying learning day and refreshes achievements.
   * Failures are swallowed on purpose: a streak bookkeeping problem must never
   * roll back the learner action that triggered it.
   */
  async recordActivity({ userId, organizationId, source }) {
    try {
      await learnerEngagementModel.touchActivityDay({
        learnerId: userId,
        organizationId,
        activityDate: isoDate(),
        source,
      });
    } catch (error) {
      console.error('[learner] activity day not recorded:', error.message);
    }
    try {
      await learnerEngagementService.evaluateAchievements({ userId, organizationId });
    } catch (error) {
      console.error('[learner] achievement evaluation failed:', error.message);
    }
  },

  async countsFor(userId, organizationId) {
    const counts = await learnerEngagementModel.learningCounts(userId, organizationId);
    const streak = await learnerEngagementService.getStreak(userId, organizationId);
    const achievements = await learnerEngagementModel.countAchievements(userId, organizationId);
    return { ...counts, currentStreak: streak.currentStreak, achievements };
  },

  async evaluateAchievements({ userId, organizationId }) {
    const counts = await learnerEngagementModel.learningCounts(userId, organizationId);
    const awarded = await learnerEngagementModel.listAwardedAchievements(userId, organizationId);
    const owned = new Set(awarded.map((row) => row.code));
    const streak = await learnerEngagementService.getStreak(userId, organizationId);
    const metrics = { ...counts, currentStreak: streak.currentStreak };
    const newlyEarned = [];
    for (const [code, rule] of Object.entries(ACHIEVEMENT_RULES)) {
      if (owned.has(code)) continue;
      if (num(metrics[rule.metric]) >= rule.target) {
        const saved = await learnerEngagementModel.awardAchievement({
          learnerId: userId,
          organizationId,
          code,
        });
        if (saved) newlyEarned.push(code);
      }
    }
    return newlyEarned;
  },

  async getAchievements(userId, organizationId) {
    const [definitions, awarded, counts] = await Promise.all([
      learnerEngagementModel.listAchievementDefinitions(),
      learnerEngagementModel.listAwardedAchievements(userId, organizationId),
      learnerEngagementModel.learningCounts(userId, organizationId),
    ]);
    const streak = await learnerEngagementService.getStreak(userId, organizationId);
    const earnedMap = new Map(awarded.map((row) => [row.code, row.earnedAt]));
    const metrics = { ...counts, currentStreak: streak.currentStreak };
    const badges = definitions.map((definition) => {
      const rule = ACHIEVEMENT_RULES[definition.code] || { metric: null, target: num(definition.threshold) };
      const current = rule.metric ? num(metrics[rule.metric]) : 0;
      return {
        code: definition.code,
        title: definition.title,
        description: definition.description,
        category: definition.category,
        icon: definition.icon,
        threshold: num(definition.threshold),
        progress: Math.min(current, num(definition.threshold) || current),
        earned: earnedMap.has(definition.code),
        earnedAt: earnedMap.get(definition.code) || null,
      };
    });
    return {
      badges,
      summary: {
        earned: badges.filter((badge) => badge.earned).length,
        total: badges.length,
        latest: badges
          .filter((badge) => badge.earned)
          .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt))[0] || null,
      },
    };
  },

  async getStreak(userId, organizationId) {
    const today = isoDate();
    const windowStart = addDays(today, -400);
    const rows = await learnerEngagementModel.listActivityDays(
      userId,
      organizationId,
      windowStart,
      today
    );
    const active = new Set(rows.map((row) => isoDateOnlySafe(row.activityDate)));
    const unitsByDate = new Map(
      rows.map((row) => [isoDateOnlySafe(row.activityDate), num(row.activityUnits)])
    );

    let currentStreak = 0;
    let cursor = active.has(today) ? today : addDays(today, -1);
    while (active.has(cursor) && currentStreak < 400) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }

    const sorted = [...active].sort();
    let longestStreak = 0;
    let run = 0;
    let previous = null;
    for (const day of sorted) {
      run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
      longestStreak = Math.max(longestStreak, run);
      previous = day;
    }

    const weekStart = startOfWeek(today);
    const week = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const day = addDays(weekStart, offset);
      week.push({
        date: day,
        active: active.has(day),
        units: unitsByDate.get(day) || 0,
        isToday: day === today,
        isFuture: day > today,
      });
    }

    const monthStart = today.slice(0, 8) + '01';
    const monthDays = [];
    let monthActive = 0;
    for (let day = monthStart; day <= today; day = addDays(day, 1)) {
      const isActive = active.has(day);
      if (isActive) monthActive += 1;
      monthDays.push({ date: day, active: isActive, units: unitsByDate.get(day) || 0 });
    }

    const goal = await learnerWorkspaceModel.getWeekGoal(userId, weekStart);
    const weekSessions = await learnerWorkspaceModel.listStudySessions({
      learnerId: userId,
      organizationId,
      from: weekStart,
      to: addDays(weekStart, 6),
    });
    const completedThisWeek = weekSessions.filter((row) => row.status === 'COMPLETED').length;
    const targetSessions = goal ? num(goal.targetSessions) : 5;

    return {
      currentStreak,
      longestStreak,
      activeToday: active.has(today),
      totalActiveDays: active.size,
      lastActivityDate: sorted.length ? sorted[sorted.length - 1] : null,
      week,
      month: { month: monthStart.slice(0, 7), activeDays: monthActive, days: monthDays },
      personalGoal: {
        weekStart,
        targetSessions,
        completedSessions: completedThisWeek,
        plannedSessions: weekSessions.length,
        percent: targetSessions
          ? Math.min(100, Math.round((completedThisWeek / targetSessions) * 100))
          : 0,
        activeDaysThisWeek: week.filter((day) => day.active).length,
      },
    };
  },

  async getLeaderboard({ userId, organizationId, period = 'WEEKLY', courseId = null }) {
    const since = periodStart(period);
    const rows = await learnerEngagementModel.leaderboardLearners({
      organizationId,
      sinceIso: utcMidnightIso(since),
      courseId,
    });
    const ranked = rows
      .map((row) => {
        const score = scoreFor(row);
        return { row, ...score };
      })
      .sort((a, b) => b.total - a.total || String(a.row.learnerId).localeCompare(String(b.row.learnerId)));

    let rank = 0;
    let previousScore = null;
    const entries = [];
    ranked.forEach((item, index) => {
      if (item.total !== previousScore) rank = index + 1;
      previousScore = item.total;
      const name = displayNameFor(item.row, userId);
      const isSelf = item.row.learnerId === userId;
      if (!name) return;
      entries.push({
        rank,
        learnerId: item.row.learnerId,
        displayName: name,
        score: item.total,
        isSelf,
        isAnonymous: item.row.displayMode === 'ANONYMOUS' && boolOf(item.row.isEnabled),
        breakdown: item.counts,
      });
    });

    const self = entries.find((entry) => entry.isSelf) || null;
    const settings = await learnerEngagementModel.getLeaderboardSettings(userId, organizationId);
    return {
      period,
      since,
      courseId,
      entries: entries.slice(0, 50),
      self,
      participantCount: entries.length,
      scoreExplanation: SCORE_EXPLANATION,
      settings: {
        isEnabled: settings ? boolOf(settings.isEnabled) : false,
        displayMode: settings?.displayMode || 'NAME',
        displayName: settings?.displayName || '',
      },
      weights: Object.fromEntries(
        Object.entries(SCORE_WEIGHTS).map(([key, value]) => [key, value.points])
      ),
    };
  },

  async updateLeaderboardSettings({ userId, organizationId, isEnabled, displayMode, displayName }) {
    const allowedModes = ['NAME', 'ANONYMOUS', 'CUSTOM'];
    const mode = allowedModes.includes(displayMode) ? displayMode : 'NAME';
    if (mode === 'CUSTOM') {
      if (!displayName || !String(displayName).trim()) {
        throw httpError(400, 'VALIDATION_ERROR', 'Choose a display name or pick another option.');
      }
      if (String(displayName).length > 40) {
        throw httpError(400, 'VALIDATION_ERROR', 'Display names must be 40 characters or fewer.');
      }
    }
    const saved = await learnerEngagementModel.saveLeaderboardSettings({
      userId,
      organizationId,
      isEnabled: Boolean(isEnabled),
      displayMode: mode,
      displayName: mode === 'CUSTOM' ? String(displayName).trim() : null,
    });
    return {
      isEnabled: boolOf(saved.isEnabled),
      displayMode: saved.displayMode,
      displayName: saved.displayName,
    };
  },
};

function isoDateOnlySafe(value) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}

export { utcMidnightIso, round };
