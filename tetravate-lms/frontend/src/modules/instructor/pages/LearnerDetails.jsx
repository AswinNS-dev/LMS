import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Building2,
  Calendar,
  BookOpen,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  FileText,
  ClipboardCheck,
  UserCheck,
  Activity,
  RotateCcw,
  UserPlus,
  CheckCircle2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Card,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  FormAlert,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from '../components/shared/ui';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

const COURSE_PROGRESS_BADGE = {
  COMPLETED: { label: 'Completed', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'info' },
  NOT_STARTED: { label: 'Not Started', variant: 'warning' },
};

const QUIZ_STATUS_BADGE = {
  IN_PROGRESS: { label: 'In Progress', variant: 'info' },
  SUBMITTED: { label: 'Submitted', variant: 'info' },
  PENDING_EVALUATION: { label: 'Pending Evaluation', variant: 'warning' },
  AUTO_GRADED: { label: 'Auto-Graded', variant: 'success' },
  GRADED: { label: 'Graded', variant: 'success' },
  TIMED_OUT: { label: 'Timed Out', variant: 'error' },
};

const ATTENDANCE_BADGE = {
  PRESENT: { label: 'Present', variant: 'success' },
  LATE: { label: 'Late', variant: 'warning' },
  ABSENT: { label: 'Absent', variant: 'error' },
  EXCUSED: { label: 'Excused', variant: 'info' },
};

const ACTIVITY_STYLE = {
  ENROLLMENT: { icon: UserPlus, bg: 'var(--color-primary-soft)', color: 'var(--color-primary)' },
  LESSON_COMPLETED: { icon: CheckCircle2, bg: 'var(--color-success-soft)', color: 'var(--color-success)' },
  ASSIGNMENT_SUBMISSION: { icon: FileText, bg: 'var(--color-warning-soft)', color: 'var(--color-warning)' },
  ASSIGNMENT_RESUBMISSION: { icon: RotateCcw, bg: 'var(--color-info-soft)', color: 'var(--color-info)' },
  QUIZ_ATTEMPT: { icon: ClipboardCheck, bg: 'var(--color-info-soft)', color: 'var(--color-info)' },
  ASSESSMENT_COMPLETED: { icon: ClipboardCheck, bg: 'var(--color-primary-soft)', color: 'var(--color-primary)' },
  ATTENDANCE: { icon: UserCheck, bg: 'var(--color-success-soft)', color: 'var(--color-success)' },
};

