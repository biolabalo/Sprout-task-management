import { AlertIcon, CheckCircleIcon } from './Icons.jsx';

export function AlertBanner({
  variant = 'error',
  message,
  onRetry,
  onDismiss,
}) {
  if (!message) {
    return null;
  }

  const isError = variant === 'error';

  return (
    <div
      className={`alert-banner ${isError ? 'alert-banner--error' : 'alert-banner--success'}`}
      role={isError ? 'alert' : undefined}
    >
      <div className="alert-banner__content">
        {isError ? <AlertIcon /> : <CheckCircleIcon />}
        <span>{message}</span>
      </div>
      {(onRetry || onDismiss) && (
        <div className="alert-banner__actions">
          {onRetry && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onRetry}
            >
              Retry
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onDismiss}
              aria-label={isError ? 'Dismiss error message' : 'Dismiss status message'}
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </div>
  );
}
