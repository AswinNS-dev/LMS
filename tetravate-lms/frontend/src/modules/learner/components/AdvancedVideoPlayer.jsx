import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Captions,
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { learnerApi, unwrap } from '../services/learnerApi';
import { formatSeconds } from '../utils/format';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const STAMP_PATTERN = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s+(.+)$/;

export function getEmbedUrl(url) {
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

function parseTranscript(text) {
  if (!text) return [];
  return String(text)
    .split(/\r?\n/)
    .map((line) => {
      const match = line.match(STAMP_PATTERN);
      if (!match) return null;
      const hours = Number(match[1] || 0);
      const minutes = Number(match[2]);
      const seconds = Number(match[3]);
      return {
        seconds: hours * 3600 + minutes * 60 + seconds,
        text: match[4].trim(),
      };
    })
    .filter(Boolean);
}

function TranscriptPanel({ transcript, onSeek }) {
  const lines = parseTranscript(transcript);
  if (!transcript) {
    return <p className="lr-muted">No transcript is available for this lesson yet.</p>;
  }
  if (!lines.length) {
    return <div className="lr-transcript__plain">{transcript}</div>;
  }
  return (
    <ol className="lr-transcript">
      {lines.map((line, index) => (
        <li key={line.seconds + '-' + index}>
          <button type="button" className="lr-transcript__stamp" onClick={() => onSeek(line.seconds)}>
            {formatSeconds(line.seconds)}
          </button>
          <span>{line.text}</span>
        </li>
      ))}
    </ol>
  );
}

function TimestampBookmarks({ lessonId, currentTime, canCapture, onSeek }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = () => {
    learnerApi
      .getVideoBookmarks(lessonId)
      .then(unwrap)
      .then((rows) => setBookmarks(rows || []))
      .catch(() => setBookmarks([]));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      unwrap(await learnerApi.addVideoBookmark(lessonId, { timestampSeconds: Math.floor(currentTime), label: label.trim() || 'Bookmark' }));
      setLabel('');
      setOpen(false);
      load();
    } catch (addError) {
      setError(addError.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (bookmark) => {
    setBusy(true);
    try {
      unwrap(await learnerApi.deleteVideoBookmark(lessonId, bookmark.id));
      load();
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lr-stamp-bookmarks">
      <div className="lr-stamp-bookmarks__head">
        <p className="lr-label"><Bookmark size={14} /> Timestamped bookmarks</p>
        {canCapture ? (
          <button type="button" className="lr-btn lr-btn--ghost lr-btn--sm" onClick={() => setOpen((value) => !value)}>
            Save this moment
          </button>
        ) : null}
      </div>
      {open ? (
        <div className="lr-stamp-form">
          <p className="lr-muted lr-text-sm">Saving at {formatSeconds(Math.floor(currentTime))}</p>
          <div className="lr-toolbar">
            <input
              className="lr-input"
              maxLength={120}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="e.g. The key definition"
              aria-label="Bookmark label"
            />
            <button type="button" className="lr-btn lr-btn--primary lr-btn--sm" onClick={add} disabled={busy}>Save</button>
          </div>
          {error ? <p className="lr-form-error" role="alert">{error}</p> : null}
        </div>
      ) : null}
      {bookmarks.length ? (
        <ul className="lr-stamp-list">
          {bookmarks.map((bookmark) => (
            <li key={bookmark.id}>
              <button type="button" className="lr-transcript__stamp" onClick={() => onSeek(bookmark.timestampSeconds)}>
                {formatSeconds(bookmark.timestampSeconds)}
              </button>
              <span>{bookmark.label}</span>
              <button type="button" className="lr-icon-btn lr-icon-btn--ghost" aria-label={'Delete ' + bookmark.label} onClick={() => remove(bookmark)} disabled={busy}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lr-muted lr-text-sm">No timestamps saved yet.</p>
      )}
    </div>
  );
}

function NativePlayer({ lesson, positionSeconds, onProgress }) {
  const videoRef = useRef(null);
  const shellRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [resumedFrom, setResumedFrom] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [error, setError] = useState(null);
  const lastReported = useRef(positionSeconds || 0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const handleFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => document.removeEventListener('fullscreenchange', handleFullscreen);
  }, []);

  const seek = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(seconds, video.duration || seconds));
    setCurrent(video.currentTime);
  };

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch((playError) => setError(playError.message));
    } else {
      video.pause();
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shellRef.current?.requestFullscreen();
    } catch (fullscreenError) {
      setError('Fullscreen is not available in this browser.');
    }
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) {
      setError('Picture-in-picture is not supported in this browser.');
      return;
    }
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch (pipError) {
      setError('Picture-in-picture could not start.');
    }
  };

  const handleKey = (event) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
    const video = videoRef.current;
    if (!video) return;
    if (event.key === ' ' || event.key === 'k') {
      event.preventDefault();
      toggle();
    } else if (event.key === 'ArrowRight' || event.key === 'l') {
      event.preventDefault();
      seek(video.currentTime + 10);
    } else if (event.key === 'ArrowLeft' || event.key === 'j') {
      event.preventDefault();
      seek(video.currentTime - 10);
    } else if (event.key === 'm') {
      setMuted((value) => !value);
    } else if (event.key === 'f') {
      toggleFullscreen();
    } else if (event.key === 'c') {
      setShowTranscript((value) => !value);
    }
  };

  const report = (seconds, force = false) => {
    if (!onProgress) return;
    if (!force && Math.abs(seconds - lastReported.current) < 15) return;
    lastReported.current = seconds;
    onProgress(seconds);
  };

  return (
    <div className="lr-advanced-video">
      <div
        className="lr-advanced-video__shell"
        ref={shellRef}
        tabIndex={0}
        onKeyDown={handleKey}
        aria-label="Video player. Keyboard shortcuts: space to play, J and L to skip ten seconds."
      >
        <video
          ref={videoRef}
          className="lr-video"
          preload="metadata"
          src={lesson.contentUrl}
          onLoadedMetadata={(event) => {
            const media = event.currentTarget;
            setDuration(media.duration || 0);
            const resumeAt = Number(positionSeconds) || 0;
            if (resumeAt > 3 && (!Number.isFinite(media.duration) || resumeAt < media.duration - 3)) {
              media.currentTime = resumeAt;
              setCurrent(resumeAt);
              setResumedFrom(resumeAt);
            }
          }}
          onTimeUpdate={(event) => {
            const seconds = event.currentTarget.currentTime;
            setCurrent(seconds);
            if (playing) report(Math.floor(seconds));
          }}
          onPlay={() => setPlaying(true)}
          onPause={(event) => {
            setPlaying(false);
            report(Math.floor(event.currentTarget.currentTime), true);
          }}
          onEnded={(event) => {
            setPlaying(false);
            report(Math.floor(event.currentTarget.currentTime || duration), true);
          }}
          onError={() => setError('This video could not be played. It may have moved or be in an unsupported format.')}
        >
          Your browser does not support embedded video.
        </video>

        <div className="lr-advanced-video__controls">
          <button type="button" className="lr-video-btn" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button type="button" className="lr-video-btn" onClick={() => seek(current - 10)} aria-label="Back ten seconds"><RotateCcw size={16} /></button>
          <button type="button" className="lr-video-btn" onClick={() => seek(current + 10)} aria-label="Forward ten seconds"><RotateCw size={16} /></button>
          <span className="lr-advanced-video__time">{formatSeconds(Math.floor(current))} / {formatSeconds(Math.floor(duration))}</span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={1}
            value={Math.floor(current)}
            onChange={(event) => seek(Number(event.target.value))}
            className="lr-advanced-video__seek"
            aria-label="Video position"
          />
          <div className="lr-advanced-video__sound">
            <button type="button" className="lr-video-btn" onClick={() => setMuted((value) => !value)} aria-label={muted ? 'Unmute' : 'Mute'}>
              {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(event) => { setVolume(Number(event.target.value)); setMuted(false); }}
              aria-label="Volume"
              className="lr-advanced-video__volume"
            />
          </div>
          <div className="lr-speed-menu">
            <button type="button" className="lr-video-btn lr-video-btn--text" onClick={() => setShowSpeed((value) => !value)} aria-label="Playback speed" aria-expanded={showSpeed}>
              <Gauge size={15} /> {rate}x
            </button>
            {showSpeed ? (
              <div className="lr-speed-menu__panel" role="menu">
                {SPEEDS.map((speed) => (
                  <button key={speed} type="button" role="menuitem" className={'lr-speed-menu__item' + (rate === speed ? ' is-active' : '')} onClick={() => { setRate(speed); setShowSpeed(false); }}>
                    {speed}x
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button type="button" className={'lr-video-btn' + (showTranscript ? ' is-active' : '')} onClick={() => setShowTranscript((value) => !value)} aria-label="Toggle transcript" aria-pressed={showTranscript}>
            <Captions size={17} />
          </button>
          <button type="button" className="lr-video-btn" onClick={togglePiP} aria-label="Picture in picture"><PictureInPicture2 size={16} /></button>
          <button type="button" className="lr-video-btn" onClick={toggleFullscreen} aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
            {fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        </div>
      </div>

      <div className="lr-advanced-video__meta">
        <span className="lr-muted lr-text-sm">{resumedFrom ? 'Resumed from ' + formatSeconds(resumedFrom) + '. ' : ''}Your watch position is saved automatically.</span>
        <TimestampBookmarks lessonId={lesson.id} currentTime={current} canCapture onSeek={seek} />
      </div>
      {showTranscript ? (
        <div className="lr-transcript-panel">
          <TranscriptPanel transcript={lesson.transcript} onSeek={seek} />
        </div>
      ) : null}
      {error ? <div className="lr-alert lr-alert--error" role="alert">{error}</div> : null}
    </div>
  );
}

export function AdvancedVideoPlayer({ lesson, positionSeconds = 0, onProgress }) {
  const embedUrl = lesson.contentType === 'VIDEO' ? getEmbedUrl(lesson.contentUrl) : null;
  const [showTranscript, setShowTranscript] = useState(false);

  if (!lesson.contentUrl) return null;

  if (embedUrl) {
    return (
      <div className="lr-advanced-video">
        <div className="lr-video-frame">
          <iframe
            src={embedUrl}
            title={lesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <p className="lr-muted lr-text-sm">
          Hosted videos use the provider player. Transcript timestamps and your saved moments seek the lesson where the provider allows it.
        </p>
        <div className="lr-toolbar">
          <button type="button" className="lr-btn lr-btn--secondary lr-btn--sm" onClick={() => setShowTranscript((value) => !value)}>
            <Captions size={15} /> {showTranscript ? 'Hide transcript' : 'Show transcript'}
          </button>
        </div>
        {showTranscript ? (
          <div className="lr-transcript-panel">
            <TranscriptPanel transcript={lesson.transcript} onSeek={() => {}} />
          </div>
        ) : null}
        <TimestampBookmarks lessonId={lesson.id} currentTime={Number(positionSeconds) || 0} canCapture={false} onSeek={() => {}} />
      </div>
    );
  }

  return <NativePlayer lesson={lesson} positionSeconds={positionSeconds} onProgress={onProgress} />;
}
