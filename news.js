const platform = document.querySelector('#news-platform');
const cards = [...document.querySelectorAll('.news-entry')];
const status = document.querySelector('#news-status');

if (cards.length) {
  platform.closest('.news-controls').hidden = false;
  function filterNews() {
    for (const card of cards) {
      card.hidden = Boolean(platform.value && card.dataset.platform !== platform.value);
    }
    status.textContent = cards.some(card => !card.hidden)
      ? '' : 'Für diese Plattform liegen noch keine Meldungen vor.';
  }
  platform.addEventListener('change', filterNews);
  filterNews();
}
