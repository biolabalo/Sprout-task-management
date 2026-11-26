import {
  DEFAULT_TASK_STATUS,
  TASK_LIMITS,
  TASK_STATUSES,
} from '../constants/taskStatuses.js';
import { AppError } from '../errors/AppError.js';

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateTaskId(rawId) {
  const stringId = String(rawId ?? '').trim();
  if (!/^[1-9]\d*$/.test(stringId)) {
    throw new AppError(400, 'Task ID must be a positive integer.', 'INVALID_ID', [
      { field: 'id', message: 'Task ID must be a positive integer.' },
    ]);
  }

  const parsedId = Number(stringId);
  if (!Number.isSafeInteger(parsedId) || parsedId > TASK_LIMITS.MAX_PG_INT) {
    throw new AppError(400, 'Task ID is out of supported range.', 'INVALID_ID', [
      { field: 'id', message: 'Task ID exceeds the supported integer range.' },
    ]);
  }

  return parsedId;
}

export function validateStatusFilter(rawStatus) {
  if (rawStatus === undefined || rawStatus === null || rawStatus === '') {
    return null;
  }

  if (typeof rawStatus !== 'string') {
    throw new AppError(
      400,
      `Status filter must be one of: ${TASK_STATUSES.join(', ')}.`,
      'VALIDATION_ERROR',
      [{ field: 'status', message: `Must be one of: ${TASK_STATUSES.join(', ')}.` }],
    );
  }

  const trimmed = rawStatus.trim();
  if (!trimmed) {
    return null;
  }

  if (!TASK_STATUSES.includes(trimmed)) {
    throw new AppError(
      400,
      `Invalid status filter "${trimmed}". Allowed values: ${TASK_STATUSES.join(', ')}.`,
      'VALIDATION_ERROR',
      [{ field: 'status', message: `Must be one of: ${TASK_STATUSES.join(', ')}.` }],
    );
  }

  return trimmed;
}

export function validateCreateTaskPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError(
      400,
      'Request body must be a JSON object.',
      'VALIDATION_ERROR',
      [{ field: 'body', message: 'Request body must be a JSON object.' }],
    );
  }

  const errors = [];

  // Title: required non-empty string within length limits
  let normalizedTitle = '';
  if (body.title === undefined || body.title === null) {
    errors.push({ field: 'title', message: 'Title is required.' });
  } else if (typeof body.title !== 'string') {
    errors.push({ field: 'title', message: 'Title must be a string.' });
  } else {
    normalizedTitle = body.title.trim();
    if (normalizedTitle.length < TASK_LIMITS.TITLE_MIN_LENGTH) {
      errors.push({
        field: 'title',
        message: 'Title cannot be blank or contain only whitespace.',
      });
    } else if (normalizedTitle.length > TASK_LIMITS.TITLE_MAX_LENGTH) {
      errors.push({
        field: 'title',
        message: `Title must be ${TASK_LIMITS.TITLE_MAX_LENGTH} characters or fewer.`,
      });
    }
  }

  // Description: optional string (defaults to empty string)
  let normalizedDescription = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      errors.push({
        field: 'description',
        message: 'Description must be a string.',
      });
    } else {
      normalizedDescription = body.description.trim();
      if (normalizedDescription.length > TASK_LIMITS.DESCRIPTION_MAX_LENGTH) {
        errors.push({
          field: 'description',
          message: `Description must be ${TASK_LIMITS.DESCRIPTION_MAX_LENGTH} characters or fewer.`,
        });
      }
    }
  }

  // Status: optional, defaults to 'Pending'
  let normalizedStatus = DEFAULT_TASK_STATUS;
  if (body.status !== undefined && body.status !== null && body.status !== '') {
    if (typeof body.status !== 'string') {
      errors.push({
        field: 'status',
        message: `Status must be one of: ${TASK_STATUSES.join(', ')}.`,
      });
    } else {
      const candidate = body.status.trim();
      if (!TASK_STATUSES.includes(candidate)) {
        errors.push({
          field: 'status',
          message: `Status must be one of: ${TASK_STATUSES.join(', ')}.`,
        });
      } else {
        normalizedStatus = candidate;
      }
    }
  }

  if (errors.length > 0) {
    throw new AppError(400, 'Validation failed.', 'VALIDATION_ERROR', errors);
  }

  return {
    title: normalizedTitle,
    description: normalizedDescription,
    status: normalizedStatus,
  };
}

export function validateUpdateStatusPayload(body) {
  if (!isPlainObject(body)) {
    throw new AppError(
      400,
      'Request body must be a JSON object.',
      'VALIDATION_ERROR',
      [{ field: 'body', message: 'Request body must be a JSON object.' }],
    );
  }

  if (body.status === undefined || body.status === null || body.status === '') {
    throw new AppError(400, 'Validation failed.', 'VALIDATION_ERROR', [
      { field: 'status', message: 'Status is required.' },
    ]);
  }

  if (typeof body.status !== 'string') {
    throw new AppError(400, 'Validation failed.', 'VALIDATION_ERROR', [
      {
        field: 'status',
        message: `Status must be one of: ${TASK_STATUSES.join(', ')}.`,
      },
    ]);
  }

  const normalizedStatus = body.status.trim();
  if (!TASK_STATUSES.includes(normalizedStatus)) {
    throw new AppError(400, 'Validation failed.', 'VALIDATION_ERROR', [
      {
        field: 'status',
        message: `Status must be one of: ${TASK_STATUSES.join(', ')}.`,
      },
    ]);
  }

  return { status: normalizedStatus };
}
