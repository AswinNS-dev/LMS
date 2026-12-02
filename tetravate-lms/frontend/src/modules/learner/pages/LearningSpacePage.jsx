import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
 CloudOff,
 Download,
  ExternalLink,
  FileText,
  PlayCircle,
  Type,
} from 'lucide-react';
import { useLearnerResource } from '../hooks/useLearnerResource';
import { learnerApi, unwrap } from '../services/learnerApi';
import { ModuleAccordion } from '../components/ModuleAccordion';
import { AdvancedVideoPlayer } from '../components/AdvancedVideoPlayer';
import { BookmarkButton } from '../components/BookmarkButton';
import { LessonAiPanel } from '../components/LessonAiPanel';
import {
 flushPendingActions,
 getOfflineLesson,
 queuePendingAction,
 saveLessonOffline,
} from '../services/offlineStore';
import { ProgressBar } from '../components/ProgressBar';
import { StatusBadge } from '../components/StatusBadge';
import { ErrorState, LoadingState } from '../components/States';
import { formatDate, formatSeconds, pluralize, safeResourceUrl } from '../utils/format';

function getEmbedUrl(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace('www.', '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const videoId = parsed.searchParams.get('v');
      return videoId ? 'https://www.youtube.com/embed/' + videoId : null;
    }
    if (host === 'youtu.be') {
      const videoId = parsed.pathname.split('/').filter(Boolean)[0];
      return videoId ? 'https://www.youtube.com/embed/' + videoId : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const videoId = parsed.pathname.split('/').filter(Boolean)[0];
      return videoId ? 'https://player.vimeo.com/video/' + videoId : null;
    }
    return null;
  } catch {
    return null;
  }
}

function getFileName(url) {
  if (!url) return 'Lesson document';
  try {
    const name = decodeURIComponent(url.split('?')[0].split('/').filter(Boolean).pop() || '');
    return name || 'Lesson document';
  } catch {
    return 'Lesson document';
  }
}

function extensionOf(name) {
  const parts = name.split('.');
  return parts.length > 1 ? parts.pop().toUpperCase().slice(0, 5) : 'FILE';
}

function renderTextBlocks(text) {
  return text.split(/\n{2,}/).map((block, index) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    const lines = trimmed.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every((line) => /^[-*•]\s+/.test(line))) {
      return (
        <ul className="lr-text-content__list" key={index}>
          {lines.map((line, lineIndex) => (
            <li key={lineIndex}>{line.replace(/^[-*•]\s+/, '')}</li>
          ))}
        </ul>
      );
    }
    if (/^#{1,3}\s+/.test(lines[0])) {
      return <h2 className="lr-text-content__heading" key={index}>{lines[0].replace(/^#{1,3}\s+/, '')}</h2>;
    }
    return <p key={index}>{trimmed}</p>;
  });
}

