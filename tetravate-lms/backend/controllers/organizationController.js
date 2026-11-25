import { organizationModel } from '../models/organizationModel.js';
import { userModel } from '../models/userModel.js';
import { sendResponse } from '../utils/response.js';

export const organizationController = {
  getCurrent: async (req, res, next) => {
    try {
      const organization = await organizationModel.findById(req.user.organizationId);
      if (!organization) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'Organization not found',
          error: { code: 'ORG_NOT_FOUND' },
        });
      }

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Organization retrieved',
        data: organization,
      });
    } catch (err) {
      return next(err);
    }
  },

  listMembers: async (req, res, next) => {
    try {
      const users = await userModel.findByOrganization(req.user.organizationId);
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Organization members retrieved',
        data: { users, total: users.length },
      });
    } catch (err) {
      return next(err);
    }
  },
};
