import React, { useState } from 'react';
import { Bot, RefreshCw, Sparkles, ShieldAlert } from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';

const LENGTHS = [
  { id: 'SHORT', label: 'Short' },
  { id: 'MEDIUM', label: 'Medium' },
  { id: 'DETAILED', label: 'Detailed' },
];

/**
 * AI lesson summary. The summary is generated from the lesson the learner is
 * already allowed to open, and never replaces the lesson text.
 */
export function LessonAiPanel({ lessonId }) {
  const [length, setLength] = useState('MEDIUM');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = unwrap(await learnerApi.summarize({ lessonId, length }));
      setSummary(result);
    } catch (summaryError) {
      setError(summaryError);
    } finally {
      setLoading(false);
    }
  };

  const unavailable = error?.code === 'AI_NOT_CONFIGURED' || error?.code === 'AI_UNAVAILABLE';

  return (
    <section className="lr-ai-lesson" aria-labelledby="lesson-ai-title">
      <div className="lr-ai-lesson__head">
        <div>
          <p className="lr-eyebrow"><Sparkles size={13} /> AI study aid</p>
          <h2 className="lr-ai-lesson__title" id="lesson-ai-title">Summarise this lesson</h2>
          <p className="lr-muted lr-text-sm">
            Creates a revision summary from this lesson. It is clearly labelled as AI-generated and does not replace the lesson.
          </p>
        </div>
        <div className="lr-ai-lesson__actions">
          <select className="lr-select lr-select--sm" value={length} onChange={(event) => setLength(event.target.value)} aria-label="Summary length">
            {LENGTHS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          </select>
          <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={run} disabled={loading}>
            {loading ? <RefreshCw size={14} className="lr-spin" /> : <Sparkles size={14} />}
            {loading ? 'Summarising…' : summary ? 'Regenerate' : 'Summarise'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="lr-alert lr-alert--warning" role="alert">
          <ShieldAlert size={16} />
          <div>
            <strong>{unavailable ? 'AI is not available right now.' : 'The summary could not be created.'}</strong>
            <p>{unavailable ? 'Use the lesson text and your notes; nothing was generated or invented.' : error.message}</p>
          </div>
        </div>
      ) : null}

      {summary ? (
        <div className="lr-ai-lesson__result">
          <div className="lr-ai-lesson__badge">
            <Bot size={14} /> AI-generated summary · {summary.length || length}
          </div>
          <p className="lr-ai-lesson__summary">{summary.summary}</p>
          {summary.keyPoints?.length ? (
            <div>
              <p className="lr-label">Key points</p>
              <ul className="lr-ai-lesson__list">
                {summary.keyPoints.map((point, index) => <li key={index}>{point}</li>)}
              </ul>
            </div>
          ) : null}
          {summary.glossary?.length ? (
            <div>
              <p className="lr-label">Terms to remember</p>
              <dl className="lr-ai-lesson__glossary">
                {summary.glossary.map((entry, index) => (
                  <React.Fragment key={index}>
                    <dt>{entry.term}</dt>
                    <dd>{entry.definition}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          ) : null}
          <p className="lr-muted lr-text-sm">{summary.disclaimer || 'AI-generated. Always check against the lesson material.'}</p>
        </div>
      ) : null}
    </section>
  );
}
