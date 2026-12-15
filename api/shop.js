const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const products = new Map(require('./_shop/catalog.json').map(product => [product.slug, product]));
const pages = require('./_shop/pages.json');
const { effectiveSettings, readSettings } = require('./_shop/settings');
const { renderCatalog, renderDetail, renderSitemap } = require('./_shop/render');

function unavailable(message) {
  return '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    message + ' | Heidewitzka</title><link rel="stylesheet" href="/styles.css"></head><body><main class="wrap">' +
    '<p><a href="/">Heidewitzka</a></p><h1>' + message + '</h1><p><a href="/shop">Zu den Leistungen</a></p></main></body></html>';
}

function auditReceipt() {
  const confirmation = pages.details['google-ads-audit'].match(/<section\b[^>]*id="audit-buchung"[^>]*>[\s\S]*?<\/section>/)[0];
  return '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Buchungsstatus | Heidewitzka</title><link rel="stylesheet" href="/styles.css"></head><body><main class="wrap">' +
    '<h1>Buchungsstatus</h1>' + confirmation + '<p><a href="/shop">Zu den Leistungen</a></p></main>' +
    '<script defer src="/audit-booking.js?v=20261215"></script></body></html>';
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  function send(code, body, type = 'text/html') {
    res.statusCode = code;
    res.setHeader('Content-Type', type + '; charset=utf-8');
    res.end(req.method === 'HEAD' ? undefined : body);
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return send(405, 'Method Not Allowed', 'text/plain');
  }

  const url = new URL(req.url, 'https://www.heidewitzka.io');
  const path = url.pathname.replace(/\/$/, '');
  const target = path === '/api/shop' ? url.searchParams.get('shopPage') : null;
  const catalog = path === '/shop' || target === 'catalog';
  const sitemap = path === '/sitemap.xml' || target === 'sitemap';
  const slug = path.match(/^\/shop\/([a-z0-9-]+)$/)?.[1] ??
    (target === 'product' ? url.searchParams.get('slug') : null);
  const product = products.get(slug);
  if (!catalog && !sitemap && !product) return send(404, unavailable('Angebot nicht gefunden'));

  try {
    const { overrides } = await readSettings();
    if (sitemap) {
      const xml = readFileSync(join(__dirname, '_shop', 'sitemap.xml'), 'utf8');
      return send(200, renderSitemap(xml, overrides), 'application/xml');
    }
    if (catalog) return send(200, renderCatalog(pages.catalog, products, overrides));

    const offer = effectiveSettings(product, overrides);
    // Customers with a Checkout receipt can still reach their existing booking confirmation.
    const receipt = slug === 'google-ads-audit' && /^cs_(test|live)_[A-Za-z0-9]+$/.test(url.searchParams.get('checkout') || '');
    if (!offer.visible) {
      if (!receipt) return send(404, unavailable('Dieses Angebot ist derzeit ausgeblendet'));
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      return send(200, auditReceipt());
    }
    return send(200, renderDetail(pages.details[slug], product, offer, overrides));
  } catch (error) {
    console.error('Shop storefront unavailable', error.name);
    res.setHeader('Retry-After', '60');
    return send(503, unavailable('Der Shop ist kurzzeitig nicht erreichbar'));
  }
};
