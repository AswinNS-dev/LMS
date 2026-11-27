import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  TrendingUp,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { ProgressBar } from '../components/ProgressBar';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { formatDate, timeAgo } from '../utils/format';

const ACTIVITY_ICONS = {
  LESSON_COMPLETED: CheckCircle2,
  ENROLLMENT: BookOpen,
  ASSESSMENT_SUBMITTED: ClipboardCheck,
};

export function ProgressPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getProgress(),
    []
  );

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="My Progress" description="Loading your learning record." />
        <LoadingState label="Loading progress" rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="My Progress" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { summary, courses, assessments, activity } = data;
  const attempted = assessments.filter((assessment) => assessment.attemptsUsed > 0);

  return (
    <div className="lr-page">
      <PageHeader
        title="My Progress"
        description="A complete view of your lesson completion, course milestones and assessment performance."
        actions={
          <Link className="lr-btn lr-btn--primary" to="/learner/recommendations">
            <TrendingUp size={16} /> What to study next
          </Link>
        }
      />

      <div className="lr-stat-grid">
        <StatCard
          icon={TrendingUp}
          label="Overall progress"
          value={summary.overallProgress + '%'}
          hint={summary.lessonsCompleted + ' of ' + summary.totalLessons + ' lessons complete'}
          tone="primary"
        />
        <StatCard
          icon={CheckCircle2}
          label="Lessons completed"
          value={summary.lessonsCompleted}
          hint={summary.pendingLessons + ' lessons remaining'}
          tone="success"
        />
        <StatCard
          icon={Award}
          label="Courses completed"
          value={summary.completedCourses + ' / ' + summary.enrolledCourses}
          hint={summary.inProgressCourses + ' still in progress'}
          tone="warning"
        />
        <StatCard
          icon={ClipboardCheck}
          label="Average assessment score"
          value={summary.averageAssessmentScore === null ? '—' : summary.averageAssessmentScore + '%'}
          hint={summary.assessmentsTaken + ' attempted · ' + summary.assessmentsPassed + ' passed'}
          tone="info"
        />
      </div>

      <div className="lr-progress-top">
        <SectionCard title="Overall completion" subtitle="Across every course you are enrolled in">
          <div className="lr-progress-ring-row">
            <div
              className="lr-ring lr-ring--lg"
              style={{ '--lr-value': summary.overallProgress }}
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={summary.overallProgress}
              aria-label="Overall course completion"
            >
              <span className="lr-ring__inner">
                <strong>{summary.overallProgress}%</strong>
                <small>complete</small>
              </span>
            </div>
            <div className="lr-progress-legend">
              <p className="lr-progress-legend__lead">
                {summary.lessonsCompleted} of {summary.totalLessons} published lessons are complete.
              </p>
              <ul>
                <li>
                  <span className="lr-dot lr-dot--success" />
                  <span>Courses completed</span>
                  <strong>{summary.completedCourses}</strong>
                </li>
                <li>
                  <span className="lr-dot lr-dot--primary" />
                  <span>Courses in progress</span>
                  <strong>{summary.inProgressCourses}</strong>
                </li>
                <li>
                  <span className="lr-dot" />
                  <span>Lessons remaining</span>
                  <strong>{summary.pendingLessons}</strong>
                </li>
              </ul>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Assessment performance" subtitle="Based on your best submitted attempt">
          <div className="lr-score-panel">
            <div className="lr-score-panel__item">
              <strong>{summary.averageAssessmentScore === null ? '—' : summary.averageAssessmentScore + '%'}</strong>
              <span>Average score</span>
            </div>
            <div className="lr-score-panel__item">
              <strong>{summary.assessmentsPassed}</strong>
              <span>Assessments passed</span>
            </div>
            <div className="lr-score-panel__item">
              <strong>{summary.assessmentsTaken}</strong>
              <span>Assessments attempted</span>
            </div>
          </div>
          <Link className="lr-btn lr-btn--secondary lr-btn--full lr-btn--sm" to="/learner/assessments">
            View assessment results <ArrowRight size={15} />
          </Link>
        </SectionCard>
      </div>

      <SectionCard title="Course progress" subtitle="Completion by enrolled course">
        {courses.length ? (
          <ul className="lr-progress-courses">
            {courses.map((course) => (
              <li className="lr-progress-course" key={course.id}>
                <div className="lr-progress-course__head">
                  <div>
                    <Link className="lr-progress-course__title" to={'/learner/courses/' + course.id}>
                      {course.title}
                    </Link>
                    <span className="lr-progress-course__meta">
                      {course.category} · {course.completedLessons} of {course.lessonCount} lessons
                    </span>
                  </div>
                  <StatusBadge
                    variant={course.isCompleted ? 'success' : course.learningStatus === 'IN_PROGRESS' ? 'primary' : 'neutral'}
                    dot
                  >
                    {course.isCompleted ? 'Completed' : course.learningStatus === 'IN_PROGRESS' ? 'In progress' : 'Not started'}
                  </StatusBadge>
                </div>
                <div className="lr-progress-course__bar">
                  <ProgressBar
                    value={course.progress}
                    tone={course.isCompleted ? 'success' : 'primary'}
                    label={'Progress in ' + course.title}
                  />
                  <strong>{course.progress}%</strong>
                </div>
                <div className="lr-progress-course__foot">
                  <span>
                    {course.lastAccessedAt
                      ? 'Last studied ' + timeAgo(course.lastAccessedAt)
                      : 'Not started yet'}{' '}
                    · Enrolled {formatDate(course.enrolledAt)}
                  </span>
                  <Link className="lr-link" to={'/learner/courses/' + course.id}>
                    Open course <ChevronRight size={14} />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No course progress yet"
            description="Course completion appears here once you are enrolled and start learning."
          />
        )}
      </SectionCard>

      <SectionCard
        title="Assessment performance details"
        subtitle="Your best score and attempt count for each assessment"
      >
        {attempted.length ? (
          <div className="lr-table-wrap">
            <table className="lr-table">
              <thead>
                <tr>
                  <th scope="col">Assessment</th>
                  <th scope="col">Course</th>
                  <th scope="col">Attempts</th>
                  <th scope="col">Best score</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="lr-sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {attempted.map((assessment) => (
                  <tr key={assessment.id}>
                    <td><Link className="lr-table__link" to={'/learner/assessments/' + assessment.id}>{assessment.title}</Link></td>
                    <td className="lr-table__muted">{assessment.courseTitle}</td>
                    <td>{assessment.attemptsUsed}</td>
                    <td><strong>{assessment.bestScore === null ? '—' : assessment.bestScore + '%'}</strong></td>
                    <td>
                      <StatusBadge variant={assessment.passed ? 'success' : 'error'} dot>
                        {assessment.passed ? 'Passed' : 'Not passed'}
                      </StatusBadge>
                    </td>
                    <td className="lr-table__action">
                      <Link className="lr-link" to={'/learner/assessments/' + assessment.id}>
                        View <ChevronRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            title="No assessment results yet"
            description="Once you submit an assessment, your score and pass status will appear here."
            action={<Link className="lr-btn lr-btn--secondary" to="/learner/assessments">View assessments</Link>}
          />
        )}
      </SectionCard>

      <SectionCard title="Learning activity" subtitle="Your recent lesson and assessment milestones">
        {activity.length ? (
          <ul className="lr-activity">
            {activity.map((item) => {
              const Icon = ACTIVITY_ICONS[item.type] || CheckCircle2;
              return (
                <li className="lr-activity__item" key={item.type + '-' + item.id}>
                  <span className="lr-activity__icon" aria-hidden="true"><Icon size={16} /></span>
                  <div className="lr-activity__body">
                    <Link className="lr-activity__title" to={item.link}>{item.title}</Link>
                    <span className="lr-activity__meta">
                      {item.courseTitle} · {timeAgo(item.occurredAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={Clock3}
            title="No activity recorded"
            description="Complete a lesson or submit an assessment to start your learning history."
          />
        )}
      </SectionCard>
    </div>
  );
}
