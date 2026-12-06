import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import { AreaLineChart, BarChart, ChartCard, DonutChart } from '../components/common/ChartCard';
import { StatusBadge } from '../components/common/StatusBadge';

export function AnalyticsReports({ showToast }) {
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async (selectedRange) => {
    setLoading(true);
    const res = await platformAdminApi.getAnalytics({ range: selectedRange });
    if (res.success) setData(res.data);
    else showToast(res.message || 'Failed to load analytics', 'error');
    setLoading(false);
  };

  useEffect(() => {
    loadAnalytics(range);
  }, [range]);

  const handleExportCsv = () => {
    if (!data?.organizationUsage) return;
    exportToCsv(`tetravate-analytics-${range}.csv`, data.organizationUsage, [
      { label: 'Org Code', key: 'orgCode' },
      { label: 'Organization', key: 'name' },
      { label: 'Plan', key: 'planName' },
      { label: 'Status', key: 'status' },
      { label: 'Users', key: 'totalUsers' },
      { label: 'Courses', key: 'totalCourses' },
      { label: 'Storage (GB)', key: 'storageUsedGb' },
    ]);
    showToast('Analytics report exported to CSV', 'info');
  };

  if (loading || !data) {
    return <div className="pa-card" style={{ padding: 40, textAlign: 'center' }}>Loading analytics & reports...</div>;
  }

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Analytics & Reports</h1>
          <p className="pa-page-subtitle">
            Cross-tenant growth metrics, role distributions, revenue performance, and usage reports.
          </p>
        </div>
        <div className="pa-page-actions">
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleExportCsv}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={() => window.print()}>
            <Printer size={15} /> Export PDF / Print
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Active Organizations</span>
          <div className="pa-kpi-value">{data.summary?.activeOrganizations ?? 0}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Avg Users / Organization</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-primary)' }}>{data.summary?.avgUsersPerOrg ?? 0}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Avg Courses / Organization</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-info)' }}>{data.summary?.avgCoursesPerOrg ?? 0}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Monthly Recurring Revenue</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>
            ${(data.summary?.monthlyRecurringRevenue ?? 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="pa-card" style={{ marginBottom: 20, padding: '14px 18px' }}>
        <div className="pa-filter-bar" style={{ marginBottom: 0 }}>
          {[
            { key: 'today', label: 'Today' },
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
            { key: '90d', label: 'Last 90 Days' },
            { key: '1y', label: 'This Year' },
            { key: 'custom', label: 'Custom Range' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`pa-btn pa-btn-sm ${range === opt.key ? 'pa-btn-primary' : 'pa-btn-secondary'}`}
              onClick={() => setRange(opt.key)}
            >
              {opt.label}
            </button>
          ))}

          {range === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="date" className="pa-input" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
              <span style={{ color: 'var(--pa-text-muted)' }}>to</span>
              <input type="date" className="pa-input" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </div>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="pa-grid-2">
        <ChartCard title="Organization Growth" subtitle={`Period comparison (${range})`}>
          <AreaLineChart data={data.charts?.organizationGrowth || []} />
        </ChartCard>
        <ChartCard title="User Registration Trends" subtitle="New accounts across organizations">
          <BarChart data={data.charts?.userGrowth || []} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Revenue Trends" subtitle="Monthly recurring revenue (USD)">
          <AreaLineChart data={data.charts?.revenueTrends || []} valuePrefix="$" />
        </ChartCard>
        <ChartCard title="Course Creation Trends" subtitle="New courses created in selected period">
          <BarChart data={data.courseCreationTrends || []} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Active vs Inactive Organizations" subtitle="Tenant status breakdown">
          <DonutChart data={data.organizationStatusDistribution || []} />
        </ChartCard>
        <ChartCard title="User Role Distribution" subtitle="Platform-wide role breakdown">
          <DonutChart data={data.userRoleDistribution || []} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Subscription Distribution" subtitle="Tenants per plan tier">
          <DonutChart data={data.charts?.subscriptionDistribution || []} />
        </ChartCard>
        <ChartCard title="Course Publication Distribution" subtitle="Published vs Draft vs Archived">
          <DonutChart data={data.charts?.courseDistribution || []} />
        </ChartCard>
      </div>

      {/* Organization Usage Statistics Table */}
      <div className="pa-card">
        <div className="pa-card-header">
          <h3 className="pa-section-title">Organization Usage Statistics</h3>
        </div>
        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th>Org ID</th>
                <th>Organization</th>
                <th>Plan</th>
                <th>Users</th>
                <th>Courses</th>
                <th>Estimated Storage</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data.organizationUsage || []).map((row) => (
                <tr key={row.id}>
                  <td className="pa-mono">{row.orgCode}</td>
                  <td style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>{row.name}</td>
                  <td>{row.planName}</td>
                  <td>{row.totalUsers}</td>
                  <td>{row.totalCourses}</td>
                  <td>{row.storageUsedGb} GB</td>
                  <td><StatusBadge value={row.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
