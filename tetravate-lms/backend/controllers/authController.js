import { authService } from '../services/authService.js';
import { userModel } from '../models/userModel.js';
import { organizationModel } from '../models/organizationModel.js';
import { sendResponse } from '../utils/response.js';

export const authController = {
  register: async (req, res, next) => {
    try {
      const {
        email,
        password,
        confirmPassword,
        firstName,
        lastName,
        organizationName,
        organizationSlug,
      } = req.body;

      const result = await authService.register({
        email,
        password,
        confirmPassword,
        firstName,
        lastName,
        organizationName,
        organizationSlug,
      });

      return sendResponse({
        res,
        statusCode: 201,
        message: 'Your organization has been successfully registered',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await authService.login({ email, password });

      return sendResponse({
        res,
        statusCode: 200,
        message: 'Sign in successful',
        data: result,
      });
    } catch (err) {
      return next(err);
    }
  },

  forgotPassword: async (req, res, next) => {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword({ email });
      return sendResponse({
        res,
        statusCode: 200,
        message: 'Password reset instructions processed',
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
