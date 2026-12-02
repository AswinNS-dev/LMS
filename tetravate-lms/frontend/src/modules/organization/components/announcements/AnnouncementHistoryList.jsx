import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Clock,
  Users,
  User,
  Trash2,
  Eye,
  AlertCircle,
  Wrench,
  BookOpen,
  Megaphone,
  MoreVertical,
  Edit3,
  Send,
  CalendarClock,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { SearchBar } from '../common/SearchBar';
import { Pagination } from '../common/Pagination';
import {
  ANNOUNCEMENT_TYPES,
  ANNOUNCEMENT_PRIORITIES,
} from '../../constants/organizationConstants';

const PAGE_SIZE = 3;

export const AnnouncementHistoryList = ({
  announcements = [],
  totalCount = 0,
  search = '',
  onSearchChange,
  statusFilter = 'ALL',
  onStatusFilterChange,
  typeFilter = 'ALL',
  onTypeFilterChange,
  priorityFilter = 'ALL',
  onPriorityFilterChange,
  sortBy = 'newest',
  onSortByChange,
  hasActiveFilters = false,
  onClearFilters,
  editingId = null,
  onViewAnnouncement,
  onEditAnnouncement,
  onPublishAnnouncement,
  onScheduleAnnouncement,
  onCancelScheduled,
  onDeleteAnnouncement,
  onCreateNew,
}) => {
  const [openMenuId, setOpenMenuId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const menuContainerRef = useRef(null);

  // Reset to page 1 when filters or sorting change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter, priorityFilter, sortBy]);

  // Keep page within bounds if items are deleted
  const totalPages = Math.max(1, Math.ceil(announcements.length / PAGE_SIZE));
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Close action menu on outside click or Escape key
  useEffect(() => {
    if (!openMenuId) return undefined;

    const handlePointerDown = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const paginatedItems = announcements.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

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

  const getPriorityBadge = (priority) => {
    if (!priority || priority === 'Normal' || priority === 'Low') return null;
    const cls = priority.toLowerCase();
    return (
      <span className={`org-ann-priority-badge ${cls}`}>
        {priority}
      </span>
    );
  };

  return (
    <section
      id="org-ann-history-panel"
      className="org-ann-panel"
      aria-label="Announcement History"
    >
      {/* Panel Header */}
      <div className="org-ann-panel-header">
        <div className="org-ann-panel-title-wrap">
          <div className="org-ann-panel-icon" aria-hidden="true">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h2 className="org-ann-panel-heading">Announcement History</h2>
            <p className="org-ann-panel-sub">
              Manage published, scheduled and draft communications.
            </p>
          </div>
        </div>

        <span className="pill-primary font-mono text-[11px] font-semibold tabular-nums">
          {announcements.length === totalCount
            ? `${totalCount} ${totalCount === 1 ? 'Notice' : 'Notices'}`
            : `${announcements.length} of ${totalCount}`}
        </span>
      </div>

      {/* Search & Multi-Filter Toolbar */}
      <div className="org-ann-toolbar">
        <div className="org-ann-search-row">
          <div className="org-ann-search-wrap">
            <SearchBar
              value={search}
              onChange={onSearchChange}
              placeholder="Search headline, content, audience, or author..."
            />
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="btn-secondary org-ann-btn org-ann-btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="org-ann-filters-row">
          {/* Status Pills */}
          <div className="org-ann-status-pills" role="tablist" aria-label="Filter by status">
            {[
              { id: 'ALL', label: 'All Statuses' },
              { id: 'Published', label: 'Published' },
              { id: 'Scheduled', label: 'Scheduled' },
              { id: 'Draft', label: 'Draft' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => onStatusFilterChange(tab.id)}
                className={`org-ann-status-pill ${statusFilter === tab.id ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notice Type, Priority & Sort Dropdowns */}
          <div className="org-ann-selects-row">
            <select
              aria-label="Filter by notice type"
              value={typeFilter}
              onChange={(e) => onTypeFilterChange(e.target.value)}
              className="input-field org-ann-filter-select"
            >
              <option value="ALL">All Notice Types</option>
              {ANNOUNCEMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => onPriorityFilterChange(e.target.value)}
              className="input-field org-ann-filter-select"
            >
              <option value="ALL">All Priorities</option>
              {ANNOUNCEMENT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>

            <select
              aria-label="Sort announcements"
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value)}
              className="input-field org-ann-filter-select"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Priority: High–Low</option>
              <option value="title">Headline: A–Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Equal-Height Announcement Cards Feed */}
      {paginatedItems.length === 0 ? (
        <div className="org-ann-empty">
          <div className="org-ann-empty-icon">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3
              className="font-display"
              style={{
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                margin: 0,
              }}
            >
              {hasActiveFilters
                ? 'No matching announcements found'
                : 'No announcements created yet'}
            </h3>
            <p
              style={{
                fontSize: '12.5px',
                color: 'var(--color-text-muted)',
                margin: '4px 0 0',
                maxWidth: '340px',
              }}
            >
              {hasActiveFilters
                ? 'Adjust your search terms or clear active status, notice type, and priority filters.'
                : 'Compose your first organization announcement using the Create Announcement panel.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="btn-secondary org-ann-btn org-ann-btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          ) : (
            onCreateNew && (
              <button
                type="button"
                onClick={onCreateNew}
                className="btn-primary org-ann-btn org-ann-btn-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Create Announcement</span>
              </button>
            )
          )}
        </div>
      ) : (
        <div className="org-ann-list" ref={menuContainerRef}>
          {paginatedItems.map((item, idx) => {
            const status = item.status || 'Published';
            const isMenuOpen = openMenuId === item.id;
            const openUpwards = paginatedItems.length > 2 && idx >= paginatedItems.length - 2;
            const canEdit = status === 'Draft' || status === 'Scheduled';
            const canPublish = status === 'Draft' || status === 'Scheduled';
            const isDraft = status === 'Draft';
            const isScheduled = status === 'Scheduled';

            return (
              <article
                key={item.id}
                className={`org-ann-card ${editingId === item.id ? 'is-editing' : ''}`}
              >
                {/* TOP ROW: Category, Status, Priority & Actions */}
                <div className="org-ann-card-top">
                  <div className="org-ann-card-badges">
                    <span className="org-ann-cat-badge">
                      {getTypeIcon(item.type)}
                      <span>{item.type}</span>
                    </span>
                    <StatusBadge status={status} size="sm" />
                    {getPriorityBadge(item.priority)}
                  </div>

                  <div className="org-ann-card-actions">
                    <button
                      type="button"
                      onClick={() => onViewAnnouncement(item)}
                      className="org-ann-icon-action"
                      title="View Announcement"
                      aria-label={`View ${item.subject}`}
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="org-ann-icon-action"
                      title="More actions"
                      aria-label={`Actions for ${item.subject}`}
                      aria-haspopup="menu"
                      aria-expanded={isMenuOpen}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <div
                        className={`org-ann-action-menu ${openUpwards ? 'open-up' : ''}`}
                        role="menu"
                        aria-label="Announcement actions"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onViewAnnouncement(item);
                          }}
                          className="org-ann-menu-item"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Announcement</span>
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onEditAnnouncement(item);
                            }}
                            className="org-ann-menu-item"
                          >
                            <Edit3 className="w-4 h-4" />
                            <span>Edit Announcement</span>
                          </button>
                        )}

                        {canPublish && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onPublishAnnouncement(item);
                            }}
                            className="org-ann-menu-item primary"
                          >
                            <Send className="w-4 h-4" />
                            <span>{isDraft ? 'Publish Draft' : 'Publish Now'}</span>
                          </button>
                        )}

                        {isDraft && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onScheduleAnnouncement(item);
                            }}
                            className="org-ann-menu-item"
                          >
                            <CalendarClock className="w-4 h-4" />
                            <span>Schedule Announcement</span>
                          </button>
                        )}

                        {isScheduled && (
                          <>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                onScheduleAnnouncement(item);
                              }}
                              className="org-ann-menu-item"
                            >
                              <CalendarClock className="w-4 h-4" />
                              <span>Reschedule Announcement</span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                onCancelScheduled(item);
                              }}
                              className="org-ann-menu-item"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Cancel Scheduled</span>
                            </button>
                          </>
                        )}

                        <div className="org-ann-menu-divider" />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDeleteAnnouncement(item);
                          }}
                          className="org-ann-menu-item danger"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Announcement</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* TITLE: Single-line crisp truncation */}
                <button
                  type="button"
                  onClick={() => onViewAnnouncement(item)}
                  className="org-ann-card-title"
                  title={item.subject}
                >
                  {item.subject}
                </button>

                {/* DESCRIPTION: Mandatory 2-line clamped preview */}
                <p className="org-ann-card-desc" title={item.message}>
                  {item.message}
                </p>

                {/* BOTTOM ROW: Target Audience, Author, Date */}
                <div className="org-ann-card-meta">
                  <div className="org-ann-meta-target" title={`Target: ${item.audience}`}>
                    <Users className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-primary)' }} />
                    <span>{item.audience}</span>
                  </div>

                  <div className="org-ann-meta-right">
                    <span className="org-ann-meta-chip">
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.author || 'Org Administration'}</span>
                    </span>
                    <span className="org-ann-meta-chip font-mono">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>{item.sentAt}</span>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination (preserves search & active filters) */}
      <div className="org-ann-pagination-wrap">
        <Pagination
          currentPage={currentPage}
          totalItems={announcements.length}
          pageSize={PAGE_SIZE}
          onPageChange={(page) => {
            setOpenMenuId(null);
            setCurrentPage(page);
          }}
        />
      </div>
    </section>
  );
};

export default AnnouncementHistoryList;
