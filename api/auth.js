const { configured, safeEqual, expectedToken, send } = require('./_lib');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!configured()) return send(res, 500, { error: 'not_configured' });
  const pin = req.body && typeof req.body.pin === 'string' ? req.body.pin.trim() : '';
  if (pin && pin.length <= 64 && safeEqual(pin, process.env.TEAM_PIN)) {
    return send(res, 200, { token: expectedToken() });
  }
  await sleep(700); // slows down guessing
  return send(res, 401, { error: 'wrong_pin' });
};
