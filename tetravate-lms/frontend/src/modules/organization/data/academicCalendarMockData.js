/**
 * TETRAVATE LMS - Academic Calendar Frontend Demonstration Mock Data
 * Pure frontend sample schedule dataset aligned with Apex Tech Academy courses & cohorts.
 */

export const CALENDAR_STORAGE_KEY = 'tetravate_org_calendar_events_v1';

export const CALENDAR_CATEGORIES = [
  {
    id: 'Course Schedule',
    label: 'Course Schedule',
    accent: '#2563EB',
    softLight: 'rgba(37, 99, 235, 0.12)',
    borderLight: 'rgba(37, 99, 235, 0.28)',
    textLight: '#1D4ED8',
    softDark: 'rgba(59, 130, 246, 0.2)',
    borderDark: 'rgba(96, 165, 250, 0.4)',
    textDark: '#93C5FD',
  },
  {
    id: 'Batch Schedule',
    label: 'Batch Schedule',
    accent: '#4F46E5',
    softLight: 'rgba(79, 70, 229, 0.12)',
    borderLight: 'rgba(79, 70, 229, 0.28)',
    textLight: '#4338CA',
    softDark: 'rgba(129, 140, 248, 0.2)',
    borderDark: 'rgba(165, 180, 252, 0.4)',
    textDark: '#C7D2FE',
  },
  {
    id: 'Assessment',
    label: 'Assessment',
    accent: '#D97706',
    softLight: 'rgba(217, 119, 6, 0.12)',
    borderLight: 'rgba(217, 119, 6, 0.3)',
    textLight: '#B45309',
    softDark: 'rgba(245, 158, 11, 0.2)',
    borderDark: 'rgba(251, 191, 36, 0.42)',
    textDark: '#FCD34D',
  },
  {
    id: 'Assignment Deadline',
    label: 'Assignment Deadline',
    accent: '#EA580C',
    softLight: 'rgba(234, 88, 12, 0.12)',
    borderLight: 'rgba(234, 88, 12, 0.28)',
    textLight: '#C2410C',
    softDark: 'rgba(251, 146, 60, 0.2)',
    borderDark: 'rgba(253, 186, 116, 0.4)',
    textDark: '#FDBA74',
  },
  {
    id: 'Examination',
    label: 'Examination',
    accent: '#DC2626',
    softLight: 'rgba(220, 38, 38, 0.12)',
    borderLight: 'rgba(220, 38, 38, 0.28)',
    textLight: '#B91C1C',
    softDark: 'rgba(248, 113, 113, 0.2)',
    borderDark: 'rgba(252, 165, 165, 0.4)',
    textDark: '#FCA5A5',
  },
  {
    id: 'Holiday',
    label: 'Holiday',
    accent: '#059669',
    softLight: 'rgba(5, 150, 105, 0.12)',
    borderLight: 'rgba(5, 150, 105, 0.28)',
    textLight: '#047857',
    softDark: 'rgba(52, 211, 153, 0.2)',
    borderDark: 'rgba(110, 231, 183, 0.4)',
    textDark: '#6EE7B7',
  },
  {
    id: 'General Event',
    label: 'General Event',
    accent: '#475569',
    softLight: 'rgba(71, 85, 105, 0.12)',
    borderLight: 'rgba(71, 85, 105, 0.26)',
    textLight: '#334155',
    softDark: 'rgba(148, 163, 184, 0.2)',
    borderDark: 'rgba(148, 163, 184, 0.4)',
    textDark: '#CBD5E1',
  },
];

export const CALENDAR_AUDIENCES = [
  'Entire Organization',
  'Instructors',
  'Learners',
  'Selected Courses',
  'Selected Batches',
];

export const CALENDAR_VIEWS = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'agenda', label: 'Agenda' },
];

export function toIsoDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso) {
  if (!iso) return new Date();
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysIso(iso, deltaDays) {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + deltaDays);
  return toIsoDate(dt);
}

export function getCategoryMeta(categoryName) {
  return (
    CALENDAR_CATEGORIES.find((c) => c.id === categoryName) ||
    CALENDAR_CATEGORIES[CALENDAR_CATEGORIES.length - 1]
  );
}

