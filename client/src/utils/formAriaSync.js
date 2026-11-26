/**
 * Synchronizes visual :user-invalid states with programmatic ARIA state
 * (aria-invalid, dynamic aria-describedby error linking, and delayed polite
 * announcements) with a WeakMap fallback for browsers lacking :user-invalid.
 */

export function linkErrorDescription(control, shown) {
  const errorId = control?.dataset?.error;
  if (!errorId) return;

  const existing = (control.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);

  if (shown) {
    existing.push(errorId);
  }

  if (existing.length > 0) {
    control.setAttribute('aria-describedby', existing.join(' '));
  } else {
    control.removeAttribute('aria-describedby');
  }
}

function getSpokenText(node) {
  const clone = node.cloneNode(true);
  clone.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
  clone.querySelectorAll('[role="img"][aria-label]').forEach((el) => {
    el.replaceWith(`${el.getAttribute('aria-label')}: `);
  });
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}

export function attachFormAriaSync(form, announcePolite) {
  if (!form) return () => {};

  const supportsUserInvalid =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('selector(:user-invalid)');

  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();
  let announceTimer = null;
  let announcedField = null;

  const isField = (el) => el?.matches?.('input, select, textarea');

  const scheduleAnnouncement = (el) => {
    const errorEl = el.dataset.error
      ? document.getElementById(el.dataset.error)
      : null;
    if (!errorEl) return;

    const label = el.labels?.[0] ? `${getSpokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcedField = el;
    // Slight delay avoids talking over the next focused field
    announceTimer = window.setTimeout(() => {
      announcePolite?.(label + getSpokenText(errorEl));
    }, 500);
  };

  const applyFieldState = (el, isInvalid, shouldAnnounce = false) => {
    if (!isField(el)) return;

    if (isInvalid) {
      if (shouldAnnounce && !announced.has(el)) {
        scheduleAnnouncement(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkErrorDescription(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.classList.remove('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'false');
      linkErrorDescription(el, false);
      flagged.delete(el);
      announced.delete(el);

      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcePolite?.('');
      }
    }
  };

  const syncControl = (el, shouldAnnounce = false) => {
    if (!isField(el)) return;

    if (supportsUserInvalid) {
      const invalid =
        el.matches(':user-invalid') ||
        (el.classList.contains('user-invalid-fallback') && !el.validity.valid);
      applyFieldState(el, invalid, shouldAnnounce);
      return;
    }

    const state = dirtyState.get(el);
    const shouldShow = Boolean(state?.hasBlurred && state?.hasInteracted);
    const invalid = shouldShow && !el.validity.valid;
    el.classList.toggle('user-invalid-fallback', invalid);
    applyFieldState(el, invalid, shouldAnnounce);
  };

  // Initialize every control at aria-invalid="false" so empty required fields
  // are never announced as invalid before user interaction (Firefox/Safari).
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.setAttribute('aria-invalid', 'false');
    linkErrorDescription(el, false);
  });

  const onBlur = (event) => {
    const el = event.target;
    if (!isField(el)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasBlurred = true;
      dirtyState.set(el, state);
    }
    syncControl(el, true);
  };

  const onInput = (event) => {
    const el = event.target;
    if (!isField(el)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasInteracted = true;
      dirtyState.set(el, state);
    }
    // Clear error state immediately as soon as the user fixes the value
    if (el.validity.valid) {
      el.classList.remove('user-invalid-fallback');
      applyFieldState(el, false, false);
    } else if (el.getAttribute('aria-invalid') === 'true') {
      syncControl(el, false);
    }
  };

  const onChange = (event) => {
    const el = event.target;
    if (!isField(el)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasInteracted = true;
      dirtyState.set(el, state);
    }
    syncControl(el, true);
  };

  const onReset = () => {
    window.setTimeout(() => {
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        dirtyState.delete(el);
        flagged.delete(el);
        announced.delete(el);
        el.classList.remove('user-invalid-fallback');
        el.setAttribute('aria-invalid', 'false');
        linkErrorDescription(el, false);
      });
    });
  };

  form.addEventListener('blur', onBlur, true);
  form.addEventListener('input', onInput);
  form.addEventListener('change', onChange, true);
  form.addEventListener('reset', onReset, true);

  return () => {
    clearTimeout(announceTimer);
    form.removeEventListener('blur', onBlur, true);
    form.removeEventListener('input', onInput);
    form.removeEventListener('change', onChange, true);
    form.removeEventListener('reset', onReset, true);
  };
}

export function markFormControlsInvalidOnSubmit(form) {
  if (!form) return null;
  let firstInvalid = null;

  for (const el of form.querySelectorAll('input, select, textarea')) {
    if (!el.validity.valid) {
      el.classList.add('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'true');
      linkErrorDescription(el, true);
      if (!firstInvalid) {
        firstInvalid = el;
      }
    } else {
      el.classList.remove('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'false');
      linkErrorDescription(el, false);
    }
  }

  return firstInvalid;
}