function LessonContent({ lesson, lessonId, onSaved }) {
  const lastSavedRef = useRef(lesson.lastPositionSeconds || 0);
  const [resumedFrom, setResumedFrom] = useState(null);
  const contentUrl = safeResourceUrl(lesson.contentUrl);
  const embedUrl = lesson.contentType === 'VIDEO' ? getEmbedUrl(contentUrl) : null;

  useEffect(() => {
    lastSavedRef.current = lesson.lastPositionSeconds || 0;
  }, [lesson.id, lesson.lastPositionSeconds]);

  const savePosition = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 1) return;
    learnerApi
      .saveLessonPosition(lessonId, Math.floor(seconds))
      .then((response) => {
        if (response?.success) onSaved?.();
      })
      .catch(() => {
        // Saving a position is best-effort and must never interrupt learning.
      });
  };

  useEffect(() => {
    return () => {
      if (lastSavedRef.current > 0) {
        learnerApi.saveLessonPosition(lessonId, lastSavedRef.current).catch(() => {});
      }
    };
  }, [lessonId]);

  if (lesson.contentType === 'VIDEO') {
    if (!contentUrl) {
      return (
        <div className="lr-content-unavailable">
          <PlayCircle size={26} />
          <h2>Video not available</h2>
          <p>The instructor has not attached a video to this lesson yet.</p>
        </div>
      );
    }

    return (
 <AdvancedVideoPlayer
 lesson={{ ...lesson, contentUrl }}
 positionSeconds={lesson.lastPositionSeconds}
 onProgress={(seconds) => {
 lastSavedRef.current = seconds;
 savePosition(seconds);
 }}
 />
 );

 if (embedUrl) {
      return (
        <div className="lr-video-frame">
          <iframe
            src={embedUrl}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      );
    }

    return (
      <div className="lr-video-wrap">
        <video
          className="lr-video"
          controls
          preload="metadata"
          src={contentUrl}
          onLoadedMetadata={(event) => {
            const resumeAt = Number(lesson.lastPositionSeconds) || 0;
            const duration = event.currentTarget.duration;
            if (resumeAt > 3 && (!Number.isFinite(duration) || resumeAt < duration - 3)) {
              event.currentTarget.currentTime = resumeAt;
              setResumedFrom(resumeAt);
            }
          }}
          onTimeUpdate={(event) => {
            const current = Math.floor(event.currentTarget.currentTime);
            if (current > 0 && current - lastSavedRef.current >= 15) {
              lastSavedRef.current = current;
              savePosition(current);
            }
          }}
          onPause={(event) => {
            const current = Math.floor(event.currentTarget.currentTime);
            if (current > 0) {
              lastSavedRef.current = current;
              savePosition(current);
            }
          }}
        >
          Your browser does not support embedded video.
        </video>
        {resumedFrom ? (
          <p className="lr-video-note">
            Resuming from {formatSeconds(resumedFrom)}. Your position is saved as you watch.
          </p>
        ) : (
          <p className="lr-video-note">Your watch position is saved automatically.</p>
        )}
      </div>
    );
  }

  if (lesson.contentType === 'DOCUMENT') {
    if (!contentUrl) {
      return (
        <div className="lr-content-unavailable">
          <FileText size={26} />
          <h2>Document not available</h2>
          <p>The instructor has not attached a document to this lesson yet.</p>
        </div>
      );
    }

    const fileName = getFileName(contentUrl);
    const extension = extensionOf(fileName);

    return (
      <div className="lr-document">
        <span className="lr-document__icon" aria-hidden="true">
          <FileText size={26} />
        </span>
        <div className="lr-document__body">
          <span className="lr-document__ext">{extension} document</span>
          <h2 className="lr-document__name">{fileName}</h2>
          <p className="lr-muted">Open the document in a new tab to read it, or download a copy for offline study.</p>
        </div>
        <div className="lr-document__actions">
          <a
            className="lr-btn lr-btn--primary"
            href={contentUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={16} /> Open document
          </a>
          <a className="lr-btn lr-btn--secondary" href={contentUrl} download>
            <Download size={16} /> Download
          </a>
        </div>
      </div>
    );
  }

  if (!lesson.contentText) {
    return (
      <div className="lr-content-unavailable">
        <Type size={26} />
        <h2>Lesson text not available</h2>
        <p>The instructor has not added the written material for this lesson yet.</p>
      </div>
    );
  }

  return <div className="lr-text-content">{renderTextBlocks(lesson.contentText)}</div>;
}

