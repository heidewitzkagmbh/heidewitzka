const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const feed = require('../../news-feed.json');
const editorial = require('./editorial');
const graphic = require('./illustrations');

const css = readFileSync(join(__dirname, 'briefing.css'), 'utf8');
const filter = readFileSync(join(__dirname, 'filter.js'), 'utf8');
const entries = [...feed].sort((a, b) => b.date.localeCompare(a.date));
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const month = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const displayDate = value => (value.length === 7 ? month : date).format(
  new Date(value + (value.length === 7 ? '-01' : '') + 'T00:00:00Z'),
);
const platformName = value => value === 'Meta' ? 'Facebook & Instagram' : value;
const platforms = [...new Set(entries.map(entry => entry.platform))].sort((a, b) => platformName(a).localeCompare(platformName(b), 'de'));
const externalArrow = '<svg class="external-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4m-7 0h7v7"/></svg>';

function link(source) {
  if (!URL.canParse(source.url) || new URL(source.url).protocol !== 'https:') return '';
  return `<li><a href="${escape(source.url)}">${escape(source.label)} ${externalArrow}</a></li>`;
}

function card(entry) {
  const copy = entry.editorial || (Object.hasOwn(editorial, entry.id) && editorial[entry.id]);
  const [headline, use, market, motif] = copy || [
    entry.title,
    'Unsere Empfehlung für den Kampagneneinsatz folgt in der redaktionellen Einordnung.',
    entry.audience || 'In der Meldung ist kein Schwerpunkt für einen bestimmten Markt ausgewiesen.',
    'brief',
  ];
  const sources = (entry.sources || []).map(link).join('');
  return `<article id="${escape(entry.id)}" class="dispatch" data-platform="${escape(entry.platform)}">
  <header class="dispatch-head">
    ${graphic(entry.platform, motif)}
    <div>
      <p class="meta"><span class="channel">${escape(platformName(entry.platform))}</span> <time datetime="${escape(entry.date)}">${escape(displayDate(entry.date))}</time></p>
      <h3>${escape(headline)}</h3>
    </div>
  </header>
  <div class="dispatch-body">
    <dl class="decisions">
      <div class="use"><dt>So setzt Heidewitzka das ein</dt><dd>${escape(use)}</dd></div>
      <div class="market"><dt>Für diesen Markt besonders relevant</dt><dd>${escape(market)}</dd></div>
    </dl>
    <p class="fact"><strong>Was sich ändert</strong> ${escape(entry.summary)}</p>
    <p class="rollout"><strong>Stand der Meldung</strong> · ${escape(entry.status)}</p>
    ${sources ? `<ul class="sources" aria-label="Quellen">${sources}</ul>` : ''}
  </div>
</article>`;
}

function render(nonce) {
  const options = platforms.map(value => `<option value="${escape(value)}">${escape(platformName(value))}</option>`).join('');
  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#181b18">
  <title>PPC-Newsbriefing | Heidewitzka · Variante B</title>
  <style nonce="${nonce}">${css}</style>
</head>
<body>
  <header class="top"><div class="wrap top-inner">
    <a class="wordmark" href="/intern" aria-label="Heidewitzka Cockpit">heidewitzka<span>.</span></a>
    <div class="top-actions"><span class="preview">Interne Variante B</span><a class="compare" href="/news">Original ansehen ${externalArrow}</a></div>
  </div></header>
  <main>
    <section class="hero" aria-labelledby="briefing-title"><div class="wrap hero-inner">
      <div class="hero-copy">
        <p class="overline"><span></span> PPC-Newsbriefing</p>
        <h1 id="briefing-title">Was sich bei Ads ändert.<br><em>Wie wir es nutzen.</em></h1>
        <p class="intro">Neue Anzeigenformate, bessere Messung, andere Regeln. Wir zeigen, wann daraus ein sinnvoller Kampagnentest wird und für welche Märkte das Update zählt.</p>
        <a class="jump" href="#meldungen">Zu den Meldungen <span aria-hidden="true">↓</span></a>
      </div>
      <svg class="hero-art" viewBox="0 0 360 270" aria-hidden="true" focusable="false">
        <path class="grid" d="M18 45h324M18 90h324M18 135h324M18 180h324M18 225h324M45 18v234m45-234v234m45-234v234m45-234v234m45-234v234m45-234v234m45-234v234"/>
        <circle class="radar" cx="184" cy="135" r="106"/><circle class="radar" cx="184" cy="135" r="74"/><circle class="radar" cx="184" cy="135" r="41"/>
        <path class="sweep" d="M184 135 283 97a106 106 0 0 0-48-55Z"/>
        <path class="signal" d="m54 201 78-49 32 22 49-76 25 15 66-57"/><path class="signal" d="m280 56 24 0 0 24"/>
        <circle class="node" cx="132" cy="152" r="6"/><circle class="node" cx="213" cy="98" r="6"/><circle class="node" cx="304" cy="56" r="6"/>
      </svg>
    </div></section>
    <section class="wrap briefings" id="meldungen" aria-labelledby="dispatches-title">
      <div class="section-head">
        <div><h2 id="dispatches-title">Die Meldungen</h2><p class="edition">${entries.length ? `Stand ${escape(displayDate(entries[0].date))} · ` : ''}<span id="news-count" role="status">${entries.length} Meldungen</span></p></div>
        <div id="filter-panel" class="filter-panel" hidden><label for="platform">Plattform filtern</label><select id="platform"><option value="">Alle Plattformen</option>${options}</select></div>
      </div>
      <div class="dispatches">${entries.map(card).join('\n')}</div>
    </section>
  </main>
  <footer class="page-footer"><div class="wrap"><a class="wordmark" href="/intern">heidewitzka<span>.</span></a><span>Performance Marketing + AI Operations</span><a href="/news">Zur öffentlichen News-Seite ${externalArrow}</a></div></footer>
  <script nonce="${nonce}">${filter}</script>
</body>
</html>`;
}

module.exports = render;
