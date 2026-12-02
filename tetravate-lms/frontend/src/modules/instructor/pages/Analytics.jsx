import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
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
  exportRowsToCsv,
  fmtNum,
  fmtPct,
  paginateRows,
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

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadAnalytics = useCallback(async () => {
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
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [courseId, category, startDate, endDate, debouncedSearch]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const hasActiveFilters = Boolean(
    courseId !== 'ALL' || category !== 'ALL' || startDate || endDate || searchInput.trim()
  );

  const handleClearFilters = () => {
    setCourseId('ALL');
    setCategory('ALL');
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
      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Analytics & Insights</h1>
          <p className="inst-asg-subheading">
            Verified performance metrics across courses, learners, assignments, quizzes, and
            attendance.
          </p>
        </div>
        <div className="inst-page-header-actions">
          <Button variant="outline" onClick={handleExportCurrentTab} disabled={loading}>
            <Download size={15} /> Export Tab CSV
          </Button>
          <Button as={Link} to="/instructor/reports" variant="primary">
            <FileSpreadsheet size={15} /> Reports Center
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              role="tab"
              aria-selected={active}
              variant={active ? 'primary' : 'outline'}
              size="sm"
              onClick={() => handleTabChange(tab.id)}
            >
              <Icon size={14} /> {tab.label}
            </Button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="inst-filter-bar">
        <div className="inst-search-wrap">
          <Search size={15} className="inst-search-icon" />
          <Input
            className="inst-search-input"
            placeholder="Search courses, learners, or items..."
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
            <option value="ALL">All Statuses</option>
            <option value="ON_TRACK">On Track</option>
            <option value="NEEDS_ATTENTION">Needs Attention</option>
            <option value="AT_RISK">At Risk</option>
          </Select>
        )}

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
          <div className="inst-skeleton" style={{ height: 110, borderRadius: 12 }} />
          <div className="inst-skeleton" style={{ height: 280, borderRadius: 12 }} />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && overview && (
            <>
              <div className="inst-quiz-kpi-grid">
                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Assigned Courses</span>
                    <span className="inst-asg-kpi-icon tone-accent">
                      <BookOpen size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.totalCourses}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.publishedCourses} published
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Active Learners</span>
                    <span className="inst-asg-kpi-icon tone-info">
                      <Users size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.totalLearners}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    {overview.totalEnrollments} active enrollments
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Avg Progress</span>
                    <span className="inst-asg-kpi-icon tone-success">
                      <Award size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{fmtPct(overview.averageProgress)}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    Completion: {fmtPct(overview.completionRate)}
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
                    {overview.totalSubmissions} total submissions
                  </span>
                </Card>

                <Card compact className="inst-asg-kpi-card">
                  <div className="inst-asg-kpi-top">
                    <span className="inst-asg-kpi-label">Quiz Attempts</span>
                    <span className="inst-asg-kpi-icon tone-accent">
                      <ClipboardCheck size={16} />
                    </span>
                  </div>
                  <div className="inst-asg-kpi-value">{overview.totalQuizAttempts}</div>
                  <span className="inst-text-muted" style={{ fontSize: 12 }}>
                    Avg score: {fmtPct(overview.averageQuizScorePct)}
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

              <Card>
                <CardHeader>
                  <CardTitle>Weekly Teaching & Learning Activity</CardTitle>
                  <CardDescription>
                    Assignment submissions, completed quiz attempts, and attended sessions over time.
                  </CardDescription>
                </CardHeader>
                <TrendLineChart
                  data={trendChartData}
                  series={[
                    { key: 'submissions', label: 'Submissions', color: '#2563eb' },
                    { key: 'quizAttempts', label: 'Quiz Attempts', color: '#d97706' },
                    { key: 'attendedCount', label: 'Attendance Check-ins', color: '#16a34a' },
                  ]}
                  emptyMessage="No weekly activity recorded for the selected course and date range."
                />
              </Card>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 16,
                }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Learner Health Distribution</CardTitle>
                    <CardDescription>
                      Threshold-based status across active enrollments.
                    </CardDescription>
                  </CardHeader>
                  <DistributionDonutChart
                    segments={learnerHealthSegments}
                    centerLabel="Enrollments"
                    emptyMessage="No active learner enrollments found."
                  />
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Course Average Progress</CardTitle>
                    <CardDescription>
                      Active enrollment progress comparison by course.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={courseRows.map((c) => ({
                      label: c.courseName,
                      value: c.averageProgress,
                      color: '#2563eb',
                    }))}
                    emptyMessage="No course progress records available."
                  />
                </Card>
              </div>
            </>
          )}

          {activeTab === 'learners' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Learner Status Distribution</CardTitle>
                  <CardDescription>
                    On Track, Needs Attention, and At Risk counts based on progress, grades, and
                    attendance.
                  </CardDescription>
                </CardHeader>
                <DistributionDonutChart
                  segments={learnerHealthSegments}
                  centerLabel="Learners"
                  emptyMessage="No learner records match the current filters."
                />
              </Card>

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
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 16,
                }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Course Completion Rate</CardTitle>
                    <CardDescription>
                      Percentage of active enrollments reaching 100% progress.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={courseRows.map((c) => ({
                      label: c.courseName,
                      value: c.completionPercentage,
                      color: '#16a34a',
                    }))}
                  />
                </Card>

                <Card>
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

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 16,
                }}
              >
                <Card>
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

                <Card>
                  <CardHeader>
                    <CardTitle>Course Attendance Comparison</CardTitle>
                    <CardDescription>
                      Present + Late percentage per course.
                    </CardDescription>
                  </CardHeader>
                  <ComparisonBarChart
                    data={attendanceByCourse.map((c) => ({
                      label: c.courseTitle,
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
