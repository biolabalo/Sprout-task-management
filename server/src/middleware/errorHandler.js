import { AppError } from '../errors/AppError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} was not found.`,
    code: 'ROUTE_NOT_FOUND',
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON syntax errors from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Request body contains malformed JSON.',
      code: 'INVALID_JSON',
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request payload is too large.',
      code: 'PAYLOAD_TOO_LARGE',
    });
  }

  // Known operational errors thrown by validators or services
  if (err instanceof AppError) {
    const response = {
      error: err.message,
      code: err.code,
    };
    if (err.details) {
      response.details = err.details;
    }
    return res.status(err.statusCode).json(response);
  }

  // PostgreSQL constraint / input errors
  if (err?.code === '22P02' || err?.code === '22003') {
    return res.status(400).json({
      error: 'Invalid input syntax or out-of-range numeric value.',
      code: 'INVALID_INPUT',
    });
  }

  if (err?.code === '23514' || err?.code === '23502') {
    return res.status(400).json({
      error: 'Submitted task data violates database integrity constraints.',
      code: 'CONSTRAINT_VIOLATION',
    });
  }

  // Database connectivity issues
  if (
    err?.code === 'ECONNREFUSED' ||
    err?.code === '57P01' ||
    err?.code === '57P03'
  ) {
    return res.status(503).json({
      error: 'Database service is currently unavailable. Please try again shortly.',
      code: 'DATABASE_UNAVAILABLE',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[ErrorHandler]', err);
  }

  return res.status(500).json({
    error: 'An unexpected server error occurred.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
