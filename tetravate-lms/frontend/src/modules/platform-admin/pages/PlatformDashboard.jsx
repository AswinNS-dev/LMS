import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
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
  Calendar,
  BarChart3,
  ShieldCheck,
  Download,
  RefreshCw,
  Search,
  Eye,
  ArrowUpDown,
} from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import { PLATFORM_ADMIN_PATHS } from '../constants/navigationItems';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  AreaLineChart,
  BarChart,
  HorizontalBarChart,
  DonutChart,
  ChartCard,
} from '../components/common/ChartCard';
import { Pagination } from '../components/common/Pagination';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function MiniSparkline({ points = [], color = 'var(--pa-primary)' }) {
  if (!points || points.length < 2) return null;
  const max = Math.max(1, ...points);
  const min = Math.min(...points);
  const span = Math.max(1, max - min);
  const w = 64;
  const h = 22;
  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PlatformDashboard({ showToast }) {
  const [data, setData] = useState(null);
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastSync, setLastSync] = useState(null);
  const [dateRange, setDateRange] = useState('6m');

  // Top Performing Organizations Table state
  const [orgSearch, setOrgSearch] = useState('');
  const [orgStatus, setOrgStatus] = useState('');
  const [sortBy, setSortBy] = useState('totalUsers');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const loadDashboard = async () => {
    setLoading(true);
    const [dashRes, orgRes] = await Promise.all([
      platformAdminApi.getDashboard(),
      platformAdminApi.listOrganizations(),
    ]);
    if (dashRes.success) {
      setData(dashRes.data);
      setLastSync(new Date());
    } else {
      showToast(dashRes.message || 'Failed to load dashboard', 'error');
    }
    if (orgRes.success) {
      setOrgs(orgRes.data?.items || []);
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

  const handleExportReport = () => {
    if (!orgs.length) return;
    exportToCsv('tetravate-platform-summary.csv', orgs, [
      { label: 'Organization', key: 'name' },
      { label: 'Org ID', key: 'orgCode' },
      { label: 'Plan', key: 'planName' },
      { label: 'Users', key: 'totalUsers' },
      { label: 'Courses', key: 'totalCourses' },
      { label: 'Status', key: 'status' },
      { label: 'Created', accessor: (r) => new Date(r.createdAt).toLocaleDateString() },
    ]);
    showToast('Platform summary report exported to CSV', 'info');
  };

  const filteredOrgs = useMemo(() => {
    const q = orgSearch.trim().toLowerCase();
    return orgs
      .filter((o) => {
        if (q && !o.name.toLowerCase().includes(q) && !(o.orgCode || '').toLowerCase().includes(q)) {
          return false;
        }
        if (orgStatus && o.status !== orgStatus) return false;
        return true;
      })
      .sort((a, b) => {
        const av = a[sortBy] ?? '';
        const bv = b[sortBy] ?? '';
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [orgs, orgSearch, orgStatus, sortBy, sortDir]);

  const paginatedOrgs = filteredOrgs.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  if (loading || !data) {
    return (
      <div>
        <div className="pa-skeleton" style={{ height: 104, marginBottom: 20 }} />
        <div className="pa-kpi-grid">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="pa-skeleton" style={{ height: 112 }} />
          ))}
        </div>
        <div className="pa-grid-2">
          <div className="pa-skeleton" style={{ height: 240 }} />
          <div className="pa-skeleton" style={{ height: 240 }} />
        </div>
      </div>
    );
  }

  const { kpis, charts } = data;
  const activePct = Math.round((kpis.activeOrganizations / Math.max(1, kpis.totalOrganizations)) * 100);
  const orgSeries = (charts.organizationGrowth || []).map((p) => p.value);
  const userSeries = (charts.userGrowth || []).map((p) => p.value);
  const revSeries = (charts.revenueTrends || []).map((p) => p.value);

  const kpiCards = [
    {
      label: 'Total Organizations',
      value: kpis.totalOrganizations,
      trend: `${kpis.totalOrganizations} registered`,
      icon: Building2,
      color: 'var(--pa-primary)',
      bg: 'var(--pa-primary-soft)',
      spark: orgSeries,
      to: PLATFORM_ADMIN_PATHS.ORGANIZATIONS,
    },
    {
      label: 'Active Organizations',
      value: kpis.activeOrganizations,
      trend: `${activePct}% active rate`,
      icon: CheckCircle2,
      color: 'var(--pa-success)',
      bg: 'var(--pa-success-soft)',
      spark: orgSeries,
      to: PLATFORM_ADMIN_PATHS.ORGANIZATIONS,
    },
    {
      label: 'Total Platform Users',
      value: kpis.totalUsers,
      trend: 'Across all tenants',
      icon: Users,
      color: 'var(--pa-info)',
      bg: 'var(--pa-info-soft)',
      spark: userSeries,
      to: PLATFORM_ADMIN_PATHS.USERS,
    },
    {
      label: 'Total Courses',
      value: kpis.totalCourses,
      trend: 'Platform catalog',
      icon: BookOpen,
      color: 'var(--pa-primary)',
      bg: 'var(--pa-primary-soft)',
      spark: null,
      to: PLATFORM_ADMIN_PATHS.COURSES,
    },
    {
      label: 'Active Subscriptions',
      value: kpis.activeSubscriptions,
      trend: `$${kpis.monthlyRecurringRevenue.toLocaleString()} MRR`,
      icon: CreditCard,
      color: 'var(--pa-warning)',
      bg: 'var(--pa-warning-soft)',
      spark: revSeries,
      to: PLATFORM_ADMIN_PATHS.SUBSCRIPTIONS,
    },
    {
      label: 'Total Platform Revenue',
      value: `$${kpis.platformRevenue.toLocaleString()}`,
      trend: 'Annualized run-rate',
      icon: DollarSign,
      color: 'var(--pa-success)',
      bg: 'var(--pa-success-soft)',
      spark: revSeries,
      to: PLATFORM_ADMIN_PATHS.SUBSCRIPTIONS,
    },
  ];

  const sliceCount = dateRange === '3m' ? -3 : -6;
  const formattedDate = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div>
      {/* A. Welcome Header */}
      <div className="pa-welcome-card">
        <div>
          <div className="pa-meta-pills">
            <span className="pa-date-pill">
              <Calendar size={13} style={{ color: 'var(--pa-primary)' }} />
              {formattedDate}
            </span>
            {lastSync && (
              <span className="pa-sync-pill">
                <RefreshCw size={12} />
                Synced {lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
          <h1 className="pa-page-title" style={{ marginBottom: 4 }}>
            {getGreeting()}, Administrator
          </h1>
          <p className="pa-page-subtitle">
            Here&apos;s what&apos;s happening across your TETRAVATE learning ecosystem.
          </p>
        </div>

        <div className="pa-page-actions">
          <select
            className="pa-select"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Filter analytics date range"
          >
            <option value="3m">Last 3 Months</option>
            <option value="6m">Last 6 Months</option>
          </select>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleExportReport}>
            <Download size={15} /> Export Report
          </button>
          <Link to={`${PLATFORM_ADMIN_PATHS.ORGANIZATIONS}?create=1`} className="pa-btn pa-btn-primary">
            <Plus size={15} /> Create Organization
          </Link>
        </div>
      </div>

      {/* B. 6 KPI Overview Cards */}
      <div className="pa-kpi-grid">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} to={card.to} className="pa-kpi-card" style={{ textDecoration: 'none' }}>
              <div className="pa-kpi-top">
                <span className="pa-kpi-label">{card.label}</span>
                <div className="pa-kpi-icon" style={{ background: card.bg, color: card.color }}>
                  <Icon size={16} />
                </div>
              </div>
              <div className="pa-kpi-value">{card.value}</div>
              <div className="pa-kpi-bottom">
                <div className="pa-kpi-trend" style={{ color: card.color }}>
                  <TrendingUp size={12} />
                  <span>{card.trend}</span>
                </div>
                {card.spark && <MiniSparkline points={card.spark} color={card.color} />}
              </div>
            </Link>
          );
        })}
      </div>

      {/* F. Quick Actions Strip */}
      <div className="pa-quick-actions-grid">
        <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} className="pa-quick-card">
          <Building2 size={16} style={{ color: 'var(--pa-primary)' }} />
          <span>View Organizations</span>
        </Link>
        <Link to={PLATFORM_ADMIN_PATHS.USERS} className="pa-quick-card">
          <Users size={16} style={{ color: 'var(--pa-info)' }} />
          <span>Manage Users</span>
        </Link>
        <Link to={PLATFORM_ADMIN_PATHS.COURSES} className="pa-quick-card">
          <BookOpen size={16} style={{ color: 'var(--pa-success)' }} />
          <span>View Courses</span>
        </Link>
        <Link to={PLATFORM_ADMIN_PATHS.SUBSCRIPTIONS} className="pa-quick-card">
          <CreditCard size={16} style={{ color: 'var(--pa-warning)' }} />
          <span>Manage Subscriptions</span>
        </Link>
        <Link to={PLATFORM_ADMIN_PATHS.ANALYTICS} className="pa-quick-card">
          <BarChart3 size={16} style={{ color: 'var(--pa-primary)' }} />
          <span>View Analytics</span>
        </Link>
        <Link to={PLATFORM_ADMIN_PATHS.AUDIT_LOGS} className="pa-quick-card">
          <ShieldCheck size={16} style={{ color: 'var(--pa-primary)' }} />
          <span>Review Audit Logs</span>
        </Link>
      </div>

      {/* C. 2-Column Analytics Workspace */}
      <div className="pa-grid-2">
        <ChartCard title="Organization Growth" subtitle="Monthly tenant registrations">
          <AreaLineChart data={(charts.organizationGrowth || []).slice(sliceCount)} />
        </ChartCard>
        <ChartCard title="User Growth" subtitle="Total platform user registrations over time">
          <AreaLineChart data={(charts.userGrowth || []).slice(sliceCount)} />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Revenue Trends" subtitle="Monthly recurring revenue (USD)">
          <AreaLineChart data={(charts.revenueTrends || []).slice(sliceCount)} valuePrefix="$" />
        </ChartCard>
        <ChartCard title="Organization Activity" subtitle="Top organizations by active user count">
          <HorizontalBarChart
            data={(charts.organizationActivity || []).map((o) => ({ label: o.label, value: o.users }))}
            valueSuffix=" users"
          />
        </ChartCard>
      </div>

      <div className="pa-grid-2">
        <ChartCard title="Subscription Distribution" subtitle="Organizations by active plan">
          <DonutChart data={charts.subscriptionDistribution || []} />
        </ChartCard>
        <ChartCard title="User & Course Distribution" subtitle="Platform-wide role and course breakdown">
          <BarChart data={[...(charts.userDistribution || []), ...(charts.courseDistribution || [])]} />
        </ChartCard>
      </div>

      {/* D. Top Performing Organizations Table */}
      <div className="pa-card" style={{ marginBottom: 20 }}>
        <div className="pa-card-header">
          <div>
            <h3 className="pa-section-title">Top Performing Organizations</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
              Search, sort, and inspect tenant health across the platform
            </p>
          </div>
          <Link to={PLATFORM_ADMIN_PATHS.ORGANIZATIONS} className="pa-btn pa-btn-secondary pa-btn-sm">
            All Organizations <ArrowRight size={13} />
          </Link>
        </div>

        <div className="pa-filter-bar">
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 180 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--pa-text-muted)' }} />
            <input
              className="pa-input"
              style={{ width: '100%', paddingLeft: 32, height: 34 }}
              value={orgSearch}
              onChange={(e) => { setOrgSearch(e.target.value); setPage(1); }}
              placeholder="Filter organizations..."
            />
          </div>
          <select
            className="pa-select"
            style={{ height: 34 }}
            value={orgStatus}
            onChange={(e) => { setOrgStatus(e.target.value); setPage(1); }}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Organization <ArrowUpDown size={11} /></span>
                </th>
                <th>Organization ID</th>
                <th onClick={() => toggleSort('totalUsers')} style={{ cursor: 'pointer' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Total Users <ArrowUpDown size={11} /></span>
                </th>
                <th onClick={() => toggleSort('totalCourses')} style={{ cursor: 'pointer' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Active Courses <ArrowUpDown size={11} /></span>
                </th>
                <th>Subscription</th>
                <th>Status</th>
                <th>Last Activity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedOrgs.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: 24, color: 'var(--pa-text-muted)' }}>No organizations match your filters.</td></tr>
              ) : (
                paginatedOrgs.map((org) => (
                  <tr key={org.id}>
                    <td>
                      <Link to={`/platform-admin/organizations/${org.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                        {org.name}
                      </Link>
                    </td>
                    <td className="pa-mono">{org.orgCode}</td>
                    <td className="pa-tabular" style={{ fontWeight: 600 }}>{org.totalUsers}</td>
                    <td className="pa-tabular" style={{ fontWeight: 600 }}>{org.totalCourses}</td>
                    <td><span className="pa-badge pa-badge-primary">{org.planName}</span></td>
                    <td><StatusBadge value={org.status} /></td>
                    <td>{new Date(org.updatedAt || org.createdAt).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/platform-admin/organizations/${org.id}`} className="pa-btn pa-btn-secondary pa-btn-sm">
                        <Eye size={13} /> View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={pageSize} total={filteredOrgs.length} onPageChange={setPage} />
      </div>

      {/* E. Recent Platform Activity & Alerts */}
      <div className="pa-grid-2">
        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Recent Platform Activity</h3>
            <Link to={PLATFORM_ADMIN_PATHS.AUDIT_LOGS} className="pa-btn pa-btn-secondary pa-btn-sm">
              Audit Logs <ArrowRight size={13} />
            </Link>
          </div>
          <div className="pa-timeline">
            {data.recentActivities.map((act) => (
              <div key={act.id} className="pa-timeline-item">
                <div className="pa-timeline-node">
                  <ShieldCheck size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--pa-text-primary)' }}>
                    {act.description}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--pa-text-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>{act.actorName}</span>
                    <span>•</span>
                    <span>{act.organizationName || 'Global Platform'}</span>
                    <span>•</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={11} /> {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <StatusBadge value={act.result} />
              </div>
            ))}
          </div>
        </div>

        <div className="pa-card">
          <div className="pa-card-header">
            <h3 className="pa-section-title">Approvals & Subscription Alerts</h3>
            <Link to={PLATFORM_ADMIN_PATHS.SUBSCRIPTIONS} className="pa-btn pa-btn-secondary pa-btn-sm">
              Manage <ArrowRight size={13} />
            </Link>
          </div>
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
                  borderRadius: 10,
                  background: 'var(--pa-primary-soft)',
                  border: '1px solid var(--pa-border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>{org.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>Pending approval • {org.contactPerson}</div>
                </div>
                <button type="button" className="pa-btn pa-btn-primary pa-btn-sm" onClick={() => handleApproveOrg(org)}>
                  Approve
                </button>
              </div>
            ))}

            {data.expiringSubscriptions.map((sub) => (
              <div
                key={sub.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--pa-warning-soft)',
                  border: '1px solid var(--pa-border)',
                  fontSize: 13,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--pa-text-primary)', fontWeight: 600 }}>
                  <AlertTriangle size={15} style={{ color: 'var(--pa-warning)' }} />
                  {sub.organizationName} ({sub.planName})
                </span>
                <span style={{ fontSize: 12, color: 'var(--pa-warning)', fontWeight: 700 }}>
                  Expires {new Date(sub.expiryDate).toLocaleDateString()}
                </span>
              </div>
            ))}

            {data.pendingApprovals.length === 0 && data.expiringSubscriptions.length === 0 && (
              <p style={{ margin: 0, color: 'var(--pa-text-muted)' }}>No pending approvals or expiring subscriptions.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
