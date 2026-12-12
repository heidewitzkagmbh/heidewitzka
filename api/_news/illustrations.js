// Kleine redaktionelle Vignetten, keine Produkt-Screenshots oder Leistungsdaten.
const frames = {
  mobile: '<rect x="61" y="12" width="57" height="80" rx="10"/><path d="M75 26h29M80 79h18"/><path class="accent" d="m76 47 7 3 6 15h15l5-12H84"/><circle cx="92" cy="72" r="2"/><circle cx="103" cy="72" r="2"/><path d="m134 43 9 9-9 9m-15-9h24"/>',
  tv: '<rect x="32" y="20" width="116" height="58" rx="9"/><path d="M90 78v12m-25 0h50"/><path d="m62 37 19 12-19 12Z"/><rect class="accent" x="96" y="36" width="34" height="26" rx="5"/><path d="M97 44h32m-24 10h8"/>',
  pin: '<circle cx="90" cy="52" r="35"/><path d="M55 52h70M90 17c-19 18-19 52 0 70m0-70c19 18 19 52 0 70"/><path class="accent" d="M119 21a12 12 0 0 1 24 0c0 10-12 21-12 21s-12-11-12-21Z"/><circle cx="131" cy="21" r="3"/>',
  bars: '<path d="M35 21v62h112"/><rect x="50" y="59" width="15" height="24" rx="2"/><rect x="77" y="45" width="15" height="38" rx="2"/><rect class="accent" x="104" y="30" width="15" height="53" rx="2"/><path d="m73 29 14 2 22-14m-9 0h9v9"/>',
  brief: '<rect x="51" y="20" width="76" height="64" rx="8"/><path d="M64 35h46m-46 12h38m-38 12h22m-22 12h28"/><path class="accent" d="m128 43 5 12 12 5-12 5-5 12-5-12-12-5 12-5Z"/>',
  image: '<rect x="42" y="24" width="96" height="57" rx="8"/><circle cx="112" cy="41" r="5"/><path class="accent" d="m43 70 27-27 21 21 10-10 34 24H48Z"/><path d="M52 87h78"/>',
  pause: '<rect x="39" y="25" width="102" height="57" rx="8"/><path d="M39 37h102M48 31h1m6 0h1m6 0h1"/><circle class="accent" cx="90" cy="59" r="15"/><path d="M86 53v12m8-12v12"/>',
  clock: '<circle cx="90" cy="52" r="34"/><path d="M90 26v5m26 21h-5m-21 26v-5m-26-21h5"/><path d="M90 39v14l11 6"/><path class="accent" d="M127 27a43 43 0 0 1 0 50l-5-8m5 8 9-3"/>',
  shelf: '<rect x="35" y="18" width="110" height="69" rx="8"/><path d="m80 30 18 10-18 10Z"/><rect x="45" y="59" width="24" height="17" rx="3"/><rect class="accent" x="78" y="59" width="24" height="17" rx="3"/><rect x="111" y="59" width="24" height="17" rx="3"/>',
  radar: '<circle cx="90" cy="52" r="35"/><circle cx="90" cy="52" r="24"/><circle cx="90" cy="52" r="12"/><path d="m90 52 25-25"/><circle class="accent" cx="114" cy="29" r="6"/><circle class="accent" cx="72" cy="60" r="4"/>',
  bridge: '<rect x="27" y="35" width="43" height="34" rx="7"/><rect class="accent" x="110" y="35" width="43" height="34" rx="7"/><path d="M41 47h15m-15 9h10m73-9h15m-15 9h10M71 52h38m-14-9 10 9-10 9"/>',
  search: '<rect x="37" y="25" width="83" height="54" rx="8"/><path d="M48 38h40m-40 12h28m-28 12h22"/><circle class="accent" cx="116" cy="53" r="16"/><path d="m127 65 15 15"/>',
  route: '<rect x="29" y="43" width="32" height="18" rx="4"/><rect class="accent" x="119" y="21" width="32" height="18" rx="4"/><rect x="119" y="65" width="32" height="18" rx="4"/><path d="M61 52h28m0 0V30h30m-30 22v22h30m-11-50 6 6-6 6"/>',
  shield: '<path class="accent" d="M90 17c12 7 20 9 33 11v22c0 17-11 30-33 38-22-8-33-21-33-38V28c13-2 21-4 33-11Z"/><path d="m76 52 10 10 18-20"/>',
  split: '<rect x="35" y="24" width="110" height="57" rx="8"/><path d="M90 25v55"/><circle cx="63" cy="49" r="7"/><path d="M52 67c4-8 18-8 22 0"/><circle class="accent" cx="117" cy="49" r="7"/><path d="M106 67c4-8 18-8 22 0"/>',
  target: '<circle cx="90" cy="52" r="31"/><circle cx="90" cy="52" r="20"/><circle class="accent" cx="90" cy="52" r="8"/><path d="m90 52 34-34m-12 0h12v12"/>',
  film: '<rect x="36" y="23" width="108" height="58" rx="8"/><path d="m79 37 25 15-25 15Z"/><path d="M46 35h8m-8 17h8m-8 17h8m72-34h8m-8 17h8m-8 17h8"/>',
};
const platforms = {
  'Google Ads': 'sky',
  'Microsoft Ads': 'blue',
  'ChatGPT Ads': 'mint',
  Meta: 'lavender',
  Pinterest: 'rose',
  TikTok: 'peach',
};
function graphic(platform, motif) {
  const shape = Object.hasOwn(frames, motif) ? frames[motif] : frames.brief;
  const color = Object.hasOwn(platforms, platform) ? platforms[platform] : 'mint';
  return `<div class="vignette ${color}" aria-hidden="true"><svg viewBox="0 0 180 104" focusable="false"><path class="guide" d="M12 17h156M12 52h156M12 87h156M24 7v90m44-90v90m44-90v90m44-90v90"/><g class="motif">${shape}</g></svg></div>`;
}
module.exports = graphic;
