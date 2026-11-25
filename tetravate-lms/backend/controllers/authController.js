import { authService } from '../services/authService.js';
import { userModel } from '../models/userModel.js';
import { organizationModel } from '../models/organizationModel.js';
import { sendResponse } from '../utils/response.js';

export const authController = {
  register: async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, organizationName, organizationSlug, role } = req.body;

      if (!email || !password || !firstName || !lastName) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'email, password, firstName, and lastName are required',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      if (password.length < 8) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Password must be at least 8 characters long',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      const result = await authService.register({
        email,
        password,
        firstName,
        lastName,
        organizationName,
        organizationSlug,
        role,
      });

      return sendResponse({
        res,
        statusCode: 201,
        message: 'Registration successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return sendResponse({
          res,
          statusCode: 400,
          message: 'Email and password are required',
          error: { code: 'VALIDATION_ERROR' },
        });
      }

      const result = await authService.login({ email, password });
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Login successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  me: async (req, res, next) => {
    try {
      const user = await userModel.findById(req.user.id);
      if (!user) {
        return sendResponse({
          res,
          statusCode: 404,
          message: 'User not found',
          error: { code: 'USER_NOT_FOUND' },
        });
      }
      const organization = await organizationModel.findById(user.organizationId);
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Authenticated user retrieved',
        data: { user, organization },
      });
    } catch (err) {
      return next(err);
    }
  },
};
