import { randomUUID } from 'crypto';
import { query } from '../config/db.js';
import { isMissingTableError } from '../services/learnerExperienceHelpers.js';

// Achievements, qualifying activity days (streaks) and leaderboard data.

async function safeCount(sql, params) {
  try {
    const result = await query(sql, params);
    return Number(result.rows[0]?.total || 0);
  } catch (error) {
    if (isMissingTableError(error)) return 0;
    throw error;
  }
}

export const learnerEngagementModel = {
  async listAchievementDefinitions() {
    const result = await query(
      `SELECT code, title, description, category, icon, threshold, sort_order AS "sortOrder"
      FROM learner_achievement_definitions
      ORDER BY sort_order`
    );
    return result.rows;
  },

  async listAwardedAchievements(learnerId, organizationId) {
    const result = await query(
      `SELECT achievement_code AS "code", earned_at AS "earnedAt"
      FROM learner_achievements
      WHERE learner_id = $1 AND organization_id = $2
      ORDER BY earned_at DESC`,
      [learnerId, organizationId]
    );
    return result.rows;
  },

  async awardAchievement({ learnerId, organizationId, code }) {
    const result = await query(
      `INSERT INTO learner_achievements (id, organization_id, learner_id, achievement_code)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (learner_id, achievement_code) DO NOTHING
      RETURNING id, earned_at AS "earnedAt"`,
      [randomUUID(), organizationId, learnerId, code]
    );
    return result.rows[0] || null;
  },

  async countAchievements(learnerId, organizationId) {
    return safeCount(
      'SELECT COUNT(*) AS total FROM learner_achievements WHERE learner_id = $1 AND organization_id = $2',
      [learnerId, organizationId]
    );
  },

  // One row per calendar day with qualifying learning activity. Dates are UTC
  // so a client clock can never inflate a streak.
  async touchActivityDay({ learnerId, organizationId, activityDate, source }) {
    await query(
      `INSERT INTO learner_activity_days
      (id, organization_id, learner_id, activity_date, activity_units, sources)
      VALUES ($1, $2, $3, $4, 1, $5)
      ON CONFLICT (learner_id, activity_date) DO UPDATE SET
        activity_units = learner_activity_days.activity_units + 1,
        sources = EXCLUDED.sources,
        updated_at = NOW()`,
      [randomUUID(), organizationId, learnerId, activityDate, JSON.stringify([source])]
    );
  },

  async listActivityDays(learnerId, organizationId, from = null, to = null) {
    const result = await query(
      `SELECT activity_date AS "activityDate", activity_units AS "activityUnits", sources
      FROM learner_activity_days
      WHERE learner_id = $1 AND organization_id = $2
        AND ($3::date IS NULL OR activity_date >= $3)
        AND ($4::date IS NULL OR activity_date <= $4)
      ORDER BY activity_date`,
      [learnerId, organizationId, from, to]
    );
    return result.rows;
  },

  async learningCounts(learnerId, organizationId) {
    const [lessons, courses, assessmentsPassed, practiceSessions, perfectPractice, plannerCompleted] =
      await Promise.all([
        safeCount(
          `SELECT COUNT(*) AS total FROM lesson_progress
          WHERE user_id = $1 AND organization_id = $2 AND status = 'COMPLETED'`,
          [learnerId, organizationId]
        ),
        safeCount(
          'SELECT COUNT(*) AS total FROM certificates WHERE user_id = $1 AND organization_id = $2',
          [learnerId, organizationId]
        ),
        safeCount(
          `SELECT COUNT(*) AS total FROM assessment_attempts
          WHERE user_id = $1 AND organization_id = $2 AND passed = TRUE`,
          [learnerId, organizationId]
        ),
        safeCount(
          `SELECT COUNT(*) AS total FROM learner_practice_sessions
          WHERE learner_id = $1 AND organization_id = $2 AND status = 'COMPLETED'`,
          [learnerId, organizationId]
        ),
        safeCount(
          `SELECT COUNT(*) AS total FROM learner_practice_sessions
          WHERE learner_id = $1 AND organization_id = $2 AND status = 'COMPLETED' AND score = 100`,
          [learnerId, organizationId]
        ),
        safeCount(
          `SELECT COUNT(*) AS total FROM learner_study_sessions
          WHERE learner_id = $1 AND organization_id = $2 AND status = 'COMPLETED'`,
          [learnerId, organizationId]
        ),
      ]);

    return {
      lessonsCompleted: lessons,
      coursesCompleted: courses,
      assessmentsPassed,
      practiceSessions,
      perfectPractice,
      plannerCompleted,
    };
  },

  async leaderboardLearners({ organizationId, sinceIso, courseId = null }) {
    const result = await query(
      `SELECT
        u.id AS "learnerId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        s.is_enabled AS "isEnabled",
        s.display_mode AS "displayMode",
        s.display_name AS "displayName",
        (SELECT COUNT(*) FROM lesson_progress lp
          WHERE lp.user_id = u.id AND lp.organization_id = $1
            AND lp.status = 'COMPLETED' AND lp.completed_at >= $2::timestamptz) AS "lessons",
        (SELECT COUNT(*) FROM certificates c
          WHERE c.user_id = u.id AND c.organization_id = $1
            AND c.issued_at >= $2::timestamptz) AS "courses",
        (SELECT COUNT(*) FROM assessment_attempts a
          WHERE a.user_id = u.id AND a.organization_id = $1
            AND a.passed = TRUE AND a.submitted_at >= $2::timestamptz) AS "assessmentsPassed",
        (SELECT COUNT(*) FROM learner_practice_sessions ps
          WHERE ps.learner_id = u.id AND ps.organization_id = $1
            AND ps.status = 'COMPLETED' AND ps.started_at >= $2::timestamptz) AS "practiceSessions",
        (SELECT COUNT(*) FROM learner_study_sessions ss
          WHERE ss.learner_id = u.id AND ss.organization_id = $1
            AND ss.status = 'COMPLETED' AND ss.completed_at >= $2::timestamptz) AS "studySessions",
        (SELECT COUNT(*) FROM learner_achievements la
          WHERE la.learner_id = u.id AND la.organization_id = $1
            AND la.earned_at >= $2::timestamptz) AS "achievements"
      FROM users u
      LEFT JOIN learner_leaderboard_settings s ON s.user_id = u.id
      WHERE u.organization_id = $1
        AND u.role = 'LEARNER'
        AND u.is_active = TRUE
        AND ($3::uuid IS NULL OR EXISTS (
          SELECT 1 FROM enrollments e
          WHERE e.user_id = u.id AND e.course_id = $3 AND e.organization_id = $1
        ))
      ORDER BY u.first_name, u.last_name`,
      [organizationId, sinceIso, courseId]
    );
    return result.rows;
  },

  async getLeaderboardSettings(userId, organizationId) {
    const result = await query(
      `SELECT is_enabled AS "isEnabled", display_mode AS "displayMode",
        display_name AS "displayName", updated_at AS "updatedAt"
      FROM learner_leaderboard_settings
      WHERE user_id = $1 AND organization_id = $2`,
      [userId, organizationId]
    );
    return result.rows[0] || null;
  },

  async saveLeaderboardSettings({ userId, organizationId, isEnabled, displayMode, displayName }) {
    const result = await query(
      `INSERT INTO learner_leaderboard_settings
      (user_id, organization_id, is_enabled, display_mode, display_name)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id) DO UPDATE SET
        is_enabled = EXCLUDED.is_enabled,
        display_mode = EXCLUDED.display_mode,
        display_name = EXCLUDED.display_name,
        updated_at = NOW()
      RETURNING is_enabled AS "isEnabled", display_mode AS "displayMode",
        display_name AS "displayName", updated_at AS "updatedAt"`,
      [userId, organizationId, isEnabled, displayMode, displayName]
    );
    return result.rows[0];
  },
};
