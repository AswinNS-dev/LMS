import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Button,
  Card,
  ConfirmDialog,
  FormAlert,
  IconButton,
  Input,
  Select,
  Tooltip,
} from '../components/shared/ui';
import { AnnouncementFormModal } from '../components/teaching/AnnouncementFormModal';
import {
  AnnouncementPriorityBadge,
  AnnouncementStatusBadge,
} from '../components/teaching/AnnouncementBadges';
import { formatDateTime, paginateItems } from '../components/teaching/announcementUtils';

const PAGE_SIZE = 9;

const CONFIRM_COPY = {
  publish: {
    title: 'Publish Announcement',
    confirmLabel: 'Publish',
    variant: 'primary',
    buildMessage: (item) =>
      `Publish "${item.title}" to learners enrolled in ${item.courseTitle || 'this course'}?`,
    details: 'Published announcements become visible immediately to the target course learners.',
  },
  unpublish: {
    title: 'Move Announcement to Draft',
    confirmLabel: 'Move to Draft',
    variant: 'warning',
    buildMessage: (item) => `Move "${item.title}" back to Draft?`,
    details: 'Learners will no longer see this announcement until it is published again.',
  },
  restore: {
    title: 'Restore Announcement to Draft',
    confirmLabel: 'Restore to Draft',
    variant: 'primary',
    buildMessage: (item) => `Restore "${item.title}" from Archive back to Draft?`,
    details: 'You can edit and republish the announcement after restoring it.',
  },
  archive: {
    title: 'Archive Announcement',
    confirmLabel: 'Archive',
    variant: 'destructive',
    buildMessage: (item) => `Archive "${item.title}"?`,
    details: 'Archived announcements are read-only until restored to Draft.',
  },
};

