import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Eraser,
  FileSearch,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';

const SUGGESTIONS = [
  'Summarise the main ideas in the course material I am studying.',
  'Explain a concept from my course in simpler terms.',
  'What should I review before my next assessment?',
];

let messageSequence = 0;
function nextMessageId() {
  messageSequence += 1;
  return 'msg-' + Date.now() + '-' + messageSequence;
}

export function AiAssistantPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    async () => {
      const [statusResponse, coursesResponse] = await Promise.all([
        learnerApi.getAiStatus(),
        learnerApi.getCourses(),
      ]);
      const status = unwrap(statusResponse);
      const courses = unwrap(coursesResponse);
      // useLearnerResource expects the raw API envelope and unwraps .data
      // itself. Returning a bare object here would be mistaken for a failed
      // response and turn a working page into REQUEST_FAILED.
      return {
        success: true,
        data: { status, courses: courses.courses || [] },
      };
    },
    []
  );

  const [searchParams] = useSearchParams();
  const requestedCourseId = searchParams.get('courseId') || '';
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [courseId, setCourseId] = useState(requestedCourseId);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const textareaRef = useRef(null);
  const endRef = useRef(null);

  const configured = data?.status?.configured === true;
  const courses = data?.courses || [];

  const selectedCourseTitle = useMemo(() => {
    const match = courses.find((course) => course.id === courseId);
    return match ? match.title : null;
  }, [courses, courseId]);

  // The floating assistant can deep-link here with a course id. Only keep it
  // when the course is actually part of this learner's enrolment.
  useEffect(() => {
    if (!data || !requestedCourseId) return;
    const enrolled = data.courses || [];
    setCourseId(enrolled.some((course) => course.id === requestedCourseId) ? requestedCourseId : '');
  }, [data, requestedCourseId]);

  useEffect(() => {
    if (endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, sending]);

  const handleCourseChange = (value) => {
    setCourseId(value);
    setSearchResults(null);
    setSearchError(null);
  };

  const handleSend = async (event) => {
    if (event) event.preventDefault();
    const content = question.trim();
    if (!configured || sending || content.length < 2) return;

    setMessages((previous) => [
      ...previous,
      { id: nextMessageId(), role: 'user', content },
    ]);
    setQuestion('');
    setSending(true);

    try {
      const response = await learnerApi.chat({
        question: content,
        ...(courseId ? { courseId } : {}),
      });
      const payload = unwrap(response);
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId(),
          role: 'assistant',
          content: payload.answer,
          references: payload.references || [],
          disclaimer: payload.disclaimer,
          model: payload.model,
        },
      ]);
    } catch (requestError) {
      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId(),
          role: 'error',
          content: requestError.message,
          code: requestError.code,
        },
      ]);
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    const term = searchQuery.trim();
    if (term.length < 2) {
      setSearchError({ message: 'Enter at least two characters to search course materials.' });
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const payload = unwrap(await learnerApi.searchMaterials(term, courseId || undefined));
      setSearchResults(payload);
    } catch (requestError) {
      setSearchError({ message: requestError.message, code: requestError.code });
      setSearchResults(null);
    } finally {
      setSearching(false);
    }
  };

  const useSuggestion = (suggestion) => {
    setQuestion(suggestion);
    textareaRef.current?.focus();
  };

  if (loading) {
    return (
      <div className="lr-page">
        <PageHeader title="AI Learning Assistant" description="Checking assistant availability." />
        <LoadingState label="Loading assistant" rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="lr-page">
        <PageHeader title="AI Learning Assistant" />
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="lr-page">
      <PageHeader
        title="AI Learning Assistant"
        description="Ask questions about the lessons in your enrolled courses. Answers are grounded in course material, not invented."
        actions={
          <span className={'lr-health-pill ' + (configured ? 'is-online' : 'is-offline')}>
            <span className={'lr-status-dot ' + (configured ? 'is-online' : 'is-offline')} />
            {configured ? 'Assistant available' : 'Not configured'}
          </span>
        }
      />

      {!configured ? (
        <div className="lr-alert lr-alert--warning" role="status">
          <AlertCircle size={19} />
          <div>
            <strong>The AI assistant is not enabled for this workspace.</strong>
            <p>
              An administrator can enable it by configuring the AI service for the backend
              (AI_API_KEY, AI_BASE_URL and AI_MODEL). Chat is disabled until then.
            </p>
            <p>You can still search your course materials below using keyword search, which does not use AI.</p>
          </div>
        </div>
      ) : null}

      <div className="lr-ai-layout">
        <section className="lr-chat-panel" aria-label="Conversation with the learning assistant">
          <div className="lr-chat-panel__head">
            <div className="lr-chat-panel__identity">
              <span className="lr-chat-panel__avatar"><Sparkles size={18} /></span>
              <div>
                <strong>Learning assistant</strong>
                <span>{selectedCourseTitle ? 'Scoped to ' + selectedCourseTitle : 'All enrolled courses'}</span>
              </div>
            </div>
            {messages.length ? (
              <button
                type="button"
                className="lr-btn lr-btn--ghost lr-btn--sm"
                onClick={() => setMessages([])}
                disabled={sending}
              >
                <Eraser size={15} /> Clear
              </button>
            ) : null}
          </div>

          <div className="lr-chat" role="log" aria-live="polite" aria-relevant="additions">
            {messages.length === 0 ? (
              <div className="lr-chat__empty">
                <span className="lr-chat__empty-icon" aria-hidden="true"><Bot size={26} /></span>
                <h2>What would you like to understand?</h2>
                <p>
                  {configured
                    ? 'The assistant answers only from published lessons in courses you are enrolled in. If the material does not cover your question, it will say so.'
                    : 'Chat is disabled because the assistant is not configured. Keyword material search is still available below.'}
                </p>
                {configured ? (
                  <div className="lr-chat__suggestions">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        type="button"
                        key={suggestion}
                        className="lr-suggestion"
                        onClick={() => useSuggestion(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              messages.map((message) => (
                <div
                  className={'lr-message lr-message--' + message.role}
                  key={message.id}
                >
                  <span className="lr-message__avatar" aria-hidden="true">
                    {message.role === 'user' ? <UserRound size={16} /> : message.role === 'error' ? <AlertCircle size={16} /> : <Sparkles size={16} />}
                  </span>
                  <div className="lr-message__body">
                    <div className="lr-message__meta">
                      <strong>
                        {message.role === 'user' ? 'You' : message.role === 'error' ? 'Assistant unavailable' : 'Learning assistant'}
                      </strong>
                      {message.model ? <span>{message.model}</span> : null}
                    </div>
                    <div className="lr-message__content">{message.content}</div>
                    {message.references?.length ? (
                      <div className="lr-message__refs">
                        <span className="lr-message__refs-label">Based on</span>
                        {message.references.map((reference) => (
                          <Link
                            className="lr-source-chip"
                            to={reference.link}
                            key={reference.lessonId}
                          >
                            <BookOpen size={13} /> {reference.lessonTitle}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                    {message.disclaimer ? (
                      <p className="lr-message__disclaimer">{message.disclaimer}</p>
                    ) : null}
                  </div>
                </div>
              ))
            )}

            {sending ? (
              <div className="lr-message lr-message--assistant">
                <span className="lr-message__avatar" aria-hidden="true"><Sparkles size={16} /></span>
                <div className="lr-message__body">
                  <div className="lr-message__meta"><strong>Learning assistant</strong></div>
                  <div className="lr-typing" aria-label="Assistant is composing an answer">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <form className="lr-chat-composer" onSubmit={handleSend}>
            <label className="lr-sr-only" htmlFor="lr-ai-question">Ask the learning assistant</label>
            <textarea
              id="lr-ai-question"
              ref={textareaRef}
              rows={3}
              maxLength={2000}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                configured
                  ? 'Ask about a concept, lesson or assessment in your courses…'
                  : 'The AI assistant is not enabled for this workspace.'
              }
              disabled={!configured || sending}
            />
            <div className="lr-chat-composer__foot">
              <span className="lr-form-hint">
                {question.length}/2000 · Enter to send, Shift + Enter for a new line
              </span>
              <button
                type="submit"
                className="lr-btn lr-btn--primary lr-btn--sm"
                disabled={!configured || sending || question.trim().length < 2}
              >
                <Send size={15} /> {sending ? 'Thinking…' : 'Ask'}
              </button>
            </div>
          </form>
        </section>

        <aside className="lr-ai-aside">
          <SectionCard title="Assistant status">
            <div className="lr-ai-status-row">
              <span className={'lr-status-dot ' + (configured ? 'is-online' : 'is-offline')} />
              <div>
                <strong>{configured ? 'Available' : 'Not configured'}</strong>
                <span>
                  {configured
                    ? (data.status.model || 'Configured model') + (data.status.provider ? ' · ' + data.status.provider : '')
                    : 'AI service credentials are missing on the server.'}
                </span>
              </div>
            </div>
            <p className="lr-muted lr-text-sm">
              {configured
                ? 'The assistant reads published lesson text from your enrolled courses. It cannot see other organizations, learner data or unpublished content.'
                : 'Course material search below works without AI configuration.'}
            </p>
          </SectionCard>

          <SectionCard title="Course scope">
            <label className="lr-field-label" htmlFor="lr-ai-course">Limit answers to a course</label>
            <select
              id="lr-ai-course"
              className="lr-select"
              value={courseId}
              onChange={(event) => handleCourseChange(event.target.value)}
            >
              <option value="">All my enrolled courses</option>
              {courses.map((course) => (
                <option value={course.id} key={course.id}>{course.title}</option>
              ))}
            </select>
            <p className="lr-form-hint">Changing the scope applies to new questions and material searches.</p>
          </SectionCard>

          <SectionCard title="How answers work">
            <ul className="lr-factor-list">
              <li>
                <span className="lr-factor-list__icon"><BookOpen size={15} /></span>
                <div><strong>Grounded in lessons</strong><p>Only published course material you can access is used.</p></div>
              </li>
              <li>
                <span className="lr-factor-list__icon"><ShieldCheck size={15} /></span>
                <div><strong>No invented content</strong><p>If the material does not answer your question, the assistant should say so.</p></div>
              </li>
              <li>
                <span className="lr-factor-list__icon"><AlertCircle size={15} /></span>
                <div><strong>Verify important details</strong><p>Always confirm grades, deadlines and policies with your instructor.</p></div>
              </li>
            </ul>
          </SectionCard>
        </aside>
      </div>

      <SectionCard
        title="Search course materials"
        subtitle="Keyword search of lesson text — this is not AI-generated."
      >
        <form className="lr-search lr-search--wide" onSubmit={handleSearch}>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search lesson titles, descriptions and text"
            aria-label="Search course materials"
            maxLength={200}
          />
          <button type="submit" className="lr-btn lr-btn--secondary lr-btn--sm" disabled={searching}>
            <FileSearch size={15} /> {searching ? 'Searching…' : 'Search'}
          </button>
        </form>

        {searchError ? (
          <div className="lr-alert lr-alert--error" role="alert">
            <AlertCircle size={17} />
            <span>{searchError.message}</span>
          </div>
        ) : null}

        {searchResults ? (
          searchResults.results.length ? (
            <>
              <p className="lr-muted lr-text-sm">
                {searchResults.total} result{searchResults.total === 1 ? '' : 's'} for “{searchResults.query}”
                {selectedCourseTitle ? ' in ' + selectedCourseTitle : ''}.
              </p>
              <ul className="lr-material-results">
                {searchResults.results.map((result) => (
                  <li className="lr-material-result" key={result.lessonId + '-' + result.courseId}>
                    <div className="lr-material-result__head">
                      <span className="lr-material-result__course">{result.courseTitle}</span>
                      <h3>{result.lessonTitle}</h3>
                    </div>
                    <p className="lr-material-result__excerpt">{result.excerpt}</p>
                    <Link className="lr-link" to={result.link}>
                      Open lesson <BookOpen size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              icon={FileSearch}
              title="No matching course material"
              description="Try a different keyword or remove the course filter. Only published lessons in your enrolled courses are searched."
            />
          )
        ) : (
          <p className="lr-muted lr-text-sm">
            Search is available at any time and returns real excerpts from your course material.
          </p>
        )}
      </SectionCard>
    </div>
  );
}
