import { courseService } from '../services/courseService.js';
import { sendResponse } from '../utils/response.js';

export const courseController = {
  list: async (req, res, next) => {
    try {
      const organizationId = req.user?.organizationId || null;
      const courses = await courseService.listCourses(organizationId);

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Courses retrieved successfully',
        data: {
          courses,
          total: courses.length,
        },
      });
    } catch (err) {
      return next(err);
    }
  },

  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      const organizationId = req.user?.organizationId || null;
      const course = await courseService.getCourseById(id, organizationId);

      if (!course) {
        return sendResponse({
          res,
          statusCode: 404,
          message: `Course with id ${id} not found`,
          error: { code: 'COURSE_NOT_FOUND' },
        });
      }

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Course found',
        data: course,
      });
    } catch (err) {
      return next(err);
    }
  },

  create: async (req, res, next) => {
    try {
      const { title, description, category, duration, level, status } = req.body;
      if (!title) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Course title is required',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      const course = await courseService.createCourse({
        title,
        description,
        category,
        duration,
        level,
        status: status || 'DRAFT',
        organizationId: req.user.organizationId,
        instructorId: req.user.id,
      });

      return sendResponse({
        res,
        statusCode: 201,
        message: 'Course created successfully',
        data: course,
      });
    } catch (err) {
      return next(err);
    }
  },

  updateStatus: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(status)) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Invalid course status',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      const updated = await courseService.updateCourseStatus(id, req.user.organizationId, status);
      if (!updated) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'Course not found in your organization',
          error: { code: 'COURSE_NOT_FOUND' },
        });
      }

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Course status updated',
        data: updated,
      });
    } catch (err) {
      return next(err);
    }
  },

  remove: async (req, res, next) => {
    try {
      const { id } = req.params;
      const deleted = await courseService.deleteCourse(id, req.user.organizationId);
      if (!deleted) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'Course not found in your organization',
          error: { code: 'COURSE_NOT_FOUND' },
        });
      }

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Course deleted successfully',
        data: deleted,
      });
    } catch (err) {
      return next(err);
    }
  },
};
