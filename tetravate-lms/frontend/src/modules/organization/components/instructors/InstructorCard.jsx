import React, { useState, useRef, useEffect } from 'react';
import { StatusBadge } from '../common/StatusBadge';
import { Star, Users, Plus, MoreVertical, Edit3, CheckCircle, XCircle, Trash2, BookOpen } from 'lucide-react';
import { getInitials } from '../../utils/formatters';

export const InstructorCard = ({
  instructor,
  onAssignCourse,
  onViewProfile,
  onEdit,
  onToggleStatus,
  onRemove,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMenuOpen]);

  const courses = instructor.courses || instructor.assignedCourses || [];
  const workload = instructor.workload ?? 20;

  // Workload categorization & colors
  let workloadTier = 'Optimal';
  let workloadPillClass = 'pill-workload-optimal';
  let workloadBarColor = 'var(--color-primary)';

  if (workload > 80) {
    workloadTier = 'High Load';
    workloadPillClass = 'pill-workload-high';
    workloadBarColor = 'var(--color-warning)';
  } else if (workload > 60) {
    workloadTier = 'Balanced';
    workloadPillClass = 'pill-workload-balanced';
    workloadBarColor = '#6366F1';
  }

  const initials = instructor.avatarText || getInitials(instructor.name);

  return (
    <article className="org-instructor-card text-left space-y-4">
      {/* SECTION A: Identity & Avatar */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0">
          <div className="relative shrink-0">
            <div
              className="w-11 h-11 rounded-xl font-display font-bold text-[14px] flex items-center justify-center text-white shadow-xs"
              style={{
                background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
              }}
            >
              {initials}
            </div>
            <span
              className={`org-status-beacon ${instructor.status === 'Active' ? 'active' : 'inactive'}`}
              title={instructor.status}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3
              onClick={onViewProfile}
              className="font-display font-bold text-[15px] truncate cursor-pointer hover:underline"
              style={{ color: 'var(--color-text-primary)' }}
              title={instructor.name}
            >
              {instructor.name}
            </h3>
            <p
              className="text-[12px] truncate mt-0.5"
              style={{ color: 'var(--color-text-muted)' }}
              title={instructor.spec || 'Faculty Specialist'}
            >
              {instructor.spec || 'Faculty Specialist'}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="text-[10.5px] font-medium px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: 'var(--color-bg-subtle)',
                  color: 'var(--color-text-muted)',
                  border: '1px solid var(--color-border)',
                }}
              >
                {instructor.dept || 'Engineering'}
              </span>
            </div>
          </div>
        </div>

        <StatusBadge status={instructor.status} />
      </div>

      {/* SECTION B: Teaching Workload */}
      <div className="p-3 rounded-xl border space-y-1.5" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
        <div className="flex items-center justify-between text-[11.5px] font-medium">
          <span style={{ color: 'var(--color-text-muted)' }}>Teaching Workload</span>
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${workloadPillClass}`}>
              {workloadTier}
            </span>
            <span className="font-mono font-bold text-[12px]" style={{ color: workloadBarColor }}>
              {workload}%
            </span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-border)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(100, workload)}%`,
              backgroundColor: workloadBarColor,
            }}
          />
        </div>
      </div>

      {/* SECTION C: Assigned Courses */}
      <div className="min-w-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
            Assigned Courses ({courses.length})
          </span>
          {courses.length === 0 && (
            <button
              type="button"
              onClick={onAssignCourse}
              className="text-[11px] font-semibold hover:underline cursor-pointer"
              style={{ color: 'var(--color-primary)' }}
            >
              + Assign First
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0" style={{ minHeight: '30px' }}>
          {courses.length === 0 ? (
            <span className="text-[12px] italic" style={{ color: 'var(--color-text-muted)' }}>
              No courses assigned yet
            </span>
          ) : (
            <>
              {courses.slice(0, 3).map((code) => (
                <span key={code} className="org-course-chip" title={`Course Code: ${code}`}>
                  {code}
                </span>
              ))}
              {courses.length > 3 && (
                <button
                  type="button"
                  onClick={onViewProfile}
                  className="org-course-chip-more"
                  title="View all assigned courses"
                >
                  +{courses.length - 3} more
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* SECTION D: Performance Metrics & Learners */}
      <div className="flex items-center justify-between text-[12px] pt-1">
        <div className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--color-text-primary)' }}>
          <Star style={{ width: '14px', height: '14px', fill: '#F59E0B', color: '#F59E0B', flexShrink: 0 }} />
          <span className="font-bold">{instructor.rating || '4.8 / 5.0'}</span>
        </div>

        <div className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
          <Users style={{ width: '13px', height: '13px', flexShrink: 0 }} />
          <span><strong>{instructor.assignedLearners ?? 0}</strong> Learners</span>
        </div>
      </div>

      {/* SECTION E: Standardized Action Footer */}
      <div
        className="pt-3 border-t flex items-center justify-between gap-2"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            onClick={onAssignCourse}
            className="btn-primary h-8 px-2.5 rounded-lg text-[12px] flex items-center gap-1 cursor-pointer flex-1 justify-center whitespace-nowrap"
          >
            <BookOpen style={{ width: '13px', height: '13px', color: '#FFFFFF' }} />
            <span>Assign Course</span>
          </button>

          <button
            type="button"
            onClick={onViewProfile}
            className="btn-secondary h-8 px-2.5 rounded-lg text-[12px] cursor-pointer whitespace-nowrap"
          >
            View Profile
          </button>
        </div>

        {/* 3-Dot Action Menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="org-btn-icon btn-secondary flex items-center justify-center cursor-pointer rounded-lg"
            title="More Options"
            aria-label="More Options"
          >
            <MoreVertical style={{ width: '15px', height: '15px', color: 'var(--color-text-muted)' }} />
          </button>

          {isMenuOpen && (
            <div className="org-table-actions-menu">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onEdit();
                }}
                className="org-table-action-item"
              >
                <Edit3 style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />
                <span>Edit Instructor</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onToggleStatus();
                }}
                className="org-table-action-item"
              >
                {instructor.status === 'Active' ? (
                  <>
                    <XCircle style={{ width: '13px', height: '13px', color: 'var(--color-warning)' }} />
                    <span>Deactivate</span>
                  </>
                ) : (
                  <>
                    <CheckCircle style={{ width: '13px', height: '13px', color: 'var(--color-success)' }} />
                    <span>Activate</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onRemove();
                }}
                className="org-table-action-item danger"
              >
                <Trash2 style={{ width: '13px', height: '13px', color: 'var(--color-error)' }} />
                <span>Remove Instructor</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default InstructorCard;
