import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  CheckCircle,
  Building,
  Mail,
  Phone,
  Calendar,
  Clock,
  Layers,
  FileText,
  Lock,
  Globe,
  UserCheck,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export const UserProfileView = ({ user, onResetPassword }) => {
  if (!user) return null;

  const isAdmin = user.role === 'Organization Admin' || user.role === 'Admin';
  const isInstructor = user.role === 'Instructor' || user.role === 'Faculty';
  const isLearner = user.role === 'Learner';

  const permissionsMatrix = [
    {
      module: 'User Directory & Faculty',
      read: true,
      write: isAdmin,
      admin: isAdmin,
      desc: 'Create, modify, and manage organization personnel and account access.',
    },
    {
      module: 'Course Catalog & Curriculum',
      read: true,
      write: isAdmin || isInstructor,
      admin: isAdmin,
      desc: 'Author syllabus modules, allocate faculty, and publish course content.',
    },
    {
      module: 'Batches & Cohort Scheduling',
      read: true,
      write: isAdmin || isInstructor,
      admin: isAdmin,
      desc: 'Schedule training cohorts, timetable sessions, and assign instructors.',
    },
    {
      module: 'Learner Enrollments',
      read: true,
      write: isAdmin,
      admin: isAdmin,
      desc: 'Review enrollment requests, approve registrations, and assign tracks.',
    },
    {
      module: 'Reports & Analytics',
      read: true,
      write: isAdmin,
      admin: isAdmin,
      desc: 'Access learning analytics, cohort performance, and export compliance data.',
    },
    {
      module: 'Organization Settings & Branding',
      read: isAdmin,
      write: isAdmin,
      admin: isAdmin,
      desc: 'Configure white-label branding, domains, SSO SAML, and tenant policies.',
    },
  ];

  return {
    renderOverview: () => (
      <div className="space-y-6">
        {/* Role Authority Hero Card */}
        <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Role Authority & Organizational Scope</span>
              </h3>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Multi-tenant administrative tier and delegated role scope.
              </p>
            </div>
            <span className="text-[12px] font-semibold px-3 py-1 rounded-full border bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
              {user.role} Scope
            </span>
          </div>

          <div className="mt-4 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {isAdmin && (
              <p>
                This account carries <strong>Organization Administrator</strong> privileges. The user has full operational control over tenant users, faculty allocations, course offerings, cohort schedules, and tenant configuration.
              </p>
            )}
            {isInstructor && (
              <p>
                This account is assigned to <strong>Faculty & Instruction</strong>. Permissions include curriculum content authoring, grading assignments, cohort timetable management, and learner evaluations in assigned subjects.
              </p>
            )}
            {isLearner && (
              <p>
                This account is assigned to <strong>Learner Operations</strong>. The user can access enrolled courses, participate in cohorts, submit quizzes and assignments, and earn academic certifications.
              </p>
            )}
          </div>
        </div>

        {/* 2-Column Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Account Profile Information */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Building className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Contact & Organizational Profile</span>
            </h4>

            <div className="mt-4 space-y-3.5 text-[12.5px]">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Primary Email</span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200 block truncate" style={{ display: 'block' }}>
                    {user.email}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Phone</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    {user.phone || '+1 (555) 019-8833'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Building className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Department / Business Unit</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    {user.dept}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Operational Metrics */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Activity & Session Status</span>
            </h4>

            <div className="mt-4 space-y-3.5 text-[12.5px]">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Account Status</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>Active Access</span>
                </div>
                <StatusBadge status={user.status} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Registration Date</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    {formatDate(user.registeredAt) || '2026-01-10'}
                  </span>
                </div>
                <Calendar className="w-4 h-4 text-slate-400" />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Last Active Session</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    {user.lastActive || 'Today, 14:22'}
                  </span>
                </div>
                <Clock className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),

    renderAccount: () => (
      <div className="space-y-6">
        <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
          <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            Authentication & Security Policies
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <h4 className="font-bold text-[13.5px] text-slate-900 dark:text-slate-100">
                    Credential Recovery
                  </h4>
                </div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">
                  Send a one-time cryptographic self-service password reset token to <strong>{user.email}</strong>.
                </p>
                {onResetPassword && (
                  <button
                    type="button"
                    onClick={() => onResetPassword(user.email)}
                    className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Send Password Reset Token</span>
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h4 className="font-bold text-[13.5px] text-slate-900 dark:text-slate-100">
                    Multi-Factor Authentication (MFA)
                  </h4>
                </div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400">
                  MFA is strictly enforced across the tenant. Authenticator app (TOTP) and WebAuthn security keys are bound to this identity.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h4 className="font-bold text-[13.5px] text-slate-900 dark:text-slate-100">
                  Tenant Isolation & Compliance
                </h4>
              </div>
              <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed">
                All data, analytics, session records, and audit events tied to this account are partitioned under the organization’s secure tenant boundary. Cross-tenant credential leakages and data access are prevented at the database and gateway levels.
              </p>
              <div className="pt-2 text-[11.5px] text-slate-500 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>SAML 2.0 Identity Federation Active</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>SOC2 Type II & FERPA Compliant</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),

    renderPermissions: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100">
              Role-Based Access Control (RBAC) Permissions Matrix
            </h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Granular permission flags granted to this user under role &apos;{user.role}&apos;.
            </p>
          </div>
          <span className="font-mono text-[12px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/40 px-3 py-1 rounded-lg border border-purple-200 dark:border-purple-800">
            {user.role}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="org-table">
            <thead>
              <tr>
                <th style={{ width: '240px' }}>Module / Subsystem</th>
                <th>Description</th>
                <th style={{ width: '100px' }} className="text-center">Read</th>
                <th style={{ width: '100px' }} className="text-center">Write</th>
                <th style={{ width: '100px' }} className="text-center">Admin</th>
              </tr>
            </thead>
            <tbody>
              {permissionsMatrix.map((item, idx) => (
                <tr key={idx}>
                  <td>
                    <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                      {item.module}
                    </span>
                  </td>
                  <td>
                    <span className="text-[12px] text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </span>
                  </td>
                  <td className="text-center">
                    {item.read ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 text-[12px] font-bold">
                        ✓
                      </span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                  <td className="text-center">
                    {item.write ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 text-[12px] font-bold">
                        ✓
                      </span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                  <td className="text-center">
                    {item.admin ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 text-[12px] font-bold">
                        ✓
                      </span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    ),

    renderActivity: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
        <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          User Account Registration & Security Audit Log
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-[12.5px]">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Account Unique ID</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{user.id}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Assigned Department</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">{user.dept}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Role Privilege Tier</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{user.role}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Registration Timestamp</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {formatDate(user.registeredAt) || '2026-01-10'}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Account Status</span>
            <StatusBadge status={user.status} />
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Single Sign-On (SSO) Status</span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              SAML 2.0 Enforced
            </span>
          </div>
        </div>
      </div>
    ),
  };
};

export default UserProfileView;
