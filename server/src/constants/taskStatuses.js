export const TASK_STATUSES = Object.freeze([
  'Pending',
  'In Progress',
  'Completed',
]);

export const DEFAULT_TASK_STATUS = 'Pending';

export const TASK_LIMITS = Object.freeze({
  TITLE_MIN_LENGTH: 1,
  TITLE_MAX_LENGTH: 150,
  DESCRIPTION_MAX_LENGTH: 2000,
  MAX_PG_INT: 2147483647,
});
