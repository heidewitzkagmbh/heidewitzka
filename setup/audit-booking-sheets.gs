const headers = ['id', 'stripe_session', 'starts_at', 'ends_at', 'checkout_expires_at', 'status'];
const activeStatuses = ['held', 'paid', 'confirmed'];
const minute = 60000;
const day = 1440 * minute;

// Run once as the owner after setting BOOKING_SHEET_ID and BOOKING_TOKEN in Script properties.
function initializeReservations() {
  const properties = PropertiesService.getScriptProperties();
  if ((properties.getProperty('BOOKING_TOKEN') || '').length < 32) throw new Error('Set BOOKING_TOKEN first');
  const spreadsheet = SpreadsheetApp.openById(properties.getProperty('BOOKING_SHEET_ID'));
  if (spreadsheet.getSheetByName('Reservierungen')) return;
  const sheet = spreadsheet.insertSheet('Reservierungen');
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function doPost(event) {
  const properties = PropertiesService.getScriptProperties();
  try {
    const content = event.postData.contents;
    if (content.length > 4096) return respond({ ok: false });
    const { action, payload, token } = JSON.parse(content);
    if (!matchesToken(token, properties.getProperty('BOOKING_TOKEN'))) return respond({ ok: false });
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      const sheet = SpreadsheetApp.openById(properties.getProperty('BOOKING_SHEET_ID')).getSheetByName('Reservierungen');
      const [columns, ...values] = sheet.getDataRange().getValues();
      if (columns.join(',') !== headers.join(',')) throw new Error('Unexpected reservation headers');
      const rows = values.map((values, index) => ({
        ...Object.fromEntries(headers.map((key, column) => [key, values[column]])), rowIndex: index + 2
      }));
      const data = run(action, payload, sheet, rows);
      SpreadsheetApp.flush();
      return respond({ ok: true, data });
    } finally {
      lock.releaseLock();
    }
  } catch {
    return respond({ ok: false });
  }
}

function matchesToken(value, secret) {
  if (typeof value !== 'string' || !secret || secret.length < 32 || value.length !== secret.length) return false;
  let difference = 0;
  for (let i = 0; i < secret.length; i++) difference |= value.charCodeAt(i) ^ secret.charCodeAt(i);
  return difference === 0;
}

function respond(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function run(action, payload, sheet, rows) {
  if (action === 'active') {
    return rows.filter(row => activeStatuses.includes(row.status) &&
      Date.parse(row.starts_at) >= Date.parse(payload.from) && Date.parse(row.starts_at) < Date.parse(payload.until));
  }
  if (action === 'stale') {
    return rows.filter(row => row.status === 'held' &&
      Date.parse(row.checkout_expires_at) < Date.parse(payload.before)).slice(0, 8);
  }
  if (action === 'reserve') return reserve(payload, sheet, rows);

  if (!/^cs_test_[a-zA-Z0-9]+$/.test(payload.session)) throw new Error('Invalid test session');
  const row = rows.find(item => item.stripe_session === payload.session);
  if (action === 'get') return row ? [row] : [];
  if (action === 'update') {
    const allowed = { held: ['expired', 'paid'], paid: ['paid', 'confirmed'] };
    if (!row || !payload.previous.includes(row.status) || !allowed[row.status]?.includes(payload.status)) return [];
    sheet.getRange(row.rowIndex, headers.length).setValue(payload.status);
    return [{ ...row, status: payload.status }];
  }
  throw new Error('Unknown reservation action');
}

function berlinWeek(date) {
  const label = Utilities.formatDate(new Date(date), 'Europe/Berlin', 'yyyy-MM-dd');
  const localDay = new Date(label + 'T00:00:00Z');
  return localDay.getTime() - ((localDay.getUTCDay() + 6) % 7) * day;
}

function reserve(payload, sheet, rows) {
  const { id, session, start, end, expires, buffer, capacity } = payload;
  const first = Date.parse(start);
  const last = Date.parse(end);
  const expiry = Date.parse(expires);
  const now = Date.now();
  if (!/^[a-f0-9-]{36}$/.test(id) || !/^cs_test_[a-zA-Z0-9]+$/.test(session) ||
      ![first, last, expiry].every(Number.isFinite) || first <= now || last <= first || expiry <= now ||
      !Number.isInteger(buffer) || buffer < 0 || !Number.isInteger(capacity) || capacity < 1) return false;
  const existing = rows.find(row => row.stripe_session === session || row.id === id);
  if (existing) return existing.id === id && existing.stripe_session === session &&
    first === Date.parse(existing.starts_at) && last === Date.parse(existing.ends_at) && existing.status === 'held';
  const active = rows.filter(row => activeStatuses.includes(row.status));
  const gap = buffer * minute;
  const week = berlinWeek(first);
  if (active.some(row => first - gap < Date.parse(row.ends_at) && last + gap > Date.parse(row.starts_at)) ||
      active.filter(row => berlinWeek(Date.parse(row.starts_at)) === week).length >= capacity) return false;
  sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length).setNumberFormat('@')
    .setValues([[id, session, new Date(first).toISOString(), new Date(last).toISOString(), new Date(expiry).toISOString(), 'held']]);
  return true;
}
