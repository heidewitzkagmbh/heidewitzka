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
const entries = JSON.parse(fs.readFileSync('news-feed.json', 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));
const cards = entries.map(entry => {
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

const headlines = entries.slice(0, 8).map(entry =>
  `        <li><a href="/news#${escape(encodeURIComponent(entry.id))}"><span>${escape(entry.title)}</span></a></li>`,
).join('\n');

function renderSection(path, name, content, indent = '') {
  const page = fs.readFileSync(path, 'utf8');
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const startIndex = page.indexOf(start);
  const endIndex = page.indexOf(end, startIndex + start.length);
  if (startIndex === -1 || endIndex === -1) throw new Error(`Missing ${name} markers in ${path}`);
  return page.slice(0, startIndex) + start + '\n' + content + '\n' + indent + page.slice(endIndex);
}

const detailPage = renderSection('news.html', 'news', cards);
const campaignPage = renderSection('kampagnen.html', 'campaign-news', headlines, '        ');
fs.writeFileSync('news.html', detailPage);
fs.writeFileSync('kampagnen.html', campaignPage);
