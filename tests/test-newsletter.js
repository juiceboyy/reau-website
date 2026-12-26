/**
 * Newsletter & Booking Opt-In Test Suite for Reau Website
 * Verifies subscribe-newsletter.js, brevo-contacts.js, validation extensions,
 * and non-blocking booking opt-in using mocked global.fetch calls.
 */

const assert = require('assert');
const {
  validateOptionalName,
  validateOrganization,
  normalizeSource
} = require('../netlify/functions/utils/validation');
const { parseBrevoListId } = require('../netlify/functions/utils/brevo-contacts');
const { resetRateLimits } = require('../netlify/functions/utils/rate-limiter');
const { handler: subscribeHandler } = require('../netlify/functions/subscribe-newsletter');
const { handler: bookingHandler } = require('../netlify/functions/send-booking');

let totalTests = 0;
let passedTests = 0;

function runTest(description, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

async function runAsyncTest(description, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

function makeResponse(status, body = '') {
  const raw = typeof body === 'string' ? body : JSON.stringify(body);
  return { ok: status >= 200 && status < 300, status, json: async () => (raw ? JSON.parse(raw) : null), text: async () => raw };
}

function makePostEvent(ip, payload) {
  return { httpMethod: 'POST', headers: { 'content-type': 'application/json', 'client-ip': ip }, body: JSON.stringify(payload) };
}

function setupEnv() {
  Object.assign(process.env, {
    BREVO_API_KEY: 'test-brevo-key',
    BREVO_LIST_ID: '12',
    NEWSLETTER_SENDER_EMAIL: 'updates@reaumusic.nl',
    NEWSLETTER_SENDER_NAME: 'Reau Updates',
    NOTIFICATION_EMAIL: 'halfhide@gmail.com',
    PUBLIC_BOOKING_EMAIL: 'boekingen@reaumusic.nl'
  });
  delete process.env.TURNSTILE_SECRET_KEY;
}

function clearEnv() {
  ['BREVO_API_KEY', 'BREVO_LIST_ID', 'NEWSLETTER_SENDER_EMAIL', 'NEWSLETTER_SENDER_NAME', 'NOTIFICATION_EMAIL', 'PUBLIC_BOOKING_EMAIL', 'TURNSTILE_SECRET_KEY']
    .forEach((k) => delete process.env[k]);
}

console.log('--- 1. Testing Newsletter Validation Helpers ---');
runTest('validateOptionalName allows empty values and rejects gibberish', () => {
  assert.strictEqual(validateOptionalName('').valid, true);
  assert.strictEqual(validateOptionalName('   ').valid, true);
  assert.strictEqual(validateOptionalName('Sanne').valid, true);
  assert.strictEqual(validateOptionalName('RKuQcpyCXNCryQkuqDjoqaG').valid, false);
});

runTest('validateOrganization allows empty values and rejects spam URLs/tags', () => {
  assert.strictEqual(validateOrganization('').valid, true);
  assert.strictEqual(validateOrganization('De Nieuwe KHL').valid, true);
  assert.strictEqual(validateOrganization('https://spam.ru').valid, false);
  assert.strictEqual(validateOrganization('<script>x</script>').valid, false);
});

runTest('normalizeSource whitelists known sources and defaults to website', () => {
  assert.strictEqual(normalizeSource('perskit'), 'perskit');
  assert.strictEqual(normalizeSource('KAART'), 'kaart');
  assert.strictEqual(normalizeSource('unknown-source'), 'website');
});

runTest('parseBrevoListId accepts positive integers only', () => {
  assert.strictEqual(parseBrevoListId('12'), 12);
  assert.strictEqual(parseBrevoListId('0'), null);
  assert.strictEqual(parseBrevoListId('abc'), null);
  assert.strictEqual(parseBrevoListId(''), null);
});

console.log('\n--- 2. Testing subscribe-newsletter Handler & Brevo Flow ---');
(async () => {
  const originalFetch = global.fetch;

  await runAsyncTest('GET returns Turnstile configuration', async () => {
    const res = await subscribeHandler({ httpMethod: 'GET' });
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(typeof JSON.parse(res.body).turnstileSiteKey, 'string');
  });

  await runAsyncTest('Honeypot trap drops request silently with HTTP 200', async () => {
    resetRateLimits();
    const res = await subscribeHandler(makePostEvent('20.0.0.1', { email: 'bot@example.com', 'bot-field': 'trap' }));
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(JSON.parse(res.body).success, true);
  });

  await runAsyncTest('Velocity guard drops instant submission silently with HTTP 200', async () => {
    resetRateLimits();
    const res = await subscribeHandler(makePostEvent('20.0.0.2', { email: 'bot@example.com', fill_time_ms: 200 }));
    assert.strictEqual(res.statusCode, 200);
  });

  await runAsyncTest('Rejects invalid email, disposable email, gibberish name, and spam org', async () => {
    resetRateLimits();
    assert.strictEqual((await subscribeHandler(makePostEvent('20.0.0.3', { email: 'spam@mailinator.com', fill_time_ms: 4000 }))).statusCode, 400);
    resetRateLimits();
    assert.strictEqual((await subscribeHandler(makePostEvent('20.0.0.4', { email: 'boeker@podium.nl', first_name: 'RKuQcpyCXNCryQkuqDjoqaG', fill_time_ms: 4000 }))).statusCode, 400);
    resetRateLimits();
    assert.strictEqual((await subscribeHandler(makePostEvent('20.0.0.5', { email: 'boeker@podium.nl', organization: 'https://spam.xyz', fill_time_ms: 4000 }))).statusCode, 400);
  });

  await runAsyncTest('Enforces rate limit on burst requests (HTTP 429)', async () => {
    resetRateLimits();
    setupEnv();
    global.fetch = async (url, opts) => {
      if (opts && opts.method === 'GET') return makeResponse(404, {});
      if (url.includes('/v3/contacts')) return makeResponse(201, { id: 1 });
      return makeResponse(201, { messageId: 'm1' });
    };
    const payload = makePostEvent('20.0.0.6', { email: 'burst@podium.nl', fill_time_ms: 4000 });
    assert.strictEqual((await subscribeHandler(payload)).statusCode, 200);
    assert.strictEqual((await subscribeHandler(payload)).statusCode, 429);
  });

  await runAsyncTest('Enforces Turnstile token when TURNSTILE_SECRET_KEY is set', async () => {
    resetRateLimits();
    setupEnv();
    process.env.TURNSTILE_SECRET_KEY = 'real_secret_key';
    const res = await subscribeHandler(makePostEvent('20.0.0.7', { email: 'boeker@podium.nl', fill_time_ms: 4000 }));
    assert.strictEqual(res.statusCode, 400);
    assert.match(JSON.parse(res.body).error, /Beveiligingscontrole/);
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  await runAsyncTest('New subscriber: GET 404 -> POST 201 -> welcome + admin SMTP sent', async () => {
    resetRateLimits();
    setupEnv();
    const calls = [];
    global.fetch = async (url, opts) => {
      calls.push({ url, method: opts.method, body: opts.body ? JSON.parse(opts.body) : null });
      if (opts.method === 'GET') return makeResponse(404, { code: 'document_not_found' });
      if (url === 'https://api.brevo.com/v3/contacts' && opts.method === 'POST') return makeResponse(201, { id: 101 });
      if (url === 'https://api.brevo.com/v3/smtp/email' && opts.method === 'POST') return makeResponse(201, { messageId: 'smtp-1' });
      return makeResponse(500, {});
    };

    const res = await subscribeHandler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json', 'client-ip': '20.0.0.8' },
      body: JSON.stringify({
        email: 'Sanne@Podium.nl',
        first_name: 'Sanne',
        organization: 'Podium Oost',
        source: 'perskit',
        fill_time_ms: 4000
      })
    });

    assert.strictEqual(res.statusCode, 200);
    const json = JSON.parse(res.body);
    assert.strictEqual(json.alreadySubscribed, false);
    assert.strictEqual(calls.length, 3);
    assert.deepStrictEqual(calls[1].body.listIds, [12]);
    assert.strictEqual(calls[1].body.attributes.BRON, 'perskit');
    assert.strictEqual(calls[1].body.attributes.ORGANISATIE, 'Podium Oost');
    assert.strictEqual(calls[2].body.sender.email, 'updates@reaumusic.nl');
    assert.strictEqual(calls[2].body.sender.name, 'Reau Updates');
    assert.strictEqual(calls[2].body.messageVersions[0].replyTo.email, 'boekingen@reaumusic.nl');
    assert.strictEqual(calls[2].body.messageVersions[1].to[0].email, 'halfhide@gmail.com');
  });

  await runAsyncTest('Existing Brevo contact NOT on listId: GET 200 -> POST 204 -> SMTP sent', async () => {
    resetRateLimits();
    setupEnv();
    const calls = [];
    global.fetch = async (url, opts) => {
      calls.push({ url, method: opts.method, body: opts.body ? JSON.parse(opts.body) : null });
      if (opts.method === 'GET') return makeResponse(200, { email: 'oud@event.nl', listIds: [99] });
      if (url === 'https://api.brevo.com/v3/contacts') return makeResponse(204, '');
      if (url === 'https://api.brevo.com/v3/smtp/email') return makeResponse(201, { messageId: 'smtp-2' });
      return makeResponse(500, {});
    };

    const res = await subscribeHandler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json', 'client-ip': '20.0.0.9' },
      body: JSON.stringify({ email: 'oud@event.nl', source: 'updates', fill_time_ms: 4000 })
    });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(JSON.parse(res.body).alreadySubscribed, false);
    assert.strictEqual(calls.filter((c) => c.url.includes('/v3/smtp/email')).length, 1);
  });

  await runAsyncTest('Already subscribed contact: GET 200 with listId -> POST 204 -> NO SMTP email', async () => {
    resetRateLimits();
    setupEnv();
    const calls = [];
    global.fetch = async (url, opts) => {
      calls.push({ url, method: opts.method, body: opts.body ? JSON.parse(opts.body) : null });
      if (opts.method === 'GET') return makeResponse(200, { email: 'lid@event.nl', listIds: [12] });
      if (url === 'https://api.brevo.com/v3/contacts') return makeResponse(204, '');
      return makeResponse(500, {});
    };

    const res = await subscribeHandler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json', 'client-ip': '20.0.0.10' },
      body: JSON.stringify({ email: 'lid@event.nl', first_name: 'Mark', fill_time_ms: 4000 })
    });

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(JSON.parse(res.body).alreadySubscribed, true);
    assert.strictEqual(calls.filter((c) => c.url.includes('/v3/smtp/email')).length, 0);
    assert.strictEqual(calls[1].body.attributes.FIRSTNAME, 'Mark');
    assert.strictEqual(calls[1].body.attributes.ORGANISATIE, undefined);
  });

  await runAsyncTest('Booking with newsletter_opt_in=true syncs Brevo contact without extra welcome mail', async () => {
    resetRateLimits();
    setupEnv();
    const calls = [];
    global.fetch = async (url, opts) => {
      calls.push({ url, method: opts.method, body: opts.body ? JSON.parse(opts.body) : null });
      if (url === 'https://api.brevo.com/v3/smtp/email') return makeResponse(201, { messageId: 'booking-1' });
      if (opts.method === 'GET') return makeResponse(404, {});
      if (url === 'https://api.brevo.com/v3/contacts') return makeResponse(201, { id: 202 });
      return makeResponse(500, {});
    };

    const res = await bookingHandler({
      httpMethod: 'POST',
      headers: { 'content-type': 'application/json', 'client-ip': '20.0.0.11' },
      body: JSON.stringify({
        name: 'Lisa Bakker',
        email: 'lisa@eventbureau.nl',
        location: 'Utrecht',
        event_date: '2027-06-15',
        newsletter_opt_in: true,
        fill_time_ms: 6000
      })
    });

    assert.strictEqual(res.statusCode, 200);
    const smtpCalls = calls.filter((c) => c.url.includes('/v3/smtp/email'));
    assert.strictEqual(smtpCalls.length, 1);
    assert.match(smtpCalls[0].body.messageVersions[0].htmlContent, /Aangemeld/);
    assert.match(smtpCalls[0].body.messageVersions[1].htmlContent, /seizoensupdates/);
    const contactCall = calls.find((c) => c.url === 'https://api.brevo.com/v3/contacts');
    assert.ok(contactCall);
    assert.strictEqual(contactCall.body.attributes.BRON, 'boeking');
    assert.strictEqual(contactCall.body.attributes.FIRSTNAME, 'Lisa');
    assert.strictEqual(contactCall.body.attributes.ORGANISATIE, 'Utrecht');
  });

  global.fetch = originalFetch;
  clearEnv();

  console.log(`\nResults: ${passedTests}/${totalTests} tests passed.\n`);
  if (passedTests === totalTests) {
    console.log('ALL NEWSLETTER TESTS PASSED SUCCESSFULLY!\n');
  } else {
    process.exit(1);
  }
})();
