import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FolderKanban, Users, FileText, CheckSquare } from 'lucide-react';
import { Card } from '../shared/ui';

const ACTIONS = [
  {
    label: 'My Courses',
    to: '/instructor/courses',
    icon: BookOpen,
    color: 'var(--color-primary)',
    soft: 'var(--color-primary-soft)',
  },
  {
    label: 'Course Content',
    to: '/instructor/content',
    icon: FolderKanban,
    color: 'var(--color-info)',
    soft: 'var(--color-info-soft)',
  },
  {
    label: 'My Learners',
    to: '/instructor/learners',
    icon: Users,
    color: 'var(--color-success)',
    soft: 'var(--color-success-soft)',
  },
  {
    label: 'Assignments',
    to: '/instructor/assignments',
    icon: FileText,
    color: 'var(--color-warning)',
    soft: 'var(--color-warning-soft)',
  },
  {
    label: 'Grading',
    to: '/instructor/grading',
    icon: CheckSquare,
    color: 'var(--color-primary)',
    soft: 'var(--color-primary-soft)',
  },
];

export function QuickActions() {
  return (
    <Card className="inst-widget-card" style={{ height: 'auto' }}>
      <div className="inst-widget-header">
        <span className="inst-widget-title">Quick Actions</span>
      </div>

      <div style={{ padding: '1rem 1.25rem' }}>
        <div className="inst-quick-grid">
          {ACTIONS.map(({ label, to, icon: Icon, color, soft }) => (
            <Link
              key={to}
              to={to}
              className="inst-quick-action"
              aria-label={`Open ${label}`}
            >
              <div
                className="inst-quick-action-icon"
                style={{ backgroundColor: soft, color }}
                aria-hidden="true"
              >
                <Icon size={18} />
              </div>
              <span className="inst-quick-action-label">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </Card>
  );
}
