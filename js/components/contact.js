/**
 * Reau Website - Contact Section Component
 */

export function renderContact(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <span class="text-xs uppercase tracking-widest text-terracotta font-semibold">Boeking & Informatie</span>
        <h2 class="font-serif text-3xl sm:text-4xl text-espresso mt-2">Neem Contact Op</h2>
        <p class="text-espresso-muted mt-3 text-sm sm:text-base">
          Vul het formulier in voor een vrijblijvende beschikbaarheidscheck en offerte op maat.
        </p>

        <!-- Direct Contact Optie -->
        <div class="mt-5 pt-1 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 text-xs sm:text-sm text-espresso-muted">
          <span>Of neem direct contact op:</span>
          <div class="flex items-center gap-3 sm:gap-4 font-medium text-espresso">
            <a href="tel:0628884143" class="hover:text-terracotta transition-colors inline-flex items-center gap-1.5 group">
              <svg class="w-4 h-4 text-terracotta group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
              <span>06 28 88 41 43</span>
            </a>
            <span class="text-espresso/25" aria-hidden="true">•</span>
            <a href="mailto:boekingen@reaumusic.nl" class="hover:text-terracotta transition-colors inline-flex items-center gap-1.5 group">
              <svg class="w-4 h-4 text-terracotta group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              <span>boekingen@reaumusic.nl</span>
            </a>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-3xl p-6 sm:p-10 border border-espresso/10 shadow-xl">
        
        <!-- Inline Success Feedback Card -->
        <div id="form-success-card" class="hidden py-8 sm:py-12 text-center flex flex-col items-center">
          <div class="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center text-3xl font-bold mb-4 shadow-sm">
            ✓
          </div>
          <h3 class="font-serif text-2xl sm:text-3xl text-espresso">Aanvraag Succesvol Verzonden!</h3>
          <p class="text-espresso-muted mt-3 text-sm sm:text-base max-w-md">
            Bedankt voor je aanvraag. Ro heeft je gegevens ontvangen en neemt zo snel mogelijk (meestal binnen 24-48 uur) persoonlijk contact met je op.
          </p>
          <div class="mt-8 flex flex-col sm:flex-row items-center gap-4">
            <button id="form-reset-btn" type="button" class="btn-terracotta px-8 py-3 rounded-full font-semibold text-xs uppercase tracking-wider">
              Nieuwe aanvraag versturen
            </button>
            <a href="https://wa.me/31628884143" id="direct-whatsapp-btn-success" target="_blank" rel="noopener noreferrer" class="px-6 py-3 rounded-full border border-espresso/20 text-xs font-semibold text-espresso hover:bg-espresso/5 transition-colors">
              Direct WhatsAppen
            </a>
          </div>
        </div>

        <form id="booking-form" name="booking-form" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" class="space-y-6">
          
          <!-- Netlify Forms Hidden Identifiers -->
          <input type="hidden" name="form-name" value="booking-form">
          
          <!-- Honeypot Traps for Automated Spambots (Completely Hidden from Humans) -->
          <div class="hidden-honeypot" style="display: none !important; position: absolute; left: -9999px;" aria-hidden="true">
            <label for="form-bot-field">Laat dit veld leeg: <input type="text" id="form-bot-field" name="bot-field" tabindex="-1" autocomplete="off"></label>
            <label for="form-website">Website: <input type="text" id="form-website" name="website" tabindex="-1" autocomplete="off"></label>
          </div>

          <input type="hidden" id="form-calculated-config" name="gekozen_configuratie" value="">
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label for="form-name" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Naam *</label>
              <input type="text" id="form-name" name="name" required placeholder="Je volledige naam" autocomplete="name" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all">
            </div>
            <div>
              <label for="form-email" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">E-mailadres *</label>
              <input type="email" id="form-email" name="email" required placeholder="jouw@email.nl" autocomplete="email" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all">
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label for="form-phone" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Telefoon / WhatsApp</label>
              <input type="tel" id="form-phone" name="phone" placeholder="06 - 12345678" autocomplete="tel" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all">
            </div>
            <div>
              <label for="form-date" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Datum Evenement</label>
              <input type="date" id="form-date" name="event_date" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso text-sm transition-all">
            </div>
            <div>
              <label for="form-location" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Plaats / Locatie</label>
              <input type="text" id="form-location" name="location" placeholder="Bijv. Amsterdam, huiskamer" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all">
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label for="form-event-type" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Gelegenheid</label>
              <select id="form-event-type" name="event_type" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso text-sm transition-all">
                <option value="Particulier">Particulier (Huiskamer, Tuinfeest, etc.)</option>
                <option value="Zakelijk / Event">Zakelijk / Event (Borrel, Diner, Congres)</option>
                <option value="Bruiloft / Ceremonie">Bruiloft / Ceremonie</option>
              </select>
            </div>
            <div>
              <label for="form-format" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Gewenste Bezetting</label>
              <select id="form-format" name="format" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso text-sm transition-all">
                <option value="solo">Solo (Reau)</option>
                <option value="duo">Reau XL - Duo (+ Bassist)</option>
                <option value="trio">Reau XL - Trio (+ Percussie)</option>
              </select>
            </div>
            <div>
              <label for="form-sets" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Speelduur</label>
              <select id="form-sets" name="sets" class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso text-sm transition-all">
                <option value="1">1 uur</option>
                <option value="2">2 uur</option>
                <option value="3" selected>3 uur</option>
                <option value="4">4 uur</option>
                <option value="5+">5+ uur (Maatwerk)</option>
              </select>
              <p class="text-[11px] text-espresso-muted mt-1.5">Elk uur heeft een kwartier pauze</p>
            </div>
          </div>

          <div>
            <label for="form-message" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">Aanvullende Wensen of Vragen</label>
            <textarea id="form-message" name="message" rows="4" placeholder="Vertel kort over de sfeer, het aantal gasten of eventuele verzoeknummers..." class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all"></textarea>
          </div>

          <div class="pt-1">
            <label for="form-newsletter-opt-in" class="flex items-start gap-3 cursor-pointer select-none text-xs sm:text-sm text-espresso-muted leading-relaxed">
              <input type="checkbox" id="form-newsletter-opt-in" name="newsletter_opt_in" class="mt-0.5 h-4 w-4 rounded border-espresso/25 text-terracotta accent-[#C86D51] shrink-0">
              <span>Houd mij per seizoen op de hoogte van beschikbaarheid en nieuwe live formats van Reau (max. 4x per jaar, direct af te melden).</span>
            </label>
          </div>

          <!-- Cloudflare Turnstile Verification Widget Container (only takes space when active) -->
          <div id="turnstile-wrapper" class="hidden">
            <div id="turnstile-container"></div>
          </div>

          <div class="space-y-3">
            <button id="form-submit-btn" type="submit" class="btn-terracotta w-full sm:w-auto px-10 py-4 rounded-full font-semibold text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition-all">
              <span id="submit-btn-spinner" class="hidden w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              <span id="submit-btn-text">Verstuur Aanvraag</span>
            </button>
            <p class="text-[11px] text-espresso-muted">
              Je gegevens worden alleen gebruikt voor je aanvraag (en seizoensupdates als je dat aanvinkt). Lees het
              <a href="/privacy" class="underline underline-offset-2 hover:text-terracotta transition-colors">privacybeleid</a>.
            </p>
          </div>

        </form>
      </div>

    </div>
  `;
}
