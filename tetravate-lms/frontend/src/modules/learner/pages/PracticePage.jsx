import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronRight,
  ClipboardCheck,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { ProgressBar } from '../components/ProgressBar';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatDate, pluralize, timeAgo } from '../utils/format';

const MODES = [
  { value: 'QUICK', title: 'Quick practice', description: 'A mixed set from your courses.', icon: Timer },
  { value: 'TOPIC', title: 'Practise a topic', description: 'Focus on one course or assessment.', icon: Target },
  { value: 'REVISION', title: 'Revise mistakes', description: 'Questions you answered incorrectly before.', icon: RotateCcw },
];

function PracticeRunner({ sessionId, onExit }) {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getPracticeSession(sessionId).then(unwrap),
    [sessionId]
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState(null);
  const [notice, setNotice] = useState(null);

  const questions = data?.questions || [];
  const session = data?.session;
  const question = questions[index];

  useEffect(() => {
    if (!questions.length) return;
    const firstOpen = questions.findIndex((item) => !item.answered);
    setIndex(firstOpen === -1 ? questions.length : firstOpen);
  }, [questions.length]);

  const submitAnswer = async () => {
    if (selected === null || !question) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = unwrap(
        await learnerApi.answerPracticeQuestion(sessionId, {
          questionId: question.id,
          selectedOptionIndex: selected,
        })
      );
      setFeedback(result);
      refetch();
    } catch (answerError) {
      setNotice(answerError.message);
    } finally {
      setBusy(false);
    }
  };

  const complete = async () => {
    setBusy(true);
    try {
      const result = unwrap(await learnerApi.completePracticeSession(sessionId));
      setSummary(result);
      setFinished(true);
    } catch (completeError) {
      setNotice(completeError.message);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    setFeedback(null);
    setSelected(null);
    if (index + 1 < questions.length) setIndex(index + 1);
    else complete();
  };

  if (loading) return <LoadingState label="Loading practice session" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!session) return null;

  if (finished) {
    const resultSession = summary?.session || session;
    return (
      <SectionCard title="Practice complete" subtitle={formatDate(resultSession.startedAt, { weekday: true })}>
        <div className="lr-practice-result">
          <div className="lr-practice-result__score">
            <strong>{resultSession.score}%</strong>
            <span>{resultSession.correctCount} of {resultSession.questionCount} correct</span>
          </div>
          <p className="lr-muted">This was practice, not a graded assessment. Your answers only affect your practice history.</p>
          <div className="lr-toolbar">
            <button type="button" className="lr-btn lr-btn--primary" onClick={onExit}>Back to practice</button>
            <button type="button" className="lr-btn lr-btn--secondary" onClick={() => { setFinished(false); setSummary(null); setFeedback(null); setSelected(null); setIndex(0); refetch(); }}>
              <RotateCcw size={15} /> Review questions
            </button>
          </div>
        </div>
        <ul className="lr-practice-review">
          {(summary?.questions || questions).map((item, position) => (
            <li key={item.id}>
              <p className="lr-practice-review__question">{position + 1}. {item.questionText}</p>
              <p className="lr-practice-review__answer">
                {item.isCorrect ? <Check size={14} /> : <X size={14} />}
                Your answer: {item.selectedOptionIndex === null || item.selectedOptionIndex === undefined ? 'not answered' : (item.options || [])[item.selectedOptionIndex]}
                {!item.isCorrect && item.correctOptionIndex !== undefined && item.correctOptionIndex !== null
                  ? ' · Correct: ' + (item.options || [])[item.correctOptionIndex]
                  : ''}
              </p>
              {item.explanation ? <p className="lr-muted lr-text-sm">{item.explanation}</p> : null}
            </li>
          ))}
        </ul>
      </SectionCard>
    );
  }

  if (!question || index >= questions.length) {
    return (
      <SectionCard title="Practice session">
        <p className="lr-muted">All questions are answered.</p>
        <button type="button" className="lr-btn lr-btn--primary" onClick={complete} disabled={busy}>Finish session</button>
      </SectionCard>
    );
  }

  const answered = question.answered;
  const answeredIndex = answered ? question.selectedOptionIndex : feedback ? selected : null;
  const correctIndex = feedback ? feedback.correctOptionIndex : question.correctOptionIndex;

  return (
    <SectionCard
      title={'Question ' + (index + 1) + ' of ' + questions.length}
      subtitle={(session.mode === 'AI' ? 'AI-generated practice' : 'Practice') + (session.topic ? ' · ' + session.topic : '')}
      action={<button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={onExit}><ArrowLeft size={14} /> Exit</button>}
    >
      <ProgressBar value={Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100)} label="Session progress" />
      <p className="lr-question-text">{question.questionText}</p>
      <div className="lr-answer-list" role="radiogroup" aria-label="Answer options">
        {(question.options || []).map((option, optionIndex) => {
          let tone = '';
          if (answered && correctIndex !== null && correctIndex !== undefined) {
            if (optionIndex === correctIndex) tone = ' is-correct';
            else if (optionIndex === answeredIndex) tone = ' is-wrong';
          } else if (!answered && selected === optionIndex) {
            tone = ' is-selected';
          }
          return (
            <button
              key={optionIndex}
              type="button"
              role="radio"
              aria-checked={selected === optionIndex}
              className={'lr-answer' + tone}
              onClick={() => { if (!answered && !feedback) setSelected(optionIndex); }}
              disabled={answered || Boolean(feedback) || busy}
            >
              <span className="lr-answer__letter">{String.fromCharCode(65 + optionIndex)}</span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>

      {answered && question.explanation ? (
        <p className="lr-note-banner">{question.explanation}</p>
      ) : feedback ? (
        <p className={'lr-note-banner' + (feedback.isCorrect ? ' lr-note-banner--success' : ' lr-note-banner--danger')}>
          {feedback.isCorrect ? 'Correct.' : 'Not quite.'} {question.explanation || ''}
        </p>
      ) : null}
      {notice ? <div className="lr-alert lr-alert--danger" role="alert">{notice}</div> : null}

      <div className="lr-practice-actions">
        {!answered && !feedback ? (
          <button type="button" className="lr-btn lr-btn--primary" onClick={submitAnswer} disabled={selected === null || busy}>
            Check answer
          </button>
        ) : (
          <button type="button" className="lr-btn lr-btn--primary" onClick={next} disabled={busy}>
            {index + 1 < questions.length ? 'Next question' : 'Finish session'} <ChevronRight size={15} />
          </button>
        )}
        <button type="button" className="lr-btn lr-btn--secondary" onClick={complete} disabled={busy}>Finish now</button>
      </div>
    </SectionCard>
  );
}

export function PracticePage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getPracticeOverview().then(unwrap),
    []
  );
  const courses = useLearnerResource(() => learnerApi.getCourses().then(unwrap), []);
  const aiSets = useLearnerResource(() => learnerApi.getAiPracticeSets().then(unwrap), []);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [mode, setMode] = useState('QUICK');
  const [runner, setRunner] = useState(null);
  const [form, setForm] = useState({ courseId: '', assessmentId: '', topic: '', difficulty: 'MIXED', questionCount: 10, isTimed: false, durationMinutes: 15 });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [pageError, setPageError] = useState(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiForm, setAiForm] = useState({ courseId: '', lessonId: '', topic: '', difficulty: 'MEDIUM', questionCount: 8 });
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiPreview, setAiPreview] = useState(null);

  const stats = data?.stats || { sessionsCompleted: 0, averageScore: 0, bestScore: 0, questionsPractised: 0, accuracy: 0 };
  const topics = data?.topics || [];
  const sessions = data?.sessions || [];

  const start = async () => {
    setBusy(true);
    setFormError(null);
    try {
      const created = unwrap(
        await learnerApi.startPracticeSession({
          ...form,
          mode,
          courseId: form.courseId || null,
          assessmentId: form.assessmentId || null,
          questionCount: Number(form.questionCount),
          durationMinutes: Number(form.durationMinutes),
        })
      );
      setSessionOpen(false);
      setRunner(created.id);
      refetch();
    } catch (startError) {
      setFormError(startError.message);
    } finally {
      setBusy(false);
    }
  };

  const startAi = async () => {
    setAiBusy(true);
    setAiError(null);
    try {
      const preview = unwrap(
        await learnerApi.generateAiPractice({
          ...aiForm,
          courseId: aiForm.courseId || null,
          lessonId: aiForm.lessonId || null,
          questionCount: Number(aiForm.questionCount),
        })
      );
      setAiPreview(preview);
      aiSets.refetch();
    } catch (generateError) {
      setAiError(generateError.message);
    } finally {
      setAiBusy(false);
    }
  };

  const beginAiSet = async (setId) => {
    setAiBusy(true);
    setAiError(null);
    try {
      const created = unwrap(await learnerApi.startAiPractice(setId, { isTimed: false }));
      setAiOpen(false);
      setAiPreview(null);
      setRunner(created.id);
      refetch();
    } catch (aiStartError) {
      setAiError(aiStartError.message);
    } finally {
      setAiBusy(false);
    }
  };

  const [searchParams, setSearchParams] = useSearchParams();

 useEffect(() => {
 const aiSetId = searchParams.get('aiSet');
 if (!aiSetId) return;
 setSearchParams({}, { replace: true });
 beginAiSet(aiSetId);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [searchParams]);

 const openMode = (nextMode) => {
    setMode(nextMode);
    setForm((previous) => ({ ...previous, topic: '', courseId: nextMode === 'REVISION' ? '' : previous.courseId }));
    setFormError(null);
    setSessionOpen(true);
  };

  if (runner) {
    return (
      <div className="lr-page">
        <PageHeader eyebrow="Practice zone" title="Practice session" description="Practise safely: answers here never affect your graded assessments." />
        <PracticeRunner sessionId={runner} onExit={() => { setRunner(null); refetch(); }} />
      </div>
    );
  }

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Practice zone"
        title="Practise without the pressure"
        description="Self-check questions from your courses, your past mistakes, or generate a fresh set with AI."
        actions={
          <button type="button" className="lr-btn lr-btn--primary" onClick={() => { setAiError(null); setAiPreview(null); setAiOpen(true); }}>
            <Sparkles size={16} /> AI practice
          </button>
        }
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-stat-grid">
        <StatCard icon={ClipboardCheck} label="Sessions" value={stats.sessionsCompleted} hint="Completed practice rounds" tone="primary" />
        <StatCard icon={Check} label="Accuracy" value={stats.accuracy + '%'} hint={pluralize(stats.questionsPractised, 'question') + ' practised'} tone="success" />
        <StatCard icon={Target} label="Average score" value={stats.averageScore + '%'} hint={stats.bestScore ? 'Best: ' + stats.bestScore + '%' : 'No scores yet'} tone="info" />
        <StatCard icon={Bot} label="AI sets" value={(aiSets.data || []).length} hint="Saved generated practice" tone="warning" />
      </div>

      <div className="lr-mode-grid">
        {MODES.map((item) => {
          const Icon = item.icon;
          return (
            <button type="button" className="lr-mode-card" key={item.value} onClick={() => openMode(item.value)}>
              <span className="lr-mode-card__icon" aria-hidden="true"><Icon size={20} /></span>
              <span className="lr-mode-card__title">{item.title}</span>
              <span className="lr-mode-card__text">{item.description}</span>
              <span className="lr-link">Set up <ChevronRight size={14} /></span>
            </button>
          );
        })}
      </div>

      <div className="lr-two-col">
        <SectionCard title="Recent practice" subtitle="Your latest rounds">
          {loading ? (
            <LoadingState label="Loading practice history" />
          ) : error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : sessions.length ? (
            <ul className="lr-practice-history">
              {sessions.map((session) => (
                <li key={session.id}>
                  <span className="lr-practice-history__score">{session.score === null ? '—' : session.score + '%'}</span>
                  <span className="lr-practice-history__body">
                    <strong>{session.mode === 'AI' ? 'AI practice' : session.mode === 'REVISION' ? 'Revision' : 'Quick practice'}</strong>
                    <span>{session.topic || session.courseTitle || 'Mixed questions'} · {session.correctCount}/{session.questionCount} correct · {timeAgo(session.startedAt)}</span>
                  </span>
                  <span className={'lr-badge lr-badge--' + (session.status === 'COMPLETED' ? 'success' : 'neutral')}>{session.status.toLowerCase()}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={ClipboardCheck} title="No practice yet" description="Start a quick round; it only takes a few minutes." />
          )}
        </SectionCard>

        <SectionCard title="Practice by topic" subtitle="Where questions are available">
          {topics.length ? (
            <ul className="lr-topic-list">
              {topics.map((topic) => (
                <li key={topic.courseId || topic.assessmentId || topic.id}>
                  <button
                    type="button"
                    className="lr-topic-button"
                    onClick={() => {
                      setMode('TOPIC');
                      setForm((previous) => ({ ...previous, courseId: topic.courseId || '', assessmentId: topic.assessmentId || '' }));
                      setFormError(null);
                      setSessionOpen(true);
                    }}
                  >
                    <span>{topic.title}</span>
                    <span className="lr-count-pill">{topic.questionCount} Q</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lr-muted">Topics appear when an enrolled course has published assessment questions.</p>
          )}
        </SectionCard>
      </div>

      <FormModal
        open={sessionOpen}
        title={mode === 'REVISION' ? 'Revise previous mistakes' : mode === 'TOPIC' ? 'Practise a topic' : 'Quick practice'}
        submitLabel="Start practising"
        busy={busy}
        error={formError}
        onCancel={() => setSessionOpen(false)}
        onSubmit={start}
      >
        {mode === 'TOPIC' ? (
          <>
            <div className="lr-field">
              <label className="lr-label" htmlFor="practice-course">Course</label>
              <select id="practice-course" className="lr-select" value={form.courseId} onChange={(event) => setForm((previous) => ({ ...previous, courseId: event.target.value }))}>
                <option value="">Any course</option>
                {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
              </select>
            </div>
            <div className="lr-field">
              <label className="lr-label" htmlFor="practice-topic">Topic label (optional)</label>
              <input id="practice-topic" className="lr-input" maxLength={120} value={form.topic} onChange={(event) => setForm((previous) => ({ ...previous, topic: event.target.value }))} placeholder="Cell biology" />
            </div>
          </>
        ) : null}
        <div className="lr-field-row">
          <div className="lr-field">
            <label className="lr-label" htmlFor="practice-difficulty">Difficulty</label>
            <select id="practice-difficulty" className="lr-select" value={form.difficulty} onChange={(event) => setForm((previous) => ({ ...previous, difficulty: event.target.value }))}>
              <option value="MIXED">Mixed</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="practice-count">Questions</label>
            <input id="practice-count" type="number" min={5} max={30} className="lr-input" value={form.questionCount} onChange={(event) => setForm((previous) => ({ ...previous, questionCount: event.target.value }))} />
          </div>
        </div>
        <label className="lr-check">
          <input type="checkbox" checked={form.isTimed} onChange={(event) => setForm((previous) => ({ ...previous, isTimed: event.target.checked }))} />
          Timed session
        </label>
        {form.isTimed ? (
          <div className="lr-field">
            <label className="lr-label" htmlFor="practice-minutes">Minutes</label>
            <input id="practice-minutes" type="number" min={1} max={120} className="lr-input" value={form.durationMinutes} onChange={(event) => setForm((previous) => ({ ...previous, durationMinutes: event.target.value }))} />
          </div>
        ) : null}
      </FormModal>

      <FormModal
        open={aiOpen}
        title="AI practice generator"
        description="Questions are generated from course material you can access and stored separately from graded assessments."
        submitLabel={aiPreview ? 'Generate another set' : 'Generate questions'}
        busy={aiBusy}
        error={aiError}
        wide
        onCancel={() => { setAiOpen(false); setAiPreview(null); }}
        onSubmit={startAi}
      >
        <div className="lr-field-row">
          <div className="lr-field">
            <label className="lr-label" htmlFor="ai-course">Course</label>
            <select id="ai-course" className="lr-select" value={aiForm.courseId} onChange={(event) => setAiForm((previous) => ({ ...previous, courseId: event.target.value }))}>
              <option value="">Any enrolled course</option>
              {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
            </select>
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="ai-difficulty">Difficulty</label>
            <select id="ai-difficulty" className="lr-select" value={aiForm.difficulty} onChange={(event) => setAiForm((previous) => ({ ...previous, difficulty: event.target.value }))}>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="ai-count">Questions</label>
            <input id="ai-count" type="number" min={5} max={20} className="lr-input" value={aiForm.questionCount} onChange={(event) => setAiForm((previous) => ({ ...previous, questionCount: event.target.value }))} />
          </div>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="ai-topic">Focus (optional)</label>
          <input id="ai-topic" className="lr-input" maxLength={160} value={aiForm.topic} onChange={(event) => setAiForm((previous) => ({ ...previous, topic: event.target.value }))} placeholder="Photosynthesis" />
        </div>
        {aiPreview ? (
          <div className="lr-note-banner">
            <strong>{aiPreview.title}</strong> · {aiPreview.questionCount} questions ready.
            <div className="lr-toolbar lr-mt-sm">
              <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={() => beginAiSet(aiPreview.id)} disabled={aiBusy}>
                Start this set
              </button>
            </div>
          </div>
        ) : null}
        {(aiSets.data || []).length ? (
          <div>
            <p className="lr-label">Saved AI sets</p>
            <ul className="lr-saved-set-list">
              {(aiSets.data || []).map((set) => (
                <li key={set.id}>
                  <span>
                    <strong>{set.title}</strong>
                    <span className="lr-muted lr-text-sm"> {set.questionCount} questions · {timeAgo(set.createdAt)}</span>
                  </span>
                  <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => beginAiSet(set.id)} disabled={aiBusy}>Start</button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </FormModal>
    </div>
  );
}