export function formatTime12(hhmm) {
  if (!hhmm) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatEventTimeSummary(event) {
  if (event.allDay) return 'All Day';
  const start = formatTime12(event.startTime);
  const end = formatTime12(event.endTime);
  if (start && end) return `${start} – ${end}`;
  return start || end || 'Scheduled';
}

export function getEventStatus(event, now = new Date()) {
  const todayIso = toIsoDate(now);
  const startIso = event.startDate;
  const endIso = event.endDate || event.startDate;

  if (endIso < todayIso) return 'Completed';
  if (startIso > todayIso) return 'Upcoming';

  if (event.allDay) {
    return 'Ongoing';
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = (event.startTime || '00:00').split(':').map(Number);
  const [eh, em] = (event.endTime || '23:59').split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;

  if (todayIso === endIso && nowMinutes > endMin) return 'Completed';
  if (todayIso === startIso && nowMinutes < startMin) return 'Upcoming';
  return 'Ongoing';
}

export function eventOccursOnDate(event, isoDate) {
  const start = event.startDate;
  const end = event.endDate || event.startDate;
  return isoDate >= start && isoDate <= end;
}

export function buildInitialCalendarEvents(referenceDate = new Date()) {
  const todayIso = toIsoDate(referenceDate);

  return [
    {
      id: 'evt-001',
      title: 'CS-402 Distributed Consensus Live Lecture',
      description: 'Interactive architecture seminar covering Raft leader election, replicated logs, and linearizability guarantees.',
      category: 'Course Schedule',
      startDate: addDaysIso(todayIso, -5),
      endDate: addDaysIso(todayIso, -5),
      startTime: '10:00',
      endTime: '12:00',
      allDay: false,
      targetAudience: 'Selected Courses',
      courseId: 'c-001',
      courseCode: 'CS-402',
      courseName: 'Distributed Cloud & AI Systems',
      batchId: 'b-001',
      batchCode: 'B-2026-AUTUMN-A',
      batchName: 'Autumn 2026 Cloud Engineering Cohort',
      location: 'Lecture Hall 4B / https://meet.apextech.edu/cs402',
      isDemo: true,
    },
    {
      id: 'evt-002',
      title: 'SE-218 Zero-Trust Midterm Lab Quiz',
      description: 'Timed practical evaluation verifying SPIFFE workload identity attestation and mTLS certificate rotation.',
      category: 'Assessment',
      startDate: addDaysIso(todayIso, -2),
      endDate: addDaysIso(todayIso, -2),
      startTime: '14:00',
      endTime: '15:30',
      allDay: false,
      targetAudience: 'Selected Batches',
      courseId: 'c-002',
      courseCode: 'SE-218',
      courseName: 'Zero-Trust Security Architecture',
      batchId: 'b-002',
      batchCode: 'B-2026-SEC-01',
      batchName: 'Q4 Cyber Defense Training Batch',
      location: 'Cyber Range Virtual Pod 02',
      isDemo: true,
    },
    {
      id: 'evt-003',
      title: 'Autumn 2026 Cohort Sprint Review',
      description: 'Cohort checkpoint session reviewing multi-region vector DB indexing benchmarks with Dr. Vikram Sethi.',
      category: 'Batch Schedule',
      startDate: todayIso,
      endDate: todayIso,
      startTime: '00:05',
      endTime: '23:50',
      allDay: false,
      targetAudience: 'Selected Batches',
      courseId: 'c-001',
      courseCode: 'CS-402',
      courseName: 'Distributed Cloud & AI Systems',
      batchId: 'b-001',
      batchCode: 'B-2026-AUTUMN-A',
      batchName: 'Autumn 2026 Cloud Engineering Cohort',
      location: 'Cluster Sandbox Alpha',
      isDemo: true,
    },
    {
      id: 'evt-004',
      title: 'DE-305 Kafka Watermarks Project Submission',
      description: 'Final submission deadline for stateful Flink stream join pipelines and throughput telemetry report.',
      category: 'Assignment Deadline',
      startDate: todayIso,
      endDate: todayIso,
      startTime: '18:00',
      endTime: '19:00',
      allDay: false,
      targetAudience: 'Learners',
      courseId: 'c-003',
      courseCode: 'DE-305',
      courseName: 'Real-Time Streaming Pipelines',
      batchId: '',
      batchCode: '',
      batchName: '',
      location: 'LMS Assignment Portal',
      isDemo: true,
    },
    {
      id: 'evt-005',
      title: 'Faculty Academic Calibration & Syllabus Sync',
      description: 'Monthly academic council meeting across instructors to align grading rubrics and AI governance modules.',
      category: 'General Event',
      startDate: addDaysIso(todayIso, 1),
      endDate: addDaysIso(todayIso, 1),
      startTime: '11:00',
      endTime: '12:30',
      allDay: false,
      targetAudience: 'Instructors',
      courseId: '',
      courseCode: '',
      courseName: '',
      batchId: '',
      batchCode: '',
      batchName: '',
      location: 'https://meet.apextech.edu/faculty-council',
      isDemo: true,
    },
    {
      id: 'evt-006',
      title: 'SE-218 Capstone Certification Examination',
      description: 'Proctored final practical examination required for Zero-Trust Security Architecture credential issuance.',
      category: 'Examination',
      startDate: addDaysIso(todayIso, 3),
      endDate: addDaysIso(todayIso, 3),
      startTime: '09:30',
      endTime: '12:00',
      allDay: false,
      targetAudience: 'Selected Batches',
      courseId: 'c-002',
      courseCode: 'SE-218',
      courseName: 'Zero-Trust Security Architecture',
      batchId: 'b-002',
      batchCode: 'B-2026-SEC-01',
      batchName: 'Q4 Cyber Defense Training Batch',
      location: 'Exam Center & Virtual Proctoring Room 1',
      isDemo: true,
    },
    {
      id: 'evt-007',
      title: 'Institutional Cloud Innovation Symposium',
      description: 'Organization-wide showcase featuring engineering project demos, guest lectures, and graduation honors.',
      category: 'General Event',
      startDate: addDaysIso(todayIso, 5),
      endDate: addDaysIso(todayIso, 6),
      startTime: '09:00',
      endTime: '17:00',
      allDay: true,
      targetAudience: 'Entire Organization',
      courseId: '',
      courseCode: '',
      courseName: '',
      batchId: '',
      batchCode: '',
      batchName: '',
      location: 'Silicon Corridor Main Auditorium',
      isDemo: true,
    },
    {
      id: 'evt-008',
      title: 'AI-310 Prompt Guardrails Workshop',
      description: 'Hands-on course briefing covering compliance guardrails and automated red-teaming suites for enterprise LLMs.',
      category: 'Course Schedule',
      startDate: addDaysIso(todayIso, 8),
      endDate: addDaysIso(todayIso, 8),
      startTime: '14:00',
      endTime: '16:00',
      allDay: false,
      targetAudience: 'Selected Courses',
      courseId: 'c-004',
      courseCode: 'AI-310',
      courseName: 'Enterprise LLM Governance',
      batchId: 'b-003',
      batchCode: 'B-2027-WINTER-A',
      batchName: 'Winter 2027 Cloud Accelerator Cohort',
      location: 'Virtual Hall A',
      isDemo: true,
    },
    {
      id: 'evt-009',
      title: 'CS-402 Final Term Assessment Window',
      description: 'Formal 90-minute term assessment evaluating distributed systems fault tolerance and neural serving.',
      category: 'Assessment',
      startDate: addDaysIso(todayIso, 11),
      endDate: addDaysIso(todayIso, 11),
      startTime: '10:00',
      endTime: '11:30',
      allDay: false,
      targetAudience: 'Selected Courses',
      courseId: 'c-001',
      courseCode: 'CS-402',
      courseName: 'Distributed Cloud & AI Systems',
      batchId: 'b-001',
      batchCode: 'B-2026-AUTUMN-A',
      batchName: 'Autumn 2026 Cloud Engineering Cohort',
      location: 'Assessment Sandbox Gateway',
      isDemo: true,
    },
    {
      id: 'evt-010',
      title: 'Winter Academic Break',
      description: 'Institutional holiday observance. Live instructional sessions pause while self-paced labs remain open.',
      category: 'Holiday',
      startDate: addDaysIso(todayIso, 14),
      endDate: addDaysIso(todayIso, 15),
      startTime: '00:00',
      endTime: '23:59',
      allDay: true,
      targetAudience: 'Entire Organization',
      courseId: '',
      courseCode: '',
      courseName: '',
      batchId: '',
      batchCode: '',
      batchName: '',
      location: 'Organization-Wide Observance',
      isDemo: true,
    },
    {
      id: 'evt-011',
      title: 'Winter 2027 Cohort Orientation & Onboarding',
      description: 'Batch kick-off briefing for incoming Winter 2027 Cloud Accelerator Cohort members.',
      category: 'Batch Schedule',
      startDate: addDaysIso(todayIso, 18),
      endDate: addDaysIso(todayIso, 18),
      startTime: '13:00',
      endTime: '14:30',
      allDay: false,
      targetAudience: 'Selected Batches',
      courseId: 'c-001',
      courseCode: 'CS-402',
      courseName: 'Distributed Cloud & AI Systems',
      batchId: 'b-003',
      batchCode: 'B-2027-WINTER-A',
      batchName: 'Winter 2027 Cloud Accelerator Cohort',
      location: 'Virtual Hall A & Lab Cluster 1',
      isDemo: true,
    },
  ];
}
