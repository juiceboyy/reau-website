/**
 * Netlify Function Utilities - HTTP Request & Response Helpers
 * Shared CORS headers, body parsing, client IP extraction, and JSON response formatting.
 */

const querystring = require('querystring');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json'
};

function parseRequestBody(event) {
  let rawBody = (event && event.body) || '';
  if (event && event.isBase64Encoded && rawBody) {
    rawBody = Buffer.from(rawBody, 'base64').toString('utf8');
  }

  const headers = (event && event.headers) || {};
  const contentType = headers['content-type'] || headers['Content-Type'] || '';
  if (contentType.includes('application/x-www-form-urlencoded')) {
    return querystring.parse(rawBody);
  }

  try {
    return JSON.parse(rawBody || '{}');
  } catch (e) {
    return querystring.parse(rawBody);
  }
}

function getClientIp(event) {
  if (!event || !event.headers) return undefined;
  return (
    event.headers['x-nf-client-connection-ip'] ||
    event.headers['client-ip'] ||
    (event.headers['x-forwarded-for'] ? event.headers['x-forwarded-for'].split(',')[0].trim() : undefined)
  );
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(payload)
  };
}

module.exports = {
  CORS_HEADERS,
  parseRequestBody,
  getClientIp,
  jsonResponse
};
