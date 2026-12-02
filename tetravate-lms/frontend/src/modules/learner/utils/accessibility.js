import { useEffect, useState } from 'react';
import { learnerApi, unwrap } from '../services/learnerApi';

const CACHE_KEY = 'tetravate_learner_a11y';

export const ACCESSIBILITY_DEFAULTS = {
  fontScale: 100,
  textSpacing: 0,
  reducedMotion: false,
  highContrast: false,
  captionsEnabled: false,
  transcriptVisible: false,
};

export function readCachedAccessibility() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return parsed ? { ...ACCESSIBILITY_DEFAULTS, ...parsed } : null;
  } catch {
    return null;
  }
}

/**
 * Applies preferences to the document root. Everything is scoped to the
 * learner shell in CSS, so the rest of the application is never restyled.
 */
export function applyAccessibilityPreferences(preferences) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefs = { ...ACCESSIBILITY_DEFAULTS, ...(preferences || {}) };
  root.style.setProperty('--lr-font-scale', String(prefs.fontScale / 100));
  root.style.setProperty('--lr-letter-spacing', (prefs.textSpacing * 0.03).toFixed(2) + 'em');
  root.style.setProperty('--lr-word-spacing', (prefs.textSpacing * 0.12).toFixed(2) + 'em');
  root.classList.toggle('lr-a11y-contrast', Boolean(prefs.highContrast));
  root.classList.toggle('lr-a11y-reduce-motion', Boolean(prefs.reducedMotion));
  root.classList.toggle('lr-a11y-spacing', Number(prefs.textSpacing) > 0);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage may be unavailable; the preferences still apply for this session.
  }
  window.dispatchEvent(new CustomEvent('learner:accessibility-applied', { detail: prefs }));
}

/**
 * Loads preferences once per learner session and keeps the document updated.
 * The saved cache is applied immediately so the interface never flashes back
 * to defaults while the request is in flight.
 */
export function AccessibilityProvider() {
  const [preferences, setPreferences] = useState(() => readCachedAccessibility());

  useEffect(() => {
    const cached = readCachedAccessibility();
    if (cached) applyAccessibilityPreferences(cached);
    let active = true;
    learnerApi
      .getAccessibility()
      .then(unwrap)
      .then((saved) => {
        if (!active) return;
        setPreferences(saved);
        applyAccessibilityPreferences(saved);
      })
      .catch(() => {
        // Accessibility preferences are progressive enhancement: if the
        // request fails the cached defaults stay in place.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleUpdate = (event) => {
      const next = event.detail;
      setPreferences(next);
      applyAccessibilityPreferences(next);
    };
    window.addEventListener('learner:accessibility-updated', handleUpdate);
    return () => window.removeEventListener('learner:accessibility-updated', handleUpdate);
  }, []);

  return null;
}
