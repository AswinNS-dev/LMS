import React, { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';

function matches(bookmark, payload) {
  if (bookmark.bookmarkType !== payload.bookmarkType) return false;
  if (payload.courseId) return bookmark.courseId === payload.courseId;
  if (payload.lessonId) return bookmark.lessonId === payload.lessonId;
  return false;
}

/**
 * Self-contained bookmark toggle for a course or lesson.
 * The server de-duplicates saves, so a double click cannot create duplicates.
 */
export function BookmarkButton({ payload, label = 'Save', className = '' }) {
  const [bookmark, setBookmark] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    learnerApi
      .getBookmarks({ type: payload.bookmarkType })
      .then(unwrap)
      .then((rows) => {
        if (!active) return;
        setBookmark((rows || []).find((row) => matches(row, payload)) || null);
      })
      .catch(() => {
        if (active) setBookmark(null);
      });
    return () => {
      active = false;
    };
    // The target is stable for the lifetime of a page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload.bookmarkType, payload.courseId, payload.lessonId]);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (bookmark) {
        unwrap(await learnerApi.deleteBookmark(bookmark.id));
        setBookmark(null);
      } else {
        const saved = unwrap(await learnerApi.createBookmark(payload));
        setBookmark(saved);
      }
    } catch (toggleError) {
      setError(toggleError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={'lr-bookmark-control ' + className}>
      <button
        type="button"
        className={'lr-btn lr-btn--secondary lr-btn--sm' + (bookmark ? ' is-active' : '')}
        onClick={toggle}
        disabled={busy}
        aria-pressed={Boolean(bookmark)}
        title={error || undefined}
      >
        {bookmark ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        {bookmark ? 'Saved' : label}
      </button>
      {error ? <span className="lr-bookmark-control__error" role="status">{error}</span> : null}
    </div>
  );
}
