import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  CALENDAR_STORAGE_KEY,
  buildInitialCalendarEvents,
  getEventStatus,
  toIsoDate,
} from '../data/academicCalendarMockData';

const loadSavedEvents = () => {
  if (typeof window === 'undefined') return buildInitialCalendarEvents();
  try {
    const raw = window.localStorage.getItem(CALENDAR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback silently to default seed dataset
  }
  return buildInitialCalendarEvents();
};

export function useAcademicCalendar(showToast) {
  const [events, setEvents] = useState(loadSavedEvents);
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'day' | 'agenda'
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

  useEffect(() => {
    try {
      window.localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(events));
    } catch {
      // ignore storage quota failures in private browsing
    }
  }, [events]);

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
    return {
      total: enrichedEvents.length,
      upcoming,
      ongoing,
      completed,
    };
  }, [enrichedEvents]);

  const filteredEvents = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return enrichedEvents
      .filter((ev) => {
        if (q) {
          const haystack = `${ev.title} ${ev.description || ''} ${ev.category} ${ev.courseCode || ''} ${ev.courseName || ''} ${ev.batchName || ''} ${ev.location || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (filters.category !== 'ALL' && ev.category !== filters.category) return false;
        if (filters.audience !== 'ALL' && ev.targetAudience !== filters.audience) return false;
        if (filters.courseId !== 'ALL' && ev.courseId !== filters.courseId && ev.courseCode !== filters.courseId) return false;
        if (filters.batchId !== 'ALL' && ev.batchId !== filters.batchId && ev.batchCode !== filters.batchId) return false;

        const evEnd = ev.endDate || ev.startDate;
        if (filters.dateFrom && evEnd < filters.dateFrom) return false;
        if (filters.dateTo && ev.startDate > filters.dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
        if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
        return (a.startTime || '').localeCompare(b.startTime || '');
      });
  }, [enrichedEvents, filters]);

  const hasActiveFilters = useMemo(() => {
    return (
      filters.search.trim() !== '' ||
      filters.category !== 'ALL' ||
      filters.audience !== 'ALL' ||
      filters.courseId !== 'ALL' ||
      filters.batchId !== 'ALL' ||
      filters.dateFrom !== '' ||
      filters.dateTo !== ''
    );
  }, [filters]);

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
    (payload) => {
      const next = {
        ...payload,
        id: `evt-${Date.now()}`,
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      setEvents((prev) => [next, ...prev]);
      setSelectedDate(next.startDate);
      if (showToast) showToast(`Event "${next.title}" added to Academic Calendar`);
      return next;
    },
    [showToast]
  );

  const updateEvent = useCallback(
    (eventId, payload) => {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? { ...ev, ...payload, id: eventId } : ev))
      );
      if (showToast) showToast(`Event "${payload.title}" updated`);
    },
    [showToast]
  );

  const deleteEvent = useCallback(
    (eventId) => {
      setEvents((prev) => {
        const target = prev.find((e) => e.id === eventId);
        if (showToast && target) showToast(`Removed event "${target.title}"`, 'info');
        return prev.filter((e) => e.id !== eventId);
      });
    },
    [showToast]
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
        } else if (viewMode === 'day') {
          next.setDate(next.getDate() + direction);
        } else {
          next.setMonth(next.getMonth() + direction);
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
