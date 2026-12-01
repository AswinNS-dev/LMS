import { dashboardModel } from '../models/dashboardModel.js';
import { getDbMode } from '../../../config/db.js';
import { logger } from '../../../utils/logger.js';

export const dashboardService = {
  /**
   * Assemble the complete dashboard payload.
   * instructorId and organizationId come from req.user (JWT-verified, never from frontend).
   */
  async getDashboardData(instructorId, organizationId) {
    try {
      const [kpis, courses, pendingEvaluations, upcomingClasses, recentActivity] = await Promise.all([
        dashboardModel.getKPIs(instructorId, organizationId),
        dashboardModel.getAssignedCourses(instructorId, organizationId),
        dashboardModel.getPendingEvaluations(instructorId, organizationId, 6),
        dashboardModel.getUpcomingClasses(instructorId, organizationId, 6),
        dashboardModel.getRecentActivity(instructorId, organizationId, 8),
      ]);

      const fullSchemaAvailable = getDbMode() !== 'sqlite';

      return {
        kpis,
        courses,
        pendingEvaluations,
        upcomingClasses,
        recentActivity,
        meta: {
          pendingEvaluationsAvailable: fullSchemaAvailable,
          upcomingClassesAvailable: fullSchemaAvailable,
          messagesAvailable: false, // Phase 9
          hasTrendHistory: false,
        },
      };
    } catch (err) {
      logger.error('dashboardService.getDashboardData error:', err.message);
      throw err;
    }
  },
};
