import React from 'react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { Bell, Clock, Users, User, Trash2 } from 'lucide-react';

export const AnnouncementDetailModal = ({
  isOpen,
  onClose,
  announcement,
  onDelete,
}) => {
  if (!announcement) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Broadcast Notice Details"
      subtitle={`ID: ${announcement.id} • ${announcement.sentAt}`}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-between w-full">
          {onDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete(announcement.id);
                onClose();
              }}
              className="text-[12px] font-medium hover:underline flex items-center gap-1 cursor-pointer"
              style={{ color: 'var(--color-error)' }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Notice</span>
            </button>
          ) : <div />}
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-left">
        {/* Header Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge status={announcement.type} />
          {announcement.status && <StatusBadge status={announcement.status} />}
          {announcement.priority && (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded pill-navy font-semibold">
              {announcement.priority} Priority
            </span>
          )}
        </div>

        {/* Subject */}
        <div>
          <h3 className="font-display font-bold text-[17px] leading-snug" style={{ color: 'var(--color-text-primary)' }}>
            {announcement.subject}
          </h3>
        </div>

        {/* Message Content */}
        <div
          className="p-4 rounded-xl text-[13.5px] leading-relaxed whitespace-pre-wrap border"
          style={{
            backgroundColor: 'var(--color-bg-subtle)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-body)',
          }}
        >
          {announcement.message}
        </div>

        {/* Target & Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div
            className="p-3 rounded-xl border flex items-center gap-3"
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center pill-primary shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block font-medium" style={{ color: 'var(--color-text-muted)' }}>Target Audience</span>
              <span className="text-[12.5px] font-semibold truncate block" style={{ color: 'var(--color-text-primary)' }}>
                {announcement.audience}
              </span>
            </div>
          </div>

          <div
            className="p-3 rounded-xl border flex items-center gap-3"
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center pill-navy shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] block font-medium" style={{ color: 'var(--color-text-muted)' }}>Broadcast Author</span>
              <span className="text-[12.5px] font-semibold truncate block" style={{ color: 'var(--color-text-primary)' }}>
                {announcement.author || 'Organization Administration'}
              </span>
            </div>
          </div>
        </div>

        <div
          className="p-3 rounded-xl border text-[12px] flex items-center gap-2"
          style={{
            backgroundColor: 'var(--color-primary-soft)',
            borderColor: 'var(--color-primary-border)',
            color: 'var(--color-primary)',
          }}
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span>Notice broadcasted and synchronized with connected LMS portal notification bells.</span>
        </div>
      </div>
    </Modal>
  );
};

export default AnnouncementDetailModal;
