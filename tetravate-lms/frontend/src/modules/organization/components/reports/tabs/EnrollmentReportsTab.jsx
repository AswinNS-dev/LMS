import React, { useState, useMemo } from 'react';
import { TrendingUp, BarChart3, PieChart, Layers } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const EnrollmentReportsTab = ({ model, onExportRows }) => {
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [windowScope, setWindowScope] = useState('active_in_range');

  const { kpis, rows, charts } = model.enrollments;

  const coursesList = useMemo(
    () => Array.from(new Set(rows.map((r) => r.courseCode).filter(Boolean))),
    [rows]
  );

  const batchesList = useMemo(
    () => Array.from(new Set(rows.map((r) => r.batchName).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((e) => {
      const matchWindow =
        windowScope === 'all' ||
        (windowScope === 'new_only' ? e.inWindow : e.activeDuringWindow);
      const matchSearch =
        !q ||
        e.learnerName.toLowerCase().includes(q) ||
        e.courseLabel.toLowerCase().includes(q) ||
        e.batchName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q);
      const matchCourse = courseFilter === 'ALL' || e.courseCode === courseFilter;
      const matchBatch = batchFilter === 'ALL' || e.batchName === batchFilter;
      const matchStatus = statusFilter === 'ALL' || e.status === statusFilter;
      return matchWindow && matchSearch && matchCourse && matchBatch && matchStatus;
    });
  }, [rows, windowScope, search, courseFilter, batchFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    courseFilter !== 'ALL' ||
    batchFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    windowScope !== 'active_in_range';

  const clearFilters = () => {
    setSearch('');
    setCourseFilter('ALL');
    setBatchFilter('ALL');
    setStatusFilter('ALL');
    setWindowScope('active_in_range');
  };

  const columns = [
    {
      key: 'learnerName',
      label: 'Learner',
      sortable: true,
      render: (e) => (
        <div>
          <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {e.learnerName}
          </div>
          {e.email && (
            <div className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
              {e.email}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'courseLabel',
      label: 'Course',
      sortable: true,
      render: (e) => <span className="font-medium">{e.courseLabel}</span>,
    },
    { key: 'batchName', label: 'Batch', sortable: true },
    {
      key: 'enrolledDate',
      label: 'Enrollment Date',
      sortable: true,
      render: (e) => <span className="font-mono text-[12px]">{e.enrolledDate || '—'}</span>,
    },
    {
      key: 'progress',
      label: 'Progress',
      sortable: true,
      render: (e) => (
        <div className="org-rep-progress-cell">
          <div className="org-rep-progress-track">
            <div
              className="org-rep-progress-fill"
              style={{
                width: `${e.progress}%`,
                backgroundColor:
                  e.progress >= 100 ? 'var(--color-success)' : 'var(--color-primary)',
              }}
            />
          </div>
          <span className="font-mono text-[12px] font-semibold tabular-nums">{e.progress}%</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (e) => <StatusBadge status={e.status} size="sm" />,
    },
  ];

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards */}
      <section className="org-rep-kpi-grid" aria-label="Enrollment Report KPIs">
        <StatCard
          title="Total Enrollments"
          value={kpis.totalEnrollments}
          trend="All tracked records"
          trendType="neutral"
          iconName="UserPlus"
          onClick={clearFilters}
        />
        <StatCard
          title="New in Date Range"
          value={kpis.inWindowEnrollments}
          trend={model.window.label}
          trendType="primary"
          iconName="Calendar"
          onClick={() => setWindowScope('new_only')}
        />
        <StatCard
          title="Active Enrollments"
          value={kpis.activeEnrollments}
          trend="Currently in training"
          trendType="primary"
          iconName="PlayCircle"
          onClick={() => setStatusFilter('Active')}
        />
        <StatCard
          title="Pending Requests"
          value={kpis.pendingEnrollments}
          trend="Awaiting approval"
          trendType="neutral"
          iconName="Clock"
          onClick={() => setStatusFilter('Pending')}
        />
        <StatCard
          title="Completed"
          value={kpis.completedEnrollments}
          trend="100% syllabus finished"
          trendType="positive"
          iconName="CheckCircle"
          onClick={() => setStatusFilter('Completed')}
        />
      </section>

      {/* Row 1: 3 Visualizations */}
      <section className="org-rep-charts-3" aria-label="Enrollment Trajectory & Breakdowns">
        <AnalyticsChartCard
          title="Enrollment Growth Over Time"
          subtitle="New admissions inside selected reporting range"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={charts.growthOverTime.every((p) => p.value === 0)}
          emptyMessage="No new enrollments started within this date window."
        >
          <InteractiveLineAreaChart points={charts.growthOverTime} valueLabel="Enrollments" />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Enrollment by Course"
          subtitle="Click a course bar to filter enrollment records"
          icon={BarChart3}
          isEmpty={charts.byCourse.length === 0}
        >
          <InteractiveBarChart
            items={charts.byCourse}
            horizontal
            activeLabel={courseFilter !== 'ALL' ? courseFilter : null}
            onBarClick={(item) =>
              setCourseFilter((prev) => (prev === item.label ? 'ALL' : item.label))
            }
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Enrollment Status Breakdown"
          subtitle="Click a status slice to filter records"
          icon={PieChart}
          isEmpty={charts.statusBreakdown.length === 0}
        >
          <InteractiveDonutChart
            segments={charts.statusBreakdown}
            totalLabel="Records"
            activeKey={statusFilter !== 'ALL' ? statusFilter.toLowerCase() : null}
            onSegmentClick={(seg) =>
              setStatusFilter((prev) => (prev === seg.label ? 'ALL' : seg.label))
            }
          />
        </AnalyticsChartCard>
      </section>

      {/* Row 2: 2 Visualizations */}
      <section className="org-rep-charts-2" aria-label="Batch & Category Enrollment Distributions">
        <AnalyticsChartCard
          title="Enrollment Distribution by Batch"
          subtitle="Enrolled learners against batch capacity"
          icon={Layers}
          isEmpty={charts.byBatch.length === 0}
        >
          <InteractiveBarChart items={charts.byBatch} horizontal />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Enrollments by Category"
          subtitle="Distribution across academic disciplines"
          icon={BarChart3}
          isEmpty={charts.byCategory.length === 0}
        >
          <InteractiveBarChart items={charts.byCategory} />
        </AnalyticsChartCard>
      </section>

      <AnalyticsTable
        title="Detailed Enrollment Ledger"
        subtitle={`Showing enrollments matching ${model.window.label} & active filters`}
        rows={filteredRows}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search learner, course, batch, or email..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="progress"
        onExportTab={() =>
          onExportRows(
            'enrollment_report',
            filteredRows.map((e) => ({
              Learner: e.learnerName,
              Email: e.email,
              Course: e.courseLabel,
              Batch: e.batchName,
              EnrollmentDate: e.enrolledDate,
              Deadline: e.deadline,
              Progress: `${e.progress}%`,
              Status: e.status,
            }))
          )
        }
        filters={[
          {
            id: 'windowScope',
            label: 'Date Scope',
            value: windowScope,
            onChange: setWindowScope,
            options: [
              { value: 'active_in_range', label: 'Active in Date Range' },
              { value: 'new_only', label: 'New in Date Range' },
              { value: 'all', label: 'All Time Records' },
            ],
          },
          {
            id: 'course',
            label: 'Course',
            value: courseFilter,
            onChange: setCourseFilter,
            options: [
              { value: 'ALL', label: 'All Courses' },
              ...coursesList.map((c) => ({ value: c, label: c })),
            ],
          },
          {
            id: 'batch',
            label: 'Batch',
            value: batchFilter,
            onChange: setBatchFilter,
            options: [
              { value: 'ALL', label: 'All Batches' },
              ...batchesList.map((b) => ({ value: b, label: b })),
            ],
          },
          {
            id: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Completed', label: 'Completed' },
              { value: 'Pending', label: 'Pending' },
            ],
          },
        ]}
      />
    </div>
  );
};

export default EnrollmentReportsTab;
