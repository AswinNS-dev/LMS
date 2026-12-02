import React from 'react';
import {
  Calendar,
  Clock,
  Users,
  BookOpen,
  Layers,
  MapPin,
  Edit3,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import {
  formatEventTimeSummary,
  getCategoryMeta,
  parseIsoDate,
} from '../../data/academicCalendarMockData';

const formatReadableDate = (iso) => {
  if (!iso) return '—';
  return parseIsoDate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const EventDetailModal = ({
  event,
  isOpen,
  onClose,
  onEdit,
  onRequestDelete,
}) => {
  if (!event) return null;

  const cat = getCategoryMeta(event.category);
  const dateDisplay =
    event.endDate && event.endDate !== event.startDate
      ? `${formatReadableDate(event.startDate)} → ${formatReadableDate(event.endDate)}`
      : formatReadableDate(event.startDate);

  const hasUrl = Boolean(event.location && /https?:\/\//i.test(event.location));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={event.title}
      subtitle="Academic Calendar Event Details"
      maxWidth="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={() => onRequestDelete(event)}
            className="btn-danger-outline h-9 px-3.5 text-[12.5px] flex items-center gap-1.5 mr-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Event</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Badges Strip */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="cal-cat-chip" data-cat={cat.id}>
            <span className="cal-legend-dot" style={{ backgroundColor: cat.accent }} />
            {event.category}
          </span>
          <StatusBadge status={event.status} />
        </div>

        {/* Description */}
        <div className="cal-detail-desc-box">
          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
            {event.description || 'No additional description provided for this scheduled event.'}
          </p>
        </div>

        {/* Structured Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <Calendar className="w-3.5 h-3.5" />
              Date
            </span>
            <span className="cal-detail-meta-value">{dateDisplay}</span>
          </div>

          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <Clock className="w-3.5 h-3.5" />
              Time Window
            </span>
            <span className="cal-detail-meta-value font-mono">
              {formatEventTimeSummary(event)}
            </span>
          </div>

          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <Users className="w-3.5 h-3.5" />
              Target Audience
            </span>
            <span className="cal-detail-meta-value">{event.targetAudience || 'Entire Organization'}</span>
          </div>

          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <BookOpen className="w-3.5 h-3.5" />
              Associated Course
            </span>
            <span className="cal-detail-meta-value">
              {event.courseName
                ? `${event.courseCode ? `${event.courseCode}: ` : ''}${event.courseName}`
                : 'Organization-wide / None'}
            </span>
          </div>

          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <Layers className="w-3.5 h-3.5" />
              Associated Batch
            </span>
            <span className="cal-detail-meta-value">
              {event.batchName || 'All Applicable Cohorts'}
            </span>
          </div>

          <div className="cal-detail-meta-item">
            <span className="cal-detail-meta-label">
              <MapPin className="w-3.5 h-3.5" />
              Location / Link
            </span>
            <span className="cal-detail-meta-value break-words">
              {hasUrl ? (
                <a
                  href={event.location.match(/https?:\/\/\S+/i)[0]}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                  style={{ color: 'var(--color-primary)' }}
                >
                  <span>{event.location}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              ) : (
                event.location || 'Virtual / To be announced'
              )}
            </span>
          </div>
        </div>
      </div>
    </Modal>
  );
};
