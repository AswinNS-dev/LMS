import { verifyToken } from '../utils/auth.js';
import { sendResponse } from '../utils/response.js';

/**
 * Authenticate requests using a Bearer JWT token.
 * Attaches decoded user & organizationId (tenant context) to req.user.
 */
export function authenticate(req, res, next) {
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

  req.user = {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
    organizationId: payload.organizationId,
  };

  return next();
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
