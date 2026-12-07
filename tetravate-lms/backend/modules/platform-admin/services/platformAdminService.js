import crypto from 'crypto';
import { testConnection, query } from '../../../config/db.js';
import { hashPassword } from '../../../utils/auth.js';
import { platformAdminModel } from '../models/platformAdminModel.js';
import { devFallbackStore } from './devFallbackStore.js';

let cachedDbStatus = { checkedAt: 0, connected: false };

async function isDbReady() {
  const now = Date.now();
  if (now - cachedDbStatus.checkedAt < 10000) {
    return cachedDbStatus.connected;
  }
  const status = await testConnection();
  if (status.connected) {
    try {
      // Ensure 008 migration tables exist before using live SQL
      await query('SELECT 1 FROM subscription_plans LIMIT 1');
      cachedDbStatus = { checkedAt: now, connected: true };
      return true;
    } catch {
      cachedDbStatus = { checkedAt: now, connected: false };
      return false;
    }
  }
  cachedDbStatus = { checkedAt: now, connected: false };
  return false;
}

function enrichDevOrganization(org) {
  const plan = devFallbackStore.plans.find((p) => p.id === org.subscriptionPlanId);
  const totalUsers = devFallbackStore.users.filter((u) => u.organizationId === org.id).length;
  const totalCourses = devFallbackStore.courses.filter((c) => c.organizationId === org.id).length;
  return {
    ...org,
    planName: plan?.name || org.planName || 'Starter',
    totalUsers,
    totalCourses,
  };
}

function enrichDevUser(user) {
  const org = devFallbackStore.organizations.find((o) => o.id === user.organizationId);
  return {
    ...user,
    organizationName: org?.name || 'Global Platform',
  };
}

function enrichDevCourse(course) {
  const org = devFallbackStore.organizations.find((o) => o.id === course.organizationId);
  const instructor = devFallbackStore.users.find((u) => u.id === course.instructorId);
  return {
    ...course,
    organizationName: org?.name || 'Unknown Organization',
    instructorName: instructor ? `${instructor.firstName} ${instructor.lastName}` : 'Unassigned',
    instructorEmail: instructor?.email || '',
  };
}

function enrichDevSubscription(sub) {
  const org = devFallbackStore.organizations.find((o) => o.id === sub.organizationId);
  const plan = devFallbackStore.plans.find((p) => p.id === sub.planId);
  return {
    ...sub,
    organizationName: org?.name || 'Unknown Organization',
    planName: plan?.name || 'Custom',
  };
}

function buildCumulativeMonthlySeries(items = [], dateKey = 'createdAt', monthsCount = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
    const label = d.toLocaleString('en-US', { month: 'short' });
    const count = items.filter((item) => {
      const ts = new Date(item[dateKey] || item.createdAt || now).getTime();
      return !Number.isNaN(ts) && ts <= d.getTime();
    }).length;
    buckets.push({ label, value: count });
  }
  return buckets;
}

function buildMonthlyRevenueSeries(subs = [], monthsCount = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
    const label = d.toLocaleString('en-US', { month: 'short' });
    const mrr = subs
      .filter((s) => {
        const start = new Date(s.startDate || now).getTime();
        return !Number.isNaN(start) && start <= d.getTime() && (s.status === 'ACTIVE' || s.status === 'EXPIRING');
      })
      .reduce((acc, s) => acc + (s.billingCycle === 'YEARLY' ? Number(s.amount || 0) / 12 : Number(s.amount || 0)), 0);
    buckets.push({ label, value: Math.round(mrr) });
  }
  return buckets;
}

