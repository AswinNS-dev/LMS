import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import {
  AreaLineChart,
  BarChart,
  HorizontalBarChart,
  ChartCard,
  DonutChart,
} from '../components/common/ChartCard';
import { StatusBadge } from '../components/common/StatusBadge';

export function AnalyticsReports({ showToast }) {
  const [range, setRange] = useState('180d');
  const [organizationId, setOrganizationId] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    platformAdminApi.listOrganizations().then((res) => {
      if (res.success) setOrganizations(res.data?.items || []);
    });
  }, []);

  const loadAnalytics = async (selectedRange, orgId) => {
    setLoading(true);
    const res = await platformAdminApi.getAnalytics({
      range: selectedRange,
      organizationId: orgId || undefined,
    });
    if (res.success) setData(res.data);
    else showToast(res.message || 'Failed to load analytics', 'error');
    setLoading(false);
  };

  useEffect(() => {
    loadAnalytics(range, organizationId);
  }, [range, organizationId]);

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
    return (
      <div>
        <div className="pa-skeleton" style={{ height: 90, marginBottom: 20 }} />
        <div className="pa-kpi-grid-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="pa-skeleton" style={{ height: 96 }} />
          ))}
        </div>
        <div className="pa-grid-2">
          <div className="pa-skeleton" style={{ height: 240 }} />
          <div className="pa-skeleton" style={{ height: 240 }} />
        </div>
      </div>
    );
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
          <button type="button" className="pa-btn pa-btn-primary" onClick={() => window.print()}>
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
          <span className="pa-kpi-label">Total Users</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-primary)' }}>{data.summary?.totalUsers ?? 0}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Avg Users / Organization</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-info)' }}>{data.summary?.avgUsersPerOrg ?? 0}</div>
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
        <div className="pa-filter-bar" style={{ marginBottom: 0, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {[
              { key: '7d', label: 'Last 7 Days' },
              { key: '30d', label: 'Last 30 Days' },
              { key: '90d', label: 'Last 3 Months' },
              { key: '180d', label: 'Last 6 Months' },
              { key: '1y', label: 'Last 12 Months' },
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

          <select
            className="pa-select"
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            aria-label="Filter analytics by organization"
          >
            <option value="">All Organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Organization & User Growth */}
      <div className="pa-grid-2">
        <ChartCard title="Organization Growth" subtitle="Cumulative tenant registrations by month">
          <AreaLineChart data={data.charts?.organizationGrowth || []} />
        </ChartCard>
        <ChartCard title="User Registration Trends" subtitle="Monthly platform user growth">
          <BarChart data={data.charts?.userGrowth || []} />
        </ChartCard>
      </div>

      {/* Revenue & Course Trends */}
      <div className="pa-grid-2">
        <ChartCard title="Monthly Recurring Revenue" subtitle="MRR growth across active plans (USD)">
          <AreaLineChart data={data.charts?.revenueTrends || []} valuePrefix="$" />
        </ChartCard>
        <ChartCard title="Course Creation Trends" subtitle="Cumulative courses published across tenants">
          <BarChart data={data.courseCreationTrends || []} />
        </ChartCard>
      </div>

      {/* Donut Distributions */}
      <div className="pa-grid-2">
        <ChartCard title="Organization Status Distribution" subtitle="Active, Pending, Suspended, and Inactive tenants">
          <DonutChart data={data.organizationStatusDistribution || []} />
        </ChartCard>
        <ChartCard title="User Role Distribution" subtitle="Learners, Instructors, Org Admins, and Platform Admins">
          <DonutChart data={data.userRoleDistribution || []} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Subscription Plan Distribution" subtitle="Tenants across Free, Basic, Professional, and Enterprise">
          <DonutChart data={data.charts?.subscriptionDistribution || []} />
        </ChartCard>
        <ChartCard title="Course Publication Distribution" subtitle="Published vs Draft vs Archived courses">
          <DonutChart data={data.charts?.courseDistribution || []} />
        </ChartCard>
      </div>

      {/* Payment & Top Organization Activity */}
      <div className="pa-grid-2">
        <ChartCard title="Billing & Payment Status" subtitle="Subscription payment standing">
          <BarChart data={data.paymentStatusDistribution || []} />
        </ChartCard>
        <ChartCard title="Top Organizations by Activity" subtitle="Ranked by total users across tenants">
          <HorizontalBarChart
            data={(data.charts?.organizationActivity || []).map((o) => ({ label: o.label, value: o.users }))}
            valueSuffix=" users"
          />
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
                  <td><span className="pa-badge pa-badge-primary">{row.planName}</span></td>
                  <td className="pa-tabular">{row.totalUsers}</td>
                  <td className="pa-tabular">{row.totalCourses}</td>
                  <td className="pa-tabular">{row.storageUsedGb} GB</td>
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
