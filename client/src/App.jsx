import { useCallback, useState } from 'react';
import { AlertBanner } from './components/AlertBanner.jsx';
import { RefreshIcon, SproutMarkIcon } from './components/Icons.jsx';
import { StatusFilter } from './components/StatusFilter.jsx';
import { TaskForm } from './components/TaskForm.jsx';
import { TaskList } from './components/TaskList.jsx';
import { useTasks } from './hooks/useTasks.js';

export function App() {
  const [politeAnnouncement, setPoliteAnnouncement] = useState('');

  const announcePolite = useCallback((message) => {
    setPoliteAnnouncement('');
    if (!message) return;
    window.requestAnimationFrame(() => {
      setPoliteAnnouncement(message);
    });
  }, []);

  const {
    tasks,
    counts,
    statusFilter,
    setStatusFilter,
    isLoading,
    isCreating,
    updatingTaskIds,
    fetchError,
    actionError,
    feedbackMessage,
    refreshTasks,
    createTask,
    updateTaskStatus,
    clearActionError,
    clearFeedback,
  } = useTasks(announcePolite);

  return (
    <div className="app-shell">
      <a href="#main-heading" className="skip-link visually-hidden-focusable">
        Skip to main content
      </a>

      {/* Centralized page-level polite live region */}
      <div
        className="visually-hidden"
        aria-live="polite"
        aria-atomic="true"
      >
        {politeAnnouncement}
      </div>

      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <div className="brand__logo">
              <SproutMarkIcon />
            </div>
            <div>
              <p className="brand__title">Sprout</p>
              <p className="brand__subtitle">Task Management Workspace</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={refreshTasks}
              disabled={isLoading}
            >
              <RefreshIcon />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="page-intro">
          <h1 id="main-heading" className="page-intro__title" tabIndex={-1}>
            Task Management
          </h1>
          <p className="page-intro__subtitle">
            Track tasks, update workflow statuses, and stay focused.
          </p>
        </div>

        <div className="stats-strip">
          <div className="stat-card">
            <span className="stat-card__label">Total Tasks</span>
            <span className="stat-card__value">{counts.all}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Pending</span>
            <span className="stat-card__value">{counts.Pending}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">In Progress</span>
            <span className="stat-card__value">{counts['In Progress']}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Completed</span>
            <span className="stat-card__value">{counts.Completed}</span>
          </div>
        </div>

        <TaskForm
          isSubmitting={isCreating}
          onCreateTask={createTask}
          announcePolite={announcePolite}
        />

        <section className="board-section">
          <div className="board-toolbar">
            <div className="board-toolbar__heading">
              <h2 id="tasks-board-heading" className="board-toolbar__title">
                Tasks
              </h2>
              <span className="board-toolbar__count">
                Showing {tasks.length} of {counts.all}
              </span>
            </div>

            <StatusFilter
              value={statusFilter}
              counts={counts}
              onChange={setStatusFilter}
            />
          </div>

          <AlertBanner
            variant="error"
            message={actionError}
            onDismiss={clearActionError}
          />

          <AlertBanner
            variant="success"
            message={feedbackMessage}
            onDismiss={clearFeedback}
          />

          <TaskList
            tasks={tasks}
            statusFilter={statusFilter}
            isLoading={isLoading}
            fetchError={fetchError}
            updatingTaskIds={updatingTaskIds}
            onRetry={refreshTasks}
            onStatusChange={updateTaskStatus}
            onResetFilter={() => setStatusFilter('All')}
          />
        </section>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>Sprout Task Management Application</span>
          <span>React · Express · PostgreSQL · Mocha</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
