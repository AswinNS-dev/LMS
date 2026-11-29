import React from 'react';

export function StatCard({ icon: Icon, label, value, hint, tone = 'primary' }) {
  return (
    <article className="lr-stat">
      <div className={'lr-stat__icon lr-stat__icon--' + tone} aria-hidden="true">
        {Icon ? <Icon size={20} strokeWidth={1.9} /> : null}
      </div>
      <div className="lr-stat__body">
        <p className="lr-stat__label">{label}</p>
        <p className="lr-stat__value">{value}</p>
        {hint ? <p className="lr-stat__hint">{hint}</p> : null}
      </div>
    </article>
  );
}