export function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({
    totalAnnouncements: 0,
    draftCount: 0,
    publishedCount: 0,
    archivedCount: 0,
    urgentCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [courseId, setCourseId] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('created_desc');
  const [page, setPage] = useState(1);

  const [modalState, setModalState] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAnnouncements({
        courseId: courseId || undefined,
        status: status || undefined,
        priority: priority || undefined,
        search: debouncedSearch || undefined,
        sort: sort || undefined,
      });
      const data = res?.data || {};
      setAnnouncements(data.announcements || []);
      setCourses(data.courses || []);
      setSummary(
        data.summary || {
          totalAnnouncements: (data.announcements || []).length,
          draftCount: 0,
          publishedCount: 0,
          archivedCount: 0,
          urgentCount: 0,
        }
      );
    } catch (err) {
      setError(err.message || 'Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }, [courseId, status, priority, debouncedSearch, sort]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const hasActiveFilters = Boolean(
    courseId || status || priority || searchInput.trim() || sort !== 'created_desc'
  );

  const handleClearFilters = () => {
    setCourseId('');
    setStatus('');
    setPriority('');
    setSearchInput('');
    setDebouncedSearch('');
    setSort('created_desc');
    setPage(1);
  };

  const paged = useMemo(
    () => paginateItems(announcements, page, PAGE_SIZE),
    [announcements, page]
  );

  const handleSave = async (payload) => {
    if (modalState?.mode === 'edit' && modalState.item) {
      await instructorApi.updateAnnouncement(modalState.item.id, payload);
      setBanner({ variant: 'success', message: 'Announcement updated.' });
    } else {
      await instructorApi.createAnnouncement(payload);
      setBanner({
        variant: 'success',
        message:
          payload.status === 'PUBLISHED'
            ? 'Announcement created and published.'
            : 'Announcement saved as draft.',
      });
    }
    setModalState(null);
    await loadAnnouncements();
  };

  const handleConfirmStatusChange = async () => {
    if (!confirmAction) return;
    const { type, item } = confirmAction;
    setActionLoading(true);
    setBanner(null);
    try {
      if (type === 'publish') {
        await instructorApi.publishAnnouncement(item.id);
        setBanner({ variant: 'success', message: `"${item.title}" published.` });
      } else if (type === 'unpublish' || type === 'restore') {
        await instructorApi.unpublishAnnouncement(item.id);
        setBanner({ variant: 'success', message: `"${item.title}" moved to Draft.` });
      } else if (type === 'archive') {
        await instructorApi.archiveAnnouncement(item.id);
        setBanner({ variant: 'success', message: `"${item.title}" archived.` });
      }
      setConfirmAction(null);
      await loadAnnouncements();
    } catch (err) {
      setBanner({ variant: 'error', message: err.message || 'Action failed.' });
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  const confirmCopy = confirmAction ? CONFIRM_COPY[confirmAction.type] : null;

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Announcements</h1>
          <p className="inst-asg-subheading">
            Publish and manage course-wide updates for your enrolled learners.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button
            variant="primary"
            onClick={() => setModalState({ mode: 'create', item: null })}
            disabled={courses.length === 0}
          >
            <Plus size={16} />
            New Announcement
          </Button>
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

      <div className="inst-quiz-kpi-grid">
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Total Announcements</span>
            <span className="inst-asg-kpi-icon tone-accent">
              <Megaphone size={16} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.totalAnnouncements}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Published</span>
            <span className="inst-asg-kpi-icon tone-success">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.publishedCount}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Drafts</span>
            <span className="inst-asg-kpi-icon tone-warning">
              <FileEdit size={16} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.draftCount}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Archived</span>
            <span className="inst-asg-kpi-icon tone-neutral">
              <Archive size={16} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.archivedCount}</div>
        </Card>
        <Card compact className="inst-asg-kpi-card">
          <div className="inst-asg-kpi-top">
            <span className="inst-asg-kpi-label">Urgent</span>
            <span className="inst-asg-kpi-icon tone-error">
              <AlertTriangle size={16} />
            </span>
          </div>
          <div className="inst-asg-kpi-value">{summary.urgentCount}</div>
        </Card>
      </div>

      <div className="inst-filter-bar">
        <div className="inst-search-wrap">
          <Search size={15} className="inst-search-icon" />
          <Input
            className="inst-search-input"
            placeholder="Search title, message, or course..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search announcements"
          />
        </div>

        <Select
          value={courseId}
          onChange={(e) => {
            setCourseId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by course"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>

        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </Select>

        <Select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by priority"
        >
          <option value="">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="IMPORTANT">Important</option>
          <option value="NORMAL">Normal</option>
        </Select>

        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort announcements"
        >
          <option value="created_desc">Newest Created</option>
          <option value="created_asc">Oldest Created</option>
          <option value="published_desc">Recently Published</option>
          <option value="priority_desc">Priority (Urgent First)</option>
          <option value="title_asc">Title (A–Z)</option>
        </Select>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            <X size={14} />
            Clear Filters
          </Button>
        )}
      </div>

      {loading ? (
        <div className="inst-asg-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="inst-skeleton" style={{ height: 220, borderRadius: 12 }} />
          ))}
        </div>
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">
            <span>{error}</span>
          </FormAlert>
          <div style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={loadAnnouncements}>
              <RefreshCw size={15} />
              Retry
            </Button>
          </div>
        </Card>
      ) : paged.totalItems === 0 ? (
        <Card className="inst-empty-state">
          <div className="inst-empty-icon">
            <Megaphone size={28} />
          </div>
          <h3>{hasActiveFilters ? 'No matching announcements' : 'No announcements yet'}</h3>
          <p className="inst-text-muted">
            {hasActiveFilters
              ? 'Try adjusting your search or filter criteria.'
              : 'Create an announcement to notify enrolled learners in your courses.'}
          </p>
          {hasActiveFilters ? (
            <Button variant="secondary" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          ) : (
            courses.length > 0 && (
              <Button
                variant="primary"
                onClick={() => setModalState({ mode: 'create', item: null })}
              >
                <Plus size={16} />
                Create Announcement
              </Button>
            )
          )}
        </Card>
      ) : (
        <>
          <div className="inst-asg-grid">
            {paged.items.map((item) => (
              <Card key={item.id} className="inst-asg-card">
                <div className="inst-asg-card-header">
                  <span className="inst-asg-course-pill" title={item.courseTitle}>
                    {item.courseTitle || 'Course'}
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <AnnouncementPriorityBadge priority={item.priority} />
                    <AnnouncementStatusBadge status={item.status} />
                  </div>
                </div>

                <div className="inst-asg-card-body">
                  <Link
                    to={`/instructor/announcements/${item.id}`}
                    className="inst-asg-card-title"
                  >
                    {item.title}
                  </Link>
                  <p className="inst-asg-card-desc">{item.content}</p>

                  <div className="inst-asg-card-meta">
                    <span>
                      <Users size={13} /> Enrolled learners
                    </span>
                    <span>
                      <Clock size={13} />{' '}
                      {item.publishedAt
                        ? `Published ${formatDateTime(item.publishedAt)}`
                        : `Created ${formatDateTime(item.createdAt)}`}
                    </span>
                  </div>
                </div>

                <div className="inst-asg-card-footer">
                  <div className="inst-asg-card-links">
                    <Link
                      to={`/instructor/announcements/${item.id}`}
                      className="inst-back-link"
                    >
                      <Eye size={14} /> Details
                    </Link>
                  </div>

                  <div className="inst-asg-card-actions">
                    {item.status !== 'ARCHIVED' && (
                      <Tooltip content="Edit announcement" placement="bottom">
                        <IconButton
                          aria-label={`Edit ${item.title}`}
                          size="sm"
                          onClick={() => setModalState({ mode: 'edit', item })}
                        >
                          <Pencil size={14} />
                        </IconButton>
                      </Tooltip>
                    )}

                    {item.status === 'DRAFT' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setConfirmAction({ type: 'publish', item })}
                      >
                        <Send size={13} /> Publish
                      </Button>
                    )}

                    {item.status === 'PUBLISHED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmAction({ type: 'unpublish', item })}
                      >
                        <RotateCcw size={13} /> Unpublish
                      </Button>
                    )}

                    {item.status === 'ARCHIVED' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmAction({ type: 'restore', item })}
                      >
                        <RotateCcw size={13} /> Restore
                      </Button>
                    ) : (
                      <Tooltip content="Archive announcement" placement="bottom">
                        <IconButton
                          aria-label={`Archive ${item.title}`}
                          size="sm"
                          className="danger"
                          onClick={() => setConfirmAction({ type: 'archive', item })}
                        >
                          <Archive size={14} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="inst-table-pagination">
            <span className="inst-text-muted">
              Showing {paged.startIndex + 1}–{paged.endIndex} of {paged.totalItems} announcements
            </span>
            {paged.totalPages > 1 && (
              <div className="inst-pagination-controls">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={paged.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="inst-text-muted">
                  Page {paged.page} of {paged.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={paged.page >= paged.totalPages}
                  onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {modalState && (
        <AnnouncementFormModal
          courses={courses}
          initialData={modalState.item}
          onClose={() => setModalState(null)}
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmCopy?.title || ''}
        message={confirmAction ? confirmCopy.buildMessage(confirmAction.item) : ''}
        details={confirmCopy?.details}
        confirmLabel={confirmCopy?.confirmLabel || 'Confirm'}
        variant={confirmCopy?.variant || 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => !actionLoading && setConfirmAction(null)}
      />
    </div>
  );
}
