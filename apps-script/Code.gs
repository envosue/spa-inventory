/**
 * Spa supply log: Google Sheet backend.
 * Paste into Extensions > Apps Script in the Sheet. Run setup() once, then deploy as a Web app
 * (Execute as: Me, Who has access: Anyone). The Vercel API is the only caller and sends SECRET with every request.
 */
const COLS = {
  Products: ['id', 'name', 'unit', 'glyph', 'left', 'par'],
  Staff: ['id', 'name'],
  Logs: ['id', 'productId', 'productName', 'staff', 'type', 'left', 'unit', 'at']
};
const NUMERIC = { left: true, par: true };
const MAX_LOG_ROWS_SENT = 500;
const SAMPLE = {
 "products": [
  {
   "id": "alcohol",
   "name": "Isopropyl alcohol",
   "unit": "bottle",
   "glyph": "bottle",
   "left": 2,
   "par": 1
  },
  {
   "id": "coffee-16",
   "name": "Coffee cups 16 oz",
   "unit": "pack",
   "glyph": "cup",
   "left": 12,
   "par": 5
  },
  {
   "id": "coffee-20",
   "name": "Coffee cups 20 oz",
   "unit": "pack",
   "glyph": "cup",
   "left": 1,
   "par": 3
  },
  {
   "id": "detergent",
   "name": "Detergent (Ultra Clean)",
   "unit": "bottle",
   "glyph": "bottle",
   "left": 2,
   "par": 1
  },
  {
   "id": "hand-towel",
   "name": "Hand towel roll",
   "unit": "roll",
   "glyph": "roll",
   "left": 2,
   "par": 1
  },
  {
   "id": "hand-wash",
   "name": "Hand wash",
   "unit": "bottle",
   "glyph": "bottle",
   "left": 1,
   "par": 2
  },
  {
   "id": "massage-gel",
   "name": "Massage gel",
   "unit": "box",
   "glyph": "box",
   "left": 3,
   "par": 2
  },
  {
   "id": "massage-lotion",
   "name": "Massage lotion",
   "unit": "box",
   "glyph": "bottle",
   "left": 2,
   "par": 1
  },
  {
   "id": "massage-oil",
   "name": "Massage oil",
   "unit": "box",
   "glyph": "bottle",
   "left": 1,
   "par": 2
  },
  {
   "id": "oxy",
   "name": "Oxy Power (Bright)",
   "unit": "box",
   "glyph": "box",
   "left": 2,
   "par": 1
  },
  {
   "id": "paper-towel",
   "name": "Paper towel",
   "unit": "roll",
   "glyph": "roll",
   "left": 2,
   "par": 1
  },
  {
   "id": "toilet-paper",
   "name": "Toilet paper",
   "unit": "roll",
   "glyph": "roll",
   "left": 6,
   "par": 4
  },
  {
   "id": "water-cups",
   "name": "Plastic water cups",
   "unit": "pack",
   "glyph": "cup",
   "left": 0,
   "par": 2
  }
 ],
 "staff": [
  {
   "id": "hetal",
   "name": "Hetal"
  },
  {
   "id": "jess",
   "name": "Jess"
  },
  {
   "id": "karishma",
   "name": "Karishma"
  },
  {
   "id": "sarita",
   "name": "Sarita"
  },
  {
   "id": "satvi",
   "name": "Satvi"
  },
  {
   "id": "sharad",
   "name": "Sharad"
  },
  {
   "id": "yatri",
   "name": "Yatri"
  }
 ],
 "logs": [
  {
   "id": "l01",
   "productId": "massage-gel",
   "staff": "Jess",
   "type": "open",
   "left": 3,
   "at": "2026-10-19T12:28:00-06:00",
   "productName": "Massage gel",
   "unit": "box"
  },
  {
   "id": "l02",
   "productId": "coffee-16",
   "staff": "Satvi",
   "type": "open",
   "left": 17,
   "at": "2026-10-23T14:14:00-06:00",
   "productName": "Coffee cups 16 oz",
   "unit": "pack"
  },
  {
   "id": "l03",
   "productId": "coffee-20",
   "staff": "Satvi",
   "type": "open",
   "left": 1,
   "at": "2026-10-23T14:15:00-06:00",
   "productName": "Coffee cups 20 oz",
   "unit": "pack"
  },
  {
   "id": "l04",
   "productId": "water-cups",
   "staff": "Yatri",
   "type": "open",
   "left": 13,
   "at": "2026-10-24T18:10:00-06:00",
   "productName": "Plastic water cups",
   "unit": "pack"
  },
  {
   "id": "l05",
   "productId": "massage-oil",
   "staff": "Jess",
   "type": "open",
   "left": null,
   "at": "2026-10-26T16:10:00-06:00",
   "productName": "Massage oil",
   "unit": "box"
  },
  {
   "id": "l06",
   "productId": "water-cups",
   "staff": "Jess",
   "type": "open",
   "left": 1,
   "at": "2026-11-07T16:15:00-07:00",
   "productName": "Plastic water cups",
   "unit": "pack"
  },
  {
   "id": "l07",
   "productId": "detergent",
   "staff": "Sharad",
   "type": "open",
   "left": 1,
   "at": "2026-11-08T09:36:00-07:00",
   "productName": "Detergent (Ultra Clean)",
   "unit": "bottle"
  },
  {
   "id": "l08",
   "productId": "water-cups",
   "staff": "Sharad",
   "type": "open",
   "left": 4,
   "at": "2026-11-09T14:00:00-07:00",
   "productName": "Plastic water cups",
   "unit": "pack"
  },
  {
   "id": "l09",
   "productId": "hand-towel",
   "staff": "Sharad",
   "type": "open",
   "left": 1,
   "at": "2026-11-13T08:30:00-07:00",
   "productName": "Hand towel roll",
   "unit": "roll"
  },
  {
   "id": "l10",
   "productId": "massage-gel",
   "staff": "Jess",
   "type": "open",
   "left": null,
   "at": "2026-11-16T17:55:00-07:00",
   "productName": "Massage gel",
   "unit": "box"
  },
  {
   "id": "l11",
   "productId": "paper-towel",
   "staff": "Yatri",
   "type": "open",
   "left": 2,
   "at": "2026-11-21T15:17:00-07:00",
   "productName": "Paper towel",
   "unit": "roll"
  },
  {
   "id": "l12",
   "productId": "hand-towel",
   "staff": "Jess",
   "type": "open",
   "left": null,
   "at": "2026-11-22T16:40:00-07:00",
   "productName": "Hand towel roll",
   "unit": "roll"
  },
  {
   "id": "l13",
   "productId": "massage-oil",
   "staff": "Jess",
   "type": "open",
   "left": null,
   "at": "2026-11-23T11:14:00-07:00",
   "productName": "Massage oil",
   "unit": "box"
  },
  {
   "id": "l14",
   "productId": "water-cups",
   "staff": "Yatri",
   "type": "open",
   "left": 0,
   "at": "2026-11-27T09:15:00-07:00",
   "productName": "Plastic water cups",
   "unit": "pack"
  },
  {
   "id": "l15",
   "productId": "coffee-16",
   "staff": "Yatri",
   "type": "open",
   "left": 12,
   "at": "2026-11-27T09:15:00-07:00",
   "productName": "Coffee cups 16 oz",
   "unit": "pack"
  },
  {
   "id": "l16",
   "productId": "hand-wash",
   "staff": "Yatri",
   "type": "open",
   "left": 1,
   "at": "2026-11-28T12:40:00-07:00",
   "productName": "Hand wash",
   "unit": "bottle"
  },
  {
   "id": "l17",
   "productId": "alcohol",
   "staff": "Sharad",
   "type": "open",
   "left": null,
   "at": "2026-11-29T17:30:00-07:00",
   "productName": "Isopropyl alcohol",
   "unit": "bottle"
  },
  {
   "id": "l18",
   "productId": "oxy",
   "staff": "Sarita",
   "type": "open",
   "left": null,
   "at": "2026-12-04T12:01:00-07:00",
   "productName": "Oxy Power (Bright)",
   "unit": "box"
  },
  {
   "id": "l19",
   "productId": "detergent",
   "staff": "Sarita",
   "type": "open",
   "left": null,
   "at": "2026-12-05T11:53:00-07:00",
   "productName": "Detergent (Ultra Clean)",
   "unit": "bottle"
  },
  {
   "id": "l20",
   "productId": "massage-oil",
   "staff": "Jess",
   "type": "open",
   "left": 1,
   "at": "2026-12-07T12:14:00-07:00",
   "productName": "Massage oil",
   "unit": "box"
  },
  {
   "id": "l21",
   "productId": "massage-lotion",
   "staff": "Karishma",
   "type": "open",
   "left": 2,
   "at": "2026-12-10T16:00:00-07:00",
   "productName": "Massage lotion",
   "unit": "box"
  }
 ]
};

