import React from 'react';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { BookOpen, Users, Clock, Award } from 'lucide-react';

export const CourseDetailModal = ({ isOpen, onClose, course }) => {
  if (!course) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${course.code}: ${course.title}`}
      subtitle={`${course.category} • ${course.duration} • ${course.level || 'Intermediate'}`}
      maxWidth="max-w-lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="btn-primary h-9 px-4 rounded-xl text-[12.5px] cursor-pointer"
        >
          Close Overview
        </button>
      }
    >
      <div className="space-y-4 text-left">
        {/* Status & Quick Stats */}
        <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
          <StatusBadge status={course.status} />
          <div className="flex items-center gap-3 text-[12px] font-mono">
            <span className="flex items-center gap-1" style={{ color: 'var(--color-primary)' }}>
              <Users className="w-3.5 h-3.5" />
              <strong>{course.enrolled || 0} Enrolled</strong>
            </span>
            <span className="flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
              <Award className="w-3.5 h-3.5" />
              <strong>{course.completion || 0}% Completion</strong>
            </span>
          </div>
        </div>

        {/* Description */}
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-wider block mb-1" style={{ color: 'var(--color-text-muted)' }}>
            Course Syllabus & Description:
          </span>
          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-body)' }}>
            {course.description || 'No detailed syllabus provided for this course yet.'}
          </p>
        </div>

        {/* Academic Details Grid */}
        <div className="p-3.5 rounded-xl border grid grid-cols-2 gap-3 text-[12px]" style={{ backgroundColor: 'var(--color-bg-subtle)', borderColor: 'var(--color-border)' }}>
          <div>
            <span style={{ color: 'var(--color-text-muted)' }}>Assigned Faculty:</span>
            <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{course.instructor}</p>
          </div>
          <div>
            <span style={{ color: 'var(--color-text-muted)' }}>Prerequisite:</span>
            <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{course.prereq || 'None'}</p>
          </div>
          <div>
            <span style={{ color: 'var(--color-text-muted)' }}>Catalog Visibility:</span>
            <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{course.visibility || 'Org-Wide'}</p>
          </div>
          <div>
            <span style={{ color: 'var(--color-text-muted)' }}>Modules Count:</span>
            <p className="font-semibold font-mono" style={{ color: 'var(--color-text-primary)' }}>{course.modulesCount || 4} Modules</p>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default CourseDetailModal;
