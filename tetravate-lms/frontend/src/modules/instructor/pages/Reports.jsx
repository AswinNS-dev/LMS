import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpDown,
  Calendar,
  Download,
  FileSpreadsheet,
  Filter,
  Printer,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Button,
  Card,
  FormAlert,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/shared/ui';
import {
  DATE_PRESETS,
  exportRowsToCsv,
  formatColumnLabel,
  formatPeriodSummary,
  paginateRows,
  resolveDatePreset,
  sortRows,
} from '../components/analytics/reportUtils';

const REPORT_TYPES = [
  { value: 'course-performance', label: 'Course Performance Report' },
  { value: 'learner-progress', label: 'Learner Progress Report' },
  { value: 'assignment-performance', label: 'Assignment Performance Report' },
  { value: 'quiz-performance', label: 'Quiz Performance Report' },
  { value: 'attendance', label: 'Attendance Report' },
];

const PAGE_SIZE = 12;

export function Reports() {
  const [reportType, setReportType] = useState('course-performance');
  const [courseId, setCourseId] = useState('ALL');
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [courses, setCourses] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    instructorApi
      .getCourses()
      .then((res) => {
        if (res.success && res.data?.courses) setCourses(res.data.courses);
      })
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await instructorApi.getReport(reportType, {
        courseId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: debouncedSearch || undefined,
      });
      if (!res.success) {
        setError(res.message || 'Failed to generate report.');
        setRows([]);
        return;
      }
      setRows(res.data?.rows || []);
    } catch (err) {
      setError(err.message || 'Failed to generate report.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [reportType, courseId, startDate, endDate, debouncedSearch]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handlePresetChange = (nextPreset) => {
    setDatePreset(nextPreset);
    if (nextPreset !== 'custom') {
      const resolved = resolveDatePreset(nextPreset);
      setStartDate(resolved.startDate);
      setEndDate(resolved.endDate);
    }
    setPage(1);
  };

  const headers = useMemo(() => (rows.length > 0 ? Object.keys(rows[0]) : []), [rows]);
  const sortedRows = useMemo(() => sortRows(rows, sortKey, sortDir), [rows, sortKey, sortDir]);
  const paged = useMemo(() => paginateRows(sortedRows, page, PAGE_SIZE), [sortedRows, page]);

  const hasActiveFilters = Boolean(
    courseId !== 'ALL' || datePreset !== 'all' || startDate || endDate || searchInput.trim()
  );

  const handleClearFilters = () => {
    setCourseId('ALL');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortKey('');
    setSortDir('asc');
    setPage(1);
  };

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const selectedCourseTitle =
    courseId === 'ALL'
      ? 'All Assigned Courses'
      : courses.find((c) => c.id === courseId)?.title || 'Selected Course';

  return (
    <div className="inst-page">
      <Link to="/instructor/analytics" className="inst-back-link">
        <ArrowLeft size={16} /> Back to Analytics & Reports
      </Link>

      <div className="inst-asg-page-header" style={{ marginTop: 10 }}>
        <div>
          <h1 className="inst-asg-heading">Reports & Export Center</h1>
          <p className="inst-asg-subheading">
            Generate filtered operational reports and export CSV datasets directly from PostgreSQL.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Select
            value={datePreset}
            onChange={(e) => handlePresetChange(e.target.value)}
            aria-label="Select reporting period"
            style={{ width: 'auto', minWidth: 150 }}
          >
            {DATE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>

          <Button variant="outline" onClick={loadReport} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </Button>

          <Button variant="outline" onClick={() => window.print()} disabled={sortedRows.length === 0}>
            <Printer size={15} /> Print
          </Button>
          <Button
            variant="primary"
            disabled={sortedRows.length === 0}
            onClick={() =>
              exportRowsToCsv(
                sortedRows,
                `tetravate-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
          >
            <Download size={15} /> Export CSV
          </Button>
        </div>
      </div>

      <div className="inst-analytics-period-strip">
        <div className="inst-analytics-period-items">
          <span className="inst-analytics-period-item">
            <Calendar size={14} />
            Reporting Period: <strong>{formatPeriodSummary(startDate, endDate)}</strong>
          </span>
          <span className="inst-analytics-period-item">
            <Filter size={14} />
            Scope: <strong>{selectedCourseTitle}</strong>
          </span>
        </div>
        <span>
          <strong>{sortedRows.length}</strong> matching records
        </span>
      </div>

      <div className="inst-filter-bar">
        <Select
          value={reportType}
          onChange={(e) => {
            setReportType(e.target.value);
            setSortKey('');
            setPage(1);
          }}
          aria-label="Report type"
        >
          {REPORT_TYPES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </Select>

        <div className="inst-search-wrap">
          <Search size={15} className="inst-search-icon" />
          <Input
            className="inst-search-input"
            placeholder="Search report records..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search report records"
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
          <option value="ALL">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>

        {datePreset === 'custom' && (
          <>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              style={{ width: 'auto' }}
            />

            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              style={{ width: 'auto' }}
            />
          </>
        )}

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            <X size={14} /> Clear Filters
          </Button>
        )}
      </div>

      {error ? (
        <Card className="inst-empty-state">
          <FormAlert variant="error">
            <span>{error}</span>
          </FormAlert>
          <div style={{ marginTop: 12 }}>
            <Button variant="secondary" onClick={loadReport}>
              <RefreshCw size={15} /> Retry
            </Button>
          </div>
        </Card>
      ) : loading ? (
        <div className="inst-skeleton" style={{ height: 240, borderRadius: 12 }} />
      ) : sortedRows.length === 0 ? (
        <Card className="inst-empty-state">
          <div className="inst-empty-icon">
            <FileSpreadsheet size={28} />
          </div>
          <h3>No records available for this report</h3>
          <p className="inst-text-muted">
            Adjust your date range, course, or search filters to view matching records.
          </p>
          {hasActiveFilters && (
            <Button variant="secondary" onClick={handleClearFilters}>
              Clear Filters
            </Button>
          )}
        </Card>
      ) : (
        <Card className="inst-asg-table-card">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {headers.map((h) => (
                    <TableHeaderCell key={h}>
                      <button
                        type="button"
                        onClick={() => toggleSort(h)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          font: 'inherit',
                          fontWeight: 600,
                          color: 'inherit',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {formatColumnLabel(h)}
                        <ArrowUpDown size={12} />
                      </button>
                    </TableHeaderCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {paged.items.map((row, idx) => (
                  <TableRow key={idx}>
                    {headers.map((h) => (
                      <TableCell key={h}>
                        {row[h] !== null && row[h] !== undefined ? String(row[h]) : '—'}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <div className="inst-table-pagination" style={{ padding: '0.85rem 1rem' }}>
            <span className="inst-text-muted">
              Showing {paged.startIndex + 1}–{paged.endIndex} of {paged.totalItems} records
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
        </Card>
      )}
    </div>
  );
}
