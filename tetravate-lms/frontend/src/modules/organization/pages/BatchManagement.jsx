import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Download,
  Calendar,
  Users,
  Clock,
  CheckCircle,
  PlayCircle,
  Filter,
  RotateCcw,
  Search,
  Plus,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { BatchTable } from '../components/batches/BatchTable';
import { BatchFormWizardModal } from '../components/batches/BatchFormWizardModal';
import { AssignInstructorModal } from '../components/batches/AssignInstructorModal';
import { EnrollLearnerModal } from '../components/batches/EnrollLearnerModal';
import { exportToCsv } from '../utils/exportCsv';
import { BATCH_STATUS } from '../constants/organizationConstants';

export const BatchManagement = ({ data }) => {
  const navigate = useNavigate();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [instructorFilter, setInstructorFilter] = useState('ALL');

  // Modals & Dialogs State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [assigningBatch, setAssigningBatch] = useState(null);
  const [managingBatch, setManagingBatch] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);

  // Available Filter Options
  const courseOptions = useMemo(() => {
    const map = new Map();
    data.batches.forEach((b) => {
      if (b.courseCode) {
        map.set(b.courseCode, `${b.courseCode}: ${b.courseTitle}`);
      }
    });
    return Array.from(map.entries()).map(([code, label]) => ({ value: code, label }));
  }, [data.batches]);

  const instructorOptions = useMemo(() => {
    const set = new Set();
    data.batches.forEach((b) => {
      if (b.instructor) set.add(b.instructor);
    });
    return Array.from(set).map((inst) => ({ value: inst, label: inst }));
  }, [data.batches]);

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (search.trim()) count++;
    if (statusFilter !== 'ALL') count++;
    if (courseFilter !== 'ALL') count++;
    if (instructorFilter !== 'ALL') count++;
    return count;
  }, [search, statusFilter, courseFilter, instructorFilter]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCourseFilter('ALL');
    setInstructorFilter('ALL');
  };

  // Filtered batches list
  const filteredBatches = useMemo(() => {
    return data.batches.filter((b) => {
      const q = search.toLowerCase();
      const matchSearch =
        !search.trim() ||
        b.name.toLowerCase().includes(q) ||
        (b.batchId && b.batchId.toLowerCase().includes(q)) ||
        b.courseCode.toLowerCase().includes(q) ||
        b.courseTitle.toLowerCase().includes(q) ||
        b.instructor.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
      const matchCourse = courseFilter === 'ALL' || b.courseCode === courseFilter;
      const matchInstructor = instructorFilter === 'ALL' || b.instructor === instructorFilter;

      return matchSearch && matchStatus && matchCourse && matchInstructor;
    });
  }, [data.batches, search, statusFilter, courseFilter, instructorFilter]);

  // Real-Data KPI Card metrics
  const totalBatches = data.batches.length;
  const activeBatches = data.batches.filter((b) => b.status === 'Active').length;
  const upcomingBatches = data.batches.filter((b) => b.status === 'Upcoming').length;
  const completedBatches = data.batches.filter((b) => b.status === 'Completed').length;

  // Export filtered batches to CSV
  const handleExportBatches = () => {
    const exportData = filteredBatches.map((b) => {
      const currentLearners = b.enrolledLearners ? b.enrolledLearners.length : (b.learnersCount || 0);
      const cap = b.capacity || 50;
      const utilPct = Math.round((currentLearners / cap) * 100);

      return {
        'Batch ID': b.batchId || b.id,
        'Batch Name': b.name,
        'Associated Course': `${b.courseCode} – ${b.courseTitle}`,
        'Lead Instructor': b.instructor,
        'Start Date': b.startDate,
        'End Date': b.endDate,
        'Weekly Schedule': b.schedule,
        'Enrolled Learners': currentLearners,
        'Seat Capacity': cap,
        'Seat Utilization': `${utilPct}%`,
        Status: b.status,
      };
    });
    exportToCsv(exportData, 'tetravate_cohort_batches_roster');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in pb-12">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div
            className="text-[11px] font-mono tracking-wider uppercase font-semibold mb-1"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Organization / Batch Management
          </div>
          <h1
            className="font-display font-bold text-[24px] tracking-tight"
            style={{ color: 'var(--color-text-primary)' }}
          >
            Batch Management
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Create and manage training cohorts, schedules, instructors and learner capacity.
          </p>
        </div>

        {/* Right-Side Actions */}
        <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportBatches}
            className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 transition-colors"
          >
            <Download style={{ width: '15px', height: '15px', color: 'var(--color-primary)' }} />
            <span>Export Batches</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 transition-colors"
          >
            <Plus style={{ width: '15px', height: '15px' }} />
            <span>Create Batch</span>
          </button>
        </div>
      </div>

      {/* 2. Four Real-Data Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Batches"
          value={totalBatches}
          trend={`${totalBatches} training cohorts`}
          trendType="neutral"
          iconName="Layers"
        />
        <StatCard
          title="Active Batches"
          value={activeBatches}
          trend="Currently in session"
          trendType="positive"
          iconName="PlayCircle"
        />
        <StatCard
          title="Upcoming Batches"
          value={upcomingBatches}
          trend="Scheduled ahead"
          trendType="primary"
          iconName="Calendar"
        />
        <StatCard
          title="Completed Batches"
          value={completedBatches}
          trend="Graduated cohorts"
          trendType="neutral"
          iconName="CheckCircle"
        />
      </div>

      {/* 3. Redesigned Search & Filters Toolbar */}
      <div
        className="p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderColor: 'var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/* Left: Search Bar */}
        <div className="relative w-full md:max-w-xs">
          <Search
            style={{
              width: '15px',
              height: '15px',
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch, ID, course, or instructor..."
            className="input-field pl-9 h-9 text-[12.5px]"
          />
        </div>

        {/* Right: Multi-Criteria Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field h-9 text-[12px] px-2.5 py-1 font-medium cursor-pointer w-auto"
            aria-label="Filter by Status"
          >
            <option value="ALL">All Statuses</option>
            <option value={BATCH_STATUS.ACTIVE}>Active</option>
            <option value={BATCH_STATUS.UPCOMING}>Upcoming</option>
            <option value={BATCH_STATUS.COMPLETED}>Completed</option>
            <option value={BATCH_STATUS.CANCELLED}>Cancelled</option>
          </select>

          {/* Course Filter */}
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="input-field h-9 text-[12px] px-2.5 py-1 font-medium cursor-pointer w-auto max-w-[180px] truncate"
            aria-label="Filter by Course"
          >
            <option value="ALL">All Courses</option>
            {courseOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Instructor Filter */}
          <select
            value={instructorFilter}
            onChange={(e) => setInstructorFilter(e.target.value)}
            className="input-field h-9 text-[12px] px-2.5 py-1 font-medium cursor-pointer w-auto"
            aria-label="Filter by Instructor"
          >
            <option value="ALL">All Instructors</option>
            {instructorOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Clear Filters Button */}
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn-secondary h-9 px-2.5 rounded-xl text-[12px] cursor-pointer flex items-center gap-1.5"
              title="Reset all filters"
            >
              <RotateCcw style={{ width: '13px', height: '13px' }} />
              <span className="hidden sm:inline">Reset</span>
              <span
                className="w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold text-[10px]"
                style={{ backgroundColor: 'var(--color-primary)', color: '#FFFFFF' }}
              >
                {activeFiltersCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 4. Batch Table or Empty State */}
      {filteredBatches.length === 0 ? (
        <div
          className="p-6 rounded-2xl border"
          style={{
            backgroundColor: 'var(--color-bg-surface)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <EmptyState
            iconName="Layers"
            title="No cohort batches found"
            description={
              activeFiltersCount > 0
                ? 'No batch cohorts matched your active search or filter criteria. Try clearing filters.'
                : 'Establish a new training cohort to organize students, allocate faculty, and schedule lectures.'
            }
            actionText={activeFiltersCount > 0 ? 'Clear All Filters' : '+ Create First Batch'}
            onAction={activeFiltersCount > 0 ? handleResetFilters : () => setIsCreateOpen(true)}
          />
        </div>
      ) : (
        <BatchTable
          batches={filteredBatches}
          onEditBatch={(b) => setEditingBatch(b)}
          onAssignInstructor={(b) => setAssigningBatch(b)}
          onManageLearners={(b) => setManagingBatch(b)}
          onUpdateStatus={(batchId, newStatus) => data.updateBatchStatus(batchId, newStatus)}
          onDeleteBatch={(b) => setDeleteCandidate(b)}
        />
      )}

      {/* 5. Modals & Confirmation Dialogs */}

      {/* Create Batch Modal */}
      <BatchFormWizardModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={data.createBatch}
        batch={null}
        courses={data.courses}
        instructors={data.instructors}
      />

      {/* Edit Batch Modal */}
      <BatchFormWizardModal
        isOpen={!!editingBatch}
        onClose={() => setEditingBatch(null)}
        onSubmit={(updatedData) => {
          if (editingBatch) {
            data.updateBatch(editingBatch.id, updatedData);
            setEditingBatch(null);
          }
        }}
        batch={editingBatch}
        courses={data.courses}
        instructors={data.instructors}
      />

      {/* Assign Instructor Modal */}
      <AssignInstructorModal
        isOpen={!!assigningBatch}
        onClose={() => setAssigningBatch(null)}
        batch={assigningBatch}
        instructors={data.instructors}
        onAssign={data.assignBatchInstructor}
      />

      {/* Enroll Learner Modal */}
      <EnrollLearnerModal
        isOpen={!!managingBatch}
        onClose={() => setManagingBatch(null)}
        batch={managingBatch}
        learners={data.learners}
        onEnroll={data.enrollLearnerInBatch}
      />

      {/* Delete Batch Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (deleteCandidate) {
            data.deleteBatch(deleteCandidate.id);
            setDeleteCandidate(null);
          }
        }}
        title="Permanently Delete Cohort Batch"
        message={`Are you sure you want to delete "${deleteCandidate?.name}" (${deleteCandidate?.batchId || deleteCandidate?.id})? This will disband the cohort roster and cancel scheduled sessions.`}
        confirmText="Delete Cohort"
      />
    </div>
  );
};

export default BatchManagement;
