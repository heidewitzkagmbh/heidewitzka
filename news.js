'use strict';

const panel = document.querySelector('#news-filter-panel');
const filter = document.querySelector('#news-platform');
const cards = [...document.querySelectorAll('.news-dispatch')];
const count = document.querySelector('#news-count');
const requestedPlatform = new URLSearchParams(location.search).get('plattform');

function update() {
  let visible = 0;
  for (const card of cards) {
    card.hidden = Boolean(filter.value && card.dataset.platform !== filter.value);
    if (!card.hidden) visible++;
  }
  count.textContent = visible === 1 ? '1 Meldung' : `${visible} Meldungen`;
}

if (requestedPlatform && [...filter.options].some(option => option.value === requestedPlatform)) {
  filter.value = requestedPlatform;
}
panel.hidden = false;
filter.addEventListener('change', update);
update();