/** Run once. Creates the three tabs and the secret. Copy SCRIPT_SECRET from the Execution log into Vercel. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(COLS).forEach(function (name) {
    const cols = COLS[name];
    const s = ss.getSheetByName(name) || ss.insertSheet(name);
    s.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    s.setFrozenRows(1);
    cols.forEach(function (c, i) {
      s.getRange(2, i + 1, 4999, 1).setNumberFormat(NUMERIC[c] ? '0' : '@');
    });
  });
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  Logger.log('SCRIPT_SECRET = ' + props.getProperty('SECRET'));
}

/** Optional. Fills the tabs with sample items and history. Clear the rows below the headers when you go live. */
function loadSampleData() {
  Object.keys(COLS).forEach(function (name) {
    const key = name.toLowerCase();
    SAMPLE[key].forEach(function (obj) { writeRow(name, obj); });
  });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ error: 'bad_request' }); }
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret || !req || req.secret !== secret) return out({ error: 'forbidden' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    switch (req.action) {
      case 'list':
        return out({
          products: readAll('Products'),
          staff: readAll('Staff'),
          logs: readAll('Logs').slice(-MAX_LOG_ROWS_SENT)
        });
      case 'addProduct':
        writeRow('Products', req.product);
        return out({ ok: true });
      case 'setPar': {
        const row = findRow('Products', req.id);
        if (row) sheet('Products').getRange(row, 6).setValue(req.par);
        return out({ ok: true });
      }
      case 'removeProduct':
        deleteById('Products', req.id);
        return out({ ok: true });
      case 'addStaff':
        writeRow('Staff', req.staff);
        return out({ ok: true });
      case 'removeStaff':
        deleteById('Staff', req.id);
        return out({ ok: true });
      case 'log': {
        const l = req.log;
        const prow = findRow('Products', l.productId);
        if (!prow) return out({ error: 'no_product' });
        const p = rowObject('Products', prow);
        if (!findRow('Logs', l.id)) {
          writeRow('Logs', {
            id: l.id, productId: p.id, productName: p.name, staff: l.staff,
            type: l.type, left: l.left, unit: p.unit, at: new Date().toISOString()
          });
        }
        sheet('Products').getRange(prow, 5).setValue(l.left);
        return out({ ok: true });
      }
      case 'undoLog': {
        deleteById('Logs', req.logId);
        const prow = findRow('Products', req.productId);
        if (prow) sheet('Products').getRange(prow, 5).setValue(req.prev);
        return out({ ok: true });
      }
      default:
        return out({ error: 'unknown_action' });
    }
  } finally {
    lock.releaseLock();
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }

function toObject(name, row) {
  const o = {};
  COLS[name].forEach(function (c, i) {
    var v = row[i];
    if (v instanceof Date) v = v.toISOString();
    if (v === '' || v === null) v = null;
    else if (NUMERIC[c]) v = Number(v);
    else v = String(v);
    o[c] = v;
  });
  return o;
}
function readAll(name) {
  const s = sheet(name), n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, COLS[name].length).getValues().map(function (r) { return toObject(name, r); });
}
function rowObject(name, rowNumber) {
  return toObject(name, sheet(name).getRange(rowNumber, 1, 1, COLS[name].length).getValues()[0]);
}
function findRow(name, id) {
  const s = sheet(name), n = s.getLastRow() - 1;
  if (n < 1) return 0;
  const ids = s.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < n; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function writeRow(name, obj) {
  const s = sheet(name), cols = COLS[name];
  const row = findRow(name, obj.id) || s.getLastRow() + 1;
  s.getRange(row, 1, 1, cols.length).setValues([cols.map(function (c) { return obj[c] == null ? '' : obj[c]; })]);
}
function deleteById(name, id) {
  const row = findRow(name, id);
  if (row) sheet(name).deleteRow(row);
}