export function LearningSpacePage() {
  const { courseId, lessonId } = useParams();
  const { data, loading, error, refetch, setData } = useLearnerResource(
    () => learnerApi.getLesson(lessonId),
    [lessonId]
  );
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);
  const [certificateIssued, setCertificateIssued] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
 const [offlineCopy, setOfflineCopy] = useState(null);
 const [offlineSaved, setOfflineSaved] = useState(false);
 const [offlineBusy, setOfflineBusy] = useState(false);
 const [queuedOffline, setQueuedOffline] = useState(false);

  useEffect(() => {
    if (!savedAt) return undefined;
    const timer = setTimeout(() => setSavedAt(null), 3000);
    return () => clearTimeout(timer);
  }, [savedAt]);

  useEffect(() => {
 let active = true;
 flushPendingActions({
 completeLesson: (id) => learnerApi.completeLesson(id),
 saveLessonPosition: (id, seconds) => learnerApi.saveLessonPosition(id, seconds),
 })
 .then((result) => {
 if (active && result.completed > 0) refetch();
 })
 .catch(() => {
 // Queued work stays queued until the next successful connection.
 });
 return () => {
 active = false;
 };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [lessonId]);

 useEffect(() => {
 if (!error) return;
 let active = true;
 getOfflineLesson(lessonId)
 .then((copy) => {
 if (active) setOfflineCopy(copy);
 })
 .catch(() => {});
 return () => {
 active = false;
 };
 }, [error, lessonId]);

 const handleSaveOffline = async () => {
 if (!data?.lesson || offlineBusy) return;
 setOfflineBusy(true);
 setCompleteError(null);
 try {
 const lesson = data.lesson;
 await saveLessonOffline({
 ...lesson,
 courseId: lesson.course.id,
 courseTitle: lesson.course.title,
 });
 unwrap(await learnerApi.recordOfflineDownload({
 resourceKey: 'LESSON:' + lesson.id,
 resourceType: 'LESSON',
 title: lesson.title,
 }));
 setOfflineSaved(true);
 } catch (saveError) {
 setCompleteError({ message: 'Could not save this lesson offline: ' + saveError.message });
 } finally {
 setOfflineBusy(false);
 }
 };

 const handleMarkComplete = async () => {
    if (!data?.lesson || completing) return;
    setCompleting(true);
    setCompleteError(null);

    try {
      const result = unwrap(await learnerApi.completeLesson(data.lesson.id));
      setData((previous) => ({
        ...previous,
        lesson: { ...previous.lesson, isCompleted: true, completedAt: new Date().toISOString() },
        navigation: {
          ...previous.navigation,
          completedLessons: result.completedLessons,
          lessonCount: result.lessonCount,
          progress: result.progress,
        },
      }));
      setCertificateIssued(Boolean(result.certificateIssued));
      window.dispatchEvent(new Event('learner:progress-updated'));
    } catch (requestError) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
 await queuePendingAction({ type: 'COMPLETE_LESSON', lessonId: data.lesson.id }).then(() => {
 setQueuedOffline(true);
 setData((previous) => ({ ...previous, lesson: { ...previous.lesson, isCompleted: true } }));
 }).catch((queueError) => setCompleteError({ message: queueError.message }));
 } else {
 setCompleteError({ message: requestError.message, code: requestError.code });
 }
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="lr-page">
        <LoadingState label="Loading lesson" rows={5} />
      </div>
    );
  }

  if (error && offlineCopy) {
 return (
 <div className="lr-page">
 <Link className="lr-back-link" to={'/learner/courses/' + courseId}>
 <ArrowLeft size={16} /> Back to course
 </Link>
 <div className="lr-alert lr-alert--neutral" role="status">
 <CloudOff size={18} />
 <div>
 <strong>You are viewing the offline copy of this lesson.</strong>
 <p>Saved {formatDate(offlineCopy.savedAt)}. Progress will sync when you reconnect.</p>
 </div>
 </div>
 <article className="lr-lesson">
 <header className="lr-lesson__header">
 <p className="lr-eyebrow">{offlineCopy.courseTitle}</p>
 <h1 className="lr-lesson__title">{offlineCopy.title}</h1>
 {offlineCopy.description ? <p className="lr-lesson__description">{offlineCopy.description}</p> : null}
 </header>
 {offlineCopy.contentText ? <div className="lr-text-content">{renderTextBlocks(offlineCopy.contentText)}</div> : null}
 {offlineCopy.transcript ? (
 <details className="lr-offline-transcript">
 <summary>Lesson transcript</summary>
 <p>{offlineCopy.transcript}</p>
 </details>
 ) : null}
 {!offlineCopy.contentText && !offlineCopy.transcript ? (
 <p className="lr-muted">This lesson needs a connection to open its {offlineCopy.contentType === 'VIDEO' ? 'video' : 'file'}.</p>
 ) : null}
 </article>
 </div>
 );
 }

 if (error) {
    return (
      <div className="lr-page">
        <Link className="lr-back-link" to={'/learner/courses/' + courseId}>
          <ArrowLeft size={16} /> Back to course
        </Link>
        <ErrorState
          title={error.code === 'LESSON_NOT_FOUND' ? 'This lesson is not available' : undefined}
          error={error}
          onRetry={error.code === 'LESSON_NOT_FOUND' ? undefined : refetch}
          action={
            <Link className="lr-btn lr-btn--secondary" to={'/learner/courses/' + courseId}>
              Course overview
            </Link>
          }
        />
      </div>
    );
  }

  const { lesson, navigation } = data;
  // A lesson belongs to exactly one course. If the URL names a different
  // enrolled course, normalise it instead of rendering misleading course links.
  if (lesson.course.id !== courseId) {
    return <Navigate to={'/learner/courses/' + lesson.course.id + '/learn/' + lesson.id} replace />;
  }
  const isCompleted = lesson.isCompleted;
  const courseHref = '/learner/courses/' + courseId;

  return (
    <div className="lr-learn">
      <aside className="lr-learn__curriculum" aria-label="Course curriculum">
        <div className="lr-learn__curriculum-head">
          <Link className="lr-back-link" to={courseHref}>
            <ArrowLeft size={15} /> Course overview
          </Link>
          <h2 className="lr-learn__course-title">{lesson.course.title}</h2>
          <div className="lr-learn__progress">
            <ProgressBar value={navigation.progress} size="sm" label="Course progress" />
            <span>{navigation.progress}%</span>
          </div>
          <p className="lr-learn__progress-note">
            {navigation.completedLessons} of {navigation.lessonCount} lessons complete
          </p>
        </div>
        <div className="lr-learn__curriculum-scroll">
          <ModuleAccordion
            modules={lesson.course.modules}
            courseId={courseId}
            currentLessonId={lesson.id}
          />
        </div>
      </aside>

      <div className="lr-learn__main">
        <div className="lr-learn__toolbar">
          <Link className="lr-back-link" to={courseHref}>
            <ArrowLeft size={15} /> Back to course
          </Link>
          <div className="lr-learn__toolbar-right">
 <BookmarkButton payload={{ bookmarkType: 'LESSON', courseId, lessonId: lesson.id }} label="Bookmark lesson" />
 <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={handleSaveOffline} disabled={offlineBusy || offlineSaved}>
 <CloudDownload size={15} /> {offlineSaved ? 'Saved offline' : offlineBusy ? 'Saving…' : 'Save offline'}
 </button>
            {savedAt ? <span className="lr-saved-note"><CheckCircle2 size={14} /> Progress saved</span> : null}
            {isCompleted ? (
              <StatusBadge variant="success" dot>Completed</StatusBadge>
            ) : (
              <StatusBadge variant="primary" dot>In progress</StatusBadge>
            )}
          </div>
        </div>

        <article className="lr-lesson">
          <header className="lr-lesson__header">
            <p className="lr-eyebrow">{lesson.module.title} · Lesson {lesson.position}</p>
            <h1 className="lr-lesson__title">{lesson.title}</h1>
            {lesson.description ? <p className="lr-lesson__description">{lesson.description}</p> : null}
            <div className="lr-lesson__meta">
              <span className="lr-lesson__type">
                {lesson.contentType === 'VIDEO' ? <PlayCircle size={15} /> : lesson.contentType === 'TEXT' ? <Type size={15} /> : <FileText size={15} />}
                {lesson.contentType === 'VIDEO' ? 'Video lesson' : lesson.contentType === 'TEXT' ? 'Reading lesson' : 'Document lesson'}
              </span>
              {lesson.estimatedMinutes ? <span>{lesson.estimatedMinutes} min</span> : null}
              <span>{pluralize(navigation.lessonCount, 'lesson')} in this course</span>
              {isCompleted && lesson.completedAt ? <span>Completed {formatDate(lesson.completedAt)}</span> : null}
            </div>
          </header>

          <LessonContent lesson={lesson} lessonId={lesson.id} onSaved={() => setSavedAt(new Date())} />

 <LessonAiPanel lessonId={lesson.id} />

          {lesson.resources.length ? (
            <section className="lr-resources" aria-labelledby="lesson-resources-title">
              <h2 className="lr-resources__title" id="lesson-resources-title">Lesson resources</h2>
              <ul className="lr-resources__list">
                {lesson.resources.map((resource) => {
                  const resourceUrl = safeResourceUrl(resource.url);
                  if (!resourceUrl) return null;
                  return (
                    <li key={resource.id} className="lr-resource">
                      <span className="lr-resource__icon" aria-hidden="true"><FileText size={17} /></span>
                      <div className="lr-resource__body">
                        <span className="lr-resource__title">{resource.title}</span>
                        <span className="lr-resource__type">{resource.resourceType || 'Resource'}</span>
                      </div>
                      <a
                        className="lr-btn lr-btn--ghost lr-btn--sm"
                        href={resourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {resource.isDownloadable ? <Download size={15} /> : <ExternalLink size={15} />}
                        {resource.isDownloadable ? 'Download' : 'Open'}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {certificateIssued ? (
            <div className="lr-alert lr-alert--success" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>Course complete — certificate issued.</strong>
                <p><Link to="/learner/certificates">View your certificate</Link>.</p>
              </div>
            </div>
          ) : null}

          {queuedOffline ? (
 <div className="lr-alert lr-alert--warning" role="status">
 <CloudOff size={17} />
 <div>
 <strong>Completion saved on this device.</strong>
 <p>It will sync automatically the next time you are online.</p>
 </div>
 </div>
 ) : null}

 {completeError ? (
            <div className="lr-alert lr-alert--error" role="alert">
              <span>{completeError.message}</span>
            </div>
          ) : null}

          <footer className="lr-lesson__footer">
            <div className="lr-lesson__complete">
              {isCompleted ? (
                <span className="lr-completed-note">
                  <CheckCircle2 size={17} />
                  Lesson completed. You can revisit the material at any time.
                </span>
              ) : (
                <button
                  type="button"
                  className="lr-btn lr-btn--primary"
                  onClick={handleMarkComplete}
                  disabled={completing}
                >
                  <CheckCircle2 size={17} />
                  {completing ? 'Saving…' : 'Mark lesson as complete'}
                </button>
              )}
            </div>

            <nav className="lr-lesson-nav" aria-label="Lesson navigation">
              {navigation.previous ? (
                <Link className="lr-lesson-nav__link" to={'/learner/courses/' + courseId + '/learn/' + navigation.previous.id}>
                  <ChevronLeft size={18} />
                  <span>
                    <small>Previous</small>
                    <strong>{navigation.previous.title}</strong>
                  </span>
                </Link>
              ) : (
                <span className="lr-lesson-nav__link is-disabled">
                  <ChevronLeft size={18} />
                  <span><small>Previous</small><strong>Start of course</strong></span>
                </span>
              )}
              {navigation.next ? (
                <Link className="lr-lesson-nav__link lr-lesson-nav__link--next" to={'/learner/courses/' + courseId + '/learn/' + navigation.next.id}>
                  <span>
                    <small>Next</small>
                    <strong>{navigation.next.title}</strong>
                  </span>
                  <ChevronRight size={18} />
                </Link>
              ) : (
                <Link className="lr-lesson-nav__link lr-lesson-nav__link--next" to={courseHref}>
                  <span><small>Finished</small><strong>Return to course overview</strong></span>
                  <ArrowRight size={18} />
                </Link>
              )}
            </nav>
          </footer>
        </article>
      </div>
    </div>
  );
}
