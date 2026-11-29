import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MoreVertical,
  ExternalLink,
  Edit2,
  Users,
  GraduationCap,
  BookOpen,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Trash2,
  Calendar,
  Clock,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { BATCH_STATUS } from '../../constants/organizationConstants';

export const BatchTable = ({
  batches = [],
  onEditBatch,
  onAssignInstructor,
  onManageLearners,
  onUpdateStatus,
  onDeleteBatch,
}) => {
  const navigate = useNavigate();
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  // Close 3-dot menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getCapacityColor = (pct, current, total) => {
    if (current >= total && total > 0) return 'var(--color-emerald, #10B981)';
    if (pct >= 85) return 'var(--color-warning, #F59E0B)';
    if (pct >= 60) return 'var(--color-primary, #2563EB)';
    return 'var(--color-info, #0EA5E9)';
  };

  return (
    <>
      {/* Desktop & Tablet Table Layout */}
      <div className="org-batch-desktop-table org-table-container custom-scroll">
        <table className="org-table w-full text-left border-collapse" style={{ minWidth: '920px' }}>
          <thead>
            <tr>
              <th style={{ minWidth: '200px', padding: '12px 14px' }}>Batch</th>
              <th style={{ minWidth: '170px', padding: '12px 14px' }}>Associated Course</th>
              <th style={{ minWidth: '150px', padding: '12px 14px' }}>Lead Instructor</th>
              <th style={{ minWidth: '135px', padding: '12px 14px' }}>Seat Utilization</th>
              <th style={{ minWidth: '175px', padding: '12px 14px' }}>Schedule &amp; Timeline</th>
              <th style={{ minWidth: '90px', padding: '12px 14px' }}>Status</th>
              <th style={{ width: '60px', padding: '12px 14px', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((batch, idx) => {
              const currentSeats = batch.learnersCount !== undefined ? batch.learnersCount : (batch.enrolledLearners ? batch.enrolledLearners.length : 0);
              const maxSeats = batch.capacity || 50;
              const pct = Math.min(100, Math.round((currentSeats / maxSeats) * 100));
              const isFull = currentSeats >= maxSeats;
              const isMenuOpen = openMenuId === batch.id;

              return (
                <tr key={batch.id} className="org-table-row transition-colors">
                  {/* 1. Batch Identity */}
                  <td style={{ padding: '12px 12px' }}>
                    <div className="flex flex-col gap-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/organization/batches/${batch.id}`)}
                        className="text-left font-display font-bold text-[13.5px] hover:underline cursor-pointer transition-colors"
                        style={{
                          color: 'var(--color-text-primary)',
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                        }}
                      >
                        {batch.name}
                      </button>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="font-mono text-[11px] font-bold px-2 py-0.5 rounded inline-block"
                          style={{
                            backgroundColor: 'var(--color-bg-subtle)',
                            color: 'var(--color-text-muted)',
                            border: '1px solid var(--color-border)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {batch.batchId || batch.id}
                        </span>
                        {isFull && (
                          <span
                            className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded inline-block"
                            style={{
                              backgroundColor: 'rgba(16, 185, 129, 0.12)',
                              color: 'var(--color-emerald, #10B981)',
                              border: '1px solid rgba(16, 185, 129, 0.25)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            FULL
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* 2. Associated Course */}
                  <td style={{ padding: '12px 12px' }}>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono text-[11px] font-bold px-2 py-0.5 rounded inline-block"
                          style={{
                            backgroundColor: 'var(--color-primary-soft, rgba(37, 99, 235, 0.1))',
                            color: 'var(--color-primary, #2563EB)',
                            border: '1px solid var(--color-primary-border, rgba(37, 99, 235, 0.2))',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {batch.courseCode}
                        </span>
                      </div>
                      <span
                        className="text-[12.5px] font-medium leading-snug line-clamp-2"
                        style={{ color: 'var(--color-text-primary)' }}
                        title={batch.courseTitle}
                      >
                        {batch.courseTitle}
                      </span>
                    </div>
                  </td>

                  {/* 3. Lead Instructor (Links to Instructor Profile) */}
                  <td style={{ padding: '12px 12px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = batch.instructorId || 'inst-001';
                        navigate(`/organization/instructors/${targetId}`);
                      }}
                      className="group flex items-center gap-2 text-left cursor-pointer transition-colors"
                      style={{ background: 'transparent', border: 'none', padding: 0 }}
                      title={`View ${batch.instructor}'s profile`}
                    >
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] flex-shrink-0"
                        style={{
                          backgroundColor: 'var(--color-admin-navy, #0B1120)',
                          color: '#FFFFFF',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                        }}
                      >
                        {batch.instructor?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'IN'}
                      </div>
                      <div className="min-w-0">
                        <span
                          className="font-medium text-[12.5px] block truncate group-hover:underline"
                          style={{ color: 'var(--color-text-primary)' }}
                        >
                          {batch.instructor}
                        </span>
                        <span className="text-[10.5px] flex items-center gap-0.5" style={{ color: 'var(--color-primary)' }}>
                          Faculty Profile
                        </span>
                      </div>
                    </button>
                  </td>

                  {/* 4. Seat Utilization */}
                  <td style={{ padding: '12px 12px' }}>
                    <div className="flex flex-col gap-1.5 w-full max-w-[150px]">
                      <div className="flex items-center justify-between text-[11.5px] font-mono">
                        <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                          {currentSeats} <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>/ {maxSeats}</span>
                        </span>
                        <span
                          className="font-bold text-[11px]"
                          style={{ color: getCapacityColor(pct, currentSeats, maxSeats) }}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--color-bg-subtle, rgba(0,0,0,0.06))' }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: getCapacityColor(pct, currentSeats, maxSeats),
                          }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* 5. Schedule & Timeline */}
                  <td style={{ padding: '12px 12px' }}>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1 font-mono text-[11.5px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        <Calendar style={{ width: '13px', height: '13px', color: 'var(--color-text-muted)' }} />
                        <span>{batch.startDate} → {batch.endDate}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                        <Clock style={{ width: '12px', height: '12px', flexShrink: 0 }} />
                        <span className="truncate">{batch.schedule || 'Schedule TBA'}</span>
                      </div>
                    </div>
                  </td>

                  {/* 6. Status Badge */}
                  <td style={{ padding: '12px 12px' }}>
                    <StatusBadge status={batch.status} />
                  </td>

                  {/* 7. Actions (3-dot Dropdown) */}
                  <td style={{ padding: '12px 12px', textAlign: 'center', position: 'relative' }}>
                    <div className="inline-block" style={{ position: 'relative' }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(isMenuOpen ? null : batch.id);
                        }}
                        className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isMenuOpen ? 'var(--color-bg-subtle)' : 'transparent',
                          color: 'var(--color-text-muted)',
                          border: 'none',
                        }}
                        aria-label="Actions"
                      >
                        <MoreVertical style={{ width: '16px', height: '16px' }} />
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div
                          ref={menuRef}
                          className="org-table-actions-menu"
                          style={{
                            width: '210px',
                            right: 0,
                            ...(idx >= batches.length - 2 && batches.length >= 3 ? { top: 'auto', bottom: 'calc(100% + 4px)' } : {})
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              navigate(`/organization/batches/${batch.id}`);
                            }}
                            className="org-table-action-item"
                          >
                            <ExternalLink style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
                            <span>View Full Details</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onEditBatch(batch);
                            }}
                            className="org-table-action-item"
                          >
                            <Edit2 style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
                            <span>Edit Batch</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onManageLearners ? onManageLearners(batch) : navigate(`/organization/batches/${batch.id}?tab=learners`);
                            }}
                            className="org-table-action-item"
                          >
                            <Users style={{ width: '14px', height: '14px', color: 'var(--color-emerald, #10B981)' }} />
                            <span>Manage Learners</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onAssignInstructor(batch);
                            }}
                            className="org-table-action-item"
                          >
                            <GraduationCap style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
                            <span>Assign Instructor</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              navigate('/organization/courses');
                            }}
                            className="org-table-action-item"
                          >
                            <BookOpen style={{ width: '14px', height: '14px', color: 'var(--color-text-muted)' }} />
                            <span>View Course Catalog</span>
                          </button>

                          <div className="my-1 border-t" style={{ borderColor: 'var(--color-border)' }} />

                          {/* Status Transitions */}
                          {batch.status === BATCH_STATUS.UPCOMING && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onUpdateStatus(batch.id, BATCH_STATUS.ACTIVE);
                              }}
                              className="org-table-action-item"
                              style={{ color: 'var(--color-emerald, #10B981)' }}
                            >
                              <PlayCircle style={{ width: '14px', height: '14px' }} />
                              <span>Start / Activate Batch</span>
                            </button>
                          )}

                          {batch.status === BATCH_STATUS.ACTIVE && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onUpdateStatus(batch.id, BATCH_STATUS.COMPLETED);
                              }}
                              className="org-table-action-item"
                              style={{ color: 'var(--color-primary)' }}
                            >
                              <CheckCircle2 style={{ width: '14px', height: '14px' }} />
                              <span>Mark as Completed</span>
                            </button>
                          )}

                          {batch.status !== BATCH_STATUS.CANCELLED && batch.status !== BATCH_STATUS.COMPLETED && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onUpdateStatus(batch.id, BATCH_STATUS.CANCELLED);
                              }}
                              className="org-table-action-item"
                              style={{ color: 'var(--color-warning, #F59E0B)' }}
                            >
                              <XCircle style={{ width: '14px', height: '14px' }} />
                              <span>Cancel Batch Cohort</span>
                            </button>
                          )}

                          <div className="my-1 border-t" style={{ borderColor: 'var(--color-border)' }} />

                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              onDeleteBatch(batch);
                            }}
                            className="org-table-action-item danger"
                          >
                            <Trash2 style={{ width: '14px', height: '14px' }} />
                            <span>Delete Batch</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Layout (< 768px) */}
      <div className="org-batch-mobile-cards space-y-3">
        {batches.map((batch) => {
          const currentSeats = batch.learnersCount !== undefined ? batch.learnersCount : (batch.enrolledLearners ? batch.enrolledLearners.length : 0);
          const maxSeats = batch.capacity || 50;
          const pct = Math.min(100, Math.round((currentSeats / maxSeats) * 100));
          const isFull = currentSeats >= maxSeats;

          return (
            <div
              key={batch.id}
              className="p-4 rounded-xl border flex flex-col gap-3 text-left"
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1 min-w-0">
                  <span
                    className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded self-start inline-block"
                    style={{
                      backgroundColor: 'var(--color-bg-subtle)',
                      color: 'var(--color-text-muted)',
                      border: '1px solid var(--color-border)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {batch.batchId || batch.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/organization/batches/${batch.id}`)}
                    className="text-left font-display font-bold text-[14.5px] hover:underline cursor-pointer"
                    style={{ color: 'var(--color-text-primary)', background: 'transparent', border: 'none', padding: 0 }}
                  >
                    {batch.name}
                  </button>
                </div>
                <StatusBadge status={batch.status} />
              </div>

              {/* Course & Faculty Info */}
              <div className="p-2.5 rounded-lg text-[12px] space-y-1" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono font-bold text-[10.5px] px-1.5 py-0.5 rounded pill-primary">
                    {batch.courseCode}
                  </span>
                  <span className="font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>
                    {batch.courseTitle}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                  <span>Instructor: <strong style={{ color: 'var(--color-text-primary)' }}>{batch.instructor}</strong></span>
                  <button
                    type="button"
                    onClick={() => navigate(`/organization/instructors/${batch.instructorId || 'inst-001'}`)}
                    className="text-[10.5px] font-medium hover:underline"
                    style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none', padding: 0 }}
                  >
                    Profile →
                  </button>
                </div>
              </div>

              {/* Seat Utilization */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11.5px] font-mono">
                  <span style={{ color: 'var(--color-text-muted)' }}>Seat Utilization:</span>
                  <span className="font-bold" style={{ color: getCapacityColor(pct, currentSeats, maxSeats) }}>
                    {currentSeats} / {maxSeats} ({pct}%) {isFull ? '• FULL' : ''}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: getCapacityColor(pct, currentSeats, maxSeats) }}
                  />
                </div>
              </div>

              {/* Timeline */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}>
                <span>{batch.startDate} → {batch.endDate}</span>
                <span className="truncate">{batch.schedule}</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  type="button"
                  onClick={() => navigate(`/organization/batches/${batch.id}`)}
                  className="flex-1 btn-primary h-8 rounded-lg text-[12px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ExternalLink style={{ width: '13px', height: '13px' }} />
                  <span>Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEditBatch(batch)}
                  className="btn-secondary h-8 px-3 rounded-lg text-[12px] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Edit2 style={{ width: '13px', height: '13px' }} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteBatch(batch)}
                  className="btn-secondary h-8 px-3 rounded-lg text-[12px] flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--color-error)' }}
                  aria-label="Delete"
                >
                  <Trash2 style={{ width: '13px', height: '13px' }} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

export default BatchTable;