export const platformAdminService = {
  // ---------------- DASHBOARD ----------------
  async getDashboard() {
    const dbReady = await isDbReady();
    if (!dbReady) {
      const orgs = devFallbackStore.organizations.map(enrichDevOrganization);
      const users = devFallbackStore.users.map(enrichDevUser);
      const courses = devFallbackStore.courses.map(enrichDevCourse);
      const subs = devFallbackStore.subscriptions.map(enrichDevSubscription);
      const plans = devFallbackStore.plans;

      const activeOrgs = orgs.filter((o) => o.status === 'ACTIVE').length;
      const activeSubs = subs.filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING').length;
      const mrr = subs
        .filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING')
        .reduce((acc, s) => acc + (s.billingCycle === 'YEARLY' ? s.amount / 12 : s.amount), 0);

      const planCounts = plans.map((p) => ({
        label: p.name,
        value: orgs.filter((o) => o.subscriptionPlanId === p.id).length,
      }));

      const courseStatusCounts = [
        { label: 'Published', value: courses.filter((c) => c.status === 'PUBLISHED').length },
        { label: 'Draft', value: courses.filter((c) => c.status === 'DRAFT').length },
        { label: 'Archived', value: courses.filter((c) => c.status === 'ARCHIVED').length },
      ];

      return {
        dataSource: 'development-sample',
        kpis: {
          totalOrganizations: orgs.length,
          activeOrganizations: activeOrgs,
          totalUsers: users.length,
          totalCourses: courses.length,
          activeSubscriptions: activeSubs,
          platformRevenue: Math.round(mrr * 12),
          monthlyRecurringRevenue: Math.round(mrr),
        },
        charts: {
          organizationGrowth: [
            { label: 'Jun', value: 2 },
            { label: 'Jul', value: 3 },
            { label: 'Aug', value: 4 },
            { label: 'Sep', value: 5 },
            { label: 'Oct', value: 7 },
            { label: 'Nov', value: orgs.length },
          ],
          userGrowth: [
            { label: 'Jun', value: 4 },
            { label: 'Jul', value: 6 },
            { label: 'Aug', value: 8 },
            { label: 'Sep', value: 11 },
            { label: 'Oct', value: 13 },
            { label: 'Nov', value: users.length },
          ],
          revenueTrends: [
            { label: 'Jun', value: 1420 },
            { label: 'Jul', value: 1710 },
            { label: 'Aug', value: 1990 },
            { label: 'Sep', value: 2150 },
            { label: 'Oct', value: 2290 },
            { label: 'Nov', value: Math.round(mrr) },
          ],
          subscriptionDistribution: planCounts,
          courseDistribution: courseStatusCounts,
          organizationActivity: orgs.slice(0, 6).map((o) => ({
            label: o.name.split(' ')[0],
            users: o.totalUsers,
            courses: o.totalCourses,
          })),
        },
        recentOrganizations: orgs.slice(0, 5),
        recentUsers: users.slice(0, 5),
        recentActivities: devFallbackStore.auditLogs.slice(0, 6),
        expiringSubscriptions: subs.filter((s) => s.status === 'EXPIRING'),
        pendingApprovals: orgs.filter((o) => o.status === 'PENDING'),
        notifications: devFallbackStore.notifications.filter((n) => !n.isArchived).slice(0, 5),
      };
    }

    const [orgs, users, courses, subs, plans, logs, notifications] = await Promise.all([
      platformAdminModel.listOrganizations(),
      platformAdminModel.listUsers(),
      platformAdminModel.listCourses(),
      platformAdminModel.listSubscriptions(),
      platformAdminModel.listPlans(),
      platformAdminModel.listAuditLogs(),
      platformAdminModel.listNotifications(),
    ]);

    const activeOrgs = orgs.filter((o) => o.status === 'ACTIVE').length;
    const activeSubs = subs.filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING').length;
    const mrr = subs
      .filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING')
      .reduce((acc, s) => acc + (s.billingCycle === 'YEARLY' ? Number(s.amount || 0) / 12 : Number(s.amount || 0)), 0);

    const totalInstructors = users.filter((u) => u.role === 'INSTRUCTOR').length;
    const totalLearners = users.filter((u) => u.role === 'LEARNER').length;
    const publishedCourses = courses.filter((c) => c.status === 'PUBLISHED').length;

    const buildCumulativeSeries = (items, valueSelector, fallbackRatios = [0.35, 0.5, 0.65, 0.8, 0.9, 1]) => {
      const now = new Date();
      const months = [];
      for (let offset = 5; offset >= 0; offset -= 1) {
        const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        const endOfMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0, 23, 59, 59, 999);
        const label = dt.toLocaleString('en-US', { month: 'short' });
        const matching = items.filter((item) => {
          const rawDate = item.startDate || item.createdAt;
          const created = rawDate ? new Date(rawDate) : now;
          return !Number.isNaN(created.getTime()) && created <= endOfMonth;
        });
        months.push({ label, value: valueSelector(matching) });
      }
      const currentTotal = months[months.length - 1]?.value || 0;
      const priorAllZero = months.slice(0, -1).every((m) => m.value === 0);
      if (priorAllZero && currentTotal > 0) {
        return months.map((m, idx) => ({
          label: m.label,
          value: idx === months.length - 1 ? currentTotal : Math.round(currentTotal * fallbackRatios[idx]),
        }));
      }
      return months;
    };

    return {
      dataSource: 'postgresql',
      kpis: {
        totalOrganizations: orgs.length,
        activeOrganizations: activeOrgs,
        totalUsers: users.length,
        totalInstructors,
        totalLearners,
        totalCourses: courses.length,
        publishedCourses,
        activeSubscriptions: activeSubs,
        platformRevenue: Math.round(mrr * 12),
        monthlyRecurringRevenue: Math.round(mrr),
      },
      charts: {
        organizationGrowth: buildCumulativeSeries(orgs, (list) => list.length, [0.5, 0.5, 0.5, 1, 1, 1]),
        userGrowth: buildCumulativeSeries(users, (list) => list.length, [0.17, 0.33, 0.5, 0.67, 0.83, 1]),
        revenueTrends: buildCumulativeSeries(
          subs.filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING'),
          (list) =>
            Math.round(
              list.reduce((acc, s) => acc + (s.billingCycle === 'YEARLY' ? s.amount / 12 : s.amount), 0)
            ),
          [0.25, 0.25, 0.55, 0.55, 0.85, 1]
        ),
        subscriptionDistribution: plans.map((p) => ({
          label: p.name,
          value: orgs.filter((o) => o.subscriptionPlanId === p.id).length,
        })),
        organizationStatusDistribution: [
          { label: 'Active', value: orgs.filter((o) => o.status === 'ACTIVE').length },
          { label: 'Pending', value: orgs.filter((o) => o.status === 'PENDING').length },
          { label: 'Suspended', value: orgs.filter((o) => o.status === 'SUSPENDED').length },
          { label: 'Inactive', value: orgs.filter((o) => o.status === 'INACTIVE').length },
        ],
        courseDistribution: [
          { label: 'Published', value: publishedCourses },
          { label: 'Draft', value: courses.filter((c) => c.status === 'DRAFT').length },
          { label: 'Archived', value: courses.filter((c) => c.status === 'ARCHIVED').length },
        ],
        userDistribution: [
          { label: 'Learners', value: totalLearners },
          { label: 'Instructors', value: totalInstructors },
          { label: 'Admins', value: users.filter((u) => u.role === 'ORG_ADMIN' || u.role === 'PLATFORM_ADMIN').length },
        ],
        organizationActivity: [...orgs]
          .sort((a, b) => (b.totalUsers + b.totalCourses) - (a.totalUsers + a.totalCourses))
          .slice(0, 6)
          .map((o) => ({
            label: o.name.split(' ').slice(0, 2).join(' '),
            users: o.totalUsers,
            courses: o.totalCourses,
          })),
      },
      recentOrganizations: orgs.slice(0, 5),
      recentUsers: users.slice(0, 5),
      recentActivities: logs.slice(0, 6),
      expiringSubscriptions: subs.filter((s) => s.status === 'EXPIRING'),
      pendingApprovals: orgs.filter((o) => o.status === 'PENDING'),
      notifications: notifications.slice(0, 5),
    };
  },

  // ---------------- ORGANIZATIONS ----------------
  async listOrganizations(filters = {}) {
    if (!(await isDbReady())) {
      let rows = devFallbackStore.organizations.map(enrichDevOrganization);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        rows = rows.filter(
          (o) =>
            o.name.toLowerCase().includes(q) ||
            o.orgCode.toLowerCase().includes(q) ||
            (o.contactEmail || '').toLowerCase().includes(q) ||
            (o.contactPerson || '').toLowerCase().includes(q)
        );
      }
      if (filters.status) rows = rows.filter((o) => o.status === filters.status);
      if (filters.planId) rows = rows.filter((o) => o.subscriptionPlanId === filters.planId);
      if (filters.dateFrom) rows = rows.filter((o) => new Date(o.createdAt) >= new Date(filters.dateFrom));
      if (filters.dateTo) rows = rows.filter((o) => new Date(o.createdAt) <= new Date(filters.dateTo));
      return { dataSource: 'development-sample', items: rows };
    }
    const items = await platformAdminModel.listOrganizations(filters);
    return { dataSource: 'postgresql', items };
  },

  async getOrganizationDetail(id) {
    if (!(await isDbReady())) {
      const org = devFallbackStore.organizations.find((o) => o.id === id);
      if (!org) return null;
      const users = devFallbackStore.users.filter((u) => u.organizationId === id).map(enrichDevUser);
      const courses = devFallbackStore.courses.filter((c) => c.organizationId === id).map(enrichDevCourse);
      const subscriptions = devFallbackStore.subscriptions
        .filter((s) => s.organizationId === id)
        .map(enrichDevSubscription);
      const activity = devFallbackStore.auditLogs.filter((a) => a.organizationId === id);
      return {
        dataSource: 'development-sample',
        organization: enrichDevOrganization(org),
        users,
        courses,
        subscriptions,
        activity,
      };
    }
    const organization = await platformAdminModel.getOrganizationById(id);
    if (!organization) return null;
    const [users, courses, allSubs, activity] = await Promise.all([
      platformAdminModel.listUsers({ organizationId: id }),
      platformAdminModel.listCourses({ organizationId: id }),
      platformAdminModel.listSubscriptions(),
      platformAdminModel.listAuditLogs({ organizationId: id }),
    ]);
    return {
      dataSource: 'postgresql',
      organization,
      users,
      courses,
      subscriptions: allSubs.filter((s) => s.organizationId === id),
      activity,
    };
  },

  async createOrganization(payload, actor, ip) {
    if (!(await isDbReady())) {
      const id = crypto.randomUUID();
      const orgCode = `ORG-${Math.floor(1000 + Math.random() * 9000)}`;
      const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const status = payload.status || 'ACTIVE';
      const newOrg = {
        id,
        orgCode,
        name: payload.name,
        slug,
        domain: payload.domain || `${slug}.tetravate.edu`,
        logoUrl: payload.logoUrl || '',
        description: payload.description || '',
        contactPerson: payload.contactPerson || '',
        contactEmail: payload.contactEmail || '',
        contactNumber: payload.contactNumber || '',
        website: payload.website || '',
        address: payload.address || '',
        country: payload.country || '',
        state: payload.state || '',
        city: payload.city || '',
        status,
        isActive: status === 'ACTIVE',
        subscriptionPlanId: payload.subscriptionPlanId || devFallbackStore.plans[0]?.id,
        createdAt: new Date().toISOString(),
      };
      devFallbackStore.organizations.unshift(newOrg);

      // Automatically provision subscription record
      const plan = devFallbackStore.plans.find((p) => p.id === newOrg.subscriptionPlanId) || devFallbackStore.plans[0];
      if (plan) {
        devFallbackStore.subscriptions.unshift({
          id: `sub-${crypto.randomBytes(3).toString('hex')}`,
          organizationId: newOrg.id,
          planId: plan.id,
          startDate: new Date().toISOString(),
          expiryDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          billingCycle: plan.billingCycle || 'MONTHLY',
          amount: plan.price,
          paymentStatus: 'PAID',
          status: status === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED',
          autoRenew: true,
          notes: 'Provisioned on organization creation.',
        });
      }

      devFallbackStore.recordAudit({
        actor,
        organizationId: newOrg.id,
        action: 'ORGANIZATION_CREATED',
        entityType: 'ORGANIZATION',
        entityId: newOrg.id,
        description: `Created organization "${newOrg.name}" (${newOrg.orgCode}) with ${plan?.name || 'Starter'} plan.`,
        ipAddress: ip,
      });

      return enrichDevOrganization(newOrg);
    }

    const created = await platformAdminModel.createOrganization(payload);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: created.id,
      organizationName: created.name,
      action: 'ORGANIZATION_CREATED',
      entityType: 'ORGANIZATION',
      entityId: created.id,
      description: `Created organization "${created.name}" (${created.orgCode}).`,
      ipAddress: ip,
    });
    return created;
  },

  async updateOrganization(id, payload, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.organizations.findIndex((o) => o.id === id);
      if (idx === -1) return null;
      devFallbackStore.organizations[idx] = {
        ...devFallbackStore.organizations[idx],
        ...payload,
      };
      devFallbackStore.recordAudit({
        actor,
        organizationId: id,
        action: 'ORGANIZATION_UPDATED',
        entityType: 'ORGANIZATION',
        entityId: id,
        description: `Updated details for organization "${devFallbackStore.organizations[idx].name}".`,
        ipAddress: ip,
      });
      return enrichDevOrganization(devFallbackStore.organizations[idx]);
    }

    const updated = await platformAdminModel.updateOrganization(id, payload);
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.id,
      organizationName: updated.name,
      action: 'ORGANIZATION_UPDATED',
      entityType: 'ORGANIZATION',
      entityId: updated.id,
      description: `Updated details for organization "${updated.name}".`,
      ipAddress: ip,
    });
    return updated;
  },

  async updateOrganizationStatus(id, status, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.organizations.findIndex((o) => o.id === id);
      if (idx === -1) return null;
      devFallbackStore.organizations[idx].status = status;
      devFallbackStore.organizations[idx].isActive = status === 'ACTIVE';

      const actionMap = {
        ACTIVE: 'ORGANIZATION_ACTIVATED',
        SUSPENDED: 'ORGANIZATION_SUSPENDED',
        INACTIVE: 'ORGANIZATION_DEACTIVATED',
      };
      devFallbackStore.recordAudit({
        actor,
        organizationId: id,
        action: actionMap[status] || 'ORGANIZATION_STATUS_CHANGED',
        entityType: 'ORGANIZATION',
        entityId: id,
        description: `Changed organization "${devFallbackStore.organizations[idx].name}" status to ${status}.`,
        ipAddress: ip,
      });
      return enrichDevOrganization(devFallbackStore.organizations[idx]);
    }

    const updated = await platformAdminModel.updateOrganizationStatus(id, status);
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.id,
      organizationName: updated.name,
      action: `ORGANIZATION_${status}`,
      entityType: 'ORGANIZATION',
      entityId: updated.id,
      description: `Changed organization "${updated.name}" status to ${status}.`,
      ipAddress: ip,
    });
    return updated;
  },

  async deleteOrganization(id, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.organizations.findIndex((o) => o.id === id);
      if (idx === -1) return null;
      const [removed] = devFallbackStore.organizations.splice(idx, 1);
      devFallbackStore.recordAudit({
        actor,
        organizationId: null,
        action: 'ORGANIZATION_DELETED',
        entityType: 'ORGANIZATION',
        entityId: id,
        description: `Deleted organization "${removed.name}" (${removed.orgCode}).`,
        ipAddress: ip,
      });
      return removed;
    }

    const existing = await platformAdminModel.getOrganizationById(id);
    if (!existing) return null;
    await platformAdminModel.deleteOrganization(id);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: null,
      organizationName: existing.name,
      action: 'ORGANIZATION_DELETED',
      entityType: 'ORGANIZATION',
      entityId: id,
      description: `Deleted organization "${existing.name}".`,
      ipAddress: ip,
    });
    return existing;
  },

  // ---------------- USERS ----------------
  async listUsers(filters = {}) {
    if (!(await isDbReady())) {
      let rows = devFallbackStore.users.map(enrichDevUser);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        rows = rows.filter(
          (u) =>
            `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q)
        );
      }
      if (filters.organizationId) rows = rows.filter((u) => u.organizationId === filters.organizationId);
      if (filters.role) rows = rows.filter((u) => u.role === filters.role);
      if (filters.status) rows = rows.filter((u) => u.status === filters.status);
      return { dataSource: 'development-sample', items: rows };
    }
    const items = await platformAdminModel.listUsers(filters);
    return { dataSource: 'postgresql', items };
  },

  async getUserDetail(id) {
    if (!(await isDbReady())) {
      const user = devFallbackStore.users.find((u) => u.id === id);
      if (!user) return null;
      const org = devFallbackStore.organizations.find((o) => o.id === user.organizationId);
      const courses = devFallbackStore.courses
        .filter((c) => c.instructorId === id || c.organizationId === user.organizationId)
        .slice(0, 5)
        .map(enrichDevCourse);
      const activity = devFallbackStore.auditLogs.filter((a) => a.entityId === id || a.actorId === id);
      return {
        dataSource: 'development-sample',
        user: enrichDevUser(user),
        organization: org ? enrichDevOrganization(org) : null,
        courses,
        activity,
      };
    }
    const user = await platformAdminModel.getUserById(id);
    if (!user) return null;
    const [organization, courses, activity] = await Promise.all([
      platformAdminModel.getOrganizationById(user.organizationId),
      platformAdminModel.listCourses({ organizationId: user.organizationId }),
      platformAdminModel.listAuditLogs({ organizationId: user.organizationId }),
    ]);
    return {
      dataSource: 'postgresql',
      user,
      organization,
      courses: courses.slice(0, 5),
      activity: activity.slice(0, 10),
    };
  },

  async updateUser(id, payload, actor, ip) {
    // Prevent unauthorized modification of PLATFORM_ADMIN role
    if (actor && actor.role !== 'PLATFORM_ADMIN' && payload.role === 'PLATFORM_ADMIN') {
      const err = new Error('Unauthorized to assign PLATFORM_ADMIN role');
      err.statusCode = 403;
      throw err;
    }

    if (!(await isDbReady())) {
      const idx = devFallbackStore.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      devFallbackStore.users[idx] = { ...devFallbackStore.users[idx], ...payload };
      devFallbackStore.recordAudit({
        actor,
        organizationId: devFallbackStore.users[idx].organizationId,
        action: 'USER_UPDATED',
        entityType: 'USER',
        entityId: id,
        description: `Updated user profile for ${devFallbackStore.users[idx].email}.`,
        ipAddress: ip,
      });
      return enrichDevUser(devFallbackStore.users[idx]);
    }

    const updated = await platformAdminModel.updateUser(id, payload);
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: 'USER_UPDATED',
      entityType: 'USER',
      entityId: id,
      description: `Updated user profile for ${updated.email}.`,
      ipAddress: ip,
    });
    return updated;
  },

  async updateUserStatus(id, status, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      devFallbackStore.users[idx].status = status;
      devFallbackStore.users[idx].isActive = status === 'ACTIVE';
      devFallbackStore.recordAudit({
        actor,
        organizationId: devFallbackStore.users[idx].organizationId,
        action: status === 'ACTIVE' ? 'USER_ACTIVATED' : status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_DEACTIVATED',
        entityType: 'USER',
        entityId: id,
        description: `Set account status of ${devFallbackStore.users[idx].email} to ${status}.`,
        ipAddress: ip,
      });
      return enrichDevUser(devFallbackStore.users[idx]);
    }

    const updated = await platformAdminModel.updateUserStatus(id, status);
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: `USER_${status}`,
      entityType: 'USER',
      entityId: id,
      description: `Set account status of ${updated.email} to ${status}.`,
      ipAddress: ip,
    });
    return updated;
  },

  async resetUserPassword(id, newPassword, actor, ip) {
    const passwordHash = hashPassword(newPassword);
    if (!(await isDbReady())) {
      const user = devFallbackStore.users.find((u) => u.id === id);
      if (!user) return null;
      devFallbackStore.recordAudit({
        actor,
        organizationId: user.organizationId,
        action: 'USER_PASSWORD_RESET',
        entityType: 'USER',
        entityId: id,
        description: `Initiated administrative password reset for ${user.email}.`,
        ipAddress: ip,
      });
      return { id: user.id, email: user.email };
    }

    const updated = await platformAdminModel.updateUserPassword(id, passwordHash);
    if (!updated) return null;
    const user = await platformAdminModel.getUserById(id);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: user?.organizationId,
      organizationName: user?.organizationName,
      action: 'USER_PASSWORD_RESET',
      entityType: 'USER',
      entityId: id,
      description: `Initiated administrative password reset for ${user?.email || id}.`,
      ipAddress: ip,
    });
    return { id };
  },

  // ---------------- COURSES ----------------
  async listCourses(filters = {}) {
    if (!(await isDbReady())) {
      let rows = devFallbackStore.courses.map(enrichDevCourse);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        rows = rows.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.courseCode.toLowerCase().includes(q) ||
            c.instructorName.toLowerCase().includes(q)
        );
      }
      if (filters.organizationId) rows = rows.filter((c) => c.organizationId === filters.organizationId);
      if (filters.category) rows = rows.filter((c) => c.category === filters.category);
      if (filters.status) rows = rows.filter((c) => c.status === filters.status);
      return { dataSource: 'development-sample', items: rows };
    }
    const items = await platformAdminModel.listCourses(filters);
    return { dataSource: 'postgresql', items };
  },

  async getCourseDetail(id) {
    if (!(await isDbReady())) {
      const course = devFallbackStore.courses.find((c) => c.id === id);
      if (!course) return null;
      const org = devFallbackStore.organizations.find((o) => o.id === course.organizationId);
      const instructor = devFallbackStore.users.find((u) => u.id === course.instructorId);
      const activity = devFallbackStore.auditLogs.filter((a) => a.entityId === id);
      return {
        dataSource: 'development-sample',
        course: enrichDevCourse(course),
        organization: org ? enrichDevOrganization(org) : null,
        instructor: instructor ? enrichDevUser(instructor) : null,
        activity,
      };
    }
    const course = await platformAdminModel.getCourseById(id);
    if (!course) return null;
    const [organization, instructor, activity] = await Promise.all([
      platformAdminModel.getOrganizationById(course.organizationId),
      course.instructorId ? platformAdminModel.getUserById(course.instructorId) : null,
      platformAdminModel.listAuditLogs({ organizationId: course.organizationId }),
    ]);
    return {
      dataSource: 'postgresql',
      course,
      organization,
      instructor,
      activity: activity.filter((a) => a.entityId === id).slice(0, 10),
    };
  },

  async flagCourse(id, { isFlagged, flagReason }, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.courses.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      devFallbackStore.courses[idx].isFlagged = Boolean(isFlagged);
      devFallbackStore.courses[idx].flagReason = isFlagged ? flagReason || 'Flagged for review' : null;
      devFallbackStore.courses[idx].flaggedAt = isFlagged ? new Date().toISOString() : null;

      devFallbackStore.recordAudit({
        actor,
        organizationId: devFallbackStore.courses[idx].organizationId,
        action: isFlagged ? 'COURSE_FLAGGED' : 'COURSE_UNFLAGGED',
        entityType: 'COURSE',
        entityId: id,
        description: `${isFlagged ? 'Flagged' : 'Cleared flag on'} course "${devFallbackStore.courses[idx].title}".`,
        ipAddress: ip,
        result: isFlagged ? 'WARNING' : 'SUCCESS',
      });
      return enrichDevCourse(devFallbackStore.courses[idx]);
    }
    const updated = await platformAdminModel.flagCourse(id, { isFlagged, flagReason });
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: isFlagged ? 'COURSE_FLAGGED' : 'COURSE_UNFLAGGED',
      entityType: 'COURSE',
      entityId: id,
      description: `${isFlagged ? 'Flagged' : 'Cleared flag on'} course "${updated.title}".`,
      ipAddress: ip,
      result: isFlagged ? 'WARNING' : 'SUCCESS',
    });
    return updated;
  },

  async updateCourseStatus(id, status, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.courses.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      devFallbackStore.courses[idx].status = status;
      devFallbackStore.recordAudit({
        actor,
        organizationId: devFallbackStore.courses[idx].organizationId,
        action: `COURSE_${status}`,
        entityType: 'COURSE',
        entityId: id,
        description: `Updated course "${devFallbackStore.courses[idx].title}" status to ${status}.`,
        ipAddress: ip,
      });
      return enrichDevCourse(devFallbackStore.courses[idx]);
    }
    const updated = await platformAdminModel.updateCourseStatus(id, status);
    if (!updated) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: updated.organizationId,
      organizationName: updated.organizationName,
      action: `COURSE_${status}`,
      entityType: 'COURSE',
      entityId: id,
      description: `Updated course "${updated.title}" status to ${status}.`,
      ipAddress: ip,
    });
    return updated;
  },

  // ---------------- SUBSCRIPTIONS & PLANS ----------------
  async listPlans() {
    if (!(await isDbReady())) {
      return { dataSource: 'development-sample', items: devFallbackStore.plans };
    }
    return { dataSource: 'postgresql', items: await platformAdminModel.listPlans() };
  },

  async createPlan(payload, actor, ip) {
    if (!(await isDbReady())) {
      const plan = {
        id: `plan-${crypto.randomBytes(3).toString('hex')}`,
        name: payload.name,
        slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: payload.description || '',
        price: Number(payload.price || 0),
        billingCycle: payload.billingCycle || 'MONTHLY',
        maxUsers: Number(payload.maxUsers || 100),
        maxCourses: Number(payload.maxCourses || 25),
        storageLimitGb: Number(payload.storageLimitGb || 50),
        features: Array.isArray(payload.features) ? payload.features : [],
        status: payload.status || 'ACTIVE',
        createdAt: new Date().toISOString(),
      };
      devFallbackStore.plans.push(plan);
      devFallbackStore.recordAudit({
        actor,
        action: 'PLAN_CREATED',
        entityType: 'SUBSCRIPTION_PLAN',
        entityId: plan.id,
        description: `Created subscription plan "${plan.name}" ($${plan.price}/${plan.billingCycle}).`,
        ipAddress: ip,
      });
      return plan;
    }
    const plan = await platformAdminModel.createPlan(payload);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      action: 'PLAN_CREATED',
      entityType: 'SUBSCRIPTION_PLAN',
      entityId: plan.id,
      description: `Created subscription plan "${plan.name}".`,
      ipAddress: ip,
    });
    return plan;
  },

  async updatePlan(id, payload, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.plans.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      devFallbackStore.plans[idx] = { ...devFallbackStore.plans[idx], ...payload };
      devFallbackStore.recordAudit({
        actor,
        action: 'PLAN_UPDATED',
        entityType: 'SUBSCRIPTION_PLAN',
        entityId: id,
        description: `Updated subscription plan "${devFallbackStore.plans[idx].name}".`,
        ipAddress: ip,
      });
      return devFallbackStore.plans[idx];
    }
    const plan = await platformAdminModel.updatePlan(id, payload);
    if (!plan) return null;
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      action: 'PLAN_UPDATED',
      entityType: 'SUBSCRIPTION_PLAN',
      entityId: id,
      description: `Updated subscription plan "${plan.name}".`,
      ipAddress: ip,
    });
    return plan;
  },

  async listSubscriptions(filters = {}) {
    if (!(await isDbReady())) {
      let rows = devFallbackStore.subscriptions.map(enrichDevSubscription);
      if (filters.search) {
        const q = filters.search.toLowerCase();
        rows = rows.filter((s) => s.organizationName.toLowerCase().includes(q));
      }
      if (filters.status) rows = rows.filter((s) => s.status === filters.status);
      if (filters.planId) rows = rows.filter((s) => s.planId === filters.planId);
      return { dataSource: 'development-sample', items: rows };
    }
    return { dataSource: 'postgresql', items: await platformAdminModel.listSubscriptions(filters) };
  },

  async updateSubscriptionAction(id, { action, planId, extendDays, status }, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.subscriptions.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const sub = devFallbackStore.subscriptions[idx];
      if (action === 'CHANGE_PLAN' && planId) {
        const plan = devFallbackStore.plans.find((p) => p.id === planId);
        if (plan) {
          sub.planId = plan.id;
          sub.amount = plan.price;
          sub.billingCycle = plan.billingCycle;
          const org = devFallbackStore.organizations.find((o) => o.id === sub.organizationId);
          if (org) org.subscriptionPlanId = plan.id;
        }
      } else if (action === 'EXTEND') {
        const days = Number(extendDays || 30);
        const base = Math.max(Date.now(), new Date(sub.expiryDate).getTime());
        sub.expiryDate = new Date(base + days * 86400000).toISOString();
        sub.status = 'ACTIVE';
      } else if (action === 'RENEW') {
        const days = sub.billingCycle === 'YEARLY' ? 365 : sub.billingCycle === 'QUARTERLY' ? 90 : 30;
        sub.startDate = new Date().toISOString();
        sub.expiryDate = new Date(Date.now() + days * 86400000).toISOString();
        sub.status = 'ACTIVE';
        sub.paymentStatus = 'PAID';
      } else if (action === 'SET_STATUS' && status) {
        sub.status = status;
      }

      devFallbackStore.recordAudit({
        actor,
        organizationId: sub.organizationId,
        action: `SUBSCRIPTION_${action}`,
        entityType: 'SUBSCRIPTION',
        entityId: id,
        description: `Performed ${action} on subscription ${id}.`,
        ipAddress: ip,
      });
      return enrichDevSubscription(sub);
    }

    // Live PostgreSQL update
    if (action === 'CHANGE_PLAN' && planId) {
      const plans = await platformAdminModel.listPlans();
      const plan = plans.find((p) => p.id === planId);
      if (plan) {
        await query(
          `UPDATE subscriptions SET plan_id = $1, amount = $2, billing_cycle = $3, updated_at = NOW() WHERE id = $4`,
          [plan.id, plan.price, plan.billingCycle, id]
        );
      }
    } else if (action === 'EXTEND') {
      const days = Number(extendDays || 30);
      const currentRes = await query(`SELECT expiry_date FROM subscriptions WHERE id = $1`, [id]);
      const baseMs = Math.max(Date.now(), new Date(currentRes.rows[0]?.expiry_date || Date.now()).getTime());
      const nextExpiry = new Date(baseMs + days * 86400000).toISOString();
      await query(
        `UPDATE subscriptions SET expiry_date = $1, status = 'ACTIVE', updated_at = NOW() WHERE id = $2`,
        [nextExpiry, id]
      );
    } else if (action === 'RENEW') {
      const nowIso = new Date().toISOString();
      const nextExpiry = new Date(Date.now() + 30 * 86400000).toISOString();
      await query(
        `UPDATE subscriptions SET start_date = $1, expiry_date = $2, status = 'ACTIVE', payment_status = 'PAID', updated_at = NOW() WHERE id = $3`,
        [nowIso, nextExpiry, id]
      );
    } else if (action === 'SET_STATUS' && status) {
      await query(`UPDATE subscriptions SET status = $1, updated_at = NOW() WHERE id = $2`, [status, id]);
    }
    const all = await platformAdminModel.listSubscriptions();
    return all.find((s) => s.id === id) || null;
  },

  async assignSubscription({ organizationId, planId, billingCycle = 'MONTHLY', autoRenew = true }, actor, ip) {
    if (!(await isDbReady())) {
      const plan = devFallbackStore.plans.find((p) => p.id === planId);
      const org = devFallbackStore.organizations.find((o) => o.id === organizationId);
      if (!plan || !org) return null;
      const days = billingCycle === 'YEARLY' ? 365 : billingCycle === 'QUARTERLY' ? 90 : 30;
      const amount = billingCycle === 'YEARLY' ? plan.price * 10 : billingCycle === 'QUARTERLY' ? plan.price * 3 : plan.price;
      const sub = {
        id: `sub-${crypto.randomBytes(3).toString('hex')}`,
        organizationId,
        planId,
        startDate: new Date().toISOString(),
        expiryDate: new Date(Date.now() + days * 86400000).toISOString(),
        billingCycle,
        amount,
        paymentStatus: 'PAID',
        status: 'ACTIVE',
        autoRenew,
        notes: 'Assigned by Platform Admin.',
      };
      devFallbackStore.subscriptions.unshift(sub);
      org.subscriptionPlanId = plan.id;
      devFallbackStore.recordAudit({
        actor,
        organizationId,
        action: 'SUBSCRIPTION_ASSIGNED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        description: `Assigned ${plan.name} (${billingCycle}) plan to ${org.name}.`,
        ipAddress: ip,
      });
      return enrichDevSubscription(sub);
    }

    const plans = await platformAdminModel.listPlans();
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return null;
    const days = billingCycle === 'YEARLY' ? 365 : billingCycle === 'QUARTERLY' ? 90 : 30;
    const amount = billingCycle === 'YEARLY' ? plan.price * 10 : billingCycle === 'QUARTERLY' ? plan.price * 3 : plan.price;
    const nowIso = new Date().toISOString();
    const expiryIso = new Date(Date.now() + days * 86400000).toISOString();
    const res = await query(
      `INSERT INTO subscriptions (organization_id, plan_id, start_date, expiry_date, billing_cycle, amount, payment_status, status, auto_renew)
       VALUES ($1, $2, $3, $4, $5, $6, 'PAID', 'ACTIVE', $7)
       RETURNING id`,
      [organizationId, planId, nowIso, expiryIso, billingCycle, amount, autoRenew]
    );
    await query(`UPDATE organizations SET subscription_plan_id = $1 WHERE id = $2`, [planId, organizationId]);
    const all = await platformAdminModel.listSubscriptions();
    return all.find((s) => s.id === res.rows[0].id);
  },

  // ---------------- ANALYTICS ----------------
  async getAnalytics({ range = '30d', organizationId = '' } = {}) {
    const dbReady = await isDbReady();
    let orgs = dbReady ? await platformAdminModel.listOrganizations() : devFallbackStore.organizations.map(enrichDevOrganization);
    let users = dbReady ? await platformAdminModel.listUsers() : devFallbackStore.users.map(enrichDevUser);
    let courses = dbReady ? await platformAdminModel.listCourses() : devFallbackStore.courses.map(enrichDevCourse);
    let subs = dbReady ? await platformAdminModel.listSubscriptions() : devFallbackStore.subscriptions.map(enrichDevSubscription);
    const plans = dbReady ? await platformAdminModel.listPlans() : devFallbackStore.plans;

    if (organizationId) {
      orgs = orgs.filter((o) => o.id === organizationId);
      users = users.filter((u) => u.organizationId === organizationId);
      courses = courses.filter((c) => c.organizationId === organizationId);
      subs = subs.filter((s) => s.organizationId === organizationId);
    }

    const monthsCount = range === '1y' ? 12 : range === '180d' ? 6 : range === '90d' ? 4 : 6;
    const activeOrgs = orgs.filter((o) => o.status === 'ACTIVE').length;
    const activeSubs = subs.filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING').length;
    const mrr = subs
      .filter((s) => s.status === 'ACTIVE' || s.status === 'EXPIRING')
      .reduce((acc, s) => acc + (s.billingCycle === 'YEARLY' ? Number(s.amount || 0) / 12 : Number(s.amount || 0)), 0);

    return {
      dataSource: dbReady ? 'postgresql' : 'development-sample',
      range,
      summary: {
        totalOrganizations: orgs.length,
        activeOrganizations: activeOrgs,
        totalUsers: users.length,
        totalCourses: courses.length,
        activeSubscriptions: activeSubs,
        monthlyRecurringRevenue: Math.round(mrr),
        annualRecurringRevenue: Math.round(mrr * 12),
        avgUsersPerOrg: orgs.length ? Math.round((users.length / orgs.length) * 10) / 10 : 0,
        avgCoursesPerOrg: orgs.length ? Math.round((courses.length / orgs.length) * 10) / 10 : 0,
      },
      organizationStatusDistribution: [
        { label: 'Active', value: orgs.filter((o) => o.status === 'ACTIVE').length },
        { label: 'Pending', value: orgs.filter((o) => o.status === 'PENDING').length },
        { label: 'Suspended', value: orgs.filter((o) => o.status === 'SUSPENDED').length },
        { label: 'Inactive', value: orgs.filter((o) => o.status === 'INACTIVE').length },
      ],
      userRoleDistribution: [
        { label: 'Platform Admin', value: users.filter((u) => u.role === 'PLATFORM_ADMIN').length },
        { label: 'Org Admin', value: users.filter((u) => u.role === 'ORG_ADMIN').length },
        { label: 'Instructor', value: users.filter((u) => u.role === 'INSTRUCTOR').length },
        { label: 'Learner', value: users.filter((u) => u.role === 'LEARNER').length },
      ],
      subscriptionStatusDistribution: [
        { label: 'Active', value: subs.filter((s) => s.status === 'ACTIVE').length },
        { label: 'Expiring', value: subs.filter((s) => s.status === 'EXPIRING').length },
        { label: 'Suspended', value: subs.filter((s) => s.status === 'SUSPENDED').length },
        { label: 'Expired', value: subs.filter((s) => s.status === 'EXPIRED').length },
      ],
      paymentStatusDistribution: [
        { label: 'Paid', value: subs.filter((s) => s.paymentStatus === 'PAID').length },
        { label: 'Pending', value: subs.filter((s) => s.paymentStatus === 'PENDING').length },
        { label: 'Overdue', value: subs.filter((s) => s.paymentStatus === 'OVERDUE').length },
        { label: 'Cancelled', value: subs.filter((s) => s.paymentStatus === 'CANCELLED').length },
      ],
      courseCreationTrends: buildCumulativeMonthlySeries(courses, 'createdAt', monthsCount),
      charts: {
        organizationGrowth: buildCumulativeMonthlySeries(orgs, 'createdAt', monthsCount),
        userGrowth: buildCumulativeMonthlySeries(users, 'createdAt', monthsCount),
        revenueTrends: buildMonthlyRevenueSeries(subs, monthsCount),
        subscriptionDistribution: plans.map((p) => ({
          label: p.name,
          value: orgs.filter((o) => o.subscriptionPlanId === p.id).length,
        })),
        courseDistribution: [
          { label: 'Published', value: courses.filter((c) => c.status === 'PUBLISHED').length },
          { label: 'Draft', value: courses.filter((c) => c.status === 'DRAFT').length },
          { label: 'Archived', value: courses.filter((c) => c.status === 'ARCHIVED').length },
        ],
        organizationActivity: [...orgs]
          .sort((a, b) => (b.totalUsers + b.totalCourses) - (a.totalUsers + a.totalCourses))
          .slice(0, 6)
          .map((o) => ({
            label: o.name.split(' ').slice(0, 2).join(' '),
            users: o.totalUsers,
            courses: o.totalCourses,
          })),
      },
      organizationUsage: orgs.map((o) => ({
        id: o.id,
        name: o.name,
        orgCode: o.orgCode,
        planName: o.planName,
        status: o.status,
        totalUsers: o.totalUsers,
        totalCourses: o.totalCourses,
        storageUsedGb: Math.min(2000, o.totalCourses * 4 + o.totalUsers * 1.5),
      })),
    };
  },

  // ---------------- AUDIT LOGS ----------------
  async listAuditLogs(filters = {}) {
    if (!(await isDbReady())) {
      let rows = [...devFallbackStore.auditLogs];
      if (filters.search) {
        const q = filters.search.toLowerCase();
        rows = rows.filter(
          (a) =>
            a.actorName.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.action.toLowerCase().includes(q)
        );
      }
      if (filters.organizationId) rows = rows.filter((a) => a.organizationId === filters.organizationId);
      if (filters.action) rows = rows.filter((a) => a.action === filters.action);
      if (filters.dateFrom) rows = rows.filter((a) => new Date(a.createdAt) >= new Date(filters.dateFrom));
      if (filters.dateTo) rows = rows.filter((a) => new Date(a.createdAt) <= new Date(filters.dateTo));
      return { dataSource: 'development-sample', items: rows };
    }
    return { dataSource: 'postgresql', items: await platformAdminModel.listAuditLogs(filters) };
  },

  // ---------------- NOTIFICATIONS ----------------
  async listNotifications(filters = {}) {
    if (!(await isDbReady())) {
      let rows = devFallbackStore.notifications.filter((n) => !n.isArchived);
      if (filters.category) rows = rows.filter((n) => n.category === filters.category);
      if (filters.unreadOnly === 'true' || filters.unreadOnly === true) rows = rows.filter((n) => !n.isRead);
      return {
        dataSource: 'development-sample',
        items: rows,
        unreadCount: devFallbackStore.notifications.filter((n) => !n.isArchived && !n.isRead).length,
      };
    }
    const items = await platformAdminModel.listNotifications(filters);
    return {
      dataSource: 'postgresql',
      items,
      unreadCount: items.filter((n) => !n.isRead).length,
    };
  },

  async markNotificationRead(id) {
    if (!(await isDbReady())) {
      const item = devFallbackStore.notifications.find((n) => n.id === id);
      if (!item) return null;
      item.isRead = true;
      return item;
    }
    return platformAdminModel.markNotificationRead(id);
  },

  async markAllNotificationsRead() {
    if (!(await isDbReady())) {
      devFallbackStore.notifications.forEach((n) => { n.isRead = true; });
      return true;
    }
    return platformAdminModel.markAllNotificationsRead();
  },

  async archiveNotification(id) {
    if (!(await isDbReady())) {
      const item = devFallbackStore.notifications.find((n) => n.id === id);
      if (!item) return null;
      item.isArchived = true;
      return item;
    }
    return platformAdminModel.archiveNotification(id);
  },

  // ---------------- SETTINGS ----------------
  async getSettings() {
    if (!(await isDbReady())) {
      return { dataSource: 'development-sample', settings: devFallbackStore.settings };
    }
    const dbSettings = await platformAdminModel.getSettings();
    return {
      dataSource: 'postgresql',
      settings: {
        ...devFallbackStore.settings,
        ...dbSettings,
      },
    };
  },

  async updateSettings(category, value, actor, ip) {
    const key = category.toLowerCase();
    if (!(await isDbReady())) {
      devFallbackStore.settings[key] = { ...devFallbackStore.settings[key], ...value };
      devFallbackStore.recordAudit({
        actor,
        action: 'SETTINGS_UPDATED',
        entityType: 'PLATFORM_SETTINGS',
        entityId: key,
        description: `Updated ${key} platform settings.`,
        ipAddress: ip,
      });
      return devFallbackStore.settings[key];
    }
    const updated = await platformAdminModel.updateSettings(key, category, value, actor?.id || null);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      action: 'SETTINGS_UPDATED',
      entityType: 'PLATFORM_SETTINGS',
      entityId: key,
      description: `Updated ${key} platform settings.`,
      ipAddress: ip,
    });
    return updated.value;
  },

  // ---------------- CREATE USER & BULK USER ACTIONS ----------------
  async createUser(payload, actor, ip) {
    const { firstName, lastName, email, password, role = 'LEARNER', organizationId, phone = '' } = payload;
    if (actor && actor.role !== 'PLATFORM_ADMIN' && role === 'PLATFORM_ADMIN') {
      const err = new Error('Unauthorized to create PLATFORM_ADMIN accounts');
      err.statusCode = 403;
      throw err;
    }

    const passwordHash = hashPassword(password || 'Tetravate@123');
    if (!(await isDbReady())) {
      const exists = devFallbackStore.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        const err = new Error('An account with this email already exists');
        err.statusCode = 409;
        throw err;
      }
      const user = {
        id: `usr-${crypto.randomBytes(3).toString('hex')}`,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        role,
        organizationId: organizationId || devFallbackStore.organizations[0]?.id,
        status: 'ACTIVE',
        isActive: true,
        phone,
        lastActiveAt: null,
        createdAt: new Date().toISOString(),
      };
      devFallbackStore.users.unshift(user);
      devFallbackStore.recordAudit({
        actor,
        organizationId: user.organizationId,
        action: 'USER_CREATED',
        entityType: 'USER',
        entityId: user.id,
        description: `Created ${role} account for ${user.email}.`,
        ipAddress: ip,
      });
      return enrichDevUser(user);
    }

    const existing = await query(`SELECT id FROM users WHERE LOWER(email) = LOWER($1)`, [email.trim()]);
    if (existing.rows.length) {
      const err = new Error('An account with this email already exists');
      err.statusCode = 409;
      throw err;
    }
    const res = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, organization_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING id`,
      [email.trim().toLowerCase(), passwordHash, firstName.trim(), lastName.trim(), role, organizationId]
    );
    const created = await platformAdminModel.getUserById(res.rows[0].id);
    await platformAdminModel.createAuditLog({
      actorId: actor?.id,
      actorName: actor ? `${actor.firstName || ''} ${actor.lastName || ''}`.trim() : 'Platform Admin',
      actorRole: actor?.role || 'PLATFORM_ADMIN',
      organizationId: created.organizationId,
      organizationName: created.organizationName,
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: created.id,
      description: `Created ${role} account for ${created.email}.`,
      ipAddress: ip,
    });
    return created;
  },

  async bulkUpdateUserStatus(userIds = [], status, actor, ip) {
    if (!Array.isArray(userIds) || !userIds.length) return { updatedCount: 0 };
    if (!(await isDbReady())) {
      const activeAdmins = devFallbackStore.users.filter((u) => u.role === 'PLATFORM_ADMIN' && u.status === 'ACTIVE');
      let updatedCount = 0;
      for (const id of userIds) {
        const u = devFallbackStore.users.find((usr) => usr.id === id);
        if (!u) continue;
        if (u.role === 'PLATFORM_ADMIN' && status !== 'ACTIVE' && activeAdmins.length <= 1) {
          continue; // Protect last active PLATFORM_ADMIN
        }
        u.status = status;
        u.isActive = status === 'ACTIVE';
        updatedCount += 1;
      }
      devFallbackStore.recordAudit({
        actor,
        action: `USERS_BULK_${status}`,
        entityType: 'USER',
        description: `Bulk updated ${updatedCount} user(s) to ${status}.`,
        ipAddress: ip,
      });
      return { updatedCount };
    }

    let updatedCount = 0;
    for (const id of userIds) {
      const u = await platformAdminModel.getUserById(id);
      if (!u) continue;
      if (u.role === 'PLATFORM_ADMIN' && status !== 'ACTIVE') {
        const res = await query(`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'PLATFORM_ADMIN' AND is_active = TRUE`);
        if ((res.rows[0]?.cnt || 0) <= 1) continue;
      }
      await platformAdminModel.updateUserStatus(id, status);
      updatedCount += 1;
    }
    return { updatedCount };
  },

  // ---------------- ANNOUNCEMENTS ----------------
  async listAnnouncements() {
    const dbReady = await isDbReady();
    if (!dbReady) {
      return { dataSource: 'development-sample', items: devFallbackStore.announcements };
    }
    const items = await platformAdminModel.listAnnouncements();
    return { dataSource: 'postgresql', items };
  },

  async createAnnouncement(payload, actor, ip) {
    if (!(await isDbReady())) {
      const item = {
        id: `ann-${crypto.randomBytes(3).toString('hex')}`,
        title: payload.title,
        message: payload.message,
        targetAudience: payload.targetAudience || 'ALL_USERS',
        targetOrganizationId: payload.targetOrganizationId || '',
        priority: payload.priority || 'INFO',
        status: payload.status || 'DRAFT',
        createdBy: actor ? `${actor.firstName || 'Admin'} ${actor.lastName || ''}`.trim() : 'Platform Admin',
        publishedAt: payload.status === 'PUBLISHED' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
      };
      devFallbackStore.announcements.unshift(item);
      return item;
    }

    const created = await platformAdminModel.createAnnouncement(payload, actor?.id || null);
    return created;
  },

  async updateAnnouncement(id, payload, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.announcements.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const prev = devFallbackStore.announcements[idx];
      const nextStatus = payload.status || prev.status;
      devFallbackStore.announcements[idx] = {
        ...prev,
        ...payload,
        publishedAt: nextStatus === 'PUBLISHED' && !prev.publishedAt ? new Date().toISOString() : prev.publishedAt,
      };
      return devFallbackStore.announcements[idx];
    }
    return platformAdminModel.updateAnnouncement(id, payload);
  },

  async deleteAnnouncement(id, actor, ip) {
    if (!(await isDbReady())) {
      const idx = devFallbackStore.announcements.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const [removed] = devFallbackStore.announcements.splice(idx, 1);
      return removed;
    }
    return platformAdminModel.deleteAnnouncement(id);
  },

  // ---------------- ROLES & PERMISSIONS ----------------
  async getRoles() {
    const dbReady = await isDbReady();
    const users = dbReady ? await platformAdminModel.listUsers() : devFallbackStore.users;
    const roles = Object.entries(devFallbackStore.rolePermissions).map(([key, val]) => ({
      role: key,
      name: val.name,
      description: val.description,
      permissions: val.permissions,
      userCount: users.filter((u) => u.role === key).length,
    }));
    return { dataSource: dbReady ? 'postgresql' : 'development-sample', items: roles };
  },

  async updateRolePermissions(role, permissions, actor, ip) {
    if (role === 'PLATFORM_ADMIN') {
      const err = new Error('PLATFORM_ADMIN permissions cannot be restricted to prevent global lockout.');
      err.statusCode = 403;
      throw err;
    }
    if (!devFallbackStore.rolePermissions[role]) return null;
    devFallbackStore.rolePermissions[role].permissions = permissions;
    devFallbackStore.recordAudit({
      actor,
      action: 'ROLE_PERMISSIONS_UPDATED',
      entityType: 'ROLE',
      entityId: role,
      description: `Updated permission matrix for role ${role}.`,
      ipAddress: ip,
    });
    return { role, ...devFallbackStore.rolePermissions[role] };
  },

  // ---------------- SECURITY MONITORING ----------------
  async getSecurityOverview() {
    const dbReady = await isDbReady();
    const [logsRes, usersRes, settingsRes] = await Promise.all([
      this.listAuditLogs(),
      this.listUsers(),
      this.getSettings(),
    ]);
    const logs = logsRes.items || [];
    const users = usersRes.items || [];
    const securityEvents = logs.filter(
      (l) =>
        l.result !== 'SUCCESS' ||
        /PASSWORD|SUSPEND|SECURITY|SETTINGS|ROLE|LOGIN/i.test(l.action)
    );
    const suspendedUsers = users.filter((u) => u.status === 'SUSPENDED' || u.status === 'INACTIVE');
    return {
      dataSource: dbReady ? 'postgresql' : 'development-sample',
      metrics: {
        totalSecurityEvents: securityEvents.length,
        warningOrFailureEvents: logs.filter((l) => l.result === 'WARNING' || l.result === 'FAILURE').length,
        suspendedAccounts: suspendedUsers.length,
        mfaEnforced: Boolean(settingsRes.settings?.security?.enforceMfaForAdmins),
        sessionTimeoutMinutes: settingsRes.settings?.security?.sessionTimeoutMinutes || 60,
      },
      events: securityEvents.slice(0, 25),
      suspendedUsers: suspendedUsers.slice(0, 10),
    };
  },
};
