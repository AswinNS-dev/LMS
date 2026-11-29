import { userModel } from '../models/userModel.js';
import { organizationModel } from '../models/organizationModel.js';
import { hashPassword, verifyPassword, signToken } from '../utils/auth.js';

export const authService = {
  async register({ email, password, firstName, lastName, organizationName, organizationSlug, role }) {
    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      const error = new Error('An account with this email already exists');
      error.statusCode = 409;
      error.code = 'EMAIL_EXISTS';
      throw error;
    }

    const slug = (organizationSlug || organizationName || 'default-org')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let organization = await organizationModel.findBySlug(slug);
    let assignedRole = 'LEARNER';

    // Create a new tenant organization if it does not exist yet
    if (!organization) {
      organization = await organizationModel.create({
        name: organizationName || slug,
        slug,
      });
      assignedRole = 'ORG_ADMIN';
    }

    const passwordHash = hashPassword(password);
    const user = await userModel.create({
      email,
      passwordHash,
      firstName,
      lastName,
      role: assignedRole,
      organizationId: organization.id,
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
    const user = await userModel.findByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    if (user.isActive === false) {
      const error = new Error('Your account has been deactivated. Please contact your organization administrator.');
      error.statusCode = 403;
      error.code = 'ACCOUNT_INACTIVE';
      throw error;
    }

    const organization = await organizationModel.findById(user.organizationId);
    if (organization && organization.isActive === false) {
      const error = new Error('Your organization account is inactive.');
      error.statusCode = 403;
      error.code = 'ORGANIZATION_INACTIVE';
      throw error;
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
};
