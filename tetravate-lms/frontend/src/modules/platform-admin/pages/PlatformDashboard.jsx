import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Users,
  BookOpen,
  CreditCard,
  DollarSign,
  TrendingUp,
  Plus,
  ArrowRight,
  Clock,
  AlertTriangle,
  Bell,
} from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { PLATFORM_ADMIN_PATHS } from '../constants/navigationItems';
import { StatusBadge } from '../components/common/StatusBadge';
import { AreaLineChart, BarChart, ChartCard, DonutChart } from '../components/common/ChartCard';

export function PlatformDashboard({ showToast }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('6m');

  const loadDashboard = async () => {
    setLoading(true);
    const res = await platformAdminApi.getDashboard();
    if (res.success) {
      setData(res.data);
    } else {
      showToast(res.message || 'Failed to load dashboard', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleApproveOrg = async (org) => {
    const res = await platformAdminApi.updateOrganizationStatus(org.id, 'ACTIVE');
    if (res.success) {
      showToast(`Approved and activated ${org.name}`, 'success');
      loadDashboard();
    } else {
      showToast(res.message || 'Failed to approve organization', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="pa-card" style={{ padding: 40, textAlign: 'center', color: 'var(--pa-text-muted)' }}>
        Loading platform overview...
      </div>
    );
  }

  const { kpis, charts } = data;
  const kpiCards = [
    {
      label: 'Total Organizations',
      value: kpis.totalOrganizations,
      trend: '+14.2%',
      icon: Building2,
      color: 'var(--pa-primary)',
      bg: 'var(--pa-primary-soft)',
    },
    {
      label: 'Active Organizations',
      value: kpis.activeOrganizations,
      trend: `${Math.round((kpis.activeOrganizations / Math.max(1, kpis.totalOrganizations)) * 100)}% active`,
      icon: CheckCircle2,
      color: 'var(--pa-success)',
      bg: 'var(--pa-success-soft)',
    },
    {
      label: 'Total Users',
      value: kpis.totalUsers,
      trend: '+18.5%',
      icon: Users,
      color: 'var(--pa-info)',
      bg: 'var(--pa-info-soft)',
    },
    {
      label: 'Total Courses',
      value: kpis.totalCourses,
      trend: '+9.4%',
      icon: BookOpen,
      color: 'var(--pa-primary)',
      bg: 'var(--pa-primary-soft)',
    },
    {
      label: 'Active Subscriptions',
      value: kpis.activeSubscriptions,
      trend: `$${kpis.monthlyRecurringRevenue.toLocaleString()} MRR`,
      icon: CreditCard,
      color: 'var(--pa-warning)',
      bg: 'var(--pa-warning-soft)',
    },
    {
      label: 'Platform Revenue',
      value: `$${kpis.platformRevenue.toLocaleString()}`,
      trend: '+21.3% ARR',
      icon: DollarSign,
      color: 'var(--pa-success)',
      bg: 'var(--pa-success-soft)',
    },
  ];

  const sliceCount = dateRange === '3m' ? -3 : 6;

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Platform Overview</h1>
          <p className="pa-page-subtitle">
            Global multi-tenant health, subscription revenue, and cross-organization activity.
          </p>
        </div>
        <div className="pa-page-actions">
          <select
            className="pa-select"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Filter chart timeframe"
          >
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
          </select>
          <button
            type="button"
            className="pa-btn pa-btn-secondary"
            onClick={() => navigate(PLATFORM_ADMIN_PATHS.ANALYTICS)}
          >
            View Reports
          </button>
          <button
            type="button"
            className="pa-btn pa-btn-primary"
            onClick={() => navigate(`${PLATFORM_ADMIN_PATHS.ORGANIZATIONS}?create=1`)}
          >
            <Plus size={16} /> Create Organization
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="pa-kpi-grid">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="pa-kpi-card">
              <div className="pa-kpi-top">
                <span className="pa-kpi-label">{card.label}</span>
                <div className="pa-kpi-icon" style={{ background: card.bg, color: card.color }}>
                  <Icon size={16} />
                </div>
              </div>
              <div className="pa-kpi-value">{card.value}</div>
              <div className="pa-kpi-trend" style={{ color: card.color }}>
                <TrendingUp size={13} />
                <span>{card.trend}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions Strip */}
      <div className="pa-card" style={{ marginBottom: 20, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <span style={{ fontWeight: 600, color: 'var(--pa-text-primary)', fontSize: 13.5 }}>Quick Actions</span>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`${PLATFORM_ADMIN_PATHS.ORGANIZATIONS}?create=1`} className="pa-btn pa-btn-secondary pa-btn-sm">
            <Plus size={14} /> Create Organization
          </Link>
          <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} className="pa-btn pa-btn-secondary pa-btn-sm">
            View Organizations <ArrowRight size={13} />
          </Link>
          <Link to={PLATFORM_ADMIN_PATHS.USERS} className="pa-btn pa-btn-secondary pa-btn-sm">
            Manage Users <ArrowRight size={13} />
          </Link>
          <Link to={PLATFORM_ADMIN_PATHS.ANALYTICS} className="pa-btn pa-btn-secondary pa-btn-sm">
            View Reports <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Analytics Charts (6 charts in balanced 2-col grids) */}
      <div className="pa-grid-2">
        <ChartCard title="Organization Growth" subtitle="Registered tenants over time">
          <AreaLineChart data={(charts.organizationGrowth || []).slice(sliceCount)} />
        </ChartCard>
        <ChartCard title="User Growth" subtitle="Total platform accounts across tenants">
          <BarChart data={(charts.userGrowth || []).slice(sliceCount)} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Revenue Trends" subtitle="Monthly recurring revenue (USD)">
          <AreaLineChart data={(charts.revenueTrends || []).slice(sliceCount)} valuePrefix="$" />
        </ChartCard>
        <ChartCard title="Organization Activity Overview" subtitle="Users per top organization">
          <BarChart
            data={(charts.organizationActivity || []).map((o) => ({ label: o.label, value: o.users }))}
          />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Subscription Distribution" subtitle="Organizations by active plan">
          <DonutChart data={charts.subscriptionDistribution || []} />
        </ChartCard>
        <ChartCard title="Course Distribution" subtitle="Platform-wide course lifecycle status">
          <DonutChart data={charts.courseDistribution || []} />
        </ChartCard>
      </div>

      {/* Operational Widgets */}
      <div className="pa-grid-2">
        {/* Pending Approvals & Expiring Subscriptions */}
        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Pending Organization Approvals</h3>
            <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} style={{ fontSize: 12.5, color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
              Manage All
            </Link>
          </div>
          {data.pendingApprovals.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--pa-text-muted)', fontSize: 13 }}>No pending organization approvals.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.pendingApprovals.map((org) => (
                <div
                  key={org.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--pa-subtle)',
                    border: '1px solid var(--pa-border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>{org.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>
                      {org.contactPerson} • {org.planName}
                    </div>
                  </div>
                  <button type="button" className="pa-btn pa-btn-primary pa-btn-sm" onClick={() => handleApproveOrg(org)}>
                    Approve
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ height: 1, background: 'var(--pa-border)', margin: '18px 0' }} />

          <div className="pa-card-header" style={{ marginBottom: 12 }}>
            <h3 className="pa-section-title">Subscription Expiry Alerts</h3>
            <Link to={PLATFORM_ADMIN_PATHS.SUBSCRIPTIONS} style={{ fontSize: 12.5, color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
              View Billing
            </Link>
          </div>
          {data.expiringSubscriptions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--pa-text-muted)', fontSize: 13 }}>No subscriptions expiring soon.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.expiringSubscriptions.map((sub) => (
                <div
                  key={sub.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'var(--pa-warning-soft)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--pa-text-primary)', fontWeight: 500 }}>
                    <AlertTriangle size={15} style={{ color: 'var(--pa-warning)' }} />
                    {sub.organizationName} ({sub.planName})
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--pa-warning)', fontWeight: 600 }}>
                    Expires {new Date(sub.expiryDate).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Platform Activities & Notifications */}
        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Recent Platform Activities</h3>
            <Link to={PLATFORM_ADMIN_PATHS.AUDIT_LOGS} style={{ fontSize: 12.5, color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
              Audit Log
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.recentActivities.map((act) => (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--pa-border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--pa-text-primary)' }}>{act.description}</div>
                  <div style={{ fontSize: 12, color: 'var(--pa-text-muted)', marginTop: 2 }}>
                    {act.actorName} • {act.organizationName || 'Global'}
                  </div>
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--pa-text-muted)', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> {new Date(act.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recently Registered Organizations & Recently Added Users */}
      <div className="pa-grid-2">
        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Recently Registered Organizations</h3>
            <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} style={{ fontSize: 12.5, color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
              All Organizations
            </Link>
          </div>
          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Plan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrganizations.map((org) => (
                  <tr key={org.id}>
                    <td>
                      <Link
                        to={`/platform-admin/organizations/${org.id}`}
                        style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}
                      >
                        {org.name}
                      </Link>
                      <div className="pa-mono" style={{ color: 'var(--pa-text-muted)' }}>{org.orgCode}</div>
                    </td>
                    <td>{org.planName}</td>
                    <td><StatusBadge value={org.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Recently Added Users & Notifications</h3>
            <Link to={PLATFORM_ADMIN_PATHS.NOTIFICATIONS} style={{ fontSize: 12.5, color: 'var(--pa-primary)', textDecoration: 'none', fontWeight: 600 }}>
              Notifications
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            {data.recentUsers.slice(0, 3).map((u) => (
              <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                <div>
                  <Link to={`/platform-admin/users/${u.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                    {u.firstName} {u.lastName}
                  </Link>
                  <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{u.organizationName}</div>
                </div>
                <StatusBadge value={u.role} />
              </div>
            ))}
          </div>
          <div style={{ height: 1, background: 'var(--pa-border)', margin: '10px 0' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.notifications.slice(0, 3).map((n) => (
              <div key={n.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--pa-text-body)' }}>
                <Bell size={14} style={{ color: 'var(--pa-primary)', flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
