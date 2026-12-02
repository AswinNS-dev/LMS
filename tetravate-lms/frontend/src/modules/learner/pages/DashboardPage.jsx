import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Play,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, notifyBadgeChanged, unwrap } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { SectionCard } from '../components/SectionCard';
import { ProgressBar } from '../components/ProgressBar';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { NotificationItem } from '../components/NotificationItem';
import { RecommendationCard } from '../components/RecommendationCard';
import { StudyPlannerWidget } from '../components/StudyPlannerWidget';
import { EngagementStrip } from '../components/EngagementStrip';
import { timeAgo, dueLabel } from '../utils/format';

const ACTIVITY_ICONS = {
  LESSON_COMPLETED: CheckCircle2,
  ENROLLMENT: BookOpen,
  ASSESSMENT_SUBMITTED: ClipboardCheck,
};

function ContinueCourse({ item }) {
  if (!item) {
    return (
      <SectionCard title="Continue learning">
        <EmptyState
          icon={BookOpen}
          title="No active course"
          description="Start a course from My Courses and your next lesson will appear here."
          action={<Link className="lr-btn lr-btn--primary" to="/learner/courses">Browse my courses</Link>}
        />
      </SectionCard>
    );
  }

  const target = item.lessonId
    ? '/learner/courses/' + item.courseId + '/learn/' + item.lessonId
    : '/learner/courses/' + item.courseId;
  const lessonLine = item.nextLesson
    ? 'Next up: ' + item.nextLesson.title
    : item.lastLesson
      ? 'Last opened: ' + item.lastLesson.title
      : 'Open the curriculum to begin this course.';

  return (
    <section className="lr-continue">
      <div className="lr-continue__art">
        <BookOpen size={26} strokeWidth={1.7} aria-hidden="true" />
        <span>{item.category}</span>
      </div>
      <div className="lr-continue__body">
        <div className="lr-continue__top">
          <span className="lr-eyebrow">Continue learning</span>
          <StatusBadge variant="primary" dot>In progress</StatusBadge>
        </div>
        <h2 className="lr-continue__title">{item.courseTitle}</h2>
        <p className="lr-continue__lesson">{lessonLine}</p>
        <div className="lr-continue__progress">
          <ProgressBar value={item.progress} label={'Progress in ' + item.courseTitle} />
          <span className="lr-continue__percent">{item.progress}%</span>
        </div>
        <p className="lr-continue__meta">
          {item.completedLessons} of {item.lessonCount} lessons complete
          {item.instructor ? ' · ' + item.instructor : ''}
        </p>
        <div className="lr-continue__actions">
          <Link className="lr-btn lr-btn--primary" to={target}>
            <Play size={16} />
            {item.progress > 0 ? 'Resume lesson' : 'Start learning'}
          </Link>
          <Link className="lr-btn lr-btn--secondary" to={'/learner/courses/' + item.courseId}>
            Course overview
          </Link>
        </div>
      </div>
    </section>
  );
}

function CourseRow({ course }) {
  return (
    <Link className="lr-course-row" to={'/learner/courses/' + course.id}>
      <span className="lr-course-row__icon" aria-hidden="true">
        <BookOpen size={18} />
      </span>
      <span className="lr-course-row__body">
        <span className="lr-course-row__title">{course.title}</span>
        <span className="lr-course-row__meta">
          {course.category} · {course.completedLessons} of {course.lessonCount} lessons
        </span>
      </span>
      <span className="lr-course-row__progress">
        <ProgressBar value={course.progress} size="sm" tone={course.isCompleted ? 'success' : 'primary'} />
        <span>{course.progress}%</span>
      </span>
      <ChevronRight size={17} className="lr-course-row__chevron" aria-hidden="true" />
    </Link>
  );
}

