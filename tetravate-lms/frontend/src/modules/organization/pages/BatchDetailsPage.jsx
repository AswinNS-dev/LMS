import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  GraduationCap,
  BookOpen,
  Edit2,
  Trash2,
  CheckCircle2,
  PlayCircle,
  XCircle,
  Plus,
  ExternalLink,
  ShieldCheck,
  UserX,
  MapPin,
  Globe,
  Award,
  Layers,
  Search,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { BatchFormWizardModal } from '../components/batches/BatchFormWizardModal';
import { AssignInstructorModal } from '../components/batches/AssignInstructorModal';
import { EnrollLearnerModal } from '../components/batches/EnrollLearnerModal';
import { BATCH_STATUS } from '../constants/organizationConstants';

export const BatchDetailsPage = ({ data }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'overview';

  // Find target batch
  const batch = useMemo(() => {
    return data.batches.find((b) => b.id === id || b.batchId === id);
  }, [data.batches, id]);

  // Modals & Confirmation States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const [learnerToRemove, setLearnerToRemove] = useState(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [learnerSearch, setLearnerSearch] = useState('');

  if (!batch) {
    return (
      <div className="space-y-6 text-left py-12">
        <button
          type="button"
          onClick={() => navigate('/organization/batches')}
          className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
        >
          <ArrowLeft style={{ width: '15px', height: '15px' }} />
          <span>Back to Batches</span>
        </button>
        <div
          className="surface-card p-8 rounded-2xl border text-center max-w-lg mx-auto"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <h2 className="font-display font-bold text-[18px]" style={{ color: 'var(--color-text-primary)' }}>
            Batch Cohort Not Found
          </h2>
          <p className="text-[13px] mt-2 mb-4" style={{ color: 'var(--color-text-muted)' }}>
            The requested batch cohort identifier "{id}" does not exist or has been removed.
          </p>
          <button
            type="button"
            onClick={() => navigate('/organization/batches')}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Return to Batch Directory
          </button>
        </div>
      </div>
    );
  }

  // Target Course & Instructor details
  const course = data.courses.find((c) => c.code === batch.courseCode) || {
    code: batch.courseCode,
    title: batch.courseTitle,
    category: 'Engineering Curriculum',
    level: 'Advanced',
    duration: '10 Weeks',
    modulesCount: 4,
  };

  const instructor = data.instructors.find(
    (i) => i.id === batch.instructorId || i.name === batch.instructor
  ) || {
    id: batch.instructorId || 'inst-001',
    name: batch.instructor,
    dept: 'Software Engineering',
    email: `${batch.instructor?.toLowerCase().replace(/\s+/g, '.')}@apextech.edu`,
    qualifications: 'Faculty Instructor & Systems Specialist',
    workload: 75,
  };

  const enrolledLearners = batch.enrolledLearners || [];
  const currentSeats = batch.learnersCount !== undefined ? batch.learnersCount : (enrolledLearners.length || 0);
  const maxSeats = batch.capacity || 50;
  const availableSeats = Math.max(0, maxSeats - currentSeats);
  const pctUtilization = Math.min(100, Math.round((currentSeats / maxSeats) * 100));
  const isFull = currentSeats >= maxSeats;

  const filteredEnrolledLearners = enrolledLearners.filter((l) => {
    if (!learnerSearch.trim()) return true;
    const q = learnerSearch.toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      (l.email && l.email.toLowerCase().includes(q)) ||
      (l.learnerId && l.learnerId.toLowerCase().includes(q))
    );
  });

  const getCapacityColor = (pct) => {
    if (isFull) return 'var(--color-emerald, #10B981)';
    if (pct >= 85) return 'var(--color-warning, #F59E0B)';
    if (pct >= 60) return 'var(--color-primary, #2563EB)';
    return 'var(--color-info, #0EA5E9)';
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'learners', label: 'Learners', count: enrolledLearners.length, icon: Users },
    { id: 'schedule', label: 'Schedule & Timetable', icon: Calendar },
    { id: 'instructor', label: 'Lead Faculty', icon: GraduationCap },
    { id: 'activity', label: 'Activity & Audit', icon: ShieldCheck },
  ];

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleDeleteConfirm = () => {
    data.deleteBatch(batch.id);
    navigate('/organization/batches');
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in pb-12">
      {/* 1. Header Navigation Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/organization/batches')}
            className="flex items-center gap-1.5 text-[12.5px] font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none', padding: 0 }}
          >
            <ArrowLeft style={{ width: '15px', height: '15px' }} />
            <span>Back to Batches</span>
          </button>

          <div
            className="text-[11px] font-mono tracking-wider uppercase font-semibold"
            style={{ color: 'var(--color-text-muted)' }}
          >
            TETRAVATE / BATCHES / {batch.batchId || batch.id}
          </div>
        </div>

        {/* Identity & Main Actions Banner */}
        <div
          className="p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          style={{
            backgroundColor: 'var(--color-bg-surface)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div className="flex items-start gap-4 min-w-0">
            <div
              className="w-13 h-13 rounded-2xl flex items-center justify-center font-bold text-[20px] flex-shrink-0"
              style={{
                backgroundColor: 'var(--color-admin-navy, #0B1120)',
                color: '#FFFFFF',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <Layers style={{ width: '26px', height: '26px', color: '#60A5FA' }} />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1
                  className="font-display font-bold text-[22px] tracking-tight"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {batch.name}
                </h1>
                <StatusBadge status={batch.status} />
              </div>

              <div className="flex items-center gap-2 flex-wrap text-[12px]">
                <span
                  className="font-mono font-bold px-2 py-0.5 rounded inline-block"
                  style={{
                    backgroundColor: 'var(--color-primary-soft, rgba(37, 99, 235, 0.1))',
                    color: 'var(--color-primary, #2563EB)',
                    border: '1px solid var(--color-primary-border, rgba(37, 99, 235, 0.2))',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {batch.batchId || batch.id}
                </span>

                <span
                  className="font-mono font-bold px-2 py-0.5 rounded inline-block"
                  style={{
                    backgroundColor: 'var(--color-bg-subtle)',
                    color: 'var(--color-text-primary)',
                    border: '1px solid var(--color-border)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {batch.courseCode}
                </span>

                <span style={{ color: 'var(--color-text-muted)' }}>•</span>

                <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                  {batch.courseTitle}
                </span>

                <span style={{ color: 'var(--color-text-muted)' }}>•</span>

                <span style={{ color: 'var(--color-text-muted)' }}>
                  Lead: <strong style={{ color: 'var(--color-text-primary)' }}>{batch.instructor}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
            >
              <Edit2 style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
              <span>Edit Batch</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAssignOpen(true)}
              className="btn-secondary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
            >
              <GraduationCap style={{ width: '14px', height: '14px', color: 'var(--color-primary)' }} />
              <span>Assign Instructor</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEnrollOpen(true)}
              disabled={isFull}
              className={`btn-primary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 ${
                isFull ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Plus style={{ width: '14px', height: '14px' }} />
              <span>Enroll Learner</span>
            </button>

            {/* Status Transition Toggle */}
            {batch.status === BATCH_STATUS.UPCOMING && (
              <button
                type="button"
                onClick={() => data.updateBatchStatus(batch.id, BATCH_STATUS.ACTIVE)}
                className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1"
                style={{ color: 'var(--color-emerald, #10B981)' }}
                title="Start Cohort"
              >
                <PlayCircle style={{ width: '14px', height: '14px' }} />
                <span>Start Batch</span>
              </button>
            )}

            {batch.status === BATCH_STATUS.ACTIVE && (
              <button
                type="button"
                onClick={() => data.updateBatchStatus(batch.id, BATCH_STATUS.COMPLETED)}
                className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1"
                style={{ color: 'var(--color-primary)' }}
                title="Mark Completed"
              >
                <CheckCircle2 style={{ width: '14px', height: '14px' }} />
                <span>Complete</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsDeleteConfirmOpen(true)}
              className="btn-secondary h-9 px-3 rounded-xl text-[12.5px] cursor-pointer flex items-center justify-center"
              style={{ color: 'var(--color-error)' }}
              title="Delete Batch Cohort"
            >
              <Trash2 style={{ width: '14px', height: '14px' }} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Four Batch Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Seats */}
        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="space-y-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
              Total Quota Seats
            </span>
            <div className="font-display font-bold text-[22px]" style={{ color: 'var(--color-text-primary)' }}>
              {maxSeats}
            </div>
            <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>
              Allocated cohort limit
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center pill-primary flex-shrink-0">
            <Users style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Enrolled Learners */}
        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="space-y-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
              Enrolled Learners
            </span>
            <div className="font-display font-bold text-[22px]" style={{ color: 'var(--color-text-primary)' }}>
              {currentSeats}
            </div>
            <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>
              Confirmed students
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center pill-primary flex-shrink-0">
            <BookOpen style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Available Seats */}
        <div
          className="p-4 rounded-xl border flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="space-y-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
              Available Seats
            </span>
            <div
              className="font-display font-bold text-[22px]"
              style={{ color: availableSeats === 0 ? 'var(--color-warning)' : 'var(--color-text-primary)' }}
            >
              {availableSeats}
            </div>
            <span className="text-[11px] block" style={{ color: availableSeats === 0 ? 'var(--color-warning)' : 'var(--color-text-muted)' }}>
              {availableSeats === 0 ? 'Cohort is full' : 'Open for registration'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center pill-primary flex-shrink-0">
            <Clock style={{ width: '18px', height: '18px' }} />
          </div>
        </div>

        {/* Seat Utilization */}
        <div
          className="p-4 rounded-xl border flex flex-col justify-between"
          style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium" style={{ color: 'var(--color-text-muted)' }}>
              Seat Utilization
            </span>
            <span className="font-mono font-bold text-[14px]" style={{ color: getCapacityColor(pctUtilization) }}>
              {pctUtilization}%
            </span>
          </div>

          <div className="space-y-1 mt-2">
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pctUtilization}%`,
                  backgroundColor: getCapacityColor(pctUtilization),
                }}
              />
            </div>
            <span className="text-[10.5px] block font-mono" style={{ color: 'var(--color-text-muted)' }}>
              {currentSeats} of {maxSeats} seats reserved
            </span>
          </div>
        </div>
      </div>

      {/* 3. Horizontal Subview Tabs */}
      <div
        className="flex items-center gap-1 border-b overflow-x-auto custom-scroll"
        style={{ borderColor: 'var(--color-border)' }}
      >
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className="flex items-center gap-2 px-4 py-3 text-[13px] font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap"
              style={{
                borderColor: isActive ? 'var(--color-primary)' : 'transparent',
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
                background: 'transparent',
              }}
            >
              <Icon style={{ width: '15px', height: '15px' }} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className="font-mono text-[10.5px] px-1.5 py-0.2 rounded-full"
                  style={{
                    backgroundColor: isActive ? 'var(--color-primary)' : 'var(--color-bg-subtle)',
                    color: isActive ? '#FFFFFF' : 'var(--color-text-muted)',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Tab Content Subviews */}

      {/* Tab: Overview */}
      {currentTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-in fade-in">
          {/* Main 2-column description & curriculum details */}
          <div className="lg:col-span-2 space-y-5">
            {/* Cohort Description Card */}
            <div
              className="p-5 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
            >
              <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
                Cohort Overview &amp; Learning Objectives
              </h3>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
                {batch.description ||
                  'Specialized intensive cohort established for enterprise training, providing hands-on lab sandbox access and weekly synchronous lecture sessions.'}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t text-[12.5px]" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex items-center gap-2">
                  <MapPin style={{ width: '15px', height: '15px', color: 'var(--color-primary)', flexShrink: 0 }} />
                  <span style={{ color: 'var(--color-text-muted)' }}>Location:</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>{batch.location || 'Virtual Pod A'}</strong>
                </div>
                <div className="hidden sm:block text-[var(--color-border)]">•</div>
                <div className="flex items-center gap-2">
                  <Globe style={{ width: '15px', height: '15px', color: 'var(--color-primary)', flexShrink: 0 }} />
                  <span style={{ color: 'var(--color-text-muted)' }}>Timezone:</span>
                  <span className="font-mono text-[12px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
                    {batch.timezone || 'America/New_York (EST)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Course Information Card */}
            <div
              className="p-5 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                  <BookOpen style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
                  <span>Bound Curriculum: {course.code}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('/organization/courses')}
                  className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none' }}
                >
                  <span>Course Catalog</span>
                  <ExternalLink style={{ width: '12px', height: '12px' }} />
                </button>
              </div>

              <div className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded pill-primary">
                      {course.code}
                    </span>
                    <strong className="text-[13.5px]" style={{ color: 'var(--color-text-primary)' }}>
                      {course.title}
                    </strong>
                  </div>
                  <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                    Category: {course.category || 'Software Engineering'} • Level: {course.level || 'Intermediate'} • {course.duration || '8 Weeks'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Instructor & Schedule Sidebar Cards */}
          <div className="space-y-5">
            {/* Assigned Faculty Card */}
            <div
              className="p-5 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-[14.5px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                  <GraduationCap style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
                  <span>Lead Faculty Member</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(true)}
                  className="text-[11.5px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none' }}
                >
                  Reassign
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-[13px] flex-shrink-0"
                  style={{ backgroundColor: 'var(--color-admin-navy, #0B1120)', color: '#FFFFFF' }}
                >
                  {batch.instructor?.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'IN'}
                </div>
                <div className="min-w-0">
                  <strong className="text-[13.5px] block truncate" style={{ color: 'var(--color-text-primary)' }}>
                    {batch.instructor}
                  </strong>
                  <span className="text-[11.5px] block truncate" style={{ color: 'var(--color-text-muted)' }}>
                    {instructor.dept || 'Engineering Faculty'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t text-[12px] space-y-1" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Workload:</span>
                  <span className="font-mono font-bold" style={{ color: 'var(--color-primary)' }}>
                    {instructor.workload || 75}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/organization/instructors/${batch.instructorId || 'inst-001'}`)}
                  className="text-[12px] font-semibold flex items-center gap-1 hover:underline cursor-pointer mt-1"
                  style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none', padding: 0 }}
                >
                  <span>View Full Instructor Profile →</span>
                </button>
              </div>
            </div>

            {/* Quick Timeline Card */}
            <div
              className="p-5 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
            >
              <h3 className="font-display font-bold text-[14.5px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                <Clock style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
                <span>Session Timetable</span>
              </h3>

              <div className="text-[12.5px] space-y-2">
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Days:</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>
                    {batch.days?.join(', ') || 'Mon, Wed'}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Timing:</span>
                  <strong style={{ color: 'var(--color-text-primary)' }}>
                    {batch.timeSlot || '10:00 AM – 12:00 PM'}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: 'var(--color-text-muted)' }}>Dates:</span>
                  <span className="font-mono text-[11.5px]" style={{ color: 'var(--color-text-primary)' }}>
                    {batch.startDate} → {batch.endDate}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Learners */}
      {currentTab === 'learners' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Toolbar */}
          <div
            className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="relative w-full sm:max-w-xs">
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
                value={learnerSearch}
                onChange={(e) => setLearnerSearch(e.target.value)}
                placeholder="Search enrolled learners..."
                className="input-field pl-9 h-9 text-[12.5px]"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="text-[12px] font-mono">
                <span style={{ color: 'var(--color-text-muted)' }}>Enrolled: </span>
                <strong style={{ color: 'var(--color-text-primary)' }}>
                  {currentSeats} / {maxSeats}
                </strong>
              </div>

              <button
                type="button"
                onClick={() => setIsEnrollOpen(true)}
                disabled={isFull}
                className={`btn-primary h-9 px-3.5 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 ${
                  isFull ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <Plus style={{ width: '14px', height: '14px' }} />
                <span>+ Enroll Learner</span>
              </button>
            </div>
          </div>

          {/* Enrolled Learners Table */}
          <div
            className="p-4 rounded-2xl border overflow-x-auto custom-scroll"
            style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
          >
            {filteredEnrolledLearners.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Users style={{ width: '32px', height: '32px', color: 'var(--color-text-muted)', margin: '0 auto' }} />
                <h4 className="font-semibold text-[14px]" style={{ color: 'var(--color-text-primary)' }}>
                  No Enrolled Learners Found
                </h4>
                <p className="text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
                  {enrolledLearners.length === 0
                    ? 'No learners are currently assigned to this cohort batch.'
                    : 'No enrolled learners match your search query.'}
                </p>
                {enrolledLearners.length === 0 && !isFull && (
                  <button
                    type="button"
                    onClick={() => setIsEnrollOpen(true)}
                    className="btn-primary h-8 px-3 rounded-lg text-[12px] mt-2 cursor-pointer"
                  >
                    + Enroll First Learner
                  </button>
                )}
              </div>
            ) : (
              <table className="org-table w-full text-left border-collapse" style={{ minWidth: '700px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '30%', padding: '10px 14px' }}>Learner</th>
                    <th style={{ width: '20%', padding: '10px 14px' }}>Learner ID</th>
                    <th style={{ width: '18%', padding: '10px 14px' }}>Enrollment Date</th>
                    <th style={{ width: '18%', padding: '10px 14px' }}>Curriculum Progress</th>
                    <th style={{ width: '14%', padding: '10px 14px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEnrolledLearners.map((lrn) => (
                    <tr key={lrn.id || lrn.learnerId} className="org-table-row">
                      <td style={{ padding: '12px 14px' }}>
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[11px] flex-shrink-0"
                            style={{ backgroundColor: 'var(--color-admin-navy, #0B1120)', color: '#FFFFFF' }}
                          >
                            {lrn.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => navigate(`/organization/learners/${lrn.id}`)}
                              className="font-semibold text-[13px] hover:underline cursor-pointer text-left block"
                              style={{ color: 'var(--color-text-primary)', background: 'transparent', border: 'none', padding: 0 }}
                            >
                              {lrn.name}
                            </button>
                            <span className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                              {lrn.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <span
                          className="font-mono text-[11px] font-bold px-2 py-0.5 rounded"
                          style={{
                            backgroundColor: 'var(--color-bg-subtle)',
                            color: 'var(--color-text-muted)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          {lrn.learnerId || lrn.id}
                        </span>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <span className="font-mono text-[11.5px]" style={{ color: 'var(--color-text-primary)' }}>
                          {lrn.enrolledDate || '2026-09-15'}
                        </span>
                      </td>

                      <td style={{ padding: '12px 14px' }}>
                        <div className="space-y-1 w-28">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span style={{ color: 'var(--color-text-muted)' }}>Progress</span>
                            <span className="font-bold" style={{ color: 'var(--color-primary)' }}>
                              {lrn.progress || 0}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${lrn.progress || 0}%`,
                                backgroundColor: (lrn.progress || 0) >= 80 ? 'var(--color-emerald, #10B981)' : 'var(--color-primary)',
                              }}
                            />
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/organization/learners/${lrn.id}`)}
                            className="text-[12px] font-semibold hover:underline cursor-pointer"
                            style={{ color: 'var(--color-primary)', background: 'transparent', border: 'none', padding: 0 }}
                          >
                            Profile
                          </button>
                          <span style={{ color: 'var(--color-border)' }}>|</span>
                          <button
                            type="button"
                            onClick={() => setLearnerToRemove(lrn)}
                            className="text-[12px] font-medium hover:underline cursor-pointer"
                            style={{ color: 'var(--color-error)', background: 'transparent', border: 'none', padding: 0 }}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Schedule */}
      {currentTab === 'schedule' && (
        <div className="space-y-5 animate-in fade-in">
          <div
            className="p-5 rounded-2xl border space-y-4"
            style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
          >
            <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <Calendar style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
              <span>Weekly Synchronous Lecture Schedule</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border space-y-2" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                  Active Meeting Cadence
                </span>
                <p className="font-semibold text-[14px]" style={{ color: 'var(--color-text-primary)' }}>
                  {batch.schedule || `${batch.days?.join(', ')} • ${batch.timeSlot}`}
                </p>
                <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                  Live interactive lectures and hands-on laboratory cluster work.
                </p>
              </div>

              <div className="p-4 rounded-xl border space-y-2" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--color-emerald, #10B981)' }}>
                  Laboratory Environment
                </span>
                <p className="font-semibold text-[14px]" style={{ color: 'var(--color-text-primary)' }}>
                  {batch.location || 'Cluster Pod Sandbox Alpha'}
                </p>
                <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                  Dedicated isolated multi-tenant sandbox instance with pre-configured developer dependencies.
                </p>
              </div>
            </div>

            {/* Timetable Milestones */}
            <div className="pt-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
              <h4 className="font-semibold text-[13.5px] mb-3" style={{ color: 'var(--color-text-primary)' }}>
                Cohort Key Milestones
              </h4>
              <div className="space-y-2 text-[12.5px]">
                <div className="flex items-center justify-between p-2.5 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
                  <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>Cohort Orientation &amp; Lab Booting</span>
                  <span className="font-mono text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>{batch.startDate}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
                  <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>Midterm Attestation &amp; Project Sign-Off</span>
                  <span className="font-mono text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>Midway Point</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
                  <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>Final Certification Exam &amp; Cohort Graduation</span>
                  <span className="font-mono text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>{batch.endDate}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Instructor */}
      {currentTab === 'instructor' && (
        <div className="space-y-5 animate-in fade-in">
          <div
            className="p-5 rounded-2xl border space-y-4"
            style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
                <GraduationCap style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
                <span>Assigned Faculty Member</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAssignOpen(true)}
                className="btn-secondary h-8 px-3 rounded-lg text-[12px] cursor-pointer"
              >
                Change Instructor
              </button>
            </div>

            <div className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-[16px] flex-shrink-0"
                  style={{ backgroundColor: 'var(--color-admin-navy, #0B1120)', color: '#FFFFFF' }}
                >
                  {batch.instructor?.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'IN'}
                </div>
                <div>
                  <h4 className="font-semibold text-[14.5px]" style={{ color: 'var(--color-text-primary)' }}>
                    {batch.instructor}
                  </h4>
                  <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
                    {instructor.email} • {instructor.dept || 'Engineering Faculty'}
                  </p>
                  <p className="text-[12px] mt-1" style={{ color: 'var(--color-text-body)' }}>
                    {instructor.qualifications || 'Certified Professional Faculty Instructor'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/organization/instructors/${batch.instructorId || 'inst-001'}`)}
                className="btn-primary h-8 px-3 rounded-lg text-[12px] flex items-center gap-1 cursor-pointer self-start sm:self-auto"
              >
                <span>View Full Profile</span>
                <ExternalLink style={{ width: '12px', height: '12px' }} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Activity & Audit */}
      {currentTab === 'activity' && (
        <div className="space-y-4 animate-in fade-in">
          <div
            className="p-5 rounded-2xl border space-y-3"
            style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}
          >
            <h3 className="font-display font-bold text-[15px] flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <ShieldCheck style={{ width: '16px', height: '16px', color: 'var(--color-primary)' }} />
              <span>Audit Trail &amp; Cohort History</span>
            </h3>

            <div className="space-y-2.5 pt-2">
              {(batch.activityLog || [
                {
                  id: 'act-1',
                  event: 'Cohort Batch Registered',
                  timestamp: batch.startDate + ' 09:00',
                  actor: 'Rohan Kapoor (Org Admin)',
                },
              ]).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl border flex items-center justify-between text-[12.5px]"
                  style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}
                >
                  <div className="space-y-0.5">
                    <strong style={{ color: 'var(--color-text-primary)' }}>{act.event}</strong>
                    <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)' }}>
                      Authorized by: {act.actor}
                    </span>
                  </div>
                  <span className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    {act.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Batch Modal */}
      <BatchFormWizardModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(updatedData) => data.updateBatch(batch.id, updatedData)}
        batch={batch}
        courses={data.courses}
        instructors={data.instructors}
      />

      {/* Assign Instructor Modal */}
      <AssignInstructorModal
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        batch={batch}
        instructors={data.instructors}
        onAssign={data.assignBatchInstructor}
      />

      {/* Enroll Learner Modal */}
      <EnrollLearnerModal
        isOpen={isEnrollOpen}
        onClose={() => setIsEnrollOpen(false)}
        batch={batch}
        learners={data.learners}
        onEnroll={data.enrollLearnerInBatch}
      />

      {/* Remove Learner Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={!!learnerToRemove}
        onClose={() => setLearnerToRemove(null)}
        onConfirm={() => {
          if (learnerToRemove) {
            data.removeLearnerFromBatch(batch.id, learnerToRemove.id || learnerToRemove.learnerId);
            setLearnerToRemove(null);
          }
        }}
        title="Remove Learner from Cohort"
        message={`Are you sure you want to remove "${learnerToRemove?.name}" from this batch? Note: This removes their cohort enrollment but 100% preserves their platform user account and completed course history.`}
        confirmText="Remove from Batch"
      />

      {/* Delete Batch Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={isDeleteConfirmOpen}
        onClose={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Permanently Delete Batch Cohort"
        message={`Are you sure you want to delete "${batch.name}" (${batch.batchId || batch.id})? This action will disband the cohort.`}
        confirmText="Delete Batch"
      />
    </div>
  );
};

export default BatchDetailsPage;
