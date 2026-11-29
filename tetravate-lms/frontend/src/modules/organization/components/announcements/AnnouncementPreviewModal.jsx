import React from 'react';
import { Modal } from '../common/Modal';
import { Bell, Send } from 'lucide-react';

export const AnnouncementPreviewModal = ({
  isOpen,
  onClose,
  onConfirmSend,
  announcement,
}) => {
  if (!announcement) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Preview Broadcast Notice"
      subtitle={`Target Audience: ${announcement.audience} • Type: ${announcement.type}`}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Back to Edit
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmSend();
              onClose();
            }}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Confirm & Broadcast</span>
          </button>
        </>
      }
    >
      <div className="surface-card p-4 rounded-2xl border space-y-3 text-left">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center pill-primary">
            <Bell className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider block" style={{ color: 'var(--color-primary)' }}>
              {announcement.type}
            </span>
            <h4 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
              {announcement.subject}
            </h4>
          </div>
        </div>

        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
          {announcement.message || 'No notification message body entered.'}
        </p>

        <div className="pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}>
          <span>Sender: Organization Administration</span>
          <span className="font-mono">Delivered instantly</span>
        </div>
      </div>
    </Modal>
  );
};

export default AnnouncementPreviewModal;
