const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      'Unable to reach the task service. Check that the backend API is running and try again.',
      { status: 0, code: 'NETWORK_ERROR' },
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: payload?.code || 'HTTP_ERROR',
        details: payload?.details || null,
      },
    );
  }

  return payload;
}

export async function fetchTasks({ status = 'All', signal } = {}) {
  const queryString =
    status && status !== 'All'
      ? `?status=${encodeURIComponent(status)}`
      : '';
  return requestJson(`/tasks${queryString}`, { method: 'GET', signal });
}

export async function createTask({ title, description, status }) {
  return requestJson('/tasks', {
    method: 'POST',
    body: JSON.stringify({ title, description, status }),
  });
}

export async function updateTaskStatus(taskId, status) {
  return requestJson(`/tasks/${encodeURIComponent(taskId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
