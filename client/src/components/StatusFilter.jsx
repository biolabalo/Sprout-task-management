import { useId } from 'react';
import { STATUS_FILTER_OPTIONS } from '../constants/taskStatuses.js';

export function StatusFilter({ value, counts, onChange }) {
  const baseId = useId();

  return (
    <search aria-label="Filter tasks by status">
      <fieldset>
        <legend className="visually-hidden">Filter tasks by status</legend>
        <div className="filter-group">
          {STATUS_FILTER_OPTIONS.map((option) => {
            const optionId = `${baseId}-${option.value.toLowerCase().replace(/\s+/g, '-')}`;
            const count =
              option.value === 'All'
                ? counts.all ?? 0
                : counts[option.value] ?? 0;

            return (
              <label key={option.value} htmlFor={optionId} className="filter-pill">
                <input
                  id={optionId}
                  type="radio"
                  name="task-status-filter"
                  value={option.value}
                  checked={value === option.value}
                  onChange={() => onChange(option.value)}
                  className="visually-hidden"
                />
                <span>{option.label}</span>
                <span className="filter-pill__count" aria-hidden="true">
                  {count}
                </span>
                <span className="visually-hidden">({count} tasks)</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </search>
  );
}
