(() => {
  const NAME_MAX_LENGTH = 60;
  const MESSAGE_MAX_LENGTH = 500;
  const CARD_THEMES = ['blush', 'lavender', 'cream', 'peach'];

  const SUSPICIOUS_MARKUP_RE =
    /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta)\b|javascript\s*:|data\s*:\s*text\/html|on(?:error|load|click|mouseover|focus)\s*=/i;

  const form = document.getElementById('birthday-wish-form');
  const nameInput = document.getElementById('student-name');
  const messageInput = document.getElementById('birthday-message');
  const nameCounter = document.getElementById('name-counter');
  const messageCounter = document.getElementById('message-counter');
  const nameError = document.getElementById('student-name-error');
  const messageError = document.getElementById('birthday-message-error');
  const formErrorBanner = document.getElementById('form-submit-error');
  const submitBtn = document.getElementById('submit-wish-btn');
  const submitBtnText = document.getElementById('submit-btn-text');
  const submitBtnIcon = document.getElementById('submit-btn-icon');

  const writeWishBtn = document.getElementById('write-wish-btn');
  const refreshBtn = document.getElementById('refresh-wishes-btn');
  const refreshBtnText = document.getElementById('refresh-btn-text');
  const refreshIcon = document.getElementById('refresh-icon');
  const retryLoadBtn = document.getElementById('retry-load-btn');
  const retryDynamicBtn = document.getElementById('retry-dynamic-btn');

  const wishesGrid = document.getElementById('wishes-grid');
  const emptyState = document.getElementById('empty-state');
  const wallErrorStatic = document.getElementById('wall-error-state');
  const wallErrorDynamic = document.getElementById('wall-error-dynamic');
  const wallErrorDynamicMessage = document.getElementById('wall-error-dynamic-message');

  const heroWishCount = document.getElementById('hero-wish-count');
  const heroWishLabel = document.getElementById('hero-wish-label');
  const wallWishCountText = document.getElementById('wall-wish-count-text');

  const toastRegion = document.getElementById('toast-region');
  const toastCard = document.getElementById('toast-card');
  const toastIcon = document.getElementById('toast-icon');
  const toastTitle = document.getElementById('toast-title');
  const toastMessage = document.getElementById('toast-message');
  const toastClose = document.getElementById('toast-close');

  let isSubmitting = false;
  let toastTimer = null;

  function sanitizeName(raw) {
    return raw.replace(/\s+/g, ' ').trim();
  }

  function sanitizeMessage(raw) {
    return raw
      .replace(/\r\n?/g, '\n')
      .replace(/\t/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function validateInputs(rawName, rawMessage) {
    const name = sanitizeName(rawName);
    const message = sanitizeMessage(rawMessage);
    const errors = {};

    if (!name) {
      errors.name = 'Please enter your name.';
    } else if (name.length > NAME_MAX_LENGTH) {
      errors.name = `Name must be ${NAME_MAX_LENGTH} characters or fewer.`;
    } else if (SUSPICIOUS_MARKUP_RE.test(name)) {
      errors.name = 'Please enter a valid name without HTML or script code.';
    }

    if (!message) {
      errors.message = 'Please write a birthday wish before submitting.';
    } else if (message.length > MESSAGE_MAX_LENGTH) {
      errors.message = `Birthday message must be ${MESSAGE_MAX_LENGTH} characters or fewer.`;
    } else if (SUSPICIOUS_MARKUP_RE.test(message)) {
      errors.message = 'For security reasons, HTML tags and scripts are not allowed.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors,
      sanitized: { name, message },
    };
  }

  function setFieldError(inputEl, errorEl, messageText) {
    if (!inputEl || !errorEl) return;
    if (messageText) {
      inputEl.classList.add(
        inputEl.tagName === 'TEXTAREA' ? 'field-textarea--error' : 'field-input--error'
      );
      inputEl.setAttribute('aria-invalid', 'true');
      errorEl.textContent = messageText;
      errorEl.hidden = false;
    } else {
      inputEl.classList.remove('field-input--error', 'field-textarea--error');
      inputEl.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function updateCounters() {
    if (nameInput && nameCounter) {
      nameCounter.textContent = `${nameInput.value.length}/${NAME_MAX_LENGTH}`;
    }
    if (messageInput && messageCounter) {
      const len = messageInput.value.length;
      messageCounter.textContent = `${len}/${MESSAGE_MAX_LENGTH}`;
      messageCounter.classList.toggle(
        'field-counter--near',
        MESSAGE_MAX_LENGTH - len <= 50
      );
    }
  }

  function showToast(type, title, messageText) {
    if (!toastRegion || !toastCard || !toastTitle || !toastMessage || !toastIcon) {
      return;
    }

    toastCard.classList.remove('toast--success', 'toast--error');
    toastCard.classList.add(type === 'success' ? 'toast--success' : 'toast--error');

    toastIcon.innerHTML =
      type === 'success'
        ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2e8b57" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>'
        : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d64564" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

    toastTitle.textContent = title;
    toastMessage.textContent = messageText;
    toastRegion.hidden = false;

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(() => {
      toastRegion.hidden = true;
      toastTimer = null;
    }, 5500);
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '★';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function formatDate(isoDate) {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  function formatInitialServerDates() {
    document.querySelectorAll('.wish-date[datetime]').forEach((el) => {
      const raw = el.getAttribute('datetime');
      if (raw) {
        el.textContent = formatDate(raw);
      }
    });
  }

  function updateCountersDisplay(total) {
    if (heroWishCount) {
      heroWishCount.textContent = String(total);
    }
    if (heroWishLabel) {
      heroWishLabel.textContent = total === 1 ? 'wish shared' : 'wishes shared';
    }
    if (wallWishCountText) {
      wallWishCountText.textContent = `${total} ${total === 1 ? 'Wish' : 'Wishes'} Total`;
    }
  }

  function createWishCardElement(wish, index) {
    const theme = CARD_THEMES[index % CARD_THEMES.length];

    const article = document.createElement('article');
    article.className = `wish-card wish-card--${theme}`;

    const bodyWrap = document.createElement('div');

    const topRow = document.createElement('div');
    topRow.className = 'wish-card-top';

    const quoteMark = document.createElement('span');
    quoteMark.className = 'wish-quote-mark';
    quoteMark.setAttribute('aria-hidden', 'true');
    quoteMark.textContent = '\u201C';

    const sparkleChip = document.createElement('span');
    sparkleChip.className = 'wish-sparkle-chip';
    sparkleChip.setAttribute('aria-hidden', 'true');
    sparkleChip.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>';

    topRow.appendChild(quoteMark);
    topRow.appendChild(sparkleChip);

    const messageEl = document.createElement('p');
    messageEl.className = 'wish-message';
    // Safe textContent rendering prevents XSS execution
    messageEl.textContent = wish.message;

    bodyWrap.appendChild(topRow);
    bodyWrap.appendChild(messageEl);

    const footer = document.createElement('footer');
    footer.className = 'wish-footer';

    const avatar = document.createElement('div');
    avatar.className = 'wish-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = getInitials(wish.name);

    const meta = document.createElement('div');
    meta.className = 'wish-author-meta';

    const author = document.createElement('p');
    author.className = 'wish-author';
    author.textContent = wish.name;
    meta.appendChild(author);

    if (wish.created_at) {
      const timeEl = document.createElement('time');
      timeEl.className = 'wish-date';
      timeEl.setAttribute('datetime', wish.created_at);
      timeEl.textContent = formatDate(wish.created_at);
      meta.appendChild(timeEl);
    }

    footer.appendChild(avatar);
    footer.appendChild(meta);

    article.appendChild(bodyWrap);
    article.appendChild(footer);

    return article;
  }

  function renderWishes(wishes) {
    if (!wishesGrid || !emptyState) return;

    if (wallErrorStatic) wallErrorStatic.hidden = true;
    if (wallErrorDynamic) wallErrorDynamic.hidden = true;

    updateCountersDisplay(wishes.length);

    wishesGrid.innerHTML = '';

    if (wishes.length === 0) {
      wishesGrid.hidden = true;
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    wishesGrid.hidden = false;

    const fragment = document.createDocumentFragment();
    wishes.forEach((wish, index) => {
      fragment.appendChild(createWishCardElement(wish, index));
    });
    wishesGrid.appendChild(fragment);
  }

  async function refreshWishes() {
    if (refreshBtn) refreshBtn.disabled = true;
    if (refreshBtnText) refreshBtnText.textContent = 'Refreshing...';
    if (refreshIcon) refreshIcon.classList.add('spin');

    try {
      const response = await fetch('/api/wishes', {
        headers: { Accept: 'application/json' },
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !Array.isArray(data.wishes)) {
        throw new Error(data.error || 'Could not load wishes from the database.');
      }

      renderWishes(data.wishes);
    } catch (error) {
      if (wallErrorDynamic && wallErrorDynamicMessage) {
        wallErrorDynamicMessage.textContent =
          error instanceof Error
            ? error.message
            : 'Unable to load birthday wishes right now.';
        wallErrorDynamic.hidden = false;
      }
      if (wishesGrid) wishesGrid.hidden = true;
      if (emptyState) emptyState.hidden = true;
    } finally {
      if (refreshBtn) refreshBtn.disabled = false;
      if (refreshBtnText) refreshBtnText.textContent = 'Refresh';
      if (refreshIcon) refreshIcon.classList.remove('spin');
    }
  }

  function setSubmittingState(submitting) {
    isSubmitting = submitting;
    if (submitBtn) submitBtn.disabled = submitting;
    if (nameInput) nameInput.disabled = submitting;
    if (messageInput) messageInput.disabled = submitting;

    if (submitBtnText) {
      submitBtnText.textContent = submitting
        ? 'Sending your wish...'
        : 'Send My Wish ❤️';
    }
    if (submitBtnIcon) {
      submitBtnIcon.innerHTML = submitting
        ? '<svg class="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(255,255,255,0.9)" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
    }
  }

  if (writeWishBtn) {
    writeWishBtn.addEventListener('click', (event) => {
      event.preventDefault();
      const formSection = document.getElementById('wish-form');
      formSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        nameInput?.focus({ preventScroll: true });
      }, 320);
    });
  }

  if (toastClose && toastRegion) {
    toastClose.addEventListener('click', () => {
      if (toastTimer) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
      toastRegion.hidden = true;
    });
  }

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      updateCounters();
      setFieldError(nameInput, nameError, '');
    });
  }

  if (messageInput) {
    messageInput.addEventListener('input', () => {
      updateCounters();
      setFieldError(messageInput, messageError, '');
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      void refreshWishes();
    });
  }

  if (retryLoadBtn) {
    retryLoadBtn.addEventListener('click', () => {
      void refreshWishes();
    });
  }

  if (retryDynamicBtn) {
    retryDynamicBtn.addEventListener('click', () => {
      void refreshWishes();
    });
  }

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting || !nameInput || !messageInput) return;

      if (formErrorBanner) {
        formErrorBanner.hidden = true;
        formErrorBanner.textContent = '';
      }

      const validation = validateInputs(nameInput.value, messageInput.value);
      setFieldError(nameInput, nameError, validation.errors.name || '');
      setFieldError(messageInput, messageError, validation.errors.message || '');

      if (!validation.valid) {
        return;
      }

      setSubmittingState(true);

      try {
        const response = await fetch('/api/wishes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(validation.sanitized),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          if (data.errors) {
            setFieldError(nameInput, nameError, data.errors.name || '');
            setFieldError(messageInput, messageError, data.errors.message || '');
          }
          throw new Error(data.error || 'Could not save your wish right now.');
        }

        form.reset();
        updateCounters();
        setFieldError(nameInput, nameError, '');
        setFieldError(messageInput, messageError, '');

        showToast(
          'success',
          'Birthday wish posted! ❤️',
          "Thank you for sharing your message for Ma'am."
        );

        await refreshWishes();
      } catch (error) {
        const errMsg =
          error instanceof Error
            ? error.message
            : 'Could not save your wish right now. Please try again.';

        if (formErrorBanner) {
          formErrorBanner.textContent = errMsg;
          formErrorBanner.hidden = false;
        }
        showToast('error', 'Could not post wish', errMsg);
      } finally {
        setSubmittingState(false);
      }
    });
  }

  updateCounters();
  formatInitialServerDates();
})();
