/**
 * Netlify Serverless Function: send-booking
 * Dispatches booking notifications to Ro Halfhide (halfhide@gmail.com)
 * and confirmation emails to the applicant using Brevo API.
 * Hardened with honeypot traps, Cloudflare Turnstile verification, rate limiting, and strict input validation.
 */

const {
  isHoneypotTriggered,
  validateName,
  validateEmail,
  validateEventDate,
  validateLocation,
  validatePhone,
  validateMessage,
  isSubmissionTooFast,
  verifyTurnstileToken
} = require('./utils/validation');

const { checkRateLimit } = require('./utils/rate-limiter');
const { getArtistEmailHtml, getClientEmailHtml } = require('./utils/email-templates');
const { parseRequestBody, getClientIp, jsonResponse } = require('./utils/request-helpers');
const { parseBrevoListId, upsertBrevoContact } = require('./utils/brevo-contacts');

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

    // 1. Honeypot check - Trap bots silently without sending emails
    if (isHoneypotTriggered(data)) {
      console.warn('[SECURITY] Bot submission trapped by honeypot. Request dropped.');
      return jsonResponse(200, {
        success: true,
        message: 'Aanvraag succesvol ontvangen.'
      });
    }

    // 2. Velocity check - Bot fill speed anomaly (< 1500ms)
    if (isSubmissionTooFast(data.fill_time_ms)) {
      console.warn('[SECURITY] Bot submission trapped by velocity guard. Request dropped.');
      return jsonResponse(200, {
        success: true,
        message: 'Aanvraag succesvol ontvangen.'
      });
    }

    const {
      name,
      email,
      phone = 'Niet opgegeven',
      event_date = 'Nader te bepalen',
      location = 'Niet opgegeven',
      event_type = 'Particulier',
      format = 'Solo',
      sets = '3 uur',
      message = '',
      gekozen_configuratie = '',
      newsletter_opt_in = false,
      cf_turnstile_response,
      turnstile_token
    } = data;

    const newsletterOptIn =
      newsletter_opt_in === true ||
      newsletter_opt_in === 'true' ||
      newsletter_opt_in === 'on' ||
      newsletter_opt_in === '1';

    // 3. Rate limiting check
    const rateCheck = checkRateLimit(clientIp, email);
    if (!rateCheck.allowed) {
      return jsonResponse(rateCheck.status || 429, { error: rateCheck.error });
    }

    // 4. Strict input validations
    const nameCheck = validateName(name);
    if (!nameCheck.valid) return jsonResponse(400, { error: nameCheck.error });

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return jsonResponse(400, { error: emailCheck.error });

    const dateCheck = validateEventDate(event_date);
    if (!dateCheck.valid) return jsonResponse(400, { error: dateCheck.error });

    const locationCheck = validateLocation(location);
    if (!locationCheck.valid) return jsonResponse(400, { error: locationCheck.error });

    const phoneCheck = validatePhone(phone);
    if (!phoneCheck.valid) return jsonResponse(400, { error: phoneCheck.error });

    const messageCheck = validateMessage(message);
    if (!messageCheck.valid) return jsonResponse(400, { error: messageCheck.error });

    // 5. Cloudflare Turnstile verification
    const token = cf_turnstile_response || turnstile_token || data['cf-turnstile-response'];
    const turnstileResult = await verifyTurnstileToken(token, clientIp);
    if (!turnstileResult.success) {
      console.warn('[SECURITY] Turnstile verification failed:', turnstileResult['error-codes'] || turnstileResult.error);
      return jsonResponse(400, {
        error: 'Beveiligingscontrole mislukt. Vernieuw de pagina en probeer het opnieuw.'
      });
    }

    // 6. Validate Brevo credentials before sending
    const brevoApiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.SENDER_EMAIL || 'info@haagseopenmic.nl';
    const notificationEmail = process.env.NOTIFICATION_EMAIL || process.env.ARTIST_EMAIL || 'halfhide@gmail.com';
    const publicBookingEmail = process.env.PUBLIC_BOOKING_EMAIL || 'boekingen@reaumusic.nl';

    if (!brevoApiKey) {
      console.error('BREVO_API_KEY is niet ingesteld in environment variables.');
      return jsonResponse(500, { error: 'E-mailservice configuratie ontbreekt (BREVO_API_KEY).' });
    }

    // 7. Construct email payload
    const configLabel = gekozen_configuratie || `${format} • ${sets} • ${event_type}`;
    const emailPayloadData = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      event_date,
      location: location.trim(),
      event_type,
      format,
      sets,
      message: message.trim(),
      configLabel,
      newsletterOptIn
    };

    const artistHtml = getArtistEmailHtml(emailPayloadData, publicBookingEmail);
    const clientHtml = getClientEmailHtml(emailPayloadData, publicBookingEmail);

    const brevoPayload = {
      sender: { name: 'Reau Boekingen', email: senderEmail },
      subject: `Boekingsaanvraag Reau: ${name} (${format})`,
      htmlContent: artistHtml,
      messageVersions: [
        {
          to: [{ email: notificationEmail, name: 'Ro Halfhide' }],
          replyTo: { email: email.trim(), name: name.trim() },
          subject: `Boekingsaanvraag Reau: ${name} (${format}, ${event_date})`,
          htmlContent: artistHtml
        },
        {
          to: [{ email: email.trim(), name: name.trim() }],
          replyTo: { email: publicBookingEmail, name: 'Reau Boekingen' },
          subject: 'Ontvangstbevestiging boekingsaanvraag Reau',
          htmlContent: clientHtml
        }
      ]
    };

    // 8. Send transactional emails via Brevo
    const brevoResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': brevoApiKey,
        'content-type': 'application/json'
      },
      body: JSON.stringify(brevoPayload)
    });

    const resText = await brevoResponse.text();
    let resJson;
    try {
      resJson = JSON.parse(resText);
    } catch (e) {
      resJson = { raw: resText };
    }

    if (!brevoResponse.ok) {
      console.error('Brevo API Error:', resJson);
      return jsonResponse(500, {
        error: 'Fout bij verzenden via e-mailservice.',
        details: resJson
      });
    }

    // 9. Optional non-blocking mailinglist sync when user checked the opt-in box
    if (newsletterOptIn) {
      const brevoListId = parseBrevoListId(process.env.BREVO_LIST_ID);
      if (brevoListId) {
        try {
          const firstName = name.trim().split(/\s+/)[0] || '';
          const organization = location && location.trim() !== 'Niet opgegeven' ? location.trim() : '';
          const contactResult = await upsertBrevoContact({
            apiKey: brevoApiKey,
            listId: brevoListId,
            email: email.trim(),
            firstName,
            organization,
            source: 'boeking'
          });
          if (!contactResult.ok) {
            console.error('Non-blocking Brevo contact sync failed for booking opt-in:', contactResult.details);
          }
        } catch (syncErr) {
          console.error('Non-blocking Brevo contact sync error for booking opt-in:', syncErr.message);
        }
      } else {
        console.warn('Booking newsletter opt-in requested, but BREVO_LIST_ID is not configured.');
      }
    }

    return jsonResponse(200, {
      success: true,
      message: 'Aanvraag succesvol verstuurd en bevestiging gemaild.'
    });
  } catch (err) {
    console.error('Server error in send-booking:', err);
    return jsonResponse(500, { error: err.message || 'Onbekende fout' });
  }
};
