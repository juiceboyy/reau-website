/**
 * Reau Website - Newsletter Section Component (B2B Seizoensupdates)
 * Calm, minimalist signup block placed above the footer on index.html.
 */

export function renderNewsletterSection(container) {
  if (!container) return;

  container.innerHTML = `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8" data-newsletter-scope>
      <div class="bg-white rounded-3xl p-6 sm:p-10 border border-espresso/10 shadow-sm">
        <div class="max-w-2xl mb-6 sm:mb-8">
          <h2 class="font-serif text-2xl sm:text-3xl text-espresso">
            Seizoensupdates voor boekers en organisatoren
          </h2>
          <p class="text-espresso-muted mt-2.5 text-sm sm:text-base leading-relaxed">
            Ontvang maximaal vier keer per jaar een kort overzicht van beschikbaarheid, nieuwe live formats en recent beeldmateriaal van Reau.
          </p>
        </div>

        <div data-newsletter-success class="hidden rounded-2xl bg-canvas-alt border border-espresso/10 p-6 text-left">
          <h3 class="font-serif text-xl text-espresso">Aanmelding verwerkt</h3>
          <p data-newsletter-success-message class="text-sm text-espresso-muted mt-2 leading-relaxed">
            Bedankt voor je aanmelding. Je ontvangt zo een bevestiging per e-mail.
          </p>
        </div>

        <form data-newsletter-form data-source="website" data-turnstile-theme="light" class="space-y-4" novalidate>
          <input type="hidden" name="source" value="website">

          <div class="hidden-honeypot" style="display: none !important; position: absolute; left: -9999px;" aria-hidden="true">
            <label>Laat dit veld leeg: <input type="text" name="bot-field" tabindex="-1" autocomplete="off"></label>
            <label>Website: <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label for="updates-email" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">
                E-mailadres *
              </label>
              <input
                type="email"
                id="updates-email"
                name="email"
                required
                placeholder="naam@organisatie.nl"
                autocomplete="email"
                class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all"
              >
            </div>
            <div>
              <label for="updates-first-name" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">
                Voornaam
              </label>
              <input
                type="text"
                id="updates-first-name"
                name="first_name"
                placeholder="Optioneel"
                autocomplete="given-name"
                class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all"
              >
            </div>
            <div>
              <label for="updates-organization" class="block text-xs uppercase tracking-wider font-semibold text-espresso mb-2">
                Organisatie of locatie
              </label>
              <input
                type="text"
                id="updates-organization"
                name="organization"
                placeholder="Optioneel"
                autocomplete="organization"
                class="w-full px-4 py-3 rounded-xl border border-espresso/15 bg-canvas focus:bg-white text-espresso placeholder:text-espresso-muted/50 text-sm transition-all"
              >
            </div>
          </div>

          <div data-turnstile-wrapper class="hidden">
            <div data-turnstile-container></div>
          </div>

          <p data-newsletter-error role="alert" class="hidden text-xs sm:text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5"></p>

          <div class="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
            <button
              type="submit"
              data-submit-btn
              class="btn-terracotta px-8 py-3 rounded-full font-semibold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0"
            >
              <span data-submit-spinner class="hidden w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              <span data-submit-text>Aanmelden</span>
            </button>
            <p class="text-xs text-espresso-muted leading-relaxed">
              Geen spam, afmelden kan direct via elke mail. Bekijk het
              <a href="/privacy" class="underline underline-offset-2 hover:text-terracotta transition-colors">privacybeleid</a>.
            </p>
          </div>
        </form>
      </div>
    </div>
  `;
}