export function LearnerDetails() {
  const { learnerId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgErr, setImgErr] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await instructorApi.getLearnerProfile(learnerId);
    if (res.success && res.data?.learner) {
      setData(res.data);
      setImgErr(false);
    } else {
      setError(res.message || 'Learner not found or access denied');
    }
    setLoading(false);
  }, [learnerId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <Card aria-hidden="true">
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div className="inst-skeleton" style={{ width: '60px', height: '60px', borderRadius: '50%' }} />
            <div style={{ flex: 1 }}>
              <div className="inst-skeleton" style={{ height: '20px', width: '35%', marginBottom: '0.5rem' }} />
              <div className="inst-skeleton" style={{ height: '14px', width: '55%' }} />
            </div>
          </div>
        </Card>
        <Card aria-hidden="true">
          <div className="inst-skeleton" style={{ height: '18px', width: '30%', marginBottom: '0.8rem' }} />
          <div className="inst-skeleton" style={{ height: '56px', width: '100%' }} />
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
          Unable to Load Learner Profile
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button as={Link} to="/instructor/learners" variant="secondary">
            <ArrowLeft size={14} /> Back to My Learners
          </Button>
          <Button variant="primary" onClick={loadProfile}>
            <RefreshCw size={14} /> Retry
          </Button>
        </div>
      </Card>
    );
  }

  const { learner, enrollments = [], performance = {}, activity = [] } = data;
  const assignments = performance.assignments || [];
  const assessments = performance.assessments || [];
  const attendance = performance.attendance || {
    summary: { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0, excusedCount: 0, attendancePercentage: null },
    records: [],
  };

  const initials = `${learner.firstName?.[0] || ''}${learner.lastName?.[0] || ''}`.toUpperCase() || 'L';
  const atRiskEnrollments = enrollments.filter((e) => e.isAtRisk);
  const avgProgress =
    enrollments.length > 0
      ? Math.round((enrollments.reduce((acc, e) => acc + e.progress, 0) / enrollments.length) * 10) / 10
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Button as={Link} to="/instructor/learners" variant="secondary">
          <ArrowLeft size={15} /> Back to My Learners
        </Button>

        <Button as={Link} to={`/instructor/attendance/learners/${learner.id}`} variant="outline" size="sm">
          <UserCheck size={14} /> Full Attendance History
        </Button>
      </div>

      {/* A. Learner Profile Header */}
      <Card>
        <div className="inst-learner-profile-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', flex: '1 1 300px', minWidth: 0 }}>
            <div className="inst-learner-avatar-lg" aria-hidden="true">
              {learner.avatarUrl && !imgErr ? (
                <img src={learner.avatarUrl} alt="" onError={() => setImgErr(true)} />
              ) : (
                initials
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '21px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                  {learner.firstName} {learner.lastName}
                </h2>
                <Badge variant={learner.userStatus === 'ACTIVE' ? 'success' : 'neutral'}>
                  {learner.userStatus || 'ACTIVE'}
                </Badge>
                {atRiskEnrollments.length > 0 && (
                  <Badge variant="warning">
                    <AlertTriangle size={12} aria-hidden="true" /> At-Risk ({atRiskEnrollments.length})
                  </Badge>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem 1.25rem', flexWrap: 'wrap', marginTop: '0.45rem', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', wordBreak: 'break-all' }}>
                  <Mail size={14} aria-hidden="true" /> {learner.email}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Building2 size={14} aria-hidden="true" /> {learner.organizationName}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Calendar size={14} aria-hidden="true" /> Joined {new Date(learner.joinedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Enrolled Courses</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                {enrollments.length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Avg. Progress</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-primary)' }}>
                {avgProgress}%
              </div>
            </div>
          </div>
        </div>

        {atRiskEnrollments.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <FormAlert variant="warning">
              <strong>Attention Recommended:</strong>{' '}
              {atRiskEnrollments.map((e) => `${e.courseTitle}: ${e.riskReason}`).join(' | ')}
            </FormAlert>
          </div>
        )}
      </Card>

      {/* B. Progress Overview & Course Enrollments */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <BookOpen size={17} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            <CardTitle>Course Progress Overview</CardTitle>
          </div>
        </CardHeader>

        {enrollments.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No active enrollments found for your courses.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {enrollments.map((enr) => {
              const badge = COURSE_PROGRESS_BADGE[enr.completionStatus] || COURSE_PROGRESS_BADGE.NOT_STARTED;
              const pct = Math.min(100, Math.max(0, enr.progress));
              const lp = enr.lessonProgress || {};

              return (
                <div key={enr.enrollmentId} className="inst-learner-enrollment-item">
                  <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <Link
                        to={`/instructor/courses/${enr.courseId}`}
                        style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none', fontSize: '14.5px' }}
                      >
                        {enr.courseTitle}
                      </Link>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                      {enr.isAtRisk && (
                        <Badge variant="warning">
                          <AlertTriangle size={11} aria-hidden="true" /> At-Risk
                        </Badge>
                      )}
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '0.3rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      <span>{enr.courseCategory || 'General'}</span>
                      <span>·</span>
                      <span>Enrolled {new Date(enr.enrolledAt).toLocaleDateString()}</span>
                      <span>·</span>
                      <span>
                        Last activity: {enr.lastActivityAt ? new Date(enr.lastActivityAt).toLocaleString() : 'None recorded'}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--color-text-body)', marginTop: '0.35rem' }}>
                      {lp.lessonTrackingAvailable ? (
                        <span>
                          Lesson progress: <strong>{lp.completedLessons}</strong> of <strong>{lp.trackedLessonTotal}</strong> completed
                          {lp.inProgressLessons > 0 ? ` (${lp.inProgressLessons} in progress)` : ''}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-text-muted)' }}>
                          Lesson-level progress records unavailable ({lp.instructorModulesCount || 0} module{lp.instructorModulesCount !== 1 ? 's' : ''}, {lp.instructorLessonsCount || 0} curriculum lesson{lp.instructorLessonsCount !== 1 ? 's' : ''} configured)
                        </span>
                      )}
                    </div>

                    {enr.isAtRisk && enr.riskReason && (
                      <div style={{ fontSize: '12px', color: 'var(--color-warning)', marginTop: '0.35rem', fontWeight: 500 }}>
                        Flagged reason: {enr.riskReason}
                      </div>
                    )}
                  </div>

                  <div style={{ width: '160px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Overall Progress</span>
                      <span className="inst-mono-id">{enr.progress}%</span>
                    </div>
                    <div className="inst-progress-track">
                      <div
                        className="inst-progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct >= 100 ? 'var(--color-success)' : 'var(--color-primary)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* C. Assignment Performance */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <FileText size={17} style={{ color: 'var(--color-warning)' }} aria-hidden="true" />
            <CardTitle>Assignment Performance ({assignments.length})</CardTitle>
          </div>
          <Link to="/instructor/grading" className="inst-widget-link">
            Grading Queue <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </CardHeader>

        {assignments.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No published assignments exist yet across this learner's active courses.
          </p>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Assignment</TableHeaderCell>
                  <TableHeaderCell>Due Date</TableHeaderCell>
                  <TableHeaderCell>Submission</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Result / Feedback</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assignments.map((a) => (
                  <TableRow key={a.assignmentId}>
                    <TableCell>
                      <Link
                        to={`/instructor/assignments/${a.assignmentId}`}
                        style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}
                      >
                        {a.title}
                      </Link>
                      <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{a.courseTitle}</div>
                    </TableCell>

                    <TableCell style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(a.dueDate).toLocaleDateString()}
                    </TableCell>

                    <TableCell>
                      {a.submissionId ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            <AssignmentStatusBadge status={a.submissionStatus} type="submission" />
                            {a.isLate && a.submissionStatus !== 'LATE' && <Badge variant="error">Late</Badge>}
                            {a.attemptNumber > 1 && <Badge variant="neutral">Attempt #{a.attemptNumber}</Badge>}
                          </div>
                          <span style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                            Submitted {new Date(a.submittedAt).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <Badge variant="neutral">Not Submitted</Badge>
                      )}
                    </TableCell>

                    <TableCell style={{ whiteSpace: 'nowrap' }}>
                      {a.marksAwarded !== null && a.marksAwarded !== undefined ? (
                        <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                          {a.marksAwarded} / {a.maxMarks}
                        </span>
                      ) : (
                        <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                          — / {a.maxMarks}
                        </span>
                      )}
                    </TableCell>

                    <TableCell>
                      {a.submissionId ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', alignItems: 'flex-start' }}>
                          <Badge variant={a.resultPublished ? 'success' : 'neutral'}>
                            {a.resultPublished ? 'Published' : 'Unpublished'}
                          </Badge>
                          {a.feedback && (
                            <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={a.feedback}>
                              {a.feedback}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>—</span>
                      )}
                    </TableCell>

                    <TableCell align="right">
                      {a.submissionId ? (
                        <Button as={Link} to={`/instructor/submissions/${a.submissionId}`} variant="secondary" size="sm">
                          Open <ArrowRight size={13} />
                        </Button>
                      ) : (
                        <Button as={Link} to={`/instructor/assignments/${a.assignmentId}/submissions`} variant="ghost" size="sm">
                          View All
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* D. Assessment Performance */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ClipboardCheck size={17} style={{ color: 'var(--color-info)' }} aria-hidden="true" />
            <CardTitle>Assessment Performance ({assessments.length})</CardTitle>
          </div>
          <Link to="/instructor/assessments/grading" className="inst-widget-link">
            Assessment Grading <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </CardHeader>

        {assessments.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No published quizzes or assessments exist yet across this learner's active courses.
          </p>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Assessment</TableHeaderCell>
                  <TableHeaderCell>Attempts</TableHeaderCell>
                  <TableHeaderCell>Latest Status</TableHeaderCell>
                  <TableHeaderCell>Score</TableHeaderCell>
                  <TableHeaderCell>Completed</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {assessments.map((q) => {
                  const st = QUIZ_STATUS_BADGE[q.latestStatus] || { label: q.latestStatus || 'Not Attempted', variant: 'neutral' };
                  return (
                    <TableRow key={q.quizId}>
                      <TableCell>
                        <Link
                          to={`/instructor/assessments/${q.quizId}`}
                          style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}
                        >
                          {q.quizTitle}
                        </Link>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                          {q.courseTitle}
                          {q.hasDescriptiveQuestions ? ' · Includes descriptive grading' : ''}
                        </div>
                      </TableCell>

                      <TableCell style={{ whiteSpace: 'nowrap' }}>
                        {q.attemptCount > 0 ? (
                          <span>
                            {q.attemptCount} (Latest #{q.latestAttemptNumber})
                          </span>
                        ) : (
                          <span style={{ color: 'var(--color-text-muted)' }}>0 attempts</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {q.latestAttemptId ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                            <Badge variant={st.variant}>{st.label}</Badge>
                            {q.resultPublished && <Badge variant="primary">Published</Badge>}
                          </div>
                        ) : (
                          <Badge variant="neutral">Not Attempted</Badge>
                        )}
                      </TableCell>

                      <TableCell style={{ whiteSpace: 'nowrap' }}>
                        {q.isScored && q.finalMarks !== null ? (
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                              {q.finalMarks} / {q.totalMarks}
                            </div>
                            {q.percentage !== null && (
                              <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                                {q.percentage}% (Pass {q.passingPercentage}%)
                              </div>
                            )}
                          </div>
                        ) : q.pendingDescriptiveEvaluation ? (
                          <Badge variant="warning">Pending descriptive review</Badge>
                        ) : q.latestAttemptId ? (
                          <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>Not scored yet</span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>—</span>
                        )}
                      </TableCell>

                      <TableCell style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {q.submittedAt ? new Date(q.submittedAt).toLocaleDateString() : '—'}
                      </TableCell>

                      <TableCell align="right">
                        {q.latestAttemptId ? (
                          <Button as={Link} to={`/instructor/attempts/${q.latestAttemptId}`} variant="secondary" size="sm">
                            Review <ArrowRight size={13} />
                          </Button>
                        ) : (
                          <Button as={Link} to={`/instructor/assessments/${q.quizId}/attempts`} variant="ghost" size="sm">
                            Attempts
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* E. Attendance Information */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <UserCheck size={17} style={{ color: 'var(--color-success)' }} aria-hidden="true" />
            <CardTitle>Class Attendance</CardTitle>
          </div>
          <Link to={`/instructor/attendance/learners/${learner.id}`} className="inst-widget-link">
            Detailed View <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </CardHeader>

        <div className="inst-learner-metrics-grid" style={{ marginBottom: '1rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Recorded Sessions</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.2rem' }}>
              {attendance.summary.totalSessions}
            </div>
          </div>
          <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Present</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.2rem' }}>
              {attendance.summary.presentCount}
            </div>
          </div>
          <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Absent</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-error)', marginTop: '0.2rem' }}>
              {attendance.summary.absentCount}
            </div>
          </div>
          <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Late / Excused</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.2rem' }}>
              {attendance.summary.lateCount + attendance.summary.excusedCount}
            </div>
          </div>
          <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
            <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', fontWeight: 600 }}>Attendance %</div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '20px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.2rem' }}>
              {attendance.summary.attendancePercentage !== null
                ? `${attendance.summary.attendancePercentage}%`
                : '—'}
            </div>
          </div>
        </div>

        {attendance.records.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No attendance records have been marked for this learner across non-cancelled class sessions.
          </p>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Session / Course</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Remarks</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attendance.records.map((rec) => {
                  const attBadge = ATTENDANCE_BADGE[rec.status] || { label: rec.status, variant: 'neutral' };
                  return (
                    <TableRow key={rec.id}>
                      <TableCell>
                        <Link
                          to={`/instructor/classes/${rec.classSessionId}`}
                          style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}
                        >
                          {rec.classTitle}
                        </Link>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{rec.courseTitle}</div>
                      </TableCell>
                      <TableCell style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {new Date(rec.startTime).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={attBadge.variant}>{attBadge.label}</Badge>
                      </TableCell>
                      <TableCell style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                        {rec.remarks || '—'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* F. Learner Activity Timeline */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Activity size={17} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
            <CardTitle>Learner Activity Timeline</CardTitle>
          </div>
        </CardHeader>

        {activity.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            No tracked learner events recorded yet. Course enrollments, lesson completions, assignment submissions, quiz attempts, and attendance logs will appear here chronologically.
          </p>
        ) : (
          <div className="inst-learner-timeline">
            {activity.map((ev) => {
              const cfg = ACTIVITY_STYLE[ev.type] || ACTIVITY_STYLE.ENROLLMENT;
              const Icon = cfg.icon;
              return (
                <div key={`${ev.type}-${ev.id}`} className="inst-learner-timeline-item">
                  <div
                    className="inst-learner-timeline-icon"
                    style={{ backgroundColor: cfg.bg, color: cfg.color }}
                    aria-hidden="true"
                  >
                    <Icon size={15} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--color-text-body)', marginTop: '0.15rem' }}>
                      {ev.link ? (
                        <Link to={ev.link} style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 500 }}>
                          {ev.description}
                        </Link>
                      ) : (
                        ev.description
                      )}
                      {ev.courseTitle && ev.description !== ev.courseTitle && (
                        <span style={{ color: 'var(--color-text-muted)' }}> · {ev.courseTitle}</span>
                      )}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)', marginTop: '0.2rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={11} aria-hidden="true" />
                      {new Date(ev.occurredAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
