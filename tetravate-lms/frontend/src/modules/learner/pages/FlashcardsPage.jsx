import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { ProgressBar } from '../components/ProgressBar';
import { FormModal } from '../components/FormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { pluralize, timeAgo } from '../utils/format';

const RATING_LABELS = [
  { value: 'AGAIN', label: 'Again', hint: '10 min' },
  { value: 'HARD', label: 'Hard', hint: 'Shorter' },
  { value: 'GOOD', label: 'Good', hint: 'Normal' },
  { value: 'EASY', label: 'Easy', hint: 'Longer' },
];

function StudyRunner({ deckId, onDone }) {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getStudyQueue(deckId, 40).then(unwrap),
    [deckId]
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
    setReviewed(0);
  }, [deckId]);

  const cards = data?.cards || [];
  const card = cards[index];

  const rate = async (rating) => {
    if (!card || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = unwrap(await learnerApi.reviewFlashcard(card.id, rating));
      setReviewed((count) => count + 1);
      setNotice(
        rating === 'AGAIN'
          ? 'Card will return in about 10 minutes.'
          : (result.mastered ? 'Card mastered. ' : '') + 'Next review in ' + result.intervalDays + ' day' + (result.intervalDays === 1 ? '' : 's') + '.'
      );
      if (index + 1 < cards.length) {
        setIndex(index + 1);
        setFlipped(false);
      } else {
        setIndex(cards.length);
        setFlipped(false);
      }
    } catch (reviewError) {
      setNotice(reviewError.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Preparing your review queue" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  if (!cards.length) {
    return (
      <EmptyState
        icon={Check}
        title="Nothing due right now"
        description="Your cards are scheduled. Come back later, or add more cards to this deck."
        action={<button type="button" className="lr-btn lr-btn--secondary" onClick={onDone}>Back to deck</button>}
      />
    );
  }

  if (index >= cards.length) {
    return (
      <div className="lr-study-done">
        <Check size={28} aria-hidden="true" />
        <h2>Review complete</h2>
        <p className="lr-muted">You reviewed {pluralize(reviewed, 'card')}. Spaced reviews are scheduled from your answers.</p>
        <div className="lr-toolbar">
          <button type="button" className="lr-btn lr-btn--secondary" onClick={onDone}>Back to deck</button>
          <button type="button" className="lr-btn lr-btn--primary" onClick={() => { setIndex(0); setFlipped(false); setReviewed(0); refetch(); }}>
            <RotateCcw size={15} /> New queue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lr-study">
      <div className="lr-study__progress">
        <ProgressBar value={Math.round((index / cards.length) * 100)} label={index + ' of ' + cards.length + ' cards reviewed'} />
      </div>
      <button
        type="button"
        className={'lr-flashcard' + (flipped ? ' is-flipped' : '')}
        onClick={() => setFlipped((value) => !value)}
        aria-label={flipped ? 'Show question' : 'Show answer'}
      >
        <span className="lr-flashcard__side">{flipped ? 'Answer' : 'Question'}</span>
        <span className="lr-flashcard__text">{flipped ? card.back : card.front}</span>
        <span className="lr-flashcard__hint">{flipped ? 'Click to see the question' : 'Click to reveal the answer'}</span>
      </button>
      <div className="lr-study__ratings">
        {RATING_LABELS.map((rating) => (
          <button
            key={rating.value}
            type="button"
            className={'lr-rating lr-rating--' + rating.value.toLowerCase()}
            onClick={() => rate(rating.value)}
            disabled={busy || !flipped}
            title={flipped ? 'Schedule this card' : 'Reveal the answer first'}
          >
            <strong>{rating.label}</strong>
            <span>{rating.hint}</span>
          </button>
        ))}
      </div>
      {!flipped ? <p className="lr-muted lr-text-center">Reveal the answer to rate your recall.</p> : null}
      {notice ? <p className="lr-study__notice" role="status">{notice}</p> : null}
      <button type="button" className="lr-link lr-study__exit" onClick={onDone}>Finish for now</button>
    </div>
  );
}

function DeckDetail({ deckId, onBack }) {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getDeck(deckId).then(unwrap),
    [deckId]
  );
  const [studying, setStudying] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [card, setCard] = useState({ front: '', back: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [pageError, setPageError] = useState(null);

  const deck = data?.deck;
  const cards = data?.cards || [];

  const addCard = async () => {
    if (!card.front.trim() || !card.back.trim()) {
      setFormError('Both sides of the card are required.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      unwrap(await learnerApi.createFlashcard(deckId, card));
      setCard({ front: '', back: '' });
      setCardOpen(false);
      refetch();
    } catch (addError) {
      setFormError(addError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeCard = async (cardId) => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteFlashcard(cardId));
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading deck" />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (studying) return <SectionCard title={deck?.title} subtitle="Spaced review"><StudyRunner deckId={deckId} onDone={() => { setStudying(false); refetch(); }} /></SectionCard>;

  return (
    <div className="lr-stack">
      <SectionCard
        title={deck?.title || 'Deck'}
        subtitle={(deck?.topic || 'Flashcards') + ' · ' + pluralize(cards.length, 'card')}
        action={
          <div className="lr-toolbar">
            <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={onBack}>
              <ArrowLeft size={14} /> Decks
            </button>
            <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => setCardOpen(true)}>
              <Plus size={14} /> Card
            </button>
            <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={() => setStudying(true)} disabled={!cards.length}>
              Study now
            </button>
          </div>
        }
      >
        {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}
        <p className="lr-muted">{deck?.description || 'No description.'}</p>
        {deck?.dueCount ? (
          <p className="lr-note-banner"><Sparkles size={14} /> {deck.dueCount} card{deck.dueCount === 1 ? '' : 's'} due for review.</p>
        ) : null}
        {cards.length ? (
          <ul className="lr-card-list">
            {cards.map((item) => (
              <li className="lr-card-list__item" key={item.id}>
                <div>
                  <p className="lr-card-list__front">{item.front}</p>
                  <p className="lr-card-list__back">{item.back}</p>
                  <p className="lr-muted lr-text-sm">
                    {item.dueAt ? 'Due ' + timeAgo(item.dueAt).replace(' ago', '') : 'Not scheduled yet'}
                    {item.repetitions >= 3 ? ' · mastered' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="lr-icon-btn lr-icon-btn--ghost"
                  aria-label="Delete card"
                  onClick={() => removeCard(item.id)}
                  disabled={busy}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Layers}
            title="This deck is empty"
            description="Add your first card: a question on the front, the answer on the back."
            action={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setCardOpen(true)}>Add a card</button>}
          />
        )}
      </SectionCard>

      <FormModal
        open={cardOpen}
        title="Add a flashcard"
        submitLabel="Add card"
        busy={busy}
        error={formError}
        onCancel={() => setCardOpen(false)}
        onSubmit={addCard}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="flash-front">Front (question)</label>
          <textarea id="flash-front" className="lr-textarea" rows={3} maxLength={1000} value={card.front} onChange={(event) => setCard((previous) => ({ ...previous, front: event.target.value }))} />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="flash-back">Back (answer)</label>
          <textarea id="flash-back" className="lr-textarea" rows={4} maxLength={4000} value={card.back} onChange={(event) => setCard((previous) => ({ ...previous, back: event.target.value }))} />
        </div>
      </FormModal>
    </div>
  );
}

export function FlashcardsPage() {
  const { data, loading, error, refetch } = useLearnerResource(
    () => learnerApi.getFlashcardOverview().then(unwrap),
    []
  );
  const courses = useLearnerResource(() => learnerApi.getCourses().then(unwrap), []);
  const [selectedDeck, setSelectedDeck] = useState(null);
  const [deckOpen, setDeckOpen] = useState(false);
  const [deckForm, setDeckForm] = useState({ title: '', description: '', topic: '', courseId: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const [pageError, setPageError] = useState(null);

  const summary = data?.summary || { totalDecks: 0, totalCards: 0, dueCards: 0, reviewsThisWeek: 0, masteredCards: 0 };
 const [searchParams, setSearchParams] = useSearchParams();

 useEffect(() => {
 const deckId = searchParams.get('deck');
 if (!deckId) return;
 const deck = (data?.decks || []).find((item) => item.id === deckId);
 if (deck) {
 setSelectedDeck(deck.id);
 setSearchParams({}, { replace: true });
 }
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [data, searchParams]);

  const createDeck = async () => {
    if (!deckForm.title.trim()) {
      setFormError('Give the deck a title.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const created = unwrap(await learnerApi.createDeck(deckForm));
      setDeckOpen(false);
      setDeckForm({ title: '', description: '', topic: '', courseId: '' });
      refetch();
      setSelectedDeck(created.deck.id);
    } catch (createError) {
      setFormError(createError.message);
    } finally {
      setBusy(false);
    }
  };

  const removeDeck = async (deck) => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteDeck(deck.id));
      refetch();
    } catch (removeError) {
      setPageError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  if (selectedDeck) {
    return (
      <div className="lr-page">
        <PageHeader eyebrow="Flashcards" title="Study deck" description="Review cards, add new ones or check what is due." />
        <DeckDetail deckId={selectedDeck} onBack={() => { setSelectedDeck(null); refetch(); }} />
      </div>
    );
  }

  return (
    <div className="lr-page">
      <PageHeader
        eyebrow="Flashcards"
        title="Active recall, made simple"
        description="Build decks from your lessons and review them with spaced repetition. Cards you find hard come back sooner."
        actions={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setDeckOpen(true)}><Plus size={16} /> New deck</button>}
      />

      {pageError ? <div className="lr-alert lr-alert--danger" role="alert">{pageError}</div> : null}

      <div className="lr-stat-grid">
        <StatCard icon={Layers} label="Decks" value={summary.totalDecks} hint={pluralize(summary.totalCards, 'card') + ' in total'} tone="primary" />
        <StatCard icon={RotateCcw} label="Due now" value={summary.dueCards} hint="Scheduled for review" tone="warning" />
        <StatCard icon={Check} label="Mastered" value={summary.masteredCards} hint="Three successful reviews" tone="success" />
        <StatCard icon={Sparkles} label="Reviewed this week" value={summary.reviewsThisWeek} hint="Keep the streak going" tone="info" />
      </div>

      {loading ? (
        <LoadingState label="Loading flashcard decks" />
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (data?.decks || []).length ? (
        <div className="lr-deck-grid">
          {(data?.decks || []).map((deck) => (
            <article className="lr-deck-card" key={deck.id}>
              <div className="lr-deck-card__head">
                <span className="lr-deck-card__icon" aria-hidden="true"><Layers size={18} /></span>
                {deck.dueCount > 0 ? <span className="lr-badge lr-badge--warning">{deck.dueCount} due</span> : null}
              </div>
              <h2 className="lr-deck-card__title">{deck.title}</h2>
              <p className="lr-deck-card__meta">
                {deck.topic || 'General'}
                {deck.courseTitle ? ' · ' + deck.courseTitle : ''}
              </p>
              <ProgressBar
                value={deck.cardCount ? Math.round((deck.masteredCount / deck.cardCount) * 100) : 0}
                size="sm"
                label={deck.masteredCount + ' of ' + deck.cardCount + ' mastered'}
              />
              <p className="lr-muted lr-text-sm">{deck.lastStudiedAt ? 'Last studied ' + timeAgo(deck.lastStudiedAt) : 'Not studied yet'}</p>
              <div className="lr-deck-card__actions">
                <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={() => setSelectedDeck(deck.id)}>
                  {deck.dueCount > 0 ? 'Review ' + deck.dueCount : 'Open deck'}
                </button>
                <button
                  type="button"
                  className="lr-icon-btn lr-icon-btn--ghost"
                  aria-label={'Delete ' + deck.title}
                  onClick={() => removeDeck(deck)}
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
            icon={Layers}
            title="No decks yet"
            description="Create a deck for the topic you are revising and add a few cards."
            action={<button type="button" className="lr-btn lr-btn--primary" onClick={() => setDeckOpen(true)}>Create a deck</button>}
          />
        </SectionCard>
      )}

      <FormModal
        open={deckOpen}
        title="New flashcard deck"
        submitLabel="Create deck"
        busy={busy}
        error={formError}
        onCancel={() => setDeckOpen(false)}
        onSubmit={createDeck}
      >
        <div className="lr-field">
          <label className="lr-label" htmlFor="deck-title">Title</label>
          <input id="deck-title" className="lr-input" maxLength={150} value={deckForm.title} onChange={(event) => setDeckForm((previous) => ({ ...previous, title: event.target.value }))} />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="deck-topic">Topic (optional)</label>
          <input id="deck-topic" className="lr-input" maxLength={80} value={deckForm.topic} onChange={(event) => setDeckForm((previous) => ({ ...previous, topic: event.target.value }))} />
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="deck-course">Course (optional)</label>
          <select id="deck-course" className="lr-select" value={deckForm.courseId} onChange={(event) => setDeckForm((previous) => ({ ...previous, courseId: event.target.value }))}>
            <option value="">No course</option>
            {(courses.data?.courses || []).map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </div>
        <div className="lr-field">
          <label className="lr-label" htmlFor="deck-description">Description (optional)</label>
          <textarea id="deck-description" className="lr-textarea" rows={3} maxLength={500} value={deckForm.description} onChange={(event) => setDeckForm((previous) => ({ ...previous, description: event.target.value }))} />
        </div>
      </FormModal>
    </div>
  );
}
