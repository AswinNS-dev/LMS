import { sendResponse } from '../../../utils/response.js';
import { config } from '../../../config/env.js';
import { dashboardService } from '../services/dashboardService.js';
import { logger } from '../../../utils/logger.js';

export const instructorController = {
  /**
   * Public health check for the Instructor module.
   */
  health: (_req, res) => {
    return sendResponse({
      res,
      statusCode: 200,
      message: 'Instructor module is healthy',
      data: {
        module: 'instructor',
        status: 'healthy',
        version: config.version,
        timestamp: new Date().toISOString(),
      },
    });
  },

  /**
   * Protected session & tenant context verification.
   * req.user is populated from the verified JWT — never from frontend payload.
   */
  getContext: (req, res) => {
    return sendResponse({
      res,
      statusCode: 200,
      message: 'Instructor context verified',
      data: {
        instructor: {
          id: req.user.id,
          email: req.user.email,
          role: req.user.role,
          organizationId: req.user.organizationId,
        },
      },
    });
  },

  /**
   * GET /api/v1/instructor/dashboard
   * Returns KPIs, assigned courses, recent activity and empty-state stubs for
   * features not yet implemented (pending evaluations, upcoming classes).
   */
  getDashboard: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;

      const data = await dashboardService.getDashboardData(instructorId, organizationId);

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Dashboard data retrieved successfully',
        data,
      });
    } catch (err) {
      logger.error('instructorController.getDashboard error:', err.message);
      next(err);
    }
  },
};
