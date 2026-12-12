'use strict';
const filter = document.querySelector('#platform');
const panel = document.querySelector('#filter-panel');
const cards = Array.from(document.querySelectorAll('.dispatch'));
const count = document.querySelector('#news-count');

function update() {
  let visible = 0;
  for (const card of cards) {
    card.hidden = Boolean(filter.value && card.dataset.platform !== filter.value);
    if (!card.hidden) visible++;
  }
  count.textContent = visible === 1 ? '1 Meldung' : `${visible} Meldungen`;
}

panel.hidden = false;
filter.addEventListener('change', update);
update();
