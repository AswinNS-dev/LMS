import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, PieChart, TrendingUp, Layers, ExternalLink } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const CourseReportsTab = ({ model, onExportRows }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { kpis, rows, charts } = model.courses;

  const categories = useMemo(
    () => Array.from(new Set(rows.map((c) => c.category))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((c) => {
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
  }, [rows, search, categoryFilter, statusFilter]);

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
      label: 'Course Name',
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
    { key: 'instructor', label: 'Assigned Instructor', sortable: true },
    {
      key: 'enrolled',
      label: 'Total Enrollments',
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
          <span className="font-mono text-[12px] font-semibold tabular-nums">{c.completion}%</span>
        </div>
      ),
    },
    {
      key: 'avgScore',
      label: 'Avg Score',
      sortable: true,
      align: 'right',
      render: (c) =>
        c.avgScore !== null ? (
          <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--color-primary)' }}>
            {c.avgScore}%
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-muted)' }}>—</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (c) => <StatusBadge status={c.status} size="sm" />,
    },
    {
      key: 'action',
      label: 'Details',
      align: 'right',
      render: () => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate('/organization/courses');
          }}
          className="btn-secondary org-rep-btn-sm"
        >
          <span>Catalog</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      ),
    },
  ];

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards (only supported metrics — no fabricated course ratings) */}
      <section className="org-rep-kpi-grid org-rep-kpi-4" aria-label="Course Report KPIs">
        <StatCard
          title="Total Courses"
          value={kpis.totalCourses}
          trend="Organization curriculum"
          trendType="neutral"
          iconName="BookOpen"
          onClick={clearFilters}
        />
        <StatCard
          title="Published Courses"
          value={kpis.publishedCourses}
          trend="Available to cohorts"
          trendType="positive"
          iconName="CheckCircle"
          onClick={() => setStatusFilter('Published')}
        />
        <StatCard
          title="Total Course Enrollments"
          value={kpis.totalEnrollments}
          trend="Cumulative seats allocated"
          trendType="primary"
          iconName="Users"
        />
        <StatCard
          title="Avg Completion Rate"
          value={`${kpis.avgCompletionRate}%`}
          trend="Published course average"
          trendType="positive"
          iconName="Award"
        />
      </section>

      {/* Row 1: 3 Visualizations */}
      <section className="org-rep-charts-3" aria-label="Course Metrics Visualizations">
        <AnalyticsChartCard
          title="Course Enrollment Comparison"
          subtitle="Total enrolled learners per course"
          icon={BarChart3}
          isEmpty={charts.enrollmentComparison.length === 0}
        >
          <InteractiveBarChart items={charts.enrollmentComparison} horizontal />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Course Completion Rates"
          subtitle="Completion benchmark per course"
          icon={Layers}
          isEmpty={charts.completionRates.length === 0}
        >
          <InteractiveBarChart items={charts.completionRates} valueSuffix="%" maxDomain={100} />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Course Status Breakdown"
          subtitle="Click a segment to filter courses by status"
          icon={PieChart}
          isEmpty={charts.statusDistribution.length === 0}
        >
          <InteractiveDonutChart
            segments={charts.statusDistribution}
            totalLabel="Courses"
            activeKey={statusFilter !== 'ALL' ? statusFilter.toLowerCase() : null}
            onSegmentClick={(seg) =>
              setStatusFilter((prev) => (prev === seg.label ? 'ALL' : seg.label))
            }
          />
        </AnalyticsChartCard>
      </section>

      {/* Row 2: 2 Visualizations */}
      <section className="org-rep-charts-2" aria-label="Category Performance & Engagement Trends">
        <AnalyticsChartCard
          title="Course Performance by Category"
          subtitle="Click a category bar to filter the table below"
          badge={categoryFilter !== 'ALL' ? categoryFilter : 'All Categories'}
          icon={BarChart3}
          isEmpty={charts.categoryPerformance.length === 0}
        >
          <InteractiveBarChart
            items={charts.categoryPerformance}
            valueSuffix="%"
            maxDomain={100}
            activeLabel={categoryFilter !== 'ALL' ? categoryFilter : null}
            onBarClick={(item) =>
              setCategoryFilter((prev) => (prev === item.label ? 'ALL' : item.label))
            }
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Course Engagement Trends"
          subtitle="Learning events across selected reporting window"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={charts.engagementTrends.every((p) => p.value === 0)}
          emptyMessage="No course engagement events recorded in this date window."
        >
          <InteractiveLineAreaChart points={charts.engagementTrends} valueLabel="Events" />
        </AnalyticsChartCard>
      </section>

      <AnalyticsTable
        title="Course Performance Report"
        subtitle="Click any course row or Catalog button to manage course settings"
        rows={filteredRows}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search course code, name, instructor, or category..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="enrolled"
        onRowClick={() => navigate('/organization/courses')}
        onExportTab={() =>
          onExportRows(
            'course_report',
            filteredRows.map((c) => ({
              Code: c.code,
              CourseName: c.title,
              Category: c.category,
              Instructor: c.instructor,
              TotalEnrollments: c.enrolled,
              CompletionRate: `${c.completion}%`,
              AvgAssessmentScore: c.avgScore !== null ? `${c.avgScore}%` : 'N/A',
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
              ...categories.map((c) => ({ value: c, label: c })),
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
              { value: 'Archived', label: 'Archived' },
            ],
          },
        ]}
      />
    </div>
  );
};

export default CourseReportsTab;
