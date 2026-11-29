import { dashboardModel } from '../models/dashboardModel.js';
import { logger } from '../../../utils/logger.js';

export const dashboardService = {
  /**
   * Assemble the complete dashboard payload.
   * instructorId and organizationId come from req.user (JWT-verified, never from frontend).
   */
  async getDashboardData(instructorId, organizationId) {
    try {
      // Run all queries in parallel for efficiency
      const [kpis, courses, recentActivity] = await Promise.all([
        dashboardModel.getKPIs(instructorId, organizationId),
        dashboardModel.getAssignedCourses(instructorId, organizationId),
        dashboardModel.getRecentActivity(instructorId, organizationId),
      ]);

      return {
        kpis,
        courses,
        // Pending evaluations, upcoming classes and messages require tables
        // created in later phases — return empty arrays with a flag
        pendingEvaluations: [],
        upcomingClasses: [],
        recentActivity,
        meta: {
          pendingEvaluationsAvailable: false, // Phase 5
          upcomingClassesAvailable: false,     // Phase 7
          messagesAvailable: false,            // Phase 9
        },
      };
    } catch (err) {
      logger.error('dashboardService.getDashboardData error:', err.message);
      throw err;
    }
  },
};
