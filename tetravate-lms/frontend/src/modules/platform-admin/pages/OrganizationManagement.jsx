import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Eye,
  Edit3,
  CheckCircle,
  PauseCircle,
  Ban,
  Trash2,
  ArrowUpDown,
  LayoutGrid,
  List,
} from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { OrganizationFormModal } from '../components/organizations/OrganizationFormModal';

export function OrganizationManagement({ showToast }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [organizations, setOrganizations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('table');
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(searchParams.get('create') === '1');
  const [formMode, setFormMode] = useState('create');
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [confirmState, setConfirmState] = useState({ open: false, org: null, action: null });

  const loadData = async () => {
    setLoading(true);
    const [orgRes, planRes] = await Promise.all([
      platformAdminApi.listOrganizations(),
      platformAdminApi.listPlans(),
    ]);
    if (orgRes.success) setOrganizations(orgRes.data.items || []);
    else showToast(orgRes.message || 'Failed to load organizations', 'error');

    if (planRes.success) setPlans(planRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setFormMode('create');
      setSelectedOrg(null);
      setFormOpen(true);
    }
    if (searchParams.get('q')) {
      setSearch(searchParams.get('q'));
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organizations
      .filter((o) => {
        if (q) {
          const hit =
            o.name.toLowerCase().includes(q) ||
            (o.orgCode || '').toLowerCase().includes(q) ||
            (o.contactPerson || '').toLowerCase().includes(q) ||
            (o.contactEmail || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter && o.status !== statusFilter) return false;
        if (planFilter && o.subscriptionPlanId !== planFilter) return false;
        if (dateFilter) {
          const created = new Date(o.createdAt).toISOString().slice(0, 10);
          if (created < dateFilter) return false;
        }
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
  }, [organizations, search, statusFilter, planFilter, dateFilter, sortBy, sortDir]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleFormSubmit = async (form) => {
    setSubmitting(true);
    const res =
      formMode === 'edit' && selectedOrg
        ? await platformAdminApi.updateOrganization(selectedOrg.id, form)
        : await platformAdminApi.createOrganization(form);
    setSubmitting(false);

    if (res.success) {
      showToast(
        formMode === 'edit' ? 'Organization updated successfully' : 'Organization created successfully',
        'success'
      );
      setFormOpen(false);
      if (searchParams.get('create')) {
        searchParams.delete('create');
        setSearchParams(searchParams, { replace: true });
      }
      loadData();
    } else {
      showToast(res.message || 'Operation failed', 'error');
    }
  };

  const handleConfirmAction = async () => {
    const { org, action } = confirmState;
    if (!org) return;
    setSubmitting(true);
    const res =
      action === 'DELETE'
        ? await platformAdminApi.deleteOrganization(org.id)
        : await platformAdminApi.updateOrganizationStatus(org.id, action);
    setSubmitting(false);

    if (res.success) {
      showToast(
        action === 'DELETE'
          ? `Deleted ${org.name}`
          : `Updated ${org.name} status to ${action}`,
        'success'
      );
      setConfirmState({ open: false, org: null, action: null });
      loadData();
    } else {
      showToast(res.message || 'Failed to perform action', 'error');
    }
  };

  const handleExport = () => {
    exportToCsv('tetravate-organizations.csv', filtered, [
      { label: 'Organization ID', key: 'orgCode' },
      { label: 'Organization Name', key: 'name' },
      { label: 'Contact Person', key: 'contactPerson' },
      { label: 'Email', key: 'contactEmail' },
      { label: 'Plan', key: 'planName' },
      { label: 'Total Users', key: 'totalUsers' },
      { label: 'Total Courses', key: 'totalCourses' },
      { label: 'Registration Date', accessor: (r) => new Date(r.createdAt).toLocaleDateString() },
      { label: 'Status', key: 'status' },
    ]);
    showToast(`Exported ${filtered.length} organization records`, 'info');
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Organization Management</h1>
          <p className="pa-page-subtitle">
            Onboard, configure, and govern tenant organizations across the TETRAVATE LMS platform.
          </p>
        </div>
        <div className="pa-page-actions">
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleExport}>
            <Download size={15} /> Export CSV
          </button>
          <button
            type="button"
            className="pa-btn pa-btn-primary"
            onClick={() => {
              setFormMode('create');
              setSelectedOrg(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Add Organization
          </button>
        </div>
      </div>

      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Organizations</span>
          <div className="pa-kpi-value">{organizations.length}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Active Tenants</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>
            {organizations.filter((o) => o.status === 'ACTIVE').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Pending Approval</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-warning)' }}>
            {organizations.filter((o) => o.status === 'PENDING').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Suspended / Inactive</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-error)' }}>
            {organizations.filter((o) => o.status === 'SUSPENDED' || o.status === 'INACTIVE').length}
          </div>
        </div>
      </div>

      <div className="pa-card">
        <div className="pa-filter-bar">
          <div style={{ position: 'relative', flex: '1 1 240px', minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--pa-text-muted)' }} />
            <input
              className="pa-input"
              style={{ width: '100%', paddingLeft: 32 }}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, ID, contact person, or email..."
            />
          </div>

          <select
            className="pa-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <select
            className="pa-select"
            value={planFilter}
            onChange={(e) => { setPlanFilter(e.target.value); setPage(1); }}
            aria-label="Filter by subscription plan"
          >
            <option value="">All Plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <input
            type="date"
            className="pa-input"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
            title="Registered on or after"
            aria-label="Filter by registration date"
          />

          <div className="pa-view-toggle" role="group" aria-label="View mode">
            <button type="button" className={viewMode === 'table' ? 'active' : ''} onClick={() => setViewMode('table')}>
              <List size={14} /> Table
            </button>
            <button type="button" className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')}>
              <LayoutGrid size={14} /> Grid
            </button>
          </div>
        </div>

        {viewMode === 'grid' ? (
          <div className="pa-grid-3" style={{ marginBottom: 8 }}>
            {loading ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>Loading organizations...</div>
            ) : paginated.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No organizations match the selected filters.</div>
            ) : (
              paginated.map((org) => (
                <div key={org.id} className="pa-entity-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--pa-primary-soft)', color: 'var(--pa-primary)', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {org.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <Link to={`/platform-admin/organizations/${org.id}`} style={{ fontWeight: 700, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                          {org.name}
                        </Link>
                        <div className="pa-mono" style={{ color: 'var(--pa-text-muted)' }}>{org.orgCode}</div>
                      </div>
                    </div>
                    <StatusBadge value={org.status} />
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--pa-text-muted)' }}>
                    Admin: <strong style={{ color: 'var(--pa-text-body)' }}>{org.contactPerson || '—'}</strong> • {org.planName}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, paddingTop: 10, borderTop: '1px solid var(--pa-border)' }}>
                    <span><strong>{org.totalUsers}</strong> Users</span>
                    <span><strong>{org.totalCourses}</strong> Courses</span>
                    <Link to={`/platform-admin/organizations/${org.id}`} className="pa-btn pa-btn-secondary pa-btn-sm">
                      View Details
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Organization <ArrowUpDown size={12} /></span>
                </th>
                <th>Org ID</th>
                <th>Contact Person</th>
                <th>Email</th>
                <th>Plan</th>
                <th onClick={() => toggleSort('totalUsers')} style={{ cursor: 'pointer' }}>Users</th>
                <th onClick={() => toggleSort('totalCourses')} style={{ cursor: 'pointer' }}>Courses</th>
                <th onClick={() => toggleSort('createdAt')} style={{ cursor: 'pointer' }}>Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>Loading organizations...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No organizations match the selected filters.</td></tr>
              ) : (
                paginated.map((org) => (
                  <tr key={org.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            background: 'var(--pa-primary-soft)',
                            color: 'var(--pa-primary)',
                            fontWeight: 700,
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {org.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <Link
                            to={`/platform-admin/organizations/${org.id}`}
                            style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}
                          >
                            {org.name}
                          </Link>
                          <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{org.city ? `${org.city}, ${org.country}` : org.domain}</div>
                        </div>
                      </div>
                    </td>
                    <td className="pa-mono">{org.orgCode}</td>
                    <td>{org.contactPerson || '—'}</td>
                    <td>{org.contactEmail || '—'}</td>
                    <td><span className="pa-badge pa-badge-primary">{org.planName}</span></td>
                    <td style={{ fontWeight: 600 }}>{org.totalUsers}</td>
                    <td style={{ fontWeight: 600 }}>{org.totalCourses}</td>
                    <td>{new Date(org.createdAt).toLocaleDateString()}</td>
                    <td><StatusBadge value={org.status} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Link
                          to={`/platform-admin/organizations/${org.id}`}
                          className="pa-icon-btn"
                          style={{ width: 30, height: 30 }}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </Link>
                        <button
                          type="button"
                          className="pa-icon-btn"
                          style={{ width: 30, height: 30 }}
                          title="Edit Organization"
                          onClick={() => {
                            setFormMode('edit');
                            setSelectedOrg(org);
                            setFormOpen(true);
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                        {org.status !== 'ACTIVE' && (
                          <button
                            type="button"
                            className="pa-icon-btn"
                            style={{ width: 30, height: 30, color: 'var(--pa-success)' }}
                            title="Activate"
                            onClick={() => setConfirmState({ open: true, org, action: 'ACTIVE' })}
                          >
                            <CheckCircle size={14} />
                          </button>
                        )}
                        {org.status === 'ACTIVE' && (
                          <button
                            type="button"
                            className="pa-icon-btn"
                            style={{ width: 30, height: 30, color: 'var(--pa-warning)' }}
                            title="Suspend"
                            onClick={() => setConfirmState({ open: true, org, action: 'SUSPENDED' })}
                          >
                            <PauseCircle size={14} />
                          </button>
                        )}
                        {org.status !== 'INACTIVE' && (
                          <button
                            type="button"
                            className="pa-icon-btn"
                            style={{ width: 30, height: 30, color: 'var(--pa-text-muted)' }}
                            title="Deactivate"
                            onClick={() => setConfirmState({ open: true, org, action: 'INACTIVE' })}
                          >
                            <Ban size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="pa-icon-btn"
                          style={{ width: 30, height: 30, color: 'var(--pa-error)' }}
                          title="Delete Organization"
                          onClick={() => setConfirmState({ open: true, org, action: 'DELETE' })}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}

        <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
      </div>

      <OrganizationFormModal
        open={formOpen}
        mode={formMode}
        initialData={selectedOrg}
        plans={plans}
        submitting={submitting}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.action === 'DELETE' ? 'Delete Organization' : 'Update Organization Status'}
        message={
          confirmState.action === 'DELETE'
            ? `Are you sure you want to permanently delete "${confirmState.org?.name}"? Associated tenant records and enrollments will be removed.`
            : `Change "${confirmState.org?.name}" status to ${confirmState.action}?`
        }
        confirmLabel={confirmState.action === 'DELETE' ? 'Delete Permanently' : `Confirm ${confirmState.action}`}
        variant={confirmState.action === 'ACTIVE' ? 'primary' : 'danger'}
        loading={submitting}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, org: null, action: null })}
      />
    </div>
  );
}
