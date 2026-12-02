import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, History, Search, X } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AttendanceStatusBadge } from '../components/teaching/AttendanceStatusBadge';
import { formatDateTime, paginateItems } from '../components/teaching/attendanceUtils';
import {
  Button,
  Card,
  FormAlert,
  IconButton,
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

const PAGE_SIZE = 12;

export function AttendanceHistory() {
  const [records, setRecords] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [classId, setClassId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, courseId, classId, status, startDate, endDate, sort]);

  const buildFilterParams = useCallback(() => {
    const startIso = startDate ? new Date(`${startDate}T00:00:00`).toISOString() : '';
    const endIso = endDate ? new Date(`${endDate}T23:59:59.999`).toISOString() : '';
    return {
      courseId,
      classId,
      status,
      search: debouncedSearch,
      startDate: startIso,
      endDate: endIso,
      sort,
    };
  }, [courseId, classId, status, debouncedSearch, startDate, endDate, sort]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getAttendanceHistory(buildFilterParams());
      if (!res.success || !res.data) {
        setError(res.message || 'Unable to load attendance history.');
        setLoading(false);
        return;
      }
      setRecords(res.data.records || []);
      setCourses(res.data.courses || []);
      setSessions(res.data.sessions || []);
    } catch {
      setError('Unable to load attendance history right now.');
    } finally {
      setLoading(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCourseChange = (nextCourse) => {
    setCourseId(nextCourse);
    if (nextCourse !== 'ALL' && classId !== 'ALL') {
      const s = sessions.find((item) => item.id === classId);
      if (s && s.courseId !== nextCourse) setClassId('ALL');
    }
  };

  const handleExportCsv = async () => {
    setBanner(null);
    setExporting(true);
    try {
      const res = await instructorApi.exportAttendanceCsv(buildFilterParams());
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to export CSV.' });
        return;
      }
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-report.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBanner({ variant: 'success', message: 'Filtered attendance report exported as CSV.' });
    } catch {
      setBanner({ variant: 'error', message: 'Unexpected error while exporting CSV.' });
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = Boolean(
    searchInput.trim() ||
      courseId !== 'ALL' ||
      classId !== 'ALL' ||
      status !== 'ALL' ||
      startDate ||
      endDate ||
      sort !== 'date_desc'
  );

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseId('ALL');
    setClassId('ALL');
    setStatus('ALL');
    setStartDate('');
    setEndDate('');
    setSort('date_desc');
    setPage(1);
  };

  const paginated = useMemo(() => paginateItems(records, page, PAGE_SIZE), [records, page]);

  return (
    <div className="inst-page">
      <div>
        <Link to="/instructor/attendance" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Attendance Overview
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Attendance History & Reporting</h1>
          <p className="inst-asg-subheading">
            Search, filter, and export verified learner attendance records across non-cancelled sessions.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button
            variant="secondary"
            onClick={handleExportCsv}
            loading={exporting}
            disabled={exporting || loading}
          >
            <Download size={15} />
            Export CSV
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

      <Card compact>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={15} className="inst-search-icon" />
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search learner, email, session, or course..."
              className="inst-search-input"
              aria-label="Search attendance records"
            />
          </div>

          <Select
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            aria-label="Filter by course"
          >
            <option value="ALL">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>

          <Select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            aria-label="Filter by class session"
          >
            <option value="ALL">All Sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>

          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="ALL">All Statuses</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="EXCUSED">Excused</option>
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

          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort records">
            <option value="date_desc">Date (Newest)</option>
            <option value="date_asc">Date (Oldest)</option>
            <option value="learner_asc">Learner (A–Z)</option>
            <option value="status_asc">Status</option>
          </Select>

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
            <Button variant="secondary" onClick={loadHistory}>
              Retry
            </Button>
          </div>
        </Card>
      ) : records.length === 0 ? (
        <Card className="inst-empty-state">
          <History size={32} className="inst-empty-icon" />
          <h3>{hasFilters ? 'No matching attendance records' : 'No attendance records yet'}</h3>
          <p className="inst-text-muted">
            {hasFilters
              ? 'Try clearing or widening your filters.'
              : 'Recorded learner attendance across your sessions will appear here.'}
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
                  <TableHeaderCell>Learner</TableHeaderCell>
                  <TableHeaderCell>Class / Course</TableHeaderCell>
                  <TableHeaderCell>Session Date</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Remarks</TableHeaderCell>
                  <TableHeaderCell>Recorded / Updated</TableHeaderCell>
                  <TableHeaderCell align="right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginated.items.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="inst-asg-cell-primary">
                        {r.firstName} {r.lastName}
                      </div>
                      <div className="inst-asg-cell-sub">{r.email}</div>
                    </TableCell>
                    <TableCell>
                      <Link
                        to={`/instructor/classes/${r.classSessionId}`}
                        className="inst-asg-table-link"
                      >
                        {r.classTitle}
                      </Link>
                      <div className="inst-asg-cell-sub">{r.courseTitle}</div>
                    </TableCell>
                    <TableCell className="inst-asg-cell-sub">
                      {formatDateTime(r.startTime)}
                    </TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="inst-asg-cell-sub">{r.remarks || '—'}</TableCell>
                    <TableCell className="inst-asg-cell-sub">
                      <div>{r.markedByName || 'Instructor'}</div>
                      <div>{formatDateTime(r.updatedAt || r.markedAt)}</div>
                    </TableCell>
                    <TableCell align="right">
                      <TableActions>
                        <Button
                          as={Link}
                          to={`/instructor/attendance/learners/${r.learnerId}`}
                          variant="secondary"
                          size="sm"
                        >
                          Learner History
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
                Showing page {paginated.safePage} of {paginated.totalPages} ({records.length} record
                {records.length !== 1 ? 's' : ''})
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
