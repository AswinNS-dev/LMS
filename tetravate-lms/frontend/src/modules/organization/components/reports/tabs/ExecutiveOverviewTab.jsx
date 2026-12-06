import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, BarChart3, PieChart } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const ExecutiveOverviewTab = ({ model, onSwitchTab, onExportRows }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { kpis, trajectorySeries, categoryCompletionSeries, learnerEngagementDonut } =
    model.executive;

  const categories = useMemo(
    () => Array.from(new Set(model.courses.rows.map((c) => c.category))),
    [model.courses.rows]
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return model.courses.rows.filter((c) => {
      const matchSearch =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'ALL' || c.category === categoryFilter;
      const matchStatus = statusFilter === 'ALL' || c.status === statusFilter;
      return matchSearch && matchCat && matchStatus;
    });
  }, [model.courses.rows, search, categoryFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) || categoryFilter !== 'ALL' || statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
  };

  const columns = [
    {
      key: 'title',
      label: 'Course',
      sortable: true,
      render: (c) => (
        <div className="flex items-center gap-2 min-w-0">
          <span className="pill-primary font-mono text-[11px] font-bold">{c.code}</span>
          <span className="font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>
            {c.title}
          </span>
        </div>
      ),
    },
    { key: 'category', label: 'Category', sortable: true },
    {
      key: 'instructor',
      label: 'Assigned Faculty',
      sortable: true,
      render: (c) => (
        <span style={{ color: 'var(--color-text-primary)', fontWeight: 500 }}>{c.instructor}</span>
      ),
    },
    {
      key: 'enrolled',
      label: 'Enrolled',
      sortable: true,
      align: 'right',
      render: (c) => <span className="font-mono font-semibold tabular-nums">{c.enrolled}</span>,
    },
    {
      key: 'completion',
      label: 'Completion Rate',
      sortable: true,
      render: (c) => (
        <div className="org-rep-progress-cell">
          <div className="org-rep-progress-track">
            <div
              className="org-rep-progress-fill"
              style={{
                width: `${c.completion}%`,
                backgroundColor:
                  c.completion >= 75 ? 'var(--color-success)' : 'var(--color-primary)',
              }}
            />
          </div>
          <span
            className="font-mono text-[12px] font-semibold tabular-nums"
            style={{
              color: c.completion >= 75 ? 'var(--color-success)' : 'var(--color-primary)',
            }}
          >
            {c.completion}%
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (c) => <StatusBadge status={c.status} size="sm" />,
    },
  ];

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards */}
      <section className="org-rep-kpi-grid" aria-label="Executive Overview KPIs">
        <StatCard
          title="Active Learning Base"
          value={kpis.activeLearningBase}
          trend={`${kpis.totalLearners} total learners`}
          trendType="primary"
          iconName="Users"
          onClick={() => onSwitchTab('learners')}
        />
        <StatCard
          title="Course Completion Rate"
          value={`${kpis.courseCompletionRate}%`}
          trend={`Across ${kpis.activeCourses} published`}
          trendType="positive"
          iconName="Award"
          onClick={() => onSwitchTab('completion')}
        />
        <StatCard
          title="Certificates Issued"
          value={kpis.totalCertificatesIssued}
          trend="Verified achievements"
          trendType="primary"
          iconName="CheckCircle"
          onClick={() => onSwitchTab('completion')}
        />
        <StatCard
          title="Active Courses"
          value={kpis.activeCourses}
          trend={`${kpis.totalCourses} catalog tracks`}
          trendType="neutral"
          iconName="BookOpen"
          onClick={() => onSwitchTab('courses')}
        />
        <StatCard
          title="Total Enrollments"
          value={kpis.totalEnrollments}
          trend={`${kpis.windowEventsCount} events in range`}
          trendType="neutral"
          iconName="TrendingUp"
          onClick={() => onSwitchTab('enrollments')}
        />
      </section>

      {/* Executive Charts */}
      <section className="org-rep-charts-3" aria-label="Executive Analytics Visualizations">
        <AnalyticsChartCard
          title="Enrollment Trajectory"
          subtitle="Organization activity across selected window"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={trajectorySeries.every((p) => p.value === 0)}
          emptyMessage="No recorded enrollment or assessment events in this date range."
          footer={
            <span>
              Total events in window: <strong>{kpis.windowEventsCount}</strong>
            </span>
          }
        >
          <InteractiveLineAreaChart
            points={trajectorySeries}
            valueLabel="Events"
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Completion by Category"
          subtitle="Click a bar to filter curriculum breakdown"
          badge={categoryFilter !== 'ALL' ? `Filter: ${categoryFilter}` : 'All Categories'}
          icon={BarChart3}
          isEmpty={categoryCompletionSeries.length === 0}
          footer={
            <span>
              {categoryFilter !== 'ALL'
                ? 'Click selected bar again to clear filter'
                : 'Click any category bar to filter table below'}
            </span>
          }
        >
          <InteractiveBarChart
            items={categoryCompletionSeries}
            valueSuffix="%"
            maxDomain={100}
            activeLabel={categoryFilter !== 'ALL' ? categoryFilter : null}
            onBarClick={(item) =>
              setCategoryFilter((prev) => (prev === item.label ? 'ALL' : item.label))
            }
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Learner Engagement"
          subtitle="Active, certified, and inactive breakdown"
          badge="Org Roster"
          icon={PieChart}
          isEmpty={learnerEngagementDonut.every((s) => s.value === 0)}
          footer={
            <span>Click a segment to open Learner Reports</span>
          }
        >
          <InteractiveDonutChart
            segments={learnerEngagementDonut}
            totalLabel="Learners"
            onSegmentClick={() => onSwitchTab('learners')}
          />
        </AnalyticsChartCard>
      </section>

      {/* Curriculum Table */}
      <AnalyticsTable
        title="Curriculum Outcome Breakdown"
        subtitle="Audited course performance across active organization offerings"
        rows={filteredCourses}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search course code, title, faculty, or category..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="enrolled"
        onRowClick={() => navigate('/organization/courses')}
        onExportTab={() =>
          onExportRows(
            'executive_curriculum',
            filteredCourses.map((c) => ({
              Code: c.code,
              Course: c.title,
              Category: c.category,
              Instructor: c.instructor,
              Enrolled: c.enrolled,
              CompletionRate: `${c.completion}%`,
              Status: c.status,
            }))
          )
        }
        filters={[
          {
            id: 'cat',
            label: 'Category',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: 'ALL', label: 'All Categories' },
              ...categories.map((cat) => ({ value: cat, label: cat })),
            ],
          },
          {
            id: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Published', label: 'Published' },
              { value: 'Draft', label: 'Draft' },
            ],
          },
        ]}
      />
    </div>
  );
};

export default ExecutiveOverviewTab;
