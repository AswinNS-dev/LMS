import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, BarChart3, PieChart, Activity, Award, ExternalLink } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const LearnerReportsTab = ({ model, onExportRows }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [riskOnly, setRiskOnly] = useState(false);

  const { kpis, rows, charts } = model.learners;

  const departments = useMemo(
    () => Array.from(new Set(rows.map((r) => r.dept).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((l) => {
      const matchSearch =
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.learnerId.toLowerCase().includes(q) ||
        l.dept.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' || l.status === statusFilter;
      const matchDept = deptFilter === 'ALL' || l.dept === deptFilter;
      const matchRisk = !riskOnly || l.isAtRisk;
      return matchSearch && matchStatus && matchDept && matchRisk;
    });
  }, [rows, search, statusFilter, deptFilter, riskOnly]);

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== 'ALL' || deptFilter !== 'ALL' || riskOnly;

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setDeptFilter('ALL');
    setRiskOnly(false);
  };

  const columns = [
    {
      key: 'name',
      label: 'Learner',
      sortable: true,
      render: (l) => (
        <div>
          <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {l.name}
          </div>
          <div className="font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
            {l.learnerId} • {l.dept}
          </div>
        </div>
      ),
    },
    {
      key: 'coursesCount',
      label: 'Enrolled Courses',
      sortable: true,
      align: 'center',
      render: (l) => <span className="font-mono font-semibold tabular-nums">{l.coursesCount}</span>,
    },
    {
      key: 'progressAvg',
      label: 'Learning Progress',
      sortable: true,
      render: (l) => (
        <div className="org-rep-progress-cell">
          <div className="org-rep-progress-track">
            <div
              className="org-rep-progress-fill"
              style={{
                width: `${l.progressAvg}%`,
                backgroundColor:
                  l.progressAvg >= 70
                    ? 'var(--color-success)'
                    : l.progressAvg >= 40
                      ? 'var(--color-primary)'
                      : 'var(--color-error)',
              }}
            />
          </div>
          <span className="font-mono text-[12px] font-semibold tabular-nums">{l.progressAvg}%</span>
        </div>
      ),
    },
    {
      key: 'assessmentsCompleted',
      label: 'Assessments',
      sortable: true,
      align: 'center',
      render: (l) => (
        <span className="font-mono tabular-nums">
          {l.assessmentsCompleted} in range ({l.totalAssessmentsAllTime} total)
        </span>
      ),
    },
    {
      key: 'avgScore',
      label: 'Avg Score',
      sortable: true,
      align: 'right',
      render: (l) =>
        l.avgScore !== null ? (
          <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--color-primary)' }}>
            {l.avgScore}%
          </span>
        ) : (
          <span style={{ color: 'var(--color-text-muted)' }}>—</span>
        ),
    },
    {
      key: 'lastActivity',
      label: 'Last Activity',
      sortable: true,
      render: (l) => <span className="font-mono text-[12px]">{l.lastActivity}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (l) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={l.status} size="sm" />
          {l.isAtRisk && <span className="pill-warning text-[10.5px]">At Risk</span>}
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Profile',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organization/learners/${l.id}`);
          }}
          className="btn-secondary org-rep-btn-sm"
        >
          <span>View</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      ),
    },
  ];

  const statusDonut = [
    { key: 'Active', label: 'Active Learners', value: kpis.activeLearners, color: '#22C55E' },
    { key: 'Inactive', label: 'Inactive Learners', value: kpis.inactiveLearners, color: '#F59E0B' },
  ].filter((s) => s.value > 0);

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards */}
      <section className="org-rep-kpi-grid" aria-label="Learner Report KPIs">
        <StatCard
          title="Total Learners"
          value={kpis.totalLearners}
          trend="Organization roster"
          trendType="neutral"
          iconName="Users"
          onClick={clearFilters}
        />
        <StatCard
          title="Active Learners"
          value={kpis.activeLearners}
          trend={`${kpis.activeInWindow} active in range`}
          trendType="positive"
          iconName="UserCheck"
          onClick={() => {
            setRiskOnly(false);
            setStatusFilter('Active');
          }}
        />
        <StatCard
          title="Inactive Learners"
          value={kpis.inactiveLearners}
          trend="Requires re-engagement"
          trendType={kpis.inactiveLearners > 0 ? 'negative' : 'neutral'}
          iconName="UserX"
          onClick={() => {
            setRiskOnly(false);
            setStatusFilter('Inactive');
          }}
        />
        <StatCard
          title="Avg Learning Progress"
          value={`${kpis.avgProgress}%`}
          trend="Mean completion across roster"
          trendType="primary"
          iconName="TrendingUp"
        />
        <StatCard
          title="Learners at Risk"
          value={kpis.atRisk}
          trend="Progress < 50% or inactive"
          trendType={kpis.atRisk > 0 ? 'negative' : 'positive'}
          iconName="AlertTriangle"
          onClick={() => setRiskOnly((prev) => !prev)}
        />
      </section>

      {/* Row 1: 3 Visualizations */}
      <section className="org-rep-charts-3" aria-label="Learner Trends and Distributions">
        <AnalyticsChartCard
          title="Learner Enrollment Trends"
          subtitle="Registrations recorded in selected range"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={charts.enrollmentTrends.every((p) => p.value === 0)}
          emptyMessage="No new learner registrations in this date window."
        >
          <InteractiveLineAreaChart points={charts.enrollmentTrends} valueLabel="Registrations" />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Learner Progress Distribution"
          subtitle="Learners grouped by completion percentage"
          icon={BarChart3}
          isEmpty={rows.length === 0}
        >
          <InteractiveBarChart items={charts.progressDistribution} />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Assessment Performance"
          subtitle="Score distribution across evaluated exams"
          icon={Award}
          isEmpty={charts.assessmentPerformance.every((b) => b.value === 0)}
          emptyMessage="No graded assessments recorded."
        >
          <InteractiveBarChart items={charts.assessmentPerformance} />
        </AnalyticsChartCard>
      </section>

      {/* Row 2: 2 Visualizations */}
      <section className="org-rep-charts-2" aria-label="Learner Activity and Department Progress">
        <AnalyticsChartCard
          title="Learner Activity Trends"
          subtitle="Assessment submissions within selected date range"
          badge={model.window.shortLabel}
          icon={Activity}
          isEmpty={charts.activityTrends.every((p) => p.value === 0)}
          emptyMessage="No assessment activity within this date window."
        >
          <InteractiveLineAreaChart
            points={charts.activityTrends}
            valueLabel="Submissions"
            color="var(--color-info)"
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Progress Distribution by Department"
          subtitle="Click a department bar to filter learner table"
          badge={deptFilter !== 'ALL' ? `Dept: ${deptFilter}` : 'All Depts'}
          icon={PieChart}
          isEmpty={charts.completionByDept.length === 0}
        >
          <InteractiveBarChart
            items={charts.completionByDept}
            horizontal
            valueSuffix="%"
            maxDomain={100}
            activeLabel={deptFilter !== 'ALL' ? deptFilter : null}
            onBarClick={(item) =>
              setDeptFilter((prev) => (prev === item.label ? 'ALL' : item.label))
            }
          />
        </AnalyticsChartCard>
      </section>

      {/* Status Summary + Table */}
      <AnalyticsTable
        title="Organization Learner Roster Report"
        subtitle="Click any learner row or View button to open full learner profile"
        rows={filteredRows}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search learner name, ID, email, or department..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="progressAvg"
        onRowClick={(l) => navigate(`/organization/learners/${l.id}`)}
        onExportTab={() =>
          onExportRows(
            'learner_report',
            filteredRows.map((l) => ({
              LearnerID: l.learnerId,
              Name: l.name,
              Email: l.email,
              Department: l.dept,
              EnrolledCourses: l.coursesCount,
              LearningProgress: `${l.progressAvg}%`,
              AssessmentsInWindow: l.assessmentsCompleted,
              AverageScore: l.avgScore !== null ? `${l.avgScore}%` : 'N/A',
              LastActivity: l.lastActivity,
              Status: l.status,
              AtRisk: l.isAtRisk ? 'Yes' : 'No',
            }))
          )
        }
        filters={[
          {
            id: 'dept',
            label: 'Department',
            value: deptFilter,
            onChange: setDeptFilter,
            options: [
              { value: 'ALL', label: 'All Departments' },
              ...departments.map((d) => ({ value: d, label: d })),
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
              { value: 'Inactive', label: 'Inactive' },
            ],
          },
        ]}
      />
    </div>
  );
};

export default LearnerReportsTab;
