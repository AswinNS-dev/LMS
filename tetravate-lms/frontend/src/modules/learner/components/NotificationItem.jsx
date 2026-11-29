import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Bell, BookOpen, Check, ClipboardCheck } from 'lucide-react';
import { timeAgo, safeInternalPath } from '../utils/format';

const ICONS = {
  ENROLLMENT: BookOpen,
  CERTIFICATE: Award,
  ASSESSMENT: ClipboardCheck,
};

export function NotificationItem({ notification, onMarkRead, compact = false }) {
  const Icon = ICONS[notification.type] || Bell;
  const path = safeInternalPath(notification.link);
  const title = path ? (
    <Link
      to={path}
      className="lr-notif__title"
      onClick={() => {
        if (!notification.isRead && onMarkRead) onMarkRead(notification.id);
      }}
    >
      {notification.title}
    </Link>
  ) : (
    <span className="lr-notif__title">{notification.title}</span>
  );

  return (
    <article className={'lr-notif' + (notification.isRead ? '' : ' is-unread') + (compact ? ' lr-notif--compact' : '')}>
      <span className={'lr-notif__icon lr-notif__icon--' + String(notification.type || 'default').toLowerCase()} aria-hidden="true">
        <Icon size={17} />
      </span>
      <div className="lr-notif__body">
        <div className="lr-notif__head">
          {title}
          {!notification.isRead ? <span className="lr-notif__dot" aria-label="Unread" /> : null}
        </div>
        <p className="lr-notif__message">{notification.message}</p>
        <div className="lr-notif__meta">
          <time dateTime={notification.createdAt}>{timeAgo(notification.createdAt)}</time>
          {!notification.isRead && onMarkRead ? (
            <button
              type="button"
              className="lr-link-btn"
              onClick={() => onMarkRead(notification.id)}
            >
              <Check size={13} /> Mark as read
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
