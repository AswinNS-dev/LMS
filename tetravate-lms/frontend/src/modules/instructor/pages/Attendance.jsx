import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  Info,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { MarkAttendance } from './MarkAttendance';
import {
  ATTENDANCE_RULE_NOTE,
  formatDateTime,
  paginateItems,
} from '../components/teaching/attendanceUtils';
import {
  Badge,
  Button,
  Card,
  FormAlert,
  Input,
  Select,
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/shared/ui';

const PAGE_SIZE = 10;

export function Attendance() {
  const [searchParams] = useSearchParams();
  const classIdParam = searchParams.get('classId');

  const [summary, setSummary] = useState({
    totalEligibleSessions: 0,
    totalSessions: 0,
    sessionsAwaitingAttendance: 0,
    totalRecords: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    attendancePercentage: null,
  });
  const [sessions, setSessions] = useState([]);
  const [courses, setCourses] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, courseId, startDate, endDate]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : '';
      const endIso = endDate ? new Date(`${endDate}T23:59:59.999`).toISOString() : '';
      const res = await instructorApi.getAttendanceSummary({
        courseId,
        search: debouncedSearch,
        startDate: startIso,
        endDate: endIso,
      });
      if (!res.success || !res.data) {
        setError(res.message || 'Failed to load attendance overview.');
        setLoading(false);
        return;
      }
      if (res.data.summary) setSummary(res.data.summary);
      setSessions(res.data.sessions || []);
      setCourses(res.data.courses || []);
    } catch {
      setError('Unable to load attendance overview right now.');
    } finally {
      setLoading(false);
    }
  }, [courseId, debouncedSearch, startDate, endDate]);

  useEffect(() => {
    if (!classIdParam) loadData();
  }, [classIdParam, loadData]);

  if (classIdParam) {
    return <MarkAttendance />;
  }

  const hasFilters = Boolean(searchInput.trim() || courseId !== 'ALL' || startDate || endDate);

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(sessions, page, PAGE_SIZE), [sessions, page]);

  const kpiCards = [
    {
      label: 'Recorded Sessions',
      value: summary.totalSessions,
      icon: Calendar,
      tone: 'accent',
    },
    {
      label: 'Awaiting Attendance',
      value: summary.sessionsAwaitingAttendance ?? 0,
      icon: Clock,
      tone: (summary.sessionsAwaitingAttendance ?? 0) > 0 ? 'warning' : 'neutral',
    },
    { label: 'Total Records', value: summary.totalRecords, icon: ClipboardList, tone: 'info' },
    { label: 'Present', value: summary.presentCount, icon: CheckCircle2, tone: 'success' },
    { label: 'Absent', value: summary.absentCount, icon: AlertCircle, tone: 'error' },
    {
      label: 'Late / Excused',
      value: (summary.lateCount || 0) + (summary.excusedCount || 0),
      icon: Users,
      tone: 'warning',
    },
    {
      label: 'Attendance Rate',
      value:
        summary.attendancePercentage !== null && summary.attendancePercentage !== undefined
          ? `${summary.attendancePercentage}%`
          : '—',
      icon: UserCheck,
      tone: 'accent',
    },
  ];

  return (
    <div className="inst-page">
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Attendance Overview</h1>
          <p className="inst-asg-subheading">
            Track session attendance coverage, mark learners in bulk, and review course attendance rates.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button as={Link} to="/instructor/attendance/history" variant="secondary">
            <History size={15} />
            Attendance History & Export
          </Button>
          <Button as={Link} to="/instructor/attendance/mark" variant="primary">
            <UserCheck size={15} />
            Mark Attendance
          </Button>
        </div>
      </div>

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

      <FormAlert variant="info">
        <span className="inst-asg-inline-date">
          <Info size={14} style={{ flexShrink: 0 }} />
          <span>{ATTENDANCE_RULE_NOTE}</span>
        </span>
      </FormAlert>

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search session or course..."
              className="inst-search-input"
              aria-label="Search sessions"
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

          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="From date"
            style={{ width: 'auto' }}
          />
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="To date"
            style={{ width: 'auto' }}
          />

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {loading ? (
        <Card className="inst-skeleton" style={{ height: '240px' }} />
      ) : error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">{error}</FormAlert>
          <div style={{ marginTop: '1rem' }}>
            <Button variant="secondary" onClick={loadData}>
              Retry
            </Button>
          </div>
        </Card>
      ) : sessions.length === 0 ? (
        <Card className="inst-empty-state">
          <UserCheck size={32} className="inst-empty-icon" />
          <h3>{hasFilters ? 'No matching non-cancelled sessions' : 'No class sessions found'}</h3>
          <p className="inst-text-muted">
            {hasFilters
              ? 'Try clearing or adjusting your active filters.'
              : 'Schedule a non-cancelled class session first to begin recording attendance.'}
          </p>
          {hasFilters && (
            <div style={{ marginTop: '1rem' }}>
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <Card className="inst-asg-table-card">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Session / Course</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Class Status</TableHeaderCell>
                  <TableHeaderCell>Marked / Active Enrolled</TableHeaderCell>
                  <TableHeaderCell>P / A / L / E</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.items.map((s) => (
                  <TableRow key={s.classSessionId}>
                    <TableCell>
                      <Link
                        to={`/instructor/classes/${s.classSessionId}`}
                        className="inst-asg-table-link"
                      >
                        {s.classTitle}
                      </Link>
                      <div className="inst-asg-cell-sub">{s.courseTitle}</div>
                    </TableCell>
                    <TableCell className="inst-asg-cell-sub">
                      {formatDateTime(s.startTime)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.classStatus === 'COMPLETED' ? 'success' : 'info'}>
                        {s.classStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <strong>{s.totalMarked}</strong>
                      <span className="inst-text-muted"> / {s.activeEnrolled ?? '—'}</span>
                    </TableCell>
                    <TableCell>
                      <span className="inst-att-breakdown">
                        <span className="att-p">{s.presentCount}P</span> /{' '}
                        <span className="att-a">{s.absentCount}A</span> /{' '}
                        <span className="att-l">{s.lateCount}L</span> /{' '}
                        <span className="att-e">{s.excusedCount}E</span>
                      </span>
                    </TableCell>
                    <TableCell align="right">
                      <TableActions>
                        <Button
                          as={Link}
                          to={`/instructor/attendance?classId=${s.classSessionId}`}
                          variant={s.totalMarked > 0 ? 'secondary' : 'primary'}
                          size="sm"
                        >
                          {s.totalMarked > 0 ? 'Update' : 'Mark'}
                        </Button>
                      </TableActions>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {paginated.totalPages > 1 && (
            <div className="inst-table-pagination">
              <span>
                Showing page {paginated.safePage} of {paginated.totalPages} ({sessions.length} session
                {sessions.length !== 1 ? 's' : ''})
              </span>
              <div className="inst-pagination-controls">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={paginated.safePage >= paginated.totalPages}
                  onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
