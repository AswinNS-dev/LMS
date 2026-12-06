import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { timeAgo } from '../utils/format';

const EMPTY_NOTE = { title: '', content: '', tags: '', courseId: '', isFavourite: false };

function noteExcerpt(content) {
  const text = String(content || '').replace(/\s+/g, ' ').trim();
  return text.length > 180 ? text.slice(0, 180) + '…' : text;
}

export function NotesPage() {
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const { data, loading, error, refetch } = useLearnerResource(
    () =>
      learnerApi
        .getNotes({ search: search || undefined, courseId: courseId || undefined, favourite: favouritesOnly ? 'true' : undefined })
        .then(unwrap),
    [search, courseId, favouritesOnly]
  );
  const courses = useLearnerResource(() => learnerApi.getCourses().then(unwrap), []);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_NOTE);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [conflictNote, setConflictNote] = useState(null);
  const [pageError, setPageError] = useState(null);

  useEffect(() => {
    if (editing) {
      setForm({
        title: editing.title || '',
        content: editing.content || '',
        tags: (editing.tags || []).join(', '),
        courseId: editing.courseId || '',
        isFavourite: editing.isFavourite === true,
      });
    }
  }, [editing]);

  const notes = data || [];
 const [searchParams, setSearchParams] = useSearchParams();
  const courseOptions = useMemo(() => courses.data?.courses || [], [courses.data]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_NOTE);
    setFormError(null);
    setConflictNote(null);
    setEditorOpen(true);
  };

  useEffect(() => {
 const noteId = searchParams.get('note');
 if (!noteId || !notes.length) return;
 const target = notes.find((note) => note.id === noteId);
 if (target) {
 setEditing(target);
 setFormError(null);
 setConflictNote(null);
 setEditorOpen(true);
 setSearchParams({}, { replace: true });
 }
 // The query string is consumed once the matching note is loaded.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [notes]);

 const openEdit = (note) => {
    setEditing(note);
    setFormError(null);
    setConflictNote(null);
    setEditorOpen(true);
  };

  const save = async (force = false) => {
    if (!form.content.trim()) {
      setFormError('Write something in the note before saving.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const payload = {
        title: form.title.trim() || 'Untitled note',
        content: form.content,
        tags: form.tags,
        courseId: form.courseId || null,
        isFavourite: form.isFavourite,
      };
      if (editing) {
        unwrap(await learnerApi.updateNote(editing.id, { ...payload, updatedAt: editing.updatedAt, force }));
      } else {
        unwrap(await learnerApi.createNote(payload));
      }
      setEditorOpen(false);
      setEditing(null);
      setConflictNote(null);
      refetch();
    } catch (saveError) {
      setFormError(saveError.message);
      if (saveError.code === 'NOTE_CONFLICT' && saveError.details?.serverNote) {
        setConflictNote(saveError.details.serverNote);
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async (note) => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteNote(note.id));
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleFavourite = async (note) => {
    try {
      unwrap(await learnerApi.updateNote(note.id, { isFavourite: !note.isFavourite, updatedAt: note.updatedAt }));
      refetch();
    } catch (favouriteError) {
      setPageError(favouriteError.message);
    }
  };

  const adoptServerNote = () => {
    if (!conflictNote) return;
    setForm((previous) => ({
      ...previous,
      title: conflictNote.title,
      content: conflictNote.content,
      tags: (conflictNote.tags || []).join(', '),
    }));
    setEditing(conflictNote);
    setConflictNote(null);
    setFormError('Loaded the latest version from the server. Review it, then save.');
  };

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="My notes"
        title="Notes that stay with you"
        description="Capture explanations, definitions and questions while you learn. Notes are private to you and can be linked to a course."
        actions={
          <button type="button" className="lr-btn lr-btn--primary" onClick={openCreate}>
            <Plus size={16} /> New note
          </button>
        }
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-toolbar lr-toolbar--wrap">
        <div className="lr-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="lr-search__input"
            placeholder="Search notes"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search notes"
          />
        </div>
        <select
          className="lr-select lr-select--sm"
          value={courseId}
          onChange={(event) => setCourseId(event.target.value)}
          aria-label="Filter by course"
        >
          <option value="">All courses</option>
          {courseOptions.map((course) => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
        <label className="lr-check">
          <input
            type="checkbox"
            checked={favouritesOnly}
            onChange={(event) => setFavouritesOnly(event.target.checked)}
          />
          Favourites only
        </label>
        <span className="lr-count-pill">{notes.length} note{notes.length === 1 ? '' : 's'}</span>
      </div>

      {loading ? (
        <LoadingState label="Loading notes" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : notes.length ? (
        <div className="lr-notes-grid">
          {notes.map((note) => (
            <article className="lr-note-card" key={note.id}>
              <div className="lr-note-card__head">
                <h2 className="lr-note-card__title">{note.title}</h2>
                <button
                  type="button"
                  className={'lr-icon-btn lr-icon-btn--ghost' + (note.isFavourite ? ' is-active' : '')}
                  aria-label={note.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
                  aria-pressed={note.isFavourite}
                  onClick={() => toggleFavourite(note)}
                >
                  <Star size={16} fill={note.isFavourite ? 'currentColor' : 'none'} />
                </button>
              </div>
              <p className="lr-note-card__excerpt">{noteExcerpt(note.content)}</p>
              {(note.tags || []).length ? (
                <div className="lr-chip-row">
                  {note.tags.map((tag) => <span className="lr-chip" key={tag}>{tag}</span>)}
                </div>
              ) : null}
              <p className="lr-note-card__meta">
                {note.courseTitle ? (
                  <Link className="lr-link" to={'/learner/courses/' + note.courseId}>{note.courseTitle}</Link>
                ) : (
                  'Personal note'
                )}
                {' · '}
                {timeAgo(note.updatedAt)}
              </p>
              <div className="lr-note-card__actions">
                <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => openEdit(note)}>
                  <Pencil size={14} /> Edit
                </button>
                <button
                  type="button"
                  className="lr-icon-btn lr-icon-btn--ghost"
                  aria-label={'Delete ' + note.title}
                  onClick={() => remove(note)}
                  disabled={busy}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <SectionCard>
          <EmptyState
            icon={FileText}
            title={search ? 'No notes match your search' : 'No notes yet'}
            description={search ? 'Try another word or clear the filters.' : 'Start with one idea from your last lesson. Future you will be grateful.'}
            action={
              <button type="button" className="lr-btn lr-btn--primary" onClick={openCreate}>
                Write your first note
              </button>
            }
          />
        </SectionCard>
      )}

      <FormModal
        open={editorOpen}
        title={editing ? 'Edit note' : 'New note'}
        submitLabel={editing ? 'Save changes' : 'Create note'}
        busy={busy}
        wide
        error={formError}
        onCancel={() => {
          setEditorOpen(false);
          setEditing(null);
          setConflictNote(null);
        }}
        onSubmit={() => save(false)}
      >
        {conflictNote ? (
          <div className="lr-alert lr-alert--warning" role="alert">
            <p>A newer version of this note exists on the server.</p>
            <div className="lr-toolbar lr-mt-sm">
              <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={adoptServerNote}>
                Load latest version
              </button>
              <button type="button" className="lr-btn lr-btn--danger lr-btn--sm" onClick={() => save(true)}>
                Keep my version
              </button>
            </div>
          </div>
        ) : null}
        <div className="lr-field">
          <label className="lr-label" htmlFor="note-title">Title</label>
          <input
            id="note-title"
            className="lr-input"
            maxLength={160}
            value={form.title}
            onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))}
            placeholder="Key idea from lesson 3"
          />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="note-content">Note</label>
          <textarea
            id="note-content"
            className="lr-textarea"
            rows={10}
            maxLength={20000}
            value={form.content}
            onChange={(event) => setForm((previous) => ({ ...previous, content: event.target.value }))}
            placeholder="Write what you want to remember in your own words…"
          />
          <p className="lr-field__hint">{form.content.length} / 20000 characters</p>
        </div>
        <div className="lr-field-row">
          <div className="lr-field">
            <label className="lr-label" htmlFor="note-course">Course (optional)</label>
            <select
              id="note-course"
              className="lr-select"
              value={form.courseId}
              onChange={(event) => setForm((previous) => ({ ...previous, courseId: event.target.value }))}
            >
              <option value="">Personal note</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </div>
          <div className="lr-field">
            <label className="lr-label" htmlFor="note-tags">Tags</label>
            <input
              id="note-tags"
              className="lr-input"
              value={form.tags}
              onChange={(event) => setForm((previous) => ({ ...previous, tags: event.target.value }))}
              placeholder="revision, definitions"
            />
          </div>
        </div>
        <label className="lr-check">
          <input
            type="checkbox"
            checked={form.isFavourite}
            onChange={(event) => setForm((previous) => ({ ...previous, isFavourite: event.target.checked }))}
          />
          Mark as favourite
        </label>
      </FormModal>
    </div>
  );
}
