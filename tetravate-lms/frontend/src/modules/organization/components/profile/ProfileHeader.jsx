import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '../common/StatusBadge';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  MoreVertical,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  UserCheck,
  UserX,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { getInitials, formatDate } from '../../utils/formatters';

export const ProfileHeader = ({
  name,
  role,
  idBadge,
  status,
  email,
  phone,
  department,
  registeredAt,
  lastActive,
  backUrl,
  backLabel,
  onEdit,
  onToggleStatus,
  onDelete,
  onResetPassword,
  onAssignCourse,
}) => {
  const navigate = useNavigate();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
    };
    if (isMoreOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMoreOpen]);

  const initials = getInitials(name);

  // Role pill styling
  let roleBadge = {
    label: role || 'Member',
    icon: UserCheck,
    bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  };
  if (role === 'Instructor' || role === 'Faculty') {
    roleBadge = {
      label: 'Faculty Instructor',
      icon: GraduationCap,
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    };
  } else if (role === 'Organization Admin' || role === 'Admin') {
    roleBadge = {
      label: 'Organization Admin',
      icon: ShieldCheck,
      bg: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
    };
  } else if (role === 'Learner') {
    roleBadge = {
      label: 'Enrolled Learner',
      icon: BookOpen,
      bg: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    };
  }

  const RoleIcon = roleBadge.icon;

  return (
    <div className="space-y-4">
      {/* Top Bar: Back Action + Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <button
          type="button"
          onClick={() => navigate(backUrl)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer group self-start bg-transparent border-0 p-0 shadow-none outline-none"
          style={{ background: 'transparent', border: 'none', padding: 0 }}
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
          <span>{backLabel}</span>
        </button>

        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
          <span>TETRAVATE</span>
          <span>/</span>
          <span
            onClick={() => navigate(backUrl)}
            className="hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
          >
            {backLabel.replace('Back to ', '').toUpperCase()}
          </span>
          <span>/</span>
          <span className="text-blue-600 dark:text-blue-400 font-bold truncate max-w-[200px]">
            {name}
          </span>
        </div>
      </div>

      {/* Main Profile Identity Banner */}
      <div className="surface-card p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Identity Left Side */}
          <div className="flex items-start gap-4 min-w-0">
            {/* Avatar with Status Beacon */}
            <div className="relative shrink-0">
              <div
                className="rounded-2xl flex items-center justify-center font-display font-bold text-white text-[20px] shadow-sm"
                style={{
                  width: '64px',
                  height: '64px',
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                }}
              >
                {initials}
              </div>
              <span
                className={`org-status-beacon ${status === 'Active' ? 'active' : 'inactive'}`}
                style={{
                  bottom: '2px',
                  right: '2px',
                  width: '14px',
                  height: '14px',
                  borderWidth: '2.5px',
                }}
                title={`Status: ${status}`}
              />
            </div>

            {/* Name, Badges and Details */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display font-bold text-[22px] tracking-tight text-slate-900 dark:text-slate-100 truncate">
                  {name}
                </h1>
                <StatusBadge status={status} />
              </div>

              {/* Badges Row */}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {idBadge && (
                  <span
                    className="font-mono text-[11.5px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800 whitespace-nowrap shrink-0"
                    style={{ whiteSpace: 'nowrap', display: 'inline-block' }}
                  >
                    {idBadge}
                  </span>
                )}
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${roleBadge.bg}`}
                  style={{ whiteSpace: 'nowrap', display: 'inline-flex' }}
                >
                  <RoleIcon className="w-3 h-3" />
                  <span>{roleBadge.label}</span>
                </span>
                {department && (
                  <span
                    className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 whitespace-nowrap shrink-0"
                    style={{ whiteSpace: 'nowrap', display: 'inline-block' }}
                  >
                    {department}
                  </span>
                )}
              </div>

              {/* Contact & Meta Row */}
              <div className="flex items-center gap-x-5 gap-y-1.5 mt-3 flex-wrap text-[12px] text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5 truncate">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{email}</span>
                </div>
                {phone && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{phone}</span>
                  </div>
                )}
                {registeredAt && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Joined {formatDate(registeredAt)}</span>
                  </div>
                )}
                {lastActive && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Active {lastActive}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions Right Side */}
          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center pt-2 lg:pt-0">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Edit3 className="w-3.5 h-3.5 text-white" />
                <span>Edit Profile</span>
              </button>
            )}

            {onToggleStatus && (
              <button
                type="button"
                onClick={onToggleStatus}
                className={`${
                  status === 'Active'
                    ? 'btn-secondary text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700/60'
                    : 'btn-secondary text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700/60'
                } h-9 px-3.5 rounded-xl text-[12.5px] font-medium cursor-pointer flex items-center gap-1.5 shadow-xs`}
              >
                {status === 'Active' ? (
                  <>
                    <UserX className="w-3.5 h-3.5" />
                    <span>Deactivate</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Activate</span>
                  </>
                )}
              </button>
            )}

            {/* More Actions Popover */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setIsMoreOpen(prev => !prev)}
                className="org-btn-icon btn-secondary flex items-center justify-center cursor-pointer rounded-xl h-9 w-9 shadow-xs"
                title="More profile actions"
              >
                <MoreVertical className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              </button>

              {isMoreOpen && (
                <div className="org-table-actions-menu" style={{ width: '200px', top: 'calc(100% + 6px)' }}>
                  {onAssignCourse && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onAssignCourse();
                      }}
                      className="org-table-action-item"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                      <span>Assign Course</span>
                    </button>
                  )}

                  {onResetPassword && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onResetPassword();
                      }}
                      className="org-table-action-item"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Email Reset Token</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMoreOpen(false);
                        onDelete();
                      }}
                      className="org-table-action-item"
                      style={{ color: 'var(--color-error)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--color-error)' }} />
                      <span>Delete Account</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
