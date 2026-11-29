import React from 'react';
import * as Icons from 'lucide-react';

export const EmptyState = ({
  iconName = 'Inbox',
  title = 'No records found',
  description = 'Try adjusting your search criteria or create a new entry.',
  actionText,
  onAction,
  className = '',
}) => {
  const IconComponent = Icons[iconName] || Icons.Inbox;

  return (
    <div className={`p-8 text-center flex flex-col items-center justify-center space-y-3 ${className}`}>
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center"
        style={{ backgroundColor: 'var(--color-bg-subtle)', color: 'var(--color-text-muted)' }}
      >
        <IconComponent className="w-6 h-6" />
      </div>
      <div>
        <h4 className="font-display font-semibold text-[15px]" style={{ color: 'var(--color-text-primary)' }}>
          {title}
        </h4>
        <p className="text-[12.5px] max-w-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
          {description}
        </p>
      </div>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-primary mt-2 h-8 px-3.5 rounded-xl text-[12px] cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
