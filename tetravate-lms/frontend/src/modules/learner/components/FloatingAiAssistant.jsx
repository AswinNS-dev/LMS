import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Minus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { learnerApi, unwrap } from '../services/learnerApi';

const STORAGE_PREFIX = 'tetravate_learner_ai_chat_v1';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_STORED_MESSAGES = 20;

let messageSequence = 0;
function nextMessageId() {
  messageSequence += 1;
  return 'fab-msg-' + Date.now() + '-' + messageSequence;
}

function cleanId(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value) ? value : null;
}

// Route -> assistant surface. Course/lesson/assessment ids are resolved again
// on the server before any context is sent to the AI provider.
function resolveRouteContext(pathname) {
  const lessonMatch = pathname.match(/^\/learner\/courses\/([^/]+)\/learn\/([^/]+)/);
  if (lessonMatch) {
    return {
      surface: 'lesson',
      courseId: cleanId(lessonMatch[1]),
      lessonId: cleanId(lessonMatch[2]),
      assessmentId: null,
      label: 'Lesson context',
    };
  }

  const courseMatch = pathname.match(/^\/learner\/courses\/([^/]+)$/);
  if (courseMatch) {
    return {
      surface: 'course',
      courseId: cleanId(courseMatch[1]),
      lessonId: null,
      assessmentId: null,
      label: 'Course context',
    };
  }

  const assessmentMatch = pathname.match(/^\/learner\/assessments\/([^/]+)$/);
  if (assessmentMatch) {
    return {
      surface: 'assessment',
      courseId: null,
      lessonId: null,
      assessmentId: cleanId(assessmentMatch[1]),
      label: 'Assessment · concepts only',
    };
  }

  if (pathname.startsWith('/learner/courses')) {
    return { surface: 'courses', courseId: null, lessonId: null, assessmentId: null, label: 'My Courses' };
  }
  if (pathname.startsWith('/learner/progress')) {
    return { surface: 'progress', courseId: null, lessonId: null, assessmentId: null, label: 'Progress · your data' };
  }
  if (pathname.startsWith('/learner/recommendations')) {
    return { surface: 'recommendations', courseId: null, lessonId: null, assessmentId: null, label: 'Recommendation explanations' };
  }
  if (pathname.startsWith('/learner/quizzes')) {
    return { surface: 'assessment', courseId: null, lessonId: null, assessmentId: null, label: 'Course quiz · concepts only' };
  }
  if (pathname.startsWith('/learner/assessments')) {
    return { surface: 'assessment', courseId: null, lessonId: null, assessmentId: null, label: 'Assessments · concepts only' };
  }
  if (pathname.startsWith('/learner/ai-assistant')) {
    return { surface: 'assistant', courseId: null, lessonId: null, assessmentId: null, label: 'Full assistant' };
  }
  if (pathname.startsWith('/learner/study-planner') || pathname.startsWith('/learner/calendar')) {
 return { surface: 'planner', courseId: null, lessonId: null, assessmentId: null, label: 'Study planning' };
 }
 if (pathname.startsWith('/learner/flashcards')) {
 return { surface: 'flashcards', courseId: null, lessonId: null, assessmentId: null, label: 'Flashcard review' };
 }
 if (pathname.startsWith('/learner/practice')) {
 return { surface: 'practice', courseId: null, lessonId: null, assessmentId: null, label: 'Practice zone' };
 }
 if (pathname.startsWith('/learner/notes')) {
 return { surface: 'notes', courseId: null, lessonId: null, assessmentId: null, label: 'My notes' };
 }
 if (pathname === '/learner/dashboard' || pathname === '/learner' || pathname === '/learner/') {
    return { surface: 'dashboard', courseId: null, lessonId: null, assessmentId: null, label: 'Dashboard · general help' };
  }
  return { surface: 'assistant', courseId: null, lessonId: null, assessmentId: null, label: 'Your enrolled courses' };
}

