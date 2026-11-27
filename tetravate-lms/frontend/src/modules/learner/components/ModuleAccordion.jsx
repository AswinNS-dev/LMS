import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Circle, Clock3, FileText, PlayCircle, Type } from 'lucide-react';
import { ProgressBar } from './ProgressBar';

const TYPE_ICONS = { VIDEO: PlayCircle, DOCUMENT: FileText, TEXT: Type };

export function ModuleAccordion({ modules, courseId, currentLessonId, defaultOpenFirst = true }) {
  const buildInitialOpen = () => {
    const open = new Set();
    modules.forEach((module) => {
      if (currentLessonId && module.lessons.some((lesson) => lesson.id === currentLessonId)) {
        open.add(module.id);
      }
    });
    if (open.size === 0 && defaultOpenFirst && modules[0]) open.add(modules[0].id);
    return open;
  };

  const [openIds, setOpenIds] = useState(buildInitialOpen);

  useEffect(() => {
    if (!currentLessonId) return;
    const containing = modules.find((module) =>
      module.lessons.some((lesson) => lesson.id === currentLessonId)
    );
    if (containing) {
      setOpenIds((previous) => {
        if (previous.has(containing.id)) return previous;
        const next = new Set(previous);
        next.add(containing.id);
        return next;
      });
    }
  }, [currentLessonId, modules]);

  const toggle = (moduleId) => {
    setOpenIds((previous) => {
      const next = new Set(previous);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  if (!modules.length) {
    return (
      <p className="lr-muted">No published modules are available for this course yet.</p>
    );
  }

  return (
    <div className="lr-modules">
      {modules.map((module, index) => {
        const isOpen = openIds.has(module.id);
        const percent = module.lessonCount > 0
          ? Math.round((module.completedLessons / module.lessonCount) * 100)
          : 0;

        return (
          <div className={'lr-module' + (isOpen ? ' is-open' : '')} key={module.id}>
            <button
              type="button"
              className="lr-module__toggle"
              aria-expanded={isOpen}
              aria-controls={'module-panel-' + module.id}
              onClick={() => toggle(module.id)}
            >
              <span className="lr-module__index">{String(index + 1).padStart(2, '0')}</span>
              <span className="lr-module__heading">
                <span className="lr-module__title">{module.title}</span>
                <span className="lr-module__meta">
                  {module.completedLessons} of {module.lessonCount} lessons complete
                </span>
              </span>
              <span className="lr-module__chevron" aria-hidden="true">
                <ChevronDown size={18} />
              </span>
            </button>

            {isOpen ? (
              <div className="lr-module__panel" id={'module-panel-' + module.id}>
                {module.description ? <p className="lr-module__description">{module.description}</p> : null}
                <div className="lr-module__progress">
                  <ProgressBar value={percent} size="sm" label={'Progress in ' + module.title} />
                </div>
                <ul className="lr-lessons">
                  {module.lessons.map((lesson) => {
                    const TypeIcon = TYPE_ICONS[lesson.contentType] || FileText;
                    const isCurrent = lesson.id === currentLessonId;
                    return (
                      <li key={lesson.id}>
                        <Link
                          className={'lr-lesson-link' + (isCurrent ? ' is-current' : '')}
                          to={'/learner/courses/' + courseId + '/learn/' + lesson.id}
                          aria-current={isCurrent ? 'page' : undefined}
                        >
                          <span className="lr-lesson-link__state" aria-hidden="true">
                            {lesson.isCompleted ? (
                              <CheckCircle2 size={17} className="lr-icon-success" />
                            ) : (
                              <Circle size={17} className="lr-icon-muted" />
                            )}
                          </span>
                          <span className="lr-lesson-link__title">{lesson.title}</span>
                          <span className="lr-lesson-link__type" aria-hidden="true">
                            <TypeIcon size={15} />
                          </span>
                          {lesson.estimatedMinutes ? (
                            <span className="lr-lesson-link__time">
                              <Clock3 size={13} /> {lesson.estimatedMinutes}m
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
