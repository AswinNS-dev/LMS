import React from 'react';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { CourseList } from '../components/CourseList';
import { FolderStructureView } from '../components/FolderStructureView';
import { ModuleMatrix } from '../components/ModuleMatrix';
import { useApiHealth } from '../hooks/useApiHealth';
import { useCourses } from '../hooks/useCourses';

export function DashboardPage() {
  const { health, loading: healthLoading, error: healthError, refetch: refetchHealth, lastChecked } = useApiHealth();
  const { courses, loading: coursesLoading, error: coursesError, refetch: refetchCourses } = useCourses();

  const handleRefreshAll = () => {
    refetchHealth();
    refetchCourses();
  };

  return (
    <div>
      <div style={{ marginBottom: '1.75rem' }}>
        <h2 style={{ fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: '0.25rem' }}>
          Platform Overview & Connection Status
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
          TETRAVATE LMS V1.0 Client-Server Foundation with live React-to-Express communication.
        </p>
      </div>

      <ConnectionBanner
        health={health}
        loading={healthLoading}
        error={healthError}
        onRefresh={handleRefreshAll}
        lastChecked={lastChecked}
      />

      <CourseList
        courses={courses}
        loading={coursesLoading}
        error={coursesError}
        onRefresh={refetchCourses}
      />

      <FolderStructureView />

      <ModuleMatrix />
    </div>
  );
}
