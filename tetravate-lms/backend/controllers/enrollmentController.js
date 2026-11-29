import { enrollmentModel } from '../models/enrollmentModel.js';
import { courseModel } from '../models/courseModel.js';
import { sendResponse } from '../utils/response.js';

export const enrollmentController = {
  listMine: async (req, res, next) => {
    try {
      const enrollments = await enrollmentModel.findByUserAndOrganization(
        req.user.id,
        req.user.organizationId
      );

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Enrollments retrieved',
        data: { enrollments, total: enrollments.length },
      });
    } catch (err) {
      return next(err);
    }
  },

  enroll: async (req, res, next) => {
    try {
      const { courseId } = req.body;
      if (!courseId) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'courseId is required',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      // Enforce multi-tenant isolation: verify course belongs to user's organization
      const course = await courseModel.findByIdAndOrganization(courseId, req.user.organizationId);
      if (!course) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'Course not found in your organization',
          error: { code: 'COURSE_NOT_FOUND' },
        });
      }

      const enrollment = await enrollmentModel.enroll({
        userId: req.user.id,
        courseId,
        organizationId: req.user.organizationId,
      });

      return sendResponse({
        res,
        statusCode: 201,
        message: enrollment ? 'Enrolled successfully' : 'Already enrolled in this course',
        data: enrollment,
      });
    } catch (err) {
      return next(err);
    }
  },
};
