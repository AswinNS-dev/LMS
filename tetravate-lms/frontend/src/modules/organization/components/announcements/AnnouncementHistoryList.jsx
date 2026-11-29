import React from 'react';
import { StatusBadge } from '../common/StatusBadge';
import { SearchBar } from '../common/SearchBar';
import { FilterDropdown } from '../common/FilterDropdown';
import { Bell, Clock, Users, User, Trash2, Eye, AlertCircle, Wrench, Calendar, BookOpen, Megaphone } from 'lucide-react';

export const AnnouncementHistoryList = ({
  announcements = [],
  onDeleteAnnouncement,
  onViewAnnouncement,
  search = '',
  onSearchChange,
  statusFilter = 'ALL',
  onStatusFilterChange,
  typeFilter = 'ALL',
  onTypeFilterChange,
  activeTab = 'ALL',
  onTabChange,
}) => {
  const getTypeIcon = (type) => {
    switch (type) {
      case 'Maintenance Window':
        return <Wrench className="w-3.5 h-3.5 text-amber-500" />;
      case 'Deadline Reminder':
        return <Clock className="w-3.5 h-3.5 text-rose-500" />;
      case 'Curriculum Update':
        return <BookOpen className="w-3.5 h-3.5 text-blue-500" />;
      case 'Urgent Alert':
        return <AlertCircle className="w-3.5 h-3.5 text-red-500" />;
      default:
        return <Megaphone className="w-3.5 h-3.5 text-indigo-500" />;
    }
  };

  return (
    <div className="surface-card rounded-2xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b gap-3" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center pill-primary shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display font-bold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
              Broadcast Notice History
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--color-text-muted)' }}>
              Audit trail of sent, scheduled, and draft organization broadcasts
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded pill-primary font-semibold tabular-nums self-start sm:self-auto">
          {announcements.length} {announcements.length === 1 ? 'Notice' : 'Notices'}
        </span>
      </div>

      {/* Integrated Search & Filters Toolbar */}
      <div className="space-y-2.5">
        <div className="w-full">
          <SearchBar
            value={search}
            onChange={onSearchChange}
            placeholder="Search by headline, message, target, or author..."
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Status Quick Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'ALL', label: 'All Status' },
              { id: 'Published', label: 'Published' },
              { id: 'Scheduled', label: 'Scheduled' },
              { id: 'Draft', label: 'Draft' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className="px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: statusFilter === tab.id ? 'var(--color-primary)' : 'var(--color-bg-subtle)',
                  color: statusFilter === tab.id ? '#FFFFFF' : 'var(--color-text-muted)',
                  border: `1px solid ${statusFilter === tab.id ? 'var(--color-primary)' : 'var(--color-border)'}`,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Type Filter */}
          <div className="shrink-0">
            <FilterDropdown
              label="Type"
              value={typeFilter}
              onChange={onTypeFilterChange}
              options={[
                { value: 'ALL', label: 'All Notice Types' },
                { value: 'Maintenance Window', label: 'Maintenance Window' },
                { value: 'Deadline Reminder', label: 'Deadline Reminder' },
                { value: 'Curriculum Update', label: 'Curriculum Update' },
                { value: 'System Notice', label: 'System Notice' },
                { value: 'Urgent Alert', label: 'Urgent Alert' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Announcement Cards Feed */}
      {announcements.length === 0 ? (
        <div className="py-12 text-center space-y-2 border border-dashed rounded-xl" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-subtle)' }}>
          <Bell className="w-8 h-8 mx-auto" style={{ color: 'var(--color-text-muted)' }} />
          <p className="font-semibold text-[13.5px]" style={{ color: 'var(--color-text-primary)' }}>
            No announcement notices found
          </p>
          <p className="text-[12px] max-w-xs mx-auto" style={{ color: 'var(--color-text-muted)' }}>
            Try adjusting your search query, status filters, or compose a new organization broadcast on the left.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border transition-all text-left space-y-2.5 group hover:shadow-xs"
              style={{
                backgroundColor: 'var(--color-bg-subtle)',
                borderColor: 'var(--color-border)',
              }}
            >
              {/* Item Top Bar: Badges on Left, Actions on Right */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1 font-medium">
                    {getTypeIcon(item.type)}
                    <StatusBadge status={item.type} size="sm" />
                  </div>
                  {item.status && (
                    <StatusBadge status={item.status} size="sm" />
                  )}
                  {item.priority === 'High' && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded pill-error font-bold">
                      High Priority
                    </span>
                  )}
                </div>

                {/* Actions: View & Delete */}
                <div className="flex items-center gap-1 shrink-0">
                  {onViewAnnouncement && (
                    <button
                      type="button"
                      onClick={() => onViewAnnouncement(item)}
                      className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      title="View Full Notice Details"
                      style={{ color: 'var(--color-primary)' }}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  )}
                  {onDeleteAnnouncement && (
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(item.id)}
                      className="p-1 rounded-md hover:bg-rose-100 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Delete Announcement"
                      style={{ color: 'var(--color-error)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Subject Headline */}
              <h4
                onClick={() => onViewAnnouncement && onViewAnnouncement(item)}
                className="font-display font-bold text-[14.5px] leading-snug cursor-pointer hover:underline transition-colors"
                style={{ color: 'var(--color-text-primary)' }}
              >
                {item.subject}
              </h4>

              {/* Content Body */}
              <p
                className="text-[12.5px] leading-relaxed line-clamp-2"
                style={{ color: 'var(--color-text-body)' }}
              >
                {item.message}
              </p>

              {/* Footer Meta */}
              <div
                className="pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px]"
                style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-muted)' }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Users className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} />
                  <span className="truncate">
                    Target: <strong style={{ color: 'var(--color-text-primary)' }}>{item.audience}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.author || 'Org Administration'}</span>
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[11px]" style={{ color: 'var(--color-text-muted)' }}>
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>{item.sentAt}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AnnouncementHistoryList;
