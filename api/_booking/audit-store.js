const { schedule } = require('./audit-config');

async function sheetsRequest(action, payload) {
  const url = new URL(process.env.AUDIT_SHEETS_URL);
  if (url.origin !== 'https://script.google.com' || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname) || url.search || url.hash) {
    throw new Error('Invalid booking script deployment URL');
  }
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload, token: process.env.AUDIT_SHEETS_TOKEN }),
    signal: AbortSignal.timeout(12_000)
  });
  if (!response.ok) throw new Error('Booking sheet request failed');
  const result = await response.json();
  if (result.ok !== true) throw new Error('Booking sheet rejected the request');
  return result.data;
}

function createBookingStore(database) {
  const request = (action, payload, supabase) =>
    process.env.AUDIT_BOOKING_MODE === 'test' && process.env.AUDIT_SHEETS_URL && process.env.AUDIT_SHEETS_TOKEN
      ? sheetsRequest(action, payload) : supabase();

  return {
    active(from, until) {
      return request('active', { from, until }, () => database('audit_bookings', {
        status: 'in.(held,paid,confirmed)',
        select: 'starts_at,ends_at',
        starts_at: 'gte.' + from,
        and: '(starts_at.lt.' + until + ')'
      }));
    },
    stale(before) {
      return request('stale', { before }, () => database('audit_bookings', {
        status: 'eq.held',
        select: 'stripe_session',
        checkout_expires_at: 'lt.' + before,
        limit: '8'
      }));
    },
    reserve(booking) {
      const { id, session, start, end, expires } = booking;
      const { bufferMinutes: buffer, weeklyCapacity: capacity } = schedule;
      return request('reserve', { ...booking, buffer, capacity }, () =>
        database('rpc/reserve_audit', {}, {
          method: 'POST',
          body: { p_id: id, p_session: session, p_start: start, p_end: end,
            p_expires: expires, p_buffer: buffer, p_capacity: capacity }
        }));
    },
    async get(session) {
      const rows = await request('get', { session }, () => database('audit_bookings', {
        stripe_session: 'eq.' + session, select: 'status,starts_at'
      }));
      return rows[0];
    },
    update(session, previous, status) {
      return request('update', { session, previous, status }, () => database('audit_bookings', {
        stripe_session: 'eq.' + session, status: 'in.(' + previous.join(',') + ')'
      }, { method: 'PATCH', body: { status } }));
    }
  };
}

module.exports = { createBookingStore };
