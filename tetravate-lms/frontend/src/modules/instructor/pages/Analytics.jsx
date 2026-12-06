import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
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
  ComparisonBarChart,
  DistributionDonutChart,
  TrendLineChart,
} from '../components/analytics/AnalyticsCharts';
import {
  DATE_PRESETS,
  exportRowsToCsv,
  fmtNum,
  fmtPct,
  formatPeriodSummary,
  paginateRows,
  resolveDatePreset,
  sortRows,
} from '../components/analytics/reportUtils';

const TABS = [
  { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
  { id: 'learners', label: 'Learner Reports', icon: Users },
  { id: 'courses', label: 'Course Reports', icon: BookOpen },
  { id: 'assignments', label: 'Assignment Reports', icon: FileText },
  { id: 'assessments', label: 'Assessment Reports', icon: Award },
  { id: 'attendance', label: 'Attendance Reports', icon: UserCheck },
];

const PERF_BADGE = {
  ON_TRACK: { label: 'On Track', variant: 'success' },
  NEEDS_ATTENTION: { label: 'Needs Attention', variant: 'warning' },
  AT_RISK: { label: 'At Risk', variant: 'error' },
};

const PAGE_SIZE = 10;

export function Analytics() {
  const [activeTab, setActiveTab] = useState('overview');
  const [courseId, setCourseId] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseRows, setCourseRows] = useState([]);
  const [learnerRows, setLearnerRows] = useState([]);
  const [assessments, setAssessments] = useState(null);
  const [attendance, setAttendance] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefreshed, setLastRefreshed] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const dateRangeInvalid = Boolean(startDate && endDate && startDate > endDate);

  const loadAnalytics = useCallback(async () => {
    if (dateRangeInvalid) {
      setError('Start date cannot be after end date.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const common = {
        courseId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: debouncedSearch || undefined,
      };
      const [ovRes, cRes, lRes, asRes, atRes] = await Promise.all([
        instructorApi.getAnalyticsOverview(common),
        instructorApi.getCoursesAnalytics(common),
        instructorApi.getLearnersAnalytics({ ...common, category }),
        instructorApi.getAssessmentsAnalytics(common),
        instructorApi.getAttendanceAnalytics(common),
      ]);

      if (!ovRes.success) {
        setError(ovRes.message || 'Failed to load analytics.');
        return;
      }

      setOverview(ovRes.data?.overview || {});
      setTrends(ovRes.data?.trends || []);
      setCourses(ovRes.data?.courses || []);
      setCourseRows(cRes.data?.courses || []);
      setLearnerRows(lRes.data?.learners || []);
      setAssessments(asRes.data?.assessments || {});
      setAttendance(atRes.data?.attendance || {});
      setLastRefreshed(new Date());
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [courseId, category, startDate, endDate, debouncedSearch, dateRangeInvalid]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handlePresetChange = (nextPreset) => {
    setDatePreset(nextPreset);
    if (nextPreset !== 'custom') {
      const resolved = resolveDatePreset(nextPreset);
      setStartDate(resolved.startDate);
      setEndDate(resolved.endDate);
    }
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    courseId !== 'ALL' ||
      category !== 'ALL' ||
      datePreset !== 'all' ||
      startDate ||
      endDate ||
      searchInput.trim()
  );

  const handleClearFilters = () => {
    setCourseId('ALL');
    setCategory('ALL');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSearchInput('');
    setDebouncedSearch('');
    setSortKey('');
    setSortDir('asc');
    setPage(1);
  };

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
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

  const trendChartData = useMemo(
    () =>
      trends.map((t) => ({
        label: new Date(t.periodStart).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        submissions: t.submissions,
        quizAttempts: t.quizAttempts,
        attendedCount: t.attendedCount,
      })),
    [trends]
  );

  const progressDistributionSegments = useMemo(() => {
    let notStarted = 0;
    let inProgress = 0;
    let nearCompletion = 0;
    let completed = 0;
    for (const l of learnerRows) {
      const p = Number(l.courseProgress) || 0;
      if (p >= 100) completed += 1;
      else if (p >= 75) nearCompletion += 1;
      else if (p > 0) inProgress += 1;
      else notStarted += 1;
    }
    return [
      { label: 'Completed (100%)', value: completed, color: '#16a34a' },
      { label: 'Near Completion (75–99%)', value: nearCompletion, color: '#2563eb' },
      { label: 'In Progress (1–74%)', value: inProgress, color: '#d97706' },
      { label: 'Not Started (0%)', value: notStarted, color: '#64748b' },
    ];
  }, [learnerRows]);

  const learnerHealthSegments = useMemo(() => {
    const onTrack = learnerRows.filter((l) => l.performanceCategory === 'ON_TRACK').length;
    const needsAttention = learnerRows.filter(
      (l) => l.performanceCategory === 'NEEDS_ATTENTION'
    ).length;
    const atRisk = learnerRows.filter((l) => l.performanceCategory === 'AT_RISK').length;
    return [
      { label: 'On Track', value: onTrack, color: '#16a34a' },
      { label: 'Needs Attention', value: needsAttention, color: '#d97706' },
      { label: 'At Risk', value: atRisk, color: '#dc2626' },
    ];
  }, [learnerRows]);

  const sortedLearners = useMemo(
    () => sortRows(learnerRows, sortKey, sortDir),
    [learnerRows, sortKey, sortDir]
  );
  const pagedLearners = useMemo(
    () => paginateRows(sortedLearners, page, PAGE_SIZE),
    [sortedLearners, page]
  );

  const sortedCourses = useMemo(
    () => sortRows(courseRows, sortKey, sortDir),
    [courseRows, sortKey, sortDir]
  );
  const pagedCourses = useMemo(
    () => paginateRows(sortedCourses, page, PAGE_SIZE),
    [sortedCourses, page]
  );

  const assignmentRows = assessments?.assignmentRows || [];
  const sortedAssignments = useMemo(
    () => sortRows(assignmentRows, sortKey, sortDir),
    [assignmentRows, sortKey, sortDir]
  );
  const pagedAssignments = useMemo(
    () => paginateRows(sortedAssignments, page, PAGE_SIZE),
    [sortedAssignments, page]
  );

  const quizRows = assessments?.quizRows || [];
  const sortedQuizzes = useMemo(
    () => sortRows(quizRows, sortKey, sortDir),
    [quizRows, sortKey, sortDir]
  );
  const pagedQuizzes = useMemo(
    () => paginateRows(sortedQuizzes, page, PAGE_SIZE),
    [sortedQuizzes, page]
  );

  const attendanceByCourse = attendance?.byCourse || [];
  const sortedAttendance = useMemo(
    () => sortRows(attendanceByCourse, sortKey, sortDir),
    [attendanceByCourse, sortKey, sortDir]
  );
  const pagedAttendance = useMemo(
    () => paginateRows(sortedAttendance, page, PAGE_SIZE),
    [sortedAttendance, page]
  );

  const canExportCurrentTab = useMemo(() => {
    if (loading) return false;
    if (activeTab === 'learners') return sortedLearners.length > 0;
    if (activeTab === 'courses') return sortedCourses.length > 0;
    if (activeTab === 'assignments') return sortedAssignments.length > 0;
    if (activeTab === 'assessments') return sortedQuizzes.length > 0;
    if (activeTab === 'attendance') return sortedAttendance.length > 0;
    return sortedCourses.length > 0;
  }, [
    loading,
    activeTab,
    sortedLearners.length,
    sortedCourses.length,
    sortedAssignments.length,
    sortedQuizzes.length,
    sortedAttendance.length,
  ]);

  const handleExportCurrentTab = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (activeTab === 'learners' && sortedLearners.length > 0) {
      exportRowsToCsv(sortedLearners, `tetravate-learner-analytics-${stamp}.csv`);
    } else if (activeTab === 'courses' && sortedCourses.length > 0) {
      exportRowsToCsv(sortedCourses, `tetravate-course-analytics-${stamp}.csv`);
    } else if (activeTab === 'assignments' && sortedAssignments.length > 0) {
      exportRowsToCsv(sortedAssignments, `tetravate-assignment-analytics-${stamp}.csv`);
    } else if (activeTab === 'assessments' && sortedQuizzes.length > 0) {
      exportRowsToCsv(sortedQuizzes, `tetravate-assessment-analytics-${stamp}.csv`);
    } else if (activeTab === 'attendance' && sortedAttendance.length > 0) {
      exportRowsToCsv(sortedAttendance, `tetravate-attendance-analytics-${stamp}.csv`);
    } else if (sortedCourses.length > 0) {
      exportRowsToCsv(sortedCourses, `tetravate-executive-analytics-${stamp}.csv`);
    }
  };

  const selectedCourseTitle =
    courseId === 'ALL'
      ? 'All Assigned Courses'
      : courses.find((c) => c.id === courseId)?.title || 'Selected Course';

  const renderPagination = (paged) => {
    if (paged.totalItems === 0) return null;
    return (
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
    );
  };

  const SortButton = ({ col, label }) => (
    <button
      type="button"
      onClick={() => toggleSort(col)}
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
      {label}
      <ArrowUpDown size={12} />
    </button>
  );

  return (
    <div className="inst-page">
      {/* Page Header */}
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Analytics & Reports</h1>
          <p className="inst-asg-subheading">
            Monitor learner progress, course performance and teaching outcomes.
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

          <Button variant="outline" onClick={loadAnalytics} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </Button>

          <Button variant="primary" onClick={handleExportCurrentTab} disabled={!canExportCurrentTab}>
            <Download size={15} /> Export Report
          </Button>

          <Button as={Link} to="/instructor/reports" variant="secondary">
            <FileSpreadsheet size={15} /> Reports Center
          </Button>
        </div>
      </div>

      {/* Reporting Period Summary Strip */}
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
        {lastRefreshed && (
          <span className="inst-analytics-period-item">
            <Clock size={13} />
            Updated {lastRefreshed.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Horizontal Tab Navigation */}
      <div className="inst-analytics-tabs" role="tablist" aria-label="Report categories">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`inst-analytics-tab ${active ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="inst-filter-bar">
        <div className="inst-search-wrap">
          <Search size={15} className="inst-search-icon" />
          <Input
            className="inst-search-input"
            placeholder="Search courses, learners, assignments, or quizzes..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search analytics"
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
          <option value="ALL">All Assigned Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>

        {activeTab === 'learners' && (
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by learner status"
          >
            <option value="ALL">All Performance Statuses</option>
            <option value="ON_TRACK">On Track</option>
            <option value="NEEDS_ATTENTION">Needs Attention</option>
            <option value="AT_RISK">At Risk</option>
          </Select>
        )}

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
            <Button variant="secondary" onClick={loadAnalytics}>
              <RefreshCw size={15} /> Retry
            </Button>
          </div>
        </Card>
      ) : loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="inst-analytics-kpi-grid">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="inst-skeleton" style={{ height: 108, borderRadius: 12 }} />
            ))}
          </div>
          <div className="inst-analytics-charts-3col">
            {[1, 2, 3].map((n) => (
              <div key={n} className="inst-skeleton" style={{ height: 270, borderRadius: 12 }} />
            ))}
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && overview && (
            <>
              {/* 6 Balanced KPI Cards */}
              <div className="inst-analytics-kpi-grid">
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Active Learners</span>
                    <span className="inst-asg-kpi-icon tone-info">
                      <Users size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.totalLearners}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.totalEnrollments} active course enrollments
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Published Courses</span>
                    <span className="inst-asg-kpi-icon tone-accent">
                      <BookOpen size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.publishedCourses}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    of {overview.totalCourses} assigned courses
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Average Course Progress</span>
                    <span className="inst-asg-kpi-icon tone-success">
                      <Award size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{fmtPct(overview.averageProgress)}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    Completion rate: {fmtPct(overview.completionRate)}
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Assignment Submission Rate</span>
                    <span className="inst-asg-kpi-icon tone-accent">
                      <ClipboardCheck size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">
                    {fmtPct(overview.assignmentSubmissionRate)}
                  </div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.totalSubmissions} total submissions
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Pending Evaluations</span>
                    <span className="inst-asg-kpi-icon tone-warning">
                      <FileText size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.pendingEvaluations}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.gradedSubmissions} graded submissions
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Attendance Rate</span>
                    <span className="inst-asg-kpi-icon tone-success">
                      <UserCheck size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{fmtPct(overview.averageAttendance)}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.eligibleSessions} eligible sessions
                  </span>
                </Card>
              </div>

              {/* Three-Column Analytics Charts Section */}
              <div className="inst-analytics-charts-3col">
                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Learner Activity Trend</CardTitle>
                    <CardDescription>
                      Weekly submissions, quiz attempts, and attendance check-ins.
                    </CardDescription>
                  </CardHeader>
                  <TrendLineChart
                    data={trendChartData}
                    series={[
                      { key: 'submissions', label: 'Submissions', color: '#2563eb' },
                      { key: 'quizAttempts', label: 'Quizzes', color: '#d97706' },
                      { key: 'attendedCount', label: 'Attendance', color: '#16a34a' },
                    ]}
                    emptyMessage="No weekly activity recorded for this reporting period."
                  />
                </Card>

                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Course Performance</CardTitle>
                    <CardDescription>
                      Average progress and active enrollment across top courses.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={courseRows.slice(0, 6).map((c) => ({
                      id: c.courseId,
                      label: c.courseName,
                      subtitle: `${c.enrolledLearners} learners`,
                      value: c.averageProgress,
                      color: '#2563eb',
                    }))}
                    onBarClick={(item) => {
                      if (item?.id) {
                        setCourseId(item.id);
                        setPage(1);
                      }
                    }}
                    emptyMessage="No course performance records available."
                  />
                </Card>

                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Learner Progress Distribution</CardTitle>
                    <CardDescription>
                      Active enrollment progress grouped by completion tier.
                    </CardDescription>
                  </CardHeader>
                  <DistributionDonutChart
                    segments={progressDistributionSegments}
                    centerLabel="Enrollments"
                    emptyMessage="No active learner enrollments found."
                  />
                </Card>
              </div>

              {/* Full-Width Course Outcome Breakdown Table */}
              <Card className="inst-asg-table-card">
                <CardHeader style={{ padding: '1rem 1.25rem 0.5rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div>
                      <CardTitle>Course Outcome Breakdown</CardTitle>
                      <CardDescription>
                        Enrollment, progress, assignment submission rate, and assessment averages.
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        exportRowsToCsv(
                          sortedCourses,
                          `tetravate-course-outcomes-${new Date().toISOString().slice(0, 10)}.csv`
                        )
                      }
                      disabled={sortedCourses.length === 0}
                    >
                      <Download size={14} /> Export View
                    </Button>
                  </div>
                </CardHeader>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="courseName" label="Course Title" />
                        </TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="enrolledLearners" label="Enrolled Learners" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageProgress" label="Avg Progress" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="assignmentSubmissionRate" label="Submission Rate" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageAssignmentScore" label="Assignment Avg" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageQuizScore" label="Quiz Avg" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="attendancePercentage" label="Attendance" />
                        </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedCourses.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="inst-text-muted">
                            No course records match the selected filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedCourses.items.map((c) => (
                          <TableRow key={c.courseId}>
                            <TableCell style={{ fontWeight: 600 }}>
                              <Link
                                to={`/instructor/courses/${c.courseId}`}
                                className="inst-back-link"
                              >
                                {c.courseName}
                              </Link>
                            </TableCell>
                            <TableCell>
                              <Badge variant={c.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                                {c.status}
                              </Badge>
                            </TableCell>
                            <TableCell>{c.enrolledLearners}</TableCell>
                            <TableCell>{fmtPct(c.averageProgress)}</TableCell>
                            <TableCell>{fmtPct(c.assignmentSubmissionRate)}</TableCell>
                            <TableCell>{fmtPct(c.averageAssignmentScore)}</TableCell>
                            <TableCell>{fmtPct(c.averageQuizScore)}</TableCell>
                            <TableCell>{fmtPct(c.attendancePercentage)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedCourses)}
              </Card>
            </>
          )}

          {activeTab === 'learners' && (
            <>
              <div className="inst-analytics-charts-2col">
                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Learner Health Distribution</CardTitle>
                    <CardDescription>
                      Threshold-based support status across active enrollments.
                    </CardDescription>
                  </CardHeader>
                  <DistributionDonutChart
                    segments={learnerHealthSegments}
                    centerLabel="Enrollments"
                    emptyMessage="No learner records match the current filters."
                  />
                </Card>

                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Learner Progress Distribution</CardTitle>
                    <CardDescription>
                      Completion progress tiers for matching learners.
                    </CardDescription>
                  </CardHeader>
                  <DistributionDonutChart
                    segments={progressDistributionSegments}
                    centerLabel="Enrollments"
                    emptyMessage="No learner records match the current filters."
                  />
                </Card>
              </div>

              <Card className="inst-asg-table-card">
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="learnerName" label="Learner" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="courseName" label="Course" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="courseProgress" label="Progress" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="assignmentsSubmitted" label="Submitted" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageAssignmentScore" label="Assignment Avg" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageQuizScore" label="Quiz Avg" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="attendancePercentage" label="Attendance" />
                        </TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedLearners.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="inst-text-muted">
                            No learner performance records match your filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedLearners.items.map((l, idx) => {
                          const badge = PERF_BADGE[l.performanceCategory] || PERF_BADGE.ON_TRACK;
                          return (
                            <TableRow key={`${l.learnerId}-${l.courseId}-${idx}`}>
                              <TableCell>
                                <div style={{ fontWeight: 600 }}>{l.learnerName}</div>
                                <div className="inst-text-muted" style={{ fontSize: 12 }}>
                                  {l.email}
                                </div>
                              </TableCell>
                              <TableCell>{l.courseName}</TableCell>
                              <TableCell>{fmtPct(l.courseProgress)}</TableCell>
                              <TableCell>{l.assignmentsSubmitted}</TableCell>
                              <TableCell>{fmtPct(l.averageAssignmentScore)}</TableCell>
                              <TableCell>{fmtPct(l.averageQuizScore)}</TableCell>
                              <TableCell>{fmtPct(l.attendancePercentage)}</TableCell>
                              <TableCell>
                                <Badge variant={badge.variant}>{badge.label}</Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedLearners)}
              </Card>
            </>
          )}

          {activeTab === 'courses' && (
            <>
              <div className="inst-analytics-charts-2col">
                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Course Completion Rate</CardTitle>
                    <CardDescription>
                      Percentage of active enrollments reaching 100% progress.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={courseRows.map((c) => ({
                      label: c.courseName,
                      subtitle: `${c.enrolledLearners} learners`,
                      value: c.completionPercentage,
                      color: '#16a34a',
                    }))}
                  />
                </Card>

                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Course Attendance Rate</CardTitle>
                    <CardDescription>
                      Present and Late check-ins across non-cancelled sessions.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={courseRows.map((c) => ({
                      label: c.courseName,
                      value: c.attendancePercentage,
                      color: '#2563eb',
                    }))}
                  />
                </Card>
              </div>

              <Card className="inst-asg-table-card">
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="courseName" label="Course" />
                        </TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="enrolledLearners" label="Active Learners" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="completionPercentage" label="Completion" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageProgress" label="Avg Progress" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="assignmentSubmissionRate" label="Submission Rate" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averageQuizScore" label="Quiz Avg" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="attendancePercentage" label="Attendance" />
                        </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedCourses.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="inst-text-muted">
                            No course records match your filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedCourses.items.map((c) => (
                          <TableRow key={c.courseId}>
                            <TableCell style={{ fontWeight: 600 }}>{c.courseName}</TableCell>
                            <TableCell>
                              <Badge variant={c.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                                {c.status}
                              </Badge>
                            </TableCell>
                            <TableCell>{c.enrolledLearners}</TableCell>
                            <TableCell>{fmtPct(c.completionPercentage)}</TableCell>
                            <TableCell>{fmtPct(c.averageProgress)}</TableCell>
                            <TableCell>{fmtPct(c.assignmentSubmissionRate)}</TableCell>
                            <TableCell>{fmtPct(c.averageQuizScore)}</TableCell>
                            <TableCell>{fmtPct(c.attendancePercentage)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedCourses)}
              </Card>
            </>
          )}

          {activeTab === 'assignments' && assessments && (
            <>
              <div className="inst-quiz-kpi-grid">
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Active Assignments</div>
                  <div className="inst-asg-kpi-value">{assessments.totalAssignments}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Total Submissions</div>
                  <div className="inst-asg-kpi-value">{assessments.submittedAssignments}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Pending Evaluations</div>
                  <div className="inst-asg-kpi-value">{assessments.pendingEvaluations}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Avg Assignment Marks</div>
                  <div className="inst-asg-kpi-value">
                    {fmtNum(assessments.averageAssignmentMarks)}
                  </div>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Assignment Submission Rates</CardTitle>
                  <CardDescription>
                    Percentage of active course learners who submitted each assignment.
                  </CardDescription>
                </CardHeader>
                <ComparisonBarChart
                  data={assignmentRows.slice(0, 8).map((a) => ({
                    label: `${a.title} (${a.courseTitle})`,
                    subtitle: `${a.submissionCount} subs`,
                    value: a.submissionRate,
                    color: '#2563eb',
                  }))}
                />
              </Card>

              <Card className="inst-asg-table-card">
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="title" label="Assignment" />
                        </TableHeaderCell>
                        <TableHeaderCell>Course</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="submissionCount" label="Submissions" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="submissionRate" label="Rate" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="lateCount" label="Late" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="pendingEvaluations" label="Pending" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averagePercentage" label="Avg Score" />
                        </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedAssignments.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="inst-text-muted">
                            No assignments match your filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedAssignments.items.map((a) => (
                          <TableRow key={a.assignmentId}>
                            <TableCell style={{ fontWeight: 600 }}>{a.title}</TableCell>
                            <TableCell>{a.courseTitle}</TableCell>
                            <TableCell>
                              <Badge variant={a.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                                {a.status}
                              </Badge>
                            </TableCell>
                            <TableCell>{a.submissionCount}</TableCell>
                            <TableCell>{fmtPct(a.submissionRate)}</TableCell>
                            <TableCell>{a.lateCount}</TableCell>
                            <TableCell>{a.pendingEvaluations}</TableCell>
                            <TableCell>{fmtPct(a.averagePercentage)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedAssignments)}
              </Card>
            </>
          )}

          {activeTab === 'assessments' && assessments && (
            <>
              <div className="inst-quiz-kpi-grid">
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Active Quizzes</div>
                  <div className="inst-asg-kpi-value">{assessments.totalQuizzes}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Completed Attempts</div>
                  <div className="inst-asg-kpi-value">{assessments.quizAttempts}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Descriptive Pending</div>
                  <div className="inst-asg-kpi-value">{assessments.descriptivePending}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Pass Rate</div>
                  <div className="inst-asg-kpi-value">{fmtPct(assessments.passRate)}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Avg Quiz Marks</div>
                  <div className="inst-asg-kpi-value">{fmtNum(assessments.averageQuizMarks)}</div>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Quiz Outcome Distribution</CardTitle>
                  <CardDescription>
                    Passed, failed, and pending descriptive evaluation attempts.
                  </CardDescription>
                </CardHeader>
                <DistributionDonutChart
                  segments={[
                    { label: 'Passed', value: assessments.passedAttempts || 0, color: '#16a34a' },
                    { label: 'Failed', value: assessments.failedAttempts || 0, color: '#dc2626' },
                    {
                      label: 'Pending Grading',
                      value: assessments.descriptivePending || 0,
                      color: '#d97706',
                    },
                  ]}
                  centerLabel="Attempts"
                />
              </Card>

              <Card className="inst-asg-table-card">
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="title" label="Quiz" />
                        </TableHeaderCell>
                        <TableHeaderCell>Course</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="attemptCount" label="Attempts" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="pendingEvaluation" label="Pending" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="passRate" label="Pass Rate" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="averagePercentage" label="Avg Score" />
                        </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedQuizzes.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="inst-text-muted">
                            No quizzes match your filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedQuizzes.items.map((q) => (
                          <TableRow key={q.quizId}>
                            <TableCell style={{ fontWeight: 600 }}>{q.title}</TableCell>
                            <TableCell>{q.courseTitle}</TableCell>
                            <TableCell>
                              <Badge variant={q.status === 'PUBLISHED' ? 'success' : 'neutral'}>
                                {q.status}
                              </Badge>
                            </TableCell>
                            <TableCell>{q.attemptCount}</TableCell>
                            <TableCell>{q.pendingEvaluation}</TableCell>
                            <TableCell>{fmtPct(q.passRate)}</TableCell>
                            <TableCell>{fmtPct(q.averagePercentage)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedQuizzes)}
              </Card>
            </>
          )}

          {activeTab === 'attendance' && attendance && (
            <>
              <div className="inst-quiz-kpi-grid">
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Eligible Sessions</div>
                  <div className="inst-asg-kpi-value">{attendance.totalSessions}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Cancelled Excluded</div>
                  <div className="inst-asg-kpi-value">{attendance.cancelledSessions}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Marked Records</div>
                  <div className="inst-asg-kpi-value">{attendance.totalRecords}</div>
                </Card>
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-label">Present Rate</div>
                  <div className="inst-asg-kpi-value">{fmtPct(attendance.presentPercentage)}</div>
                </Card>
              </div>

              <div className="inst-analytics-charts-2col">
                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Attendance Status Breakdown</CardTitle>
                    <CardDescription>
                      Recorded check-ins across non-cancelled sessions.
                    </CardDescription>
                  </CardHeader>
                  <DistributionDonutChart
                    segments={[
                      { label: 'Present', value: attendance.presentCount || 0, color: '#16a34a' },
                      { label: 'Late', value: attendance.lateCount || 0, color: '#d97706' },
                      { label: 'Excused', value: attendance.excusedCount || 0, color: '#2563eb' },
                      { label: 'Absent', value: attendance.absentCount || 0, color: '#dc2626' },
                    ]}
                    centerLabel="Records"
                  />
                </Card>

                <Card className="inst-analytics-chart-card">
                  <CardHeader>
                    <CardTitle>Course Attendance Comparison</CardTitle>
                    <CardDescription>Present + Late percentage per course.</CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={attendanceByCourse.map((c) => ({
                      label: c.courseTitle,
                      subtitle: `${c.eligibleSessions} sessions`,
                      value: c.attendancePercentage,
                      color: '#16a34a',
                    }))}
                  />
                </Card>
              </div>

              <Card className="inst-asg-table-card">
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>
                          <SortButton col="courseTitle" label="Course" />
                        </TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="eligibleSessions" label="Eligible Sessions" />
                        </TableHeaderCell>
                        <TableHeaderCell>Cancelled</TableHeaderCell>
                        <TableHeaderCell>Present</TableHeaderCell>
                        <TableHeaderCell>Late</TableHeaderCell>
                        <TableHeaderCell>Absent</TableHeaderCell>
                        <TableHeaderCell>Excused</TableHeaderCell>
                        <TableHeaderCell>
                          <SortButton col="attendancePercentage" label="Attendance Rate" />
                        </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pagedAttendance.items.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="inst-text-muted">
                            No attendance records found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        pagedAttendance.items.map((row) => (
                          <TableRow key={row.courseId}>
                            <TableCell style={{ fontWeight: 600 }}>{row.courseTitle}</TableCell>
                            <TableCell>{row.eligibleSessions}</TableCell>
                            <TableCell>{row.cancelledSessions}</TableCell>
                            <TableCell>{row.presentCount}</TableCell>
                            <TableCell>{row.lateCount}</TableCell>
                            <TableCell>{row.absentCount}</TableCell>
                            <TableCell>{row.excusedCount}</TableCell>
                            <TableCell>{fmtPct(row.attendancePercentage)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                {renderPagination(pagedAttendance)}
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
