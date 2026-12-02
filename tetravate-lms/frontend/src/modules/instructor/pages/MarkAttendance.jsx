import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  RotateCcw,
  Save,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { AttendanceStatusBadge } from '../components/teaching/AttendanceStatusBadge';
import { formatDateTime } from '../components/teaching/attendanceUtils';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormAlert,
  FormField,
  IconButton,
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

export function MarkAttendance() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [courseId, setCourseId] = useState(searchParams.get('courseId') || '');
  const [classId, setClassId] = useState(searchParams.get('classId') || '');

  const [classSession, setClassSession] = useState(null);
  const [roster, setRoster] = useState([]);
  const [hasExisting, setHasExisting] = useState(false);

  const [entries, setEntries] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState({});

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    instructorApi.getClasses({ courseId: courseId || 'ALL' }).then((res) => {
      if (res.success && res.data) {
        setCourses(res.data.courses || []);
        setClasses((res.data.classes || []).filter((c) => c.status !== 'CANCELLED'));
      }
    });
  }, [courseId]);

  const loadRoster = useCallback(async () => {
    if (!classId) {
      setClassSession(null);
      setRoster([]);
      setHasExisting(false);
      setEntries({});
      setSavedSnapshot({});
      return;
    }
    setLoading(true);
    setBanner(null);
    try {
      const res = await instructorApi.getClassAttendance(classId);
      if (!res.success || !res.data) {
        setBanner({ variant: 'error', message: res.message || 'Failed to load class roster.' });
        setRoster([]);
        setLoading(false);
        return;
      }

      const loadedRoster = res.data.roster || [];
      setClassSession(res.data.classSession || null);
      setRoster(loadedRoster);
      setHasExisting(Boolean(res.data.hasExistingRecords));

      const map = {};
      loadedRoster.forEach((r) => {
        map[r.learnerId] = {
          status: r.status || '',
          remarks: r.remarks || '',
        };
      });
      setEntries(map);
      setSavedSnapshot(map);
    } catch {
      setBanner({ variant: 'error', message: 'Unable to load class roster right now.' });
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const dirtyCount = useMemo(() => {
    return Object.keys(entries).filter((id) => {
      const cur = entries[id] || {};
      const orig = savedSnapshot[id] || {};
      return cur.status !== orig.status || (cur.remarks || '') !== (orig.remarks || '');
    }).length;
  }, [entries, savedSnapshot]);

  const markedRowsCount = useMemo(
    () => Object.values(entries).filter((e) => Boolean(e?.status)).length,
    [entries]
  );

  const applyBulkStatus = (targetStatus, onlyUnmarked = false) => {
    setEntries((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        if (onlyUnmarked && next[id]?.status) return;
        next[id] = { ...next[id], status: targetStatus };
      });
      return next;
    });
  };

  const resetUnsavedChanges = () => {
    setEntries(savedSnapshot);
    setBanner(null);
  };

  const executeSave = async () => {
    setConfirmOpen(false);
    setBanner(null);

    const records = Object.entries(entries)
      .filter(([, val]) => Boolean(val?.status))
      .map(([learnerId, val]) => ({
        learnerId,
        status: val.status,
        remarks: String(val.remarks || '').trim(),
      }));

    if (records.length === 0) {
      setBanner({
        variant: 'error',
        message: 'Select an attendance status for at least one learner before saving.',
      });
      return;
    }

    setSaving(true);
    try {
      const res = await instructorApi.saveClassAttendance(classId, records);
      if (!res.success) {
        setBanner({ variant: 'error', message: res.message || 'Failed to save attendance.' });
        return;
      }
      setBanner({
        variant: 'success',
        message: `Attendance persisted for ${res.data?.savedCount || records.length} learner(s).`,
      });
      await loadRoster();
    } catch {
      setBanner({ variant: 'error', message: 'Network or server error while saving attendance.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = () => {
    setBanner(null);
    const records = Object.entries(entries).filter(([, val]) => Boolean(val?.status));
    if (records.length === 0) {
      setBanner({
        variant: 'error',
        message: 'Select an attendance status for at least one learner before saving.',
      });
      return;
    }
    if (hasExisting) {
      setConfirmOpen(true);
      return;
    }
    executeSave();
  };

  return (
    <div className="inst-page">
      <div className="inst-asg-sub-nav">
        <Link to="/instructor/attendance" className="inst-back-link">
          <ArrowLeft size={16} /> Back to Attendance Overview
        </Link>
        <Link to="/instructor/attendance/history" className="inst-back-link">
          Attendance History
        </Link>
      </div>

      <div className="inst-asg-page-header">
        <div>
          <h1 className="inst-asg-heading">Mark & Update Attendance</h1>
          <p className="inst-asg-subheading">
            Select a non-cancelled class session, review active enrolled learners, and save attendance transactionally.
          </p>
        </div>

        {roster.length > 0 && (
          <div className="inst-page-header-actions">
            {dirtyCount > 0 && <Badge variant="warning">{dirtyCount} unsaved change(s)</Badge>}
            <Button
              variant="primary"
              onClick={handleSaveClick}
              loading={saving}
              disabled={saving || markedRowsCount === 0}
            >
              <Save size={15} />
              {hasExisting ? 'Update Attendance' : 'Save Attendance'}
            </Button>
          </div>
        )}
      </div>

      {/* Course & Session Selectors */}
      <Card>
        <div className="inst-modal-grid-2">
          <FormField label="Filter by Course">
            <Select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setClassId('');
                setSearchParams({});
              }}
              disabled={saving}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Class Session" required>
            <Select
              value={classId}
              onChange={(e) => {
                const nextId = e.target.value;
                setClassId(nextId);
                setSearchParams(nextId ? { classId: nextId } : {});
              }}
              disabled={saving}
            >
              <option value="">-- Select a non-cancelled class --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({formatDateTime(c.startTime)})
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        {classSession && (
          <div className="inst-att-session-banner">
            <div>
              <strong>{classSession.title}</strong> · {classSession.courseTitle}
            </div>
            <div className="inst-asg-cell-sub">
              <Calendar size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
              {formatDateTime(classSession.startTime)} · Active Roster: {roster.length} learner
              {roster.length !== 1 ? 's' : ''} · Marked: {markedRowsCount}/{roster.length}
            </div>
          </div>
        )}
      </Card>

      {banner && (
        <div className="inst-asg-banner">
          <FormAlert variant={banner.variant}>{banner.message}</FormAlert>
          <IconButton aria-label="Dismiss notification" onClick={() => setBanner(null)}>
            <X size={14} />
          </IconButton>
        </div>
      )}

      {loading ? (
        <Card className="inst-skeleton" style={{ height: '240px' }} />
      ) : !classId ? (
        <Card className="inst-empty-state">
          <UserCheck size={32} className="inst-empty-icon" />
          <h3>Select a Class Session</h3>
          <p className="inst-text-muted">
            Choose a scheduled or completed class session above to load its active enrolled learners.
          </p>
        </Card>
      ) : roster.length === 0 ? (
        <Card className="inst-empty-state">
          <Users size={32} className="inst-empty-icon" />
          <h3>No Active Enrolled Learners</h3>
          <p className="inst-text-muted">
            Only learners with ACTIVE course enrollments can have attendance recorded.
          </p>
        </Card>
      ) : (
        <>
          {/* Bulk Actions Toolbar */}
          <Card compact>
            <div className="inst-att-bulk-bar">
              <span className="inst-asg-kpi-label">Bulk Actions:</span>
              <div className="inst-page-header-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applyBulkStatus('PRESENT', true)}
                  disabled={saving}
                >
                  <CheckCircle2 size={14} /> Mark Unmarked Present
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applyBulkStatus('PRESENT', false)}
                  disabled={saving}
                >
                  Mark All Present
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => applyBulkStatus('ABSENT', false)}
                  disabled={saving}
                >
                  Mark All Absent
                </Button>
                {dirtyCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={resetUnsavedChanges} disabled={saving}>
                    <RotateCcw size={14} /> Reset Changes
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="inst-asg-table-card">
            <CardHeader style={{ padding: '1rem 1.15rem 0.75rem' }}>
              <CardTitle>Session Roster ({roster.length})</CardTitle>
              <CardDescription>
                Changes are highlighted until saved. Unmarked rows are not sent until a status is selected.
              </CardDescription>
            </CardHeader>

            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Learner</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Remarks</TableHeaderCell>
                    <TableHeaderCell>Last Recorded</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {roster.map((r) => {
                    const entry = entries[r.learnerId] || { status: '', remarks: '' };
                    const orig = savedSnapshot[r.learnerId] || { status: '', remarks: '' };
                    const isDirty =
                      entry.status !== orig.status || (entry.remarks || '') !== (orig.remarks || '');

                    return (
                      <TableRow key={r.learnerId} className={isDirty ? 'inst-att-row-dirty' : ''}>
                        <TableCell>
                          <div className="inst-asg-cell-primary">
                            {r.firstName} {r.lastName}{' '}
                            {isDirty && <Badge variant="warning">Unsaved</Badge>}
                          </div>
                          <div className="inst-asg-cell-sub">{r.email}</div>
                        </TableCell>
                        <TableCell>
                          <Select
                            value={entry.status}
                            onChange={(e) =>
                              setEntries((prev) => ({
                                ...prev,
                                [r.learnerId]: { ...prev[r.learnerId], status: e.target.value },
                              }))
                            }
                            disabled={saving}
                            aria-label={`Attendance status for ${r.firstName} ${r.lastName}`}
                          >
                            <option value="">-- Unmarked --</option>
                            <option value="PRESENT">Present</option>
                            <option value="ABSENT">Absent</option>
                            <option value="LATE">Late</option>
                            <option value="EXCUSED">Excused</option>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input
                            type="text"
                            maxLength={1000}
                            placeholder="Optional notes..."
                            value={entry.remarks}
                            onChange={(e) =>
                              setEntries((prev) => ({
                                ...prev,
                                [r.learnerId]: { ...prev[r.learnerId], remarks: e.target.value },
                              }))
                            }
                            disabled={saving}
                            aria-label={`Remarks for ${r.firstName} ${r.lastName}`}
                          />
                        </TableCell>
                        <TableCell>
                          {r.attendanceId ? (
                            <div>
                              <AttendanceStatusBadge status={r.status} />
                              <div className="inst-asg-cell-sub" style={{ marginTop: '4px' }}>
                                {r.markedByName ? `By ${r.markedByName} · ` : ''}
                                {formatDateTime(r.updatedAt || r.markedAt)}
                              </div>
                            </div>
                          ) : (
                            <span className="inst-text-muted">Not marked yet</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </>
      )}

      {confirmOpen && (
        <ConfirmDialog
          open
          title="Update Existing Attendance Records"
          message={`Save attendance updates for ${markedRowsCount} learner(s) in "${classSession?.title}"?`}
          details="Existing attendance records for modified learners will be updated with your instructor ID and current timestamp."
          confirmLabel="Save Attendance"
          variant="primary"
          loading={saving}
          onConfirm={executeSave}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </div>
  );
}
