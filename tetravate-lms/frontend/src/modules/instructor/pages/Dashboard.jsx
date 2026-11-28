import React from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { useInstructorDashboard } from '../hooks/useInstructorDashboard';
import { WelcomeSection } from '../components/dashboard/WelcomeSection';
import { DashboardStats } from '../components/dashboard/DashboardStats';
import { MyCoursesWidget } from '../components/dashboard/MyCoursesWidget';
import { PendingEvaluationsWidget } from '../components/dashboard/PendingEvaluationsWidget';
import { UpcomingClassesWidget } from '../components/dashboard/UpcomingClassesWidget';
import { RecentActivityWidget } from '../components/dashboard/RecentActivityWidget';
import { QuickActions } from '../components/dashboard/QuickActions';

export function Dashboard() {
  const { data, loading, error, refetch } = useInstructorDashboard();

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div
          style={{
            background: 'var(--color-bg-surface)',
            border: '1px solid var(--color-error-soft)',
            borderRadius: '12px',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'var(--color-error-soft)',
              color: 'var(--color-error)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={24} />
          </div>
          <h3
            style={{
              fontSize: '16px',
              fontWeight: 700,
              color: 'var(--color-text-primary)',
              marginBottom: '0.4rem',
            }}
          >
            Unable to Load Dashboard
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            {error}
          </p>
          <button
            type="button"
            className="inst-btn-primary"
            onClick={refetch}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', margin: '0 auto' }}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Welcome */}
      <WelcomeSection />

      {/* KPI Stats */}
      <DashboardStats kpis={data?.kpis} loading={loading} />

      {/* Quick Actions */}
      <QuickActions />

      {/* Two-column section: courses + activity */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <MyCoursesWidget courses={data?.courses} loading={loading} />
        <RecentActivityWidget activity={data?.recentActivity} loading={loading} />
      </div>

      {/* Two-column section: evaluations + schedule */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <PendingEvaluationsWidget
          evaluations={data?.pendingEvaluations}
          available={data?.meta?.pendingEvaluationsAvailable}
        />
        <UpcomingClassesWidget
          classes={data?.upcomingClasses}
          available={data?.meta?.upcomingClassesAvailable}
        />
      </div>
    </div>
  );
}
