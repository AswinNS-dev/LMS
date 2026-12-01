import { sendResponse } from '../../../utils/response.js';
import { learnerService } from '../services/learnerService.js';

export const learnerController = {
  getSummary: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await learnerService.getSummary(instructorId, organizationId);
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Learner summary retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  list: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const {
        search,
        courseId,
        status,
        enrollmentStatus,
        progressRange,
        riskFilter,
        sort,
      } = req.query;
      const data = await learnerService.listLearners(instructorId, organizationId, {
        search,
        courseId,
        status,
        enrollmentStatus,
        progressRange,
        riskFilter,
        sort,
      });
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Enrolled learners retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  getProfile: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await learnerService.getLearnerProfile(
        req.params.learnerId,
        instructorId,
        organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Learner profile retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  getProgress: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await learnerService.getLearnerProgress(
        req.params.learnerId,
        instructorId,
        organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Learner progress retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  getAssessments: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await learnerService.getLearnerAssessments(
        req.params.learnerId,
        instructorId,
        organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Learner assessments retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },

  getActivity: async (req, res, next) => {
    try {
      const { id: instructorId, organizationId } = req.user;
      const data = await learnerService.getLearnerActivity(
        req.params.learnerId,
        instructorId,
        organizationId
      );
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Learner activity retrieved successfully',
        data,
      });
    } catch (err) {
      return next(err);
    }
  },
};
