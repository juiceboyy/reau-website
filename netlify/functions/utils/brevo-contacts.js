/**
 * Netlify Function Utilities - Brevo Contacts API Helper
 * Manages B2B mailinglist contacts with list membership detection and safe attribute updates.
 */

const BREVO_CONTACTS_BASE_URL = 'https://api.brevo.com/v3/contacts';

function parseBrevoListId(rawValue) {
  if (rawValue === undefined || rawValue === null) return null;
  const trimmed = String(rawValue).trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function checkListMembership(apiKey, normalizedEmail, listId) {
  try {
    const res = await fetchWithTimeout(
      `${BREVO_CONTACTS_BASE_URL}/${encodeURIComponent(normalizedEmail)}`,
      {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'api-key': apiKey
        }
      },
      4000
    );

    if (res.status === 404) {
      return false;
    }

    if (res.status === 200) {
      const contact = await res.json().catch(() => null);
      const listIds = contact && Array.isArray(contact.listIds) ? contact.listIds : [];
      return listIds.includes(listId);
    }

    console.warn(`Brevo contact lookup status ${res.status} for list check.`);
    return false;
  } catch (err) {
    console.warn('Brevo contact lookup failed, continuing with upsert:', err.message);
    return false;
  }
}

async function upsertBrevoContact({
  apiKey,
  listId,
  email,
  firstName = '',
  organization = '',
  source = 'website'
}) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanFirstName = typeof firstName === 'string' ? firstName.trim() : '';
  const cleanOrganization = typeof organization === 'string' ? organization.trim() : '';

  const alreadySubscribed = await checkListMembership(apiKey, normalizedEmail, listId);

  const attributes = {};
  if (!alreadySubscribed) {
    attributes.BRON = source;
    attributes.OPTIN_DATUM = new Date().toISOString().slice(0, 10);
  }
  if (cleanFirstName) {
    attributes.FIRSTNAME = cleanFirstName;
  }
  if (cleanOrganization) {
    attributes.ORGANISATIE = cleanOrganization;
  }

  const payload = {
    email: normalizedEmail,
    attributes,
    listIds: [listId],
    updateEnabled: true
  };

  try {
    const res = await fetchWithTimeout(
      BREVO_CONTACTS_BASE_URL,
      {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'api-key': apiKey,
          'content-type': 'application/json'
        },
        body: JSON.stringify(payload)
      },
      5000
    );

    if (res.status === 201 || res.status === 204 || res.ok) {
      return { ok: true, alreadySubscribed };
    }

    const resText = await res.text().catch(() => '');
    let details;
    try {
      details = resText ? JSON.parse(resText) : {};
    } catch (e) {
      details = { raw: resText };
    }

    return {
      ok: false,
      status: res.status,
      details
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      details: { message: err.message || 'Brevo Contacts API timeout of netwerkfout' }
    };
  }
}

module.exports = {
  parseBrevoListId,
  upsertBrevoContact
};
