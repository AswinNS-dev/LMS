import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ExternalLink, Search, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { timeAgo, safeResourceUrl } from '../utils/format';

const FILTERS = [
  { value: '', label: 'All saved' },
  { value: 'COURSE', label: 'Courses' },
  { value: 'LESSON', label: 'Lessons' },
  { value: 'RESOURCE', label: 'Resources' },
];

function targetFor(bookmark) {
  if (bookmark.lessonId && bookmark.courseId) {
    return '/learner/courses/' + bookmark.courseId + '/learn/' + bookmark.lessonId;
  }
  if (bookmark.courseId) return '/learner/courses/' + bookmark.courseId;
  return null;
}

export function BookmarksPage() {
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getBookmarks({ type: type || undefined, search: search || undefined }).then(unwrap),
    [type, search]
  );
  const [busyId, setBusyId] = useState(null);
  const [pageError, setPageError] = useState(null);

  const bookmarks = data || [];

  const remove = async (bookmark) => {
    setBusyId(bookmark.id);
    setPageError(null);
    try {
      unwrap(await learnerApi.deleteBookmark(bookmark.id));
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Bookmarks"
        title="Everything you saved"
        description="Courses, lessons and resources you bookmarked, in one place. Saving a lesson from the learning space adds it here automatically."
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-toolbar lr-toolbar--wrap">
        <div className="lr-filter-tabs" role="tablist" aria-label="Bookmark type">
          {FILTERS.map((filter) => (
            <button
              key={filter.value || 'ALL'}
              type="button"
              role="tab"
              aria-selected={type === filter.value}
              className={'lr-filter-tab' + (type === filter.value ? ' is-active' : '')}
              onClick={() => setType(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div className="lr-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="lr-search__input"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search saved items"
            aria-label="Search bookmarks"
          />
        </div>
        <span className="lr-count-pill">{bookmarks.length} saved</span>
      </div>

      {loading ? (
        <LoadingState label="Loading bookmarks" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : bookmarks.length ? (
        <div className="lr-bookmark-grid">
          {bookmarks.map((bookmark) => {
            const target = targetFor(bookmark);
            const resourceUrl = bookmark.resourceUrl ? safeResourceUrl(bookmark.resourceUrl) : null;
            return (
              <article className="lr-bookmark-card" key={bookmark.id}>
                <div className="lr-bookmark-card__head">
                  <span className="lr-badge lr-badge--neutral">{bookmark.bookmarkType.toLowerCase()}</span>
                  <span className="lr-muted lr-text-sm">{timeAgo(bookmark.createdAt)}</span>
                </div>
                <h2 className="lr-bookmark-card__title">{bookmark.title}</h2>
                <p className="lr-bookmark-card__meta">
                  {bookmark.courseTitle || 'Personal collection'}
                  {bookmark.lessonTitle && bookmark.lessonTitle !== bookmark.title
                    ? ' · ' + bookmark.lessonTitle
                    : ''}
                </p>
                {bookmark.note ? <p className="lr-bookmark-card__note">{bookmark.note}</p> : null}
                <div className="lr-bookmark-card__actions">
                  {target ? (
                    <Link className="lr-btn lr-btn--secondary lr-btn--sm" to={target}>Open</Link>
                  ) : resourceUrl ? (
                    <a className="lr-btn lr-btn--secondary lr-btn--sm" href={resourceUrl} target="_blank" rel="noreferrer">
                      Open resource <ExternalLink size={13} />
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="lr-icon-btn lr-icon-btn--ghost"
                    aria-label={'Remove ' + bookmark.title}
                    onClick={() => remove(bookmark)}
                    disabled={busyId === bookmark.id}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <SectionCard>
          <EmptyState
            icon={Bookmark}
            title={search ? 'No bookmarks match that search' : 'Nothing saved yet'}
            description={search ? 'Try a different word.' : 'Use the Save button on a course or lesson to build your collection.'}
            action={<Link className="lr-btn lr-btn--primary" to="/learner/courses">Browse courses</Link>}
          />
        </SectionCard>
      )}
    </div>
  );
}
