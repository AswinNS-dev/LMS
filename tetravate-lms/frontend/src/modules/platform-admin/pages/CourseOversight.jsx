import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Flag, Archive, CheckCircle2, BookOpen } from 'lucide-react';
import { platformAdminApi } from '../services/platformAdminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Modal } from '../components/common/Modal';

export function CourseOversight({ showToast }) {
  const [courses, setCourses] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [flagModal, setFlagModal] = useState({ open: false, course: null, reason: '' });
  const [archiveConfirm, setArchiveConfirm] = useState({ open: false, course: null });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const [cRes, oRes] = await Promise.all([
      platformAdminApi.listCourses(),
      platformAdminApi.listOrganizations(),
    ]);
    if (cRes.success) setCourses(cRes.data.items || []);
    else showToast(cRes.message || 'Failed to load courses', 'error');
    if (oRes.success) setOrganizations(oRes.data.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(courses.map((c) => c.category).filter(Boolean))),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (q) {
        const hit =
          c.title.toLowerCase().includes(q) ||
          (c.courseCode || '').toLowerCase().includes(q) ||
          (c.instructorName || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (orgFilter && c.organizationId !== orgFilter) return false;
      if (catFilter && c.category !== catFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      return true;
    });
  }, [courses, search, orgFilter, catFilter, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleFlagSubmit = async (e) => {
    e.preventDefault();
    if (!flagModal.course) return;
    setSubmitting(true);
    const res = await platformAdminApi.flagCourse(flagModal.course.id, {
      isFlagged: true,
      flagReason: flagModal.reason || 'Flagged for platform compliance review',
    });
    setSubmitting(false);
    if (res.success) {
      showToast('Course flagged for review', 'success');
      setFlagModal({ open: false, course: null, reason: '' });
      loadData();
    } else {
      showToast(res.message || 'Failed to flag course', 'error');
    }
  };

  const handleClearFlag = async (course) => {
    const res = await platformAdminApi.flagCourse(course.id, { isFlagged: false, flagReason: null });
    if (res.success) {
      showToast('Course flag cleared', 'success');
      loadData();
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveConfirm.course) return;
    setSubmitting(true);
    const res = await platformAdminApi.updateCourseStatus(archiveConfirm.course.id, 'ARCHIVED');
    setSubmitting(false);
    if (res.success) {
      showToast(`Archived "${archiveConfirm.course.title}"`, 'success');
      setArchiveConfirm({ open: false, course: null });
      loadData();
    } else {
      showToast(res.message || 'Failed to archive course', 'error');
    }
  };

  return (
    <div>
      <div className="pa-page-header">
        <div>
          <h1 className="pa-page-title">Course Oversight</h1>
          <p className="pa-page-subtitle">
            Monitor courses published across all tenant organizations, track enrollments, and flag compliance issues.
          </p>
        </div>
      </div>

      <div className="pa-kpi-grid-4">
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Total Courses</span>
          <div className="pa-kpi-value">{courses.length}</div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Published Courses</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-success)' }}>
            {courses.filter((c) => c.status === 'PUBLISHED').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Draft Courses</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-warning)' }}>
            {courses.filter((c) => c.status === 'DRAFT').length}
          </div>
        </div>
        <div className="pa-kpi-card">
          <span className="pa-kpi-label">Archived Courses</span>
          <div className="pa-kpi-value" style={{ color: 'var(--pa-text-muted)' }}>
            {courses.filter((c) => c.status === 'ARCHIVED').length}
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
              placeholder="Search course title, code, or instructor..."
            />
          </div>

          <select className="pa-select" value={orgFilter} onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}>
            <option value="">All Organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>

          <select className="pa-select" value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select className="pa-select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div className="pa-table-wrap">
          <table className="pa-table">
            <thead>
              <tr>
                <th>Course</th>
                <th>Code</th>
                <th>Organization</th>
                <th>Instructor</th>
                <th>Category</th>
                <th>Enrollments</th>
                <th>Created</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32 }}>Loading courses...</td></tr>
              ) : paginated.length === 0 ? (
                <tr><td colSpan="9" style={{ textAlign: 'center', padding: 32, color: 'var(--pa-text-muted)' }}>No courses match the selected filters.</td></tr>
              ) : (
                paginated.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--pa-primary-soft)', color: 'var(--pa-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <BookOpen size={16} />
                        </div>
                        <div>
                          <Link to={`/platform-admin/courses/${c.id}`} style={{ fontWeight: 600, color: 'var(--pa-text-primary)', textDecoration: 'none' }}>
                            {c.title}
                          </Link>
                          {c.isFlagged && (
                            <div style={{ fontSize: 11.5, color: 'var(--pa-warning)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Flag size={11} /> Flagged for review
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="pa-mono">{c.courseCode}</td>
                    <td>
                      <Link to={`/platform-admin/organizations/${c.organizationId}`} style={{ color: 'var(--pa-primary)', textDecoration: 'none' }}>
                        {c.organizationName}
                      </Link>
                    </td>
                    <td>{c.instructorName}</td>
                    <td>{c.category}</td>
                    <td style={{ fontWeight: 600 }}>{c.enrollmentCount}</td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td><StatusBadge value={c.status} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Link to={`/platform-admin/courses/${c.id}`} className="pa-icon-btn" style={{ width: 30, height: 30 }} title="View Course Details">
                          <Eye size={14} />
                        </Link>
                        {c.isFlagged ? (
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-success)' }} title="Clear Flag" onClick={() => handleClearFlag(c)}>
                            <CheckCircle2 size={14} />
                          </button>
                        ) : (
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-warning)' }} title="Flag for Review" onClick={() => setFlagModal({ open: true, course: c, reason: '' })}>
                            <Flag size={14} />
                          </button>
                        )}
                        {c.status !== 'ARCHIVED' && (
                          <button type="button" className="pa-icon-btn" style={{ width: 30, height: 30, color: 'var(--pa-error)' }} title="Archive Course" onClick={() => setArchiveConfirm({ open: true, course: c })}>
                            <Archive size={14} />
                          </button>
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

      <Modal
        open={flagModal.open}
        title={`Flag Course — ${flagModal.course?.title || ''}`}
        onClose={() => setFlagModal({ open: false, course: null, reason: '' })}
        maxWidth={480}
        footer={
          <>
            <button type="button" className="pa-btn pa-btn-secondary" onClick={() => setFlagModal({ open: false, course: null, reason: '' })}>Cancel</button>
            <button type="submit" form="pa-flag-form" className="pa-btn pa-btn-primary" disabled={submitting}>
              {submitting ? 'Flagging...' : 'Submit Flag'}
            </button>
          </>
        }
      >
        <form id="pa-flag-form" onSubmit={handleFlagSubmit}>
          <div className="pa-form-group">
            <label className="pa-form-label">Review Reason</label>
            <textarea
              className="pa-textarea"
              value={flagModal.reason}
              onChange={(e) => setFlagModal({ ...flagModal, reason: e.target.value })}
              placeholder="Describe the compliance, quality, or policy concern..."
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={archiveConfirm.open}
        title="Archive Course"
        message={`Archive "${archiveConfirm.course?.title}"? Learners will no longer be able to enroll in this course.`}
        confirmLabel="Archive Course"
        variant="danger"
        loading={submitting}
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveConfirm({ open: false, course: null })}
      />
    </div>
  );
}
