import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { InstructorCard } from '../components/instructors/InstructorCard';
import { InstructorInviteModal } from '../components/instructors/InstructorInviteModal';
import { AssignCourseModal } from '../components/instructors/AssignCourseModal';
import { StatCard } from '../components/common/StatCard';
import { SearchBar } from '../components/common/SearchBar';
import { FilterDropdown } from '../components/common/FilterDropdown';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import {
  UserPlus,
  LayoutGrid,
  Table as TableIcon,
  BookOpen,
  GraduationCap,
  CheckCircle,
  Activity,
  Star,
  Users,
  MoreVertical,
  Edit3,
  Trash2,
  XCircle,
  X,
  RotateCcw,
} from 'lucide-react';
import { DEPARTMENTS } from '../constants/organizationConstants';
import { getInitials } from '../utils/formatters';

export const InstructorManagement = ({ data }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [workloadFilter, setWorkloadFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('view') === 'table' ? 'table' : 'cards';
    } catch {
      return 'cards';
    }
  });

  // Modals state
  const [isInviteOpen, setIsInviteOpen] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('modal') === 'add';
    } catch {
      return false;
    }
  });
  const [editingInstructor, setEditingInstructor] = useState(null);
  const [assignCourseInstructor, setAssignCourseInstructor] = useState(() => {
    try {
      if (new URLSearchParams(window.location.search).get('modal') === 'assign') {
        return (data.instructors || [])[0] || null;
      }
    } catch {
      return null;
    }
    return null;
  });
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [statusToggleCandidate, setStatusToggleCandidate] = useState(null);

  // Table action menu dropdown state
  const [activeTableMenuId, setActiveTableMenuId] = useState(null);
  const tableMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tableMenuRef.current && !tableMenuRef.current.contains(e.target)) {
        setActiveTableMenuId(null);
      }
    };
    if (activeTableMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeTableMenuId]);

  const instructors = data.instructors || [];

  // 4 Dynamic KPIs Calculation
  const totalInstructors = instructors.length;
  const activeInstructorsCount = instructors.filter((i) => i.status === 'Active').length;
  const activePercentage = totalInstructors > 0 ? Math.round((activeInstructorsCount / totalInstructors) * 100) : 100;

  const totalAssignedCourses = instructors.reduce((acc, i) => {
    const cList = i.courses || i.assignedCourses || [];
    return acc + cList.length;
  }, 0);

  const averageWorkload = useMemo(() => {
    if (totalInstructors === 0) return 0;
    const sum = instructors.reduce((acc, i) => acc + (i.workload ?? 20), 0);
    return Math.round(sum / totalInstructors);
  }, [instructors, totalInstructors]);

  const uniqueDepartmentsCount = useMemo(() => {
    const set = new Set();
    instructors.forEach((i) => {
      if (i.dept) set.add(i.dept);
    });
    return set.size || DEPARTMENTS.length;
  }, [instructors]);

  // Active filter count
  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (deptFilter !== 'ALL' ? 1 : 0) +
    (statusFilter !== 'ALL' ? 1 : 0) +
    (workloadFilter !== 'ALL' ? 1 : 0);

  // Filtered instructors
  const filteredInstructors = useMemo(() => {
    return instructors.filter((inst) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        (inst.name && inst.name.toLowerCase().includes(q)) ||
        (inst.spec && inst.spec.toLowerCase().includes(q)) ||
        (inst.email && inst.email.toLowerCase().includes(q)) ||
        (inst.qualifications && inst.qualifications.toLowerCase().includes(q)) ||
        ((inst.courses || []).some((c) => c.toLowerCase().includes(q)));

      const matchDept = deptFilter === 'ALL' || inst.dept === deptFilter;
      const matchStatus = statusFilter === 'ALL' || inst.status === statusFilter;

      let matchWorkload = true;
      const wl = inst.workload ?? 20;
      if (workloadFilter === 'OPTIMAL') {
        matchWorkload = wl <= 60;
      } else if (workloadFilter === 'BALANCED') {
        matchWorkload = wl > 60 && wl <= 80;
      } else if (workloadFilter === 'HIGH') {
        matchWorkload = wl > 80;
      }

      return matchSearch && matchDept && matchStatus && matchWorkload;
    });
  }, [instructors, search, deptFilter, statusFilter, workloadFilter]);

  const handleClearFilters = () => {
    setSearch('');
    setDeptFilter('ALL');
    setStatusFilter('ALL');
    setWorkloadFilter('ALL');
  };

  return (
    <div className="space-y-5 text-left">
      {/* SECTION 1: Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
              Instructor Management
            </h1>
            <span
              className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold pill-primary font-mono"
            >
              {totalInstructors} Faculty
            </span>
          </div>
          <p className="text-[13px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Manage faculty appointments, monitor teaching workload capacity, and assign curriculum modules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingInstructor(null);
            setIsInviteOpen(true);
          }}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 self-start sm:self-auto shrink-0 shadow-xs"
        >
          <UserPlus style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
          <span>+ Add Instructor</span>
        </button>
      </div>

      {/* SECTION 2: 4 Dynamic Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Instructors"
          value={totalInstructors}
          trend={`Across ${uniqueDepartmentsCount} departments`}
          trendType="neutral"
          iconName="GraduationCap"
        />
        <StatCard
          title="Active Instructors"
          value={activeInstructorsCount}
          trend={`${activePercentage}% active roster`}
          trendType="positive"
          iconName="CheckCircle"
        />
        <StatCard
          title="Assigned Courses"
          value={totalAssignedCourses}
          trend="Curriculum active"
          trendType="primary"
          iconName="BookOpen"
        />
        <StatCard
          title="Average Workload"
          value={`${averageWorkload}%`}
          trend={averageWorkload > 80 ? 'High capacity' : 'Optimal capacity'}
          trendType={averageWorkload > 80 ? 'warning' : 'positive'}
          iconName="Activity"
        />
      </div>

      {/* SECTION 3: Search, Filters & View Mode Toolbar */}
      <div className="surface-card p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
        <div className="flex-1 min-w-[260px]">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by instructor name, specialization, email, or course..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <FilterDropdown
            label="Department"
            value={deptFilter}
            onChange={setDeptFilter}
            options={[
              { value: 'ALL', label: 'All Departments' },
              ...DEPARTMENTS.map((d) => ({ value: d, label: d })),
            ]}
          />

          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'Inactive', label: 'Inactive' },
            ]}
          />

          <FilterDropdown
            label="Workload"
            value={workloadFilter}
            onChange={setWorkloadFilter}
            options={[
              { value: 'ALL', label: 'All Workloads' },
              { value: 'OPTIMAL', label: 'Optimal (≤60%)' },
              { value: 'BALANCED', label: 'Balanced (61-80%)' },
              { value: 'HIGH', label: 'High Load (>80%)' },
            ]}
          />

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn-secondary h-9 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer text-slate-500 hover:text-slate-800"
              title="Clear all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}

          {/* View Mode Toggle */}
          <div
            className="flex items-center border rounded-xl overflow-hidden p-0.5 ml-1"
            style={{
              borderColor: 'var(--color-border)',
              backgroundColor: 'var(--color-bg-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className="p-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1 text-[12px] font-medium"
              style={{
                backgroundColor: viewMode === 'cards' ? 'var(--color-bg-surface)' : 'transparent',
                color: viewMode === 'cards' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                boxShadow: viewMode === 'cards' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className="p-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1 text-[12px] font-medium"
              style={{
                backgroundColor: viewMode === 'table' ? 'var(--color-bg-surface)' : 'transparent',
                color: viewMode === 'table' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
              title="Table List View"
            >
              <TableIcon className="w-4 h-4" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>
        </div>
      </div>

      {/* Results Count Label */}
      <div className="flex items-center justify-between text-[12.5px] px-1" style={{ color: 'var(--color-text-muted)' }}>
        <span>
          Showing <strong>{filteredInstructors.length}</strong> of <strong>{instructors.length}</strong> instructors
        </span>
        {activeFilterCount > 0 && (
          <span className="text-[12px] font-medium" style={{ color: 'var(--color-primary)' }}>
            {activeFilterCount} active filter{activeFilterCount > 1 ? 's' : ''} applied
          </span>
        )}
      </div>

      {/* SECTION 4: Instructors Content (Card or Table) */}
      {filteredInstructors.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 shadow-xs">
          <EmptyState
            iconName="GraduationCap"
            title="No instructors match filter criteria"
            description="Adjust your search query, change department filters, or clear filters to view all faculty."
            actionText="Clear All Filters"
            onAction={handleClearFilters}
          />
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInstructors.map((instructor) => (
            <InstructorCard
              key={instructor.id}
              instructor={instructor}
              onAssignCourse={() => setAssignCourseInstructor(instructor)}
              onViewProfile={() => navigate(`/organization/instructors/${instructor.id}`)}
              onEdit={() => {
                setEditingInstructor(instructor);
                setIsInviteOpen(true);
              }}
              onToggleStatus={() => setStatusToggleCandidate(instructor)}
              onRemove={() => setDeleteCandidate(instructor)}
            />
          ))}
        </div>
      ) : (
        <div className="org-table-container surface-card rounded-2xl shadow-xs" style={{ overflowX: 'auto' }}>
          <table className="org-table" style={{ width: '100%', minWidth: '820px', tableLayout: 'fixed' }}>
            <thead>
              <tr>
                <th style={{ width: '23%' }}>Instructor Name</th>
                <th style={{ width: '18%' }}>Department</th>
                <th style={{ width: '15%' }}>Teaching Workload</th>
                <th style={{ width: '16%' }}>Assigned Courses</th>
                <th style={{ width: '12%' }}>Rating & Learners</th>
                <th style={{ width: '8%' }}>Status</th>
                <th style={{ width: '8%', textAlign: 'right', paddingRight: '16px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInstructors.map((inst) => {
                const cList = inst.courses || inst.assignedCourses || [];
                const wl = inst.workload ?? 20;

                let wlTier = 'Optimal';
                let wlBarColor = 'var(--color-primary)';
                if (wl > 80) {
                  wlTier = 'High';
                  wlBarColor = 'var(--color-warning)';
                } else if (wl > 60) {
                  wlTier = 'Balanced';
                  wlBarColor = '#6366F1';
                }

                return (
                  <tr key={inst.id}>
                    <td>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-white text-[12px]"
                            style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' }}
                          >
                            {inst.avatarText || getInitials(inst.name)}
                          </div>
                          <span
                            className={`org-status-beacon ${inst.status === 'Active' ? 'active' : 'inactive'}`}
                            style={{ bottom: '0px', right: '0px' }}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/organization/instructors/${inst.id}`)}
                            className="font-semibold text-[13px] text-left hover:underline truncate block cursor-pointer"
                            style={{ color: 'var(--color-text-primary)' }}
                            title={inst.name}
                          >
                            {inst.name}
                          </button>
                          <span className="font-mono text-[11px] block truncate" style={{ color: 'var(--color-text-muted)' }} title={inst.email}>
                            {inst.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="text-[12.5px] font-semibold truncate" style={{ color: 'var(--color-text-primary)' }} title={inst.dept}>
                        {inst.dept}
                      </div>
                      <div className="text-[11.5px] truncate mt-0.5" style={{ color: 'var(--color-text-muted)' }} title={inst.spec}>
                        {inst.spec}
                      </div>
                    </td>

                    <td>
                      <div className="space-y-1 pr-2">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span style={{ color: 'var(--color-text-muted)' }}>{wlTier}</span>
                          <span className="font-mono font-bold" style={{ color: wlBarColor }}>{wl}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-border)' }}>
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, wl)}%`,
                              backgroundColor: wlBarColor,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="flex flex-wrap items-center gap-1">
                        {cList.length === 0 ? (
                          <span className="text-[11.5px] italic text-slate-400">None</span>
                        ) : (
                          <>
                            {cList.slice(0, 2).map((code) => (
                              <span key={code} className="org-course-chip text-[10.5px] px-1.5 py-0.2">
                                {code}
                              </span>
                            ))}
                            {cList.length > 2 && (
                              <span
                                onClick={() => navigate(`/organization/instructors/${inst.id}`)}
                                className="org-course-chip-more text-[10.5px] px-1.5 py-0.2 cursor-pointer"
                              >
                                +{cList.length - 2}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="text-[12px]">
                        <div className="flex items-center gap-1 font-medium" style={{ color: 'var(--color-text-primary)' }}>
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{inst.rating || '4.8'}</span>
                        </div>
                        <span className="text-[11px] block mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          {inst.assignedLearners ?? 0} Learners
                        </span>
                      </div>
                    </td>

                    <td>
                      <StatusBadge status={inst.status} />
                    </td>

                    <td className="text-right" style={{ paddingRight: '16px' }}>
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setActiveTableMenuId(activeTableMenuId === inst.id ? null : inst.id)}
                            className="org-btn-icon btn-secondary flex items-center justify-center cursor-pointer rounded-lg"
                            style={{ width: '30px', height: '30px' }}
                            title="Actions menu"
                          >
                            <MoreVertical className="w-4 h-4 text-slate-500" />
                          </button>

                          {activeTableMenuId === inst.id && (
                            <div className="org-table-actions-menu" ref={tableMenuRef}>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableMenuId(null);
                                  navigate(`/organization/instructors/${inst.id}`);
                                }}
                                className="org-table-action-item"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                                <span>View Profile</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableMenuId(null);
                                  setAssignCourseInstructor(inst);
                                }}
                                className="org-table-action-item"
                              >
                                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                                <span>Assign Course</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableMenuId(null);
                                  setEditingInstructor(inst);
                                  setIsInviteOpen(true);
                                }}
                                className="org-table-action-item"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                <span>Edit Instructor</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableMenuId(null);
                                  setStatusToggleCandidate(inst);
                                }}
                                className="org-table-action-item"
                              >
                                {inst.status === 'Active' ? (
                                  <>
                                    <XCircle className="w-3.5 h-3.5 text-amber-500" />
                                    <span>Deactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Activate</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTableMenuId(null);
                                  setDeleteCandidate(inst);
                                }}
                                className="org-table-action-item danger"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                <span>Remove Instructor</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 5: Modals, Drawers & Confirmation Dialogs */}
      {/* Add / Edit Instructor Modal */}
      <InstructorInviteModal
        isOpen={isInviteOpen}
        onClose={() => {
          setIsInviteOpen(false);
          setEditingInstructor(null);
        }}
        initialData={editingInstructor}
        onInvite={data.inviteInstructor}
        onUpdate={data.updateInstructor}
      />

      {/* Assign Course Modal */}
      <AssignCourseModal
        isOpen={!!assignCourseInstructor}
        onClose={() => setAssignCourseInstructor(null)}
        instructor={assignCourseInstructor}
        courses={data.courses}
        onAssign={(instructorId, courseCode) => {
          data.assignCourseToInstructor(instructorId, courseCode);
          setAssignCourseInstructor(null);
        }}
      />


      {/* Status Toggle Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!statusToggleCandidate}
        onClose={() => setStatusToggleCandidate(null)}
        onConfirm={() => {
          if (statusToggleCandidate) {
            data.toggleInstructorStatus(statusToggleCandidate.id);
            setStatusToggleCandidate(null);
          }
        }}
        title={`${statusToggleCandidate?.status === 'Active' ? 'Deactivate' : 'Activate'} Faculty Member`}
        message={
          statusToggleCandidate?.status === 'Active'
            ? `Are you sure you want to deactivate "${statusToggleCandidate?.name}"? Deactivating will suspend access to course rosters and grading, but all curriculum assignments and teaching records will be preserved.`
            : `Reactivate "${statusToggleCandidate?.name}"? This faculty member will regain full teaching privileges and grading access.`
        }
        confirmText={statusToggleCandidate?.status === 'Active' ? 'Confirm Deactivation' : 'Confirm Activation'}
        isDestructive={statusToggleCandidate?.status === 'Active'}
      />

      {/* Remove Instructor Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (deleteCandidate) {
            data.removeInstructor(deleteCandidate.id);
            setDeleteCandidate(null);
          }
        }}
        title="Remove Instructor"
        message={`Are you sure you want to permanently remove "${deleteCandidate?.name}" from the faculty directory? Any active course assignments will become unassigned and require re-allocation.`}
        confirmText="Remove Instructor"
        isDestructive={true}
      />
    </div>
  );
};

export default InstructorManagement;
