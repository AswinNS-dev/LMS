import React from 'react';

export function SectionCard({ title, subtitle, action, children, className = '', flush = false }) {
  return (
    <section className={'lr-card ' + className}>
      {title || action ? (
        <div className="lr-card__header">
          <div>
            {title ? <h2 className="lr-card__title">{title}</h2> : null}
            {subtitle ? <p className="lr-card__subtitle">{subtitle}</p> : null}
          </div>
          {action ? <div className="lr-card__action">{action}</div> : null}
        </div>
      ) : null}
      <div className={flush ? 'lr-card__body lr-card__body--flush' : 'lr-card__body'}>
        {children}
      </div>
    </section>
  );
}
