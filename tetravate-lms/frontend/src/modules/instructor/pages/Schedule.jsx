import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Search,
  Video,
  MapPin,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { ClassFormModal } from '../components/teaching/ClassFormModal';

const controlStyle = {
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

const STATUS_BADGE = {
  SCHEDULED: 'inst-badge inst-badge-info',
  COMPLETED: 'inst-badge inst-badge-success',
  CANCELLED: 'inst-badge inst-badge-error',
};

export function Schedule() {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [view, setView] = useState('month');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [courseId, setCourseId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await instructorApi.getClasses({ courseId, status, search });
    if (res.success && res.data) {
      setClasses(res.data.classes || []);
      setSummary(res.data.summary || {});
      setCourses(res.data.courses || []);
    } else {
      setError(res.message || 'Failed to load class schedule');
    }
    setLoading(false);
  }, [courseId, status, search]);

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

  const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const getMonthDays = () => {
    const y = anchorDate.getFullYear();
    const m = anchorDate.getMonth();
    const first = new Date(y, m, 1);
    const startOffset = first.getDay();
    const days = [];
    for (let i = -startOffset; i < 42 - startOffset; i += 1) {
      days.push(new Date(y, m, 1 + i));
    }
    return days;
  };

  const getWeekDays = () => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const upcomingClasses = classes.filter(
    (c) => c.status === 'SCHEDULED' && new Date(c.endTime) >= new Date()
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="inst-btn-secondary" onClick={() => setAnchorDate(new Date())}>Today</button>
          <button type="button" className="inst-icon-btn" onClick={() => shiftDate(-1)} aria-label="Previous"><ChevronLeft size={16} /></button>
          <button type="button" className="inst-icon-btn" onClick={() => shiftDate(1)} aria-label="Next"><ChevronRight size={16} /></button>
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '16px', marginLeft: '0.25rem' }}>
            {anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['month', 'week', 'day', 'list'].map((v) => (
            <button
              key={v}
              type="button"
              className={view === v ? 'inst-btn-primary' : 'inst-btn-secondary'}
              onClick={() => setView(v)}
              style={{ textTransform: 'capitalize' }}
            >
              {v}
            </button>
          ))}
          <button type="button" className="inst-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Schedule Class
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Total Classes</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700 }}>{summary.totalClasses || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Upcoming</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)' }}>{summary.upcomingClasses || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Completed</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{summary.completedClasses || 0}</div>
        </div>
        <div className="inst-card">
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>Cancelled</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-error)' }}>{summary.cancelledClasses || 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search class title..." style={{ ...controlStyle, width: '100%', paddingLeft: '2.25rem' }} />
        </div>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
          <option value="ALL">All Courses</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={controlStyle}>
          <option value="ALL">All Statuses</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={loadClasses}><RefreshCw size={14} /> Retry</button>
        </div>
      )}

      {!error && loading && <div className="inst-card" style={{ height: '240px', opacity: 0.65 }} />}

      {!error && !loading && view === 'month' && (
        <div className="inst-card" style={{ padding: '0.75rem', overflowX: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(105px, 1fr))', gap: '4px' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} style={{ padding: '0.4rem', fontSize: '11.5px', fontWeight: 700, color: 'var(--color-text-muted)', textAlign: 'center' }}>{d}</div>
            ))}
            {getMonthDays().map((day) => {
              const dayClasses = classes.filter((c) => isSameDay(new Date(c.startTime), day));
              const inMonth = day.getMonth() === anchorDate.getMonth();
              return (
                <div
                  key={day.toISOString()}
                  onClick={() => { setAnchorDate(day); setView('day'); }}
                  style={{
                    minHeight: '86px',
                    padding: '0.4rem',
                    borderRadius: '6px',
                    border: '1px solid var(--color-border)',
                    background: inMonth ? 'var(--color-bg-surface)' : 'var(--color-bg-subtle)',
                    opacity: inMonth ? 1 : 0.55,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '0.25rem' }}>{day.getDate()}</div>
                  {dayClasses.slice(0, 2).map((c) => (
                    <Link
                      key={c.id}
                      to={`/instructor/classes/${c.id}`}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        display: 'block',
                        fontSize: '11px',
                        padding: '2px 4px',
                        borderRadius: '4px',
                        background: 'var(--color-primary-soft)',
                        color: 'var(--color-primary)',
                        marginBottom: '2px',
                        textDecoration: 'none',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.title}
                    </Link>
                  ))}
                  {dayClasses.length > 2 && <div style={{ fontSize: '10.5px', color: 'var(--color-text-muted)' }}>+{dayClasses.length - 2} more</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!error && !loading && view === 'week' && (
        <div className="inst-card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
          {getWeekDays().map((day) => {
            const dayClasses = classes.filter((c) => isSameDay(new Date(c.startTime), day));
            return (
              <div key={day.toISOString()} style={{ padding: '0.75rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)' }}>
                <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '0.5rem' }}>
                  {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
                {dayClasses.length === 0 ? (
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>No classes</div>
                ) : (
                  dayClasses.map((c) => (
                    <Link key={c.id} to={`/instructor/classes/${c.id}`} style={{ display: 'block', padding: '0.45rem', borderRadius: '6px', background: 'var(--color-bg-surface)', border: '1px solid var(--color-border)', marginBottom: '0.4rem', textDecoration: 'none', color: 'var(--color-text-primary)', fontSize: '12.5px' }}>
                      <div style={{ fontWeight: 600 }}>{c.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{new Date(c.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </Link>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {!error && !loading && (view === 'day' || view === 'list') && (
        <div className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h3 className="inst-card-title">
            {view === 'day'
              ? `Classes on ${anchorDate.toLocaleDateString()}`
              : 'All Scheduled Classes'}
          </h3>
          {(view === 'day' ? classes.filter((c) => isSameDay(new Date(c.startTime), anchorDate)) : classes).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
              <CalendarIcon size={28} style={{ marginBottom: '0.5rem' }} />
              <div>No classes found for this selection.</div>
            </div>
          ) : (
            (view === 'day' ? classes.filter((c) => isSameDay(new Date(c.startTime), anchorDate)) : classes).map((c) => (
              <Link
                key={c.id}
                to={`/instructor/classes/${c.id}`}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.85rem', borderRadius: '8px', background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)', textDecoration: 'none', color: 'inherit' }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>{c.title}</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                    {c.courseTitle} · {new Date(c.startTime).toLocaleString()} – {new Date(c.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="inst-badge inst-badge-info">
                    {c.classType === 'ONLINE' ? <Video size={12} /> : <MapPin size={12} />} {c.classType}
                  </span>
                  <span className={STATUS_BADGE[c.status] || 'inst-badge'}>{c.status}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {/* Upcoming Classes */}
      <div className="inst-card">
        <h3 className="inst-card-title" style={{ marginBottom: '0.75rem' }}>Upcoming Classes</h3>
        {upcomingClasses.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>No upcoming classes scheduled.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {upcomingClasses.slice(0, 5).map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
                <div>
                  <Link to={`/instructor/classes/${c.id}`} style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}>{c.title}</Link>
                  <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>({c.courseTitle})</span>
                </div>
                <span style={{ color: 'var(--color-text-muted)', fontSize: '12px' }}>{new Date(c.startTime).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <ClassFormModal
          courses={courses}
          onClose={() => setModalOpen(false)}
          onSave={async (payload) => {
            const res = await instructorApi.createClass(payload);
            if (res.success) loadClasses();
            return res;
          }}
        />
      )}
    </div>
  );
}
