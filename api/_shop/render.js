const { berlinDay, effectiveSettings } = require('./settings');

const whole = new Intl.NumberFormat('de-DE');
const decimal = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const prettyDate = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' });

function amount(cents) {
  return (cents % 100 ? decimal : whole).format(cents / 100) + ' €';
}

function startNote(date) {
  if (!date || date < berlinDay.format(new Date())) return '';
  const label = prettyDate.format(new Date(date + 'T00:00:00Z'));
  return '<p class="shop-availability">Frühester Start <time datetime="' + date + '">' + label + '</time></p>';
}

function renderCatalog(html, products, overrides) {
  const totals = { products: 0, groups: 0 };
  const rendered = html.replace(/<section class="shop-group"[^>]*>[\s\S]*?<\/section>/g, section => {
    let count = 0;
    const cards = section.replace(/<article\b[^>]*data-shop-product="([a-z0-9-]+)"[^>]*>[\s\S]*?<\/article>/g, (card, slug) => {
      const product = products.get(slug);
      const offer = effectiveSettings(product, overrides);
      if (!offer.visible) return '';
      count++;
      return card.replace(/<div class="hw-price">[^<]*(<span>[\s\S]*?<\/div>)/, (_, billing) => {
        return '<div class="hw-price">' + product.prefix + amount(offer.cents) + billing + startNote(offer.earliestStart);
      });
    });
    if (!count) return '';
    totals.groups++;
    totals.products += count;
    return cards.replace(/(<div class="shop-group-title"><h2>[^<]+<\/h2><span>)\d+ Leistungen/, (_, title) => {
      return title + count + (count === 1 ? ' Leistung' : ' Leistungen');
    });
  });
  const result = rendered.replace(/(id="shop-count">)[^<]*/, (_, marker) => {
    const { products, groups } = totals;
    return marker + products + (products === 1 ? ' Leistung' : ' Leistungen') +
      (groups === 1 ? ' in einem Bereich' : ' in ' + groups + ' Bereichen');
  });
  return totals.products ? result : result.replace('class="shop-empty" hidden', 'class="shop-empty"');
}

function renderDetail(html, product, offer, overrides) {
  if (offer.cents !== product.baseCents) {
    const value = amount(offer.cents);
    if (product.legacy) {
      // Older pages repeat the amount in copy, metadata and prepared email inquiries.
      const original = product.baseLabel;
      const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp('(?<![\\d.,])' + escaped, 'g'), value)
        .replaceAll(encodeURIComponent(original), encodeURIComponent(value));
    } else {
      html = html.replace(/(<div class="hw-cost">)[^<]+/, (_, open) => open + product.prefix + value + ' ');
    }
  }
  html = html.replace(/<!--shop-related:([a-z0-9-]+)-->([\s\S]*?)<!--\/shop-related-->/g,
    (_, slug, markup) => overrides[slug]?.visible === false ? '' : markup);
  const note = startNote(offer.earliestStart);
  return note ? html.replace(/<div class="(?:hw-cost|product-detail-price)"[^>]*>[\s\S]*?<\/div>/, price => price + note) : html;
}

function renderSitemap(xml, overrides) {
  return xml.replace(/^.*<url><loc>https:\/\/www\.heidewitzka\.io\/shop\/([a-z0-9-]+)<\/loc><\/url>\r?\n/gm,
    (entry, slug) => overrides[slug]?.visible === false ? '' : entry);
}

module.exports = { renderCatalog, renderDetail, renderSitemap };
