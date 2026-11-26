import { AlertBanner } from './AlertBanner.jsx';
import { ClipboardEmptyIcon } from './Icons.jsx';
import { TaskCard } from './TaskCard.jsx';

export function TaskList({
  tasks,
  statusFilter,
  isLoading,
  fetchError,
  updatingTaskIds,
  onRetry,
  onStatusChange,
  onResetFilter,
}) {
  if (fetchError) {
    return (
      <AlertBanner
        variant="error"
        message={fetchError}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading && tasks.length === 0) {
    return (
      <div className="board-section">
        <progress className="loading-bar" aria-label="Loading tasks" />
        <div className="task-grid" aria-hidden="true">
          {[1, 2, 3, 4].map((index) => (
            <div key={index} className="skeleton-card">
              <div className="skeleton-line skeleton-line--title" />
              <div className="skeleton-line" />
              <div className="skeleton-line skeleton-line--short" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tasks.length === 0) {
    const isFiltered = statusFilter !== 'All';
    return (
      <div className="empty-state">
        <div className="empty-state__icon">
          <ClipboardEmptyIcon />
        </div>
        <h3 className="empty-state__title">
          {isFiltered
            ? `No "${statusFilter}" tasks right now`
            : 'No tasks yet'}
        </h3>
        <p className="empty-state__copy">
          {isFiltered
            ? 'Try switching to another status filter or create a new task.'
            : 'Use the form on the left to add your first task to the board.'}
        </p>
        {isFiltered && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onResetFilter}
          >
            Show all tasks
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="board-section">
      {isLoading && (
        <progress className="loading-bar" aria-label="Refreshing tasks" />
      )}
      <ul role="list" className="task-grid">
        {tasks.map((task) => (
          <li key={task.id} className="task-grid__item">
            <TaskCard
              task={task}
              isUpdating={updatingTaskIds.has(task.id)}
              onStatusChange={onStatusChange}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
