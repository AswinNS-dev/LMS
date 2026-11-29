import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  Calendar,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';
import { AssignmentFormModal } from '../components/assignments/AssignmentFormModal';

const controlStyle = {
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function MyAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [summary, setSummary] = useState({ totalAssignments: 0, publishedAssignments: 0, totalSubmissions: 0, pendingEvaluations: 0 });
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [dueFilter, setDueFilter] = useState('ALL');
  const [sort, setSort] = useState('created_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAssignments({ search, courseId, status, dueFilter, sort });
    if (res.success && res.data) {
      setAssignments(res.data.assignments || []);
      setSummary(res.data.summary || {});
      setCourses(res.data.courses || []);
    } else {
      setError(res.message || 'Failed to load assignments');
    }
    setLoading(false);
  }, [search, courseId, status, dueFilter, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (payload) => {
    const res = editingItem
      ? await instructorApi.updateAssignment(editingItem.id, payload)
      : await instructorApi.createAssignment(payload);
    if (res.success) {
      loadData();
    }
    return res;
  };

  const handleTogglePublish = async (item) => {
    setActionError('');
    const res = await instructorApi.toggleAssignmentPublish(item.id, !item.isPublished);
    if (!res.success) {
      setActionError(res.message || 'Failed to update publication status');
      return;
    }
    loadData();
  };

  const handleDeleteOrArchive = async (item) => {
    setActionError('');
    const res = await instructorApi.deleteOrArchiveAssignment(item.id);
    if (!res.success) {
      setActionError(res.message || 'Failed to delete assignment');
      return;
    }
    loadData();
  };

  const hasFilters = Boolean(search.trim()) || courseId !== 'ALL' || status !== 'ALL' || dueFilter !== 'ALL';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Action + Summary */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ fontSize: '13.5px', color: 'var(--color-text-muted)' }}>
          Create, publish, and manage assignments for your courses.
        </div>
        <button
          type="button"
          className="inst-btn-primary"
          onClick={() => {
            setEditingItem(null);
            setModalOpen(true);
          }}
        >
          <Plus size={15} /> Create Assignment
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Assignments</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, marginTop: '0.25rem' }}>
            {summary.totalAssignments || 0}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Published</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>
            {summary.publishedAssignments || 0}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Submissions</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
            {summary.totalSubmissions || 0}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Pending Evaluations</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '26px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>
            {summary.pendingEvaluations || 0}
          </div>
        </div>
      </div>

      {actionError && (
        <div className="inst-card" style={{ background: 'var(--color-error-soft)', color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} /> <span style={{ fontSize: '13.5px' }}>{actionError}</span>
        </div>
      )}

      {/* Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assignments..."
            style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }}
          />
        </div>

        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value)} style={controlStyle}>
          <option value="ALL">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select value={dueFilter} onChange={(e) => setDueFilter(e.target.value)} style={controlStyle}>
          <option value="ALL">All Due Dates</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="PAST_DUE">Past Due</option>
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)} style={controlStyle}>
          <option value="created_desc">Newest Created</option>
          <option value="created_asc">Oldest Created</option>
          <option value="due_asc">Due Soonest</option>
          <option value="due_desc">Due Latest</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            className="inst-btn-secondary"
            onClick={() => {
              setSearch('');
              setCourseId('ALL');
              setStatus('ALL');
              setDueFilter('ALL');
            }}
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>Unable to Load Assignments</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadData}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && assignments.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <FileText size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasFilters ? 'No assignments match your filters' : 'No assignments created yet'}
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)' }}>
            {hasFilters ? 'Try clearing filters.' : 'Create your first assignment to start collecting submissions.'}
          </p>
        </div>
      )}

      {!error && !loading && assignments.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {assignments.map((a) => (
            <div key={a.id} className="inst-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.9rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span className="inst-badge inst-badge-info">{a.courseTitle}</span>
                  <AssignmentStatusBadge status={a.status} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
                  {a.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--color-text-body)' }}>
                  {a.description || 'No description provided.'}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-muted)', paddingTop: '0.7rem', borderTop: '1px solid var(--color-border)', marginBottom: '0.75rem' }}>
                  <span>Max: <strong>{a.maxMarks}</strong></span>
                  <span>Submissions: <strong>{a.submissionCount}</strong> ({a.pendingCount} pending)</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Calendar size={13} /> Due: {new Date(a.dueDate).toLocaleString()}
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <Link to={`/instructor/assignments/${a.id}`} className="inst-btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                    Details <ArrowRight size={14} />
                  </Link>
                  <Link to={`/instructor/assignments/${a.id}/submissions`} className="inst-btn-secondary">
                    Submissions
                  </Link>
                  <button type="button" className="inst-icon-btn" onClick={() => handleTogglePublish(a)} title={a.isPublished ? 'Unpublish' : 'Publish'}>
                    {a.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    type="button"
                    className="inst-icon-btn"
                    onClick={() => {
                      setEditingItem(a);
                      setModalOpen(true);
                    }}
                    title="Edit"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button type="button" className="inst-icon-btn" onClick={() => handleDeleteOrArchive(a)} title="Delete / Archive" style={{ color: 'var(--color-error)' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <AssignmentFormModal
          courses={courses}
          initialData={editingItem}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
