import React, { useState, useMemo } from 'react';
import { Modal } from '../common/Modal';
import { BookOpen, Search, Check, AlertTriangle, Layers, Clock } from 'lucide-react';
import { getInitials } from '../../utils/formatters';

export const AssignCourseModal = ({
  isOpen,
  onClose,
  instructor,
  courses = [],
  onAssign,
}) => {
  const [selectedCourseCode, setSelectedCourseCode] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Categories list
  const categories = useMemo(() => {
    const set = new Set();
    courses.forEach(c => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [courses]);

  // Filter eligible courses
  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const matchSearch =
        !search.trim() ||
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        c.title.toLowerCase().includes(search.toLowerCase());
      const matchCat = categoryFilter === 'ALL' || c.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [courses, search, categoryFilter]);

  if (!instructor) return null;

  const currentCourses = instructor.courses || instructor.assignedCourses || [];
  const currentWorkload = instructor.workload ?? 20;
  const projectedWorkload = Math.min(100, currentWorkload + 15);
  const isHighWorkload = projectedWorkload > 85;

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (!selectedCourseCode) return;
    onAssign(instructor.id, selectedCourseCode);
    onClose();
    setSelectedCourseCode('');
    setSearch('');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign Course Module`}
      subtitle={`Allocate curriculum responsibility for ${instructor.name}`}
      maxWidth="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedCourseCode}
            className="btn-primary h-9 px-4 rounded-xl text-[12.5px] disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen style={{ width: '14px', height: '14px', color: '#FFFFFF' }} />
            <span>Confirm Course Assignment</span>
          </button>
        </>
      }
    >
      <div className="space-y-4 text-left">
        {/* Instructor Workload Projection Banner */}
        <div
          className="p-3.5 rounded-xl border flex items-center justify-between gap-3 text-[12.5px]"
          style={{
            backgroundColor: 'var(--color-bg-subtle)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-lg font-display font-bold text-white text-[12px] flex items-center justify-center shrink-0"
              style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' }}
            >
              {instructor.avatarText || getInitials(instructor.name)}
            </div>
            <div>
              <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                {instructor.name}
              </p>
              <p className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
                {instructor.dept} • {currentCourses.length} Assigned Courses
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-[11.5px]" style={{ color: 'var(--color-text-muted)' }}>
              Workload Impact:
            </p>
            <p className="font-mono font-bold text-[13px]">
              <span style={{ color: 'var(--color-text-body)' }}>{currentWorkload}%</span>
              {' → '}
              <span style={{ color: isHighWorkload ? 'var(--color-warning)' : 'var(--color-primary)' }}>
                {projectedWorkload}%
              </span>
            </p>
          </div>
        </div>

        {isHighWorkload && (
          <div
            className="p-2.5 rounded-xl border flex items-center gap-2 text-[12px]"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.08)',
              borderColor: 'rgba(245, 158, 11, 0.25)',
              color: '#D97706',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Workload Alert: Assigning this course will push instructor capacity to {projectedWorkload}%.
            </span>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search eligible courses..."
              className="input-field pl-8 h-9 text-[12.5px]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field h-9 text-[12px] cursor-pointer"
            style={{ width: 'auto', minWidth: '130px' }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Courses Selection List */}
        <div
          className="max-h-60 overflow-y-auto space-y-2 pr-1"
          style={{ minHeight: '160px' }}
        >
          {filteredCourses.length === 0 ? (
            <div className="p-6 text-center text-[12.5px]" style={{ color: 'var(--color-text-muted)' }}>
              No courses match your search criteria.
            </div>
          ) : (
            filteredCourses.map((course) => {
              const isAlreadyAssigned = currentCourses.includes(course.code);
              const isSelected = selectedCourseCode === course.code;

              return (
                <div
                  key={course.code}
                  onClick={() => {
                    if (!isAlreadyAssigned) {
                      setSelectedCourseCode(course.code);
                    }
                  }}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    isAlreadyAssigned
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer hover:border-[var(--color-primary-border)]'
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--color-primary-soft)'
                      : 'var(--color-bg-surface)',
                    borderColor: isSelected
                      ? 'var(--color-primary)'
                      : 'var(--color-border)',
                  }}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--color-primary)'
                          : isAlreadyAssigned
                          ? 'var(--color-bg-subtle)'
                          : 'transparent',
                        border: isSelected
                          ? '1px solid var(--color-primary)'
                          : '1px solid var(--color-border)',
                      }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded pill-primary">
                          {course.code}
                        </span>
                        <h4 className="font-semibold text-[13px] truncate" style={{ color: 'var(--color-text-primary)' }}>
                          {course.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                        <span className="flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          <span>{course.category || 'Curriculum'}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{course.duration || '4 Weeks'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {isAlreadyAssigned ? (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--color-bg-subtle)', color: 'var(--color-text-muted)' }}>
                        Already Assigned
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded pill-success">
                        Eligible
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};

export default AssignCourseModal;
