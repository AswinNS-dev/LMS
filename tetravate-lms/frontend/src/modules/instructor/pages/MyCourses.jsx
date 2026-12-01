import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Search,
  Users,
  Calendar,
  AlertCircle,
  RefreshCw,
  FolderKanban,
  ArrowRight,
  Edit2,
  Eye,
  EyeOff,
  Archive,
  Layers,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useInstructorCourses } from '../hooks/useInstructorCourses';
import {
  Card,
  Badge,
  Button,
  IconButton,
  Input,
  Select,
  FormAlert,
  ConfirmDialog,
} from '../components/shared/ui';
import { CourseFormModal } from '../components/courses/CourseFormModal';

const STATUS_BADGE = {
  PUBLISHED: { label: 'Published', variant: 'success' },
  DRAFT: { label: 'Draft', variant: 'warning' },
  ARCHIVED: { label: 'Archived', variant: 'neutral' },
};

function CourseThumbnail({ course }) {
  const [imgError, setImgError] = useState(false);

  if (course.thumbnailUrl && !imgError) {
    return (
      <div className="inst-course-thumb">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div className="inst-course-thumb">
      <div className="inst-course-thumb-fallback">
        <div>
          {course.courseCode && (
            <div className="inst-mono-id" style={{ color: 'var(--color-primary)', marginBottom: '0.2rem' }}>
              {course.courseCode}
            </div>
          )}
          <div style={{ fontSize: '12px', fontWeight: 600 }}>
            {course.category || 'General'}
          </div>
        </div>
        <BookOpen size={24} style={{ opacity: 0.7 }} aria-hidden="true" />
      </div>
    </div>
  );
}

export function MyCourses() {
  const {
    courses,
    paginatedCourses,
    summary,
    loading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    category,
    setCategory,
    sort,
    setSort,
    page,
    setPage,
    totalPages,
    clearFilters,
    refetch,
    updateCourse,
    updateCourseStatus,
  } = useInstructorCourses();

  const [editingCourse, setEditingCourse] = useState(null);
  const [statusDialog, setStatusDialog] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const hasFilters =
    Boolean(search.trim()) ||
    status !== 'ALL' ||
    category !== 'ALL' ||
    sort !== 'updated_desc';

  const handleConfirmStatusChange = async () => {
    if (!statusDialog) return;
    setActionLoading(true);
    setFeedback(null);
    const res = await updateCourseStatus(statusDialog.course.id, statusDialog.nextStatus);
    setActionLoading(false);
    if (!res?.success) {
      setFeedback({ variant: 'error', text: res?.message || 'Failed to update course status.' });
    } else {
      setFeedback({
        variant: 'success',
        text: `"${statusDialog.course.title}" is now ${STATUS_BADGE[statusDialog.nextStatus]?.label || statusDialog.nextStatus}.`,
      });
    }
    setStatusDialog(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Overview Summary Strip */}
      <div className="inst-course-summary-grid">
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Total Assigned
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.25rem' }}>
            {summary.total}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Published
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.25rem' }}>
            {summary.published}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Draft
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-warning)', marginTop: '0.25rem' }}>
            {summary.draft}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Archived
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            {summary.archived}
          </div>
        </Card>
        <Card compact>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
            Active Learners
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)', marginTop: '0.25rem' }}>
            {summary.activeLearners ?? 0}
          </div>
        </Card>
      </div>

      {/* Search, Filter & Sort Controls */}
      <Card>
        <div className="inst-filter-bar">
          <div className="inst-search-wrap">
            <Search size={16} className="inst-search-icon" aria-hidden="true" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses by title..."
              aria-label="Search courses by title"
              className="inst-search-input"
            />
          </div>

          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            style={{ width: 'auto', minWidth: '140px' }}
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </Select>

          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            style={{ width: 'auto', minWidth: '150px' }}
          >
            <option value="ALL">All Categories</option>
            {(summary.categories || []).map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </Select>

          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort courses"
            style={{ width: 'auto', minWidth: '165px' }}
          >
            <option value="updated_desc">Recently Updated</option>
            <option value="newest">Newest Created</option>
            <option value="title_asc">Title (A–Z)</option>
            <option value="learners_desc">Most Active Learners</option>
          </Select>

          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              <X size={14} /> Clear
            </Button>
          )}
        </div>
      </Card>

      {feedback && (
        <FormAlert variant={feedback.variant}>{feedback.text}</FormAlert>
      )}

      {/* Error State */}
      {error && (
        <Card style={{ textAlign: 'center', padding: '2rem', borderColor: 'var(--color-error-soft)' }}>
          <AlertCircle size={28} style={{ color: 'var(--color-error)', marginBottom: '0.5rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            Unable to Load Assigned Courses
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{error}</p>
          <Button variant="primary" onClick={refetch}>
            <RefreshCw size={14} /> Retry
          </Button>
        </Card>
      )}

      {/* Loading Skeletons */}
      {!error && loading && (
        <div className="inst-course-grid">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="inst-course-card" aria-hidden="true">
              <div className="inst-skeleton" style={{ height: '128px', borderRadius: 0 }} />
              <div className="inst-course-body">
                <div>
                  <div className="inst-skeleton" style={{ height: '18px', width: '70%', marginBottom: '0.5rem' }} />
                  <div className="inst-skeleton" style={{ height: '13px', width: '90%', marginBottom: '0.35rem' }} />
                  <div className="inst-skeleton" style={{ height: '13px', width: '60%' }} />
                </div>
                <div className="inst-skeleton" style={{ height: '34px', width: '100%' }} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Empty / No-Results State */}
      {!error && !loading && courses.length === 0 && (
        <Card style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <BookOpen size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem' }} />
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasFilters ? 'No courses match your filters' : 'No courses assigned yet'}
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            {hasFilters
              ? 'Try adjusting your search term, status, category, or sort option.'
              : 'Courses assigned to your instructor account by your organization will appear here.'}
          </p>
          {hasFilters && (
            <Button variant="secondary" onClick={clearFilters}>
              Reset Filters
            </Button>
          )}
        </Card>
      )}

      {/* Course Grid */}
      {!error && !loading && paginatedCourses.length > 0 && (
        <>
          <div className="inst-course-grid">
            {paginatedCourses.map((course) => {
              const badge = STATUS_BADGE[course.status] || STATUS_BADGE.DRAFT;
              return (
                <Card key={course.id} interactive className="inst-course-card">
                  <CourseThumbnail course={course} />

                  <div className="inst-course-body">
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <Badge variant="info">{course.category || 'General'}</Badge>
                          {course.level && <Badge variant="neutral">{course.level}</Badge>}
                        </div>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>

                      <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '16px', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--color-text-primary)' }}>
                        {course.title}
                      </h3>
                      <p className="inst-course-desc">
                        {course.description || 'No course summary provided yet.'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      <div className="inst-course-meta-row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Users size={13} aria-hidden="true" />
                          {course.enrolledCount} active learner{course.enrolledCount !== 1 ? 's' : ''}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Layers size={13} aria-hidden="true" />
                          {course.moduleCount ?? 0} module{(course.moduleCount ?? 0) !== 1 ? 's' : ''}
                        </span>
                        <span
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          title={`Created: ${new Date(course.createdAt).toLocaleDateString()}`}
                        >
                          <Calendar size={13} aria-hidden="true" />
                          Updated {new Date(course.updatedAt || course.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="inst-course-actions">
                        <Button
                          as={Link}
                          to={`/instructor/courses/${course.id}`}
                          variant="primary"
                          size="sm"
                          style={{ flex: '1 1 120px' }}
                        >
                          View Course <ArrowRight size={14} />
                        </Button>

                        <Button
                          as={Link}
                          to={`/instructor/courses/${course.id}/content`}
                          variant="secondary"
                          size="sm"
                          title="Manage Course Content"
                          aria-label={`Manage content for ${course.title}`}
                        >
                          <FolderKanban size={14} /> Content
                        </Button>

                        <IconButton
                          onClick={() => setEditingCourse(course)}
                          title="Edit course details"
                          aria-label={`Edit ${course.title}`}
                        >
                          <Edit2 size={15} />
                        </IconButton>

                        {course.status !== 'PUBLISHED' ? (
                          <IconButton
                            onClick={() =>
                              setStatusDialog({
                                course,
                                nextStatus: 'PUBLISHED',
                                title: 'Publish Course',
                                message: `Publish "${course.title}"?`,
                                details: 'Published courses become visible to eligible learners in your organization.',
                                confirmLabel: 'Publish Course',
                                variant: 'primary',
                              })
                            }
                            title="Publish course"
                            aria-label={`Publish ${course.title}`}
                          >
                            <Eye size={15} />
                          </IconButton>
                        ) : (
                          <IconButton
                            onClick={() =>
                              setStatusDialog({
                                course,
                                nextStatus: 'DRAFT',
                                title: 'Return Course to Draft',
                                message: `Move "${course.title}" back to Draft?`,
                                details: 'Returning a course to Draft hides it from new catalog discovery until republished.',
                                confirmLabel: 'Move to Draft',
                                variant: 'secondary',
                              })
                            }
                            title="Unpublish / return to draft"
                            aria-label={`Unpublish ${course.title}`}
                          >
                            <EyeOff size={15} />
                          </IconButton>
                        )}

                        {course.status !== 'ARCHIVED' && (
                          <IconButton
                            onClick={() =>
                              setStatusDialog({
                                course,
                                nextStatus: 'ARCHIVED',
                                title: 'Archive Course',
                                message: `Archive "${course.title}"?`,
                                details: 'Archived courses preserve existing enrollments and history while removing the course from active teaching.',
                                confirmLabel: 'Archive Course',
                                variant: 'destructive',
                              })
                            }
                            title="Archive course"
                            aria-label={`Archive ${course.title}`}
                            style={{ color: 'var(--color-error)' }}
                          >
                            <Archive size={15} />
                          </IconButton>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <span style={{ fontSize: '12.5px', color: 'var(--color-text-muted)' }}>
                Showing page {page} of {totalPages} ({courses.length} course{courses.length !== 1 ? 's' : ''})
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {editingCourse && (
        <CourseFormModal
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onSave={async (payload) => {
            const res = await updateCourse(editingCourse.id, payload);
            if (res?.success) {
              setFeedback({ variant: 'success', text: `Updated details for "${payload.title}".` });
            }
            return res;
          }}
        />
      )}

      {statusDialog && (
        <ConfirmDialog
          title={statusDialog.title}
          message={statusDialog.message}
          details={statusDialog.details}
          confirmLabel={statusDialog.confirmLabel}
          variant={statusDialog.variant}
          loading={actionLoading}
          onConfirm={handleConfirmStatusChange}
          onCancel={() => setStatusDialog(null)}
        />
      )}
    </div>
  );
}
