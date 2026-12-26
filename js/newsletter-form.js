/**
 * Reau Website - Reusable Newsletter Form Controller
 * Powers every form marked with [data-newsletter-form] across index, pers, kaart, and updates pages.
 * Handles Turnstile config caching, multi-widget rendering, client-side validation, and Brevo API submission.
 */

let turnstileConfigPromise = null;

function fetchTurnstileSiteKey() {
  if (turnstileConfigPromise) return turnstileConfigPromise;

  const manualKey = window.TURNSTILE_SITE_KEY || '';
  if (manualKey) {
    turnstileConfigPromise = Promise.resolve(manualKey);
    return turnstileConfigPromise;
  }

  turnstileConfigPromise = fetch('/.netlify/functions/subscribe-newsletter')
    .then(async (res) => {
      if (!res.ok) return '';
      const config = await res.json().catch(() => ({}));
      return config.turnstileSiteKey || '';
    })
    .catch(() => '');

  return turnstileConfigPromise;
}

function waitForTurnstile(callback) {
  if (typeof turnstile !== 'undefined') {
    callback();
    return;
  }

  const interval = setInterval(() => {
    if (typeof turnstile !== 'undefined') {
      clearInterval(interval);
      callback();
    }
  }, 100);
  setTimeout(() => clearInterval(interval), 10000);
}

function hasGibberishPattern(str) {
  const mixed = str.match(/[a-z][A-Z]/g) || [];
  return mixed.length >= 2 || (str.length > 18 && !str.includes(' ') && !str.includes('-'));
}

function bindNewsletterForm(form) {
  if (!form || form.dataset.newsletterBound === 'true') return;
  form.dataset.newsletterBound = 'true';

  const formMountTime = Date.now();
  const wrapperScope = form.closest('[data-newsletter-scope]') || form.parentElement || document;
  const successBox = wrapperScope.querySelector('[data-newsletter-success]');
  const successMessageEl = wrapperScope.querySelector('[data-newsletter-success-message]');
  const errorBox = form.querySelector('[data-newsletter-error]');
  const submitBtn = form.querySelector('[data-submit-btn]');
  const submitSpinner = form.querySelector('[data-submit-spinner]');
  const submitText = form.querySelector('[data-submit-text]');
  const defaultBtnLabel = submitText ? submitText.textContent.trim() : 'Aanmelden';

  const turnstileContainer = form.querySelector('[data-turnstile-container]');
  const turnstileWrapper = form.querySelector('[data-turnstile-wrapper]');
  const turnstileTheme = form.dataset.turnstileTheme === 'dark' ? 'dark' : 'light';

  let turnstileWidgetId = null;
  let currentTurnstileToken = '';

  function showError(message) {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.classList.remove('hidden');
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.textContent = '';
    errorBox.classList.add('hidden');
  }

  function setSubmitting(isSubmitting) {
    if (!submitBtn) return;
    submitBtn.disabled = isSubmitting;
    submitBtn.classList.toggle('opacity-80', isSubmitting);
    submitBtn.classList.toggle('cursor-not-allowed', isSubmitting);
    submitSpinner?.classList.toggle('hidden', !isSubmitting);
    if (submitText) {
      submitText.textContent = isSubmitting ? 'Aanmelden...' : defaultBtnLabel;
    }
  }

  function showSuccess(message) {
    form.reset();
    if (turnstileWidgetId !== null && window.turnstile) {
      try {
        window.turnstile.reset(turnstileWidgetId);
        currentTurnstileToken = '';
      } catch (e) {}
    }
    form.classList.add('hidden');
    if (successMessageEl && message) {
      successMessageEl.textContent = message;
    }
    if (successBox) {
      successBox.classList.remove('hidden');
    }
  }

  function initWidget(siteKey) {
    if (!siteKey || !turnstileContainer) return;
    waitForTurnstile(() => {
      if (!window.turnstile || turnstileContainer.dataset.rendered === 'true') return;
      try {
        turnstileWrapper?.classList.remove('hidden');
        turnstileWidgetId = window.turnstile.render(turnstileContainer, {
          sitekey: siteKey,
          theme: turnstileTheme,
          callback: (token) => { currentTurnstileToken = token; },
          'expired-callback': () => { currentTurnstileToken = ''; }
        });
        turnstileContainer.dataset.rendered = 'true';
      } catch (err) {
        console.warn('Turnstile render melding:', err);
      }
    });
  }

  if (turnstileContainer) {
    const manualKey = turnstileContainer.dataset.sitekey || '';
    if (manualKey) {
      initWidget(manualKey);
    } else {
      fetchTurnstileSiteKey().then((siteKey) => {
        if (siteKey) initWidget(siteKey);
      });
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    // Honeypot check: drop silently on client
    const botFieldVal = form.querySelector('input[name="bot-field"]')?.value?.trim() || '';
    const websiteVal = form.querySelector('input[name="website"]')?.value?.trim() || '';
    if (botFieldVal || websiteVal) {
      showSuccess('Bedankt voor je aanmelding. Je ontvangt zo een bevestiging per e-mail.');
      return;
    }

    const email = form.querySelector('input[name="email"]')?.value?.trim() || '';
    const firstName = form.querySelector('input[name="first_name"]')?.value?.trim() || '';
    const organization = form.querySelector('input[name="organization"]')?.value?.trim() || '';
    const source = form.dataset.source || form.querySelector('input[name="source"]')?.value || 'website';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const emailLocalPart = email.split('@')[0] || '';
    if (!email || !emailRegex.test(email) || hasGibberishPattern(emailLocalPart)) {
      showError('Vul een geldig e-mailadres in.');
      return;
    }

    if (firstName && (/[0-9]/.test(firstName) || hasGibberishPattern(firstName))) {
      showError('Vul een geldige voornaam in.');
      return;
    }

    if (organization && (/https?:\/\/|www\./i.test(organization) || organization.length > 100)) {
      showError('Vul een geldige organisatie of locatie in zonder links.');
      return;
    }

    if (turnstileWidgetId !== null && !currentTurnstileToken) {
      showError('Even geduld, de beveiligingscontrole wordt uitgevoerd.');
      return;
    }

    setSubmitting(true);

    const payload = {
      email,
      first_name: firstName,
      organization,
      source,
      bot_field: botFieldVal,
      website: websiteVal,
      turnstile_token: currentTurnstileToken,
      cf_turnstile_response: currentTurnstileToken,
      fill_time_ms: Date.now() - formMountTime
    };

    try {
      const response = await fetch('/.netlify/functions/subscribe-newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => ({}));
      if (response.ok && result.success) {
        showSuccess(
          result.message || 'Bedankt voor je aanmelding. Je ontvangt zo een bevestiging per e-mail.'
        );
      } else {
        throw new Error(result.error || `Aanmelding mislukt (status ${response.status}).`);
      }
    } catch (err) {
      showError(
        err.message || 'Aanmelding kon niet worden verwerkt. Mail gerust naar boekingen@reaumusic.nl.'
      );
    } finally {
      setSubmitting(false);
    }
  });
}

export function initNewsletterForms(root = document) {
  const forms = root.querySelectorAll('form[data-newsletter-form]');
  forms.forEach(bindNewsletterForm);
}
