import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AssignmentFormModal } from '../components/assignments/AssignmentFormModal';
import { AssignmentStatusBadge } from '../components/assignments/AssignmentStatusBadge';
import { formatDateTime, isSafeHttpUrl } from '../components/assignments/assignmentUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  IconButton,
} from '../components/shared/ui';

export function AssignmentDetails() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [showEditModal, setShowEditModal] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadAssignment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAssignmentById(assignmentId);
      if (!res.success || !res.data?.assignment) {
        setError(res.message || 'Assignment not found or access denied.');
        setLoading(false);
        return;
      }
      setAssignment(res.data.assignment);
    } catch {
      setError('Unable to load assignment details right now.');
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    loadAssignment();
  }, [loadAssignment]);

  const handleSaveEdit = async (payload) => {
    const res = await instructorApi.updateAssignment(assignmentId, payload);
    if (res.success) {
      setBanner({ variant: 'success', message: 'Assignment updated successfully.' });
      await loadAssignment();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState || !assignment) return;
    setActionLoading(true);
    try {
      if (confirmState.type === 'publish') {
        const res = await instructorApi.toggleAssignmentPublish(assignment.id, confirmState.nextPublished);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Failed to update publication status.' });
        } else {
          setBanner({
            variant: 'success',
            message: confirmState.nextPublished
              ? 'Assignment published to learners.'
              : 'Assignment moved to Draft.',
          });
          await loadAssignment();
        }
      } else if (confirmState.type === 'remove') {
        const res = await instructorApi.deleteOrArchiveAssignment(assignment.id);
        if (!res.success) {
          setBanner({ variant: 'error', message: res.message || 'Failed to archive or delete assignment.' });
        } else if (res.data?.action === 'DELETED') {
          navigate('/instructor/assignments', { replace: true });
          return;
        } else {
          setBanner({ variant: 'success', message: 'Assignment archived safely.' });
          await loadAssignment();
        }
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <Card className="inst-skeleton" style={{ height: '320px' }} />
      </div>
    );
  }

  if (error || !assignment) {
    return (
      <div className="inst-page">
        <Link to="/instructor/assignments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Assignments
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: '1rem' }}>
          <FormAlert variant="error">{error || 'Assignment not found.'}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadAssignment}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const isArchived = assignment.status === 'ARCHIVED';
  const isPastDue = new Date(assignment.dueDate) < new Date();
  const safeAttachment = assignment.attachmentUrl && isSafeHttpUrl(assignment.attachmentUrl);

  return (
    <div className="inst-page">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/instructor/assignments" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Assignments
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <div className="inst-asg-detail-meta-row">
            <span className="inst-asg-course-pill">{assignment.courseTitle}</span>
            <AssignmentStatusBadge status={assignment.status} type="assignment" />
            {isPastDue && assignment.status === 'PUBLISHED' && (
              <Badge variant="error">Past Due</Badge>
            )}
          </div>
          <h1 className="inst-asg-heading">{assignment.title}</h1>
        </div>

        <div className="inst-page-header-actions">
          <Button variant="secondary" onClick={() => setShowEditModal(true)}>
            <Edit3 size={15} />
            Edit
          </Button>

          {isArchived ? (
            <Button
              variant="secondary"
              onClick={() =>
                setConfirmState({
                  type: 'publish',
                  nextPublished: false,
                  title: 'Restore Assignment to Draft',
                  message: `Restore "${assignment.title}" from Archived back to Draft?`,
                  details: 'Review instructions and due date before re-publishing.',
                  confirmLabel: 'Restore to Draft',
                  variant: 'primary',
                })
              }
            >
              <RotateCcw size={15} />
              Restore to Draft
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() =>
                setConfirmState({
                  type: 'publish',
                  nextPublished: !assignment.isPublished,
                  title: assignment.isPublished ? 'Move Assignment to Draft' : 'Publish Assignment',
                  message: assignment.isPublished
                    ? `Move "${assignment.title}" to Draft?`
                    : `Publish "${assignment.title}" to enrolled learners?`,
                  details: assignment.isPublished
                    ? 'Existing submissions remain accessible.'
                    : 'Learners will be able to read instructions and submit work.',
                  confirmLabel: assignment.isPublished ? 'Move to Draft' : 'Publish',
                  variant: 'primary',
                })
              }
            >
              <Globe size={15} />
              {assignment.isPublished ? 'Move to Draft' : 'Publish'}
            </Button>
          )}

          <Button
            variant="destructive"
            onClick={() =>
              setConfirmState({
                type: 'remove',
                title: assignment.submissionCount > 0 ? 'Archive Assignment' : 'Delete Assignment',
                message:
                  assignment.submissionCount > 0
                    ? `Archive "${assignment.title}"?`
                    : `Delete "${assignment.title}" permanently?`,
                details:
                  assignment.submissionCount > 0
                    ? `${assignment.submissionCount} submission(s) exist, so the assignment will be archived safely.`
                    : 'No submissions exist yet. This cannot be undone.',
                confirmLabel: assignment.submissionCount > 0 ? 'Archive' : 'Delete',
                variant: 'destructive',
              })
            }
          >
            {assignment.submissionCount > 0 ? <Archive size={15} /> : <Trash2 size={15} />}
            {assignment.submissionCount > 0 ? 'Archive' : 'Delete'}
          </Button>

          <Button as={Link} to={`/instructor/assignments/${assignment.id}/submissions`} variant="primary">
            <Users size={15} />
            View Submissions ({assignment.submissionCount})
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss notification" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      <div className="inst-asg-detail-stats">
        <Card compact>
          <span className="inst-asg-kpi-label">Maximum Marks</span>
          <div className="inst-asg-kpi-value">{assignment.maxMarks}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Due Date</span>
          <div className="inst-asg-detail-date">
            <Calendar size={15} />
            {formatDateTime(assignment.dueDate)}
          </div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Total Submissions</span>
          <div className="inst-asg-kpi-value">{assignment.submissionCount}</div>
        </Card>
        <Card compact>
          <span className="inst-asg-kpi-label">Pending Evaluation</span>
          <div
            className="inst-asg-kpi-value"
            style={{ color: assignment.pendingCount > 0 ? 'var(--color-warning)' : undefined }}
          >
            {assignment.pendingCount}
          </div>
        </Card>
      </div>

      <Card className="inst-asg-detail-card">
        <CardHeader>
          <CardTitle>Assignment Brief & Instructions</CardTitle>
          <CardDescription>
            Created {formatDateTime(assignment.createdAt)} · Updated {formatDateTime(assignment.updatedAt)}
          </CardDescription>
        </CardHeader>

        <div className="inst-asg-detail-sections">
          <div className="inst-asg-detail-section">
            <h4>Overview Description</h4>
            <p className="inst-asg-prose">
              {assignment.description || 'No summary description provided.'}
            </p>
          </div>

          <div className="inst-asg-detail-section">
            <h4>Learner Instructions</h4>
            <div className="inst-asg-instructions-box">
              {assignment.instructions || 'No detailed instructions provided yet.'}
            </div>
          </div>

          {assignment.attachmentUrl && (
            <div className="inst-asg-detail-section">
              <h4>Reference Attachment</h4>
              {safeAttachment ? (
                <a
                  href={assignment.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inst-asg-attachment-link"
                >
                  <FileText size={15} />
                  <span>{assignment.attachmentName || assignment.attachmentUrl}</span>
                  <ExternalLink size={13} />
                </a>
              ) : (
                <FormAlert variant="warning">
                  Attachment URL has an unsupported protocol and cannot be opened directly.
                </FormAlert>
              )}
            </div>
          )}
        </div>
      </Card>

      {showEditModal && (
        <AssignmentFormModal
          initialData={assignment}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdit}
        />
      )}

      {confirmState && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          details={confirmState.details}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          loading={actionLoading}
          onConfirm={executeConfirmedAction}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
