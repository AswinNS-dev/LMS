import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, PieChart, TrendingUp, Activity, Award, ExternalLink } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { StatusBadge } from '../../common/StatusBadge';
import {
  AnalyticsChartCard,
  InteractiveLineAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../AnalyticsCharts';
import { AnalyticsTable } from '../AnalyticsTable';

export const InstructorReportsTab = ({ model, onExportRows }) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { kpis, rows, charts } = model.instructors;

  const departments = useMemo(
    () => Array.from(new Set(rows.map((i) => i.dept).filter(Boolean))),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((inst) => {
      const matchSearch =
        !q ||
        inst.name.toLowerCase().includes(q) ||
        inst.email.toLowerCase().includes(q) ||
        inst.dept.toLowerCase().includes(q);
      const matchDept = deptFilter === 'ALL' || inst.dept === deptFilter;
      const matchStatus = statusFilter === 'ALL' || inst.status === statusFilter;
      return matchSearch && matchDept && matchStatus;
    });
  }, [rows, search, deptFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(search.trim()) || deptFilter !== 'ALL' || statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setDeptFilter('ALL');
    setStatusFilter('ALL');
  };

  const columns = [
    {
      key: 'name',
      label: 'Instructor',
      sortable: true,
      render: (inst) => (
        <div>
          <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {inst.name}
          </div>
          <div className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
            {inst.dept} • {inst.spec || inst.email}
          </div>
        </div>
      ),
    },
    {
      key: 'assignedCoursesCount',
      label: 'Assigned Courses',
      sortable: true,
      align: 'center',
      render: (inst) => (
        <span className="font-mono font-semibold tabular-nums">{inst.assignedCoursesCount}</span>
      ),
    },
    {
      key: 'assignedBatchesCount',
      label: 'Assigned Batches',
      sortable: true,
      align: 'center',
      render: (inst) => (
        <span className="font-mono font-semibold tabular-nums">{inst.assignedBatchesCount}</span>
      ),
    },
    {
      key: 'learnersManaged',
      label: 'Learners Managed',
      sortable: true,
      align: 'right',
      render: (inst) => (
        <span className="font-mono font-semibold tabular-nums">{inst.learnersManaged}</span>
      ),
    },
    {
      key: 'completionRate',
      label: 'Completion Rate',
      sortable: true,
      render: (inst) => (
        <div className="org-rep-progress-cell">
          <div className="org-rep-progress-track">
            <div
              className="org-rep-progress-fill"
              style={{
                width: `${inst.completionRate}%`,
                backgroundColor:
                  inst.completionRate >= 75 ? 'var(--color-success)' : 'var(--color-primary)',
              }}
            />
          </div>
          <span className="font-mono text-[12px] font-semibold tabular-nums">
            {inst.completionRate}%
          </span>
        </div>
      ),
    },
    {
      key: 'assessmentActivityCount',
      label: 'Evaluations (Range)',
      sortable: true,
      align: 'center',
      render: (inst) => (
        <span className="font-mono tabular-nums">{inst.assessmentActivityCount}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (inst) => <StatusBadge status={inst.status} size="sm" />,
    },
    {
      key: 'action',
      label: 'Profile',
      align: 'right',
      render: (inst) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organization/instructors/${inst.id}`);
          }}
          className="btn-secondary org-rep-btn-sm"
        >
          <span>View</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      ),
    },
  ];

  return (
    <div className="org-rep-tab-stack">
      {/* KPI Cards */}
      <section className="org-rep-kpi-grid" aria-label="Instructor Report KPIs">
        <StatCard
          title="Total Instructors"
          value={kpis.totalInstructors}
          trend="Faculty directory"
          trendType="neutral"
          iconName="GraduationCap"
          onClick={clearFilters}
        />
        <StatCard
          title="Active Instructors"
          value={kpis.activeInstructors}
          trend="Currently teaching"
          trendType="positive"
          iconName="UserCheck"
          onClick={() => setStatusFilter('Active')}
        />
        <StatCard
          title="Assigned Courses"
          value={kpis.assignedCourses}
          trend="Total course allocations"
          trendType="primary"
          iconName="BookOpen"
        />
        <StatCard
          title="Learners Managed"
          value={kpis.totalLearnersManaged}
          trend="Combined active load"
          trendType="primary"
          iconName="Users"
        />
        <StatCard
          title="Avg Completion Rate"
          value={`${kpis.avgLearnerCompletion}%`}
          trend="Across assigned courses"
          trendType="positive"
          iconName="Award"
        />
      </section>

      {/* Row 1: 3 Visualizations */}
      <section className="org-rep-charts-3" aria-label="Instructor Allocation & Performance">
        <AnalyticsChartCard
          title="Instructor Course Allocation"
          subtitle="Assigned courses per faculty member"
          icon={BarChart3}
          isEmpty={charts.courseAllocation.length === 0}
        >
          <InteractiveBarChart items={charts.courseAllocation} />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Learner Distribution by Instructor"
          subtitle="Share of managed learners"
          icon={PieChart}
          isEmpty={charts.learnerDistribution.every((s) => s.value === 0)}
        >
          <InteractiveDonutChart
            segments={charts.learnerDistribution}
            totalLabel="Managed"
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Course Completion by Instructor"
          subtitle="Average completion across assigned courses"
          icon={Award}
          isEmpty={charts.completionByInstructor.length === 0}
        >
          <InteractiveBarChart
            items={charts.completionByInstructor}
            valueSuffix="%"
            maxDomain={100}
          />
        </AnalyticsChartCard>
      </section>

      {/* Row 2: 2 Visualizations */}
      <section className="org-rep-charts-2" aria-label="Instructor Activity & Workload">
        <AnalyticsChartCard
          title="Instructor Activity Trends"
          subtitle="Assessed learner submissions in selected window"
          badge={model.window.shortLabel}
          icon={TrendingUp}
          isEmpty={charts.activityTrends.every((p) => p.value === 0)}
          emptyMessage="No graded assessment activity in this date window."
        >
          <InteractiveLineAreaChart points={charts.activityTrends} valueLabel="Evaluations" />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          title="Teaching Workload Utilization"
          subtitle="Current faculty capacity utilization"
          icon={Activity}
          isEmpty={charts.workloadComparison.length === 0}
        >
          <InteractiveBarChart
            items={charts.workloadComparison}
            horizontal
            valueSuffix="%"
            maxDomain={100}
          />
        </AnalyticsChartCard>
      </section>

      <AnalyticsTable
        title="Instructor Performance Report"
        subtitle="Click any instructor row or View button to open full instructor profile"
        rows={filteredRows}
        columns={columns}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search instructor name, email, or department..."
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        defaultSortKey="learnersManaged"
        onRowClick={(inst) => navigate(`/organization/instructors/${inst.id}`)}
        onExportTab={() =>
          onExportRows(
            'instructor_report',
            filteredRows.map((i) => ({
              Instructor: i.name,
              Email: i.email,
              Department: i.dept,
              AssignedCourses: i.assignedCoursesCount,
              AssignedBatches: i.assignedBatchesCount,
              LearnersManaged: i.learnersManaged,
              CompletionRate: `${i.completionRate}%`,
              WorkloadPercent: `${i.workload}%`,
              EvaluationsInWindow: i.assessmentActivityCount,
              Status: i.status,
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

export default InstructorReportsTab;
