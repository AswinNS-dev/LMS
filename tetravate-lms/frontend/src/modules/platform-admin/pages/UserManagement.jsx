import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Download,
  Eye,
  Edit3,
  CheckCircle,
  PauseCircle,
  Ban,
  KeyRound,
  ArrowUpDown,
  Plus,
} from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { UserFormModal } from '../components/users/UserFormModal';
import { ResetPasswordModal } from '../components/users/ResetPasswordModal';

export function UserManagement({ showToast }) {
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [resetUser, setResetUser] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmState, setConfirmState] = useState({ open: false, user: null, status: null });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [uRes, oRes] = await Promise.all([
      platformAdminApi.listUsers(),
      platformAdminApi.listOrganizations(),
    ]);
    if (uRes.success) setUsers(uRes.data.items || []);
    else showToast(uRes.message || 'Failed to load users', 'error');
    if (oRes.success) setOrganizations(oRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (q) {
          const hit =
            `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (orgFilter && u.organizationId !== orgFilter) return false;
        if (roleFilter && u.role !== roleFilter) return false;
        if (statusFilter && u.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const av = sortBy === 'name' ? `${a.firstName} ${a.lastName}` : a[sortBy] ?? '';
        const bv = sortBy === 'name' ? `${b.firstName} ${b.lastName}` : b[sortBy] ?? '';
        const cmp = String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [users, search, orgFilter, roleFilter, statusFilter, sortBy, sortDir]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleEditSave = async (form) => {
    setSubmitting(true);
    const res = createOpen
      ? await platformAdminApi.createUser(form)
      : await platformAdminApi.updateUser(editUser.id, form);
    setSubmitting(false);
    if (res.success) {
      showToast(createOpen ? 'User created successfully' : 'User updated successfully', 'success');
      setCreateOpen(false);
      setEditUser(null);
      loadData();
    } else {
      showToast(res.message || 'Operation failed', 'error');
    }
  };

  const handleBulkStatus = async (status) => {
    if (!selectedIds.length) return;
    setSubmitting(true);
    const res = await platformAdminApi.bulkUpdateUserStatus(selectedIds, status);
    setSubmitting(false);
    if (res.success) {
      showToast(res.message || `Updated ${selectedIds.length} user(s) to ${status}`, 'success');
      setSelectedIds([]);
      loadData();
    } else {
      showToast(res.message || 'Bulk action failed', 'error');
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllPage = () => {
    const pageIds = paginated.map((u) => u.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleStatusConfirm = async () => {
    if (!confirmState.user) return;
    setSubmitting(true);
    const res = await platformAdminApi.updateUserStatus(confirmState.user.id, confirmState.status);
    setSubmitting(false);
    if (res.success) {
      showToast(`User status updated to ${confirmState.status}`, 'success');
      setConfirmState({ open: false, user: null, status: null });
      loadData();
    } else {
      showToast(res.message || 'Failed to update status', 'error');
    }
  };

  const handlePasswordReset = async (newPassword) => {
    if (!resetUser) return;
    setSubmitting(true);
    const res = await platformAdminApi.resetUserPassword(resetUser.id, newPassword);
    setSubmitting(false);
    if (res.success) {
      showToast(`Password reset completed for ${resetUser.email}`, 'success');
      setResetUser(null);
    } else {
      showToast(res.message || 'Password reset failed', 'error');
    }
  };

  const handleExport = () => {
    exportToCsv('tetravate-users.csv', filtered, [
      { label: 'User ID', key: 'id' },
      { label: 'Full Name', accessor: (u) => `${u.firstName} ${u.lastName}` },
      { label: 'Email', key: 'email' },
      { label: 'Organization', key: 'organizationName' },
      { label: 'Role', key: 'role' },
      { label: 'Registration Date', accessor: (u) => new Date(u.createdAt).toLocaleDateString() },
      { label: 'Status', key: 'status' },
    ]);
    showToast(`Exported ${filtered.length} user records`, 'info');
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">User Management</h1>
          <p className="pa-page-subtitle">
            Oversee user accounts, role assignments, and account security across all tenant organizations.
          </p>
        </div>
        <div className="pa-page-actions">
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleExport}>
            <Download size={15} /> Export Users
          </button>
          <button type="button" className="pa-btn pa-btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} /> Add User
          </button>
        </div>
      </div>

      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Users</span>
          <div className="pa-kpi-value">{users.length}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Active Users</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>
            {users.filter((u) => u.status === 'ACTIVE').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Inactive / Suspended</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-error)' }}>
            {users.filter((u) => u.status !== 'ACTIVE').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Org Admins & Instructors</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-primary)' }}>
            {users.filter((u) => u.role === 'ORG_ADMIN' || u.role === 'INSTRUCTOR').length}
          </div>
        </div>
      </div>

      <div className="pa-card">
        <div className="pa-filter-bar">
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--pa-text-muted)' }} />
            <input
              className="pa-input"
              style={{ width: '100%', paddingLeft: 32 }}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search name, email, or user ID..."
            />
          </div>

          <select className="pa-select" value={orgFilter} onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}>
            <option value="">All Organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>

          <select className="pa-select" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
            <option value="">All Roles</option>
            <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
            <option value="ORG_ADMIN">ORG_ADMIN</option>
            <option value="INSTRUCTOR">INSTRUCTOR</option>
            <option value="LEARNER">LEARNER</option>
          </select>

          <select className="pa-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 10, background: 'var(--pa-primary-soft)', border: '1px solid var(--pa-primary)', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontWeight: 600, color: 'var(--pa-primary)' }}>{selectedIds.length} user(s) selected</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="pa-btn pa-btn-primary pa-btn-sm" disabled={submitting} onClick={() => handleBulkStatus('ACTIVE')}>
                Bulk Activate
              </button>
              <button type="button" className="pa-btn pa-btn-danger pa-btn-sm" disabled={submitting} onClick={() => handleBulkStatus('INACTIVE')}>
                Bulk Deactivate
              </button>
              <button type="button" className="pa-btn pa-btn-secondary pa-btn-sm" onClick={() => setSelectedIds([])}>
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={paginated.length > 0 && paginated.every((u) => selectedIds.includes(u.id))}
                    onChange={toggleSelectAllPage}
                    aria-label="Select all users on page"
                  />
                </th>
                <th onClick={() => toggleSort('name')} style={{ cursor: 'pointer' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>User <ArrowUpDown size={12} /></span>
                </th>
                <th>User ID</th>
                <th>Organization</th>
                <th>Role</th>
                <th onClick={() => toggleSort('createdAt')} style={{ cursor: 'pointer' }}>Registered</th>
                <th>Last Active</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>Loading users...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No users match the selected filters.</td></tr>
              ) : (
                paginated.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(u.id)}
                        onChange={() => toggleSelect(u.id)}
                        aria-label={`Select ${u.email}`}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: 'var(--pa-primary-soft)',
                            color: 'var(--pa-primary)',
                            fontWeight: 700,
                            fontSize: 12,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {u.firstName?.[0]}{u.lastName?.[0]}
                        </div>
                        <div>
                          <Link to={`/platform-admin/users/${u.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                            {u.firstName} {u.lastName}
                          </Link>
                          <div style={{ fontSize: 12, color: 'var(--pa-text-muted)' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="pa-mono">{u.id.slice(0, 10)}</td>
                    <td>{u.organizationName || 'Global'}</td>
                    <td><StatusBadge value={u.role} /></td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>{u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString() : '—'}</td>
                    <td><StatusBadge value={u.status} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Link to={`/platform-admin/users/${u.id}`} className="pa-icon-btn" style={{ width: 30, height: 30 }} title="View Profile">
                          <Eye size={14} />
                        </Link>
                        <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30 }} title="Edit User" onClick={() => setEditUser(u)}>
                          <Edit3 size={14} />
                        </button>
                        <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30 }} title="Reset Password" onClick={() => setResetUser(u)}>
                          <KeyRound size={14} />
                        </button>
                        {u.status !== 'ACTIVE' ? (
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-success)' }} title="Activate" onClick={() => setConfirmState({ open: true, user: u, status: 'ACTIVE' })}>
                            <CheckCircle size={14} />
                          </button>
                        ) : (
                          <>
                            <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-warning)' }} title="Suspend" onClick={() => setConfirmState({ open: true, user: u, status: 'SUSPENDED' })}>
                              <PauseCircle size={14} />
                            </button>
                            <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-error)' }} title="Deactivate" onClick={() => setConfirmState({ open: true, user: u, status: 'INACTIVE' })}>
                              <Ban size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
      </div>

      <UserFormModal
        open={createOpen || Boolean(editUser)}
        mode={createOpen ? 'create' : 'edit'}
        user={editUser}
        organizations={organizations}
        submitting={submitting}
        onClose={() => {
          setCreateOpen(false);
          setEditUser(null);
        }}
        onSubmit={handleEditSave}
      />

      <ResetPasswordModal
        open={Boolean(resetUser)}
        user={resetUser}
        submitting={submitting}
        onClose={() => setResetUser(null)}
        onSubmit={handlePasswordReset}
      />

      <ConfirmDialog
        open={confirmState.open}
        title="Confirm Account Status Change"
        message={`Change account status for ${confirmState.user?.firstName} ${confirmState.user?.lastName} to ${confirmState.status}?`}
        confirmLabel={`Set ${confirmState.status}`}
        variant={confirmState.status === 'ACTIVE' ? 'primary' : 'danger'}
        loading={submitting}
        onConfirm={handleStatusConfirm}
        onCancel={() => setConfirmState({ open: false, user: null, status: null })}
      />
    </div>
  );
}
