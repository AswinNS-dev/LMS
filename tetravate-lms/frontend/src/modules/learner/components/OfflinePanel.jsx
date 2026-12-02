import React, { useEffect, useState } from 'react';
import { CloudDownload, CloudOff, HardDriveDownload, RefreshCw, Trash2 } from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';
import {
  flushPendingActions,
  listOfflineLessons,
  listPendingActions,
  offlineStorageAvailable,
  removeOfflineLesson,
  saveLessonOffline,
} from '../services/offlineStore';
import { formatDate } from '../utils/format';

/**
 * Offline learning controls for the settings page. Saved lessons live in
 * IndexedDB; the small records on the server only remember what was downloaded,
 * so the manifest can be rebuilt on another device.
 */
export function OfflinePanel() {
  const [saved, setSaved] = useState([]);
  const [pending, setPending] = useState([]);
  const [manifest, setManifest] = useState([]);
  const [busyKey, setBusyKey] = useState(null);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshLocal = async () => {
    if (!offlineStorageAvailable()) return;
    const [lessons, actions] = await Promise.all([listOfflineLessons(), listPendingActions()]);
    setSaved(lessons);
    setPending(actions);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = unwrap(await learnerApi.getOfflineManifest());
        if (active) setManifest(data.lessons || []);
      } catch (manifestError) {
        if (active) setError(manifestError.message);
      }
      try {
        await refreshLocal();
      } catch (storageError) {
        if (active) setError(storageError.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const download = async (item) => {
    setBusyKey(item.lessonId);
    setNotice(null);
    setError(null);
    try {
      const lesson = unwrap(await learnerApi.getLesson(item.lessonId));
      await saveLessonOffline({
        ...lesson.lesson,
        courseId: lesson.lesson.course.id,
        courseTitle: lesson.lesson.course.title,
      });
      unwrap(await learnerApi.recordOfflineDownload({ resourceKey: 'LESSON:' + item.lessonId, resourceType: 'LESSON', title: lesson.lesson.title }));
      await refreshLocal();
      setNotice('Saved “' + lesson.lesson.title + '” for offline reading.');
    } catch (downloadError) {
      setError(downloadError.message);
    } finally {
      setBusyKey(null);
    }
  };

  const remove = async (lessonId) => {
    setBusyKey(lessonId);
    setError(null);
    try {
      await removeOfflineLesson(lessonId);
      unwrap(await learnerApi.removeOfflineDownload('LESSON:' + lessonId)).catch(() => null);
      await refreshLocal();
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setBusyKey(null);
    }
  };

  const sync = async () => {
    setBusyKey('sync');
    setNotice(null);
    setError(null);
    try {
      const result = await flushPendingActions({
        completeLesson: (id) => learnerApi.completeLesson(id),
        saveLessonPosition: (id, seconds) => learnerApi.saveLessonPosition(id, seconds),
      });
      await refreshLocal();
      setNotice(
        result.completed
          ? 'Synced ' + result.completed + ' queued action' + (result.completed === 1 ? '' : 's') + '.'
          : 'Nothing needed syncing.'
      );
      if (result.failed) setError(result.failed + ' action' + (result.failed === 1 ? '' : 's') + ' could not sync yet. They stay queued.');
    } catch (syncError) {
      setError(syncError.message);
    } finally {
      setBusyKey(null);
    }
  };

  const savedIds = new Set(saved.map((lesson) => lesson.lessonId));

  return (
    <div className="lr-offline-panel">
      <p className="lr-muted">
        Save reading lessons to this browser and keep learning when the connection drops. Activity syncs automatically when you are back online.
      </p>
      {notice ? <div className="lr-alert lr-alert--success" role="status">{notice}</div> : null}
      {error ? <div className="lr-alert lr-alert--danger" role="alert">{error}</div> : null}
      {!offlineStorageAvailable() ? (
        <div className="lr-alert lr-alert--warning" role="status">
          <CloudOff size={16} /> This browser does not expose offline storage. Lessons stay available on the web only.
        </div>
      ) : null}

      <div className="lr-toolbar">
        <span className="lr-count-pill">{saved.length} saved offline</span>
        <span className="lr-count-pill">{pending.length} queued action{pending.length === 1 ? '' : 's'}</span>
        <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={sync} disabled={busyKey === 'sync' || !pending.length}>
          <RefreshCw size={14} /> Sync now
        </button>
      </div>

      {saved.length ? (
        <ul className="lr-offline-list">
          {saved.map((lesson) => (
            <li key={lesson.lessonId}>
              <HardDriveDownload size={16} />
              <span>
                <strong>{lesson.title}</strong>
                <span className="lr-muted lr-text-sm"> {lesson.courseTitle} · saved {formatDate(lesson.savedAt)}</span>
              </span>
              <button type="button" className="lr-icon-btn lr-icon-btn--ghost" aria-label={'Remove ' + lesson.title} onClick={() => remove(lesson.lessonId)} disabled={busyKey === lesson.lessonId}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="lr-field">
        <p className="lr-label">Available lessons</p>
        {loading ? (
          <p className="lr-muted">Loading lessons…</p>
        ) : manifest.length ? (
          <ul className="lr-offline-list">
            {manifest.map((item) => (
              <li key={item.lessonId}>
                <CloudDownload size={16} />
                <span>
                  <strong>{item.title}</strong>
                  <span className="lr-muted lr-text-sm"> {item.courseTitle}{item.hasText ? ' · reading lesson' : ''}</span>
                </span>
                {savedIds.has(item.lessonId) ? (
                  <span className="lr-badge lr-badge--success">Saved</span>
                ) : (
                  <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => download(item)} disabled={busyKey === item.lessonId || !offlineStorageAvailable()}>
                    {busyKey === item.lessonId ? 'Saving…' : 'Save offline'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="lr-muted">No enrolled lessons are available to save yet.</p>
        )}
      </div>
    </div>
  );
}
