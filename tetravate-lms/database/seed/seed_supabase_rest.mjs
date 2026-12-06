/**
 * Fast, idempotent batch seeder for Supabase via REST API (port 443).
 * Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from backend/.env.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../../backend/utils/auth.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');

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
const SUPABASE_URL = (env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env');
  process.exit(1);
}

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'resolution=ignore-duplicates,return=minimal',
};

async function restGet(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function restInsert(table, rows, onConflict = 'id') {
  if (!rows.length) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    throw new Error(`POST ${table} -> ${res.status} ${await res.text()}`);
  }
}

const now = Date.now();
const DAY = 86400000;
const daysAgo = (d) => new Date(now - d * DAY).toISOString();
const daysAhead = (d) => new Date(now + d * DAY).toISOString();
const DEMO_HASH = hashPassword('DemoPass@2026');

const PLANS = [
  { id: 'd1000000-0000-0000-0000-000000000001', name: 'Free', slug: 'free', description: 'Starter sandbox for small pilot teams evaluating TETRAVATE LMS.', price: 0, billing_cycle: 'MONTHLY', max_users: 25, max_courses: 5, storage_limit_gb: 5, features: ['Core Course Player', 'Basic Analytics', 'Community Support'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000002', name: 'Basic', slug: 'basic', description: 'Essential LMS capabilities for growing academies and training teams.', price: 99, billing_cycle: 'MONTHLY', max_users: 100, max_courses: 25, storage_limit_gb: 50, features: ['Custom Branding', 'Course Analytics', 'Email Support', 'CSV Exports'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000003', name: 'Professional', slug: 'professional', description: 'Scalable multi-instructor workflows, assessments, and automated reporting.', price: 299, billing_cycle: 'MONTHLY', max_users: 500, max_courses: 150, storage_limit_gb: 250, features: ['Custom Branding', 'Advanced Analytics', 'SSO Ready', 'Priority Support', 'API Access'], status: 'ACTIVE' },
  { id: 'd1000000-0000-0000-0000-000000000004', name: 'Enterprise', slug: 'enterprise', description: 'Dedicated enterprise tenant controls, unlimited scale, and SLA-backed support.', price: 899, billing_cycle: 'MONTHLY', max_users: 5000, max_courses: 1000, storage_limit_gb: 2000, features: ['White-Label Domain', 'SAML SSO', 'Dedicated Account Manager', 'Audit Trail API', '99.99% SLA'], status: 'ACTIVE' },
];

await restInsert('subscription_plans', PLANS, 'slug');
const existingPlans = await restGet('subscription_plans?select=id,slug,name,price');
const planBySlug = Object.fromEntries(existingPlans.map((p) => [p.slug, p]));
console.log('Supabase plans:', existingPlans.map((p) => p.slug).join(', '));

const ORG_DEFS = [
  { id: 'd0000000-0000-0000-0000-000000000001', org_code: 'DEMO-ORG-01', name: 'Horizon Tech Academy', slug: 'horizon-tech-academy-demo', domain: 'horizon.tetravate.edu', contact_person: 'Elena Rostova', contact_email: 'elena.rostova@horizontech.io', country: 'United States', state: 'California', city: 'San Francisco', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 165 },
  { id: 'd0000000-0000-0000-0000-000000000002', org_code: 'DEMO-ORG-02', name: 'MedCore Clinical Institute', slug: 'medcore-clinical-demo', domain: 'medcore.tetravate.edu', contact_person: 'Dr. Marcus Vance', contact_email: 'm.vance@medcore.org', country: 'United States', state: 'Massachusetts', city: 'Boston', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 145 },
  { id: 'd0000000-0000-0000-0000-000000000003', org_code: 'DEMO-ORG-03', name: 'Apex Global Learning', slug: 'apex-global-demo', domain: 'apex.tetravate.edu', contact_person: 'Priya Nair', contact_email: 'priya@apexglobal.com', country: 'United Kingdom', state: 'London', city: 'London', status: 'ACTIVE', planSlug: 'professional', daysAgo: 120 },
  { id: 'd0000000-0000-0000-0000-000000000004', org_code: 'DEMO-ORG-04', name: 'Nova Fintech University', slug: 'nova-fintech-demo', domain: 'nova.tetravate.edu', contact_person: 'Daniel Kim', contact_email: 'dkim@novafintech.co', country: 'United States', state: 'New York', city: 'New York', status: 'ACTIVE', planSlug: 'professional', daysAgo: 98 },
  { id: 'd0000000-0000-0000-0000-000000000005', org_code: 'DEMO-ORG-05', name: 'Veridian Health Systems', slug: 'veridian-health-demo', domain: 'veridian.tetravate.edu', contact_person: 'Hannah Abbott', contact_email: 'habbott@veridianhealth.net', country: 'United States', state: 'Illinois', city: 'Chicago', status: 'SUSPENDED', planSlug: 'basic', daysAgo: 82 },
  { id: 'd0000000-0000-0000-0000-000000000006', org_code: 'DEMO-ORG-06', name: 'Quantum Engineering Hub', slug: 'quantum-engineering-demo', domain: 'quantum.tetravate.edu', contact_person: 'Lukas Weber', contact_email: 'l.weber@quantumhub.de', country: 'Germany', state: 'Bavaria', city: 'Munich', status: 'PENDING', planSlug: 'professional', daysAgo: 6 },
  { id: 'd0000000-0000-0000-0000-000000000007', org_code: 'DEMO-ORG-07', name: 'Stellar Retail Academy', slug: 'stellar-retail-demo', domain: 'stellar.tetravate.edu', contact_person: 'Sofia Martinez', contact_email: 'sofia@stellarretail.com', country: 'United States', state: 'Texas', city: 'Austin', status: 'ACTIVE', planSlug: 'basic', daysAgo: 55 },
  { id: 'd0000000-0000-0000-0000-000000000008', org_code: 'DEMO-ORG-08', name: 'Atlas Logistics School', slug: 'atlas-logistics-demo', domain: 'atlas.tetravate.edu', contact_person: 'Omar Farooq', contact_email: 'omar@atlaslogistics.ae', country: 'UAE', state: 'Dubai', city: 'Dubai', status: 'INACTIVE', planSlug: 'free', daysAgo: 155 },
  { id: 'd0000000-0000-0000-0000-000000000009', org_code: 'DEMO-ORG-09', name: 'Meridian Energy College', slug: 'meridian-energy-demo', domain: 'meridian.tetravate.edu', contact_person: 'Claire Dubois', contact_email: 'cdubois@meridianenergy.fr', country: 'France', state: 'Paris', city: 'Paris', status: 'ACTIVE', planSlug: 'professional', daysAgo: 38 },
  { id: 'd0000000-0000-0000-0000-000000000010', org_code: 'DEMO-ORG-10', name: 'Pacific BioLabs Training', slug: 'pacific-biolabs-demo', domain: 'biolabs.tetravate.edu', contact_person: 'Kenji Sato', contact_email: 'ksato@pacificbiolabs.jp', country: 'Japan', state: 'Tokyo', city: 'Tokyo', status: 'ACTIVE', planSlug: 'enterprise', daysAgo: 18 },
];

const orgRows = ORG_DEFS.map(({ planSlug, daysAgo: d, ...rest }) => ({
  ...rest,
  is_active: rest.status === 'ACTIVE',
  subscription_plan_id: (planBySlug[planSlug] || existingPlans[0])?.id || null,
  created_at: daysAgo(d),
  updated_at: daysAgo(d),
}));

await restInsert('organizations', orgRows, 'slug');

const FIRST_NAMES = ['Aarav', 'Maya', 'Julian', 'Clara', 'Devon', 'Oliver', 'Chloe', 'Ethan', 'Sophia', 'Liam', 'Noah', 'Ava', 'Lucas', 'Isabella', 'Mason', 'Amelia', 'Logan', 'Harper', 'Elijah', 'Evelyn'];
const LAST_NAMES = ['Patel', 'Lin', 'Mercer', 'Oswald', 'Brooks', 'Grant', 'Bennett', 'Hunt', 'Chen', 'Nair', 'Singh', 'Kowalski', 'Tanaka', 'Garcia', 'Miller', 'Taylor', 'Anderson', 'Thomas', 'Moore', 'Martin'];

const users = [];
let uSeq = 1;
const nextUid = () => `d2000000-0000-0000-0000-${String(uSeq++).padStart(12, '0')}`;

ORG_DEFS.forEach((org, i) => {
  const [first, ...rest] = org.contact_person.replace(/^Dr\.\s+/, '').split(' ');
  users.push({
    id: nextUid(),
    email: org.contact_email,
    password_hash: DEMO_HASH,
    first_name: first,
    last_name: rest.join(' ') || 'Admin',
    role: 'ORG_ADMIN',
    organization_id: org.id,
    status: org.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
    is_active: org.status !== 'SUSPENDED' && org.status !== 'INACTIVE',
    last_active_at: daysAgo(i % 4),
    created_at: daysAgo(org.daysAgo),
    updated_at: daysAgo(org.daysAgo),
  });
});

for (let i = 0; i < 18; i++) {
  const org = ORG_DEFS[i % ORG_DEFS.length];
  users.push({
    id: nextUid(),
    email: `instructor.${i + 1}@${org.slug}.demo`,
    password_hash: DEMO_HASH,
    first_name: FIRST_NAMES[(i * 3) % FIRST_NAMES.length],
    last_name: LAST_NAMES[(i * 5) % LAST_NAMES.length],
    role: 'INSTRUCTOR',
    organization_id: org.id,
    status: i === 16 ? 'INACTIVE' : 'ACTIVE',
    is_active: i !== 16,
    last_active_at: daysAgo(i % 7),
    created_at: daysAgo(Math.max(3, org.daysAgo - (i % 15))),
    updated_at: daysAgo(Math.max(3, org.daysAgo - (i % 15))),
  });
}

for (let i = 0; i < 77; i++) {
  const org = ORG_DEFS[i % ORG_DEFS.length];
  const st = i % 19 === 0 ? 'SUSPENDED' : i % 13 === 0 ? 'INACTIVE' : 'ACTIVE';
  users.push({
    id: nextUid(),
    email: `learner.${i + 1}@${org.slug}.demo`,
    password_hash: DEMO_HASH,
    first_name: FIRST_NAMES[(i * 7 + 1) % FIRST_NAMES.length],
    last_name: LAST_NAMES[(i * 11 + 2) % LAST_NAMES.length],
    role: 'LEARNER',
    organization_id: org.id,
    status: st,
    is_active: st === 'ACTIVE',
    last_active_at: st === 'ACTIVE' ? daysAgo(i % 10) : daysAgo(35 + (i % 20)),
    created_at: daysAgo(Math.max(1, (i * 2) % 160)),
    updated_at: daysAgo(Math.max(1, (i * 2) % 160)),
  });
}

await restInsert('users', users, 'email');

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

const instructors = users.filter((u) => u.role === 'INSTRUCTOR');
const courses = COURSE_TITLES.map(([title, category, level], i) => {
  const org = ORG_DEFS[i % ORG_DEFS.length];
  const inst = instructors.find((u) => u.organization_id === org.id) || instructors[0];
  const status = i % 7 === 0 ? 'ARCHIVED' : i % 5 === 0 ? 'DRAFT' : 'PUBLISHED';
  return {
    id: `d3000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
    course_code: `CRS-${101 + i}`,
    title,
    description: `Enterprise curriculum covering ${title.toLowerCase()} for ${org.name}.`,
    category,
    duration: `${3 + (i % 6)} Weeks`,
    level,
    status,
    is_flagged: i === 5 || i === 13,
    flag_reason: i === 5 || i === 13 ? 'Pending 2026 regulatory citation verification.' : null,
    organization_id: org.id,
    instructor_id: inst.id,
    created_at: daysAgo(Math.max(2, org.daysAgo - (i % 12))),
    updated_at: daysAgo(Math.max(2, org.daysAgo - (i % 12))),
  };
});

await restInsert('courses', courses, 'id');

const learners = users.filter((u) => u.role === 'LEARNER');
const enrollments = [];
let eSeq = 1;
for (let i = 0; i < 60; i++) {
  const course = courses[i % courses.length];
  const orgLearners = learners.filter((l) => l.organization_id === course.organization_id);
  const learner = orgLearners[i % Math.max(1, orgLearners.length)] || learners[i % learners.length];
  if (enrollments.some((r) => r.user_id === learner.id && r.course_id === course.id)) continue;
  enrollments.push({
    id: `d4000000-0000-0000-0000-${String(eSeq++).padStart(12, '0')}`,
    user_id: learner.id,
    course_id: course.id,
    organization_id: course.organization_id,
    progress: (i * 17) % 101,
    enrolled_at: daysAgo(Math.max(1, (i * 3) % 120)),
  });
}
await restInsert('enrollments', enrollments, 'user_id,course_id');

const statusMap = ['ACTIVE', 'ACTIVE', 'EXPIRING', 'EXPIRING', 'SUSPENDED', 'ACTIVE', 'ACTIVE', 'EXPIRED', 'ACTIVE', 'ACTIVE'];
const payMap = ['PAID', 'PAID', 'PAID', 'PENDING', 'OVERDUE', 'PAID', 'PAID', 'CANCELLED', 'PAID', 'PAID'];
const subscriptions = ORG_DEFS.map((org, i) => {
  const plan = planBySlug[org.planSlug] || existingPlans[0];
  const yearly = i % 3 === 0;
  return {
    id: `d5000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
    organization_id: org.id,
    plan_id: plan.id,
    start_date: daysAgo(org.daysAgo),
    expiry_date: statusMap[i] === 'EXPIRED' ? daysAgo(20) : statusMap[i] === 'EXPIRING' ? daysAhead(5) : daysAhead(120),
    billing_cycle: yearly ? 'YEARLY' : 'MONTHLY',
    amount: yearly ? Number(plan.price) * 10 : Number(plan.price),
    payment_status: payMap[i],
    status: statusMap[i],
    auto_renew: statusMap[i] === 'ACTIVE',
    notes: 'Synthetic demo subscription record.',
  };
});
await restInsert('subscriptions', subscriptions, 'id');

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
const auditLogs = Array.from({ length: 40 }, (_, i) => {
  const org = ORG_DEFS[i % ORG_DEFS.length];
  const [action, entity_type, result, desc] = actions[i % actions.length];
  return {
    id: `d6000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`,
    actor_id: users[0].id,
    actor_name: 'Aarav Mehta',
    actor_role: 'PLATFORM_ADMIN',
    organization_id: org.id,
    organization_name: org.name,
    action,
    entity_type,
    entity_id: org.id,
    description: `${desc} (${org.name}) [Demo]`,
    ip_address: `10.24.${10 + (i % 40)}.${20 + i}`,
    result,
    created_at: daysAgo(Math.max(0, (i * 4) % 160)),
  };
});
await restInsert('audit_logs', auditLogs, 'id');

const notifications = [
  { id: 'd7000000-0000-0000-0000-000000000001', user_id: users[0].id, organization_id: ORG_DEFS[5].id, category: 'ORGANIZATION_REGISTRATION', title: 'New Organization Pending Approval', message: 'Quantum Engineering Hub registered and is awaiting activation.', severity: 'INFO', is_read: false, is_archived: false, action_url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000006', created_at: daysAgo(1) },
  { id: 'd7000000-0000-0000-0000-000000000002', user_id: users[0].id, organization_id: ORG_DEFS[3].id, category: 'SUBSCRIPTION_EXPIRY', title: 'Subscription Expiring in 5 Days', message: 'Nova Fintech University (Professional) expires in 5 days.', severity: 'WARNING', is_read: false, is_archived: false, action_url: '/platform-admin/subscriptions', created_at: daysAgo(1) },
  { id: 'd7000000-0000-0000-0000-000000000003', user_id: users[0].id, organization_id: ORG_DEFS[5].id, category: 'PLATFORM_ALERTS', title: 'Course Flagged for Compliance Review', message: 'Real-Time Payment Rails & ISO 20022 was flagged for 2026 citation review.', severity: 'WARNING', is_read: false, is_archived: false, action_url: '/platform-admin/courses/d3000000-0000-0000-0000-000000000006', created_at: daysAgo(2) },
  { id: 'd7000000-0000-0000-0000-000000000004', user_id: users[0].id, organization_id: ORG_DEFS[2].id, category: 'SUBSCRIPTION_EXPIRY', title: 'Subscription Expiring Soon', message: 'Apex Global Learning is scheduled for renewal in 5 days.', severity: 'INFO', is_read: true, is_archived: false, action_url: '/platform-admin/subscriptions', created_at: daysAgo(3) },
  { id: 'd7000000-0000-0000-0000-000000000005', user_id: users[0].id, organization_id: ORG_DEFS[9].id, category: 'NEW_USER_REGISTRATION', title: 'New Organization Onboarded', message: 'Pacific BioLabs Training completed Enterprise workspace setup.', severity: 'SUCCESS', is_read: false, is_archived: false, action_url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000010', created_at: daysAgo(4) },
  { id: 'd7000000-0000-0000-0000-000000000006', user_id: users[0].id, organization_id: ORG_DEFS[4].id, category: 'ADMINISTRATIVE_ACTIVITIES', title: 'Tenant Suspended: Veridian Health Systems', message: 'Veridian Health Systems suspended due to overdue invoice.', severity: 'ERROR', is_read: true, is_archived: false, action_url: '/platform-admin/organizations/d0000000-0000-0000-0000-000000000005', created_at: daysAgo(8) },
  { id: 'd7000000-0000-0000-0000-000000000007', user_id: users[0].id, organization_id: ORG_DEFS[8].id, category: 'NEW_USER_REGISTRATION', title: 'Instructor Cohort Added', message: '3 new instructors onboarded at Meridian Energy College.', severity: 'SUCCESS', is_read: true, is_archived: false, action_url: '/platform-admin/users', created_at: daysAgo(10) },
  { id: 'd7000000-0000-0000-0000-000000000008', user_id: users[0].id, organization_id: ORG_DEFS[0].id, category: 'PLATFORM_ALERTS', title: 'Security Policy Updated', message: 'Admin MFA enforcement verified across active tenants.', severity: 'INFO', is_read: true, is_archived: false, action_url: '/platform-admin/settings', created_at: daysAgo(14) },
];
await restInsert('notifications', notifications, 'id');

const counts = await Promise.all([
  restGet('organizations?select=id').then((r) => `organizations=${r.length}`),
  restGet('users?select=id').then((r) => `users=${r.length}`),
  restGet('courses?select=id').then((r) => `courses=${r.length}`),
  restGet('enrollments?select=id').then((r) => `enrollments=${r.length}`),
  restGet('subscription_plans?select=id').then((r) => `subscription_plans=${r.length}`),
  restGet('subscriptions?select=id').then((r) => `subscriptions=${r.length}`),
  restGet('audit_logs?select=id').then((r) => `audit_logs=${r.length}`),
  restGet('notifications?select=id').then((r) => `notifications=${r.length}`),
]);
console.log('Supabase live row counts:', counts.join(', '));
