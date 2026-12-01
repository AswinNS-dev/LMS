import React from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { useInstructorDashboard } from '../hooks/useInstructorDashboard';
import { Card, Button } from '../components/shared/ui';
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
      <div className="inst-dash-stack">
        <Card style={{ padding: '2.25rem 1.5rem', textAlign: 'center', borderColor: 'var(--color-error-soft)' }}>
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
          <h2
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '17px',
              fontWeight: 700,
              color: 'var(--color-text-primary)',
              marginBottom: '0.4rem',
            }}
          >
            Unable to Load Dashboard
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            {error}
          </p>
          <Button variant="primary" onClick={refetch}>
            <RefreshCw size={15} />
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="inst-dash-stack">
      <WelcomeSection />

      <DashboardStats kpis={data?.kpis} loading={loading} />

      <QuickActions />

      <div className="inst-dash-grid">
        <MyCoursesWidget courses={data?.courses} loading={loading} />
        <PendingEvaluationsWidget
          evaluations={data?.pendingEvaluations}
          totalPending={data?.kpis?.pendingEvaluations}
          loading={loading}
        />
      </div>

      <div className="inst-dash-grid">
        <UpcomingClassesWidget
          classes={data?.upcomingClasses}
          totalUpcoming={data?.kpis?.upcomingClasses}
          loading={loading}
        />
        <RecentActivityWidget activity={data?.recentActivity} loading={loading} />
      </div>
    </div>
  );
}
