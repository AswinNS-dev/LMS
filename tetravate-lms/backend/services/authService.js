import { withTransaction, testConnection } from '../config/db.js';
import { userModel } from '../models/userModel.js';
import { organizationModel } from '../models/organizationModel.js';
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createHttpError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

async function ensureDatabaseReady() {
  const status = await testConnection();
  if (!status.connected) {
    throw createHttpError(
      'Database service is currently unavailable. Please verify PostgreSQL is configured and running.',
      503,
      'DATABASE_UNAVAILABLE'
    );
  }
}

export const authService = {
  async register({ email, password, confirmPassword, firstName, lastName, organizationName, organizationSlug }) {
    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password || !organizationName?.trim()) {
      throw createHttpError(
        'First name, last name, email address, password, and organization name are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      throw createHttpError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
    }

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      throw createHttpError(
        'Password must be at least 8 characters long and include both letters and numbers.',
        400,
        'WEAK_PASSWORD'
      );
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      throw createHttpError('Password and Confirm Password do not match.', 400, 'PASSWORD_MISMATCH');
    }

    await ensureDatabaseReady();

    const cleanOrgName = organizationName.trim();
    const slug = (organizationSlug || cleanOrgName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!slug) {
      throw createHttpError('Please provide a valid organization name.', 400, 'VALIDATION_ERROR');
    }

    // Atomic PostgreSQL transaction: both organization and ORG_ADMIN user must succeed together
    const { organization, user } = await withTransaction(async (client) => {
      const existingUser = await userModel.findByEmail(email, client);
      if (existingUser) {
        throw createHttpError('An account with this email address already exists.', 409, 'EMAIL_EXISTS');
      }

      const existingOrgByName = await organizationModel.findByName(cleanOrgName, client);
      const existingOrgBySlug = await organizationModel.findBySlug(slug, client);
      if (existingOrgByName || existingOrgBySlug) {
        throw createHttpError(
          'An organization with this name is already registered.',
          409,
          'ORGANIZATION_EXISTS'
        );
      }

      const createdOrg = await organizationModel.create(
        {
          name: cleanOrgName,
          slug,
          domain: `${slug}.tetravate.edu`,
          contactEmail: email.trim().toLowerCase(),
        },
        client
      );

      const passwordHash = hashPassword(password);
      // Public organization registration always assigns ORG_ADMIN; never PLATFORM_ADMIN
      const createdUser = await userModel.create(
        {
          email,
          passwordHash,
          firstName,
          lastName,
          role: 'ORG_ADMIN',
          organizationId: createdOrg.id,
        },
        client
      );

      return { organization: createdOrg, user: createdUser };
    });

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    });

    return { user, organization, token };
  },

  async login({ email, password }) {
    if (!email?.trim() || !password) {
      throw createHttpError('Email address and password are required.', 400, 'VALIDATION_ERROR');
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      throw createHttpError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
    }

    await ensureDatabaseReady();

    const user = await userModel.findByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw createHttpError('Invalid email address or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (user.isActive === false) {
      throw createHttpError(
        'Your account has been deactivated. Please contact your administrator.',
        403,
        'ACCOUNT_INACTIVE'
      );
    }

    const organization = await organizationModel.findById(user.organizationId);
    if (organization && organization.isActive === false) {
      throw createHttpError(
        'Your organization workspace is currently inactive or suspended.',
        403,
        'ORGANIZATION_INACTIVE'
      );
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    });

    // Never expose passwordHash in API responses
    const { passwordHash: _removed, ...safeUser } = user;

    return { user: safeUser, organization, token };
  },

  async forgotPassword({ email }) {
    if (!email?.trim() || !EMAIL_REGEX.test(email.trim())) {
      throw createHttpError('Please enter a valid email address.', 400, 'VALIDATION_ERROR');
    }

    // No SMTP / email delivery service is configured in this environment.
    // Communicate this honestly rather than faking an email dispatch.
    throw createHttpError(
      'Automated password reset emails are not configured on this server. Please contact your Platform or Organization Administrator to reset your password.',
      501,
      'EMAIL_NOT_CONFIGURED'
    );
  },
};
