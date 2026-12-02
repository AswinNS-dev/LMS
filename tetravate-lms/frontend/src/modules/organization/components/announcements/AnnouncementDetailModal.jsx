import React from 'react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import {
  Clock,
  Users,
  User,
  Trash2,
  Edit3,
  Send,
  CalendarClock,
  XCircle,
  Calendar,
  ShieldCheck,
} from 'lucide-react';

export const AnnouncementDetailModal = ({
  isOpen,
  onClose,
  announcement,
  onEdit,
  onPublish,
  onReschedule,
  onCancelScheduled,
  onDelete,
}) => {
  if (!announcement) return null;

  const status = announcement.status || 'Published';
  const priority = announcement.priority || 'Normal';
  const priorityCls = priority.toLowerCase();
  const canEdit = status === 'Draft' || status === 'Scheduled';
  const canPublish = status === 'Draft' || status === 'Scheduled';
  const isScheduled = status === 'Scheduled';

  const formatCreatedDate = (iso) => {
    if (!iso) return announcement.sentAt || 'Recorded in session';
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Announcement Details"
      subtitle={`Notice ID: ${announcement.id}`}
      maxWidth="max-w-2xl"
      footer={
        <div className="flex items-center justify-between gap-3 w-full flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(announcement);
                }}
                className="btn-danger-outline org-ann-btn org-ann-btn-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}
            {isScheduled && onCancelScheduled && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCancelScheduled(announcement);
                }}
                className="btn-warning-outline org-ann-btn org-ann-btn-sm"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Schedule</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canEdit && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(announcement);
                }}
                className="btn-secondary org-ann-btn org-ann-btn-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
            {isScheduled && onReschedule && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReschedule(announcement);
                }}
                className="btn-secondary org-ann-btn org-ann-btn-sm"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Reschedule</span>
              </button>
            )}
            {canPublish && onPublish && (
              <button
                type="button"
                onClick={() => {
                  onPublish(announcement);
                  onClose();
                }}
                className="btn-primary org-ann-btn org-ann-btn-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish Now</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary org-ann-btn org-ann-btn-sm"
            >
              Back to History
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={announcement.type || 'System Notice'} />
          <StatusBadge status={status} />
          <span className={`org-ann-priority-badge ${priorityCls}`}>
            {priority} Priority
          </span>
        </div>

        {/* Full Subject */}
        <h3
          className="font-display"
          style={{
            fontSize: '19px',
            fontWeight: 700,
            lineHeight: 1.35,
            color: 'var(--color-text-primary)',
            margin: 0,
          }}
        >
          {announcement.subject}
        </h3>

        {/* Full Content */}
        <div className="org-ann-detail-body">{announcement.message}</div>

        {/* Metadata Grid */}
        <div className="org-ann-detail-grid">
          <div className="org-ann-detail-stat">
            <div className="org-ann-panel-icon" style={{ width: '34px', height: '34px' }}>
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                Target Audience
              </span>
              <span className="text-[13px] truncate block" style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                {announcement.audience}
              </span>
            </div>
          </div>

          <div className="org-ann-detail-stat">
            <div className="org-ann-panel-icon" style={{ width: '34px', height: '34px' }}>
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                Author
              </span>
              <span className="text-[13px] truncate block" style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                {announcement.author || 'Organization Administration'}
              </span>
            </div>
          </div>

          <div className="org-ann-detail-stat">
            <div className="org-ann-panel-icon" style={{ width: '34px', height: '34px' }}>
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                Created Date
              </span>
              <span className="text-[12.5px] font-mono truncate block" style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                {formatCreatedDate(announcement.createdAt)}
              </span>
            </div>
          </div>

          <div className="org-ann-detail-stat">
            <div className="org-ann-panel-icon" style={{ width: '34px', height: '34px' }}>
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block" style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                {status === 'Scheduled'
                  ? 'Scheduled Delivery'
                  : status === 'Draft'
                    ? 'Draft Status'
                    : 'Published Date'}
              </span>
              <span className="text-[12.5px] font-mono truncate block" style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                {status === 'Published'
                  ? announcement.publishedAt || announcement.sentAt
                  : announcement.sentAt}
              </span>
            </div>
          </div>
        </div>

        {/* Delivery & Organization Isolation Info */}
        <div className="org-ann-detail-note">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>
            {status === 'Published'
              ? 'Scoped to the active organization workspace. Organization-wide backend delivery API sync is pending backend endpoint provisioning.'
              : status === 'Scheduled'
                ? 'Queued for scheduled delivery within the active organization workspace.'
                : 'Saved as a private draft for Organization Administrators.'}
          </span>
        </div>
      </div>
    </Modal>
  );
};

export default AnnouncementDetailModal;
