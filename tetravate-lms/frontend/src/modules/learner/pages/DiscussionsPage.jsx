import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Flag,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { timeAgo } from '../utils/format';

function ThreadDetail({ threadId, onBack }) {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getDiscussion(threadId).then(unwrap),
    [threadId]
  );
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', body: '' });
  const [reporting, setReporting] = useState(null);

  useEffect(() => {
    if (data?.thread) setEditForm({ title: data.thread.title, body: data.thread.body });
  }, [data]);

  const thread = data?.thread;
  const replies = data?.replies || [];

  const sendReply = async () => {
    if (!reply.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      unwrap(await learnerApi.addDiscussionReply(threadId, { body: reply }));
      setReply('');
      refetch();
    } catch (replyError) {
      setNotice(replyError.message);
    } finally {
      setBusy(false);
    }
  };

  const like = async (targetType, targetId) => {
    try {
      unwrap(await learnerApi.toggleDiscussionLike({ targetType, targetId, threadId }));
      refetch();
    } catch (likeError) {
      setNotice(likeError.message);
    }
  };

  const saveEdit = async () => {
    setBusy(true);
    setNotice(null);
    try {
      unwrap(await learnerApi.updateDiscussion(threadId, editForm));
      setEditing(false);
      refetch();
    } catch (editError) {
      setNotice(editError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeThread = async () => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteDiscussion(threadId));
      onBack();
    } catch (removeError) {
      setNotice(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  const report = async (reason) => {
    if (!reporting) return;
    setBusy(true);
    setNotice(null);
    try {
      unwrap(await learnerApi.reportDiscussionContent({ targetType: reporting.type, targetId: reporting.id, threadId, reason }));
      setReporting(null);
      setNotice('Thanks. A moderator will review this content.');
    } catch (reportError) {
      setNotice(reportError.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading discussion" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!thread) return null;

  return (
    <div className="lr-stack">
      <SectionCard
        title={thread.title}
        subtitle={thread.courseTitle + (thread.lessonTitle ? ' · ' + thread.lessonTitle : '')}
        action={<button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={onBack}><ArrowLeft size={14} /> All discussions</button>}
      >
        {notice ? <div className="lr-alert lr-alert--info" role="status">{notice}</div> : null}
        {editing ? (
          <div className="lr-stack-tight">
            <div className="lr-field">
              <label className="lr-label" htmlFor="edit-thread-title">Title</label>
              <input id="edit-thread-title" className="lr-input" value={editForm.title} onChange={(event) => setEditForm((previous) => ({ ...previous, title: event.target.value }))} />
            </div>
            <div className="lr-field">
              <label className="lr-label" htmlFor="edit-thread-body">Message</label>
              <textarea id="edit-thread-body" className="lr-textarea" rows={5} value={editForm.body} onChange={(event) => setEditForm((previous) => ({ ...previous, body: event.target.value }))} />
            </div>
            <div className="lr-toolbar">
              <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={saveEdit} disabled={busy}>Save</button>
              <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <p className="lr-thread-body">{thread.body}</p>
            <p className="lr-muted lr-text-sm">By {thread.authorName} · {timeAgo(thread.createdAt)}</p>
            <div className="lr-thread-actions">
              <button
                type="button"
                className={'lr-btn lr-btn--ghost lr-btn--sm' + (thread.isLiked ? ' is-active' : '')}
                onClick={() => like('THREAD', thread.id)}
                aria-pressed={thread.isLiked}
              >
                <ThumbsUp size={15} /> {thread.likeCount}
              </button>
              {thread.isOwn ? (
                <>
                  <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>
                  <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={removeThread} disabled={busy}><Trash2 size={14} /> Delete</button>
                </>
              ) : (
                <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={() => setReporting({ type: 'THREAD', id: thread.id })}><Flag size={14} /> Report</button>
              )}
            </div>
          </>
        )}
      </SectionCard>

      <SectionCard title={'Replies (' + replies.length + ')'} subtitle="Be respectful and course-focused">
        {replies.length ? (
          <ul className="lr-reply-list">
            {replies.map((item) => (
              <li key={item.id} className="lr-reply">
                <div className="lr-reply__meta">
                  <strong>{item.authorName}</strong>
                  <span className="lr-muted lr-text-sm">{timeAgo(item.createdAt)}</span>
                </div>
                <p className="lr-reply__body">{item.body}</p>
                <div className="lr-reply__actions">
                  <button
                    type="button"
                    className={'lr-btn lr-btn--ghost lr-btn--sm' + (item.isLiked ? ' is-active' : '')}
                    onClick={() => like('REPLY', item.id)}
                    aria-pressed={item.isLiked}
                  >
                    <ThumbsUp size={13} /> {item.likeCount}
                  </button>
                  {!item.isOwn ? (
                    <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={() => setReporting({ type: 'REPLY', id: item.id })}>
                      <Flag size={13} /> Report
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lr-muted">No replies yet. Start the conversation.</p>
        )}
        <div className="lr-field">
          <label className="lr-label" htmlFor="reply-body">Your reply</label>
          <textarea
            id="reply-body"
            className="lr-textarea"
            rows={4}
            maxLength={10000}
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            placeholder="Share what helped you understand this topic…"
          />
        </div>
        <button type="button" className="lr-btn lr-btn--primary" onClick={sendReply} disabled={busy || !reply.trim()}>Post reply</button>
      </SectionCard>

      <FormModal
        open={Boolean(reporting)}
        title="Report content"
        description="Reports are private and reviewed by your course team."
        submitLabel="Send report"
        busy={busy}
        onCancel={() => setReporting(null)}
        onSubmit={() => report(reporting?.reason || 'OTHER')}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="report-reason">Reason</label>
          <select id="report-reason" className="lr-select" onChange={(event) => setReporting((previous) => ({ ...previous, reason: event.target.value }))} defaultValue="OTHER">
            <option value="SPAM">Spam</option>
            <option value="ABUSE">Abuse or harassment</option>
            <option value="OFF_TOPIC">Off topic</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
      </FormModal>
    </div>
  );
}

export function DiscussionsPage() {
  const [courseId, setCourseId] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [selected, setSelected] = useState(null);
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getDiscussions({ courseId: courseId || undefined, search: search || undefined, sort }).then(unwrap),
    [courseId, search, sort]
  );
  const courses = useLearnerResource(() => learnerApi.getCourses().then(unwrap), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ courseId: '', title: '', body: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  const threads = data || [];
 const [searchParams, setSearchParams] = useSearchParams();

 useEffect(() => {
 const threadId = searchParams.get('thread');
 if (!threadId) return;
 setSelected(threadId);
 setSearchParams({}, { replace: true });
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [searchParams]);

  const create = async () => {
    if (!form.courseId) {
      setFormError('Choose the course this discussion belongs to.');
      return;
    }
    if (!form.title.trim() || !form.body.trim()) {
      setFormError('Add a title and a message.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const created = unwrap(await learnerApi.createDiscussion(form));
      setOpen(false);
      setForm({ courseId: '', title: '', body: '' });
      refetch();
      setSelected(created.thread.id);
    } catch (createError) {
      setFormError(createError.message);
    } finally {
      setBusy(false);
    }
  };

  if (selected) {
    return (
      <div className="lr-page">
        <PageHeader eyebrow="Discussions" title="Course discussion" description="Learn together with classmates enrolled in the same course." />
        <ThreadDetail threadId={selected} onBack={() => { setSelected(null); refetch(); }} />
      </div>
    );
  }

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Discussions"
        title="Questions are better together"
        description="Ask about a lesson, share a study tip or help a classmate. Only learners enrolled in the course can read and reply."
        actions={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setOpen(true)}><Plus size={16} /> New discussion</button>}
      />

      <div className="lr-toolbar lr-toolbar--wrap">
        <select className="lr-select lr-select--sm" value={courseId} onChange={(event) => setCourseId(event.target.value)} aria-label="Filter by course">
          <option value="">All my courses</option>
          {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <div className="lr-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" className="lr-search__input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search discussions" aria-label="Search discussions" />
        </div>
        <select className="lr-select lr-select--sm" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort discussions">
          <option value="recent">Most recent</option>
          <option value="popular">Most liked</option>
        </select>
        <span className="lr-count-pill">{threads.length} thread{threads.length === 1 ? '' : 's'}</span>
      </div>

      {loading ? (
        <LoadingState label="Loading discussions" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : threads.length ? (
        <div className="lr-thread-list">
          {threads.map((thread) => (
            <button type="button" className="lr-thread-card" key={thread.id} onClick={() => setSelected(thread.id)}>
              <div className="lr-thread-card__head">
                <span className="lr-badge lr-badge--neutral">{thread.courseTitle}</span>
                {thread.isPinned ? <span className="lr-badge lr-badge--info">Pinned</span> : null}
              </div>
              <h2 className="lr-thread-card__title">{thread.title}</h2>
              <p className="lr-thread-card__excerpt">{thread.body.length > 160 ? thread.body.slice(0, 160) + '…' : thread.body}</p>
              <p className="lr-thread-card__meta">
                {thread.authorName} · {timeAgo(thread.createdAt)} · <MessageSquare size={13} /> {thread.replyCount} · <ThumbsUp size={13} /> {thread.likeCount}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <SectionCard>
          <EmptyState
            icon={MessageSquare}
            title="No discussions yet"
            description="Start the first conversation for one of your courses."
            action={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setOpen(true)}>Start a discussion</button>}
          />
        </SectionCard>
      )}

      <FormModal
        open={open}
        title="New discussion"
        submitLabel="Post discussion"
        busy={busy}
        error={formError}
        wide
        onCancel={() => setOpen(false)}
        onSubmit={create}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="thread-course">Course</label>
          <select id="thread-course" className="lr-select" value={form.courseId} onChange={(event) => setForm((previous) => ({ ...previous, courseId: event.target.value }))}>
            <option value="">Choose a course</option>
            {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="thread-title">Title</label>
          <input id="thread-title" className="lr-input" maxLength={200} value={form.title} onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))} placeholder="How do you approach…?" />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="thread-body">Message</label>
          <textarea id="thread-body" className="lr-textarea" rows={6} maxLength={10000} value={form.body} onChange={(event) => setForm((previous) => ({ ...previous, body: event.target.value }))} placeholder="Give classmates enough context to help." />
        </div>
      </FormModal>
    </div>
  );
}
