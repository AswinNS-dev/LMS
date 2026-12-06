import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, BarChart3, PieChart, Award, ExternalLink } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const CompletionReportsTab = ({ model, onExportRows }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [certFilter, setCertFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { kpis, rows, charts } = model.completion;

  const categories = useMemo(
    () => Array.from(new Set(rows.map((r) => r.category).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchSearch =
        !q ||
        r.learnerName.toLowerCase().includes(q) ||
        r.courseCode.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'ALL' || r.category === categoryFilter;
      const matchCert = certFilter === 'ALL' || r.certificateStatus === certFilter;
      const matchStatus = statusFilter === 'ALL' || r.courseStatus === statusFilter;
      return matchSearch && matchCat && matchCert && matchStatus;
    });
  }, [rows, search, categoryFilter, certFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== 'ALL' ||
    certFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setCertFilter('ALL');
    setStatusFilter('ALL');
  };

  const columns = [
    {
      key: 'learnerName',
      label: 'Learner',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {r.learnerName}
          </div>
          <div className="text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
            {r.dept}
          </div>
        </div>
      ),
    },
    {
      key: 'courseTitle',
      label: 'Course',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2 min-w-0">
          <span className="pill-primary font-mono text-[11px] font-bold">{r.courseCode}</span>
          <span className="truncate font-medium">{r.courseTitle}</span>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Target / Completion Date',
      sortable: true,
      render: (r) => <span className="font-mono text-[12px]">{r.date || '—'}</span>,
    },
    {
      key: 'finalScore',
      label: 'Final Score',
      sortable: true,
      align: 'right',
      render: (r) =>
        r.finalScore !== null ? (
          <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--color-primary)' }}>
            {r.finalScore}%
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-muted)' }}>—</span>
        ),
    },
    {
      key: 'certificateStatus',
      label: 'Certificate Status',
      sortable: true,
      render: (r) => (
        <span className={r.certificateStatus === 'Issued' ? 'pill-success' : 'pill-info'}>
          {r.certificateStatus}
        </span>
      ),
    },
    {
      key: 'courseStatus',
      label: 'Course Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.courseStatus} size="sm" />,
    },
    {
      key: 'action',
      label: 'Profile',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organization/learners/${r.learnerId}`);
          }}
          className="btn-secondary org-rep-btn-sm"
        >
          <span>Learner</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      ),
    },
  ];

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards */}
      <section className="org-rep-kpi-grid org-rep-kpi-4" aria-label="Completion Report KPIs">
        <StatCard
          title="Total Course Completions"
          value={kpis.totalCompletions}
          trend={model.window.label}
          trendType="positive"
          iconName="CheckCircle"
          onClick={() => setStatusFilter('Completed')}
        />
        <StatCard
          title="Overall Completion Rate"
          value={`${kpis.overallCompletionRate}%`}
          trend="Published course average"
          trendType="primary"
          iconName="Award"
        />
        <StatCard
          title="Certificates Issued"
          value={kpis.certificatesIssued}
          trend="Earned by org learners"
          trendType="positive"
          iconName="FileCheck"
          onClick={() => setCertFilter('Issued')}
        />
        <StatCard
          title="In Progress"
          value={kpis.inProgressCount}
          trend="Active courses underway"
          trendType="neutral"
          iconName="Clock"
          onClick={() => setStatusFilter('In Progress')}
        />
      </section>

      {/* Row 1: 3 Visualizations */}
      <section className="org-rep-charts-3" aria-label="Completion Trends & Category Breakdown">
        <AnalyticsChartCard
          title="Course Completion Trends"
          subtitle="Completed courses within selected window"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={charts.completionTrends.every((p) => p.value === 0)}
          emptyMessage="No course completions finalized inside this date window."
        >
          <InteractiveLineAreaChart
            points={charts.completionTrends}
            valueLabel="Completions"
            color="var(--color-success)"
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Completion Rate by Category"
          subtitle="Click a category bar to filter completion table"
          icon={BarChart3}
          isEmpty={charts.byCategory.length === 0}
        >
          <InteractiveBarChart
            items={charts.byCategory}
            valueSuffix="%"
            maxDomain={100}
            activeLabel={categoryFilter !== 'ALL' ? categoryFilter : null}
            onBarClick={(item) =>
              setCategoryFilter((prev) => (prev === item.label ? 'ALL' : item.label))
            }
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Learner Completion Distribution"
          subtitle="Progress milestones across enrolled tracks"
          icon={PieChart}
          isEmpty={charts.completionDistribution.length === 0}
        >
          <InteractiveDonutChart
            segments={charts.completionDistribution}
            totalLabel="Tracks"
          />
        </AnalyticsChartCard>
      </section>

      {/* Row 2: 2 Visualizations */}
      <section className="org-rep-charts-2" aria-label="Certificates & Incomplete Progress">
        <AnalyticsChartCard
          title="Certificates Earned by Learner"
          subtitle="Issued digital credentials per learner"
          icon={Award}
          isEmpty={charts.certificatesByLearner.every((c) => c.value === 0)}
          emptyMessage="No certificates issued yet."
        >
          <InteractiveBarChart items={charts.certificatesByLearner} horizontal />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Incomplete Learning Progress"
          subtitle="In-progress enrollments remaining below 100%"
          icon={BarChart3}
          isEmpty={charts.incompleteProgress.length === 0}
          emptyMessage="All tracked enrollments are 100% complete."
        >
          <InteractiveBarChart
            items={charts.incompleteProgress}
            horizontal
            valueSuffix="%"
            maxDomain={100}
          />
        </AnalyticsChartCard>
      </section>

      <AnalyticsTable
        title="Completion & Certification Outcome Table"
        subtitle={`Scoped to ${model.window.label} • Click any row to inspect learner profile`}
        rows={filteredRows}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search learner, course code, title, or category..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="finalScore"
        onRowClick={(r) => navigate(`/organization/learners/${r.learnerId}`)}
        onExportTab={() =>
          onExportRows(
            'completion_report',
            filteredRows.map((r) => ({
              Learner: r.learnerName,
              Department: r.dept,
              CourseCode: r.courseCode,
              CourseTitle: r.courseTitle,
              Date: r.date,
              Progress: `${r.progress}%`,
              FinalScore: r.finalScore !== null ? `${r.finalScore}%` : 'N/A',
              CertificateStatus: r.certificateStatus,
              CourseStatus: r.courseStatus,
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
            id: 'cert',
            label: 'Certificate',
            value: certFilter,
            onChange: setCertFilter,
            options: [
              { value: 'ALL', label: 'All Certificates' },
              { value: 'Issued', label: 'Issued' },
              { value: 'In Progress', label: 'In Progress' },
            ],
          },
          {
            id: 'status',
            label: 'Course Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'ALL', label: 'All Statuses' },
              { value: 'Completed', label: 'Completed' },
              { value: 'In Progress', label: 'In Progress' },
            ],
          },
        ]}
      />
    </div>
  );
};

export default CompletionReportsTab;
