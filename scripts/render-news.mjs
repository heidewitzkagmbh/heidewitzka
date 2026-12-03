import fs from 'node:fs';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const month = new Intl.DateTimeFormat('de-DE', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});
const entries = JSON.parse(fs.readFileSync('news-feed.json', 'utf8'));
const cards = entries.sort((a, b) => b.date.localeCompare(a.date)).map(entry => {
  const monthOnly = entry.date.length === 7;
  const formatted = (monthOnly ? month : date).format(
    new Date(entry.date + (monthOnly ? '-01' : '') + 'T00:00:00Z'),
  );
  const field = (label, value) => value ? `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>` : '';
  const sources = entry.sources.filter(source => URL.canParse(source.url) && new URL(source.url).protocol === 'https:')
    .map(source => `<a href="${escape(source.url)}">${escape(source.label)}</a>`).join(' ');
  return `<article id="${escape(entry.id)}" class="news-entry" data-platform="${escape(entry.platform)}">
  <p class="news-meta"><span>${escape(entry.platform === 'Meta' ? 'Facebook & Instagram' : entry.platform)}</span> <time datetime="${escape(entry.date)}">${escape(formatted)}</time> · ${escape(entry.topic)} · ${escape(entry.status)}</p>
  <h3>${escape(entry.title)}</h3>
  <p>${escape(entry.summary)}</p>
  ${entry.detail ? `<p>${escape(entry.detail)}</p>` : ''}
  <dl class="news-insights">${field('Für wen besonders relevant?', entry.audience)}${field('Möglicher Kampagneneffekt', entry.impact)}${field('Im Werbekonto prüfen', entry.action)}</dl>
  <p class="news-sources">${sources}</p>
</article>`;
}).join('\n');

const page = fs.readFileSync('news.html', 'utf8');
const marker = /<!-- news:start -->[\s\S]*?<!-- news:end -->/;
if (!marker.test(page)) throw new Error('News template markers missing');
fs.writeFileSync('news.html', page.replace(marker, () => '<!-- news:start -->\n' + cards + '\n<!-- news:end -->'));