function ActivityFeed({ items }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={Clock3}
        title="No activity yet"
        description="Lesson completions and assessment submissions will appear here as you learn."
      />
    );
  }

  return (
    <ul className="lr-activity">
      {items.map((item) => {
        const Icon = ACTIVITY_ICONS[item.type] || CheckCircle2;
        return (
          <li className="lr-activity__item" key={item.type + '-' + item.id}>
            <span className="lr-activity__icon" aria-hidden="true">
              <Icon size={16} />
            </span>
            <div className="lr-activity__body">
              <Link to={item.link} className="lr-activity__title">{item.title}</Link>
              <span className="lr-activity__meta">
                {item.courseTitle} · {timeAgo(item.occurredAt)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardPage() {
  const { user, organization } = useAuth();
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getDashboard(),
    []
  );

  // Progress and notification changes elsewhere in the learner module should be
  // reflected here without a full page reload. Refetches keep the current data
  // on screen (the loading state is only used for the first paint).
  useEffect(() => {
    const refresh = () => refetch();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refetch();
    };
    window.addEventListener('learner:progress-updated', refresh);
    window.addEventListener('learner:notifications-updated', refresh);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('learner:progress-updated', refresh);
      window.removeEventListener('learner:notifications-updated', refresh);
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [refetch]);

  const markNotificationRead = async (notificationId) => {
    setData((previous) => {
      if (!previous) return previous;
      const items = previous.notifications.items.map((notification) => (
        notification.id === notificationId ? { ...notification, isRead: true } : notification
      ));
      return {
        ...previous,
        notifications: {
          ...previous.notifications,
          items,
          unreadCount: Math.max(0, previous.notifications.unreadCount - 1),
        },
      };
    });
    try {
      unwrap(await learnerApi.markNotificationRead(notificationId));
      notifyBadgeChanged();
    } catch {
      refetch();
    }
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (loading && !data) {
    return (
      <div className="lr-page">
        <PageHeader eyebrow={today} title="Your learning dashboard" description="Loading your courses, progress and recommendations." />
        <LoadingState label="Loading your dashboard" rows={4} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="lr-page">
        <PageHeader eyebrow={today} title="Your learning dashboard" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { summary, continueLearning, recentCourses, upcomingAssessments, recentActivity, recommendations, notifications } = data;

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow={today}
        title={'Welcome back, ' + (user?.firstName || 'Learner')}
        description={'Here is what is happening in ' + (organization?.name || 'your learning space') + '.'}
        actions={
          <Link className="lr-btn lr-btn--primary" to="/learner/courses">
            <BookOpen size={16} /> My courses
          </Link>
        }
      />

      <EngagementStrip />

 <div className="lr-stat-grid">
        <StatCard
          icon={BookOpen}
          label="Enrolled courses"
          value={summary.enrolledCourses}
          hint={summary.inProgressCourses + ' in progress'}
          tone="primary"
        />
        <StatCard
          icon={CheckCircle2}
          label="Lessons completed"
          value={summary.lessonsCompleted + ' / ' + summary.totalLessons}
          hint={summary.overallProgress + '% overall completion'}
          tone="success"
        />
        <StatCard
          icon={Award}
          label="Courses completed"
          value={summary.completedCourses}
          hint={summary.completedCourses > 0 ? 'Certificates may be available' : 'Keep going to complete your first course'}
          tone="warning"
        />
        <StatCard
          icon={TrendingUp}
          label="Overall progress"
          value={summary.overallProgress + '%'}
          hint="Across all enrolled courses"
          tone="info"
        />
      </div>

      <div className="lr-dashboard-grid">
        <div className="lr-dashboard-main">
          <ContinueCourse item={continueLearning} />

 <StudyPlannerWidget />

          <SectionCard
            title="My learning"
            subtitle="Your recently enrolled and active courses"
            action={<Link className="lr-link" to="/learner/courses">View all <ArrowRight size={14} /></Link>}
          >
            {recentCourses.length ? (
              <div className="lr-course-rows">
                {recentCourses.map((course) => <CourseRow course={course} key={course.id} />)}
              </div>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No courses yet"
                description="Courses appear here once your organization enrolls you."
              />
            )}
          </SectionCard>

          <SectionCard
            title="Recent activity"
            subtitle="A record of your latest learning milestones"
            action={<Link className="lr-link" to="/learner/progress">Full history <ArrowRight size={14} /></Link>}
          >
            <ActivityFeed items={recentActivity} />
          </SectionCard>
        </div>

        <aside className="lr-dashboard-aside">
          <SectionCard
            title="Upcoming assessments"
            subtitle="Scheduled work with a due date"
            action={<Link className="lr-link" to="/learner/assessments">All <ArrowRight size={14} /></Link>}
          >
            {upcomingAssessments.length ? (
              <div className="lr-upcoming-list">
                {upcomingAssessments.map((assessment) => {
                  const date = new Date(assessment.dueAt);
                  return (
                    <Link
                      className="lr-upcoming"
                      to={'/learner/assessments/' + assessment.id}
                      key={assessment.id}
                    >
                      <span className="lr-upcoming__date" aria-hidden="true">
                        <strong>{date.getDate()}</strong>
                        <span>{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      </span>
                      <span className="lr-upcoming__body">
                        <span className="lr-upcoming__title">{assessment.title}</span>
                        <span className="lr-upcoming__meta">{assessment.courseTitle}</span>
                        <span className="lr-upcoming__due">{dueLabel(assessment.dueAt)}</span>
                      </span>
                      <ChevronRight size={16} className="lr-upcoming__chevron" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={CalendarClock}
                title="Nothing due"
                description="Assessments with upcoming due dates will be listed here."
              />
            )}
          </SectionCard>

          <SectionCard
            title="Recommended next"
            subtitle="Based on your learning progress"
            action={<Link className="lr-link" to="/learner/recommendations">All <ArrowRight size={14} /></Link>}
          >
            {recommendations.length ? (
              <div className="lr-recommendation-stack">
                {recommendations.map((recommendation) => (
                  <RecommendationCard recommendation={recommendation} key={recommendation.id} compact />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No recommendations yet"
                description="Recommendations appear once you have lessons or assessment results to work from."
              />
            )}
            <p className="lr-source-note">
              <Sparkles size={13} /> Calculated from your enrollment, lesson and assessment data.
            </p>
          </SectionCard>

          <SectionCard
            title="Notifications"
            subtitle={notifications.unreadCount ? notifications.unreadCount + ' unread' : 'You are up to date'}
            action={<Link className="lr-link" to="/learner/notifications">View all <ArrowRight size={14} /></Link>}
          >
            {notifications.items.length ? (
              <div className="lr-notif-list">
                {notifications.items.map((notification) => (
                  <NotificationItem
                    notification={notification}
                    key={notification.id}
                    compact
                    onMarkRead={markNotificationRead}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Bell}
                title="No notifications"
                description="Enrollment and certificate updates will appear here."
              />
            )}
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}
