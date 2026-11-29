import React from 'react';
import { UserPlus, GraduationCap, BookPlus, Layers } from 'lucide-react';

export const QuickActions = ({
  onAddLearner,
  onAddInstructor,
  onCreateCourse,
  onCreateBatch,
}) => {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
      <button
        type="button"
        onClick={onAddLearner}
        className="org-action-btn"
      >
        <UserPlus style={{ width: '15px', height: '15px', color: 'var(--color-primary)', flexShrink: 0 }} />
        <span>+ Add Learner</span>
      </button>

      <button
        type="button"
        onClick={onAddInstructor}
        className="org-action-btn"
      >
        <GraduationCap style={{ width: '15px', height: '15px', color: 'var(--color-primary)', flexShrink: 0 }} />
        <span>+ Add Instructor</span>
      </button>

      <button
        type="button"
        onClick={onCreateBatch}
        className="org-action-btn"
      >
        <Layers style={{ width: '15px', height: '15px', color: 'var(--color-primary)', flexShrink: 0 }} />
        <span>+ Create Batch</span>
      </button>

      <button
        type="button"
        onClick={onCreateCourse}
        className="org-action-btn primary"
      >
        <BookPlus style={{ width: '15px', height: '15px', color: '#FFFFFF', flexShrink: 0 }} />
        <span>+ Create Course</span>
      </button>
    </div>
  );
};

export default QuickActions;
