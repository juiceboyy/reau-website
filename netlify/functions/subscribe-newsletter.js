/**
 * Netlify Serverless Function: subscribe-newsletter
 * Handles B2B mailinglist signups for Reau Updates via Brevo Contacts API.
 * Dispatches a welcome email to new list subscribers and an internal notification to Ro Halfhide.
 * Hardened with honeypots, velocity guard, rate limiting, Cloudflare Turnstile, and input validation.
 */

const {
  isHoneypotTriggered,
  validateEmail,
  validateOptionalName,
  validateOrganization,
  normalizeSource,
  isSubmissionTooFast,
  verifyTurnstileToken
} = require('./utils/validation');

const { checkRateLimit } = require('./utils/rate-limiter');
const { parseRequestBody, getClientIp, jsonResponse } = require('./utils/request-helpers');
const { parseBrevoListId, upsertBrevoContact } = require('./utils/brevo-contacts');
const {
  getNewsletterWelcomeHtml,
  getNewsletterAdminNotificationHtml
} = require('./utils/newsletter-email-templates');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return jsonResponse(200, { ok: true });
  }

  // Provide public configuration (Turnstile site key) to client dynamically
  if (event.httpMethod === 'GET') {
    return jsonResponse(200, {
      turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '',
      isTurnstileActive: Boolean(process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY)
    });
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method Not Allowed' });
  }

  try {
    const data = parseRequestBody(event);
    const clientIp = getClientIp(event);

    // 1. Honeypot trap - silently drop bots
    if (isHoneypotTriggered(data)) {
      console.warn('[SECURITY] Newsletter bot trapped by honeypot. Request dropped.');
      return jsonResponse(200, {
        success: true,
        alreadySubscribed: false,
        message: 'Aanmelding ontvangen.'
      });
    }

    // 2. Velocity guard - trap instant bot submissions (< 1500ms)
    if (isSubmissionTooFast(data.fill_time_ms)) {
      console.warn('[SECURITY] Newsletter bot trapped by velocity guard. Request dropped.');
      return jsonResponse(200, {
        success: true,
        alreadySubscribed: false,
        message: 'Aanmelding ontvangen.'
      });
    }

    const {
      email,
      first_name = '',
      organization = '',
      source = 'website',
      cf_turnstile_response,
      turnstile_token
    } = data;

    // 3. Rate limiting check
    const rateCheck = checkRateLimit(clientIp, email);
    if (!rateCheck.allowed) {
      return jsonResponse(rateCheck.status || 429, { error: rateCheck.error });
    }

    // 4. Strict input validation
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return jsonResponse(400, { error: emailCheck.error });
    }

    const firstNameCheck = validateOptionalName(first_name);
    if (!firstNameCheck.valid) {
      return jsonResponse(400, { error: firstNameCheck.error });
    }

    const organizationCheck = validateOrganization(organization);
    if (!organizationCheck.valid) {
      return jsonResponse(400, { error: organizationCheck.error });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanFirstName = typeof first_name === 'string' ? first_name.trim() : '';
    const cleanOrganization = typeof organization === 'string' ? organization.trim() : '';
    const cleanSource = normalizeSource(source);

    // 5. Cloudflare Turnstile verification
    const token = cf_turnstile_response || turnstile_token || data['cf-turnstile-response'];
    const turnstileResult = await verifyTurnstileToken(token, clientIp);
    if (!turnstileResult.success) {
      console.warn('[SECURITY] Newsletter Turnstile failed:', turnstileResult['error-codes'] || turnstileResult.error);
      return jsonResponse(400, {
        error: 'Beveiligingscontrole mislukt. Vernieuw de pagina en probeer het opnieuw.'
      });
    }

    // 6. Validate Brevo credentials and list ID
    const brevoApiKey = process.env.BREVO_API_KEY;
    const brevoListId = parseBrevoListId(process.env.BREVO_LIST_ID);
    const senderEmail = process.env.NEWSLETTER_SENDER_EMAIL || 'updates@reaumusic.nl';
    const senderName = process.env.NEWSLETTER_SENDER_NAME || 'Reau Updates';
    const notificationEmail = process.env.NOTIFICATION_EMAIL || process.env.ARTIST_EMAIL || 'halfhide@gmail.com';
    const publicBookingEmail = process.env.PUBLIC_BOOKING_EMAIL || 'boekingen@reaumusic.nl';

    if (!brevoApiKey) {
      console.error('BREVO_API_KEY is niet ingesteld in environment variables.');
      return jsonResponse(500, { error: 'E-mailservice configuratie ontbreekt (BREVO_API_KEY).' });
    }

    if (!brevoListId) {
      console.error('BREVO_LIST_ID ontbreekt of is geen geldig numeriek lijst-ID.');
      return jsonResponse(500, { error: 'Mailinglist configuratie ontbreekt (BREVO_LIST_ID).' });
    }

    // 7. Upsert contact in Brevo
    const upsertResult = await upsertBrevoContact({
      apiKey: brevoApiKey,
      listId: brevoListId,
      email: cleanEmail,
      firstName: cleanFirstName,
      organization: cleanOrganization,
      source: cleanSource
    });

    if (!upsertResult.ok) {
      console.error('Brevo Contacts API Error:', upsertResult.details);
      return jsonResponse(500, {
        error: 'Opslaan van je aanmelding is niet gelukt. Probeer het later opnieuw.',
        details: upsertResult.details
      });
    }

    // 8. Do not send duplicate welcome/admin emails if already subscribed to this list
    if (upsertResult.alreadySubscribed) {
      return jsonResponse(200, {
        success: true,
        alreadySubscribed: true,
        message: 'Je staat al op de lijst voor Reau Updates. Eventuele nieuwe gegevens zijn bijgewerkt.'
      });
    }

    // 9. Dispatch welcome email + internal admin notification
    const welcomeHtml = getNewsletterWelcomeHtml({
      firstName: cleanFirstName,
      organization: cleanOrganization,
      publicEmail: publicBookingEmail
    });

    const adminHtml = getNewsletterAdminNotificationHtml({
      email: cleanEmail,
      firstName: cleanFirstName,
      organization: cleanOrganization,
      source: cleanSource
    });

    const subscriberRecipient = cleanFirstName
      ? { email: cleanEmail, name: cleanFirstName }
      : { email: cleanEmail };

    const brevoPayload = {
      sender: { name: senderName, email: senderEmail },
      subject: 'Welkom bij Reau Updates',
      htmlContent: welcomeHtml,
      messageVersions: [
        {
          to: [subscriberRecipient],
          replyTo: { email: publicBookingEmail, name: 'Ro Halfhide - Reau' },
          subject: 'Welkom bij Reau Updates',
          htmlContent: welcomeHtml
        },
        {
          to: [{ email: notificationEmail, name: 'Ro Halfhide' }],
          replyTo: { email: cleanEmail, name: cleanFirstName || cleanEmail },
          subject: `Nieuwe inschrijving Reau Updates (${cleanSource})`,
          htmlContent: adminHtml
        }
      ]
    };

    const smtpResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': brevoApiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify(brevoPayload)
    });

    const smtpText = await smtpResponse.text();
    let smtpJson;
    try {
      smtpJson = JSON.parse(smtpText);
    } catch (e) {
      smtpJson = { raw: smtpText };
    }

    if (!smtpResponse.ok) {
      console.error('Brevo SMTP Error in subscribe-newsletter:', smtpJson);
      return jsonResponse(500, {
        error: 'Je aanmelding is opgeslagen, maar de welkomstmail kon niet worden verstuurd.',
        details: smtpJson
      });
    }

    return jsonResponse(200, {
      success: true,
      alreadySubscribed: false,
      message: 'Bedankt voor je aanmelding. Je ontvangt zo een bevestiging per e-mail.'
    });
  } catch (err) {
    console.error('Server error in subscribe-newsletter:', err);
    return jsonResponse(500, { error: err.message || 'Onbekende fout' });
  }
};
