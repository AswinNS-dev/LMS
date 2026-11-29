import React from 'react';
import { useNavigate } from 'react-router-dom';
import { KpiCard } from './KpiCard';

export const DashboardKpiGrid = ({
  learnersCount = 425,
  instructorsCount = 32,
  coursesCount = 28,
  batchesCount = 16,
  enrollmentsCount = 1240,
  completionRate = 68,
}) => {
  const navigate = useNavigate();

  const kpis = [
    {
      title: 'Total Learners',
      value: learnersCount.toLocaleString(),
      trend: '↗ 18 this month',
      trendType: 'positive',
      iconName: 'Users',
      sparklineData: [280, 310, 340, 370, 390, 410, 425],
      sparklineColor: '#2563EB',
      route: '/organization/learners',
    },
    {
      title: 'Instructors',
      value: instructorsCount,
      trend: '↗ 3 this term',
      trendType: 'positive',
      iconName: 'GraduationCap',
      sparklineData: [22, 24, 25, 27, 28, 30, 32],
      sparklineColor: '#16A34A',
      route: '/organization/instructors',
    },
    {
      title: 'Active Courses',
      value: coursesCount,
      trend: '89% published',
      trendType: 'neutral',
      iconName: 'BookOpen',
      sparklineData: [16, 18, 20, 22, 25, 26, 28],
      sparklineColor: '#0284C7',
      route: '/organization/courses',
    },
    {
      title: 'Active Batches',
      value: batchesCount,
      trend: '4 upcoming',
      trendType: 'warning',
      iconName: 'Layers',
      sparklineData: [8, 10, 11, 13, 14, 15, 16],
      sparklineColor: '#D97706',
      route: '/organization/batches',
    },
    {
      title: 'Total Enrollments',
      value: enrollmentsCount.toLocaleString(),
      trend: '↗ 12% vs last mo',
      trendType: 'positive',
      iconName: 'UserCheck',
      sparklineData: [620, 740, 850, 960, 1080, 1150, 1240],
      sparklineColor: '#2563EB',
      route: '/organization/enrollments',
    },
    {
      title: 'Completion Rate',
      value: `${completionRate}%`,
      trend: '↗ 4.2% vs target',
      trendType: 'positive',
      iconName: 'Award',
      sparklineData: [58, 60, 62, 64, 65, 67, 68],
      sparklineColor: '#16A34A',
      route: '/organization/reports',
    },
  ];

  return (
    <div className="org-kpi-grid">
      {kpis.map((kpi, idx) => (
        <KpiCard
          key={idx}
          title={kpi.title}
          value={kpi.value}
          trend={kpi.trend}
          trendType={kpi.trendType}
          iconName={kpi.iconName}
          sparklineData={kpi.sparklineData}
          sparklineColor={kpi.sparklineColor}
          onClick={() => navigate(kpi.route)}
        />
      ))}
    </div>
  );
};

export default DashboardKpiGrid;
