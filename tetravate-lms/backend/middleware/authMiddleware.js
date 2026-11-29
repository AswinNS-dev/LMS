import { verifyToken } from '../utils/auth.js';
import { sendResponse } from '../utils/response.js';
import { userModel } from '../models/userModel.js';

/**
 * Authenticate requests using a Bearer JWT token.
 * Verifies token signature and ensures the user account is still active.
 */
export async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendResponse({
      res,
      statusCode: 401,
      message: 'Authentication required',
      error: { code: 'UNAUTHORIZED' },
    });
  }

  const token = authHeader.slice(7);
  const payload = verifyToken(token);

  if (!payload) {
    return sendResponse({
      res,
      statusCode: 401,
      message: 'Invalid or expired authentication token',
      error: { code: 'INVALID_TOKEN' },
    });
  }

  try {
    const user = await userModel.findById(payload.sub);
    if (!user) {
      return sendResponse({
        res,
        statusCode: 401,
        message: 'Invalid or expired authentication token',
        error: { code: 'INVALID_TOKEN' },
      });
    }

    if (user.isActive === false) {
      return sendResponse({
        res,
        statusCode: 403,
        message: 'Your account has been deactivated. Please contact your organization administrator.',
        error: { code: 'ACCOUNT_INACTIVE' },
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      isActive: user.isActive,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Optional authentication: attaches req.user if a valid token is present,
 * but allows unauthenticated requests to proceed.
 */
export function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7));
    if (payload) {
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        organizationId: payload.organizationId,
      };
    }
  }
  return next();
}

/**
 * Role-based authorization middleware.
 * Usage: authorizeRoles('PLATFORM_ADMIN', 'ORG_ADMIN', 'INSTRUCTOR')
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendResponse({
        res,
        statusCode: 401,
        message: 'Authentication required',
        error: { code: 'UNAUTHORIZED' },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendResponse({
        res,
        statusCode: 403,
        message: 'You do not have permission to perform this action',
        error: { code: 'FORBIDDEN' },
      });
    }

    return next();
  };
}

/**
 * Multi-tenant guard: ensures the authenticated user has a valid organizationId.
 */
export function requireTenant(req, res, next) {
  if (!req.user?.organizationId) {
    return sendResponse({
      res,
      statusCode: 403,
      message: 'Tenant organization context is missing',
      error: { code: 'TENANT_REQUIRED' },
    });
  }
  return next();
}
