/**
 * Netlify Function Utilities - Newsletter Email HTML Templates
 * Generates transactional welcome and admin notification emails for Reau Updates (B2B).
 */

const { escapeHtml } = require('./email-templates');

function getNewsletterWelcomeHtml({
  firstName = '',
  organization = '',
  publicEmail = 'boekingen@reaumusic.nl'
}) {
  const cleanFirstName = typeof firstName === 'string' ? firstName.trim() : '';
  const cleanOrg = typeof organization === 'string' ? organization.trim() : '';
  const greeting = cleanFirstName ? `Beste ${escapeHtml(cleanFirstName)},` : 'Hallo,';
  const orgLine = cleanOrg
    ? `Je ontvangt deze updates voor <strong>${escapeHtml(cleanOrg)}</strong>.`
    : '';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FDFBF7; padding: 28px; border-radius: 12px; color: #251D1A; border: 1px solid #EAE1D2;">
      <div style="text-align: center; border-bottom: 2px solid #C86D51; padding-bottom: 20px; margin-bottom: 24px;">
        <h1 style="color: #251D1A; margin: 0; font-family: Georgia, serif; font-size: 26px;">Reau</h1>
        <p style="color: #C86D51; margin: 4px 0 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; font-weight: bold;">Reau Updates</p>
      </div>

      <p style="font-size: 15px; line-height: 1.6; margin: 0 0 14px 0;">${greeting}</p>
      <p style="font-size: 14px; line-height: 1.6; color: #403833; margin: 0 0 16px 0;">
        Bedankt voor je aanmelding voor <strong>Reau Updates</strong>. Je ontvangt maximaal vier keer per jaar (eens per seizoen) een kort overzicht met beschikbaarheid, nieuwe live formats en recent beeldmateriaal voor programmeurs, boekers en eventplanners. ${orgLine}
      </p>

      <div style="background-color: #FFFFFF; padding: 20px; border-radius: 10px; border: 1px solid #EAE1D2; margin-bottom: 22px;">
        <h3 style="margin: 0 0 12px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #C86D51;">Overzicht live formats</h3>
        <ul style="margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.75; color: #251D1A;">
          <li style="margin-bottom: 6px;"><strong>Solo (Reau):</strong> Akoestische gitaar en zang, volledig zelfvoorzienend met eigen compacte geluidsapparatuur (ook op accu voor buitenlocaties).</li>
          <li style="margin-bottom: 6px;"><strong>Reau XL - Duo:</strong> Uitbreiding met bassist voor extra warmte en groove.</li>
          <li><strong>Reau XL - Trio:</strong> Uitbreiding met bassist en percussie voor een vollere bezetting op grotere events.</li>
        </ul>
      </div>

      <div style="background-color: #F5EFE6; padding: 16px 20px; border-radius: 10px; margin-bottom: 24px; font-size: 13px; line-height: 1.7; color: #251D1A;">
        <strong>Direct handig bij het programmeren:</strong><br>
        <a href="https://reaumusic.nl" style="color: #C86D51; text-decoration: none; font-weight: 600;">Website &amp; live video's</a>
        &nbsp;&bull;&nbsp;
        <a href="https://reaumusic.nl/pers.html" style="color: #C86D51; text-decoration: none; font-weight: 600;">Persfoto's &amp; media kit</a>
        &nbsp;&bull;&nbsp;
        <a href="mailto:${escapeHtml(publicEmail)}" style="color: #C86D51; text-decoration: none; font-weight: 600;">Direct een datum checken</a>
      </div>

      <p style="font-size: 14px; line-height: 1.6; color: #403833; margin: 0 0 24px 0;">
        Heb je al een concrete datum of vraag? Reageer gerust op deze e-mail of stuur een bericht naar <a href="mailto:${escapeHtml(publicEmail)}" style="color: #C86D51; text-decoration: none;">${escapeHtml(publicEmail)}</a>.
      </p>

      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 26px 0;">
        Met vriendelijke groet,<br>
        <strong>Ro Halfhide - Reau</strong><br>
        <span style="font-size: 12px; color: #6B6059;">Acoustic Soul &amp; Live Events</span>
      </p>

      <div style="border-top: 1px solid #EAE1D2; padding-top: 16px; text-align: center; font-size: 11px; line-height: 1.6; color: #6B6059;">
        Afmelden kan op elk moment via de afmeldlink in elke seizoensupdate of door even op deze mail te reageren.<br>
        <a href="https://reaumusic.nl/privacy" style="color: #6B6059; text-decoration: underline;">Privacyverklaring</a>
        &nbsp;&bull;&nbsp;
        <a href="https://reaumusic.nl" style="color: #C86D51; text-decoration: none;">reaumusic.nl</a>
      </div>
    </div>
  `;
}

function getNewsletterAdminNotificationHtml({
  email,
  firstName = '',
  organization = '',
  source = 'website'
}) {
  const formattedDate = new Date().toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const cleanFirstName = typeof firstName === 'string' && firstName.trim() ? firstName.trim() : 'Niet opgegeven';
  const cleanOrg = typeof organization === 'string' && organization.trim() ? organization.trim() : 'Niet opgegeven';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FDFBF7; padding: 24px; border-radius: 12px; color: #251D1A; border: 1px solid #EAE1D2;">
      <div style="border-bottom: 2px solid #C86D51; padding-bottom: 14px; margin-bottom: 18px;">
        <h2 style="color: #C86D51; margin: 0; font-size: 20px;">Nieuwe inschrijving Reau Updates</h2>
        <p style="margin: 4px 0 0 0; color: #6B6059; font-size: 13px;">Ontvangen op ${formattedDate}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
        <tr style="border-bottom: 1px solid #EAE1D2;">
          <td style="padding: 9px 0; font-weight: bold; width: 160px; color: #6B6059;">E-mail:</td>
          <td style="padding: 9px 0;"><a href="mailto:${escapeHtml(email)}" style="color: #C86D51; text-decoration: none; font-weight: 600;">${escapeHtml(email)}</a></td>
        </tr>
        <tr style="border-bottom: 1px solid #EAE1D2;">
          <td style="padding: 9px 0; font-weight: bold; color: #6B6059;">Voornaam:</td>
          <td style="padding: 9px 0; color: #251D1A;">${escapeHtml(cleanFirstName)}</td>
        </tr>
        <tr style="border-bottom: 1px solid #EAE1D2;">
          <td style="padding: 9px 0; font-weight: bold; color: #6B6059;">Organisatie / Locatie:</td>
          <td style="padding: 9px 0; color: #251D1A;">${escapeHtml(cleanOrg)}</td>
        </tr>
        <tr>
          <td style="padding: 9px 0; font-weight: bold; color: #6B6059;">Bron:</td>
          <td style="padding: 9px 0; color: #251D1A;">${escapeHtml(source)}</td>
        </tr>
      </table>

      <div style="text-align: center; padding-top: 14px; border-top: 1px solid #EAE1D2; font-size: 12px; color: #6B6059;">
        Klik op 'Beantwoorden' om direct contact op te nemen met <strong>${escapeHtml(email)}</strong>.
      </div>
    </div>
  `;
}

module.exports = {
  getNewsletterWelcomeHtml,
  getNewsletterAdminNotificationHtml
};
