import React from 'react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { Bell, CalendarClock, Edit3, Users, Send, Save } from 'lucide-react';

export const AnnouncementPreviewModal = ({
  isOpen,
  onClose,
  announcement,
  organizationName = 'Tetravate Academy',
}) => {
  if (!announcement) return null;

  const priority = announcement.priority || 'Normal';
  const priorityCls = priority.toLowerCase();

  const getDeliverySummary = () => {
    if (announcement.publishOption === 'draft') {
      return 'Draft Mode — Saved privately and not yet delivered';
    }
    if (announcement.publishOption === 'scheduled') {
      if (announcement.scheduledDate && announcement.scheduledTime) {
        return `Scheduled Delivery — ${announcement.scheduledDate} at ${announcement.scheduledTime}`;
      }
      return 'Scheduled Delivery — Date and time pending selection';
    }
    return 'Immediate Delivery — Appears in recipient notification feeds upon publish';
  };

  const DeliveryIcon =
    announcement.publishOption === 'scheduled'
      ? CalendarClock
      : announcement.publishOption === 'draft'
        ? Save
        : Send;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Announcement Preview"
      subtitle="Live preview of unsaved composer content as recipients will see it"
      maxWidth="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary org-ann-btn"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-primary org-ann-btn"
          >
            <span>Close</span>
          </button>
        </>
      }
    >
      <div className="org-ann-modal-card">
        {/* Preview Badges */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={announcement.type || 'System Notice'} />
            <span className={`org-ann-priority-badge ${priorityCls}`}>
              {priority} Priority
            </span>
          </div>
          <StatusBadge
            status={
              announcement.publishOption === 'draft'
                ? 'Draft'
                : announcement.publishOption === 'scheduled'
                  ? 'Scheduled'
                  : 'Published'
            }
          />
        </div>

        {/* Audience Recipient Bar */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg border text-[12px]"
          style={{
            backgroundColor: 'var(--color-bg-surface)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          <Users className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} />
          <span>
            To: <strong style={{ color: 'var(--color-text-primary)' }}>{announcement.audience}</strong>
          </span>
        </div>

        {/* Title & Body */}
        <div className="space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="org-ann-panel-icon" style={{ width: '32px', height: '32px' }}>
              <Bell className="w-4 h-4" />
            </div>
            <h4
              className="font-display"
              style={{
                fontSize: '16.5px',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                margin: 0,
                lineHeight: 1.35,
              }}
            >
              {announcement.subject}
            </h4>
          </div>

          <div className="org-ann-detail-body">
            {announcement.message || 'No announcement content entered yet.'}
          </div>
        </div>

        {/* Delivery Info Footer */}
        <div className="org-ann-preview-footer">
          <div style={{ fontWeight: 500, color: 'var(--color-text-body)' }}>
            From: {organizationName} Administration
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono" style={{ fontSize: '11.5px' }}>
            <DeliveryIcon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} />
            <span>{getDeliverySummary()}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AnnouncementPreviewModal;
