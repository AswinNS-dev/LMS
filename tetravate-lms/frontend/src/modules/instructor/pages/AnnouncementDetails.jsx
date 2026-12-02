import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Clock,
  Pencil,
  RefreshCw,
  RotateCcw,
  Send,
  User,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  IconButton,
} from '../components/shared/ui';
import { AnnouncementFormModal } from '../components/teaching/AnnouncementFormModal';
import {
  AnnouncementPriorityBadge,
  AnnouncementStatusBadge,
} from '../components/teaching/AnnouncementBadges';
import { formatDateTime } from '../components/teaching/announcementUtils';

const CONFIRM_COPY = {
  publish: {
    title: 'Publish Announcement',
    confirmLabel: 'Publish',
    variant: 'primary',
    message: 'Publish this announcement to all enrolled learners in the course?',
    details: 'Published announcements are visible immediately to enrolled learners.',
  },
  unpublish: {
    title: 'Move Announcement to Draft',
    confirmLabel: 'Move to Draft',
    variant: 'warning',
    message: 'Move this announcement back to Draft?',
    details: 'Learners will no longer see this announcement until it is published again.',
  },
  restore: {
    title: 'Restore Announcement to Draft',
    confirmLabel: 'Restore to Draft',
    variant: 'primary',
    message: 'Restore this archived announcement back to Draft?',
    details: 'Once restored, you can edit and republish it.',
  },
  archive: {
    title: 'Archive Announcement',
    confirmLabel: 'Archive',
    variant: 'destructive',
    message: 'Archive this announcement?',
    details: 'Archived announcements become read-only until restored to Draft.',
  },
};

