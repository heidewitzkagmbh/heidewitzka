const newsList = document.querySelector('#news-entries');
const newsStatus = document.querySelector('#news-status');
const platformFilter = document.querySelector('#news-platform');
const dateFormat = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('de-DE', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

function paragraph(text, className) {
  const element = document.createElement('p');
  element.className = className;
  element.textContent = text;
  return element;
}

function renderEntry(entry) {
  const article = document.createElement('article');
  article.className = 'news-entry';
  const date = document.createElement('time');
  date.dateTime = entry.date;
  const monthOnly = entry.date.length === 7;
  date.textContent = monthOnly
    ? monthFormat.format(new Date(entry.date + '-01T00:00:00Z'))
    : dateFormat.format(new Date(entry.date + 'T00:00:00Z'));

  const meta = paragraph('', 'news-meta');
  const platform = entry.platform === 'Meta' ? 'Meta · Facebook und Instagram' : entry.platform;
  meta.append(date, ' · ' + [platform, entry.topic, entry.status].join(' · '));
  const title = document.createElement('h2');
  title.textContent = entry.title;
  const action = paragraph('', 'news-action');
  const label = document.createElement('strong');
  label.textContent = 'Im Konto';
  action.append(label, ' · ' + entry.action);

  const sources = paragraph('', 'news-sources');
  for (const source of entry.sources) {
    const url = new URL(source.url);
    if (url.protocol !== 'https:') continue;
    const link = document.createElement('a');
    link.href = url.href;
    link.textContent = source.label;
    sources.append(link);
  }
  article.append(meta, title, paragraph(entry.summary, 'news-summary'), action, sources);
  return article;
}

async function loadNews() {
  const response = await fetch('/news-feed.json');
  if (!response.ok) throw new Error('News feed unavailable');
  const entries = await response.json();
  entries.sort((left, right) => right.date.localeCompare(left.date));
  function render() {
    const platform = platformFilter.value;
    const selection = entries.filter(entry => !platform || entry.platform === platform);
    newsList.replaceChildren(...selection.map(renderEntry));
    newsStatus.textContent = selection.length ? '' : 'Für diese Plattform liegen noch keine Meldungen vor.';
  }
  render();
  platformFilter.addEventListener('change', render);
}

loadNews().catch(() => {
  newsStatus.textContent = 'Die Meldungen konnten gerade nicht geladen werden.';
});
