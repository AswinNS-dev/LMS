import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { CourseList } from '../components/CourseList';
import { useCourses } from '../hooks/useCourses';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/api';

export function CoursesPage() {
  const { courses, loading, error, refetch } = useCourses();
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Software Engineering');
  const [duration, setDuration] = useState('4 Weeks');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canCreateCourse =
    user && ['PLATFORM_ADMIN', 'ORG_ADMIN', 'INSTRUCTOR'].includes(user.role);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const res = await apiService.createCourse({
      title,
      description,
      category,
      duration,
      status: 'PUBLISHED',
    });

    setSubmitting(false);
    if (res.success) {
      setTitle('');
      setDescription('');
      setShowForm(false);
      refetch();
    } else {
      setFormError(res.message || 'Failed to create course');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.875rem', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: '0.25rem' }}>
            Course Catalog
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Browse and manage courses scoped to your organization.
          </p>
        </div>

        {canCreateCourse && (
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
            <Plus size={16} />
            {showForm ? 'Cancel' : 'New Course'}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Create New Course</h3>
          {formError && (
            <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>{formError}</p>
          )}
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Course Title</label>
              <input
                className="form-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. PostgreSQL Fundamentals"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                className="form-input"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input
              className="form-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of what learners will master"
            />
          </div>
          <div className="form-group" style={{ maxWidth: '240px' }}>
            <label className="form-label">Duration</label>
            <input
              className="form-input"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Creating...' : 'Create Course'}
          </button>
        </form>
      )}

      <CourseList courses={courses} loading={loading} error={error} onRefresh={refetch} />
    </div>
  );
}