const SUGGESTIONS = {
  dashboard: [
    'Summarise the main ideas in my course material.',
    'What should I review first?',
    'Explain a concept I am studying.',
  ],
  courses: [
    'Which of my courses should I continue?',
    'Summarise the key topics in my courses.',
    'Explain a concept from my course material.',
  ],
  course: [
    'Summarise this course\u2019s key topics.',
    'What should I study next in this course?',
    'Explain a concept from this course.',
  ],
  lesson: [
    'Explain this lesson in simpler terms.',
    'What should I remember from this lesson?',
    'Give me an example of this concept.',
  ],
  assessment: [
    'Explain the concepts this assessment covers.',
    'How should I prepare for this topic?',
    'What should I review?',
  ],
  progress: [
    'Explain my current progress.',
    'Which course needs the most attention?',
    'What do my assessment results mean?',
  ],
  recommendations: [
    'Why was this lesson recommended?',
    'Explain my next best step.',
    'What makes this a priority?',
  ],
  assistant: [
    'Summarise the main ideas in my course material.',
    'Explain a concept in simpler terms.',
    'What should I review before an assessment?',
  ],
 planner: [
 'Help me plan a realistic study week.',
 'Which of my courses should I prioritise?',
 'How long should each study block be?',
 ],
 flashcards: [
 'Give me a memory technique for these concepts.',
 'Explain a card I am stuck on.',
 'How should I space my reviews?',
 ],
 practice: [
 'Explain why an answer was wrong.',
 'Give me a study tip for this topic.',
 'Help me understand this concept.',
 ],
 notes: [
 'Help me summarise this idea in my notes.',
 'Explain a concept I am writing about.',
 'Suggest how to organise my notes.',
 ],
};

function readStoredMessages(userId) {
  if (!userId) return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + '_' + userId);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (message) =>
        message &&
        typeof message.content === 'string' &&
        ['user', 'assistant', 'error'].includes(message.role)
    );
  } catch {
    return [];
  }
}

function storeMessages(userId, messages) {
  if (!userId) return;
  try {
    const trimmed = messages.slice(-MAX_STORED_MESSAGES);
    sessionStorage.setItem(STORAGE_PREFIX + '_' + userId, JSON.stringify(trimmed));
  } catch {
    // Storage is optional; the conversation still works in memory.
  }
}

function assistantErrorMessage(error) {
  const code = error?.code;
  if (code === 'AI_NOT_CONFIGURED') {
    return 'The AI assistant is not configured for this workspace. Your course materials are still available.';
  }
  if (code === 'AI_TIMEOUT') {
    return 'The AI assistant took too long to respond. Please try again, or read the relevant lesson directly.';
  }
  if (code === 'AI_UPSTREAM_ERROR' || code === 'AI_UPSTREAM_UNAVAILABLE' || code === 'AI_EMPTY_RESPONSE') {
    return 'The AI assistant is temporarily unavailable. Your course materials remain available to read.';
  }
  if (code === 'NO_COURSE_MATERIALS') {
    return 'No readable course material is available to answer that yet. Open your course lessons to read the material.';
  }
  return error?.message || 'The assistant could not answer that question. Please try again.';
}

