/**
 * Reau Website - Standalone Newsletter Bootstrap
 * Mounts newsletter form controllers on subpages that do not load js/main.js.
 */

import { initNewsletterForms } from './newsletter-form.js';

function init() {
  initNewsletterForms();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
