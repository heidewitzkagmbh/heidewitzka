'use strict';

const panel = document.querySelector('#news-filter-panel');
const filter = document.querySelector('#news-platform');
const cards = [...document.querySelectorAll('.news-dispatch')];
const count = document.querySelector('#news-count');
const featuredLink = document.querySelector('.news-featured-link');
const requestedPlatform = new URLSearchParams(location.search).get('plattform');

function update() {
  let visible = 0;
  for (const card of cards) {
    card.hidden = Boolean(filter.value && card.dataset.platform !== filter.value);
    if (!card.hidden) visible++;
  }
  filter.classList.toggle('is-filtered', Boolean(filter.value));
  count.textContent = visible === 1 ? '1 Meldung' : `${visible} Meldungen`;
}

function revealLinkedStory(hash) {
  const story = cards.find(card => hash === `#${encodeURIComponent(card.id)}`);
  if (story && filter.value && story.dataset.platform !== filter.value) {
    filter.value = '';
    return story;
  }
}

if (requestedPlatform && [...filter.options].some(option => option.value === requestedPlatform)) {
  filter.value = requestedPlatform;
}
revealLinkedStory(location.hash);
panel.hidden = false;
filter.addEventListener('change', update);
featuredLink?.addEventListener('click', event => {
  if (revealLinkedStory(event.currentTarget.hash)) update();
});
window.addEventListener('hashchange', () => {
  const story = revealLinkedStory(location.hash);
  if (!story) return;
  update();
  story.scrollIntoView();
});
update();
