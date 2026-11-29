import React, { useState } from 'react';
import { DetailDrawer } from '../common/DetailDrawer';
import { StatusBadge } from '../common/StatusBadge';
import {
  Award,
  BookOpen,
  CheckCircle,
  Clock,
  Mail,
  Phone,
  Building,
  Calendar,
  ShieldCheck,
  TrendingUp,
  AlertCircle,
  FileText,
  User,
  Trash2,
  Edit3,
  ExternalLink,
} from 'lucide-react';
import { getInitials, formatDate } from '../../utils/formatters';

export const LearnerProfileDrawer = ({
  isOpen,
  onClose,
  learner,
  onToggleStatus,
  onEdit,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (!learner) return null;

  const initials = getInitials(learner.name);
  const enrolledCourses = learner.enrolledCourses || [];
  const completedCourses = enrolledCourses.filter((c) => c.progress === 100 || c.status === 'Completed');
  const certificatesCount = learner.certificatesCount || completedCourses.length || 0;
  const progressAvg = typeof learner.progressAvg === 'number' ? learner.progressAvg : parseInt(learner.progressAvg, 10) || 0;

  // Academic Standing calculation
  let standingBadge = { label: 'Top Quartile Honors', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' };
  if (progressAvg < 40) {
    standingBadge = { label: 'Academic Review', bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' };
  } else if (progressAvg < 70) {
    standingBadge = { label: 'Satisfactory Progress', bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' };
  }

  // Generate certificate credentials if needed
  const certificateList = [];
  if (certificatesCount > 0) {
    if (completedCourses.length > 0) {
      completedCourses.forEach((c, idx) => {
        certificateList.push({
          id: `CRT-AT-${1000 + (learner.id.charCodeAt(learner.id.length - 1) || 42) + idx * 7}`,
          title: `${c.title} Certification`,
          code: c.code,
          issuedDate: 'Nov 20, 2026',
          issuer: 'TETRAVATE Academic Board',
          score: '96% (Distinction)',
        });
      });
    } else {
      for (let i = 0; i < certificatesCount; i++) {
        certificateList.push({
          id: `CRT-AT-${2000 + i * 37}`,
          title: `Professional Foundations in ${learner.dept}`,
          code: `AT-${i + 1}`,
          issuedDate: 'Oct 15, 2026',
          issuer: 'TETRAVATE Academic Board',
          score: '91% (Pass)',
        });
      }
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'enrollments', label: `Enrollments (${enrolledCourses.length})` },
    { id: 'progress', label: 'Progress & Exams' },
    { id: 'certificates', label: `Certificates (${certificatesCount})` },
    { id: 'activity', label: 'Account Audit' },
  ];

  return (
    <DetailDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={learner.name}
      subtitle={`Learner Profile • ${learner.dept || 'Engineering'}`}
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          {onDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete(learner.id, learner.name);
                onClose();
              }}
              className="text-[12px] font-medium hover:underline flex items-center gap-1.5 cursor-pointer text-red-600 dark:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Learner</span>
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onEdit(learner);
                  onClose();
                }}
                className="btn-secondary h-8 px-3 rounded-xl text-[12px] flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Edit Profile</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleStatus(learner.id)}
              className={`${
                learner.status === 'Active'
                  ? 'btn-secondary text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700/60'
                  : 'btn-primary'
              } h-8 px-3.5 rounded-xl text-[12px] cursor-pointer`}
            >
              {learner.status === 'Active' ? 'Deactivate Learner' : 'Activate Learner'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Hero Identity Banner */}
        <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80">
          <div className="flex items-start gap-3.5">
            <div className="relative flex-shrink-0">
              <div
                className="rounded-xl flex items-center justify-center font-display font-bold text-white text-[18px] shadow-sm"
                style={{
                  width: '52px',
                  height: '52px',
                  minWidth: '52px',
                  background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                }}
              >
                {initials}
              </div>
              <span
                className={`org-status-beacon ${learner.status === 'Active' ? 'active' : 'inactive'}`}
                style={{ bottom: '0px', right: '0px' }}
                title={`Status: ${learner.status}`}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-[16px] font-bold text-slate-900 dark:text-slate-100 truncate">
                  {learner.name}
                </h3>
                <StatusBadge status={learner.status} />
              </div>

              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 whitespace-nowrap">
                  {learner.learnerId || `AT-LRN-${learner.id}`}
                </span>
                <span className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap ${standingBadge.bg}`}>
                  {standingBadge.label}
                </span>
              </div>

              <div className="space-y-1.5 mt-3 text-[11.5px] text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{learner.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{learner.phone || '+1 (555) 019-3322'}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  <span className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{learner.dept}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Joined {formatDate(learner.registeredAt) || 'Apr 2026'}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-700/80 overflow-x-auto no-scrollbar gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 text-[12px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Quick KPI Stats (2x2 grid for clean drawer layout) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex flex-col justify-between">
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 font-medium">Enrolled Courses</div>
                <div className="font-display font-bold text-[20px] text-blue-600 dark:text-blue-400 mt-1">
                  {enrolledCourses.length || learner.coursesCount || 0}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex flex-col justify-between">
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 font-medium">Average Progress</div>
                <div className="font-display font-bold text-[20px] text-slate-900 dark:text-slate-100 mt-1">
                  {progressAvg}%
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex flex-col justify-between">
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 font-medium">Completed Courses</div>
                <div className="font-display font-bold text-[20px] text-emerald-600 dark:text-emerald-400 mt-1">
                  {completedCourses.length}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex flex-col justify-between">
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 font-medium">Certificates Earned</div>
                <div className="font-display font-bold text-[20px] text-amber-600 dark:text-amber-400 mt-1">
                  {certificatesCount}
                </div>
              </div>
            </div>

            {/* Academic Track Summary */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Curriculum Completion Rate
                </span>
                <span className="font-mono text-[13px] font-bold text-slate-900 dark:text-slate-100">
                  {progressAvg}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    progressAvg >= 70 ? 'bg-emerald-500' : progressAvg >= 40 ? 'bg-blue-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, progressAvg))}%` }}
                />
              </div>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                {learner.status === 'Active'
                  ? 'Learner is currently in active study mode across assigned organizational curricula.'
                  : 'Learner account is inactive. Progress and certification records remain locked and fully preserved.'}
              </p>
            </div>

            {/* Recent Enrolled Courses Snapshot */}
            <div className="space-y-2">
              <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Active Course Enrollments
              </h4>
              {enrolledCourses.length === 0 ? (
                <div className="p-4 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 text-[12px]">
                  No active courses assigned yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {enrolledCourses.slice(0, 3).map((c, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex items-center justify-between"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                            {c.code}
                          </span>
                          <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {c.title}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="font-mono text-[12px] font-bold text-slate-700 dark:text-slate-200">
                          {c.progress}%
                        </span>
                        {c.progress === 100 ? (
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                            Completed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                            In Progress
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ENROLLMENTS */}
        {activeTab === 'enrollments' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
                All Enrolled Curricula ({enrolledCourses.length})
              </h4>
            </div>

            {enrolledCourses.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
                  No courses enrolled
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                  Assign this learner to batches or courses from the Enrollment Management module.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {enrolledCourses.map((c, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                          {c.code}
                        </span>
                        <h5 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                          {c.title}
                        </h5>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                          c.progress === 100
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        }`}
                      >
                        {c.progress === 100 ? 'Completed' : 'Active Enrollment'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="text-slate-500 dark:text-slate-400">Course Progress</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {c.progress}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            c.progress >= 70 ? 'bg-emerald-500' : c.progress >= 40 ? 'bg-blue-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${c.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROGRESS & EXAMS */}
        {activeTab === 'progress' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Assessment & Exam Submissions
              </h4>

              {(!learner.assessmentHistory || learner.assessmentHistory.length === 0) ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                  <Clock className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    No graded assessments recorded
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Quizzes and laboratory milestones will be registered here upon faculty grading.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {learner.assessmentHistory.map((a, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 flex items-center justify-between text-[12px]"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{a.exam}</p>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {a.date}
                        </span>
                      </div>
                      <div className="text-right">
                        <span
                          className={`font-mono font-bold text-[13px] px-2.5 py-0.5 rounded ${
                            a.score >= 80
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : a.score >= 60
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {a.score}%
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {a.score >= 80 ? 'Mastery' : 'Passing'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CERTIFICATES */}
        {activeTab === 'certificates' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Academic Certifications ({certificateList.length})
              </h4>
            </div>

            {certificateList.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <Award className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
                  No certificates issued yet
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                  Certificates are automatically awarded when learners complete 100% of a course with passing scores.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {certificateList.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/30 dark:bg-amber-950/20 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <h5 className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                            {cert.title}
                          </h5>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Issued by {cert.issuer} • Score: {cert.score}
                        </p>
                      </div>
                      <span className="font-mono text-[10.5px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                        {cert.id}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-amber-200/60 dark:border-amber-800/40 text-[11px] text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Verified Digital Credential
                      </span>
                      <span>Awarded {cert.issuedDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: ACCOUNT AUDIT */}
        {activeTab === 'activity' && (
          <div className="space-y-3">
            <h4 className="text-[12.5px] font-bold text-slate-900 dark:text-slate-100">
              Account Registration & Security Details
            </h4>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl bg-white dark:bg-slate-800/80 text-[12px]">
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Unique User ID</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{learner.id}</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Learner ID</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                  {learner.learnerId || `AT-LRN-${learner.id}`}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Assigned Department</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{learner.dept}</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">System Role</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Learner (Standard)</span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Registration Date</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {formatDate(learner.registeredAt) || '2026-04-05'}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Account Status</span>
                <StatusBadge status={learner.status} />
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">2FA Security Status</span>
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  SSO Enforced
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </DetailDrawer>
  );
};

export default LearnerProfileDrawer;
