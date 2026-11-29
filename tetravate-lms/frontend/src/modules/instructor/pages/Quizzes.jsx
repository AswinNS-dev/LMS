import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  ClipboardCheck,
  Database,
  CheckSquare,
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
import { QuizFormModal } from '../components/assessments/QuizFormModal';

const controlStyle = {
  padding: '0.55rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function Quizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [summary, setSummary] = useState({});
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState('created_desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getQuizzes({ search, courseId, status, sort });
    if (res.success && res.data) {
      setQuizzes(res.data.quizzes || []);
      setSummary(res.data.summary || {});
      setCourses(res.data.courses || []);
    } else {
      setError(res.message || 'Failed to load quizzes');
    }
    setLoading(false);
  }, [search, courseId, status, sort]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveQuiz = async (payload) => {
    const res = editingQuiz
      ? await instructorApi.updateQuiz(editingQuiz.id, payload)
      : await instructorApi.createQuiz(payload);
    if (res.success) loadData();
    return res;
  };

  const handleTogglePublish = async (q) => {
    setActionError('');
    const res = await instructorApi.toggleQuizPublish(q.id, !q.isPublished);
    if (!res.success) {
      setActionError(res.message || 'Cannot update quiz publication');
      return;
    }
    loadData();
  };

  const handleDeleteOrArchive = async (q) => {
    setActionError('');
    const res = await instructorApi.deleteOrArchiveQuiz(q.id);
    if (!res.success) {
      setActionError(res.message || 'Cannot delete quiz');
      return;
    }
    loadData();
  };

  const hasFilters = Boolean(search.trim()) || courseId !== 'ALL' || status !== 'ALL';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/instructor/assessments/question-bank" className="inst-btn-secondary">
            <Database size={15} /> Question Bank
          </Link>
          <Link to="/instructor/assessments/grading" className="inst-btn-secondary">
            <CheckSquare size={15} /> Manual Grading Queue ({summary.pendingEvaluations || 0})
          </Link>
        </div>
        <button
          type="button"
          className="inst-btn-primary"
          onClick={() => {
            setEditingQuiz(null);
            setModalOpen(true);
          }}
        >
          <Plus size={15} /> Create Quiz
        </button>
      </div>

      {/* Assessment Overview KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Quizzes</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginTop: '0.2rem' }}>{summary.totalQuizzes || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Published</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.2rem' }}>{summary.publishedQuizzes || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Attempts</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.2rem' }}>{summary.totalAttempts || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Pending Grading</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.2rem' }}>{summary.pendingEvaluations || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Avg Score</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginTop: '0.2rem' }}>
            {summary.averageScore !== null && summary.averageScore !== undefined ? summary.averageScore : '—'}
          </div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Pass Rate</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginTop: '0.2rem' }}>
            {summary.passRate !== null && summary.passRate !== undefined ? `${summary.passRate}%` : '—'}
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
            placeholder="Search quizzes..."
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
        <select value={sort} onChange={(e) => setSort(e.target.value)} style={controlStyle}>
          <option value="created_desc">Newest First</option>
          <option value="created_asc">Oldest First</option>
        </select>
        {hasFilters && (
          <button type="button" className="inst-btn-secondary" onClick={() => { setSearch(''); setCourseId('ALL'); setStatus('ALL'); }}>
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadData}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />}

      {!error && !loading && quizzes.length === 0 && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <ClipboardCheck size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>
            {hasFilters ? 'No quizzes match your filters' : 'No quizzes created yet'}
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)' }}>
            Create a quiz and add questions from the builder or question bank.
          </p>
        </div>
      )}

      {!error && !loading && quizzes.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '1rem' }}>
          {quizzes.map((q) => (
            <div key={q.id} className="inst-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.9rem' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span className="inst-badge inst-badge-info">{q.courseTitle}</span>
                  <AssignmentStatusBadge status={q.status} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.3rem' }}>{q.title}</h3>
                <p style={{ fontSize: '13px', color: 'var(--color-text-body)' }}>{q.description || 'No description provided.'}</p>
              </div>

              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', fontSize: '12px', color: 'var(--color-text-muted)', paddingTop: '0.7rem', borderTop: '1px solid var(--color-border)', marginBottom: '0.85rem' }}>
                  <span>Questions: <strong>{q.questionCount}</strong></span>
                  <span>Total Marks: <strong>{q.totalMarks}</strong></span>
                  <span>Duration: <strong>{q.durationMinutes}m</strong></span>
                  <span>Attempts: <strong>{q.attemptCount}</strong> ({q.pendingEvaluations} pending)</span>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <Link to={`/instructor/assessments/${q.id}`} className="inst-btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                    Manage <ArrowRight size={14} />
                  </Link>
                  <Link to={`/instructor/assessments/${q.id}/results`} className="inst-btn-secondary">Results</Link>
                  <button type="button" className="inst-icon-btn" onClick={() => handleTogglePublish(q)} title={q.isPublished ? 'Unpublish' : 'Publish'}>
                    {q.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button type="button" className="inst-icon-btn" onClick={() => { setEditingQuiz(q); setModalOpen(true); }} title="Edit">
                    <Edit2 size={14} />
                  </button>
                  <button type="button" className="inst-icon-btn" onClick={() => handleDeleteOrArchive(q)} title="Delete / Archive" style={{ color: 'var(--color-error)' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <QuizFormModal
          courses={courses}
          initialData={editingQuiz}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveQuiz}
        />
      )}
    </div>
  );
}
