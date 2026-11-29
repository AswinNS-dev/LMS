import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, FileSpreadsheet, AlertCircle, RefreshCw } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

const controlStyle = {
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

const fmtPct = (v) => (v !== null && v !== undefined ? `${v}%` : 'Not available');
const fmtNum = (v) => (v !== null && v !== undefined ? v : 'Not available');

const PERF_BADGE = {
  ON_TRACK: { label: 'On Track', cls: 'inst-badge inst-badge-success' },
  NEEDS_ATTENTION: { label: 'Needs Attention', cls: 'inst-badge inst-badge-warning' },
  AT_RISK: { label: 'At Risk', cls: 'inst-badge inst-badge-error' },
};

export function Analytics() {
  const [overview, setOverview] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseRows, setCourseRows] = useState([]);
  const [learnerRows, setLearnerRows] = useState([]);
  const [assessments, setAssessments] = useState(null);
  const [attendance, setAttendance] = useState(null);

  const [courseId, setCourseId] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    const [ovRes, cRes, lRes, asRes, atRes] = await Promise.all([
      instructorApi.getAnalyticsOverview({ courseId, startDate, endDate }),
      instructorApi.getCoursesAnalytics({ courseId }),
      instructorApi.getLearnersAnalytics({ courseId, category }),
      instructorApi.getAssessmentsAnalytics({ courseId }),
      instructorApi.getAttendanceAnalytics({ courseId }),
    ]);

    if (!ovRes.success) {
      setError(ovRes.message || 'Failed to load analytics');
      setLoading(false);
      return;
    }

    setOverview(ovRes.data?.overview || {});
    setCourses(ovRes.data?.courses || []);
    setCourseRows(cRes.data?.courses || []);
    setLearnerRows(lRes.data?.learners || []);
    setAssessments(asRes.data?.assessments || {});
    setAttendance(atRes.data?.attendance || {});
    setLoading(false);
  }, [courseId, category, startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <span style={{ fontSize: '13.5px', color: 'var(--color-text-muted)' }}>
          Real-time performance metrics across your assigned courses.
        </span>
        <Link to="/instructor/reports" className="inst-btn-primary">
          <FileSpreadsheet size={15} /> Open Reports & CSV Export
        </Link>
      </div>

      {/* Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Assigned Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} style={controlStyle}>
          <option value="ALL">All Performance Categories</option>
          <option value="ON_TRACK">On Track</option>
          <option value="NEEDS_ATTENTION">Needs Attention</option>
          <option value="AT_RISK">At Risk</option>
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={controlStyle} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={controlStyle} />
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadAnalytics}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />}

      {!error && !loading && overview && (
        <>
          {/* Overview KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Assigned Courses</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{overview.totalCourses}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Published Courses</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{overview.publishedCourses}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Enrolled Learners</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)' }}>{overview.totalLearners}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Avg Progress</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{fmtPct(overview.averageProgress)}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Pending Evaluations</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)' }}>{overview.pendingEvaluations}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Quiz Attempts</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{overview.totalQuizAttempts}</div></div>
            <div className="inst-card"><div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Avg Attendance</div><div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{fmtPct(overview.averageAttendance)}</div></div>
          </div>

          {/* Assessment & Attendance Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div className="inst-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <BarChart3 size={16} style={{ color: 'var(--color-primary)' }} />
                <h3 className="inst-card-title">Assessment Analytics</h3>
              </div>
              <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div>Assignments: <strong>{assessments?.totalAssignments ?? 0}</strong> ({assessments?.submittedAssignments ?? 0} submissions)</div>
                <div>Avg Assignment Marks: <strong>{fmtNum(assessments?.averageAssignmentMarks)}</strong></div>
                <div>Quizzes: <strong>{assessments?.totalQuizzes ?? 0}</strong> ({assessments?.quizAttempts ?? 0} attempts)</div>
                <div>Avg Quiz Marks: <strong>{fmtNum(assessments?.averageQuizMarks)}</strong></div>
                <div>Pass Rate: <strong>{fmtPct(assessments?.passRate)}</strong> · Failure Rate: <strong>{fmtPct(assessments?.failureRate)}</strong></div>
                <div>Descriptive Pending Grading: <strong>{assessments?.descriptivePending ?? 0}</strong></div>
              </div>
            </div>

            <div className="inst-card">
              <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>Attendance Breakdown</h3>
              <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div>Active Sessions: <strong>{attendance?.totalSessions ?? 0}</strong> (Cancelled: {attendance?.cancelledSessions ?? 0})</div>
                <div>Total Records: <strong>{attendance?.totalRecords ?? 0}</strong></div>
                <div>Present: <strong>{fmtPct(attendance?.presentPercentage)}</strong></div>
                <div>Absent: <strong>{fmtPct(attendance?.absentPercentage)}</strong></div>
                <div>Late: <strong>{fmtPct(attendance?.latePercentage)}</strong> · Excused: <strong>{fmtPct(attendance?.excusedPercentage)}</strong></div>
              </div>
            </div>
          </div>

          {/* Course Performance Table */}
          <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)', fontWeight: 700 }}>Course Performance</div>
            {courseRows.length === 0 ? (
              <div style={{ padding: '1.5rem', color: 'var(--color-text-muted)', fontSize: '13px' }}>No course analytics available.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Course</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Learners</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Completion</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Avg Progress</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Avg Assignment</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Avg Quiz</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {courseRows.map((c) => (
                    <tr key={c.courseId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{c.courseName}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{c.enrolledLearners}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(c.completionPercentage)}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(c.averageProgress)}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{fmtNum(c.averageAssignmentScore)}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{fmtNum(c.averageQuizScore)}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(c.attendancePercentage)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Learner Performance Table */}
          <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--color-border)', fontWeight: 700 }}>Learner Performance</div>
            {learnerRows.length === 0 ? (
              <div style={{ padding: '1.5rem', color: 'var(--color-text-muted)', fontSize: '13px' }}>No learner performance records found.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Learner</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Course</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Progress</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Assignment Avg</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Quiz Avg</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Attendance</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {learnerRows.map((l, idx) => {
                    const badge = PERF_BADGE[l.performanceCategory] || PERF_BADGE.ON_TRACK;
                    return (
                      <tr key={`${l.learnerId}-${l.courseId}-${idx}`} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{l.learnerName}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>{l.courseName}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(l.courseProgress)}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(l.averageAssignmentScore)}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(l.averageQuizScore)}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>{fmtPct(l.attendancePercentage)}</td>
                        <td style={{ padding: '0.75rem 1rem' }}><span className={badge.cls}>{badge.label}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
