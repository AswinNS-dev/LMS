import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  FileText,
  Layers,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';

const TYPE_META = {
  COURSE: { label: 'Course', icon: BookOpen },
  LESSON: { label: 'Lesson', icon: FileText },
  NOTE: { label: 'Note', icon: FileText },
  BOOKMARK: { label: 'Bookmark', icon: Bookmark },
  FLASHCARD: { label: 'Deck', icon: Layers },
  DISCUSSION: { label: 'Discussion', icon: MessageSquare },
  PRACTICE: { label: 'Practice set', icon: Sparkles },
};

export function GlobalSearch() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [recent, setRecent] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(-1);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (term.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      learnerApi
        .search(term.trim())
        .then(unwrap)
        .then((payload) => {
          if (cancelled) return;
          setResults(payload.results || []);
          setError(null);
        })
        .catch((searchError) => {
          if (!cancelled) setError(searchError.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  useEffect(() => {
    if (!open) return undefined;
    learnerApi
      .getRecentSearches()
      .then(unwrap)
      .then((rows) => setRecent((rows || []).slice(0, 5)))
      .catch(() => setRecent([]));
    return undefined;
  }, [open]);

  useEffect(() => {
    const handlePointer = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    return () => document.removeEventListener('mousedown', handlePointer);
  }, []);

  const choose = (result) => {
    setOpen(false);
    setTerm('');
    navigate(result.link);
  };

  const submit = (event) => {
    event.preventDefault();
    if (active >= 0 && results[active]) choose(results[active]);
    else if (results[0]) choose(results[0]);
  };

  const handleKey = (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActive((index) => Math.min(results.length - 1, index + 1));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    }
  };

  const grouped = useMemo(() => {
    const groups = new Map();
    for (const result of results) {
      if (!groups.has(result.type)) groups.set(result.type, []);
      groups.get(result.type).push(result);
    }
    return [...groups.entries()];
  }, [results]);

  const showPanel = open && (term.trim().length >= 2 || recent.length > 0);

  return (
    <div className="lr-global-search" ref={containerRef}>
      <form className="lr-global-search__form" role="search" onSubmit={submit}>
        <Search size={16} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className="lr-global-search__input"
          placeholder="Search lessons, notes, flashcards…"
          aria-label="Search your learning"
          value={term}
          onChange={(event) => { setTerm(event.target.value); setActive(-1); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKey}
          autoComplete="off"
        />
        {term ? (
          <button
            type="button"
            className="lr-icon-btn lr-icon-btn--ghost lr-global-search__clear"
            aria-label="Clear search"
            onClick={() => { setTerm(''); setResults([]); inputRef.current?.focus(); }}
          >
            <X size={14} />
          </button>
        ) : null}
      </form>

      {showPanel ? (
        <div className="lr-global-search__panel" role="listbox" aria-label="Search results">
          {term.trim().length < 2 ? (
            <div className="lr-global-search__section">
              <p className="lr-global-search__heading">Recent searches</p>
              {recent.map((row) => (
                <button key={row.term} type="button" className="lr-global-search__item" onClick={() => { setTerm(row.term); inputRef.current?.focus(); }}>
                  <Search size={14} /> <span>{row.term}</span>
                </button>
              ))}
            </div>
          ) : loading && !results.length ? (
            <p className="lr-global-search__state">Searching…</p>
          ) : error ? (
            <p className="lr-global-search__state lr-global-search__state--error" role="alert">{error}</p>
          ) : results.length ? (
            grouped.map(([type, items]) => {
              const Meta = TYPE_META[type] || { label: type, icon: Search };
              const Icon = Meta.icon;
              return (
                <div className="lr-global-search__section" key={type}>
                  <p className="lr-global-search__heading">{Meta.label}{items.length > 1 ? 's' : ''}</p>
                  {items.slice(0, 5).map((result) => {
                    const index = results.indexOf(result);
                    return (
                      <button
                        key={result.type + result.id}
                        type="button"
                        role="option"
                        aria-selected={active === index}
                        className={'lr-global-search__item' + (active === index ? ' is-active' : '')}
                        onClick={() => choose(result)}
                        onMouseEnter={() => setActive(index)}
                      >
                        <Icon size={15} aria-hidden="true" />
                        <span className="lr-global-search__item-body">
                          <span className="lr-global-search__item-title">{result.title}</span>
                          {result.excerpt ? <span className="lr-global-search__item-excerpt">{result.excerpt}</span> : null}
                        </span>
                        <span className="lr-global-search__item-meta">{result.meta}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          ) : (
            <p className="lr-global-search__state">No results for “{term.trim()}”. Try another word.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
