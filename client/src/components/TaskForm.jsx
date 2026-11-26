import { useEffect, useId, useRef, useState } from 'react';
import {
  DEFAULT_TASK_STATUS,
  TASK_LIMITS,
  TASK_STATUSES,
} from '../constants/taskStatuses.js';
import {
  attachFormAriaSync,
  linkErrorDescription,
  markFormControlsInvalidOnSubmit,
} from '../utils/formAriaSync.js';
import { AlertIcon, PlusIcon } from './Icons.jsx';

export function TaskForm({ isSubmitting, onCreateTask, announcePolite }) {
  const formRef = useRef(null);
  const titleInputRef = useRef(null);
  const descriptionInputRef = useRef(null);

  const headingId = useId();
  const titleId = useId();
  const titleHintId = useId();
  const titleErrorId = useId();
  const descriptionId = useId();
  const descriptionHintId = useId();
  const descriptionErrorId = useId();
  const statusId = useId();
  const statusHintId = useId();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(DEFAULT_TASK_STATUS);
  const [titleErrorMessage, setTitleErrorMessage] = useState(
    'Please enter a task title (1 to 150 characters).',
  );
  const [descriptionErrorMessage, setDescriptionErrorMessage] = useState(
    'Description must be 2,000 characters or fewer.',
  );

  useEffect(() => {
    return attachFormAriaSync(formRef.current, announcePolite);
  }, [announcePolite]);

  const handleTitleChange = (event) => {
    const nextValue = event.target.value;
    setTitle(nextValue);

    // Keep native validity synchronized and clear server-provided custom errors on edit
    event.target.setCustomValidity('');
    if (nextValue.length > 0 && nextValue.trim().length === 0) {
      setTitleErrorMessage('Task title cannot contain only blank spaces.');
    } else {
      setTitleErrorMessage('Please enter a task title (1 to 150 characters).');
    }
  };

  const handleDescriptionChange = (event) => {
    setDescription(event.target.value);
    event.target.setCustomValidity('');
    setDescriptionErrorMessage('Description must be 2,000 characters or fewer.');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const form = formRef.current;
    if (!form) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleErrorMessage(
        title.length > 0
          ? 'Task title cannot contain only blank spaces.'
          : 'Please enter a task title (1 to 150 characters).',
      );
    }

    const firstInvalid = markFormControlsInvalidOnSubmit(form);
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    try {
      await onCreateTask({
        title: trimmedTitle,
        description: description.trim(),
        status,
      });

      setTitle('');
      setDescription('');
      setStatus(DEFAULT_TASK_STATUS);
      form.reset();
    } catch (error) {
      // Surface server-side field validation errors directly on the relevant inputs
      if (Array.isArray(error?.details) && error.details.length > 0) {
        let firstServerInvalid = null;

        for (const item of error.details) {
          if (item.field === 'title' && titleInputRef.current) {
            setTitleErrorMessage(item.message);
            titleInputRef.current.setCustomValidity(item.message);
            titleInputRef.current.classList.add('user-invalid-fallback');
            titleInputRef.current.setAttribute('aria-invalid', 'true');
            linkErrorDescription(titleInputRef.current, true);
            firstServerInvalid ??= titleInputRef.current;
          } else if (item.field === 'description' && descriptionInputRef.current) {
            setDescriptionErrorMessage(item.message);
            descriptionInputRef.current.setCustomValidity(item.message);
            descriptionInputRef.current.classList.add('user-invalid-fallback');
            descriptionInputRef.current.setAttribute('aria-invalid', 'true');
            linkErrorDescription(descriptionInputRef.current, true);
            firstServerInvalid ??= descriptionInputRef.current;
          }
        }

        firstServerInvalid?.focus();
      }
    }
  };

  return (
    <aside className="panel create-panel" aria-labelledby={headingId}>
      <h2 id={headingId} className="panel__title">
        Create a task
      </h2>
      <p className="panel__lead">
        Add work items with a clear title, optional context, and initial status.
      </p>

      <form
        ref={formRef}
        className="task-form"
        action="/api/tasks"
        method="POST"
        aria-labelledby={headingId}
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="field">
          <label htmlFor={titleId} className="field__label">
            Task title
            <span className="field__required" aria-hidden="true">
              *
            </span>
          </label>
          <span id={titleHintId} className="field__hint">
            Required — 1 to {TASK_LIMITS.TITLE_MAX_LENGTH} characters.
          </span>
          <input
            ref={titleInputRef}
            id={titleId}
            name="title"
            type="text"
            className="field__input"
            value={title}
            onChange={handleTitleChange}
            required
            maxLength={TASK_LIMITS.TITLE_MAX_LENGTH}
            pattern=".*\S.*"
            autoComplete="off"
            enterKeyHint="next"
            aria-describedby={titleHintId}
            data-error={titleErrorId}
            placeholder="e.g. Review sprint deliverables"
          />
          <div id={titleErrorId} className="field__error">
            <AlertIcon size={16} />
            <span>{titleErrorMessage}</span>
          </div>
          <div className="field__footer-row" aria-live="off">
            {title.length}/{TASK_LIMITS.TITLE_MAX_LENGTH}
          </div>
        </div>

        <div className="field">
          <label htmlFor={descriptionId} className="field__label">
            Description
          </label>
          <span id={descriptionHintId} className="field__hint">
            Optional — up to {TASK_LIMITS.DESCRIPTION_MAX_LENGTH.toLocaleString()}{' '}
            characters.
          </span>
          <textarea
            ref={descriptionInputRef}
            id={descriptionId}
            name="description"
            className="field__textarea"
            value={description}
            onChange={handleDescriptionChange}
            maxLength={TASK_LIMITS.DESCRIPTION_MAX_LENGTH}
            rows={4}
            aria-describedby={descriptionHintId}
            data-error={descriptionErrorId}
            placeholder="Include acceptance criteria, links, or notes..."
          />
          <div id={descriptionErrorId} className="field__error">
            <AlertIcon size={16} />
            <span>{descriptionErrorMessage}</span>
          </div>
          <div className="field__footer-row" aria-live="off">
            {description.length}/{TASK_LIMITS.DESCRIPTION_MAX_LENGTH}
          </div>
        </div>

        <div className="field">
          <label htmlFor={statusId} className="field__label">
            Initial status
          </label>
          <span id={statusHintId} className="field__hint">
            Defaults to Pending if left unchanged.
          </span>
          <select
            id={statusId}
            name="status"
            className="field__select status-select"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-describedby={statusHintId}
          >
            {TASK_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="btn btn--primary btn--full"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          <PlusIcon />
          <span>{isSubmitting ? 'Creating task…' : 'Create task'}</span>
        </button>
      </form>
    </aside>
  );
}
