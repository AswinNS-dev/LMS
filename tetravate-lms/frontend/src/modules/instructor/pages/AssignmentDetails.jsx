import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, ExternalLink, AlertCircle, RefreshCw, ClipboardList } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';

export function AssignmentDetails() {
  const { assignmentId } = useParams();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getAssignmentById(assignmentId);
    if (res.success && res.data?.assignment) {
      setAssignment(res.data.assignment);
    } else {
      setError(res.message || 'Assignment not found or access denied');
    }
    setLoading(false);
  }, [assignmentId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) return <div className="inst-card" style={{ height: '220px', opacity: 0.65 }} />;

  if (error || !assignment) {
    return (
      <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
        <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
        <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>Unable to Load Assignment</div>
        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
          <Link to="/instructor/assignments" className="inst-btn-secondary"><ArrowLeft size={14} /> Back</Link>
          <button type="button" className="inst-btn-primary" onClick={loadDetails}><RefreshCw size={14} /> Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to="/instructor/assignments" className="inst-btn-secondary">
          <ArrowLeft size={14} /> Back to Assignments
        </Link>
        <Link to={`/instructor/assignments/${assignment.id}/submissions`} className="inst-btn-primary">
          <ClipboardList size={14} /> View Submissions ({assignment.submissionCount})
        </Link>
      </div>

      <div className="inst-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <span className="inst-badge inst-badge-info">{assignment.courseTitle}</span>
          <AssignmentStatusBadge status={assignment.status} />
          <span className="inst-mono-id">ID: {assignment.id}</span>
        </div>

        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, marginBottom: '0.5rem' }}>
          {assignment.title}
        </h2>

        <p style={{ fontSize: '14px', color: 'var(--color-text-body)', marginBottom: '1rem' }}>
          {assignment.description || 'No description provided.'}
        </p>

        <div style={{ padding: '1rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}>
            Instructions
          </div>
          <div style={{ fontSize: '13.5px', color: 'var(--color-text-primary)', whiteSpace: 'pre-wrap' }}>
            {assignment.instructions || 'No instructions added yet.'}
          </div>
        </div>

        {assignment.attachmentUrl && (
          <div style={{ marginTop: '1rem' }}>
            <a href={assignment.attachmentUrl} target="_blank" rel="noreferrer" className="inst-btn-secondary">
              <ExternalLink size={14} /> {assignment.attachmentName || 'Reference Attachment'}
            </a>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Maximum Marks</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{assignment.maxMarks}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Submissions</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, marginTop: '0.25rem' }}>{assignment.submissionCount}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Pending Evaluations</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '22px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>{assignment.pendingCount}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Due Date</div>
          <div style={{ fontSize: '14px', fontWeight: 600, marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={14} /> {new Date(assignment.dueDate).toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}
