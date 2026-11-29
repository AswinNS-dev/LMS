import React from 'react';
import {
  BookOpen,
  Users,
  Clock,
  Star,
  Plus,
  Trash2,
  X,
  Mail,
  Phone,
  Building,
  GraduationCap,
  Award,
  ShieldCheck,
  Calendar,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { getInitials } from '../../utils/formatters';

export const InstructorProfileView = ({
  instructor,
  courses = [],
  learners = [],
  onAssignCourse,
  onUnassignCourse,
  onNavigateToLearner,
}) => {
  if (!instructor) return null;

  const assignedCourseCodes = instructor.courses || instructor.assignedCourses || [];
  const workload = instructor.workload ?? 65;

  // Resolve full course objects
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

  // Filter learners enrolled in any of this instructor's courses or department
  const instructorLearners = learners.filter((lrn) => {
    if (lrn.enrolledCourses && lrn.enrolledCourses.some((c) => assignedCourseCodes.includes(c.code))) {
      return true;
    }
    return lrn.dept === instructor.dept;
  });

  let workloadTier = 'Optimal Capacity';
  let workloadColor = 'bg-blue-600 dark:bg-blue-500';
  let workloadTextColor = 'text-blue-600 dark:text-blue-400';
  if (workload > 80) {
    workloadTier = 'High Capacity (Near Limit)';
    workloadColor = 'bg-amber-500';
    workloadTextColor = 'text-amber-600 dark:text-amber-400';
  } else if (workload > 60) {
    workloadTier = 'Balanced Teaching Load';
    workloadColor = 'bg-indigo-600 dark:bg-indigo-500';
    workloadTextColor = 'text-indigo-600 dark:text-indigo-400';
  }

  return {
    renderOverview: () => (
      <div className="space-y-6">
        {/* Workload & Faculty Hero Card */}
        <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Teaching Workload & Capacity Index</span>
              </h3>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Instructional load allocated across organization cohorts and modules.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[12px] font-semibold px-3 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800`}>
                {workloadTier}
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Instructional Utilization
              </span>
              <span className={`font-mono font-bold text-[15px] ${workloadTextColor}`}>
                {workload}% of 100% Full-Time Equivalent
              </span>
            </div>
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${workloadColor}`}
                style={{ width: `${Math.min(100, Math.max(0, workload))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px] text-slate-500 dark:text-slate-400 pt-1">
              <span>0% Unallocated</span>
              <span>60% Standard Workload</span>
              <span>85% Over-Allocation Warning Threshold</span>
            </div>
          </div>
        </div>

        {/* 2-Column Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Academic Background & Bio */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Academic Qualifications & Bio</span>
                </h4>
              </div>

              <div className="space-y-2 text-[12.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  {instructor.qualifications ||
                    `${instructor.name} holds a Ph.D. with over 10 years of applied industry research and university lecturing experience, specializing in rigorous syllabus delivery and mentorship.`}
                </p>
              </div>

              <div className="pt-2">
                <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">
                  Academic Focus & Specialization
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800">
                  <BookOpen className="w-3.5 h-3.5" />
                  {instructor.spec || 'Distributed Systems & Cloud Architecture'}
                </span>
              </div>
            </div>
          </div>

          {/* Contact & Faculty Office */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Office & Academic Department</span>
              </h4>
              <span className="text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                {instructor.dept || 'Engineering'}
              </span>
            </div>

            <div className="mt-4 space-y-3.5 text-[12.5px]">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Faculty Email</span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200 block truncate" style={{ display: 'block' }}>
                    {instructor.email}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Direct Extension</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    {instructor.phone || '+1 (555) 018-9922'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] text-slate-400 block" style={{ display: 'block' }}>Office Hours</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 block" style={{ display: 'block' }}>
                    Tue & Thu 14:00 - 17:00 EST (Building 4, Suite 210)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),

    renderCourses: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100">
              Assigned Curriculum Modules
            </h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Active courses instructed and managed by this faculty member.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onAssignCourse && (
              <button
                type="button"
                onClick={() => onAssignCourse(instructor)}
                className="btn-primary h-9 px-3.5 rounded-xl text-[12.5px] flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign New Course</span>
              </button>
            )}
          </div>
        </div>

        {assignedCourseDetails.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="text-[14px] font-bold text-slate-800 dark:text-slate-200">
              No Courses Currently Assigned
            </h4>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Click &quot;Assign New Course&quot; above to allocate syllabus modules to this instructor.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="org-table">
              <thead>
                <tr>
                  <th style={{ width: '120px' }}>Course Code</th>
                  <th>Course Title</th>
                  <th style={{ width: '160px' }}>Category</th>
                  <th style={{ width: '140px' }}>Duration</th>
                  <th style={{ width: '140px' }}>Enrolled Students</th>
                  <th style={{ width: '120px' }}>Status</th>
                  <th style={{ width: '100px' }} className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {assignedCourseDetails.map((course, idx) => (
                  <tr key={idx}>
                    <td>
                      <span className="font-mono text-[11.5px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2.5 py-0.5 rounded-lg border border-blue-200 dark:border-blue-800">
                        {course.code}
                      </span>
                    </td>
                    <td>
                      <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                        {course.title}
                      </span>
                    </td>
                    <td>
                      <span className="text-[12px] text-slate-600 dark:text-slate-300">
                        {course.category || instructor.dept || 'Engineering'}
                      </span>
                    </td>
                    <td>
                      <span className="text-[12px] text-slate-500 dark:text-slate-400">
                        {course.duration || '6 Weeks'}
                      </span>
                    </td>
                    <td>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-[12.5px]">
                        {course.enrolled || 64} learners
                      </span>
                    </td>
                    <td>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                        Active
                      </span>
                    </td>
                    <td className="text-right">
                      {onUnassignCourse && (
                        <button
                          type="button"
                          onClick={() => onUnassignCourse(instructor.id, course.code)}
                          className="text-[12px] font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Unassign</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    ),

    renderLearners: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100">
              Enrolled Learners Roster
            </h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Learners actively participating in modules taught by this instructor.
            </p>
          </div>
          <span className="font-mono text-[12px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-3 py-1 rounded-lg border border-blue-200 dark:border-blue-800">
            {instructorLearners.length} Active Students
          </span>
        </div>

        {instructorLearners.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="text-[14px] font-bold text-slate-800 dark:text-slate-200">
              No Learners Enrolled Yet
            </h4>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Students will appear here once allocated to this instructor&apos;s courses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="org-table">
              <thead>
                <tr>
                  <th style={{ width: '130px' }}>Learner ID</th>
                  <th>Learner Name</th>
                  <th style={{ width: '160px' }}>Department</th>
                  <th style={{ width: '220px' }}>Progress</th>
                  <th style={{ width: '130px' }}>Status</th>
                  <th style={{ width: '120px' }} className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {instructorLearners.map((lrn) => {
                  const p = typeof lrn.progressAvg === 'number' ? lrn.progressAvg : parseInt(lrn.progressAvg, 10) || 0;
                  return (
                    <tr key={lrn.id}>
                      <td>
                        <span className="font-mono text-[11.5px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                          {lrn.learnerId || `LRN-${lrn.id}`}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center font-display font-bold text-white text-[11px] shrink-0"
                            style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' }}
                          >
                            {getInitials(lrn.name)}
                          </div>
                          <div>
                            <div className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                              {lrn.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {lrn.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="text-[12px] text-slate-600 dark:text-slate-300">
                          {lrn.dept || instructor.dept}
                        </span>
                      </td>
                      <td>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400">Overall Progress</span>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                              {p}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${p >= 70 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                              style={{ width: `${p}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={lrn.status} />
                      </td>
                      <td className="text-right">
                        {onNavigateToLearner ? (
                          <button
                            type="button"
                            onClick={() => onNavigateToLearner(lrn.id)}
                            className="text-[12px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer inline-flex items-center gap-1"
                          >
                            <span>Profile</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    ),

    renderTeaching: () => (
      <div className="space-y-6">
        <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Scheduled Cohorts & Teaching Timetable</span>
              </h3>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Upcoming live seminars, lecture cohorts, and academic milestones.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {[
              {
                title: 'Advanced System Architecture Lecture 4',
                cohort: 'Batch 2026-Q4 Engineering',
                time: 'Tomorrow, 10:00 - 12:00 EST',
                room: 'Virtual Room Alpha (Zoom Integrated)',
                status: 'Confirmed',
              },
              {
                title: 'Midterm Code Review & Rubric Evaluation',
                cohort: 'Full Stack Cohort B',
                time: 'Thursday, 14:00 - 16:30 EST',
                room: 'Laboratory 102',
                status: 'Scheduled',
              },
              {
                title: 'Faculty Departmental Alignment Meeting',
                cohort: 'All Faculty Staff',
                time: 'Friday, 16:00 - 17:00 EST',
                room: 'Executive Boardroom',
                status: 'Mandatory',
              },
            ].map((event, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h4 className="text-[13.5px] font-bold text-slate-900 dark:text-slate-100">
                    {event.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[12px] text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
                    <span>{event.cohort}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {event.time}
                    </span>
                    <span>•</span>
                    <span>{event.room}</span>
                  </div>
                </div>

                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 self-start sm:self-center">
                  {event.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),

    renderPerformance: () => (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Star className="w-4 h-4 text-amber-500 fill-current" />
              <span>Student Evaluation & Ratings</span>
            </h4>

            <div className="mt-5 text-center">
              <div className="font-display font-bold text-[36px] text-slate-900 dark:text-slate-100 flex items-center justify-center gap-2">
                <span>{instructor.rating || '4.9'}</span>
                <span className="text-[18px] text-amber-500">★★★★★</span>
              </div>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1">
                Based on 48 verified student survey submissions
              </p>

              <div className="mt-5 space-y-2 text-left text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Curriculum Clarity</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">4.9 / 5.0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Response & Office Hours</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">4.8 / 5.0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Exam Preparation</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">5.0 / 5.0</span>
                </div>
              </div>
            </div>
          </div>

          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Accreditations & Teaching Awards</span>
            </h4>

            <div className="mt-5 space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-3">
                <Award className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <h5 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Certified Enterprise Architect (TETRAVATE Level 4)
                  </h5>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Accredited 2025 • Re-certification valid through 2028
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-blue-500 shrink-0" />
                <div>
                  <h5 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                    Faculty Excellence in Digital Pedagogy Award
                  </h5>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Conferred by Center for Teaching & Learning
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),

    renderActivity: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
        <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          Faculty Account Registration & Security Audit
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-[12.5px]">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Faculty Unique ID</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{instructor.id}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Department</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">{instructor.dept}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Academic Title</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {instructor.spec || 'Senior Faculty Lecturer'}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Account Access State</span>
            <StatusBadge status={instructor.status} />
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">2FA Security Status</span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              SAML 2.0 Identity Enforced
            </span>
          </div>
        </div>
      </div>
    ),
  };
};

export default InstructorProfileView;