export function FloatingAiAssistant() {
  const { user } = useAuth();
  const location = useLocation();
  const context = useMemo(() => resolveRouteContext(location.pathname), [location.pathname]);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState(null);

  const panelRef = useRef(null);
  const textareaRef = useRef(null);
  const launcherRef = useRef(null);
  const wasOpenRef = useRef(false);
  const conversationIdRef = useRef(0);
  const endRef = useRef(null);
  const sendingRef = useRef(false);
  const configuredRef = useRef(false);
  const lastQuestionRef = useRef('');

  sendingRef.current = sending;
  configuredRef.current = status?.configured === true;

  useEffect(() => {
    setMessages(readStoredMessages(user?.id));
    setQuestion('');
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) storeMessages(user.id, messages);
  }, [messages, user?.id]);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const payload = unwrap(await learnerApi.getAiStatus());
      setStatus(payload);
    } catch (error) {
      setStatusError({ message: error?.message || 'Could not check assistant availability.', code: error?.code });
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && !status && !statusLoading && !statusError) loadStatus();
  }, [open, status, statusLoading, statusError, loadStatus]);

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending, open]);

  useEffect(() => {
    // The launcher is unmounted while the panel is open, so focus must be
    // restored after the close render, not in the close handler itself.
    if (wasOpenRef.current && !open) launcherRef.current?.focus();
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    const timer = setTimeout(() => textareaRef.current?.focus(), 80);
    return () => {
      document.removeEventListener('keydown', handleKey);
      clearTimeout(timer);
    };
  }, [open]);

  const openAssistant = () => {
    setOpen(true);
  };

  const minimizeAssistant = () => {
    setOpen(false);
  };

  const closeAssistant = () => {
    // Invalidate any in-flight answer so a closed conversation stays cleared.
    conversationIdRef.current += 1;
    sendingRef.current = false;
    setSending(false);
    setOpen(false);
    setMessages([]);
    setQuestion('');
    lastQuestionRef.current = null;
    if (user?.id) storeMessages(user.id, []);
  };

  const askQuestion = useCallback(async (text, { appendUser = true } = {}) => {
    const content = String(text || '').trim();
    if (content.length < 2 || sendingRef.current || !configuredRef.current) return;

    const requestConversation = conversationIdRef.current;
    lastQuestionRef.current = content;
    if (appendUser) {
      setMessages((previous) => [
        ...previous,
        { id: nextMessageId(), role: 'user', content },
      ]);
    }
    setQuestion('');
    setSending(true);

    try {
      const payload = unwrap(
        await learnerApi.chat({
          question: content,
          surface: context.surface,
          ...(context.courseId ? { courseId: context.courseId } : {}),
          ...(context.lessonId ? { lessonId: context.lessonId } : {}),
          ...(context.assessmentId ? { assessmentId: context.assessmentId } : {}),
        })
      );
      if (conversationIdRef.current !== requestConversation) return;
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId(),
          role: 'assistant',
          content: payload.answer,
          references: payload.references || [],
          disclaimer: payload.disclaimer,
        },
      ]);
    } catch (error) {
      if (conversationIdRef.current !== requestConversation) return;
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId(),
          role: 'error',
          content: assistantErrorMessage(error),
          code: error?.code,
          retryable: error?.code !== 'AI_NOT_CONFIGURED' && error?.code !== 'NO_COURSE_MATERIALS',
        },
      ]);
      if (error?.code === 'AI_NOT_CONFIGURED') {
        setStatus({ configured: false, model: null, provider: null });
      }
    } finally {
      if (conversationIdRef.current === requestConversation) {
        setSending(false);
        textareaRef.current?.focus();
      }
    }
  }, [context]);

  const retryLastQuestion = (messageId) => {
    const content = lastQuestionRef.current;
    if (!content) return;
    setMessages((previous) => previous.filter((message) => message.id !== messageId));
    askQuestion(content, { appendUser: false });
  };

  const configured = status?.configured === true;
  const suggestions = SUGGESTIONS[context.surface] || SUGGESTIONS.assistant;
  const fullAssistantLink = context.courseId
    ? '/learner/ai-assistant?courseId=' + context.courseId
    : '/learner/ai-assistant';
  const firstName = (user?.firstName || '').trim() || 'there';
  const visibleMessages = messages.slice(-MAX_STORED_MESSAGES);

  return (
    <div className={'lr-ai-fab-root' + (open ? ' is-open' : '')}>
      {open ? (
        <section
          className="lr-ai-fab-panel"
          role="dialog"
          aria-labelledby="lr-ai-fab-title"
          aria-modal="false"
          ref={panelRef}
        >
          <header className="lr-ai-fab__head">
            <div className="lr-ai-fab__identity">
              <span className="lr-ai-fab__avatar" aria-hidden="true"><Sparkles size={17} /></span>
              <div>
                <h2 id="lr-ai-fab-title">TETRAVATE AI Assistant</h2>
                <span>{context.label}</span>
              </div>
            </div>
            <div className="lr-ai-fab__head-actions">
              <button
                type="button"
                className="lr-icon-btn lr-icon-btn--ghost"
                onClick={minimizeAssistant}
                aria-label="Minimize AI assistant"
                title="Minimize"
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                className="lr-icon-btn lr-icon-btn--ghost"
                onClick={closeAssistant}
                aria-label="Close AI assistant and clear conversation"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="lr-ai-fab__messages" role="log" aria-live="polite" aria-relevant="additions">
            {visibleMessages.length === 0 ? (
              <div className="lr-ai-fab__welcome">
                <span className="lr-ai-fab__welcome-icon" aria-hidden="true"><Sparkles size={20} /></span>
                <h3>Hi {firstName}</h3>
                <p>
                  I can answer questions using published lessons from the courses you are enrolled in. I will say so when the material does not cover your question.
                </p>
                {!statusLoading && configured ? (
                  <div className="lr-ai-fab__suggestions">
                    {suggestions.map((suggestion) => (
                      <button
                        type="button"
                        className="lr-suggestion"
                        key={suggestion}
                        onClick={() => askQuestion(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              visibleMessages.map((message) => (
                <div className={'lr-message lr-message--' + message.role} key={message.id}>
                  <span className="lr-message__avatar" aria-hidden="true">
                    {message.role === 'user' ? <UserRound size={15} /> : message.role === 'error' ? <AlertCircle size={15} /> : <Sparkles size={15} />}
                  </span>
                  <div className="lr-message__body">
                    <div className="lr-message__meta">
                      <strong>
                        {message.role === 'user' ? 'You' : message.role === 'error' ? 'Assistant unavailable' : 'Learning assistant'}
                      </strong>
                    </div>
                    <div className="lr-message__content">{message.content}</div>
                    {message.references?.length ? (
                      <div className="lr-message__refs">
                        <span className="lr-message__refs-label">Based on</span>
                        {message.references.map((reference) => (
                          <Link className="lr-source-chip" to={reference.link} key={reference.lessonId}>
                            <BookOpen size={12} /> {reference.lessonTitle}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                    {message.role === 'error' ? (
                      <div className="lr-ai-fab__error-actions">
                        <Link className="lr-link" to="/learner/courses">Browse course materials</Link>
                        {message.retryable ? (
                          <button type="button" className="lr-link-btn" onClick={() => retryLastQuestion(message.id)}>
                            <RefreshCw size={12} /> Try again
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))
            )}

            {sending ? (
              <div className="lr-message lr-message--assistant">
                <span className="lr-message__avatar" aria-hidden="true"><Sparkles size={15} /></span>
                <div className="lr-message__body">
                  <div className="lr-message__meta"><strong>Learning assistant</strong></div>
                  <div className="lr-typing" aria-label="Assistant is composing an answer"><span /><span /><span /></div>
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          {statusLoading ? (
            <div className="lr-ai-fab__status">
              <span className="lr-ai-fab__spinner" aria-hidden="true" />
              <span>Checking assistant availability…</span>
            </div>
          ) : statusError ? (
            <div className="lr-ai-fab__unavailable" role="alert">
              <AlertCircle size={18} />
              <strong>Assistant availability could not be checked.</strong>
              <p>{statusError.message}</p>
              <div className="lr-ai-fab__unavailable-actions">
                <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={loadStatus}>
                  <RefreshCw size={13} /> Check again
                </button>
                <Link className="lr-link" to="/learner/courses">Open course materials</Link>
              </div>
            </div>
          ) : !configured ? (
            <div className="lr-ai-fab__unavailable" role="status">
              <ShieldCheck size={18} />
              <strong>The AI assistant is not available right now.</strong>
              <p>
                The AI service is not configured for this workspace, so no generated answer can be given. Your published course materials are still available to read.
              </p>
              <div className="lr-ai-fab__unavailable-actions">
                <Link className="lr-btn lr-btn--secondary lr-btn--sm" to="/learner/courses">
                  <BookOpen size={13} /> Open course materials
                </Link>
                <Link className="lr-link" to="/learner/ai-assistant">Assistant status</Link>
              </div>
            </div>
          ) : (
            <form
              className="lr-ai-fab__composer"
              onSubmit={(event) => {
                event.preventDefault();
                askQuestion(question);
              }}
            >
              <label className="lr-sr-only" htmlFor="lr-ai-fab-input">Ask the AI Learning Assistant</label>
              <textarea
                id="lr-ai-fab-input"
                ref={textareaRef}
                rows={2}
                maxLength={2000}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                    event.preventDefault();
                    askQuestion(question);
                  }
                }}
                placeholder="Ask about your course material…"
                disabled={sending}
              />
              <div className="lr-ai-fab__composer-foot">
                <span>{question.length}/2000 · Enter to send</span>
                <button
                  type="submit"
                  className="lr-ai-fab__send"
                  disabled={sending || question.trim().length < 2}
                  aria-label="Send question"
                  title="Send question"
                >
                  <Send size={16} />
                </button>
              </div>
            </form>
          )}

          <footer className="lr-ai-fab__foot">
            <span className="lr-ai-fab__trust"><ShieldCheck size={12} /> Course-grounded answers only</span>
            <Link className="lr-link" to={fullAssistantLink}>
              Open Full Assistant <ArrowRight size={12} />
            </Link>
          </footer>
        </section>
      ) : (
        <button
          type="button"
          className="lr-ai-fab"
          onClick={openAssistant}
          aria-label="Open AI Learning Assistant"
          aria-expanded={false}
          title="Open AI Learning Assistant"
          ref={launcherRef}
        >
          <Sparkles size={23} aria-hidden="true" />
          <span className="lr-sr-only">Open AI Learning Assistant</span>
        </button>
      )}
    </div>
  );
}