// Offline storage for the learner module.
//
// Lessons saved for offline use and lesson-completion requests made while
// offline live in IndexedDB. IndexedDB is used instead of localStorage because
// lesson text can exceed the small localStorage quota. When IndexedDB is
// unavailable (for example a locked-down private window) every helper rejects
// with a readable error and the UI falls back to online-only behaviour.

const DB_NAME = 'tetravate-learner-offline';
const DB_VERSION = 1;
const LESSON_STORE = 'lessons';
const PENDING_STORE = 'pending';

let dbPromise = null;

function openDatabase() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Offline storage is not available in this browser.'));
  }
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LESSON_STORE)) {
        db.createObjectStore(LESSON_STORE, { keyPath: 'lessonId' });
      }
      if (!db.objectStoreNames.contains(PENDING_STORE)) {
        db.createObjectStore(PENDING_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Offline storage could not be opened.'));
  });
  return dbPromise;
}

function run(storeName, mode, work) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        try {
          result = work(store);
        } catch (error) {
          reject(error);
          return;
        }
        tx.oncomplete = () => resolve(result && result.__request ? result.__request.result : result);
        tx.onerror = () => reject(tx.error || new Error('Offline storage failed.'));
        tx.onabort = () => reject(tx.error || new Error('Offline storage was cancelled.'));
      })
  );
}

function wrapRequest(request) {
  return { __request: request };
}

function withResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLessonOffline(lesson) {
  const record = {
    lessonId: lesson.id,
    courseId: lesson.courseId,
    courseTitle: lesson.courseTitle,
    title: lesson.title,
    description: lesson.description || '',
    contentType: lesson.contentType || 'TEXT',
    contentText: lesson.contentText || '',
    contentUrl: lesson.contentUrl || null,
    transcript: lesson.transcript || '',
    estimatedMinutes: lesson.estimatedMinutes || 0,
    savedAt: new Date().toISOString(),
  };
  await run(LESSON_STORE, 'readwrite', (store) => store.put(record));
  return record;
}

export async function getOfflineLesson(lessonId) {
  const result = await run(LESSON_STORE, 'readonly', (store) =>
    wrapRequest(store.get(lessonId))
  );
  return result || null;
}

export async function listOfflineLessons() {
  const result = await run(LESSON_STORE, 'readonly', (store) =>
    wrapRequest(store.getAll())
  );
  return (result || []).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
}

export async function removeOfflineLesson(lessonId) {
  await run(LESSON_STORE, 'readwrite', (store) => store.delete(lessonId));
}

export async function queuePendingAction(action) {
  const record = { ...action, createdAt: new Date().toISOString() };
  const request = await run(PENDING_STORE, 'readwrite', (store) =>
    wrapRequest(store.add(record))
  );
  return { ...record, id: request };
}

export async function listPendingActions() {
  const result = await run(PENDING_STORE, 'readonly', (store) =>
    wrapRequest(store.getAll())
  );
  return result || [];
}

export async function removePendingAction(id) {
  await run(PENDING_STORE, 'readwrite', (store) => store.delete(id));
}

// Deletes a queued action only after the server confirmed it, so a failed
// replay keeps the work queued for the next attempt.
export async function flushPendingActions(send) {
  const actions = await listPendingActions();
  let completed = 0;
  let failed = 0;
  for (const action of actions) {
    try {
      if (action.type === 'COMPLETE_LESSON') {
        const response = await send.completeLesson(action.lessonId);
        if (!response?.success) throw new Error(response?.message || 'Could not sync');
      } else if (action.type === 'SAVE_POSITION') {
        const response = await send.saveLessonPosition(action.lessonId, action.positionSeconds);
        if (!response?.success) throw new Error(response?.message || 'Could not sync');
      }
      await removePendingAction(action.id);
      completed += 1;
    } catch (error) {
      failed += 1;
    }
  }
  return { completed, failed, remaining: failed };
}

export function offlineStorageAvailable() {
  return typeof indexedDB !== 'undefined' && typeof navigator !== 'undefined';
}

export { withResult };
