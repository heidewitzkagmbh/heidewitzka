const { valid } = require('./_cockpit/session');
const products = require('./_shop/catalog.json');
const { effectiveSettings, readSettings, saveSettings, validDate } = require('./_shop/settings');
const bySlug = new Map(products.map(product => [product.slug, product]));

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  function send(code, body) {
    res.statusCode = code;
    res.end(JSON.stringify(body));
  }

  if (!valid(req, process.env.COCKPIT_PASSWORD || '')) {
    return send(401, { message: 'Bitte melde dich im Agenturbüro an.' });
  }
  if (!['GET', 'PUT'].includes(req.method)) {
    res.setHeader('Allow', 'GET, PUT');
    return send(405, { message: 'Methode nicht erlaubt.' });
  }

  try {
    if (req.method === 'GET') {
      const { overrides } = await readSettings();
      return send(200, {
        products: products.map(product => ({ ...product, ...effectiveSettings(product, overrides) }))
      });
    }

    if (req.headers.origin !== 'https://' + req.headers.host) {
      return send(403, { message: 'Ungültige Herkunft der Anfrage.' });
    }
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
      return send(415, { message: 'Ungültiges Anfrageformat.' });
    }
    let body;
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    } catch {
      return send(400, { message: 'Ungültige Anfrage.' });
    }
    const product = bySlug.get(body?.slug);
    if (!product) return send(404, { message: 'Das Angebot wurde nicht gefunden.' });
    if (typeof body.visible !== 'boolean' || !validDate(body.earliestStart) ||
        (body.revision !== null && (typeof body.revision !== 'string' || body.revision.length !== 36))) {
      return send(400, { message: 'Bitte prüfe Sichtbarkeit und Startdatum.' });
    }
    const minimum = product.slug === 'google-ads-audit' ? 50 : 1;
    if (!Number.isInteger(body.cents) || body.cents < minimum || body.cents > 99_999_999) {
      return send(400, { message: 'Bitte gib einen gültigen Nettopreis ein.' });
    }
    const saved = await saveSettings(product, body);
    if (!saved) {
      return send(409, { message: 'Das Angebot wurde inzwischen geändert. Lade die Seite neu, bevor du es erneut bearbeitest.' });
    }
    return send(200, { product: { ...product, ...saved } });
  } catch (error) {
    console.error('Shop settings unavailable', error.name);
    return send(503, { message: 'Der Shop-Speicher ist gerade nicht erreichbar. Bitte versuche es erneut.' });
  }
};
