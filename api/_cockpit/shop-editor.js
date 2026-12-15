'use strict';

const search = document.querySelector('#search');
const group = document.querySelector('#group');
const visibility = document.querySelector('#visibility');
const list = document.querySelector('#offers');
const template = document.querySelector('#offer-row');
const loadStatus = document.querySelector('#load-status');
const saveStatus = document.querySelector('#save-status');
const rows = [];
const plain = new Intl.NumberFormat('de-DE');
const precise = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function format(cents) {
  return (cents % 100 ? precise : plain).format(cents / 100);
}

function priceInCents(value) {
  let text = value.trim();
  if (/^\d+\.\d{1,2}$/.test(text)) text = text.replace('.', ',');
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.replaceAll('.', '').split(',');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return cents >= 1 && cents <= 99_999_999 ? cents : null;
}

function simplify(value) {
  return value.toLocaleLowerCase('de-DE').replace(/ä/g, 'ae').replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim();
}

function filter() {
  const words = simplify(search.value).split(' ').filter(Boolean);
  let count = 0;
  let shown = 0;
  for (const row of rows) {
    const offer = row.product;
    if (offer.visible) shown++;
    row.element.hidden = !words.every(word => row.index.includes(word)) ||
      (group.value !== '' && group.value !== offer.group) ||
      (visibility.value !== '' && visibility.value !== String(offer.visible));
    if (!row.element.hidden) count++;
  }
  document.querySelector('#visible-count').textContent = shown;
  document.querySelector('#hidden-count').textContent = rows.length - shown;
  document.querySelector('#result-count').textContent = count + ' von ' + rows.length + ' Angeboten';
  document.querySelector('#empty').hidden = count > 0;
}

async function request(method, body) {
  const response = await fetch('/api/shop-settings', {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Die Änderung konnte nicht gespeichert werden.');
  return result;
}

function addRow(product) {
  const element = template.content.firstElementChild.cloneNode(true);
  const link = element.querySelector('.offer-link');
  const name = element.querySelector('.offer-name');
  const visible = element.querySelector('.offer-visible');
  const visibleLabel = element.querySelector('.switch-label');
  const price = element.querySelector('.offer-price');
  const date = element.querySelector('.offer-date');
  const save = element.querySelector('.save');
  const status = element.querySelector('.row-status');
  const row = { product, element, index: simplify(product.title + ' ' + product.slug + ' ' + product.group) };
  const fields = [visible, price, date];

  name.textContent = link.textContent = product.title;
  link.href = '/shop/' + product.slug;
  element.querySelector('.offer-group').textContent = product.group;
  element.querySelector('.prefix').textContent = product.prefix.trim();
  element.querySelector('.prefix').hidden = !product.prefix;
  element.querySelector('.billing').textContent = product.billing;
  visible.setAttribute('aria-label', product.title + ' im Shop anzeigen');
  price.setAttribute('aria-label', 'Nettopreis in Euro für ' + product.title);
  date.setAttribute('aria-label', 'Frühester Projektstart für ' + product.title);
  save.setAttribute('aria-label', product.title + ' speichern');

  function values() {
    return { visible: visible.checked, cents: priceInCents(price.value), earliestStart: date.value || null };
  }

  function setStatus(message, failed = false) {
    status.textContent = message;
    status.classList.toggle('error', failed);
    saveStatus.textContent = message ? product.title + '. ' + message : '';
  }

  function reflectInput() {
    const valuesNow = values();
    visibleLabel.textContent = valuesNow.visible ? 'Sichtbar' : 'Ausgeblendet';
    save.disabled = valuesNow.visible === row.product.visible &&
      valuesNow.cents === row.product.cents && valuesNow.earliestStart === row.product.earliestStart &&
      date.validity.valid;
  }

  function reflectSaved() {
    link.hidden = !row.product.visible;
    name.hidden = row.product.visible;
    visible.checked = row.product.visible;
    price.value = format(row.product.cents);
    date.value = row.product.earliestStart || '';
    reflectInput();
  }

  for (const field of fields) field.addEventListener('input', () => {
    setStatus('');
    reflectInput();
  });

  save.addEventListener('click', async () => {
    const next = values();
    if (next.cents === null || (product.slug === 'google-ads-audit' && next.cents < 50)) {
      setStatus('Bitte gib einen gültigen Nettopreis ein.', true);
      price.focus();
      return;
    }
    if (!date.validity.valid) {
      date.reportValidity();
      return;
    }
    save.disabled = true;
    fields.forEach(field => { field.disabled = true; });
    setStatus('Wird gespeichert …');
    try {
      const result = await request('PUT', { slug: product.slug, ...next, revision: row.product.revision });
      row.product = result.product;
      reflectSaved();
      setStatus('Gespeichert');
      filter();
      if (row.element.hidden) visibility.focus();
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      fields.forEach(field => { field.disabled = false; });
      reflectInput();
    }
  });

  reflectSaved();
  rows.push(row);
  return element;
}

async function load() {
  try {
    const { products } = await request('GET');
    products.sort((a, b) => a.title.localeCompare(b.title, 'de'));
    const groupNames = [...new Set(products.map(product => product.group))].sort((a, b) => a.localeCompare(b, 'de'));
    group.append(...groupNames.map(name => new Option(name, name)));
    list.replaceChildren(...products.map(addRow));
    loadStatus.hidden = true;
    document.querySelector('#inventory').hidden = false;
    document.querySelector('.stats').hidden = false;
    search.addEventListener('input', filter);
    group.addEventListener('change', filter);
    visibility.addEventListener('change', filter);
    filter();
  } catch (error) {
    loadStatus.textContent = error.message;
    loadStatus.classList.add('error');
  }
}

load();
