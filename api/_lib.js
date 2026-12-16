const crypto = require('crypto');

function configured() {
  return Boolean(process.env.TEAM_PIN && process.env.SCRIPT_SECRET && process.env.APPS_SCRIPT_URL);
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// The token a device stores after the PIN is accepted. Changing TEAM_PIN or SCRIPT_SECRET signs every device out.
function expectedToken() {
  return crypto
    .createHmac('sha256', process.env.SCRIPT_SECRET)
    .update('spa-supplies:' + process.env.TEAM_PIN)
    .digest('hex');
}

function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

function authorized(req) {
  const t = req.headers['x-team-token'];
  return typeof t === 'string' && safeEqual(t, expectedToken());
}

async function callScript(payload) {
  const r = await fetch(process.env.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'content-type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, secret: process.env.SCRIPT_SECRET }),
    redirect: 'follow',
  });
  if (!r.ok) throw new Error('script http ' + r.status);
  const data = await r.json();
  if (data && data.error) throw new Error('script ' + data.error);
  return data;
}

module.exports = { configured, safeEqual, expectedToken, send, authorized, callScript };
