import React, { useEffect, useState, useCallback } from 'react';
import { Download, Printer, FileSpreadsheet } from 'lucide-react';
import { instructorApi } from '../services/instructorApi';

const REPORT_TYPES = [
  { value: 'course-performance', label: 'Course Performance Report' },
  { value: 'learner-progress', label: 'Learner Progress Report' },
  { value: 'assignment-performance', label: 'Assignment Performance Report' },
  { value: 'quiz-performance', label: 'Quiz Performance Report' },
  { value: 'attendance', label: 'Attendance Report' },
];

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const str = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRowsToCsv(rows, filename) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const controlStyle = {
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-subtle)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function Reports() {
  const [reportType, setReportType] = useState('course-performance');
  const [courseId, setCourseId] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [courses, setCourses] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    instructorApi.getCourses().then((res) => {
      if (res.success && res.data?.courses) setCourses(res.data.courses);
    });
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    const res = await instructorApi.getReport(reportType, { courseId, startDate, endDate });
    if (res.success && res.data?.rows) {
      setRows(res.data.rows);
    } else {
      setRows([]);
    }
    setLoading(false);
  }, [reportType, courseId, startDate, endDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <select value={reportType} onChange={(e) => setReportType(e.target.value)} style={controlStyle}>
            {REPORT_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <select value={courseId} onChange={(e) => setCourseId(e.target.value)} style={controlStyle}>
            <option value="ALL">All Courses</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={controlStyle} />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={controlStyle} />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="inst-btn-secondary" onClick={() => window.print()} disabled={rows.length === 0}>
            <Printer size={14} /> Print
          </button>
          <button
            type="button"
            className="inst-btn-primary"
            disabled={rows.length === 0}
            onClick={() => exportRowsToCsv(rows, `tetravate-${reportType}-${new Date().toISOString().slice(0, 10)}.csv`)}
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="inst-card" style={{ height: '200px', opacity: 0.65 }} />
      ) : rows.length === 0 ? (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <FileSpreadsheet size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700 }}>No records available for this report</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Adjust your filters or wait for course activity.</p>
        </div>
      ) : (
        <div className="inst-card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-subtle)' }}>
                {headers.map((h) => (
                  <th key={h} style={{ padding: '0.75rem 0.9rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--color-border)' }}>
                  {headers.map((h) => (
                    <td key={h} style={{ padding: '0.7rem 0.9rem' }}>
                      {row[h] !== null && row[h] !== undefined ? String(row[h]) : 'Not available'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
