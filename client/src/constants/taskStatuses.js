export const TASK_STATUSES = Object.freeze([
  'Pending',
  'In Progress',
  'Completed',
]);

export const DEFAULT_TASK_STATUS = 'Pending';

export const STATUS_FILTER_OPTIONS = Object.freeze([
  { value: 'All', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
]);

export const STATUS_STYLE_CLASS = Object.freeze({
  Pending: 'status-badge--pending',
  'In Progress': 'status-badge--in-progress',
  Completed: 'status-badge--completed',
});

export const TASK_LIMITS = Object.freeze({
  TITLE_MAX_LENGTH: 150,
  DESCRIPTION_MAX_LENGTH: 2000,
});