export function AnnouncementDetails() {
  const { announcementId } = useParams();
  const [announcement, setAnnouncement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [confirmType, setConfirmType] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [banner, setBanner] = useState(null);

  const loadAnnouncement = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAnnouncementById(announcementId);
      setAnnouncement(res?.data?.announcement || null);
    } catch (err) {
      setError(err.message || 'Failed to load announcement.');
    } finally {
      setLoading(false);
    }
  }, [announcementId]);

  useEffect(() => {
    loadAnnouncement();
  }, [loadAnnouncement]);

  const handleSave = async (payload) => {
    await instructorApi.updateAnnouncement(announcementId, payload);
    setEditOpen(false);
    setBanner({ variant: 'success', message: 'Announcement updated.' });
    await loadAnnouncement();
  };

  const handleConfirmAction = async () => {
    if (!confirmType) return;
    setActionLoading(true);
    setBanner(null);
    try {
      if (confirmType === 'publish') {
        await instructorApi.publishAnnouncement(announcementId);
        setBanner({ variant: 'success', message: 'Announcement published.' });
      } else if (confirmType === 'unpublish' || confirmType === 'restore') {
        await instructorApi.unpublishAnnouncement(announcementId);
        setBanner({ variant: 'success', message: 'Announcement moved to Draft.' });
      } else if (confirmType === 'archive') {
        await instructorApi.archiveAnnouncement(announcementId);
        setBanner({ variant: 'success', message: 'Announcement archived.' });
      }
      setConfirmType(null);
      await loadAnnouncement();
    } catch (err) {
      setBanner({ variant: 'error', message: err.message || 'Action failed.' });
      setConfirmType(null);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="inst-page">
        <div className="inst-skeleton" style={{ height: 28, width: 180, marginBottom: 16 }} />
        <div className="inst-skeleton" style={{ height: 260, borderRadius: 12 }} />
      </div>
    );
  }

  if (error || !announcement) {
    return (
      <div className="inst-page">
        <Link to="/instructor/announcements" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Announcements
        </Link>
        <Card className="inst-empty-state" style={{ marginTop: 16 }}>
          <FormAlert variant="error">
            <span>{error || 'Announcement not found.'}</span>
          </FormAlert>
          <div style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={loadAnnouncement}>
              <RefreshCw size={15} /> Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const confirmCopy = confirmType ? CONFIRM_COPY[confirmType] : null;

  return (
    <div className="inst-page">
      <Link to="/instructor/announcements" className="inst-back-link">
        <ArrowLeft size={16} /> Back to Announcements
      </Link>

      <div className="inst-asg-page-header" style={{ marginTop: 12 }}>
        <div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <span className="inst-asg-course-pill">{announcement.courseTitle || 'Course'}</span>
            <AnnouncementPriorityBadge priority={announcement.priority} />
            <AnnouncementStatusBadge status={announcement.status} />
          </div>
          <h1 className="inst-asg-heading">{announcement.title}</h1>
          <p className="inst-asg-subheading">
            Course-wide announcement targeted to enrolled learners in{' '}
            {announcement.courseTitle || 'this course'}.
          </p>
        </div>

        <div className="inst-page-header-actions">
          {announcement.status !== 'ARCHIVED' && (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil size={15} /> Edit
            </Button>
          )}

          {announcement.status === 'DRAFT' && (
            <Button variant="primary" onClick={() => setConfirmType('publish')}>
              <Send size={15} /> Publish
            </Button>
          )}

          {announcement.status === 'PUBLISHED' && (
            <Button variant="outline" onClick={() => setConfirmType('unpublish')}>
              <RotateCcw size={15} /> Move to Draft
            </Button>
          )}

          {announcement.status === 'ARCHIVED' ? (
            <Button variant="outline" onClick={() => setConfirmType('restore')}>
              <RotateCcw size={15} /> Restore to Draft
            </Button>
          ) : (
            <Button variant="destructive-soft" onClick={() => setConfirmType('archive')}>
              <Archive size={15} /> Archive
            </Button>
          )}
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>
            <span>{banner.message}</span>
            <IconButton
              aria-label="Dismiss notification"
              size="sm"
              onClick={() => setBanner(null)}
            >
              <X size={14} />
            </IconButton>
          </FormAlert>
        </div>
      )}

      <div className="inst-asg-detail-sections">
        <Card>
          <CardHeader>
            <CardTitle>Announcement Details</CardTitle>
            <CardDescription>
              Audience targeting, publication status, and timestamps.
            </CardDescription>
          </CardHeader>

          <div className="inst-asg-detail-meta-row">
            <span>
              <Users size={15} /> Audience: Enrolled learners in{' '}
              <strong>{announcement.courseTitle || 'this course'}</strong>
            </span>
            <span>
              <User size={15} /> Author: <strong>{announcement.instructorName || 'Instructor'}</strong>
            </span>
            <span>
              <Calendar size={15} /> Created: {formatDateTime(announcement.createdAt)}
            </span>
            <span>
              <Clock size={15} /> Updated: {formatDateTime(announcement.updatedAt)}
            </span>
            <span>
              <Send size={15} /> Published:{' '}
              {announcement.publishedAt
                ? formatDateTime(announcement.publishedAt)
                : 'Not published yet'}
            </span>
          </div>

          {announcement.status === 'DRAFT' && (
            <div style={{ marginTop: 14 }}>
              <FormAlert variant="info">
                <span>
                  This announcement is currently a Draft and is not visible to learners until
                  published.
                </span>
              </FormAlert>
            </div>
          )}

          <div className="inst-asg-instructions-box" style={{ marginTop: 16 }}>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
              {announcement.content}
            </div>
          </div>
        </Card>
      </div>

      {editOpen && (
        <AnnouncementFormModal
          courses={[
            {
              id: announcement.courseId,
              title: announcement.courseTitle || 'Course',
            },
          ]}
          initialData={announcement}
          onClose={() => setEditOpen(false)}
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmType)}
        title={confirmCopy?.title || ''}
        message={confirmCopy?.message || ''}
        details={confirmCopy?.details}
        confirmLabel={confirmCopy?.confirmLabel || 'Confirm'}
        variant={confirmCopy?.variant || 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => !actionLoading && setConfirmType(null)}
      />
    </div>
  );
}
