import React from 'react';
import { initials } from '../utils/format';

export function Avatar({ firstName, lastName, size = 'md', className = '' }) {
  return (
    <span className={'lr-avatar lr-avatar--' + size + ' ' + className} aria-hidden="true">
      {initials(firstName, lastName)}
    </span>
  );
}
