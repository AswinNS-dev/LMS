import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Layers,
  Play,
  ShieldCheck,
  Type,
  UserRound,
  Video,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { BookmarkButton } from '../components/BookmarkButton';
import { ProgressBar } from '../components/ProgressBar';
import { SectionCard } from '../components/SectionCard';
import { StatusBadge } from '../components/StatusBadge';
import { ModuleAccordion } from '../components/ModuleAccordion';
import { ErrorState, LoadingState } from '../components/States';
import { formatDate, formatDuration } from '../utils/format';

const MATERIAL_TYPES = {
  VIDEO: { icon: Video, label: 'Video lessons' },
  DOCUMENT: { icon: FileText, label: 'Document lessons' },
  TEXT: { icon: Type, label: 'Text lessons' },
};

export function CourseDetailPage() {
  const { courseId } = useParams();
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getCourse(courseId),
    [courseId]
  );

  const materials = useMemo(() => {
    if (!data?.modules) return [];
    const counts = {};
    data.modules.forEach((module) => {
      module.lessons.forEach((lesson) => {
        counts[lesson.contentType] = (counts[lesson.contentType] || 0) + 1;
      });
    });
    return Object.entries(counts).map(([type, count]) => ({
      type,
      count,
      ...(MATERIAL_TYPES[type] || { icon: FileText, label: type }),
    }));
  }, [data]);

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="Course details" description="Loading the course curriculum." />
        <LoadingState label="Loading course" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <Link className="lr-back-link" to="/learner/courses"><ArrowLeft size={16} /> All courses</Link>
        <ErrorState
          title={error.code === 'COURSE_ACCESS_DENIED' ? 'You do not have access to this course' : undefined}
          error={error}
          onRetry={error.code === 'COURSE_ACCESS_DENIED' ? undefined : refetch}
          action={<Link className="lr-btn lr-btn--secondary" to="/learner/courses">Back to my courses</Link>}
        />
      </div>
    );
  }

  const { course, modules, assessmentCount, certificate } = data;
  const certificateIssued = certificate?.status === 'ISSUED';
  const learnHref = course.continueLessonId
    ? '/learner/courses/' + course.id + '/learn/' + course.continueLessonId
    : null;
  const lessonTotal = course.lessonCount;

  return (
    <div className="lr-page">
      <Link className="lr-back-link" to="/learner/courses">
        <ArrowLeft size={16} /> All courses
      </Link>

      <section className="lr-course-hero">
        <div className="lr-course-hero__content">
          <div className="lr-course-hero__chips">
            <span className="lr-chip lr-chip--on-dark">{course.category}</span>
            {course.isAvailable === false ? <StatusBadge variant="warning">Unavailable</StatusBadge> : null}
            {course.isCompleted ? (
              <span className="lr-chip lr-chip--success"><CheckCircle2 size={13} /> Completed</span>
            ) : course.progress > 0 ? (
              <span className="lr-chip lr-chip--on-dark">In progress</span>
            ) : (
              <span className="lr-chip lr-chip--on-dark">Not started</span>
            )}
          </div>
          <h1 className="lr-course-hero__title">{course.title}</h1>
          <p className="lr-course-hero__description">
            {course.description || 'Your instructor has not added a course description yet.'}
          </p>
          <ul className="lr-course-hero__meta">
            <li><UserRound size={15} /> {course.instructor}</li>
            <li><Clock3 size={15} /> {formatDuration(course.duration)}</li>
            {course.level ? <li><BarChart3 size={15} /> {course.level}</li> : null}
            <li><Layers size={15} /> {modules.length} modules · {lessonTotal} lessons</li>
            <li><CalendarDays size={15} /> Enrolled {formatDate(course.enrolledAt)}</li>
          </ul>
          <div className="lr-course-hero__actions">
            {learnHref ? (
              <Link className="lr-btn lr-btn--on-dark" to={learnHref}>
                {course.isCompleted ? <CheckCircle2 size={16} /> : <Play size={16} />}
                {course.isCompleted
                  ? 'Review course'
                  : course.progress > 0
                    ? 'Continue learning'
                    : 'Start learning'}
                <ArrowRight size={16} />
              </Link>
            ) : (
              <button type="button" className="lr-btn lr-btn--on-dark" disabled>
                <BookOpen size={16} /> Lessons coming soon
              </button>
            )}
            <BookmarkButton payload={{ bookmarkType: 'COURSE', courseId: course.id }} label="Save course" />
 <Link className="lr-btn lr-btn--outline-light" to="/learner/feedback">Feedback</Link>
 <Link className="lr-btn lr-btn--outline-light" to={'/learner/assessments?courseId=' + course.id}>
              <ClipboardList size={16} /> Assessments ({assessmentCount})
            </Link>
          </div>
        </div>

        <div className="lr-course-hero__panel">
          <div
            className="lr-ring"
            style={{ '--lr-value': course.progress }}
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={course.progress}
            aria-label="Course progress"
          >
            <span className="lr-ring__inner">
              <strong>{course.progress}%</strong>
              <small>complete</small>
            </span>
          </div>
          <p className="lr-course-hero__panel-label">
            {course.completedLessons} of {lessonTotal} lessons completed
          </p>
          <ProgressBar value={course.progress} />
        </div>
      </section>

      <div className="lr-course-layout">
        <div className="lr-course-main">
          <SectionCard
            title="Curriculum"
            subtitle={modules.length + ' modules · ' + lessonTotal + ' published lessons'}
            flush
          >
            <ModuleAccordion
              modules={modules}
              courseId={course.id}
              currentLessonId={course.continueLessonId}
            />
          </SectionCard>
        </div>

        <aside className="lr-course-aside">
          <SectionCard title="Your progress">
            <dl className="lr-detail-list">
              <div>
                <dt>Lessons completed</dt>
                <dd>{course.completedLessons} / {lessonTotal}</dd>
              </div>
              <div>
                <dt>Course progress</dt>
                <dd>{course.progress}%</dd>
              </div>
              <div>
                <dt>Last opened</dt>
                <dd>{course.lastLesson ? course.lastLesson.title : 'Not started'}</dd>
              </div>
              <div>
                <dt>Next lesson</dt>
                <dd>{course.nextLesson ? course.nextLesson.title : course.isCompleted ? 'Course complete' : '—'}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard title="Assessments">
            <div className="lr-aside-stat">
              <span className="lr-aside-stat__icon"><ClipboardList size={20} /></span>
              <div>
                <strong>{assessmentCount}</strong>
                <span>{assessmentCount === 1 ? 'published assessment' : 'published assessments'}</span>
              </div>
            </div>
            <Link className="lr-btn lr-btn--secondary lr-btn--full lr-btn--sm" to={'/learner/assessments?courseId=' + course.id}>
              Open assessments <ArrowRight size={15} />
            </Link>
          </SectionCard>

          <SectionCard title="Certificate">
            {certificate ? (
              <div className="lr-certificate-mini">
                <span className="lr-certificate-mini__icon"><Award size={22} /></span>
                <div>
                  <StatusBadge variant={certificateIssued ? 'success' : 'neutral'} dot>
                    {certificateIssued ? 'Issued' : certificate.status}
                  </StatusBadge>
                  <p className="lr-certificate-mini__number">{certificate.certificateNumber}</p>
                  <p className="lr-certificate-mini__date">
                    {certificateIssued ? 'Issued ' + formatDate(certificate.issuedAt) : 'Certificate record status: ' + certificate.status}
                  </p>
                </div>
                <Link className="lr-btn lr-btn--secondary lr-btn--sm lr-btn--full" to="/learner/certificates">
                  View certificate
                </Link>
              </div>
            ) : (
              <div className="lr-note">
                <ShieldCheck size={20} />
                <p>
                  {course.isCompleted
                    ? 'This course is complete, but no certificate record is available yet. Check the certificates page or contact your organization administrator.'
                    : 'Complete every lesson to become eligible for a course certificate.'}
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Learning materials">
            {materials.length ? (
              <ul className="lr-material-list">
                {materials.map((material) => {
                  const Icon = material.icon;
                  return (
                    <li key={material.type}>
                      <span className="lr-material-list__icon"><Icon size={16} /></span>
                      <span>{material.label}</span>
                      <strong>{material.count}</strong>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="lr-muted">No lesson materials have been published yet.</p>
            )}
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
