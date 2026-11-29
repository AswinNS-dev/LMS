import React, { useState } from 'react';
import { StatCard } from '../components/common/StatCard';
import { MetricChartCard } from '../components/reports/MetricChartCard';
import { ExportReportModal } from '../components/reports/ExportReportModal';
import { Download, TrendingUp, Award, Users, BookOpen } from 'lucide-react';

export const ReportsAnalytics = ({ data }) => {
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [dateRange, setDateRange] = useState('30d');
  const [reportType, setReportType] = useState('all');

  // Category completion data for bar chart
  const categoryChartData = [
    { label: 'Cloud & AI', value: 86, color: '#2563EB' },
    { label: 'Security', value: 79, color: '#16A34A' },
    { label: 'Data Eng', value: 68, color: '#0284C7' },
    { label: 'DevOps', value: 74, color: '#D97706' },
  ];

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-[24px] tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Reports &amp; Learning Analytics
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--color-text-muted)' }}>
            Executive multi-tenant metrics on student progress, faculty allocations, and curriculum outcomes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Date Range Selector */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-field text-[12.5px] h-9 px-3 py-1 cursor-pointer font-medium"
            style={{ width: 'auto' }}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="ytd">Year to Date (2026)</option>
          </select>

          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Download style={{ width: '15px', height: '15px', color: '#FFFFFF' }} />
            <span>Export Analytics Report</span>
          </button>
        </div>
      </div>

      {/* Report Categories Tabs */}
      <div className="flex items-center gap-2 border-b overflow-x-auto pb-2" style={{ borderColor: 'var(--color-border)' }}>
        {[
          { id: 'all', label: 'Executive Overview' },
          { id: 'learners', label: 'Learner Reports' },
          { id: 'courses', label: 'Course Reports' },
          { id: 'instructors', label: 'Instructor Reports' },
          { id: 'enrollments', label: 'Enrollment Reports' },
          { id: 'completion', label: 'Completion Reports' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setReportType(tab.id)}
            className="px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: reportType === tab.id ? 'var(--color-primary-soft)' : 'transparent',
              color: reportType === tab.id ? 'var(--color-primary)' : 'var(--color-text-muted)',
              fontWeight: reportType === tab.id ? 600 : 500,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Top 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Learning Base"
          value="420"
          trend="+18 this month"
          trendType="positive"
          iconName="Users"
        />
        <StatCard
          title="Course Completion Rate"
          value="78.4%"
          trend="+4.2% vs last term"
          trendType="positive"
          iconName="Award"
        />
        <StatCard
          title="Total Certificates Issued"
          value="184"
          trend="Certified graduates"
          trendType="primary"
          iconName="CheckCircle"
        />
        <StatCard
          title="Avg. Study Hours / Week"
          value="14.6 hrs"
          trend="Strong engagement"
          trendType="positive"
          iconName="TrendingUp"
        />
      </div>

      {/* Interactive Pure SVG Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <MetricChartCard
          title="Enrollment Trajectory"
          subtitle="New learner additions over the past 4 months"
          type="line"
        />
        <MetricChartCard
          title="Completion by Category"
          subtitle="Average completion rate across academic tracks"
          type="bar"
          data={categoryChartData}
        />
        <MetricChartCard
          title="Learner Engagement Ratio"
          subtitle="Activity distribution across total seat capacity"
          type="donut"
        />
      </div>

      {/* Detailed Course Breakdown Table */}
      <div className="surface-card rounded-2xl p-5 space-y-4">
        <div className="pb-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--color-border)' }}>
          <div>
            <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
              Curriculum Outcome Breakdown
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              Audited course performance and student progress across all active offerings
            </p>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-0.5 rounded pill-primary font-semibold">
            {data.courses.length} Active Tracks
          </span>
        </div>

        <div className="org-table-container">
          <table className="org-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Category</th>
                <th>Assigned Faculty</th>
                <th>Enrolled</th>
                <th>Completion Rate</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.courses.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded pill-primary mr-2">
                      {c.code}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {c.title}
                    </span>
                  </td>
                  <td>{c.category}</td>
                  <td className="font-semibold">{c.instructor}</td>
                  <td className="font-mono tabular-nums font-semibold">{c.enrolled}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-subtle)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${c.completion}%`,
                            backgroundColor: c.completion >= 70 ? 'var(--color-success)' : 'var(--color-primary)',
                          }}
                        />
                      </div>
                      <span className="font-mono text-[12px] font-semibold tabular-nums" style={{ color: 'var(--color-success)' }}>
                        {c.completion}%
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="pill-badge pill-success text-[11px]">{c.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Report Modal */}
      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        users={data.users}
        courses={data.courses}
        batches={data.batches}
        enrollments={data.activeEnrollments}
      />
    </div>
  );
};

export default ReportsAnalytics;
