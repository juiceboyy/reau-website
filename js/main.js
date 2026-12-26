/**
 * Reau Website - Main Bootstrap Entry Point
 * Orchestrates modular components with the required DOMContentLoaded state guard.
 */

import { renderTop } from './components/top.js';
import { renderAbout } from './components/about.js';
import { renderWallOfFame } from './components/wall-of-fame.js';
import { renderRepertoire } from './components/repertoire.js';
import { renderLiveFormats } from './components/live-formats.js';
import { renderContact } from './components/contact.js';
import { renderNewsletterSection } from './components/newsletter-section.js';

import { initNavigation } from './navigation.js';
import { initRepertoireTabs } from './repertoire-tabs.js';
import { initLiveFormatsSelector } from './live-formats-selector.js';
import { initContactForm } from './contact-form.js';
import { initNewsletterForms } from './newsletter-form.js';

function init() {
  // 1. Render all modular section views
  renderTop(document.getElementById('top'));
  renderAbout(document.getElementById('about'));
  renderWallOfFame(document.getElementById('wall-of-fame'));
  renderRepertoire(document.getElementById('repertoire'));
  renderLiveFormats(document.getElementById('live'));
  renderContact(document.getElementById('contact'));
  renderNewsletterSection(document.getElementById('updates'));

  // 2. Initialize interactive controllers
  initNavigation();
  initRepertoireTabs();
  initLiveFormatsSelector();
  initContactForm();
  initNewsletterForms();

  // 3. Dynamic current year in footer
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // 4. Back to top action
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  console.log('Reau website successfully mounted and initialized.');
}

// DOMContentLoaded state guard according to user global guidelines
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
