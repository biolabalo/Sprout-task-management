import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createTask as createTaskApi,
  fetchTasks as fetchTasksApi,
  updateTaskStatus as updateTaskStatusApi,
} from '../services/taskApi.js';

const EMPTY_COUNTS = {
  all: 0,
  Pending: 0,
  'In Progress': 0,
  Completed: 0,
};

export function useTasks(announcePolite) {
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [updatingTaskIds, setUpdatingTaskIds] = useState(() => new Set());
  const [fetchError, setFetchError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState(null);

  const abortControllerRef = useRef(null);

  const loadTasks = useCallback(
    async (filterToLoad = statusFilter) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setFetchError(null);

      try {
        const result = await fetchTasksApi({
          status: filterToLoad,
          signal: controller.signal,
        });
        setTasks(result.data ?? []);
        setCounts(result.meta?.counts ?? EMPTY_COUNTS);
      } catch (error) {
        if (error.name === 'AbortError') {
          return;
        }
        setFetchError(error.message || 'Failed to load tasks.');
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [statusFilter],
  );

  useEffect(() => {
    loadTasks(statusFilter);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [statusFilter, loadTasks]);

  const handleCreateTask = useCallback(
    async (payload) => {
      setIsCreating(true);
      setActionError(null);
      setFeedbackMessage(null);

      try {
        const result = await createTaskApi(payload);
        const created = result.data;

        setCounts((prev) => ({
          ...prev,
          all: prev.all + 1,
          [created.status]: (prev[created.status] ?? 0) + 1,
        }));

        if (statusFilter === 'All' || statusFilter === created.status) {
          setTasks((prev) => [created, ...prev]);
        }

        const msg = `Task "${created.title}" created as ${created.status}.`;
        setFeedbackMessage(msg);
        announcePolite?.(msg);
        return created;
      } catch (error) {
        setActionError(error.message || 'Could not create task.');
        throw error;
      } finally {
        setIsCreating(false);
      }
    },
    [statusFilter, announcePolite],
  );

  const handleUpdateTaskStatus = useCallback(
    async (task, nextStatus) => {
      if (task.status === nextStatus) {
        return;
      }

      setActionError(null);
      setFeedbackMessage(null);
      setUpdatingTaskIds((prev) => {
        const next = new Set(prev);
        next.add(task.id);
        return next;
      });

      const previousStatus = task.status;

      try {
        const result = await updateTaskStatusApi(task.id, nextStatus);
        const updated = result.data;

        setCounts((prev) => ({
          ...prev,
          [previousStatus]: Math.max(0, (prev[previousStatus] ?? 1) - 1),
          [updated.status]: (prev[updated.status] ?? 0) + 1,
        }));

        setTasks((prev) => {
          if (statusFilter !== 'All' && updated.status !== statusFilter) {
            return prev.filter((item) => item.id !== updated.id);
          }
          return prev.map((item) => (item.id === updated.id ? updated : item));
        });

        const msg = `Updated "${updated.title}" to ${updated.status}.`;
        setFeedbackMessage(msg);
        announcePolite?.(msg);
      } catch (error) {
        setActionError(
          error.message || `Failed to update status for "${task.title}".`,
        );
      } finally {
        setUpdatingTaskIds((prev) => {
          const next = new Set(prev);
          next.delete(task.id);
          return next;
        });
      }
    },
    [statusFilter, announcePolite],
  );

  const clearActionError = useCallback(() => setActionError(null), []);
  const clearFeedback = useCallback(() => setFeedbackMessage(null), []);

  return {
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
    refreshTasks: () => loadTasks(statusFilter),
    createTask: handleCreateTask,
    updateTaskStatus: handleUpdateTaskStatus,
    clearActionError,
    clearFeedback,
  };
}
