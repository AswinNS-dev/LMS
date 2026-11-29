import React, { useState } from 'react';
import { DetailDrawer } from '../common/DetailDrawer';
import { StatusBadge } from '../common/StatusBadge';
import {
  GraduationCap,
  BookOpen,
  Mail,
  Phone,
  Building,
  Star,
  Users,
  Award,
  Trash2,
  Edit3,
  CheckCircle,
  XCircle,
  Plus,
  X,
  Layers,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { getInitials } from '../../utils/formatters';

export const InstructorDetailDrawer = ({
  isOpen,
  onClose,
  instructor,
  courses = [],
  onAssignCourse,
  onUnassignCourse,
  onEditInstructor,
  onToggleStatus,
  onRemoveInstructor,
}) => {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'courses' | 'credentials'

  if (!instructor) return null;

  const assignedCourseCodes = instructor.courses || instructor.assignedCourses || [];
  const workload = instructor.workload ?? 20;

  // Resolve full course objects for assigned course codes
  const assignedCourseDetails = assignedCourseCodes.map((code) => {
    const found = courses.find((c) => c.code === code);
    return (
      found || {
        code,
        title: `Curriculum Module (${code})`,
        category: instructor.dept || 'Engineering',
        enrolled: Math.floor(45 + (code.charCodeAt(0) % 50)),
        duration: '6 Weeks',
      }
    );
  });

  const initials = instructor.avatarText || getInitials(instructor.name);

  // Workload bar color
  let workloadBarColor = 'var(--color-primary)';
  let workloadTier = 'Optimal Capacity';
  if (workload > 80) {
    workloadBarColor = 'var(--color-warning)';
    workloadTier = 'High Workload';
  } else if (workload > 60) {
    workloadBarColor = '#6366F1';
    workloadTier = 'Balanced Workload';
  }

  return (
    <DetailDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={instructor.name}
      subtitle={`Faculty Roster • ${instructor.dept || 'Engineering'}`}
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onRemoveInstructor(instructor.id, instructor.name);
              onClose();
            }}
            className="text-[12px] font-medium hover:underline flex items-center gap-1 cursor-pointer"
            style={{ color: 'var(--color-error)' }}
          >
            <Trash2 style={{ width: '13px', height: '13px', color: 'var(--color-error)' }} />
            <span>Remove Instructor</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onEditInstructor(instructor);
                onClose();
              }}
              className="btn-secondary h-8 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 style={{ width: '13px', height: '13px', color: 'var(--color-primary)' }} />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleStatus(instructor.id);
              }}
              className={`${instructor.status === 'Active' ? 'btn-secondary' : 'btn-primary'} h-8 px-3 rounded-xl text-[12px] cursor-pointer`}
              style={instructor.status === 'Active' ? { color: 'var(--color-warning)' } : {}}
            >
              {instructor.status === 'Active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Hero Identity Banner */}
        <div
          className="p-4 rounded-2xl border flex items-center gap-3.5"
          style={{
            backgroundColor: 'var(--color-bg-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="relative shrink-0">
            <div
              className="w-13 h-13 rounded-2xl font-display font-bold text-[18px] text-white flex items-center justify-center shadow-sm"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
              }}
            >
              {initials}
            </div>
            <span
              className={`org-status-beacon ${instructor.status === 'Active' ? 'active' : 'inactive'}`}
              style={{ bottom: '2px', right: '2px' }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-[16px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                {instructor.name}
              </h3>
              <StatusBadge status={instructor.status} />
            </div>

            <p className="text-[12.5px] truncate mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
              {instructor.spec || 'Faculty Specialist'}
            </p>

            <div className="flex items-center gap-2 mt-1.5 text-[11px]">
              <span
                className="font-medium px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-body)',
                  border: '1px solid var(--color-border)',
                }}
              >
                {instructor.dept || 'Engineering'}
              </span>
              <span style={{ color: 'var(--color-text-muted)' }}>
                • {assignedCourseCodes.length} active courses
              </span>
            </div>
          </div>
        </div>

        {/* Quick Summary KPIs */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
            <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>Workload</p>
            <p className="font-mono font-bold text-[14px]" style={{ color: workloadBarColor }}>{workload}%</p>
          </div>
          <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
            <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>Rating</p>
            <p className="font-bold text-[14px]" style={{ color: '#F59E0B' }}>{instructor.rating || '4.8'}</p>
          </div>
          <div className="p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--color-bg-surface)', borderColor: 'var(--color-border)' }}>
            <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>Learners</p>
            <p className="font-bold text-[14px]" style={{ color: 'var(--color-primary)' }}>{instructor.assignedLearners ?? 0}</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div
          className="flex items-center border-b pb-1 gap-4 text-[13px] font-medium"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'border-[var(--color-primary)] font-semibold'
                : 'border-transparent hover:text-[var(--color-text-primary)]'
            }`}
            style={{
              color: activeTab === 'overview' ? 'var(--color-primary)' : 'var(--color-text-muted)',
            }}
          >
            Overview & Contact
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('courses')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'courses'
                ? 'border-[var(--color-primary)] font-semibold'
                : 'border-transparent hover:text-[var(--color-text-primary)]'
            }`}
            style={{
              color: activeTab === 'courses' ? 'var(--color-primary)' : 'var(--color-text-muted)',
            }}
          >
            <span>Assigned Courses</span>
            <span className="text-[11px] px-1.5 py-0.2 rounded-full pill-primary font-mono font-semibold">
              {assignedCourseCodes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'credentials'
                ? 'border-[var(--color-primary)] font-semibold'
                : 'border-transparent hover:text-[var(--color-text-primary)]'
            }`}
            style={{
              color: activeTab === 'credentials' ? 'var(--color-primary)' : 'var(--color-text-muted)',
            }}
          >
            Credentials & Performance
          </button>
        </div>

        {/* TAB 1: Overview & Contact */}
        {activeTab === 'overview' && (
          <div className="space-y-3.5 text-[12.5px]">
            <div className="surface-card p-3.5 rounded-xl space-y-2.5">
              <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Faculty Contact Information
              </h4>

              <div className="flex items-center gap-2.5" style={{ color: 'var(--color-text-body)' }}>
                <Mail className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <span className="font-mono text-[12px]">{instructor.email}</span>
              </div>

              <div className="flex items-center gap-2.5" style={{ color: 'var(--color-text-body)' }}>
                <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <span>{instructor.phone || '+1 (555) 789-2341'}</span>
              </div>

              <div className="flex items-center gap-2.5" style={{ color: 'var(--color-text-body)' }}>
                <Building className="w-4 h-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <span>{instructor.dept || 'Engineering'} Department</span>
              </div>
            </div>

            <div className="surface-card p-3.5 rounded-xl space-y-2">
              <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Academic Qualifications & Bio
              </h4>
              <p className="leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                {instructor.qualifications || 'Ph.D. in Computer Science with over 10 years of applied industry research and university lecturing experience.'}
              </p>
            </div>

            <div className="surface-card p-3.5 rounded-xl space-y-2">
              <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Academic Specialization
              </h4>
              <p className="leading-relaxed font-medium" style={{ color: 'var(--color-primary)' }}>
                {instructor.spec || 'Distributed Systems & Cloud Architecture'}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Teaching Workload & Courses */}
        {activeTab === 'courses' && (
          <div className="space-y-4 text-[12.5px]">
            {/* Workload Capacity Card */}
            <div className="surface-card p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  Workload Capacity Gauge
                </span>
                <span className="font-mono font-bold text-[13px]" style={{ color: workloadBarColor }}>
                  {workload}% ({workloadTier})
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-border)' }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, workload)}%`,
                    backgroundColor: workloadBarColor,
                  }}
                />
              </div>

              <p className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                Recommended teaching capacity is under 80% to allow for office hours and grading.
              </p>
            </div>

            {/* Courses List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                  Assigned Curriculum Modules ({assignedCourseDetails.length})
                </h4>
                <button
                  type="button"
                  onClick={() => onAssignCourse(instructor)}
                  className="btn-primary h-7 px-2.5 rounded-lg text-[11.5px] flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Assign Course</span>
                </button>
              </div>

              {assignedCourseDetails.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed text-[12px]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}>
                  No courses currently assigned to this instructor.
                </div>
              ) : (
                assignedCourseDetails.map((course) => (
                  <div
                    key={course.code}
                    className="p-3 rounded-xl border flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--color-bg-surface)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="org-course-chip">
                          {course.code}
                        </span>
                        <h5 className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                          {course.title}
                        </h5>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                        <span>{course.category}</span>
                        <span>•</span>
                        <span>{course.duration || '6 Weeks'}</span>
                        <span>•</span>
                        <span className="font-semibold">{course.enrolled || 120} learners</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUnassignCourse(instructor.id, course.code)}
                      className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                      title={`Unassign ${course.code}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Credentials & Performance */}
        {activeTab === 'credentials' && (
          <div className="space-y-3.5 text-[12.5px]">
            <div className="surface-card p-4 rounded-xl space-y-3">
              <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Teaching Quality & Student Feedback
              </h4>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                  <div className="flex items-center justify-center gap-1 text-[16px] font-bold" style={{ color: '#F59E0B' }}>
                    <Star className="w-5 h-5 fill-current" />
                    <span>{instructor.rating || '4.8'}</span>
                  </div>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    Composite Faculty Rating
                  </p>
                </div>

                <div className="p-3 rounded-xl border text-center" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
                  <div className="flex items-center justify-center gap-1 text-[16px] font-bold" style={{ color: 'var(--color-success)' }}>
                    <ShieldCheck className="w-5 h-5" />
                    <span>98.2%</span>
                  </div>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    Course Completion Rate
                  </p>
                </div>
              </div>
            </div>

            <div className="surface-card p-3.5 rounded-xl space-y-2.5">
              <h4 className="font-semibold text-[13px]" style={{ color: 'var(--color-text-primary)' }}>
                Accreditations & Certifications
              </h4>

              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 rounded-lg" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="font-medium text-[12px]" style={{ color: 'var(--color-text-primary)' }}>
                      Certified Enterprise Architect (TETRAVATE Level 4)
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                      Accredited 2025 • Re-certification 2028
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 p-2 rounded-lg" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                  <GraduationCap className="w-4 h-4 text-blue-500 shrink-0" />
                  <div>
                    <p className="font-medium text-[12px]" style={{ color: 'var(--color-text-primary)' }}>
                      Faculty Excellence in Digital Pedagogy
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                      Center for Teaching & Learning
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DetailDrawer>
  );
};

export default InstructorDetailDrawer;
