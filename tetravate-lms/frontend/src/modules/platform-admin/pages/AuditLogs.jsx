import React, { useEffect, useState, useMemo } from 'react';
import { Search, Download, Eye, ShieldCheck } from 'lucide-react';
import { platformAdminApi, exportToCsv } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { Modal } from '../components/common/Modal';

export function AuditLogs({ showToast }) {
  const [logs, setLogs] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [lRes, oRes] = await Promise.all([
        platformAdminApi.listAuditLogs(),
        platformAdminApi.listOrganizations(),
      ]);
      if (lRes.success) setLogs(lRes.data.items || []);
      else showToast(lRes.message || 'Failed to load audit logs', 'error');
      if (oRes.success) setOrganizations(oRes.data.items || []);
      setLoading(false);
    };
    load();
  }, []);

  const actions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action).filter(Boolean))),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (q) {
        const hit =
          (l.actorName || '').toLowerCase().includes(q) ||
          (l.description || '').toLowerCase().includes(q) ||
          (l.action || '').toLowerCase().includes(q) ||
          (l.id || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (orgFilter && l.organizationId !== orgFilter) return false;
      if (actionFilter && l.action !== actionFilter) return false;
      if (dateFilter && new Date(l.createdAt).toISOString().slice(0, 10) < dateFilter) return false;
      return true;
    });
  }, [logs, search, orgFilter, actionFilter, dateFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = () => {
    exportToCsv('tetravate-audit-logs.csv', filtered, [
      { label: 'Activity ID', key: 'id' },
      { label: 'User', key: 'actorName' },
      { label: 'Role', key: 'actorRole' },
      { label: 'Organization', key: 'organizationName' },
      { label: 'Action', key: 'action' },
      { label: 'Description', key: 'description' },
      { label: 'IP Address', key: 'ipAddress' },
      { label: 'Result', key: 'result' },
      { label: 'Date & Time', accessor: (r) => new Date(r.createdAt).toISOString() },
    ]);
    showToast(`Exported ${filtered.length} audit records`, 'info');
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Activity & Audit Logs</h1>
          <p className="pa-page-subtitle">
            Immutable security and administrative event trail across all platform tenants.
          </p>
        </div>
        <div className="pa-page-actions">
          <span className="pa-badge pa-badge-neutral">
            <ShieldCheck size={13} /> Read-Only Immutable Ledger
          </span>
          <button type="button" className="pa-btn pa-btn-secondary" onClick={handleExport}>
            <Download size={15} /> Export Audit Records
          </button>
        </div>
      </div>

      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Audit Events</span>
          <div className="pa-kpi-value">{logs.length}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Successful Actions</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>
            {logs.filter((l) => l.result === 'SUCCESS').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Warnings</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-warning)' }}>
            {logs.filter((l) => l.result === 'WARNING').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Failures</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-error)' }}>
            {logs.filter((l) => l.result === 'FAILURE').length}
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
              placeholder="Search user, action, description, or ID..."
            />
          </div>

          <select className="pa-select" value={orgFilter} onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}>
            <option value="">All Organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>

          <select className="pa-select" value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}>
            <option value="">All Actions</option>
            {actions.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>

          <input
            type="date"
            className="pa-input"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
            aria-label="Filter from date"
          />
        </div>

        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th>Activity ID</th>
                <th>User</th>
                <th>Role</th>
                <th>Organization</th>
                <th>Action</th>
                <th>Description</th>
                <th>Date & Time</th>
                <th>IP Address</th>
                <th>Result</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 32 }}>Loading audit logs...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan="10" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No audit events match the selected filters.</td></tr>
              ) : (
                paginated.map((l) => (
                  <tr key={l.id}>
                    <td className="pa-mono">{l.id.slice(0, 10)}</td>
                    <td style={{ fontWeight: 600, color: 'var(--pa-text-primary)' }}>{l.actorName}</td>
                    <td><StatusBadge value={l.actorRole} /></td>
                    <td>{l.organizationName || 'Global'}</td>
                    <td className="pa-mono">{l.action}</td>
                    <td style={{ maxWidth: 280 }}>{l.description}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="pa-mono">{l.ipAddress || '—'}</td>
                    <td><StatusBadge value={l.result} /></td>
                    <td>
                      <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30 }} title="View Activity Details" onClick={() => setSelectedLog(l)}>
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
      </div>

      <Modal
        open={Boolean(selectedLog)}
        title={`Audit Event — ${selectedLog?.id || ''}`}
        onClose={() => setSelectedLog(null)}
        maxWidth={540}
        footer={
          <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setSelectedLog(null)}>Close</button>
        }
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
            <div><strong>Actor:</strong> {selectedLog.actorName} ({selectedLog.actorRole})</div>
            <div><strong>Organization:</strong> {selectedLog.organizationName || 'Global Platform'}</div>
            <div><strong>Action:</strong> <span className="pa-mono">{selectedLog.action}</span></div>
            <div><strong>Entity:</strong> {selectedLog.entityType} ({selectedLog.entityId || 'N/A'})</div>
            <div><strong>Timestamp:</strong> {new Date(selectedLog.createdAt).toLocaleString()}</div>
            <div><strong>IP Address:</strong> <span className="pa-mono">{selectedLog.ipAddress || '—'}</span></div>
            <div><strong>Result:</strong> <StatusBadge value={selectedLog.result} /></div>
            <div style={{ padding: 12, borderRadius: 8, background: 'var(--pa-subtle)', border: '1px solid var(--pa-border)', marginTop: 6 }}>
              {selectedLog.description}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
