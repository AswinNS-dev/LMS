import React, { useEffect, useState } from 'react';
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
  Info,
  FolderKanban,
} from 'lucide-react';
import { instructorApi } from '../services/instructorApi';
import { useCourseContent } from '../hooks/useCourseContent';

const RESOURCE_TYPES = [
  { value: 'PDF', label: 'PDF Document', icon: FileText },
  { value: 'PRESENTATION', label: 'Presentation', icon: Presentation },
  { value: 'VIDEO', label: 'Video', icon: Video },
  { value: 'EXTERNAL_URL', label: 'External URL', icon: LinkIcon },
  { value: 'DOWNLOADABLE', label: 'Downloadable Resource', icon: Download },
];

const inputStyle = {
  width: '100%',
  padding: '0.5rem 0.75rem',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-bg-surface)',
  color: 'var(--color-text-primary)',
  fontSize: '13.5px',
};

export function CourseContent() {
  const { courseId: paramCourseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(
    paramCourseId || searchParams.get('courseId') || ''
  );

  const { course, modules, setModules, loading, error, reload } = useCourseContent(selectedCourseId);
  const [actionError, setActionError] = useState('');

  // Module creation / edit
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [editingModId, setEditingModId] = useState(null);
  const [editModTitle, setEditModTitle] = useState('');
  const [editModDesc, setEditModDesc] = useState('');

  // Lesson creation / edit
  const [addingLessonModId, setAddingLessonModId] = useState(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonDesc, setNewLessonDesc] = useState('');
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [editLessonTitle, setEditLessonTitle] = useState('');
  const [editLessonDesc, setEditLessonDesc] = useState('');

  // Resource creation
  const [addingResLessonId, setAddingResLessonId] = useState(null);
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState('EXTERNAL_URL');
  const [resUrl, setResUrl] = useState('');
  const [resFileName, setResFileName] = useState('');

  useEffect(() => {
    if (paramCourseId) {
      setSelectedCourseId(paramCourseId);
    }
  }, [paramCourseId]);

  useEffect(() => {
    instructorApi.getCourses().then((res) => {
      if (res.success && res.data?.courses) {
        setCourses(res.data.courses);
        if (!selectedCourseId && res.data.courses.length > 0) {
          setSelectedCourseId(res.data.courses[0].id);
        }
      }
    });
  }, []);

  const handleCourseSelect = (id) => {
    setSelectedCourseId(id);
    if (!paramCourseId) {
      setSearchParams(id ? { courseId: id } : {});
    }
  };

  // ─── Module Handlers ────────────────────────────────────────────────────────
  const handleCreateModule = async (e) => {
    e.preventDefault();
    setActionError('');
    const res = await instructorApi.createModule(selectedCourseId, {
      title: newModTitle,
      description: newModDesc,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to create module');
      return;
    }
    setNewModTitle('');
    setNewModDesc('');
    reload();
  };

  const handleSaveModule = async (moduleId) => {
    setActionError('');
    const res = await instructorApi.updateModule(moduleId, {
      title: editModTitle,
      description: editModDesc,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to update module');
      return;
    }
    setEditingModId(null);
    reload();
  };

  const handleDeleteModule = async (moduleId) => {
    setActionError('');
    const res = await instructorApi.deleteModule(moduleId);
    if (!res.success) {
      setActionError(res.message || 'Cannot delete module');
      return;
    }
    reload();
  };

  const handleReorderModule = async (moduleId, direction) => {
    setActionError('');
    const res = await instructorApi.reorderModule(moduleId, direction);
    if (res.success && res.data?.modules) {
      setModules(res.data.modules);
    } else if (!res.success) {
      setActionError(res.message || 'Failed to reorder module');
    }
  };

  const handleToggleModulePublish = async (mod) => {
    setActionError('');
    const res = await instructorApi.toggleModulePublish(mod.id, !mod.isPublished);
    if (!res.success) {
      setActionError(res.message || 'Failed to update module status');
      return;
    }
    reload();
  };

  // ─── Lesson Handlers ────────────────────────────────────────────────────────
  const handleCreateLesson = async (e, moduleId) => {
    e.preventDefault();
    setActionError('');
    const res = await instructorApi.createLesson(moduleId, {
      title: newLessonTitle,
      description: newLessonDesc,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to create lesson');
      return;
    }
    setAddingLessonModId(null);
    setNewLessonTitle('');
    setNewLessonDesc('');
    reload();
  };

  const handleSaveLesson = async (lessonId) => {
    setActionError('');
    const res = await instructorApi.updateLesson(lessonId, {
      title: editLessonTitle,
      description: editLessonDesc,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to update lesson');
      return;
    }
    setEditingLessonId(null);
    reload();
  };

  const handleDeleteLesson = async (lessonId) => {
    setActionError('');
    const res = await instructorApi.deleteLesson(lessonId);
    if (!res.success) {
      setActionError(res.message || 'Cannot delete lesson');
      return;
    }
    reload();
  };

  const handleReorderLesson = async (lessonId, direction) => {
    setActionError('');
    const res = await instructorApi.reorderLesson(lessonId, direction);
    if (res.success && res.data?.modules) {
      setModules(res.data.modules);
    } else if (!res.success) {
      setActionError(res.message || 'Failed to reorder lesson');
    }
  };

  const handleToggleLessonPublish = async (lesson) => {
    setActionError('');
    const res = await instructorApi.toggleLessonPublish(lesson.id, !lesson.isPublished);
    if (!res.success) {
      setActionError(res.message || 'Failed to update lesson status');
      return;
    }
    reload();
  };

  // ─── Resource Handlers ──────────────────────────────────────────────────────
  const handleCreateResource = async (e, lessonId) => {
    e.preventDefault();
    setActionError('');
    const res = await instructorApi.createResource(lessonId, {
      title: resTitle,
      resourceType: resType,
      resourceUrl: resUrl,
      fileName: resFileName || undefined,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to add learning resource');
      return;
    }
    setAddingResLessonId(null);
    setResTitle('');
    setResUrl('');
    setResFileName('');
    reload();
  };

  const handleToggleResourcePublish = async (resource) => {
    setActionError('');
    const res = await instructorApi.updateResource(resource.id, {
      isPublished: !resource.isPublished,
    });
    if (!res.success) {
      setActionError(res.message || 'Failed to update resource');
      return;
    }
    reload();
  };

  const handleDeleteResource = async (resourceId) => {
    setActionError('');
    const res = await instructorApi.deleteResource(resourceId);
    if (!res.success) {
      setActionError(res.message || 'Failed to delete resource');
      return;
    }
    reload();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Course Selector + Info Banner */}
      <div className="inst-card" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ flex: '1 1 260px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '0.35rem' }}>
            Selected Course
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => handleCourseSelect(e.target.value)}
            style={inputStyle}
          >
            <option value="">-- Select an assigned course --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.status})
              </option>
            ))}
          </select>
        </div>

        {course && (
          <Link to={`/instructor/courses/${course.id}`} className="inst-btn-secondary">
            View Course Details
          </Link>
        )}
      </div>

      {/* Pending File Storage Notice */}
      <div
        className="inst-card"
        style={{
          background: 'var(--color-primary-soft)',
          borderColor: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.85rem 1.1rem',
        }}
      >
        <Info size={18} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
        <span style={{ fontSize: '13px', color: 'var(--color-text-body)' }}>
          Learning resources support external URLs (`http://` / `https://`) and upload-ready file metadata.
          Direct binary file upload storage is pending infrastructure setup.
        </span>
      </div>

      {actionError && (
        <div
          className="inst-card"
          style={{
            background: 'var(--color-error-soft)',
            borderColor: 'var(--color-error)',
            color: 'var(--color-error)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.85rem 1rem',
          }}
        >
          <AlertCircle size={16} />
          <span style={{ fontSize: '13.5px', fontWeight: 500 }}>{actionError}</span>
        </div>
      )}

      {!selectedCourseId && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <FolderKanban size={30} style={{ color: 'var(--color-text-muted)', marginBottom: '0.6rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>No Course Selected</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Select an assigned course above to manage its modules, lessons, and resources.
          </p>
        </div>
      )}

      {selectedCourseId && loading && (
        <div className="inst-card" style={{ height: '180px', opacity: 0.65 }} />
      )}

      {selectedCourseId && !loading && error && (
        <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
          <AlertCircle size={24} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>Unable to Load Curriculum</div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <button type="button" className="inst-btn-primary" onClick={reload}>Retry</button>
        </div>
      )}

      {selectedCourseId && !loading && !error && (
        <>
          {/* Create Module Form */}
          <form onSubmit={handleCreateModule} className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 className="inst-card-title">Add New Module</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <input
                type="text"
                placeholder="Module title (required)"
                value={newModTitle}
                onChange={(e) => setNewModTitle(e.target.value)}
                required
                style={inputStyle}
              />
              <input
                type="text"
                placeholder="Module description (optional)"
                value={newModDesc}
                onChange={(e) => setNewModDesc(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <button type="submit" className="inst-btn-primary">
                <Plus size={15} /> Create Module
              </button>
            </div>
          </form>

          {/* Modules List */}
          {modules.length === 0 ? (
            <div className="inst-card" style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>No modules yet</div>
              <p style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
                Create your first module above to start building the course curriculum.
              </p>
            </div>
          ) : (
            modules.map((mod, mIdx) => (
              <div key={mod.id} className="inst-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Module Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  {editingModId === mod.id ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <input value={editModTitle} onChange={(e) => setEditModTitle(e.target.value)} style={inputStyle} />
                      <input value={editModDesc} onChange={(e) => setEditModDesc(e.target.value)} style={inputStyle} placeholder="Description" />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="inst-btn-primary" onClick={() => handleSaveModule(mod.id)}>Save</button>
                        <button type="button" className="inst-btn-secondary" onClick={() => setEditingModId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span className="inst-mono-id">M{mIdx + 1}</span>
                        <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '17px', fontWeight: 700 }}>{mod.title}</h3>
                        <span className={`inst-badge ${mod.isPublished ? 'inst-badge-success' : 'inst-badge-warning'}`}>
                          {mod.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      {mod.description && (
                        <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{mod.description}</p>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button type="button" className="inst-icon-btn" onClick={() => handleReorderModule(mod.id, 'up')} disabled={mIdx === 0} title="Move module up"><ArrowUp size={15} /></button>
                    <button type="button" className="inst-icon-btn" onClick={() => handleReorderModule(mod.id, 'down')} disabled={mIdx === modules.length - 1} title="Move module down"><ArrowDown size={15} /></button>
                    <button type="button" className="inst-icon-btn" onClick={() => handleToggleModulePublish(mod)} title={mod.isPublished ? 'Unpublish' : 'Publish'}>
                      {mod.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      className="inst-icon-btn"
                      onClick={() => {
                        setEditingModId(mod.id);
                        setEditModTitle(mod.title);
                        setEditModDesc(mod.description || '');
                      }}
                      title="Edit module"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button type="button" className="inst-icon-btn" onClick={() => handleDeleteModule(mod.id)} title="Delete module" style={{ color: 'var(--color-error)' }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Lessons inside Module */}
                <div style={{ paddingLeft: '1rem', borderLeft: '2px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {(mod.lessons || []).map((lesson, lIdx) => (
                    <div key={lesson.id} style={{ background: 'var(--color-bg-subtle)', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '0.9rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {editingLessonId === lesson.id ? (
                          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <input value={editLessonTitle} onChange={(e) => setEditLessonTitle(e.target.value)} style={inputStyle} />
                            <input value={editLessonDesc} onChange={(e) => setEditLessonDesc(e.target.value)} style={inputStyle} placeholder="Description" />
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button type="button" className="inst-btn-primary" onClick={() => handleSaveLesson(lesson.id)}>Save</button>
                              <button type="button" className="inst-btn-secondary" onClick={() => setEditingLessonId(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span className="inst-mono-id">L{lIdx + 1}</span>
                              <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{lesson.title}</span>
                              <span className={`inst-badge ${lesson.isPublished ? 'inst-badge-success' : 'inst-badge-warning'}`}>
                                {lesson.isPublished ? 'Published' : 'Draft'}
                              </span>
                            </div>
                            {lesson.description && (
                              <p style={{ fontSize: '12.5px', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>{lesson.description}</p>
                            )}
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: '0.3rem' }}>
                          <button type="button" className="inst-icon-btn" onClick={() => handleReorderLesson(lesson.id, 'up')} disabled={lIdx === 0} title="Move lesson up"><ArrowUp size={14} /></button>
                          <button type="button" className="inst-icon-btn" onClick={() => handleReorderLesson(lesson.id, 'down')} disabled={lIdx === mod.lessons.length - 1} title="Move lesson down"><ArrowDown size={14} /></button>
                          <button type="button" className="inst-icon-btn" onClick={() => handleToggleLessonPublish(lesson)} title={lesson.isPublished ? 'Unpublish' : 'Publish'}>
                            {lesson.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            type="button"
                            className="inst-icon-btn"
                            onClick={() => {
                              setEditingLessonId(lesson.id);
                              setEditLessonTitle(lesson.title);
                              setEditLessonDesc(lesson.description || '');
                            }}
                            title="Edit lesson"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button type="button" className="inst-icon-btn" onClick={() => handleDeleteLesson(lesson.id)} title="Delete lesson" style={{ color: 'var(--color-error)' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Resources inside Lesson */}
                      <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                        {(lesson.resources || []).map((res) => {
                          const TypeIcon = RESOURCE_TYPES.find((t) => t.value === res.resourceType)?.icon || LinkIcon;
                          return (
                            <div
                              key={res.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                padding: '0.45rem 0.65rem',
                                borderRadius: '6px',
                                background: 'var(--color-bg-surface)',
                                border: '1px solid var(--color-border)',
                                fontSize: '12.5px',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                                <TypeIcon size={14} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                                <a href={res.resourceUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>
                                  {res.title}
                                </a>
                                <span className="inst-mono-id">{res.resourceType}</span>
                                {!res.isPublished && <span className="inst-badge inst-badge-warning">Hidden</span>}
                              </div>
                              <div style={{ display: 'flex', gap: '0.3rem' }}>
                                <button type="button" className="inst-icon-btn" onClick={() => handleToggleResourcePublish(res)} title={res.isPublished ? 'Unpublish' : 'Publish'}>
                                  {res.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
                                </button>
                                <button type="button" className="inst-icon-btn" onClick={() => handleDeleteResource(res.id)} title="Delete resource" style={{ color: 'var(--color-error)' }}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })}

                        {addingResLessonId === lesson.id ? (
                          <form onSubmit={(e) => handleCreateResource(e, lesson.id)} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.5rem', marginTop: '0.35rem' }}>
                            <input placeholder="Resource title" value={resTitle} onChange={(e) => setResTitle(e.target.value)} required style={inputStyle} />
                            <select value={resType} onChange={(e) => setResType(e.target.value)} style={inputStyle}>
                              {RESOURCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                            <input placeholder="https://..." value={resUrl} onChange={(e) => setResUrl(e.target.value)} required style={inputStyle} />
                            <input placeholder="File name (optional)" value={resFileName} onChange={(e) => setResFileName(e.target.value)} style={inputStyle} />
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <button type="submit" className="inst-btn-primary">Add</button>
                              <button type="button" className="inst-btn-secondary" onClick={() => setAddingResLessonId(null)}>Cancel</button>
                            </div>
                          </form>
                        ) : (
                          <div>
                            <button
                              type="button"
                              className="inst-btn-secondary"
                              style={{ padding: '0.3rem 0.65rem', fontSize: '12px' }}
                              onClick={() => setAddingResLessonId(lesson.id)}
                            >
                              <Plus size={13} /> Add Resource
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Add Lesson Form */}
                  {addingLessonModId === mod.id ? (
                    <form onSubmit={(e) => handleCreateLesson(e, mod.id)} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <input placeholder="Lesson title (required)" value={newLessonTitle} onChange={(e) => setNewLessonTitle(e.target.value)} required style={{ ...inputStyle, flex: '1 1 180px' }} />
                      <input placeholder="Description (optional)" value={newLessonDesc} onChange={(e) => setNewLessonDesc(e.target.value)} style={{ ...inputStyle, flex: '1 1 200px' }} />
                      <button type="submit" className="inst-btn-primary">Save Lesson</button>
                      <button type="button" className="inst-btn-secondary" onClick={() => setAddingLessonModId(null)}>Cancel</button>
                    </form>
                  ) : (
                    <div>
                      <button
                        type="button"
                        className="inst-btn-secondary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '12.5px' }}
                        onClick={() => setAddingLessonModId(mod.id)}
                      >
                        <Plus size={14} /> Add Lesson
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
