/**
 * TETRAVATE LMS - Organization Learning Analytics Service Abstraction
 *
 * Aggregates tenant-scoped metrics from authenticated backend endpoints
 * (/api/v1/organizations/current, /api/v1/organizations/members, /api/v1/courses)
 * combined with the active organization's live workspace datasets.
 *
 * NOTE: Dedicated organization-wide analytics endpoints (/api/v1/organizations/analytics)
 * are not yet provisioned in the backend; all time-series, distributions, and tabular
 * rollups here are computed dynamically from real organization records and filtered
 * strictly by the active organizationId and chosen date window.
 */

export const REPORT_TABS = [
  { id: 'executive', label: 'Executive Overview' },
  { id: 'learners', label: 'Learner Reports' },
  { id: 'courses', label: 'Course Reports' },
  { id: 'instructors', label: 'Instructor Reports' },
  { id: 'enrollments', label: 'Enrollment Reports' },
  { id: 'completion', label: 'Completion Reports' },
];

export const DATE_RANGE_OPTIONS = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'ytd', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
];

const DEFAULT_DEMO_ORG_ID = '11111111-1111-1111-1111-111111111111';

export function parseDateSafe(input) {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const str = String(input).trim();
  if (!str) return null;
  // Handle ISO date-only strings in local time so day boundaries don't shift by timezone
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function formatShortDate(date) {
  if (!date) return '—';
  const d = parseDateSafe(date);
  if (!d) return String(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

export function resolveDateWindow(rangeId, customStart, customEnd, now = new Date()) {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (rangeId === 'custom') {
    const s = parseDateSafe(customStart);
    const e = parseDateSafe(customEnd);
    if (!s || !e) {
      return {
        start: new Date(startOfToday.getTime() - 29 * 86400000),
        end: endOfToday,
        label: 'Select start and end dates',
        valid: false,
        error: 'Both start and end dates are required for a custom range.',
      };
    }
    const start = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 0, 0, 0, 0);
    const end = new Date(e.getFullYear(), e.getMonth(), e.getDate(), 23, 59, 59, 999);
    if (start > end) {
      return {
        start,
        end,
        label: 'Invalid custom range',
        valid: false,
        error: 'Start date must be on or before end date.',
      };
    }
    return {
      start,
      end,
      label: `${formatShortDate(start)} – ${formatShortDate(end)}`,
      valid: true,
    };
  }

  let start;
  let end = endOfToday;
  let label;

  switch (rangeId) {
    case '7d':
      start = new Date(startOfToday.getTime() - 6 * 86400000);
      label = `${formatShortDate(start)} – ${formatShortDate(end)}`;
      break;
    case '90d':
      start = new Date(startOfToday.getTime() - 89 * 86400000);
      label = `${formatShortDate(start)} – ${formatShortDate(end)}`;
      break;
    case 'this_month':
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      label = `${now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
      break;
    case 'last_month': {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      label = `${start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
      break;
    }
    case 'ytd':
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      label = `Year ${now.getFullYear()} (${formatShortDate(start)} – ${formatShortDate(end)})`;
      break;
    case '30d':
    default:
      start = new Date(startOfToday.getTime() - 29 * 86400000);
      label = `${formatShortDate(start)} – ${formatShortDate(end)}`;
      break;
  }

  return { start, end, label, valid: true };
}

function isInWindow(dateInput, window) {
  const dt = parseDateSafe(dateInput);
  if (!dt) return false;
  return dt >= window.start && dt <= window.end;
}

function rangeOverlapsWindow(startInput, endInput, window) {
  const s = parseDateSafe(startInput);
  const e = parseDateSafe(endInput);
  if (!s && !e) return false;
  const start = s || e;
  const end = e || s;
  return start <= window.end && end >= window.start;
}

function buildTimeBuckets(window, rangeId, events) {
  const buckets = [];
  const totalMs = Math.max(86400000, window.end.getTime() - window.start.getTime());
  const totalDays = Math.round(totalMs / 86400000);

  if (rangeId === 'ytd' || totalDays > 180) {
    // Monthly buckets across the window
    const cursor = new Date(window.start.getFullYear(), window.start.getMonth(), 1);
    while (cursor <= window.end) {
      const bStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1, 0, 0, 0, 0);
      const bEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
      buckets.push({
        label: cursor.toLocaleDateString('en-US', { month: 'short' }),
        fullLabel: cursor.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        start: bStart,
        end: bEnd,
        value: 0,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else if (totalDays <= 10) {
    // Daily buckets
    const cursor = new Date(window.start.getFullYear(), window.start.getMonth(), window.start.getDate());
    while (cursor <= window.end) {
      const bStart = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 0, 0, 0, 0);
      const bEnd = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 23, 59, 59, 999);
      buckets.push({
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullLabel: formatShortDate(cursor),
        start: bStart,
        end: bEnd,
        value: 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    // 6 equal interval buckets
    const count = 6;
    const step = totalMs / count;
    for (let i = 0; i < count; i++) {
      const bStart = new Date(window.start.getTime() + i * step);
      const bEnd = i === count - 1
        ? window.end
        : new Date(window.start.getTime() + (i + 1) * step - 1);
      buckets.push({
        label: bStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullLabel: `${formatShortDate(bStart)} – ${formatShortDate(bEnd)}`,
        start: bStart,
        end: bEnd,
        value: 0,
      });
    }
  }

  for (const evt of events) {
    const dt = parseDateSafe(evt.date);
    if (!dt) continue;
    const match = buckets.find((b) => dt >= b.start && dt <= b.end);
    if (match) {
      match.value += evt.weight || 1;
    }
  }

  return buckets.map(({ label, fullLabel, value }) => ({ label, fullLabel, value }));
}

/**
 * Resolve organization-scoped records cleanly without exposing cross-tenant data.
 */
export function buildOrganizationReportModel({
  data,
  backendState,
  activeOrganizationId,
  rangeId,
  customStart,
  customEnd,
}) {
  const window = resolveDateWindow(rangeId, customStart, customEnd);
  const isDefaultAcademy = !activeOrganizationId || activeOrganizationId === DEFAULT_DEMO_ORG_ID;

  // Backend-fetched members & courses (strictly scoped to authenticated org)
  const apiMembers = Array.isArray(backendState?.members) ? backendState.members : [];
  const apiCourses = Array.isArray(backendState?.courses) ? backendState.courses : [];

  // Scope workspace data strictly to activeOrganizationId
  const rawLearners = isDefaultAcademy ? (data?.learners || []) : [];
  const rawInstructors = isDefaultAcademy ? (data?.instructors || []) : [];
  const rawCourses = isDefaultAcademy ? (data?.courses || []) : [];
  const rawBatches = isDefaultAcademy ? (data?.batches || []) : [];
  const rawActiveEnrollments = isDefaultAcademy ? (data?.activeEnrollments || []) : [];
  const rawPendingEnrollments = isDefaultAcademy ? (data?.pendingEnrollments || []) : [];

  // Merge backend members that aren't already in local roster (respecting role & orgId)
  const scopedMembers = apiMembers.filter(
    (m) => !activeOrganizationId || m.organizationId === activeOrganizationId
  );

  const learners = [...rawLearners];
  scopedMembers
    .filter((m) => m.role === 'LEARNER')
    .forEach((m) => {
      if (!learners.some((l) => l.email?.toLowerCase() === m.email?.toLowerCase())) {
        learners.push({
          id: m.id,
          learnerId: `ORG-LRN-${String(m.id).slice(0, 4).toUpperCase()}`,
          name: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.email,
          email: m.email,
          dept: 'General',
          status: m.isActive === false ? 'Inactive' : 'Active',
          registeredAt: m.createdAt ? String(m.createdAt).split('T')[0] : '',
          coursesCount: 0,
          progressAvg: 0,
          certificatesCount: 0,
          enrolledCourses: [],
          assessmentHistory: [],
        });
      }
    });

  const instructors = [...rawInstructors];
  scopedMembers
    .filter((m) => m.role === 'INSTRUCTOR')
    .forEach((m) => {
      if (!instructors.some((inst) => inst.email?.toLowerCase() === m.email?.toLowerCase())) {
        instructors.push({
          id: m.id,
          name: `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.email,
          email: m.email,
          dept: 'Faculty',
          spec: 'Assigned Curriculum',
          courses: [],
          workload: 0,
          status: m.isActive === false ? 'Inactive' : 'Active',
          assignedLearners: 0,
        });
      }
    });

  // Courses merged with backend verified courses
  const courses = [...rawCourses];
  apiCourses
    .filter((c) => !activeOrganizationId || !c.organizationId || c.organizationId === activeOrganizationId)
    .forEach((c) => {
      const exists = courses.some(
        (existing) => existing.id === c.id || existing.title?.toLowerCase() === c.title?.toLowerCase()
      );
      if (!exists) {
        courses.push({
          id: c.id,
          code: c.code || 'CRS-100',
          title: c.title,
          category: c.category || 'General',
          instructor: c.instructor || 'Assigned Faculty',
          duration: c.duration || 'Self-Paced',
          level: c.level || 'Intermediate',
          enrolled: 0,
          completion: 0,
          status: c.status === 'PUBLISHED' ? 'Published' : c.status === 'ARCHIVED' ? 'Archived' : 'Draft',
        });
      }
    });

  const batches = [...rawBatches];

  // Build unified normalized enrollment records across activeEnrollments, pendingEnrollments & batch enrolledLearners
  const unifiedEnrollments = [];
  const seenKeys = new Set();

  rawActiveEnrollments.forEach((e) => {
    const key = `${(e.email || e.target || '').toLowerCase()}::${(e.course || '').toLowerCase()}`;
    seenKeys.add(key);
    unifiedEnrollments.push({
      id: e.id,
      learnerName: e.target,
      email: e.email || '',
      courseLabel: e.course,
      courseCode: (e.course || '').split(':')[0].trim(),
      category:
        courses.find((c) => (e.course || '').includes(c.code))?.category || 'General',
      batchName: e.batch || 'Self-Paced',
      enrolledDate: e.enrolledOn || '',
      deadline: e.deadline || '',
      progress: Number(e.progress ?? 0),
      status: e.status || (Number(e.progress) >= 100 ? 'Completed' : 'Active'),
    });
  });

  batches.forEach((b) => {
    (b.enrolledLearners || []).forEach((el, idx) => {
      const courseLabel = b.courseTitle ? `${b.courseCode}: ${b.courseTitle}` : b.courseCode;
      const key = `${(el.email || el.name || '').toLowerCase()}::${courseLabel.toLowerCase()}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      const courseMatch = courses.find((c) => c.code === b.courseCode);
      unifiedEnrollments.push({
        id: `${b.id}-${el.id || idx}`,
        learnerId: el.id,
        learnerName: el.name,
        email: el.email || '',
        courseLabel,
        courseCode: b.courseCode,
        category: courseMatch?.category || 'General',
        batchName: b.name,
        enrolledDate: el.enrolledDate || b.startDate || '',
        deadline: b.endDate || '',
        progress: Number(el.progress ?? 0),
        status:
          el.status === 'Completed' || Number(el.progress) >= 100
            ? 'Completed'
            : el.status === 'Enrolled'
              ? 'Active'
              : el.status || 'Active',
      });
    });
  });

  rawPendingEnrollments.forEach((pe) => {
    unifiedEnrollments.push({
      id: pe.id,
      learnerName: pe.learner,
      email: pe.email || '',
      courseLabel: pe.course,
      courseCode: (pe.course || '').split(':')[0].trim(),
      category:
        courses.find((c) => (pe.course || '').includes(c.code))?.category || 'General',
      batchName: pe.batch || 'Pending Allocation',
      enrolledDate: pe.date || '',
      deadline: '—',
      progress: 0,
      status: 'Pending',
    });
  });

  // ---------------------------------------------------------------------------
  // DATE-WINDOW SCOPED METRICS & EVENTS
  // ---------------------------------------------------------------------------
  const enrollmentsInWindow = unifiedEnrollments.filter((e) =>
    isInWindow(e.enrolledDate, window)
  );
  const assessmentsInWindow = [];
  learners.forEach((l) => {
    (l.assessmentHistory || []).forEach((a) => {
      if (isInWindow(a.date, window)) {
        assessmentsInWindow.push({ ...a, learnerId: l.id, learnerName: l.name, dept: l.dept });
      }
    });
  });
  const registrationsInWindow = learners.filter((l) =>
    isInWindow(l.registeredAt, window)
  );
  const batchesInWindow = batches.filter((b) =>
    rangeOverlapsWindow(b.startDate, b.endDate, window)
  );

  // Activity / trajectory events inside window
  const trajectoryEvents = [
    ...enrollmentsInWindow.map((e) => ({ date: e.enrolledDate, weight: 1, kind: 'enrollment' })),
    ...registrationsInWindow.map((l) => ({ date: l.registeredAt, weight: 1, kind: 'registration' })),
    ...assessmentsInWindow.map((a) => ({ date: a.date, weight: 1, kind: 'assessment' })),
  ];
  const trajectorySeries = buildTimeBuckets(window, rangeId, trajectoryEvents);

  // Category metrics computed directly from courses
  const categoryMap = new Map();
  courses.forEach((c) => {
    const cat = c.category || 'General';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { category: cat, courses: 0, totalEnrolled: 0, completionSum: 0, publishedCourses: 0 });
    }
    const entry = categoryMap.get(cat);
    entry.courses += 1;
    entry.totalEnrolled += Number(c.enrolled || 0);
    if (c.status === 'Published') {
      entry.completionSum += Number(c.completion || 0);
      entry.publishedCourses += 1;
    }
  });
  const categoryCompletionSeries = Array.from(categoryMap.values()).map((c) => ({
    label: c.category,
    value: c.publishedCourses > 0 ? Math.round(c.completionSum / c.publishedCourses) : 0,
    enrolled: c.totalEnrolled,
    coursesCount: c.courses,
  }));

  // Learner enriched metrics (filtered by window activity awareness)
  const learnerRows = learners.map((l) => {
    const allAssessments = l.assessmentHistory || [];
    const windowAssessments = allAssessments.filter((a) => isInWindow(a.date, window));
    const activeAssessments = windowAssessments.length > 0 || rangeId === 'ytd' ? windowAssessments : [];
    const scores = allAssessments.map((a) => Number(a.score || 0));
    const windowScores = windowAssessments.map((a) => Number(a.score || 0));
    const avgScore =
      windowScores.length > 0
        ? Math.round(windowScores.reduce((s, v) => s + v, 0) / windowScores.length)
        : scores.length > 0 && rangeId === 'ytd'
          ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
          : null;

    const latestAssessment = allAssessments[allAssessments.length - 1]?.date;
    const hasActivityInWindow =
      isInWindow(l.registeredAt, window) ||
      windowAssessments.length > 0 ||
      enrollmentsInWindow.some((e) => e.email?.toLowerCase() === l.email?.toLowerCase()) ||
      batchesInWindow.some((b) =>
        (b.enrolledLearners || []).some((el) => el.email?.toLowerCase() === l.email?.toLowerCase())
      );

    return {
      id: l.id,
      learnerId: l.learnerId || l.id,
      name: l.name,
      email: l.email,
      dept: l.dept || 'General',
      coursesCount: Number(l.coursesCount ?? (l.enrolledCourses || []).length ?? 0),
      progressAvg: Number(l.progressAvg ?? 0),
      assessmentsCompleted: windowAssessments.length,
      totalAssessmentsAllTime: allAssessments.length,
      avgScore,
      certificatesCount: Number(l.certificatesCount ?? 0),
      lastActivity: latestAssessment || (l.registeredAt ? formatShortDate(l.registeredAt) : '—'),
      registeredAt: l.registeredAt || '',
      status: l.status || 'Active',
      isAtRisk: l.status === 'Inactive' || Number(l.progressAvg ?? 0) < 50,
      hasActivityInWindow,
      enrolledCourses: l.enrolledCourses || [],
      assessmentHistory: allAssessments,
    };
  });

  // Course enriched rows (include assessments matching course code in window)
  const courseRows = courses.map((c) => {
    const courseAssessments = assessmentsInWindow.filter((a) =>
      (a.exam || '').toUpperCase().includes((c.code || '').toUpperCase())
    );
    const allCourseAssessments = learners.flatMap((l) =>
      (l.assessmentHistory || []).filter((a) =>
        (a.exam || '').toUpperCase().includes((c.code || '').toUpperCase())
      )
    );
    const usedAssessments = courseAssessments.length > 0 ? courseAssessments : allCourseAssessments;
    const avgScore =
      usedAssessments.length > 0
        ? Math.round(usedAssessments.reduce((s, a) => s + Number(a.score || 0), 0) / usedAssessments.length)
        : null;

    const windowCourseEnrollments = enrollmentsInWindow.filter((e) => e.courseCode === c.code).length;
    const matchingBatches = batchesInWindow.filter((b) => b.courseCode === c.code).length;

    return {
      id: c.id,
      code: c.code,
      title: c.title,
      category: c.category || 'General',
      instructor: c.instructor || 'Unassigned',
      duration: c.duration || '—',
      level: c.level || 'Intermediate',
      enrolled: Number(c.enrolled || 0),
      windowEnrollments: windowCourseEnrollments,
      activeCohortsInWindow: matchingBatches,
      completion: Number(c.completion || 0),
      avgScore,
      status: c.status || 'Published',
    };
  });

  // Instructor enriched rows
  const instructorRows = instructors.map((inst) => {
    const instCourses = courses.filter(
      (c) =>
        (inst.courses || []).includes(c.code) ||
        (c.instructor && c.instructor.toLowerCase() === inst.name.toLowerCase())
    );
    const publishedInstCourses = instCourses.filter((c) => c.status === 'Published');
    const avgCompletion =
      publishedInstCourses.length > 0
        ? Math.round(
            publishedInstCourses.reduce((s, c) => s + Number(c.completion || 0), 0) /
              publishedInstCourses.length
          )
        : 0;
    const assignedBatchesAll = batches.filter(
      (b) => b.instructorId === inst.id || b.instructor === inst.name
    );
    const assignedBatchesInWindow = batchesInWindow.filter(
      (b) => b.instructorId === inst.id || b.instructor === inst.name
    );
    const assessmentActivityCount = assessmentsInWindow.filter((a) =>
      instCourses.some((c) => (a.exam || '').toUpperCase().includes((c.code || '').toUpperCase()))
    ).length;

    return {
      id: inst.id,
      name: inst.name,
      email: inst.email,
      dept: inst.dept || 'Faculty',
      spec: inst.spec || '',
      assignedCoursesCount: Math.max((inst.courses || []).length, instCourses.length),
      coursesList: inst.courses || instCourses.map((c) => c.code),
      assignedBatchesCount: assignedBatchesAll.length,
      activeBatchesInWindow: assignedBatchesInWindow.length,
      learnersManaged: Number(inst.assignedLearners || 0),
      completionRate: avgCompletion,
      workload: Number(inst.workload || 0),
      assessmentActivityCount,
      status: inst.status || 'Active',
    };
  });

  // Completion rows built from learner enrolledCourses + unified completions
  const completionRows = [];
  learners.forEach((l) => {
    const scores = (l.assessmentHistory || []).map((a) => Number(a.score || 0));
    const avgScore =
      scores.length > 0 ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null;

    (l.enrolledCourses || []).forEach((ec, idx) => {
      const matchedEnrollment = unifiedEnrollments.find(
        (ue) =>
          ue.email?.toLowerCase() === l.email?.toLowerCase() &&
          ue.courseCode === ec.code
      );
      const dateStr = matchedEnrollment?.deadline || matchedEnrollment?.enrolledDate || l.registeredAt || '';
      const courseInfo = courses.find((c) => c.code === ec.code);
      const isCompleted = ec.status === 'Completed' || Number(ec.progress) >= 100;

      completionRows.push({
        id: `${l.id}-${ec.code}-${idx}`,
        learnerId: l.id,
        learnerName: l.name,
        email: l.email,
        dept: l.dept,
        courseCode: ec.code,
        courseTitle: ec.title,
        category: courseInfo?.category || 'General',
        date: dateStr,
        inWindow: isInWindow(dateStr, window) || rangeOverlapsWindow(matchedEnrollment?.enrolledDate, matchedEnrollment?.deadline, window),
        progress: Number(ec.progress || 0),
        finalScore: avgScore,
        certificateStatus: isCompleted ? 'Issued' : 'In Progress',
        courseStatus: isCompleted ? 'Completed' : 'In Progress',
      });
    });
  });

  const completionInWindowRows = completionRows.filter((r) => r.inWindow || rangeId === 'ytd');

  // Executive KPI derivations from actual datasets
  const activeLearnersCount = learnerRows.filter((l) => l.status === 'Active').length;
  const inactiveLearnersCount = learnerRows.filter((l) => l.status !== 'Active').length;
  const atRiskCount = learnerRows.filter((l) => l.isAtRisk).length;
  const avgLearnerProgress =
    learnerRows.length > 0
      ? Math.round(learnerRows.reduce((s, l) => s + l.progressAvg, 0) / learnerRows.length)
      : 0;

  const publishedCourses = courseRows.filter((c) => c.status === 'Published');
  const avgCourseCompletion =
    publishedCourses.length > 0
      ? (
          publishedCourses.reduce((s, c) => s + c.completion, 0) / publishedCourses.length
        ).toFixed(1)
      : '0.0';
  const totalCourseEnrollments = courseRows.reduce((s, c) => s + c.enrolled, 0);
  const totalCertificates = learnerRows.reduce((s, l) => s + l.certificatesCount, 0);

  return {
    window: { ...window, shortLabel: DATE_RANGE_OPTIONS.find((d) => d.id === rangeId)?.label || window.label },
    rangeId,
    activeOrganizationId,
    isDefaultAcademy,
    hasBackendMembers: apiMembers.length > 0,
    hasBackendCourses: apiCourses.length > 0,

    // Executive Overview metrics & series
    executive: {
      kpis: {
        activeLearningBase: activeLearnersCount,
        totalLearners: learnerRows.length,
        courseCompletionRate: Number(avgCourseCompletion),
        totalCertificatesIssued: totalCertificates,
        activeCourses: publishedCourses.length,
        totalCourses: courseRows.length,
        totalEnrollments: totalCourseEnrollments,
        windowEventsCount: trajectoryEvents.length,
      },
      trajectorySeries,
      categoryCompletionSeries,
      learnerEngagementDonut: [
        {
          key: 'active',
          label: 'Active Learners',
          count: learnerRows.filter((l) => l.status === 'Active' && l.certificatesCount === 0).length ||
            learnerRows.filter((l) => l.status === 'Active').length,
          color: '#2563EB',
        },
        {
          key: 'certified',
          label: 'Certified Graduates',
          count: learnerRows.filter((l) => l.certificatesCount > 0).length,
          color: '#16A34A',
        },
        {
          key: 'inactive',
          label: 'Inactive / At Risk',
          count: inactiveLearnersCount,
          color: '#F59E0B',
        },
      ].map((s) => ({
        ...s,
        value: s.count,
      })),
    },

    // Tab 2: Learner Reports
    learners: {
      kpis: {
        totalLearners: learnerRows.length,
        activeLearners: activeLearnersCount,
        inactiveLearners: inactiveLearnersCount,
        avgProgress: avgLearnerProgress,
        atRisk: atRiskCount,
        activeInWindow: learnerRows.filter((l) => l.hasActivityInWindow).length,
      },
      rows: learnerRows,
      charts: {
        enrollmentTrends: buildTimeBuckets(
          window,
          rangeId,
          learners.map((l) => ({ date: l.registeredAt, weight: 1 }))
        ),
        progressDistribution: [
          { label: '0–25%', value: learnerRows.filter((l) => l.progressAvg <= 25).length, color: '#EF4444' },
          { label: '26–50%', value: learnerRows.filter((l) => l.progressAvg > 25 && l.progressAvg <= 50).length, color: '#F59E0B' },
          { label: '51–75%', value: learnerRows.filter((l) => l.progressAvg > 50 && l.progressAvg <= 75).length, color: '#38BDF8' },
          { label: '76–100%', value: learnerRows.filter((l) => l.progressAvg > 75).length, color: '#22C55E' },
        ],
        assessmentPerformance: (() => {
          const src = assessmentsInWindow.length > 0 ? assessmentsInWindow : learners.flatMap((l) => l.assessmentHistory || []);
          return [
            { label: '< 60%', value: src.filter((a) => a.score < 60).length, color: '#EF4444' },
            { label: '60–74%', value: src.filter((a) => a.score >= 60 && a.score < 75).length, color: '#F59E0B' },
            { label: '75–89%', value: src.filter((a) => a.score >= 75 && a.score < 90).length, color: '#3B82F6' },
            { label: '90–100%', value: src.filter((a) => a.score >= 90).length, color: '#22C55E' },
          ];
        })(),
        activityTrends: buildTimeBuckets(
          window,
          rangeId,
          assessmentsInWindow.map((a) => ({ date: a.date, weight: 1 }))
        ),
        completionByDept: (() => {
          const map = new Map();
          learnerRows.forEach((l) => {
            if (!map.has(l.dept)) map.set(l.dept, { label: l.dept, sum: 0, count: 0 });
            const d = map.get(l.dept);
            d.sum += l.progressAvg;
            d.count += 1;
          });
          return Array.from(map.values()).map((d) => ({
            label: d.label,
            value: Math.round(d.sum / d.count),
            count: d.count,
          }));
        })(),
      },
    },

    // Tab 3: Course Reports
    courses: {
      kpis: {
        totalCourses: courseRows.length,
        publishedCourses: publishedCourses.length,
        totalEnrollments: totalCourseEnrollments,
        avgCompletionRate: Number(avgCourseCompletion),
      },
      rows: courseRows,
      charts: {
        enrollmentComparison: courseRows.map((c) => ({
          label: c.code,
          fullName: c.title,
          value: c.enrolled,
          color: c.status === 'Published' ? '#3B82F6' : '#94A3B8',
        })),
        completionRates: courseRows.map((c) => ({
          label: c.code,
          fullName: c.title,
          value: c.completion,
          color: c.completion >= 75 ? '#22C55E' : '#3B82F6',
        })),
        categoryPerformance: categoryCompletionSeries,
        statusDistribution: [
          {
            key: 'published',
            label: 'Published',
            value: courseRows.filter((c) => c.status === 'Published').length,
            color: '#22C55E',
          },
          {
            key: 'draft',
            label: 'Draft',
            value: courseRows.filter((c) => c.status === 'Draft').length,
            color: '#F59E0B',
          },
          {
            key: 'archived',
            label: 'Archived',
            value: courseRows.filter((c) => c.status === 'Archived').length,
            color: '#64748B',
          },
        ].filter((s) => s.value > 0),
        engagementTrends: trajectorySeries,
      },
    },

    // Tab 4: Instructor Reports
    instructors: {
      kpis: {
        totalInstructors: instructorRows.length,
        activeInstructors: instructorRows.filter((i) => i.status === 'Active').length,
        assignedCourses: instructorRows.reduce((s, i) => s + i.assignedCoursesCount, 0),
        totalLearnersManaged: instructorRows.reduce((s, i) => s + i.learnersManaged, 0),
        avgLearnerCompletion:
          instructorRows.length > 0
            ? Math.round(
                instructorRows.reduce((s, i) => s + i.completionRate, 0) / instructorRows.length
              )
            : 0,
      },
      rows: instructorRows,
      charts: {
        courseAllocation: instructorRows.map((i) => ({
          label: i.name.replace(/^Dr\.\s+/, ''),
          value: i.assignedCoursesCount,
          color: '#3B82F6',
        })),
        learnerDistribution: instructorRows.map((i, idx) => ({
          key: i.id,
          label: i.name,
          value: i.learnersManaged,
          color: ['#3B82F6', '#22C55E', '#F59E0B', '#38BDF8'][idx % 4],
        })),
        completionByInstructor: instructorRows.map((i) => ({
          label: i.name.replace(/^Dr\.\s+/, ''),
          value: i.completionRate,
          color: i.completionRate >= 80 ? '#22C55E' : '#3B82F6',
        })),
        workloadComparison: instructorRows.map((i) => ({
          label: i.name.replace(/^Dr\.\s+/, ''),
          value: i.workload,
          color: i.workload >= 80 ? '#F59E0B' : '#38BDF8',
        })),
        activityTrends: buildTimeBuckets(
          window,
          rangeId,
          assessmentsInWindow.map((a) => ({ date: a.date, weight: 1 }))
        ),
      },
    },

    // Tab 5: Enrollment Reports
    enrollments: {
      kpis: {
        totalEnrollments: unifiedEnrollments.length,
        inWindowEnrollments: enrollmentsInWindow.length,
        activeEnrollments: unifiedEnrollments.filter((e) => e.status === 'Active').length,
        pendingEnrollments: unifiedEnrollments.filter((e) => e.status === 'Pending').length,
        completedEnrollments: unifiedEnrollments.filter((e) => e.status === 'Completed').length,
      },
      rows: unifiedEnrollments.map((e) => ({
        ...e,
        inWindow: isInWindow(e.enrolledDate, window),
        activeDuringWindow:
          isInWindow(e.enrolledDate, window) ||
          rangeOverlapsWindow(e.enrolledDate, e.deadline, window),
      })),
      charts: {
        growthOverTime: buildTimeBuckets(
          window,
          rangeId,
          enrollmentsInWindow.map((e) => ({ date: e.enrolledDate, weight: 1 }))
        ),
        byCourse: (() => {
          const map = new Map();
          unifiedEnrollments.forEach((e) => {
            const k = e.courseCode || 'Other';
            map.set(k, (map.get(k) || 0) + 1);
          });
          return Array.from(map.entries()).map(([label, value]) => ({
            label,
            value,
            color: '#3B82F6',
          }));
        })(),
        byBatch: batches.map((b) => ({
          label: b.batchId || b.name,
          value: Number(b.learnersCount || 0),
          capacity: Number(b.capacity || 0),
          color: b.status === 'Active' ? '#3B82F6' : b.status === 'Completed' ? '#22C55E' : '#F59E0B',
        })),
        statusBreakdown: [
          { key: 'active', label: 'Active', value: unifiedEnrollments.filter((e) => e.status === 'Active').length, color: '#3B82F6' },
          { key: 'completed', label: 'Completed', value: unifiedEnrollments.filter((e) => e.status === 'Completed').length, color: '#22C55E' },
          { key: 'pending', label: 'Pending', value: unifiedEnrollments.filter((e) => e.status === 'Pending').length, color: '#F59E0B' },
        ].filter((s) => s.value > 0),
        byCategory: (() => {
          const map = new Map();
          unifiedEnrollments.forEach((e) => {
            const k = e.category || 'General';
            map.set(k, (map.get(k) || 0) + 1);
          });
          return Array.from(map.entries()).map(([label, value]) => ({
            label,
            value,
            color: '#38BDF8',
          }));
        })(),
      },
    },

    // Tab 6: Completion Reports
    completion: {
      kpis: {
        totalCompletions: completionInWindowRows.filter((r) => r.courseStatus === 'Completed').length,
        overallCompletionRate: Number(avgCourseCompletion),
        certificatesIssued: totalCertificates,
        inProgressCount: completionInWindowRows.filter((r) => r.courseStatus !== 'Completed').length,
      },
      rows: completionInWindowRows,
      charts: {
        completionTrends: buildTimeBuckets(
          window,
          rangeId,
          completionRows
            .filter((r) => r.courseStatus === 'Completed')
            .map((r) => ({ date: r.date, weight: 1 }))
        ),
        byCategory: categoryCompletionSeries,
        completionDistribution: [
          {
            key: 'completed',
            label: 'Completed (100%)',
            value: completionRows.filter((r) => r.progress >= 100).length,
            color: '#22C55E',
          },
          {
            key: 'on_track',
            label: 'On Track (70–99%)',
            value: completionRows.filter((r) => r.progress >= 70 && r.progress < 100).length,
            color: '#3B82F6',
          },
          {
            key: 'in_progress',
            label: 'Early / Needs Push (<70%)',
            value: completionRows.filter((r) => r.progress < 70).length,
            color: '#F59E0B',
          },
        ].filter((s) => s.value > 0),
        certificatesByLearner: learnerRows.map((l) => ({
          label: l.name.split(' ')[0],
          fullName: l.name,
          value: l.certificatesCount,
          color: '#22C55E',
        })),
        incompleteProgress: completionRows
          .filter((r) => r.progress < 100)
          .map((r) => ({
            label: `${r.learnerName.split(' ')[0]} · ${r.courseCode}`,
            value: r.progress,
            color: r.progress < 50 ? '#EF4444' : '#3B82F6',
          })),
      },
    },
  };
}
