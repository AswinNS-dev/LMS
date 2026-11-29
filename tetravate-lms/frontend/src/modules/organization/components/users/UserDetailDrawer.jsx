import React, { useState } from 'react';
import { DetailDrawer } from '../common/DetailDrawer';
import { StatusBadge } from '../common/StatusBadge';
import {
  KeyRound,
  ShieldAlert,
  BookOpen,
  Clock,
  Trash2,
  Edit3,
  Calendar,
  Building,
  Mail,
  Phone,
  Award,
  Layers,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export const UserDetailDrawer = ({
  isOpen,
  onClose,
  user,
  onToggleStatus,
  onResetPassword,
  onDeleteUser,
  onEditUser,
}) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (!user) return null;

  const initials = user.name
    ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  let roleColor = 'var(--color-primary)';
  let roleBg = 'var(--color-primary-soft)';
  if (user.role === 'Instructor') {
    roleColor = 'var(--color-success)';
    roleBg = 'var(--color-success-soft)';
  } else if (user.role === 'Organization Admin') {
    roleColor = '#2563EB';
    roleBg = 'rgba(37, 99, 235, 0.12)';
  }

  return (
    <DetailDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={user.name}
      subtitle={`User ID: ${user.id} • Registered ${user.registeredAt || '2026-01-10'}`}
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteUser(user.id, user.name);
              onClose();
            }}
            className="text-[12px] font-medium hover:underline flex items-center gap-1 cursor-pointer"
            style={{ color: 'var(--color-error)' }}
          >
            <Trash2 style={{ width: '14px', height: '14px', color: 'var(--color-error)' }} />
            <span>Delete User</span>
          </button>

          <div className="flex items-center gap-2">
            {onEditUser && (
              <button
                type="button"
                onClick={() => {
                  onEditUser(user);
                  onClose();
                }}
                className="btn-secondary h-8 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />
                <span>Edit</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onToggleStatus(user.id);
              }}
              className={`${user.status === 'Active' ? 'btn-secondary' : 'btn-primary'} h-8 px-3 rounded-xl text-[12px] cursor-pointer`}
              style={user.status === 'Active' ? { color: 'var(--color-warning)' } : {}}
            >
              {user.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* User Hero Identity Card */}
        <div
          className="p-4 rounded-2xl border flex items-center gap-3.5"
          style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}
        >
          <div
            className="org-user-avatar"
            style={{
              width: '48px',
              height: '48px',
              fontSize: '17px',
              backgroundColor: roleBg,
              color: roleColor,
              borderColor: roleColor,
            }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-[16px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                {user.name}
              </h3>
              <StatusBadge status={user.status} />
            </div>
            <p className="text-[12px] truncate mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
              {user.email}
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b pb-2 text-[12.5px] font-semibold" style={{ borderColor: 'var(--color-border)' }}>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
              activeTab === 'overview'
                ? 'pill-primary font-bold'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('workload')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
              activeTab === 'workload'
                ? 'pill-primary font-bold'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {user.role === 'Instructor' ? 'Teaching Workload' : user.role === 'Learner' ? 'Course Progress' : 'Admin Scope'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
              activeTab === 'security'
                ? 'pill-primary font-bold'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Security & Access
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl border space-y-2.5 text-[12.5px]" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Mail className="w-3.5 h-3.5 text-blue-500" /> Email Address
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{user.email}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" /> Phone
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{user.phone || '+1 (555) 000-0000'}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Building className="w-3.5 h-3.5 text-amber-500" /> Department
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{user.dept}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" /> Date Registered
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">{user.registeredAt || '2026-01-10'}</span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-sky-500" /> Last Active
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{user.lastActive}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Workload & Academics */}
        {activeTab === 'workload' && (
          <div className="space-y-3">
            {user.role === 'Instructor' ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
                    <span className="text-[11.5px] text-slate-500">Assigned Courses</span>
                    <p className="font-display font-bold text-[20px] text-blue-600 mt-0.5">{user.coursesCount || 3}</p>
                  </div>
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
                    <span className="text-[11.5px] text-slate-500">Active Cohorts</span>
                    <p className="font-display font-bold text-[20px] text-emerald-600 mt-0.5">2 Batches</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border text-[12px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Teaching Certifications</p>
                  <p className="text-slate-500">Accredited Enterprise Faculty • Department Lead</p>
                </div>
              </div>
            ) : user.role === 'Learner' ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
                    <span className="text-[11.5px] text-slate-500">Enrolled Courses</span>
                    <p className="font-display font-bold text-[20px] text-blue-600 mt-0.5">{user.coursesCount || 2}</p>
                  </div>
                  <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
                    <span className="text-[11.5px] text-slate-500">Avg. Completion</span>
                    <p className="font-display font-bold text-[20px] text-emerald-600 mt-0.5">{user.progressAvg || '78%'}</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border text-[12px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Active Enrollment Milestone</p>
                  <p className="text-slate-500">Module 4 of 6 in progress • Exam passing tier: Optimal</p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border text-[12px] space-y-2" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                <p className="font-semibold text-slate-900 dark:text-slate-100">Organization Administrator Authority</p>
                <p className="text-slate-500">
                  Full multi-tenant tenant administrative privileges: user management, faculty assignments, curriculum scheduling, and audit exports.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Security & Credentials */}
        {activeTab === 'security' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
              <div>
                <h4 className="font-semibold text-[13px] text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                  <span>Credential Management</span>
                </h4>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Send secure self-service password reset token to the registered email address.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onResetPassword(user.email)}
                className="btn-secondary h-9 w-full rounded-xl text-[12px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                <span>Email Password Reset Token</span>
              </button>
            </div>

            <div className="p-3 rounded-xl border text-[11.5px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tenant Isolation Policy</span>
              </div>
              <p className="text-slate-500">
                All authentication events and session tokens are strictly scoped to this organization's multi-tenant boundary.
              </p>
            </div>
          </div>
        )}
      </div>
    </DetailDrawer>
  );
};

export default UserDetailDrawer;
