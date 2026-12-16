const { configured, send, authorized, callScript } = require('./_lib');

const ID = /^[A-Za-z0-9_-]{1,48}$/;
const UNITS = ['box', 'pack', 'bottle', 'roll', 'tub', 'jug'];
const GLYPHS = ['box', 'bottle', 'cup', 'roll'];
const TYPES = ['open', 'restock'];

// Names are stored as plain text; strip leading characters a spreadsheet could read as a formula.
const text = (v, max) => {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/^[=+\-@]+/, '').trim();
  return s.length > 0 && s.length <= max ? s : null;
};
const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);
const id = (v) => (typeof v === 'string' && ID.test(v) ? v : null);

// Builds a clean request from known fields only. Returns null when anything is off.
function build(body) {
  switch (body.action) {
    case 'addProduct': {
      const p = body.product || {};
      const out = {
        id: id(p.id), name: text(p.name, 40),
        unit: UNITS.includes(p.unit) ? p.unit : null,
        glyph: GLYPHS.includes(p.glyph) ? p.glyph : null,
        left: int(p.left, 999), par: int(p.par, 99),
      };
      return Object.values(out).every((v) => v !== null) ? { action: 'addProduct', product: out } : null;
    }
    case 'setPar': {
      const pid = id(body.id), par = int(body.par, 99);
      return pid && par !== null ? { action: 'setPar', id: pid, par } : null;
    }
    case 'removeProduct': {
      const pid = id(body.id);
      return pid ? { action: 'removeProduct', id: pid } : null;
    }
    case 'addStaff': {
      const s = body.staff || {};
      const out = { id: id(s.id), name: text(s.name, 24) };
      return out.id && out.name ? { action: 'addStaff', staff: out } : null;
    }
    case 'removeStaff': {
      const sid = id(body.id);
      return sid ? { action: 'removeStaff', id: sid } : null;
    }
    case 'log': {
      const l = body.log || {};
      const out = {
        id: id(l.id), productId: id(l.productId), staff: text(l.staff, 24),
        type: TYPES.includes(l.type) ? l.type : null, left: int(l.left, 999),
      };
      return Object.values(out).every((v) => v !== null) ? { action: 'log', log: out } : null;
    }
    case 'undoLog': {
      const out = { logId: id(body.logId), productId: id(body.productId), prev: int(body.prev, 999) };
      return Object.values(out).every((v) => v !== null) ? { action: 'undoLog', ...out } : null;
    }
    default:
      return null;
  }
}

module.exports = async (req, res) => {
  if (!configured()) return send(res, 500, { error: 'not_configured' });
  if (!authorized(req)) return send(res, 401, { error: 'auth' });
  try {
    if (req.method === 'GET') return send(res, 200, await callScript({ action: 'list' }));
    if (req.method === 'POST') {
      const clean = build(req.body && typeof req.body === 'object' ? req.body : {});
      if (!clean) return send(res, 400, { error: 'bad_request' });
      return send(res, 200, await callScript(clean));
    }
    return send(res, 405, { error: 'method' });
  } catch (e) {
    console.error('data api failed:', e && e.message);
    return send(res, 502, { error: 'upstream' });
  }
};
