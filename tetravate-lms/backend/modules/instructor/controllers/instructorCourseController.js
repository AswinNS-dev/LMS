import { sendResponse } from '../../../utils/response.js';
import { instructorCourseService } from '../services/instructorCourseService.js';

export const instructorCourseController = {
  list: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const { search, status, category } = req.query;

      const data = await instructorCourseService.listAssignedCourses(instructorId, organizationId, {
        search,
        status,
        category,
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
};
