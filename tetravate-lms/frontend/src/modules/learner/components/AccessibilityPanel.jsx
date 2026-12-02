import React, { useEffect, useState } from 'react';
import { Accessibility, Captions, Contrast, RotateCcw, Type } from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';
import { ACCESSIBILITY_DEFAULTS, applyAccessibilityPreferences } from '../utils/accessibility';

function Toggle({ id, label, description, checked, onChange }) {
  return (
    <label className="lr-switch-row" htmlFor={id}>
      <span className="lr-switch-row__text">
        <strong>{label}</strong>
        <span>{description}</span>
      </span>
      <span className="lr-switch">
        <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="lr-switch__track" aria-hidden="true"><span className="lr-switch__thumb" /></span>
      </span>
    </label>
  );
}

/**
 * Accessibility preferences are stored server-side and also applied immediately
 * through CSS custom properties on :root. The palette itself is untouched.
 */
export function AccessibilityPanel() {
  const [preferences, setPreferences] = useState(ACCESSIBILITY_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    learnerApi
      .getAccessibility()
      .then(unwrap)
      .then((saved) => {
        if (!active) return;
        setPreferences({ ...ACCESSIBILITY_DEFAULTS, ...saved });
        applyAccessibilityPreferences(saved);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async (next) => {
    setPreferences(next);
    applyAccessibilityPreferences(next);
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const saved = unwrap(await learnerApi.saveAccessibility(next));
      setPreferences({ ...next, ...saved });
      applyAccessibilityPreferences(saved);
      window.dispatchEvent(new CustomEvent('learner:accessibility-updated', { detail: { ...next, ...saved } }));
      setNotice('Accessibility preferences saved.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const update = (key, value) => save({ ...preferences, [key]: value });

  const reset = () => save({ ...ACCESSIBILITY_DEFAULTS });

  if (loading) return <p className="lr-muted">Loading accessibility preferences…</p>;

  return (
    <div className="lr-a11y-panel">
      <p className="lr-muted">
        These options change the learner workspace only. They are saved to your account and can be changed at any time.
      </p>
      {notice ? <div className="lr-alert lr-alert--success" role="status">{notice}</div> : null}
      {error ? <div className="lr-alert lr-alert--danger" role="alert">{error}</div> : null}

      <div className="lr-a11y-scale">
        <div className="lr-a11y-scale__head">
          <span className="lr-label"><Type size={15} /> Text size</span>
          <span className="lr-count-pill">{preferences.fontScale}%</span>
        </div>
        <input
          type="range"
          min={90}
          max={150}
          step={5}
          value={preferences.fontScale}
          onChange={(event) => setPreferences({ ...preferences, fontScale: Number(event.target.value) })}
          onMouseUp={(event) => update('fontScale', Number(event.target.value))}
          onTouchEnd={(event) => update('fontScale', Number(event.target.value))}
          onKeyUp={(event) => update('fontScale', Number(event.target.value))}
          aria-label="Text size percentage"
        />
        <p className="lr-muted lr-text-sm">Preview: bigger text, same layout and colour palette.</p>
      </div>

      <div className="lr-field">
        <label className="lr-label" htmlFor="a11y-spacing"><Accessibility size={15} /> Text spacing</label>
        <select
          id="a11y-spacing"
          className="lr-select"
          value={preferences.textSpacing}
          onChange={(event) => update('textSpacing', Number(event.target.value))}
        >
          <option value={0}>Default spacing</option>
          <option value={1}>More spacing</option>
          <option value={2}>Maximum spacing</option>
        </select>
      </div>

      <div className="lr-switch-list">
        <Toggle
          id="a11y-motion"
          label="Reduce motion"
          description="Turn off decorative animation and smooth scrolling."
          checked={preferences.reducedMotion}
          onChange={(value) => update('reducedMotion', value)}
        />
        <Toggle
          id="a11y-contrast"
          label="Stronger contrast"
          description="Stronger borders and link underlines without changing the palette."
          checked={preferences.highContrast}
          onChange={(value) => update('highContrast', value)}
        />
        <Toggle
          id="a11y-captions"
          label="Captions and transcripts"
          description="Open transcripts by default on video lessons that provide one."
          checked={preferences.captionsEnabled}
          onChange={(value) => update('captionsEnabled', value)}
        />
        <Toggle
          id="a11y-transcript"
          label="Always show transcripts"
          description="Keep the transcript panel expanded while watching video lessons."
          checked={preferences.transcriptVisible}
          onChange={(value) => update('transcriptVisible', value)}
        />
      </div>

      <div className="lr-toolbar">
        <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={reset} disabled={saving}>
          <RotateCcw size={14} /> Reset to defaults
        </button>
        {saving ? <span className="lr-muted lr-text-sm">Saving…</span> : null}
      </div>
      <p className="lr-muted lr-text-sm">
        <Contrast size={13} /> The TETRAVATE colour palette is unchanged; contrast enhancements only add borders and underlines.
        <Captions size={13} /> Captions rely on the lesson transcript supplied by your instructor.
      </p>
    </div>
  );
}
