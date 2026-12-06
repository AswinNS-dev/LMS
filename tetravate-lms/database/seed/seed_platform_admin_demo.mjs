/**
 * TETRAVATE LMS - Idempotent Platform Admin Synthetic Demo Seed
 *
 * Seeds realistic multi-tenant synthetic data into:
 *   1. PostgreSQL / Supabase (if DATABASE_URL / DIRECT_URL is reachable)
 *   2. SQLite Demo DB 2 (backend/data/tetravate_demo_replica.db)
 *
 * Usage:
 *   node database/seed/seed_platform_admin_demo.mjs
 *   node database/seed/seed_platform_admin_demo.mjs --reset   (removes only DEMO-ORG-* demo records)
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { getSqliteDb } from '../../backend/config/sqliteDb.js';
import { hashPassword } from '../../backend/utils/auth.js';
import { sslFor } from '../../backend/config/ssl.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const requireFromBackend = createRequire(join(root, 'backend', 'package.json'));
const { Client } = requireFromBackend('pg');

function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = { ...loadEnvFile(join(root, 'backend', '.env')), ...process.env };
const isReset = process.argv.includes('--reset');

const now = Date.now();
const DAY = 86400000;
const daysAgo = (d) => new Date(now - d * DAY).toISOString();
const daysAhead = (d) => new Date(now + d * DAY).toISOString();

const DEMO_PASSWORD_HASH = hashPassword('DemoPass@2026');

const PLANS = [
  { id: 'd1000000-0000-0000-0000-000000000001', name: 'Free', slug: 'free', description: 'Starter sandbox for small pilot teams evaluating TETRAVATE LMS.', price: 0, billingCycle: 'MONTHLY', maxUsers: 25, maxCourses: 5, storageLimitGb: 5, features: ['Core Course Player', 'Basic Analytics', 'Community Support'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000002', name: 'Basic', slug: 'basic', description: 'Essential LMS capabilities for growing academies and training teams.', price: 99, billingCycle: 'MONTHLY', maxUsers: 100, maxCourses: 25, storageLimitGb: 50, features: ['Custom Branding', 'Course Analytics', 'Email Support', 'CSV Exports'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000003', name: 'Professional', slug: 'professional', description: 'Scalable multi-instructor workflows, assessments, and automated reporting.', price: 299, billingCycle: 'MONTHLY', maxUsers: 500, maxCourses: 150, storageLimitGb: 250, features: ['Custom Branding', 'Advanced Analytics', 'SSO Ready', 'Priority Support', 'API Access'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000004', name: 'Enterprise', slug: 'enterprise', description: 'Dedicated enterprise tenant controls, unlimited scale, and SLA-backed support.', price: 899, billingCycle: 'MONTHLY', maxUsers: 5000, maxCourses: 1000, storageLimitGb: 2000, features: ['White-Label Domain', 'SAML SSO', 'Dedicated Account Manager', 'Audit Trail API', '99.99% SLA'], status: 'ACTIVE' },
];

const ORGANIZATIONS = [
  { id: 'd0000000-0000-0000-0000-000000000001', orgCode: 'DEMO-ORG-01', name: 'Horizon Tech Academy', slug: 'horizon-tech-academy-demo', domain: 'horizon.tetravate.edu', contactPerson: 'Elena Rostova', contactEmail: 'elena.rostova@horizontech.io', country: 'United States', state: 'California', city: 'San Francisco', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 165 },
  { id: 'd0000000-0000-0000-0000-000000000002', orgCode: 'DEMO-ORG-02', name: 'MedCore Clinical Institute', slug: 'medcore-clinical-demo', domain: 'medcore.tetravate.edu', contactPerson: 'Dr. Marcus Vance', contactEmail: 'm.vance@medcore.org', country: 'United States', state: 'Massachusetts', city: 'Boston', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 145 },
  { id: 'd0000000-0000-0000-0000-000000000003', orgCode: 'DEMO-ORG-03', name: 'Apex Global Learning', slug: 'apex-global-demo', domain: 'apex.tetravate.edu', contactPerson: 'Priya Nair', contactEmail: 'priya@apexglobal.com', country: 'United Kingdom', state: 'London', city: 'London', status: 'ACTIVE', planSlug: 'professional', daysAgo: 120 },
  { id: 'd0000000-0000-0000-0000-000000000004', orgCode: 'DEMO-ORG-04', name: 'Nova Fintech University', slug: 'nova-fintech-demo', domain: 'nova.tetravate.edu', contactPerson: 'Daniel Kim', contactEmail: 'dkim@novafintech.co', country: 'United States', state: 'New York', city: 'New York', status: 'ACTIVE', planSlug: 'professional', daysAgo: 98 },
  { id: 'd0000000-0000-0000-0000-000000000005', orgCode: 'DEMO-ORG-05', name: 'Veridian Health Systems', slug: 'veridian-health-demo', domain: 'veridian.tetravate.edu', contactPerson: 'Hannah Abbott', contactEmail: 'habbott@veridianhealth.net', country: 'United States', state: 'Illinois', city: 'Chicago', status: 'SUSPENDED', planSlug: 'basic', daysAgo: 82 },
  { id: 'd0000000-0000-0000-0000-000000000006', orgCode: 'DEMO-ORG-06', name: 'Quantum Engineering Hub', slug: 'quantum-engineering-demo', domain: 'quantum.tetravate.edu', contactPerson: 'Lukas Weber', contactEmail: 'l.weber@quantumhub.de', country: 'Germany', state: 'Bavaria', city: 'Munich', status: 'PENDING', planSlug: 'professional', daysAgo: 6 },
  { id: 'd0000000-0000-0000-0000-000000000007', orgCode: 'DEMO-ORG-07', name: 'Stellar Retail Academy', slug: 'stellar-retail-demo', domain: 'stellar.tetravate.edu', contactPerson: 'Sofia Martinez', contactEmail: 'sofia@stellarretail.com', country: 'United States', state: 'Texas', city: 'Austin', status: 'ACTIVE', planSlug: 'basic', daysAgo: 55 },
  { id: 'd0000000-0000-0000-0000-000000000008', orgCode: 'DEMO-ORG-08', name: 'Atlas Logistics School', slug: 'atlas-logistics-demo', domain: 'atlas.tetravate.edu', contactPerson: 'Omar Farooq', contactEmail: 'omar@atlaslogistics.ae', country: 'UAE', state: 'Dubai', city: 'Dubai', status: 'INACTIVE', planSlug: 'free', daysAgo: 155 },
  { id: 'd0000000-0000-0000-0000-000000000009', orgCode: 'DEMO-ORG-09', name: 'Meridian Energy College', slug: 'meridian-energy-demo', domain: 'meridian.tetravate.edu', contactPerson: 'Claire Dubois', contactEmail: 'cdubois@meridianenergy.fr', country: 'France', state: 'Paris', city: 'Paris', status: 'ACTIVE', planSlug: 'professional', daysAgo: 38 },
  { id: 'd0000000-0000-0000-0000-000000000010', orgCode: 'DEMO-ORG-10', name: 'Pacific BioLabs Training', slug: 'pacific-biolabs-demo', domain: 'biolabs.tetravate.edu', contactPerson: 'Kenji Sato', contactEmail: 'ksato@pacificbiolabs.jp', country: 'Japan', state: 'Tokyo', city: 'Tokyo', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 18 },
];

const FIRST_NAMES = ['Aarav', 'Maya', 'Julian', 'Clara', 'Devon', 'Oliver', 'Chloe', 'Ethan', 'Sophia', 'Liam', 'Noah', 'Ava', 'Lucas', 'Isabella', 'Mason', 'Amelia', 'Logan', 'Harper', 'Elijah', 'Evelyn'];
const LAST_NAMES = ['Patel', 'Lin', 'Mercer', 'Oswald', 'Brooks', 'Grant', 'Bennett', 'Hunt', 'Chen', 'Nair', 'Singh', 'Kowalski', 'Tanaka', 'Garcia', 'Miller', 'Taylor', 'Anderson', 'Thomas', 'Moore', 'Martin'];

function buildUsers() {
  const list = [];
  let seq = 1;
  const nextId = () => `d2000000-0000-0000-0000-${String(seq++).padStart(12, '0')}`;

  // 10 Org Admins
  ORGANIZATIONS.forEach((org, i) => {
    const [first, ...rest] = org.contactPerson.replace(/^Dr\.\s+/, '').split(' ');
    list.push({
      id: nextId(),
      email: org.contactEmail,
      firstName: first,
      lastName: rest.join(' ') || 'Admin',
      role: 'ORG_ADMIN',
      organizationId: org.id,
      status: org.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
      isActive: org.status !== 'SUSPENDED' && org.status !== 'INACTIVE',
      createdAt: daysAgo(org.daysAgo),
      lastActiveAt: daysAgo(i % 4),
    });
  });

  // 18 Instructors
  for (let i = 0; i < 18; i++) {
    const org = ORGANIZATIONS[i % ORGANIZATIONS.length];
    const fn = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 5) % LAST_NAMES.length];
    list.push({
      id: nextId(),
      email: `instructor.${i + 1}@${org.slug}.demo`,
      firstName: fn,
      lastName: ln,
      role: 'INSTRUCTOR',
      organizationId: org.id,
      status: i === 16 ? 'INACTIVE' : 'ACTIVE',
      isActive: i !== 16,
      createdAt: daysAgo(Math.max(3, org.daysAgo - (i % 15))),
      lastActiveAt: daysAgo(i % 7),
    });
  }

  // 77 Learners across 6 months
  for (let i = 0; i < 77; i++) {
    const org = ORGANIZATIONS[i % ORGANIZATIONS.length];
    const fn = FIRST_NAMES[(i * 7 + 1) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 11 + 2) % LAST_NAMES.length];
    const status = i % 19 === 0 ? 'SUSPENDED' : i % 13 === 0 ? 'INACTIVE' : 'ACTIVE';
    list.push({
      id: nextId(),
      email: `learner.${i + 1}@${org.slug}.demo`,
      firstName: fn,
      lastName: ln,
      role: 'LEARNER',
      organizationId: org.id,
      status,
      isActive: status === 'ACTIVE',
      createdAt: daysAgo(Math.max(1, Math.min(160, (i * 2) % 160))),
      lastActiveAt: status === 'ACTIVE' ? daysAgo(i % 10) : daysAgo(35 + (i % 20)),
    });
  }
  return list;
}

const COURSE_TITLES = [
  ['Distributed Cloud Architecture & Kubernetes', 'Cloud Engineering', 'Advanced'],
  ['Zero-Trust Identity & API Security', 'Cybersecurity', 'Intermediate'],
  ['HIPAA & Clinical Data Governance', 'Healthcare Compliance', 'Beginner'],
  ['AI Diagnostics in Radiology Workflows', 'Medical Informatics', 'Advanced'],
  ['Executive Agile Transformation', 'Leadership', 'Intermediate'],
  ['Real-Time Payment Rails & ISO 20022', 'Fintech', 'Intermediate'],
  ['Omnichannel Customer Experience Excellence', 'Retail Operations', 'Beginner'],
  ['Supply Chain Safety & Fleet Compliance', 'Logistics', 'Beginner'],
  ['Grid Modernization & Renewable Storage', 'Energy Systems', 'Intermediate'],
  ['GMP Bioprocessing & Lab Quality', 'Life Sciences', 'Intermediate'],
  ['Site Reliability Engineering Bootcamp', 'Cloud Engineering', 'Advanced'],
  ['SOC 2 Type II Readiness & Controls', 'Cybersecurity', 'Intermediate'],
  ['Patient Triage & EHR Usability', 'Healthcare Compliance', 'Beginner'],
  ['Quantitative Risk Modeling in Python', 'Fintech', 'Advanced'],
  ['Store Operations & Loss Prevention', 'Retail Operations', 'Beginner'],
  ['Cold-Chain Warehouse Automation', 'Logistics', 'Intermediate'],
  ['Offshore Wind Turbine Telemetry', 'Energy Systems', 'Advanced'],
  ['CRISPR Assay Validation Fundamentals', 'Life Sciences', 'Advanced'],
  ['Enterprise Product Strategy', 'Leadership', 'Intermediate'],
  ['Terraform Multi-Region Infrastructure', 'Cloud Engineering', 'Advanced'],
  ['Clinical Trial Data Integrity', 'Medical Informatics', 'Intermediate'],
  ['Anti-Money Laundering & KYC Systems', 'Fintech', 'Intermediate'],
  ['Modern DevSecOps Pipelines', 'Cybersecurity', 'Advanced'],
  ['Lean Operations Management', 'Leadership', 'Beginner'],
];

function buildCourses(users) {
  const instructors = users.filter((u) => u.role === 'INSTRUCTOR');
  return COURSE_TITLES.map(([title, category, level], i) => {
    const org = ORGANIZATIONS[i % ORGANIZATIONS.length];
    const inst = instructors.find((u) => u.organizationId === org.id) || instructors[0];
    const status = i % 7 === 0 ? 'ARCHIVED' : i % 5 === 0 ? 'DRAFT' : 'PUBLISHED';
    return {
      id: `d3000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
      courseCode: `CRS-${101 + i}`,
      title,
      description: `Enterprise curriculum covering ${title.toLowerCase()} for ${org.name}.`,
      category,
      duration: `${3 + (i % 6)} Weeks`,
      level,
      status,
      organizationId: org.id,
      instructorId: inst.id,
      isFlagged: i === 5 || i === 13 ? 1 : 0,
      flagReason: i === 5 || i === 13 ? 'Pending 2026 regulatory citation verification.' : null,
      createdAt: daysAgo(Math.max(2, org.daysAgo - (i % 12))),
    };
  });
}

function buildEnrollments(users, courses) {
  const learners = users.filter((u) => u.role === 'LEARNER');
  const rows = [];
  let seq = 1;
  for (let i = 0; i < 120; i++) {
    const course = courses[i % courses.length];
    const orgLearners = learners.filter((l) => l.organizationId === course.organizationId);
    const learner = orgLearners[i % Math.max(1, orgLearners.length)] || learners[i % learners.length];
    const key = `${learner.id}:${course.id}`;
    if (rows.some((r) => `${r.userId}:${r.courseId}` === key)) continue;
    rows.push({
      id: `d4000000-0000-0000-0000-${String(seq++).padStart(12, '0')}`,
      userId: learner.id,
      courseId: course.id,
      organizationId: course.organizationId,
      progress: (i * 17) % 101,
      status: 'ACTIVE',
      enrolledAt: daysAgo(Math.max(1, (i * 3) % 120)),
    });
  }
  return rows;
}

function buildSubscriptions() {
  const statusMap = ['ACTIVE', 'ACTIVE', 'EXPIRING', 'EXPIRING', 'SUSPENDED', 'ACTIVE', 'ACTIVE', 'EXPIRED', 'ACTIVE', 'ACTIVE'];
  const payMap = ['PAID', 'PAID', 'PAID', 'PENDING', 'OVERDUE', 'PAID', 'PAID', 'CANCELLED', 'PAID', 'PAID'];
  return ORGANIZATIONS.map((org, i) => {
    const plan = PLANS.find((p) => p.slug === org.planSlug) || PLANS[1];
    const yearly = i % 3 === 0;
    return {
      id: `d5000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
      organizationId: org.id,
      planSlug: plan.slug,
      planId: plan.id,
      startDate: daysAgo(org.daysAgo),
      expiryDate: statusMap[i] === 'EXPIRED' ? daysAgo(20) : statusMap[i] === 'EXPIRING' ? daysAhead(5) : daysAhead(120),
      billingCycle: yearly ? 'YEARLY' : 'MONTHLY',
      amount: yearly ? plan.price * 10 : plan.price,
      paymentStatus: payMap[i],
      status: statusMap[i],
      autoRenew: statusMap[i] === 'ACTIVE',
      notes: 'Synthetic demo subscription record.',
    };
  });
}

function buildAuditLogs(users) {
  const admin = users[0];
  const actions = [
    ['ORGANIZATION_CREATED', 'ORGANIZATION', 'SUCCESS', 'Onboarded tenant organization workspace.'],
    ['SUBSCRIPTION_ASSIGNED', 'SUBSCRIPTION', 'SUCCESS', 'Assigned SaaS subscription plan and entitlements.'],
    ['USER_ACTIVATED', 'USER', 'SUCCESS', 'Activated organization administrator account.'],
    ['COURSE_PUBLISHED', 'COURSE', 'SUCCESS', 'Published new enterprise compliance curriculum.'],
    ['COURSE_FLAGGED', 'COURSE', 'WARNING', 'Flagged course for regulatory citation verification.'],
    ['ORGANIZATION_SUSPENDED', 'ORGANIZATION', 'WARNING', 'Suspended tenant due to overdue billing notice.'],
    ['SETTINGS_UPDATED', 'PLATFORM_SETTINGS', 'SUCCESS', 'Updated global password policy and MFA enforcement.'],
    ['PAYMENT_FAILED', 'SUBSCRIPTION', 'FAILURE', 'Automated renewal invoice payment failed.'],
  ];
  const rows = [];
  for (let i = 0; i < 40; i++) {
    const org = ORGANIZATIONS[i % ORGANIZATIONS.length];
    const [action, entityType, result, desc] = actions[i % actions.length];
    rows.push({
      id: `d6000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
      actorId: admin.id,
      actorName: 'Aarav Mehta',
      actorRole: 'PLATFORM_ADMIN',
      organizationId: org.id,
      organizationName: org.name,
      action,
      entityType,
      entityId: org.id,
      description: `${desc} (${org.name}) [Demo]`,
      ipAddress: `10.24.${10 + (i % 40)}.${20 + i}`,
      result,
      createdAt: daysAgo(Math.max(0, (i * 4) % 160)),
    });
  }
  return rows;
}

const NOTIFICATIONS = [
  { id: 'd7000000-0000-0000-0000-000000000001', category: 'ORGANIZATION_REGISTRATION', title: 'New Organization Pending Approval', message: 'Quantum Engineering Hub registered and is awaiting activation.', severity: 'INFO', isRead: 0, url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000006', daysAgo: 1 },
  { id: 'd7000000-0000-0000-0000-000000000002', category: 'SUBSCRIPTION_EXPIRY', title: 'Subscription Expiring in 5 Days', message: 'Nova Fintech University (Professional) expires in 5 days.', severity: 'WARNING', isRead: 0, url: '/platform-admin/subscriptions', daysAgo: 1 },
  { id: 'd7000000-0000-0000-0000-000000000003', category: 'PLATFORM_ALERTS', title: 'Course Flagged for Compliance Review', message: 'Real-Time Payment Rails & ISO 20022 was flagged for 2026 citation review.', severity: 'WARNING', isRead: 0, url: '/platform-admin/courses/d3000000-0000-0000-0000-000000000006', daysAgo: 2 },
  { id: 'd7000000-0000-0000-0000-000000000004', category: 'SUBSCRIPTION_EXPIRY', title: 'Subscription Expiring Soon', message: 'Apex Global Learning is scheduled for renewal in 5 days.', severity: 'INFO', isRead: 1, url: '/platform-admin/subscriptions', daysAgo: 3 },
  { id: 'd7000000-0000-0000-0000-000000000005', category: 'NEW_USER_REGISTRATION', title: 'New Organization Onboarded', message: 'Pacific BioLabs Training completed Enterprise workspace setup.', severity: 'SUCCESS', isRead: 0, url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000010', daysAgo: 4 },
  { id: 'd7000000-0000-0000-0000-000000000006', category: 'ADMINISTRATIVE_ACTIVITIES', title: 'Tenant Suspended: Veridian Health Systems', message: 'Veridian Health Systems suspended due to overdue invoice.', severity: 'ERROR', isRead: 1, url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000005', daysAgo: 8 },
  { id: 'd7000000-0000-0000-0000-000000000007', category: 'NEW_USER_REGISTRATION', title: 'Instructor Cohort Added', message: '3 new instructors onboarded at Meridian Energy College.', severity: 'SUCCESS', isRead: 1, url: '/platform-admin/users', daysAgo: 10 },
  { id: 'd7000000-0000-0000-0000-000000000008', category: 'PLATFORM_ALERTS', title: 'Security Policy Updated', message: 'Admin MFA enforcement verified across active tenants.', severity: 'INFO', isRead: 1, url: '/platform-admin/settings', daysAgo: 14 },
];

function seedSqlite(users, courses, enrollments, subscriptions, auditLogs) {
  const db = getSqliteDb(2);
  if (isReset) {
    db.prepare(`DELETE FROM organizations WHERE org_code LIKE 'DEMO-ORG-%'`).run();
    db.prepare(`DELETE FROM notifications WHERE id LIKE 'd7000000-%'`).run();
    db.prepare(`DELETE FROM audit_logs WHERE id LIKE 'd6000000-%'`).run();
    console.log('SQLite Demo DB 2: demo records removed.');
    return;
  }

  const insPlan = db.prepare(`INSERT OR IGNORE INTO subscription_plans (id, name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (const p of PLANS) {
    insPlan.run(p.id, p.name, p.slug, p.description, p.price, p.billingCycle, p.maxUsers, p.maxCourses, p.storageLimitGb, JSON.stringify(p.features), p.status);
  }
  const planRows = db.prepare(`SELECT id, slug FROM subscription_plans`).all();
  const planIdBySlug = Object.fromEntries(planRows.map((r) => [r.slug, r.id]));

  const insOrg = db.prepare(`INSERT OR IGNORE INTO organizations (id, org_code, name, slug, domain, contact_person, contact_email, country, state, city, status, is_active, subscription_plan_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const o of ORGANIZATIONS) {
    const resolvedPlanId = planIdBySlug[o.planSlug] || planRows[0]?.id || null;
    insOrg.run(o.id, o.orgCode, o.name, o.slug, o.domain, o.contactPerson, o.contactEmail, o.country, o.state, o.city, o.status, o.status === 'ACTIVE' ? 1 : 0, resolvedPlanId, daysAgo(o.daysAgo), daysAgo(o.daysAgo));
  }

  const insUser = db.prepare(`INSERT OR IGNORE INTO users (id, email, password_hash, first_name, last_name, role, organization_id, status, is_active, last_active_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const u of users) {
    insUser.run(u.id, u.email, DEMO_PASSWORD_HASH, u.firstName, u.lastName, u.role, u.organizationId, u.status, u.isActive ? 1 : 0, u.lastActiveAt, u.createdAt, u.createdAt);
  }

  const insCourse = db.prepare(`INSERT OR IGNORE INTO courses (id, course_code, title, description, category, duration, level, status, is_flagged, flag_reason, organization_id, instructor_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const c of courses) {
    insCourse.run(c.id, c.courseCode, c.title, c.description, c.category, c.duration, c.level, c.status, c.isFlagged, c.flagReason, c.organizationId, c.instructorId, c.createdAt, c.createdAt);
  }

  const insEnroll = db.prepare(`INSERT OR IGNORE INTO enrollments (id, user_id, course_id, organization_id, progress, enrolled_at) VALUES (?,?,?,?,?,?)`);
  for (const e of enrollments) {
    insEnroll.run(e.id, e.userId, e.courseId, e.organizationId, e.progress, e.enrolledAt);
  }

  const insSub = db.prepare(`INSERT OR IGNORE INTO subscriptions (id, organization_id, plan_id, start_date, expiry_date, billing_cycle, amount, payment_status, status, auto_renew, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (const s of subscriptions) {
    const resolvedPlanId = planIdBySlug[s.planSlug] || planRows[0]?.id || s.planId;
    insSub.run(s.id, s.organizationId, resolvedPlanId, s.startDate, s.expiryDate, s.billingCycle, s.amount, s.paymentStatus, s.status, s.autoRenew ? 1 : 0, s.notes);
  }

  const insLog = db.prepare(`INSERT OR IGNORE INTO audit_logs (id, actor_id, actor_name, actor_role, organization_id, organization_name, action, entity_type, entity_id, description, ip_address, result, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const l of auditLogs) {
    insLog.run(l.id, l.actorId, l.actorName, l.actorRole, l.organizationId, l.organizationName, l.action, l.entityType, l.entityId, l.description, l.ipAddress, l.result, l.createdAt);
  }

  const insNotif = db.prepare(`INSERT OR IGNORE INTO notifications (id, category, title, message, severity, is_read, is_archived, action_url, created_at) VALUES (?,?,?,?,?,?,0,?,?)`);
  for (const n of NOTIFICATIONS) {
    insNotif.run(n.id, n.category, n.title, n.message, n.severity, n.isRead, n.url, daysAgo(n.daysAgo));
  }

  console.log(`SQLite Demo DB 2 seeded: ${ORGANIZATIONS.length} orgs, ${users.length} users, ${courses.length} courses, ${enrollments.length} enrollments, ${subscriptions.length} subs, ${auditLogs.length} audit logs, ${NOTIFICATIONS.length} notifications.`);
}

async function seedPostgres(users, courses, enrollments, subscriptions, auditLogs) {
  const connStr = env.DIRECT_URL || env.DATABASE_URL;
  if (!connStr || connStr.includes('<project-ref>')) {
    console.log('PostgreSQL/Supabase URL not configured for remote seed; skipped.');
    return;
  }

  const client = new Client({
    connectionString: connStr,
    ssl: sslFor(connStr),
    connectionTimeoutMillis: 4000,
  });

  try {
    await client.connect();
  } catch (err) {
    console.log(`PostgreSQL/Supabase unreachable (${err.message}); skipped.`);
    return;
  }

  try {
    if (isReset) {
      await client.query(`DELETE FROM organizations WHERE org_code LIKE 'DEMO-ORG-%'`);
      await client.query(`DELETE FROM notifications WHERE id::text LIKE 'd7000000-%'`);
      await client.query(`DELETE FROM audit_logs WHERE id::text LIKE 'd6000000-%'`);
      console.log('PostgreSQL/Supabase: demo records removed.');
      return;
    }

    for (const p of PLANS) {
      await client.query(
        `INSERT INTO subscription_plans (id, name, slug, description, price, billing_cycle, max_users, max_courses, storage_limit_gb, features, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (slug) DO NOTHING`,
        [p.id, p.name, p.slug, p.description, p.price, p.billingCycle, p.maxUsers, p.maxCourses, p.storageLimitGb, JSON.stringify(p.features), p.status]
      );
    }

    const pgPlanRows = (await client.query(`SELECT id, slug FROM subscription_plans`)).rows;
    const pgPlanBySlug = Object.fromEntries(pgPlanRows.map((r) => [r.slug, r.id]));

    for (const o of ORGANIZATIONS) {
      const resolvedPlanId = pgPlanBySlug[o.planSlug] || pgPlanRows[0]?.id || null;
      await client.query(
        `INSERT INTO organizations (id, org_code, name, slug, domain, contact_person, contact_email, country, state, city, status, is_active, subscription_plan_id, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14) ON CONFLICT (slug) DO NOTHING`,
        [o.id, o.orgCode, o.name, o.slug, o.domain, o.contactPerson, o.contactEmail, o.country, o.state, o.city, o.status, o.status === 'ACTIVE', resolvedPlanId, daysAgo(o.daysAgo)]
      );
    }

    for (const u of users) {
      await client.query(
        `INSERT INTO users (id, email, password_hash, first_name, last_name, role, organization_id, status, is_active, last_active_at, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11) ON CONFLICT (email) DO NOTHING`,
        [u.id, u.email, DEMO_PASSWORD_HASH, u.firstName, u.lastName, u.role, u.organizationId, u.status, u.isActive, u.lastActiveAt, u.createdAt]
      );
    }

    for (const c of courses) {
      await client.query(
        `INSERT INTO courses (id, course_code, title, description, category, duration, level, status, is_flagged, flag_reason, organization_id, instructor_id, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13) ON CONFLICT (id) DO NOTHING`,
        [c.id, c.courseCode, c.title, c.description, c.category, c.duration, c.level, c.status, Boolean(c.isFlagged), c.flagReason, c.organizationId, c.instructorId, c.createdAt]
      );
    }

    for (const e of enrollments) {
      await client.query(
        `INSERT INTO enrollments (id, user_id, course_id, organization_id, progress, status, enrolled_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, course_id) DO NOTHING`,
        [e.id, e.userId, e.courseId, e.organizationId, e.progress, e.status, e.enrolledAt]
      );
    }

    for (const s of subscriptions) {
      const resolvedPlanId = pgPlanBySlug[s.planSlug] || pgPlanRows[0]?.id || s.planId;
      await client.query(
        `INSERT INTO subscriptions (id, organization_id, plan_id, start_date, expiry_date, billing_cycle, amount, payment_status, status, auto_renew, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [s.id, s.organizationId, resolvedPlanId, s.startDate, s.expiryDate, s.billingCycle, s.amount, s.paymentStatus, s.status, s.autoRenew, s.notes]
      );
    }

    for (const l of auditLogs) {
      await client.query(
        `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, organization_id, organization_name, action, entity_type, entity_id, description, ip_address, result, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT (id) DO NOTHING`,
        [l.id, l.actorId, l.actorName, l.actorRole, l.organizationId, l.organizationName, l.action, l.entityType, l.entityId, l.description, l.ipAddress, l.result, l.createdAt]
      );
    }

    for (const n of NOTIFICATIONS) {
      await client.query(
        `INSERT INTO notifications (id, category, title, message, severity, is_read, is_archived, action_url, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,FALSE,$7,$8) ON CONFLICT (id) DO NOTHING`,
        [n.id, n.category, n.title, n.message, n.severity, Boolean(n.isRead), n.url, daysAgo(n.daysAgo)]
      );
    }

    console.log('PostgreSQL/Supabase seeded successfully.');
  } finally {
    await client.end();
  }
}

const users = buildUsers();
const courses = buildCourses(users);
const enrollments = buildEnrollments(users, courses);
const subscriptions = buildSubscriptions();
const auditLogs = buildAuditLogs(users);

seedSqlite(users, courses, enrollments, subscriptions, auditLogs);
await seedPostgres(users, courses, enrollments, subscriptions, auditLogs);
