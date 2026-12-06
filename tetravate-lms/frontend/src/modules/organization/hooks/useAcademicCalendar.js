import { useState, useMemo, useCallback, useEffect } from 'react';
import { organizationApi } from '../services/organizationApi';

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getEventStatus(ev, now = new Date()) {
  const today = toIsoDate(now);
  const start = String(ev.startDate || '').split('T')[0];
  const end = String(ev.endDate || ev.startDate || '').split('T')[0];
  if (end < today) return 'Completed';
  if (start <= today && end >= today) return 'Ongoing';
  return 'Upcoming';
}

function mapEvent(ev) {
  return {
    id: ev.id,
    title: ev.title,
    category: ev.eventType || 'ACADEMIC',
    eventType: ev.eventType || 'ACADEMIC',
    courseId: ev.courseId || '',
    courseName: ev.courseTitle || '',
    batchId: ev.batchId || '',
    batchName: ev.batchName || '',
    startDate: ev.startDate ? String(ev.startDate).split('T')[0] : toIsoDate(new Date()),
    endDate: ev.endDate ? String(ev.endDate).split('T')[0] : '',
    description: ev.description || '',
    targetAudience: 'ALL',
    allDay: true,
    startTime: '',
  };
}

export function useAcademicCalendar(showToast) {
  const [events, setEvents] = useState([]);
  const [viewMode, setViewMode] = useState('month');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => toIsoDate(new Date()));

  const [filters, setFilters] = useState({
    search: '',
    category: 'ALL',
    audience: 'ALL',
    courseId: 'ALL',
    batchId: 'ALL',
    dateFrom: '',
    dateTo: '',
  });

  const loadEvents = useCallback(async () => {
    const res = await organizationApi.getCalendarEvents();
    if (res.success && res.data?.events) {
      setEvents(res.data.events.map(mapEvent));
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const enrichedEvents = useMemo(() => {
    const now = new Date();
    return events.map((ev) => ({
      ...ev,
      status: getEventStatus(ev, now),
    }));
  }, [events]);

  const kpis = useMemo(() => {
    let upcoming = 0;
    let ongoing = 0;
    let completed = 0;
    for (const ev of enrichedEvents) {
      if (ev.status === 'Upcoming') upcoming += 1;
      else if (ev.status === 'Ongoing') ongoing += 1;
      else completed += 1;
    }
    return { total: enrichedEvents.length, upcoming, ongoing, completed };
  }, [enrichedEvents]);

  const filteredEvents = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return enrichedEvents
      .filter((ev) => {
        if (q) {
          const haystack = `${ev.title} ${ev.description || ''} ${ev.category} ${ev.courseName || ''} ${ev.batchName || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (filters.category !== 'ALL' && ev.category !== filters.category) return false;
        if (filters.courseId !== 'ALL' && ev.courseId !== filters.courseId) return false;
        if (filters.batchId !== 'ALL' && ev.batchId !== filters.batchId) return false;
        const evEnd = ev.endDate || ev.startDate;
        if (filters.dateFrom && evEnd < filters.dateFrom) return false;
        if (filters.dateTo && ev.startDate > filters.dateTo) return false;
        return true;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [enrichedEvents, filters]);

  const hasActiveFilters = useMemo(
    () =>
      filters.search.trim() !== '' ||
      filters.category !== 'ALL' ||
      filters.audience !== 'ALL' ||
      filters.courseId !== 'ALL' ||
      filters.batchId !== 'ALL' ||
      filters.dateFrom !== '' ||
      filters.dateTo !== '',
    [filters]
  );

  const clearFilters = useCallback(() => {
    setFilters({
      search: '',
      category: 'ALL',
      audience: 'ALL',
      courseId: 'ALL',
      batchId: 'ALL',
      dateFrom: '',
      dateTo: '',
    });
  }, []);

  const createEvent = useCallback(
    async (payload) => {
      const res = await organizationApi.createCalendarEvent({
        title: payload.title,
        eventType: (payload.category || payload.eventType || 'ACADEMIC').toUpperCase(),
        courseId: payload.courseId || null,
        batchId: payload.batchId || null,
        startDate: payload.startDate,
        endDate: payload.endDate || null,
        description: payload.description || '',
      });
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to create event', 'error');
        return null;
      }
      await loadEvents();
      if (showToast) showToast(`Event "${payload.title}" created`);
      return res.data;
    },
    [loadEvents, showToast]
  );

  const updateEvent = useCallback(
    async (eventId, payload) => {
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? { ...ev, ...payload } : ev)));
      if (showToast) showToast(`Event "${payload.title}" updated`);
    },
    [showToast]
  );

  const deleteEvent = useCallback(
    async (eventId) => {
      const res = await organizationApi.deleteCalendarEvent(eventId);
      if (!res.success) {
        if (showToast) showToast(res.message || 'Failed to delete event', 'error');
        return;
      }
      await loadEvents();
      if (showToast) showToast('Event removed', 'info');
    },
    [loadEvents, showToast]
  );

  const goToday = useCallback(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(toIsoDate(now));
  }, []);

  const stepPeriod = useCallback(
    (direction) => {
      setCurrentDate((prev) => {
        const next = new Date(prev);
        if (viewMode === 'month') {
          next.setDate(1);
          next.setMonth(next.getMonth() + direction);
        } else if (viewMode === 'week') {
          next.setDate(next.getDate() + direction * 7);
        } else {
          next.setDate(next.getDate() + direction);
        }
        setSelectedDate(toIsoDate(next));
        return next;
      });
    },
    [viewMode]
  );

  const selectDate = useCallback((iso) => {
    setSelectedDate(iso);
    const [y, m, d] = iso.split('-').map(Number);
    setCurrentDate(new Date(y, m - 1, d));
  }, []);

  return {
    events: enrichedEvents,
    filteredEvents,
    kpis,
    viewMode,
    setViewMode,
    currentDate,
    selectedDate,
    selectDate,
    goToday,
    stepPeriod,
    filters,
    setFilters,
    hasActiveFilters,
    clearFilters,
    createEvent,
    updateEvent,
    deleteEvent,
  };
}
