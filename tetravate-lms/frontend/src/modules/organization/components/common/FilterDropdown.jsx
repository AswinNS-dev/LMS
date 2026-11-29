import React from 'react';

export const FilterDropdown = ({
  label,
  value,
  onChange,
  options = [],
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && (
        <span className="text-[12px] font-medium whitespace-nowrap" style={{ color: 'var(--color-text-muted)' }}>
          {label}:
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field text-[12.5px] h-9 px-3 py-1 cursor-pointer font-medium"
        style={{ minWidth: '130px' }}
      >
        {options.map((opt) => {
          const val = typeof opt === 'object' ? opt.value : opt;
          const lbl = typeof opt === 'object' ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </div>
  );
};

export default FilterDropdown;
