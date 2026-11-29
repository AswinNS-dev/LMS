import React from 'react';

export function PageHeader({ eyebrow, title, description, actions, children }) {
  return (
    <header className="lr-page-header">
      <div className="lr-page-header__text">
        {eyebrow ? <p className="lr-eyebrow">{eyebrow}</p> : null}
        <h1 className="lr-page-title">{title}</h1>
        {description ? <p className="lr-page-description">{description}</p> : null}
        {children}
      </div>
      {actions ? <div className="lr-page-header__actions">{actions}</div> : null}
    </header>
  );
}
