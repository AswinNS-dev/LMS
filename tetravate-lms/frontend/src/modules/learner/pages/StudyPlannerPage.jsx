import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlarmClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { ProgressBar } from '../components/ProgressBar';
import { StatusBadge } from '../components/StatusBadge';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate } from '../utils/format';

const EMPTY_FORM = {
  title: '',
  objective: '',
  studyDate: '',
  startTime: '18:00',
  endTime: '18:45',
  reminderMinutes: 30,
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function conflictText(error) {
  const conflicts = error?.details?.conflicts || error?.data?.conflicts || [];
  if (!conflicts.length) return error.message;
  return (
    error.message +
    ' Existing: ' +
    conflicts
      .map((item) => item.startTime + '–' + item.endTime + ' ' + (item.title || 'study session'))
      .join(', ') +
    '. Choose another time or save it anyway.'
  );
}

function SessionRow({ session, onComplete, onDelete, busy }) {
  const target = session.lessonId
    ? '/learner/courses/' + session.courseId + '/learn/' + session.lessonId
    : session.courseId
    ? '/learner/courses/' + session.courseId
    : null;
  return (
    <li className="lr-session">
      <span className="lr-session__time" aria-hidden="true">
        <strong>{session.startTime}</strong>
        <span>{session.durationMinutes} min</span>
      </span>
      <div className="lr-session__body">
        <div className="lr-session__title-row">
          <p className="lr-session__title">{session.title}</p>
          {session.status === 'COMPLETED' ? (
            <StatusBadge variant="success" dot>Completed</StatusBadge>
          ) : session.isOverdue ? (
            <StatusBadge variant="warning" dot>Past due</StatusBadge>
          ) : (
            <StatusBadge variant="primary" dot>Planned</StatusBadge>
          )}
        </div>
        <p className="lr-session__meta">
          {formatDate(session.studyDate, { weekday: true })}
          {session.courseTitle ? ' · ' + session.courseTitle : ''}
          {session.objective ? ' · ' + session.objective : ''}
        </p>
        <div className="lr-session__actions">
          {target ? <Link className="lr-link" to={target}>Open material</Link> : null}
          {session.status === 'PENDING' ? (
            <button
              type="button"
              className="lr-btn lr-btn--secondary lr-btn--sm"
              onClick={() => onComplete(session.id)}
              disabled={busy}
            >
              <CheckCircle2 size={14} /> Mark done
            </button>
          ) : null}
          <button
            type="button"
            className="lr-icon-btn lr-icon-btn--ghost"
            aria-label={'Delete ' + session.title}
            onClick={() => onDelete(session.id)}
            disabled={busy}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </li>
  );
}

export function StudyPlannerPage() {
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getPlannerOverview().then(unwrap),
    []
  );
  const [formOpen, setFormOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM, studyDate: todayIso() });
  const [goal, setGoal] = useState({ targetSessions: 5, targetMinutes: 240 });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [pageError, setPageError] = useState(null);

  const week = data?.week;
  const summary = week?.summary || { total: 0, completed: 0, minutesPlanned: 0 };
  const allSessions = useMemo(() => {
    const sessions = [...(data?.today || [])];
    for (const session of data?.upcoming || []) {
      if (!sessions.some((item) => item.id === session.id)) sessions.push(session);
    }
    return sessions;
  }, [data]);

  const updateField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const submit = async (allowConflict = false) => {
    if (!form.title.trim()) {
      setFormError('Give the session a short title.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const result = unwrap(
        await learnerApi.createStudySession({
          ...form,
          studyDate: form.studyDate || todayIso(),
          allowConflict,
        })
      );
      setData((previous) => (previous ? { ...previous, today: result.session.studyDate === todayIso() ? [...(previous.today || []), result.session] : previous.today, upcoming: result.session.studyDate === todayIso() ? previous.upcoming : [...(previous.upcoming || []), result.session].slice(0, 5) } : previous));
      setFormOpen(false);
      setConflict(false);
      setForm({ ...EMPTY_FORM, studyDate: todayIso() });
      refetch();
    } catch (submitError) {
      setFormError(conflictText(submitError));
      setConflict(submitError.code === 'SCHEDULE_CONFLICT');
    } finally {
      setBusy(false);
    }
  };

  const complete = async (sessionId) => {
    setBusy(true);
    try {
      await learnerApi.completeStudySession(sessionId).then(unwrap);
      refetch();
    } catch (completeError) {
      setPageError(completeError.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (sessionId) => {
    setBusy(true);
    try {
      await learnerApi.deleteStudySession(sessionId).then(unwrap);
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  const saveGoal = async () => {
    setBusy(true);
    try {
      await learnerApi
        .saveStudyGoal({
          weekStart: week?.weekStart,
          targetSessions: Number(goal.targetSessions),
          targetMinutes: Number(goal.targetMinutes),
        })
        .then(unwrap);
      setGoalOpen(false);
      refetch();
    } catch (goalError) {
      setPageError(goalError.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading your study planner" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Study planner"
        title="Plan focused study time"
        description="Schedule study blocks around your lessons, assessments and flashcards. We highlight time clashes before saving."
        actions={
          <div className="lr-toolbar">
            <button type="button" className="lr-btn lr-btn--secondary" onClick={() => {
              setGoal({
                targetSessions: week?.targetSessions || 5,
                targetMinutes: week?.targetMinutes || 240,
              });
              setGoalOpen(true);
            }}>
              <Target size={16} /> Weekly goal
            </button>
            <button type="button" className="lr-btn lr-btn--primary" onClick={() => setFormOpen(true)}>
              <Plus size={16} /> Schedule session
            </button>
          </div>
        }
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-stat-grid">
        <StatCard icon={CalendarDays} label="Sessions this week" value={summary.total} hint={(week?.weekStart ? formatDate(week.weekStart) + ' – ' + formatDate(week.weekEnd) : '')} tone="primary" />
        <StatCard icon={CheckCircle2} label="Completed" value={summary.completed} hint={'Goal: ' + (week?.targetSessions || 5) + ' sessions'} tone="success" />
        <StatCard icon={Clock3} label="Minutes planned" value={summary.minutesPlanned} hint={summary.minutesCompleted + ' minutes completed'} tone="info" />
        <StatCard icon={AlarmClock} label="Weekly progress" value={(week?.progressPercent || 0) + '%'} hint="Completed against your weekly goal" tone="warning" />
      </div>

      <div className="lr-two-col">
        <SectionCard
          title="Today's plan"
          subtitle={formatDate(todayIso(), { weekday: true })}
        >
          {allSessions.length ? (
            <ul className="lr-session-list">
              {allSessions.map((session) => (
                <SessionRow
                  key={session.id}
                  session={session}
                  onComplete={complete}
                  onDelete={remove}
                  busy={busy}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="Nothing scheduled today"
              description="Block out 30–45 minutes and your future self will thank you."
              action={
                <button type="button" className="lr-btn lr-btn--primary" onClick={() => setFormOpen(true)}>
                  Schedule a session
                </button>
              }
            />
          )}
        </SectionCard>

        <div className="lr-stack">
          <SectionCard title="This week" subtitle="Your planned study rhythm">
            <ProgressBar
              value={week?.progressPercent || 0}
              label={'Weekly goal: ' + summary.completed + ' of ' + (week?.targetSessions || 5) + ' sessions'}
            />
            <p className="lr-muted lr-mt-sm">
              {(week?.targetMinutes || 0) > 0
                ? 'Target: ' + week.targetMinutes + ' minutes. Planned: ' + summary.minutesPlanned + ' minutes.'
                : 'Set a weekly minute target to keep your plan balanced.'}
            </p>
            <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm lr-mt-sm" onClick={() => setGoalOpen(true)}>
              <Target size={14} /> Adjust goal
            </button>
          </SectionCard>

          <SectionCard title="Upcoming" subtitle="The next five planned sessions">
            {(data?.upcoming || []).length ? (
              <ul className="lr-session-list lr-session-list--compact">
                {(data?.upcoming || []).map((session) => (
                  <li className="lr-upcoming-simple" key={session.id}>
                    <span className="lr-upcoming-simple__date">
                      {formatDate(session.studyDate)}
                    </span>
                    <span className="lr-upcoming-simple__body">
                      <strong>{session.title}</strong>
                      <span>{session.startTime}–{session.endTime}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="lr-muted">No upcoming sessions yet.</p>
            )}
          </SectionCard>
        </div>
      </div>

      <FormModal
        open={formOpen}
        title="Schedule a study session"
        description="Sessions are private to you and appear on your learning calendar."
        submitLabel={conflict ? 'Save anyway' : 'Schedule session'}
        busy={busy}
        error={formError}
        onCancel={() => {
          setFormOpen(false);
          setFormError(null);
          setConflict(false);
        }}
        onSubmit={() => submit(conflict)}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="planner-title">Title</label>
          <input
            id="planner-title"
            className="lr-input"
            value={form.title}
            maxLength={150}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder="Revise assessment 2"
          />
        </div>
        <div className="lr-field-row">
          <div className="lr-field">
            <label className="lr-label" htmlFor="planner-date">Date</label>
            <input
              id="planner-date"
              type="date"
              className="lr-input"
              value={form.studyDate}
              min={todayIso()}
              onChange={(event) => updateField('studyDate', event.target.value)}
            />
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="planner-start">Start</label>
            <input
              id="planner-start"
              type="time"
              className="lr-input"
              value={form.startTime}
              onChange={(event) => updateField('startTime', event.target.value)}
            />
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="planner-end">End</label>
            <input
              id="planner-end"
              type="time"
              className="lr-input"
              value={form.endTime}
              onChange={(event) => updateField('endTime', event.target.value)}
            />
          </div>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="planner-objective">Objective (optional)</label>
          <input
            id="planner-objective"
            className="lr-input"
            value={form.objective}
            maxLength={500}
            onChange={(event) => updateField('objective', event.target.value)}
            placeholder="Finish module 3 and review flashcards"
          />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="planner-reminder">Reminder</label>
          <select
            id="planner-reminder"
            className="lr-select"
            value={form.reminderMinutes}
            onChange={(event) => updateField('reminderMinutes', Number(event.target.value))}
          >
            <option value={0}>At the start time</option>
            <option value={10}>10 minutes before</option>
            <option value={30}>30 minutes before</option>
            <option value={60}>1 hour before</option>
            <option value={1440}>1 day before</option>
          </select>
        </div>
      </FormModal>

      <FormModal
        open={goalOpen}
        title="Weekly study goal"
        description="Goals are stored per week, starting Monday (UTC)."
        submitLabel="Save goal"
        busy={busy}
        onCancel={() => setGoalOpen(false)}
        onSubmit={saveGoal}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="goal-sessions">Sessions per week</label>
          <input
            id="goal-sessions"
            type="number"
            min={1}
            max={40}
            className="lr-input"
            value={goal.targetSessions}
            onChange={(event) => setGoal((previous) => ({ ...previous, targetSessions: event.target.value }))}
          />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="goal-minutes">Minutes per week</label>
          <input
            id="goal-minutes"
            type="number"
            min={0}
            max={6000}
            className="lr-input"
            value={goal.targetMinutes}
            onChange={(event) => setGoal((previous) => ({ ...previous, targetMinutes: event.target.value }))}
          />
        </div>
      </FormModal>
    </div>
  );
}
