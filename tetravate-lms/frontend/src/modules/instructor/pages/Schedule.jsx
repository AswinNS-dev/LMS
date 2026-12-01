import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  MapPin,
  Plus,
  Search,
  User,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { ClassFormModal } from '../components/teaching/ClassFormModal';
import { ClassStatusBadge } from '../components/teaching/ClassStatusBadge';
import {
  formatDateTime,
  formatDurationMinutes,
  formatTimeShort,
  isSameLocalDay,
  paginateItems,
} from '../components/teaching/scheduleUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  IconButton,
  Input,
  Select,
  Tooltip,
} from '../components/shared/ui';

const PAGE_SIZE = 10;

export function Schedule() {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({
    totalClasses: 0,
    upcomingClasses: 0,
    completedClasses: 0,
    cancelledClasses: 0,
    todayClasses: 0,
    thisWeekClasses: 0,
  });

  const [view, setView] = useState('month');
  const [anchorDate, setAnchorDate] = useState(() => new Date());

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('start_asc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, courseId, status, startDate, endDate, sort]);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : '';
      const endIso = endDate ? new Date(`${endDate}T23:59:59.999`).toISOString() : '';
      const res = await instructorApi.getClasses({
        courseId,
        status,
        search: debouncedSearch,
        startDate: startIso,
        endDate: endIso,
        sort,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Failed to load class schedule.');
        setLoading(false);
        return;
      }
      setClasses(res.data.classes || []);
      if (res.data.summary) setSummary(res.data.summary);
      setCourses(res.data.courses || []);
    } catch {
      setError('Unable to load class schedule right now.');
    } finally {
      setLoading(false);
    }
  }, [courseId, status, debouncedSearch, startDate, endDate, sort]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const shiftDate = (dir) => {
    const next = new Date(anchorDate);
    if (view === 'month') next.setMonth(next.getMonth() + dir);
    else if (view === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setDate(next.getDate() + dir);
    setAnchorDate(next);
  };

  const monthDays = useMemo(() => {
    const y = anchorDate.getFullYear();
    const m = anchorDate.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = first.getDay();
    return Array.from({ length: 42 }, (_, i) => new Date(y, m, 1 - startOffset + i));
  }, [anchorDate]);

  const weekDays = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  const handleSaveClass = async (payload) => {
    const res = editingClass?.id
      ? await instructorApi.updateClass(editingClass.id, payload)
      : await instructorApi.createClass(payload);

    if (res.success) {
      const conflicts = res.data?.conflicts || [];
      if (conflicts.length > 0) {
        setBanner({
          variant: 'warning',
          message: `Session saved, with an overlap against "${conflicts[0].title}" (${formatDateTime(
            conflicts[0].startTime
          )}).`,
        });
      } else {
        setBanner({
          variant: 'success',
          message: editingClass?.id ? 'Class session updated.' : 'Class session scheduled.',
        });
      }
      await loadClasses();
    }
    return res;
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setActionLoading(true);
    try {
      const res =
        confirmState.type === 'complete'
          ? await instructorApi.completeClass(confirmState.session.id)
          : await instructorApi.cancelClass(confirmState.session.id);

      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Unable to update class status.' });
      } else {
        setBanner({
          variant: 'success',
          message:
            confirmState.type === 'complete'
              ? `"${confirmState.session.title}" marked as Completed.`
              : `"${confirmState.session.title}" cancelled.`,
        });
        await loadClasses();
      }
    } catch {
      setBanner({ variant: 'error', message: 'Action failed due to a network or server error.' });
    } finally {
      setActionLoading(false);
      setConfirmState(null);
    }
  };

  const hasFilters = Boolean(
    searchInput.trim() ||
      courseId !== 'ALL' ||
      status !== 'ALL' ||
      startDate ||
      endDate ||
      sort !== 'start_asc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setStatus('ALL');
    setStartDate('');
    setEndDate('');
    setSort('start_asc');
    setPage(1);
  };

  const now = new Date();
  const upcomingClasses = useMemo(
    () => classes.filter((c) => c.status === 'SCHEDULED' && new Date(c.endTime) >= now),
    [classes]
  );
  const pastClasses = useMemo(
    () =>
      classes
        .filter((c) => c.status !== 'SCHEDULED' || new Date(c.endTime) < now)
        .sort((a, b) => new Date(b.startTime) - new Date(a.startTime)),
    [classes]
  );

  const dayClasses = useMemo(
    () => classes.filter((c) => isSameLocalDay(new Date(c.startTime), anchorDate)),
    [classes, anchorDate]
  );
  const paginatedList = useMemo(() => paginateItems(classes, page, PAGE_SIZE), [classes, page]);

  const periodLabel = useMemo(() => {
    if (view === 'day') {
      return anchorDate.toLocaleDateString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    if (view === 'week') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`;
    }
    return anchorDate.toLocaleDateString([], { month: 'long', year: 'numeric' });
  }, [view, anchorDate, weekDays]);

  const kpiCards = [
    { label: 'Total Classes', value: summary.totalClasses, icon: CalendarIcon, tone: 'accent' },
    { label: 'Today', value: summary.todayClasses ?? 0, icon: CalendarDays, tone: 'info' },
    { label: 'This Week', value: summary.thisWeekClasses ?? 0, icon: Clock, tone: 'accent' },
    { label: 'Upcoming', value: summary.upcomingClasses, icon: Video, tone: 'info' },
    { label: 'Completed', value: summary.completedClasses, icon: CheckCircle2, tone: 'success' },
    { label: 'Cancelled', value: summary.cancelledClasses, icon: XCircle, tone: 'error' },
  ];

  const renderSessionRow = (c) => {
    const isScheduled = c.status === 'SCHEDULED';
    const isPastScheduled = isScheduled && new Date(c.endTime) < now;
    return (
      <div key={c.id} className="inst-cls-session-row">
        <div className="inst-cls-session-info">
          <div className="inst-cls-session-badges">
            <Badge variant="info">{c.courseTitle}</Badge>
            <ClassStatusBadge status={c.status} />
            {isPastScheduled && <Badge variant="warning">Past End Time</Badge>}
            <Badge variant="neutral">
              {c.classType === 'ONLINE' ? <Video size={11} /> : <MapPin size={11} />}
              {c.classType}
            </Badge>
          </div>
          <Link to={`/instructor/classes/${c.id}`} className="inst-asg-card-title">
            {c.title}
          </Link>
          <div className="inst-cls-session-meta">
            <span>
              <CalendarIcon size={13} />
              {formatDateTime(c.startTime)} – {formatTimeShort(c.endTime)}
            </span>
            <span>
              <Clock size={13} />
              {formatDurationMinutes(c.durationMinutes)}
            </span>
            {c.instructorName && (
              <span>
                <User size={13} />
                {c.instructorName}
              </span>
            )}
            {c.location && (
              <span>
                <MapPin size={13} />
                {c.location}
              </span>
            )}
          </div>
        </div>

        <div className="inst-asg-card-actions">
          <Button as={Link} to={`/instructor/classes/${c.id}`} variant="secondary" size="sm">
            <Eye size={14} />
            Details
          </Button>
          {isScheduled && (
            <>
              <Tooltip content="Edit / Reschedule" placement="bottom">
                <IconButton
                  aria-label="Edit class"
                  onClick={() => {
                    setEditingClass(c);
                    setModalOpen(true);
                  }}
                >
                  <Edit3 size={14} />
                </IconButton>
              </Tooltip>
              <Tooltip content="Mark Completed" placement="bottom">
                <IconButton
                  aria-label="Mark class completed"
                  onClick={() =>
                    setConfirmState({
                      type: 'complete',
                      session: c,
                      title: 'Mark Class Completed',
                      message: `Mark "${c.title}" as Completed?`,
                      details: 'Completed sessions remain visible in history and attendance analytics.',
                      confirmLabel: 'Mark Completed',
                      variant: 'primary',
                    })
                  }
                >
                  <CheckCircle2 size={14} />
                </IconButton>
              </Tooltip>
              <Tooltip content="Cancel Class" placement="bottom">
                <IconButton
                  aria-label="Cancel class"
                  className="danger"
                  onClick={() =>
                    setConfirmState({
                      type: 'cancel',
                      session: c,
                      title: 'Cancel Class Session',
                      message: `Cancel "${c.title}"?`,
                      details: 'Cancelled classes are excluded from completed counts and attendance marking.',
                      confirmLabel: 'Cancel Class',
                      variant: 'destructive',
                    })
                  }
                >
                  <XCircle size={14} />
                </IconButton>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Classes & Schedule</h1>
          <p className="inst-asg-subheading">
            Plan live online or in-person sessions, manage reschedules, and track session completion across your courses.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button
            variant="primary"
            onClick={() => {
              setEditingClass(null);
              setModalOpen(true);
            }}
            disabled={courses.length === 0}
          >
            <Plus size={15} />
            Schedule Class
          </Button>
        </div>
      </div>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss notification" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="inst-quiz-kpi-grid">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} compact className="inst-asg-kpi-card">
              <div className="inst-asg-kpi-top">
                <span className="inst-asg-kpi-label">{item.label}</span>
                <span className={`inst-asg-kpi-icon tone-${item.tone}`}>
                  <Icon size={15} />
                </span>
              </div>
              <div className="inst-asg-kpi-value">{item.value}</div>
            </Card>
          );
        })}
      </div>

      {/* Calendar Navigation & View Bar */}
      <Card compact>
        <div className="inst-cls-toolbar">
          <div className="inst-cls-nav-group">
            <Button variant="secondary" size="sm" onClick={() => setAnchorDate(new Date())}>
              Today
            </Button>
            <IconButton aria-label="Previous period" onClick={() => shiftDate(-1)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton aria-label="Next period" onClick={() => shiftDate(1)}>
              <ChevronRight size={16} />
            </IconButton>
            <span className="inst-cls-period-label">{periodLabel}</span>
          </div>

          <div className="inst-cls-view-tabs" role="tablist" aria-label="Schedule view">
            {[
              { id: 'month', label: 'Month' },
              { id: 'week', label: 'Week' },
              { id: 'day', label: 'Day' },
              { id: 'list', label: 'List' },
            ].map((v) => (
              <Button
                key={v.id}
                variant={view === v.id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setView(v.id)}
              >
                {v.label}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Filters */}
      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search class title, course, or location..."
              className="inst-search-input"
              aria-label="Search classes"
            />
          </div>

          <Select value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label="Filter by course">
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="ALL">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>

          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Filter from date"
            title="From date"
            style={{ width: 'auto' }}
          />
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Filter to date"
            title="To date"
            style={{ width: 'auto' }}
          />

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort classes">
            <option value="start_asc">Date (Earliest)</option>
            <option value="start_desc">Date (Latest)</option>
            <option value="title_asc">Title (A–Z)</option>
            <option value="course_asc">Course (A–Z)</option>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {/* Main Calendar / Schedule Content */}
      {loading ? (
        <Card className="inst-skeleton" style={{ height: '280px' }} />
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadClasses}>
              Retry
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {view === 'month' && (
            <Card compact>
              {/* Desktop/Tablet 7-col Calendar */}
              <div className="inst-cls-month-grid">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="inst-cls-weekday-hdr">
                    {d}
                  </div>
                ))}
                {monthDays.map((day) => {
                  const daySessions = classes.filter((c) => isSameLocalDay(new Date(c.startTime), day));
                  const inMonth = day.getMonth() === anchorDate.getMonth();
                  const isToday = isSameLocalDay(day, now);
                  return (
                    <div
                      key={day.toISOString()}
                      className={`inst-cls-day-cell ${inMonth ? '' : 'is-outside'} ${
                        isToday ? 'is-today' : ''
                      }`}
                      onClick={() => {
                        setAnchorDate(day);
                        setView('day');
                      }}
                    >
                      <div className="inst-cls-day-num">{day.getDate()}</div>
                      <div className="inst-cls-day-events">
                        {daySessions.slice(0, 2).map((c) => (
                          <Link
                            key={c.id}
                            to={`/instructor/classes/${c.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className={`inst-cls-pill status-${c.status.toLowerCase()}`}
                            title={`${c.title} (${formatTimeShort(c.startTime)})`}
                          >
                            {formatTimeShort(c.startTime)} {c.title}
                          </Link>
                        ))}
                        {daySessions.length > 2 && (
                          <span className="inst-cls-more">+{daySessions.length - 2} more</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile Compact Month Agenda (<640px) */}
              <div className="inst-cls-mobile-agenda">
                {classes.filter(
                  (c) =>
                    new Date(c.startTime).getMonth() === anchorDate.getMonth() &&
                    new Date(c.startTime).getFullYear() === anchorDate.getFullYear()
                ).length === 0 ? (
                  <div className="inst-empty-state" style={{ padding: '1.5rem 1rem' }}>
                    <CalendarIcon size={26} className="inst-empty-icon" />
                    <p className="inst-text-muted">No classes scheduled in {periodLabel}.</p>
                  </div>
                ) : (
                  classes
                    .filter(
                      (c) =>
                        new Date(c.startTime).getMonth() === anchorDate.getMonth() &&
                        new Date(c.startTime).getFullYear() === anchorDate.getFullYear()
                    )
                    .map(renderSessionRow)
                )}
              </div>
            </Card>
          )}

          {view === 'week' && (
            <div className="inst-cls-week-grid">
              {weekDays.map((day) => {
                const daySessions = classes.filter((c) => isSameLocalDay(new Date(c.startTime), day));
                const isToday = isSameLocalDay(day, now);
                return (
                  <Card
                    key={day.toISOString()}
                    compact
                    className={`inst-cls-week-col ${isToday ? 'is-today' : ''}`}
                  >
                    <div className="inst-cls-week-day-hdr">
                      {day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                    </div>
                    {daySessions.length === 0 ? (
                      <div className="inst-asg-cell-sub">No classes</div>
                    ) : (
                      <div className="inst-cls-week-list">
                        {daySessions.map((c) => (
                          <Link
                            key={c.id}
                            to={`/instructor/classes/${c.id}`}
                            className={`inst-cls-week-item status-${c.status.toLowerCase()}`}
                          >
                            <div className="inst-asg-cell-primary">{c.title}</div>
                            <div className="inst-asg-cell-sub">
                              {formatTimeShort(c.startTime)} – {formatTimeShort(c.endTime)}
                            </div>
                            <div style={{ marginTop: '0.25rem' }}>
                              <ClassStatusBadge status={c.status} />
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          {view === 'day' && (
            <Card>
              <CardHeader>
                <CardTitle>Classes on {periodLabel}</CardTitle>
                <CardDescription>
                  {dayClasses.length} session{dayClasses.length !== 1 ? 's' : ''} scheduled
                </CardDescription>
              </CardHeader>

              {dayClasses.length === 0 ? (
                <div className="inst-empty-state" style={{ padding: '1.75rem 1rem' }}>
                  <CalendarIcon size={28} className="inst-empty-icon" />
                  <p className="inst-text-muted">No classes scheduled on this day.</p>
                </div>
              ) : (
                <div className="inst-cls-session-list">{dayClasses.map(renderSessionRow)}</div>
              )}
            </Card>
          )}

          {view === 'list' && (
            <Card>
              <CardHeader>
                <CardTitle>All Class Sessions ({classes.length})</CardTitle>
                <CardDescription>
                  Chronological list of scheduled, completed, and cancelled sessions matching your filters.
                </CardDescription>
              </CardHeader>

              {classes.length === 0 ? (
                <div className="inst-empty-state" style={{ padding: '1.75rem 1rem' }}>
                  <CalendarIcon size={28} className="inst-empty-icon" />
                  <p className="inst-text-muted">
                    {hasFilters
                      ? 'No classes match your active filters.'
                      : 'No classes have been scheduled yet.'}
                  </p>
                  {hasFilters && (
                    <div style={{ marginTop: '0.85rem' }}>
                      <Button variant="secondary" onClick={handleClearFilters}>
                        Clear Filters
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="inst-cls-session-list">{paginatedList.items.map(renderSessionRow)}</div>
                  {paginatedList.totalPages > 1 && (
                    <div className="inst-table-pagination" style={{ marginTop: '0.75rem' }}>
                      <span>
                        Showing page {paginatedList.safePage} of {paginatedList.totalPages} (
                        {classes.length} class{classes.length !== 1 ? 'es' : ''})
                      </span>
                      <div className="inst-pagination-controls">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={paginatedList.safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={paginatedList.safePage >= paginatedList.totalPages}
                          onClick={() => setPage((p) => Math.min(paginatedList.totalPages, p + 1))}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </Card>
          )}

          {/* Upcoming & Past Summaries */}
          <div className="inst-cls-split-grid">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Classes ({upcomingClasses.length})</CardTitle>
                <CardDescription>Active scheduled sessions ending in the future</CardDescription>
              </CardHeader>
              {upcomingClasses.length === 0 ? (
                <p className="inst-text-muted">No upcoming classes scheduled.</p>
              ) : (
                <div className="inst-cls-compact-list">
                  {upcomingClasses.slice(0, 5).map((c) => (
                    <div key={c.id} className="inst-cls-compact-item">
                      <div>
                        <Link to={`/instructor/classes/${c.id}`} className="inst-asg-table-link">
                          {c.title}
                        </Link>
                        <div className="inst-asg-cell-sub">{c.courseTitle}</div>
                      </div>
                      <span className="inst-asg-cell-sub">{formatDateTime(c.startTime)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Past & Closed Classes ({pastClasses.length})</CardTitle>
                <CardDescription>Completed, cancelled, or past-end scheduled sessions</CardDescription>
              </CardHeader>
              {pastClasses.length === 0 ? (
                <p className="inst-text-muted">No past class sessions recorded.</p>
              ) : (
                <div className="inst-cls-compact-list">
                  {pastClasses.slice(0, 5).map((c) => (
                    <div key={c.id} className="inst-cls-compact-item">
                      <div>
                        <Link to={`/instructor/classes/${c.id}`} className="inst-asg-table-link">
                          {c.title}
                        </Link>
                        <div className="inst-asg-cell-sub">
                          {c.courseTitle} · {formatDateTime(c.startTime)}
                        </div>
                      </div>
                      <ClassStatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {modalOpen && (
        <ClassFormModal
          courses={courses}
          existingClasses={classes}
          initialData={editingClass}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveClass}
        />
      )}

      {confirmState && (
        <ConfirmDialog
          open
          title={confirmState.title}
          message={confirmState.message}
          details={confirmState.details}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          loading={actionLoading}
          onConfirm={executeConfirmedAction}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
