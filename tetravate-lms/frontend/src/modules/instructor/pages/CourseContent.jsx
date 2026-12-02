import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  FileText,
  Video,
  Link as LinkIcon,
  Presentation,
  Download,
  AlertCircle,
  FolderKanban,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { useCourseContent } from '../hooks/useCourseContent';
import {
  Card,
  Badge,
  Button,
  IconButton,
  Input,
  Select,
  Textarea,
  FormAlert,
  ConfirmDialog,
} from '../components/shared/ui';
import { ResourceFormModal } from '../components/courses/ResourceFormModal';

const RESOURCE_ICON_MAP = {
  PDF: FileText,
  PRESENTATION: Presentation,
  VIDEO: Video,
  EXTERNAL_URL: LinkIcon,
  DOWNLOADABLE: Download,
};

const RESOURCE_LABEL_MAP = {
  PDF: 'PDF Document',
  PRESENTATION: 'Presentation',
  VIDEO: 'Video',
  EXTERNAL_URL: 'External URL',
  DOWNLOADABLE: 'Downloadable',
};

const COURSE_STATUS_BADGE = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
};

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function CourseContent() {
  const { courseId: paramCourseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [coursesError, setCoursesError] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState(
    paramCourseId || searchParams.get('courseId') || ''
  );

  const { course, modules, setModules, loading, error, reload } = useCourseContent(selectedCourseId);
  const [feedback, setFeedback] = useState(null);
  const [busyKey, setBusyKey] = useState('');

  // Module creation & edit
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [editingModId, setEditingModId] = useState(null);
  const [editModTitle, setEditModTitle] = useState('');
  const [editModDesc, setEditModDesc] = useState('');

  // Lesson creation & edit
  const [addingLessonModId, setAddingLessonModId] = useState(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonDesc, setNewLessonDesc] = useState('');
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [editLessonTitle, setEditLessonTitle] = useState('');
  const [editLessonDesc, setEditLessonDesc] = useState('');

  // Resource modal & confirmation dialog
  const [resourceModal, setResourceModal] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  useEffect(() => {
    if (paramCourseId) {
      setSelectedCourseId(paramCourseId);
    }
  }, [paramCourseId]);

  const loadCourseList = useCallback(async () => {
    setCoursesError('');
    const res = await instructorApi.getCourses();
    if (res.success && res.data?.courses) {
      setCourses(res.data.courses);
      if (!selectedCourseId && res.data.courses.length > 0) {
        setSelectedCourseId(res.data.courses[0].id);
      }
    } else {
      setCoursesError(res.message || 'Failed to load assigned courses list.');
    }
  }, [selectedCourseId]);

  useEffect(() => {
    loadCourseList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCourseSelect = (id) => {
    setSelectedCourseId(id);
    setFeedback(null);
    setEditingModId(null);
    setAddingLessonModId(null);
    setEditingLessonId(null);
    if (!paramCourseId) {
      setSearchParams(id ? { courseId: id } : {});
    }
  };

  const totals = useMemo(() => {
    let lessonCount = 0;
    let resourceCount = 0;
    for (const mod of modules) {
      const lessons = mod.lessons || [];
      lessonCount += lessons.length;
      for (const les of lessons) {
        resourceCount += (les.resources || []).length;
      }
    }
    return {
      moduleCount: modules.length,
      lessonCount,
      resourceCount,
    };
  }, [modules]);

  // ─── Module Handlers ────────────────────────────────────────────────────────
  const handleCreateModule = async (e) => {
    e.preventDefault();
    if (!newModTitle.trim() || busyKey) return;
    setFeedback(null);
    setBusyKey('create-module');
    const res = await instructorApi.createModule(selectedCourseId, {
      title: newModTitle.trim(),
      description: newModDesc.trim(),
    });
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to create module' });
      return;
    }
    setNewModTitle('');
    setNewModDesc('');
    setFeedback({ variant: 'success', text: 'Module added to curriculum.' });
    reload();
  };

  const handleSaveModule = async (moduleId) => {
    if (!editModTitle.trim() || busyKey) return;
    setFeedback(null);
    setBusyKey(`save-mod-${moduleId}`);
    const res = await instructorApi.updateModule(moduleId, {
      title: editModTitle.trim(),
      description: editModDesc.trim(),
    });
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update module' });
      return;
    }
    setEditingModId(null);
    setFeedback({ variant: 'success', text: 'Module updated successfully.' });
    reload();
  };

  const handleReorderModule = async (moduleId, direction) => {
    if (busyKey) return;
    setFeedback(null);
    setBusyKey(`reorder-mod-${moduleId}`);
    const res = await instructorApi.reorderModule(moduleId, direction);
    setBusyKey('');
    if (res.success && res.data?.modules) {
      setModules(res.data.modules);
    } else if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to reorder module' });
    }
  };

  const handleToggleModulePublish = async (mod) => {
    if (busyKey) return;
    setFeedback(null);
    setBusyKey(`pub-mod-${mod.id}`);
    const res = await instructorApi.toggleModulePublish(mod.id, !mod.isPublished);
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update module visibility' });
      return;
    }
    setFeedback({
      variant: 'success',
      text: `Module "${mod.title}" is now ${!mod.isPublished ? 'Published' : 'Draft'}.`,
    });
    reload();
  };

  // ─── Lesson Handlers ────────────────────────────────────────────────────────
  const handleCreateLesson = async (e, moduleId) => {
    e.preventDefault();
    if (!newLessonTitle.trim() || busyKey) return;
    setFeedback(null);
    setBusyKey(`create-lesson-${moduleId}`);
    const res = await instructorApi.createLesson(moduleId, {
      title: newLessonTitle.trim(),
      description: newLessonDesc.trim(),
    });
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to create lesson' });
      return;
    }
    setAddingLessonModId(null);
    setNewLessonTitle('');
    setNewLessonDesc('');
    setFeedback({ variant: 'success', text: 'Lesson created successfully.' });
    reload();
  };

  const handleSaveLesson = async (lessonId) => {
    if (!editLessonTitle.trim() || busyKey) return;
    setFeedback(null);
    setBusyKey(`save-lesson-${lessonId}`);
    const res = await instructorApi.updateLesson(lessonId, {
      title: editLessonTitle.trim(),
      description: editLessonDesc.trim(),
    });
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update lesson' });
      return;
    }
    setEditingLessonId(null);
    setFeedback({ variant: 'success', text: 'Lesson updated successfully.' });
    reload();
  };

  const handleReorderLesson = async (lessonId, direction) => {
    if (busyKey) return;
    setFeedback(null);
    setBusyKey(`reorder-lesson-${lessonId}`);
    const res = await instructorApi.reorderLesson(lessonId, direction);
    setBusyKey('');
    if (res.success && res.data?.modules) {
      setModules(res.data.modules);
    } else if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to reorder lesson' });
    }
  };

  const handleToggleLessonPublish = async (lesson) => {
    if (busyKey) return;
    setFeedback(null);
    setBusyKey(`pub-lesson-${lesson.id}`);
    const res = await instructorApi.toggleLessonPublish(lesson.id, !lesson.isPublished);
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update lesson visibility' });
      return;
    }
    setFeedback({
      variant: 'success',
      text: `Lesson "${lesson.title}" is now ${!lesson.isPublished ? 'Published' : 'Draft'}.`,
    });
    reload();
  };

  // ─── Resource Handlers ──────────────────────────────────────────────────────
  const handleToggleResourcePublish = async (resource) => {
    if (busyKey) return;
    setFeedback(null);
    setBusyKey(`pub-res-${resource.id}`);
    const res = await instructorApi.updateResource(resource.id, {
      isPublished: !resource.isPublished,
    });
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Failed to update resource visibility' });
      return;
    }
    reload();
  };

  // ─── Shared Confirmed Delete Handler ────────────────────────────────────────
  const handleConfirmDelete = async () => {
    if (!confirmDialog) return;
    setFeedback(null);
    setBusyKey('confirm-delete');
    const res = await confirmDialog.onExecute();
    setBusyKey('');
    if (!res.success) {
      setFeedback({ variant: 'error', text: res.message || 'Delete operation failed' });
    } else {
      setFeedback({ variant: 'success', text: confirmDialog.successMessage });
      reload();
    }
    setConfirmDialog(null);
  };

  const courseStatusBadge = COURSE_STATUS_BADGE[course?.status] || COURSE_STATUS_BADGE.DRAFT;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Course Selector + Summary */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <label
              htmlFor="inst-course-selector"
              className="inst-label"
              style={{ marginBottom: '0.35rem' }}
            >
              Selected Course
            </label>
            <Select
              id="inst-course-selector"
              value={selectedCourseId}
              onChange={(e) => handleCourseSelect(e.target.value)}
            >
              <option value="">-- Select an assigned course --</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.status})
                </option>
              ))}
            </Select>
          </div>

          {course && (
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <Badge variant={courseStatusBadge.variant}>{courseStatusBadge.label}</Badge>
              <Badge variant="neutral">{totals.moduleCount} module{totals.moduleCount !== 1 ? 's' : ''}</Badge>
              <Badge variant="neutral">{totals.lessonCount} lesson{totals.lessonCount !== 1 ? 's' : ''}</Badge>
              <Badge variant="neutral">{totals.resourceCount} resource{totals.resourceCount !== 1 ? 's' : ''}</Badge>
              <Button as={Link} to={`/instructor/courses/${course.id}`} variant="secondary" size="sm">
                View Course Details
              </Button>
            </div>
          )}
        </div>

        {course?.description && (
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--color-border)' }}>
            {course.description}
          </p>
        )}

        {coursesError && (
          <div style={{ marginTop: '0.85rem' }}>
            <FormAlert variant="error">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span>{coursesError}</span>
                <Button variant="secondary" size="sm" onClick={loadCourseList}>
                  Retry
                </Button>
              </div>
            </FormAlert>
          </div>
        )}
      </Card>

      {/* Honest Storage Capability Notice */}
      <FormAlert variant="info">
        Learning resources store external <code>http://</code> / <code>https://</code> links and file metadata
        (PDF, Presentation, Video, External URL, Downloadable). Direct binary file upload storage is pending infrastructure setup.
      </FormAlert>

      {feedback && <FormAlert variant={feedback.variant}>{feedback.text}</FormAlert>}

      {!selectedCourseId && (
        <Card style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <FolderKanban size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.3rem' }}>
            No Course Selected
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Select an assigned course above to organize its modules, lessons, and learning resources.
          </p>
        </Card>
      )}

      {selectedCourseId && loading && (
        <Card aria-hidden="true">
          <div className="inst-skeleton" style={{ height: '20px', width: '40%', marginBottom: '0.75rem' }} />
          <div className="inst-skeleton" style={{ height: '14px', width: '75%', marginBottom: '0.45rem' }} />
          <div className="inst-skeleton" style={{ height: '14px', width: '55%' }} />
        </Card>
      )}

      {selectedCourseId && !loading && error && (
        <Card style={{ textAlign: 'center', padding: '2rem', borderColor: 'var(--color-error-soft)' }}>
          <AlertCircle size={26} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            Unable to Load Curriculum
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <Button variant="primary" onClick={reload}>
            <RefreshCw size={14} /> Retry
          </Button>
        </Card>
      )}

      {selectedCourseId && !loading && !error && (
        <>
          {/* Create Module Form */}
          <Card>
            <form onSubmit={handleCreateModule} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <h3 className="inst-card-title">Add New Module</h3>
              <div className="inst-modal-grid-2">
                <Input
                  type="text"
                  maxLength={255}
                  placeholder="Module title (required)"
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                  required
                />
                <Input
                  type="text"
                  placeholder="Module description (optional)"
                  value={newModDesc}
                  onChange={(e) => setNewModDesc(e.target.value)}
                />
              </div>
              <div>
                <Button type="submit" variant="primary" loading={busyKey === 'create-module'}>
                  <Plus size={15} /> Create Module
                </Button>
              </div>
            </form>
          </Card>

          {/* Modules List */}
          {modules.length === 0 ? (
            <Card style={{ textAlign: 'center', padding: '2.25rem 1.5rem' }}>
              <FolderKanban size={28} style={{ color: 'var(--color-text-muted)', marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
                No modules yet
              </div>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Create your first module above to start structuring course lessons and resources.
              </p>
            </Card>
          ) : (
            modules.map((mod, mIdx) => {
              const modLessons = mod.lessons || [];
              const modResourceCount = modLessons.reduce((acc, l) => acc + (l.resources || []).length, 0);

              return (
                <Card key={mod.id} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Module Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                    {editingModId === mod.id ? (
                      <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                        <Input
                          value={editModTitle}
                          onChange={(e) => setEditModTitle(e.target.value)}
                          placeholder="Module title"
                          maxLength={255}
                          required
                        />
                        <Textarea
                          rows={2}
                          value={editModDesc}
                          onChange={(e) => setEditModDesc(e.target.value)}
                          placeholder="Module description (optional)"
                        />
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <Button
                            variant="primary"
                            size="sm"
                            loading={busyKey === `save-mod-${mod.id}`}
                            onClick={() => handleSaveModule(mod.id)}
                          >
                            Save Module
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => setEditingModId(null)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span className="inst-mono-id">M{mIdx + 1}</span>
                          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                            {mod.title}
                          </h3>
                          <Badge variant={mod.isPublished ? 'success' : 'warning'}>
                            {mod.isPublished ? 'Published' : 'Draft'}
                          </Badge>
                          <Badge variant="neutral">
                            {modLessons.length} lesson{modLessons.length !== 1 ? 's' : ''}
                          </Badge>
                          {modResourceCount > 0 && (
                            <Badge variant="info">
                              {modResourceCount} resource{modResourceCount !== 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        {mod.description && (
                          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '0.3rem', lineHeight: 1.5 }}>
                            {mod.description}
                          </p>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <IconButton
                        onClick={() => handleReorderModule(mod.id, 'up')}
                        disabled={mIdx === 0 || Boolean(busyKey)}
                        title="Move module up"
                        aria-label={`Move ${mod.title} up`}
                      >
                        <ArrowUp size={15} />
                      </IconButton>
                      <IconButton
                        onClick={() => handleReorderModule(mod.id, 'down')}
                        disabled={mIdx === modules.length - 1 || Boolean(busyKey)}
                        title="Move module down"
                        aria-label={`Move ${mod.title} down`}
                      >
                        <ArrowDown size={15} />
                      </IconButton>
                      <IconButton
                        onClick={() => handleToggleModulePublish(mod)}
                        disabled={Boolean(busyKey)}
                        title={mod.isPublished ? 'Move module to Draft' : 'Publish module'}
                        aria-label={mod.isPublished ? `Unpublish ${mod.title}` : `Publish ${mod.title}`}
                      >
                        {mod.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                      </IconButton>
                      <IconButton
                        onClick={() => {
                          setEditingModId(mod.id);
                          setEditModTitle(mod.title);
                          setEditModDesc(mod.description || '');
                        }}
                        title="Edit module"
                        aria-label={`Edit ${mod.title}`}
                      >
                        <Edit2 size={15} />
                      </IconButton>
                      <IconButton
                        onClick={() =>
                          setConfirmDialog({
                            title: 'Delete Module',
                            message: `Delete module "${mod.title}"?`,
                            details:
                              modLessons.length > 0
                                ? `This module currently has ${modLessons.length} lesson(s). Existing safety rules require deleting lessons inside the module first.`
                                : 'This permanently removes the module from this course curriculum.',
                            confirmLabel: 'Delete Module',
                            onExecute: () => instructorApi.deleteModule(mod.id),
                            successMessage: `Module "${mod.title}" deleted.`,
                          })
                        }
                        title="Delete module"
                        aria-label={`Delete ${mod.title}`}
                        style={{ color: 'var(--color-error)' }}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>

                  {/* Lessons inside Module */}
                  <div className="inst-content-tree">
                    {modLessons.map((lesson, lIdx) => {
                      const lessonResources = lesson.resources || [];
                      return (
                        <div key={lesson.id} className="inst-lesson-box">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.65rem', flexWrap: 'wrap' }}>
                            {editingLessonId === lesson.id ? (
                              <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <Input
                                  value={editLessonTitle}
                                  onChange={(e) => setEditLessonTitle(e.target.value)}
                                  placeholder="Lesson title"
                                  maxLength={255}
                                  required
                                />
                                <Textarea
                                  rows={2}
                                  value={editLessonDesc}
                                  onChange={(e) => setEditLessonDesc(e.target.value)}
                                  placeholder="Lesson description (optional)"
                                />
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    loading={busyKey === `save-lesson-${lesson.id}`}
                                    onClick={() => handleSaveLesson(lesson.id)}
                                  >
                                    Save Lesson
                                  </Button>
                                  <Button variant="secondary" size="sm" onClick={() => setEditingLessonId(null)}>
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                  <span className="inst-mono-id">L{lIdx + 1}</span>
                                  <span style={{ fontWeight: 600, color: 'var(--color-text-primary)', fontSize: '14px' }}>
                                    {lesson.title}
                                  </span>
                                  <Badge variant={lesson.isPublished ? 'success' : 'warning'}>
                                    {lesson.isPublished ? 'Published' : 'Draft'}
                                  </Badge>
                                  <Badge variant="neutral">
                                    {lessonResources.length} resource{lessonResources.length !== 1 ? 's' : ''}
                                  </Badge>
                                </div>
                                {lesson.description && (
                                  <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '0.25rem', lineHeight: 1.45 }}>
                                    {lesson.description}
                                  </p>
                                )}
                              </div>
                            )}

                            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                              <IconButton
                                onClick={() => handleReorderLesson(lesson.id, 'up')}
                                disabled={lIdx === 0 || Boolean(busyKey)}
                                title="Move lesson up"
                                aria-label={`Move ${lesson.title} up`}
                              >
                                <ArrowUp size={14} />
                              </IconButton>
                              <IconButton
                                onClick={() => handleReorderLesson(lesson.id, 'down')}
                                disabled={lIdx === modLessons.length - 1 || Boolean(busyKey)}
                                title="Move lesson down"
                                aria-label={`Move ${lesson.title} down`}
                              >
                                <ArrowDown size={14} />
                              </IconButton>
                              <IconButton
                                onClick={() => handleToggleLessonPublish(lesson)}
                                disabled={Boolean(busyKey)}
                                title={lesson.isPublished ? 'Move lesson to Draft' : 'Publish lesson'}
                                aria-label={lesson.isPublished ? `Unpublish ${lesson.title}` : `Publish ${lesson.title}`}
                              >
                                {lesson.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                              </IconButton>
                              <IconButton
                                onClick={() => {
                                  setEditingLessonId(lesson.id);
                                  setEditLessonTitle(lesson.title);
                                  setEditLessonDesc(lesson.description || '');
                                }}
                                title="Edit lesson"
                                aria-label={`Edit ${lesson.title}`}
                              >
                                <Edit2 size={14} />
                              </IconButton>
                              <IconButton
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Delete Lesson',
                                    message: `Delete lesson "${lesson.title}"?`,
                                    details:
                                      lessonResources.length > 0
                                        ? `This lesson currently has ${lessonResources.length} resource(s). Delete its resources first before deleting the lesson.`
                                        : 'This permanently removes the lesson from this module.',
                                    confirmLabel: 'Delete Lesson',
                                    onExecute: () => instructorApi.deleteLesson(lesson.id),
                                    successMessage: `Lesson "${lesson.title}" deleted.`,
                                  })
                                }
                                title="Delete lesson"
                                aria-label={`Delete ${lesson.title}`}
                                style={{ color: 'var(--color-error)' }}
                              >
                                <Trash2 size={14} />
                              </IconButton>
                            </div>
                          </div>

                          {/* Resources inside Lesson */}
                          <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            {lessonResources.map((res) => {
                              const TypeIcon = RESOURCE_ICON_MAP[res.resourceType] || LinkIcon;
                              const typeLabel = RESOURCE_LABEL_MAP[res.resourceType] || res.resourceType;
                              const safeHref = isSafeHttpUrl(res.resourceUrl) ? res.resourceUrl : null;

                              return (
                                <div key={res.id} className="inst-resource-row">
                                  <div className="inst-resource-main">
                                    <TypeIcon size={14} style={{ color: 'var(--color-primary)', flexShrink: 0 }} aria-hidden="true" />
                                    {safeHref ? (
                                      <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          color: 'var(--color-primary)',
                                          fontWeight: 600,
                                          textDecoration: 'none',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.25rem',
                                          wordBreak: 'break-word',
                                        }}
                                      >
                                        <span>{res.title}</span>
                                        <ExternalLink size={12} aria-hidden="true" />
                                      </a>
                                    ) : (
                                      <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                        {res.title}
                                      </span>
                                    )}
                                    <Badge variant="neutral">{typeLabel}</Badge>
                                    {res.fileName && <span className="inst-mono-id">{res.fileName}</span>}
                                    {!res.isPublished && <Badge variant="warning">Hidden</Badge>}
                                  </div>

                                  <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
                                    <IconButton
                                      onClick={() => handleToggleResourcePublish(res)}
                                      disabled={Boolean(busyKey)}
                                      title={res.isPublished ? 'Hide from learners' : 'Make visible'}
                                      aria-label={res.isPublished ? `Hide ${res.title}` : `Show ${res.title}`}
                                    >
                                      {res.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
                                    </IconButton>
                                    <IconButton
                                      onClick={() =>
                                        setResourceModal({
                                          lessonId: lesson.id,
                                          lessonTitle: lesson.title,
                                          initialData: res,
                                        })
                                      }
                                      title="Edit resource"
                                      aria-label={`Edit ${res.title}`}
                                    >
                                      <Edit2 size={13} />
                                    </IconButton>
                                    <IconButton
                                      onClick={() =>
                                        setConfirmDialog({
                                          title: 'Delete Resource',
                                          message: `Delete learning resource "${res.title}"?`,
                                          details: 'Learners will no longer be able to access this resource from the lesson.',
                                          confirmLabel: 'Delete Resource',
                                          onExecute: () => instructorApi.deleteResource(res.id),
                                          successMessage: `Resource "${res.title}" deleted.`,
                                        })
                                      }
                                      title="Delete resource"
                                      aria-label={`Delete ${res.title}`}
                                      style={{ color: 'var(--color-error)' }}
                                    >
                                      <Trash2 size={13} />
                                    </IconButton>
                                  </div>
                                </div>
                              );
                            })}

                            <div>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() =>
                                  setResourceModal({
                                    lessonId: lesson.id,
                                    lessonTitle: lesson.title,
                                    initialData: null,
                                  })
                                }
                              >
                                <Plus size={13} /> Add Resource
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Add Lesson Form */}
                    {addingLessonModId === mod.id ? (
                      <form
                        onSubmit={(e) => handleCreateLesson(e, mod.id)}
                        style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-subtle)' }}
                      >
                        <div className="inst-modal-grid-2">
                          <Input
                            placeholder="Lesson title (required)"
                            maxLength={255}
                            value={newLessonTitle}
                            onChange={(e) => setNewLessonTitle(e.target.value)}
                            required
                          />
                          <Input
                            placeholder="Description (optional)"
                            value={newLessonDesc}
                            onChange={(e) => setNewLessonDesc(e.target.value)}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <Button type="submit" variant="primary" size="sm" loading={busyKey === `create-lesson-${mod.id}`}>
                            Save Lesson
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => setAddingLessonModId(null)}>
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setAddingLessonModId(mod.id);
                            setNewLessonTitle('');
                            setNewLessonDesc('');
                          }}
                        >
                          <Plus size={14} /> Add Lesson
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </>
      )}

      {resourceModal && (
        <ResourceFormModal
          lessonTitle={resourceModal.lessonTitle}
          initialData={resourceModal.initialData}
          onClose={() => setResourceModal(null)}
          onSave={async (payload) => {
            const isEdit = Boolean(resourceModal.initialData?.id);
            const res = isEdit
              ? await instructorApi.updateResource(resourceModal.initialData.id, payload)
              : await instructorApi.createResource(resourceModal.lessonId, payload);
            if (res.success) {
              setFeedback({
                variant: 'success',
                text: isEdit ? 'Learning resource updated.' : 'Learning resource added to lesson.',
              });
              reload();
            }
            return res;
          }}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          details={confirmDialog.details}
          confirmLabel={confirmDialog.confirmLabel}
          variant="destructive"
          loading={busyKey === 'confirm-delete'}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmDialog(null)}
        />
      )}
    </div>
  );
}
