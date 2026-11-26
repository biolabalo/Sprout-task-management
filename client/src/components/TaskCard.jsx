import { useId } from 'react';
import { TASK_STATUSES } from '../constants/taskStatuses.js';
import { formatTaskTimestamp } from '../utils/formatDate.js';
import { CalendarIcon } from './Icons.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function TaskCard({ task, isUpdating, onStatusChange }) {
  const selectId = useId();
  const formattedCreatedAt = formatTaskTimestamp(task.created_at);

  return (
    <article
      className="task-card"
      data-updating={isUpdating || undefined}
      aria-busy={isUpdating}
    >
      <header className="task-card__header">
        <h3 className="task-card__title">{task.title}</h3>
        <StatusBadge status={task.status} />
      </header>

      <p
        className={`task-card__description${
          task.description ? '' : ' task-card__description--empty'
        }`}
      >
        {task.description || 'No description provided.'}
      </p>

      <footer className="task-card__footer">
        <div className="task-card__meta">
          <CalendarIcon />
          <time dateTime={task.created_at}>
            Created {formattedCreatedAt || 'recently'}
          </time>
        </div>

        <div className="task-card__control">
          <label htmlFor={selectId} className="task-card__control-label">
            Status
            <span className="visually-hidden"> for {task.title}</span>
          </label>
          <select
            id={selectId}
            name={`status-${task.id}`}
            className="status-select"
            value={task.status}
            disabled={isUpdating}
            onChange={(event) => onStatusChange(task, event.target.value)}
          >
            {TASK_STATUSES.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>
      </footer>
    </article>
  );
}
