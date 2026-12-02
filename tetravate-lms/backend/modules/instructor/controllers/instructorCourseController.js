import { sendResponse } from '../../../utils/response.js';
import { instructorCourseService } from '../services/instructorCourseService.js';

export const instructorCourseController = {
  list: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const { search, status, category, sort } = req.query;

      const data = await instructorCourseService.listAssignedCourses(instructorId, organizationId, {
        search,
        status,
        category,
        sort,
      });

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Assigned courses retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  getById: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const { courseId } = req.params;

      const course = await instructorCourseService.getAssignedCourseDetails(
        courseId,
        instructorId,
        organizationId
      );

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Course details retrieved successfully',
        data: { course },
      });
    } catch (err) {
      return next(err);
    }
  },

  update: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const { courseId } = req.params;

      const course = await instructorCourseService.updateCourseDetails(
        courseId,
        instructorId,
        organizationId,
        req.body || {}
      );

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Course details updated successfully',
        data: { course },
      });
    } catch (err) {
      return next(err);
    }
  },

  updateStatus: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const { courseId } = req.params;
      const { status } = req.body || {};

      const course = await instructorCourseService.updateCourseStatus(
        courseId,
        instructorId,
        organizationId,
        status
      );

      return sendResponse({
        res,
        statusCode: 200,
        message: `Course status updated to ${status}`,
        data: { course },
      });
    } catch (err) {
      return next(err);
    }
  },
};
