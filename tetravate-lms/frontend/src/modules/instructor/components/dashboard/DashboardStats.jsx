import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Users, ClipboardList, Calendar } from 'lucide-react';
import { Card } from '../shared/ui';

const KPI_CARDS = [
  {
    key: 'assignedCourses',
    label: 'Total Courses',
    to: '/instructor/courses',
    icon: BookOpen,
    color: 'var(--color-primary)',
    softColor: 'var(--color-primary-soft)',
    getDescription: (kpis) => {
      const active = kpis?.activeCourses ?? 0;
      const draft = kpis?.draftCourses ?? 0;
      return `${active} published · ${draft} draft`;
    },
  },
  {
    key: 'totalLearners',
    label: 'Active Learners',
    to: '/instructor/learners',
    icon: Users,
    color: 'var(--color-success)',
    softColor: 'var(--color-success-soft)',
    getDescription: () => 'Active course enrollments',
  },
  {
    key: 'pendingEvaluations',
    label: 'Pending Evaluations',
    to: '/instructor/grading',
    icon: ClipboardList,
    color: 'var(--color-warning)',
    softColor: 'var(--color-warning-soft)',
    getDescription: (kpis) => {
      const quizPending = kpis?.pendingQuizEvaluations ?? 0;
      if (quizPending > 0) {
        return `Submissions awaiting review (+${quizPending} quiz attempts)`;
      }
      return 'Submissions awaiting grading';
    },
  },
  {
    key: 'upcomingClasses',
    label: 'Upcoming Classes',
    to: '/instructor/schedule',
    icon: Calendar,
    color: 'var(--color-info)',
    softColor: 'var(--color-info-soft)',
    getDescription: () => 'Scheduled sessions ahead',
  },
];

function SkeletonCard() {
  return (
    <Card className="inst-kpi-card" aria-hidden="true">
      <div className="inst-kpi-top">
        <div style={{ flex: 1 }}>
          <div className="inst-skeleton" style={{ height: '13px', width: '95px', marginBottom: '0.6rem' }} />
          <div className="inst-skeleton" style={{ height: '28px', width: '52px' }} />
        </div>
        <div className="inst-skeleton" style={{ width: '40px', height: '40px', borderRadius: '10px' }} />
      </div>
      <div className="inst-skeleton" style={{ height: '12px', width: '135px' }} />
    </Card>
  );
}

export function DashboardStats({ kpis, loading }) {
  if (loading) {
    return (
      <div className="inst-dash-kpi-grid">
        {KPI_CARDS.map((card) => (
          <SkeletonCard key={card.key} />
        ))}
      </div>
    );
  }

  return (
    <div className="inst-dash-kpi-grid">
      {KPI_CARDS.map(({ key, label, to, icon: Icon, color, softColor, getDescription }) => {
        const value = kpis?.[key] ?? 0;
        const description = getDescription(kpis);
        return (
          <Link key={key} to={to} style={{ textDecoration: 'none', color: 'inherit' }}>
            <Card interactive className="inst-kpi-card">
              <div className="inst-kpi-top">
                <div>
                  <div className="inst-kpi-label">{label}</div>
                  <div className="inst-kpi-value">{value}</div>
                </div>
                <div
                  className="inst-kpi-icon"
                  style={{ backgroundColor: softColor, color }}
                  aria-hidden="true"
                >
                  <Icon size={19} />
                </div>
              </div>
              <div className="inst-kpi-desc">{description}</div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
