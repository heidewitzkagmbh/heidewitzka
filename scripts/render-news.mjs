import fs from 'node:fs';
import editorial from './news/editorial.cjs';
import illustration from './news/illustrations.cjs';

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const month = new Intl.DateTimeFormat('de-DE', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});
function displayDate(value) {
  const monthOnly = value.length === 7;
  return (monthOnly ? month : date).format(
    new Date(value + (monthOnly ? '-01' : '') + 'T00:00:00Z'),
  );
}

const entries = JSON.parse(fs.readFileSync('news-feed.json', 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));
const platforms = {
  'Google Ads': { logo: '/assets/news/google-ads.svg' },
  'Microsoft Ads': { logo: '/assets/news/microsoft-ads.svg' },
  'ChatGPT Ads': { logo: '/assets/chatgpt-ads-icon.png' },
  Meta: { name: 'Facebook & Instagram', logo: '/assets/news/meta.svg' },
  Pinterest: { logo: '/assets/news/pinterest.svg' },
  TikTok: { logo: '/assets/news/tiktok.svg' },
};
const platformName = value => platforms[value]?.name ?? value;
const logo = value => platforms[value]?.logo
  ? `<img class="news-platform-logo" src="${platforms[value].logo}" width="20" height="20" alt="">`
  : '';
const priority = '<span class="news-priority"><span class="news-priority-icon" aria-hidden="true">!</span> Wichtig</span>';
const editorialCopy = entry => entry.editorial ?? editorial[entry.id] ?? [];
const headline = entry => editorialCopy(entry)[0] ?? entry.title;
const fragment = entry => `#${escape(encodeURIComponent(entry.id))}`;
const externalArrow = '<span aria-hidden="true">↗</span>';

function sourceLink(source) {
  if (!URL.canParse(source.url) || new URL(source.url).protocol !== 'https:') return '';
  return `<li><a href="${escape(source.url)}">${escape(source.label)} ${externalArrow}</a></li>`;
}

function metadata(entry) {
  return `<p class="news-meta"><span class="news-platform">${logo(entry.platform)}${escape(platformName(entry.platform))}</span> <time datetime="${escape(entry.date)}">${escape(displayDate(entry.date))}</time>${entry.important ? ` ${priority}` : ''}</p>`;
}

function featured(entry) {
  if (!entry) return '';
  return `        <div class="news-featured">
          <div class="news-featured-copy">
            ${metadata(entry)}
            <h2>${escape(headline(entry))}</h2>
          </div>
          <a class="btn news-featured-link" href="${fragment(entry)}">Meldung lesen <span aria-hidden="true">↓</span></a>
        </div>`;
}

function card(entry) {
  const [, use, market = entry.audience, motif = 'brief'] = editorialCopy(entry);
  const sources = (entry.sources ?? []).map(sourceLink).join('');
  return `<article id="${escape(entry.id)}" class="news-dispatch${entry.important ? ' news-dispatch-important' : ''}" data-platform="${escape(entry.platform)}" tabindex="-1">
  <header class="news-dispatch-head">
    <div>
      ${metadata(entry)}
      <h3>${escape(headline(entry))}</h3>
    </div>
    ${illustration(motif)}
  </header>
  <div class="news-dispatch-body">
    ${use || market ? `<dl class="news-decisions">
      ${use ? `<div class="news-use"><dt>So setzt Heidewitzka das ein</dt><dd>${escape(use)}</dd></div>` : ''}
      ${market ? `<div><dt>Für diesen Markt besonders relevant</dt><dd>${escape(market)}</dd></div>` : ''}
    </dl>` : ''}
    <p class="news-fact"><strong>Was sich ändert</strong> ${escape(entry.summary)}</p>
    <p class="news-rollout"><strong>Stand der Meldung</strong> · ${escape(entry.status)}</p>
    ${sources ? `<ul class="news-sources" aria-label="Quellen" role="list">${sources}</ul>` : ''}
  </div>
</article>`;
}

const headlines = entries.slice(0, 8).map(entry => {
  const name = escape(platformName(entry.platform));
  return `        <li><a href="/news${fragment(entry)}">${logo(entry.platform)}<span class="campaign-news-headline"><span class="campaign-news-platform">${name}</span>${escape(headline(entry))}</span>${entry.important ? priority : ''}</a></li>`;
}).join('\n');
const options = [...new Set(entries.map(entry => entry.platform))]
  .sort((a, b) => platformName(a).localeCompare(platformName(b), 'de'))
  .map(value => `          <option value="${escape(value)}">${escape(platformName(value))}</option>`)
  .join('\n');
const edition = `          ${entries.length ? `<span>Stand ${escape(displayDate(entries[0].date))} · </span>` : ''}<span id="news-count" role="status">${entries.length === 1 ? '1 Meldung' : `${entries.length} Meldungen`}</span>`;

function renderSection(page, name, content, indent = '') {
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const startIndex = page.indexOf(start);
  const endIndex = page.indexOf(end, startIndex + start.length);
  if (startIndex === -1 || endIndex === -1) throw new Error(`Missing ${name} markers`);
  return page.slice(0, startIndex) + start + '\n' + content + '\n' + indent + page.slice(endIndex);
}

let detailPage = fs.readFileSync('news.html', 'utf8');
detailPage = renderSection(detailPage, 'news', entries.map(card).join('\n'));
detailPage = renderSection(detailPage, 'news-featured', featured(entries.find(entry => entry.important)), '        ');
detailPage = renderSection(detailPage, 'news-options', options, '          ');
detailPage = renderSection(detailPage, 'news-edition', edition, '          ');
const campaignPage = renderSection(fs.readFileSync('kampagnen.html', 'utf8'), 'campaign-news', headlines, '        ');
fs.writeFileSync('news.html', detailPage);
fs.writeFileSync('kampagnen.html', campaignPage);
