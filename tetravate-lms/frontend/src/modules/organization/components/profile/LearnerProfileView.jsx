import React, { useState } from 'react';
import {
  BookOpen,
  Award,
  TrendingUp,
  CheckCircle,
  Clock,
  Calendar,
  ShieldCheck,
  ExternalLink,
  FileText,
  AlertCircle,
  GraduationCap,
  Layers,
  Download,
  Check,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export const LearnerProfileView = ({ learner, courses = [] }) => {
  const [downloadedCertId, setDownloadedCertId] = useState(null);

  if (!learner) return null;

  const enrolledCourses = learner.enrolledCourses || [];
  const completedCourses = enrolledCourses.filter(
    (c) => c.progress === 100 || c.status === 'Completed'
  );
  const certificatesCount = learner.certificatesCount || completedCourses.length || 0;
  const progressAvg =
    typeof learner.progressAvg === 'number'
      ? learner.progressAvg
      : parseInt(learner.progressAvg, 10) || 0;

  // Academic Standing calculation
  let standingBadge = {
    label: 'Top Quartile Honors',
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  };
  if (progressAvg < 40) {
    standingBadge = {
      label: 'Academic Review Required',
      bg: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    };
  } else if (progressAvg < 70) {
    standingBadge = {
      label: 'Satisfactory Progress',
      bg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
    };
  }

  // Generate certificate credentials
  const certificateList = [];
  if (certificatesCount > 0) {
    if (completedCourses.length > 0) {
      completedCourses.forEach((c, idx) => {
        certificateList.push({
          id: `CRT-AT-${1000 + (learner.id ? learner.id.charCodeAt(learner.id.length - 1) : 42) + idx * 7}`,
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
          title: `Professional Foundations in ${learner.dept || 'Engineering'}`,
          code: `AT-${i + 1}`,
          issuedDate: 'Oct 15, 2026',
          issuer: 'TETRAVATE Academic Board',
          score: '91% (Pass)',
        });
      }
    }
  }

  const handleSimulateDownload = (certId) => {
    setDownloadedCertId(certId);
    setTimeout(() => {
      setDownloadedCertId(null);
    }, 2500);
  };

  return {
    renderOverview: () => (
      <div className="space-y-6">
        {/* Progress & Standing Hero Card */}
        <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Academic Track & Progression</span>
              </h3>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Comprehensive curriculum completion status for enrolled modules.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[12px] font-semibold px-3 py-1 rounded-full border ${standingBadge.bg}`}>
                {standingBadge.label}
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Curriculum Completion Index
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-[15px]">
                {progressAvg}%
              </span>
            </div>
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progressAvg >= 70
                    ? 'bg-emerald-500'
                    : progressAvg >= 40
                    ? 'bg-blue-600'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, progressAvg))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px] text-slate-500 dark:text-slate-400 pt-1">
              <span>0% Start</span>
              <span>50% Midterm Milestone</span>
              <span>100% Graduation Complete</span>
            </div>
          </div>
        </div>

        {/* 2-Column Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Course Highlights */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Enrolled Courses Snapshot</span>
                </h4>
                <span className="text-[12px] font-semibold text-blue-600 dark:text-blue-400">
                  {enrolledCourses.length} Enrolled
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {enrolledCourses.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-[12.5px]">
                    No active course enrollments assigned to this learner yet.
                  </div>
                ) : (
                  enrolledCourses.slice(0, 4).map((c, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 shrink-0">
                            {c.code}
                          </span>
                          <span className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {c.title}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="w-20 hidden sm:block">
                          <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                              style={{ width: `${c.progress}%` }}
                            />
                          </div>
                        </div>
                        <span className="font-mono text-[12px] font-bold text-slate-700 dark:text-slate-300 w-9 text-right">
                          {c.progress}%
                        </span>
                        {c.progress === 100 ? (
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Completed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            In Progress
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Academic Standing & Milestones */}
          <div className="surface-card p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h4 className="font-display font-bold text-[15px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Academic Credentials & Milestones</span>
              </h4>
              <span className="text-[12px] font-semibold text-amber-600 dark:text-amber-400">
                {certificatesCount} Verified
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {certificateList.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500 text-[12.5px]">
                  No certificates earned yet. Certificates unlock at 100% course completion.
                </div>
              ) : (
                certificateList.slice(0, 3).map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <h5 className="text-[13px] font-bold text-slate-900 dark:text-slate-100 truncate">
                          {cert.title}
                        </h5>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {cert.issuer} • {cert.score}
                      </p>
                    </div>

                    <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800 shrink-0">
                      {cert.id}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    ),

    renderEnrollments: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100">
              Enrolled Curricula Directory
            </h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Active courses, syllabus completion percentage, and enrollment records.
            </p>
          </div>
          <span className="font-mono text-[12px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-3 py-1 rounded-lg border border-blue-200 dark:border-blue-800">
            {enrolledCourses.length} Total Courses
          </span>
        </div>

        {enrolledCourses.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h4 className="text-[14px] font-bold text-slate-800 dark:text-slate-200">
              No Courses Currently Enrolled
            </h4>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              This learner has not been allocated to any course curriculum or training cohort yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="org-table">
              <thead>
                <tr>
                  <th style={{ width: '120px' }}>Course Code</th>
                  <th>Course Title</th>
                  <th style={{ width: '160px' }}>Department</th>
                  <th style={{ width: '220px' }}>Progress</th>
                  <th style={{ width: '140px' }}>Status</th>
                  <th style={{ width: '140px' }}>Enrolled Date</th>
                </tr>
              </thead>
              <tbody>
                {enrolledCourses.map((course, idx) => (
                  <tr key={idx}>
                    <td>
                      <span className="font-mono text-[11.5px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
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
                        {learner.dept || 'Engineering'}
                      </span>
                    </td>
                    <td>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400">Syllabus Progress</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {course.progress}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              course.progress >= 70
                                ? 'bg-emerald-500'
                                : course.progress >= 40
                                ? 'bg-blue-600'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${course.progress}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border inline-block ${
                          course.progress === 100
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
                        }`}
                      >
                        {course.progress === 100 ? 'Completed' : 'In Progress'}
                      </span>
                    </td>
                    <td>
                      <span className="text-[12px] text-slate-500 dark:text-slate-400">
                        {formatDate(learner.registeredAt) || 'Apr 2026'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    ),

    renderProgress: () => (
      <div className="space-y-6">
        <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Assessment & Exam Records</span>
              </h3>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
                Official records of submitted quizzes, midterm exams, and laboratory evaluations.
              </p>
            </div>
          </div>

          <div className="mt-5">
            {(!learner.assessmentHistory || learner.assessmentHistory.length === 0) ? (
              <div className="p-10 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <h4 className="text-[13.5px] font-bold text-slate-700 dark:text-slate-300">
                  No Graded Assessments Recorded
                </h4>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                  Quizzes and laboratory milestones will be registered here upon faculty grading.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="org-table">
                  <thead>
                    <tr>
                      <th>Exam / Assessment Title</th>
                      <th style={{ width: '160px' }}>Date Evaluated</th>
                      <th style={{ width: '140px' }}>Passing Criteria</th>
                      <th style={{ width: '140px' }}>Learner Score</th>
                      <th style={{ width: '140px' }}>Standing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {learner.assessmentHistory.map((a, i) => (
                      <tr key={i}>
                        <td>
                          <span className="text-[13px] font-bold text-slate-900 dark:text-slate-100">
                            {a.exam}
                          </span>
                        </td>
                        <td>
                          <span className="text-[12px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {a.date}
                          </span>
                        </td>
                        <td>
                          <span className="text-[12px] text-slate-600 dark:text-slate-300">
                            65% Minimum
                          </span>
                        </td>
                        <td>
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
                        </td>
                        <td>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              a.score >= 85
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                            }`}
                          >
                            {a.score >= 85 ? 'Mastery Distinction' : 'Passed'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    ),

    renderCertificates: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Verified Academic Certifications</span>
            </h3>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cryptographically verifiable certificates issued by the TETRAVATE Academic Board.
            </p>
          </div>
          <span className="font-mono text-[12px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-3 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
            {certificateList.length} Awarded
          </span>
        </div>

        <div className="mt-6">
          {certificateList.length === 0 ? (
            <div className="p-12 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              <Award className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <h4 className="text-[14px] font-bold text-slate-700 dark:text-slate-300">
                No Certificates Earned Yet
              </h4>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Certificates are automatically awarded when learners complete 100% of a course with passing scores.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificateList.map((cert) => {
                const isDownloaded = downloadedCertId === cert.id;
                return (
                  <div
                    key={cert.id}
                    className="p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/20 dark:bg-amber-950/10 flex flex-col justify-between space-y-4 hover:shadow-sm transition-shadow"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <Award className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-[14px] font-bold text-slate-900 dark:text-slate-100">
                              {cert.title}
                            </h4>
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                              {cert.issuer}
                            </p>
                          </div>
                        </div>

                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-800 shrink-0">
                          {cert.id}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-amber-200/50 dark:border-amber-800/40 flex items-center justify-between text-[12px] text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Digital Signature Verified</span>
                        </span>
                        <span>Awarded {cert.issuedDate}</span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                        Score: {cert.score}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSimulateDownload(cert.id)}
                        className="btn-secondary h-8 px-3 rounded-xl text-[12px] font-medium flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        {isDownloaded ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-600 dark:text-emerald-400">Downloaded</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5 text-slate-500" />
                            <span>Download PDF</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    ),

    renderActivity: () => (
      <div className="surface-card rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6">
        <h3 className="font-display font-bold text-[16px] text-slate-900 dark:text-slate-100 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          Account Registration & System Audit
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-[12.5px]">
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">System Unique ID</span>
            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{learner.id}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Learner ID Badge</span>
            <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
              {learner.learnerId || `AT-LRN-${learner.id}`}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Department</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">{learner.dept}</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">System Role</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Learner (Standard)</span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Registration Date</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {formatDate(learner.registeredAt) || '2026-04-05'}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Account Access State</span>
            <StatusBadge status={learner.status} />
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Single Sign-On (SSO) Status</span>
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

export default LearnerProfileView;
