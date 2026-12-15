// Static shop pages for clean URLs. Only public service copy belongs in scripts/shop/.
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,s)=>fs.writeFileSync(p,s);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const origin='https://www.heidewitzka.io';
const names=['','Google & Microsoft Ads','Paid Social','Tracking & Reporting','Strategie & Beratung','Landingpages','Werbemittel & Content','KI & Automatisierung','Laufende Betreuung'];
const groups=['','suchanzeigen','paid-social','tracking','strategie','landingpages','werbemittel','ki','betreuung'];
const counts=[0,18,13,17,13,11,13,14,11];
const registry=new Map();
for(let g=1;g<=8;g++){
 const entries=JSON.parse(read(`scripts/shop/bereich-${g}.json`));
 if(entries.length!==counts[g]) throw Error('Shop category count: '+g);
 for(const entry of entries){
  if(registry.has(entry.i)||!/^\/shop\/[a-z0-9-]+$/.test(entry.url)) throw Error('Invalid service '+entry.i);
  registry.set(entry.i,{...entry,g});
 }
}
const all=[...registry.values()];
const shop=read('shop.html');
const match=(s,r)=>{const a=s.match(r);if(!a)throw Error('Missing shop component: '+r);return a[0]};
const nav=match(shop,/<div class="nav-wrap">[\s\S]*?<\/nav><\/div><\/div>/);
const footer=match(shop,/<footer class="footer">[\s\S]*?<\/html>/);
const contact=match(shop,/<section aria-label="Gespräch mit Tim Vogt"[\s\S]*?<\/section>/);
const publicCss='<link rel="stylesheet" href="/shop-katalog.css?v=26-12-15">';
const scripts='<script src="/shop-katalog.js?v=26-12-15" defer></script>';
const extras=[
 [1,'google-ads-audit','Kontoprüfung','Konto prüfen'],
 [1,'google-shopping-css','Shopping','Kampagnen starten oder verbessern'],
 [2,'meta-ads-audit','Kontoprüfung','Konto prüfen'],
 [3,'tracking-check','Fehlerdiagnose','Messung klären'],
 [1,'kampagnenaufbau','Kanalübergreifend','Kampagnen starten oder verbessern'],
 [4,'strategie-sparring','Beratung','Budget entscheiden'],
 [8,'marketing-unterstuetzung','Unterstützung','Betreuung finden'],
 [7,'chatgpt-ads-pilot','ChatGPT Ads','Kampagnen starten oder verbessern'],
 [3,'google-analytics-4-einrichten','Analytics','Messung klären'],
 [3,'search-console-einrichten','Google Search Console','Messung klären'],
 [3,'tag-manager-einrichten','Tag Management','Messung klären'],
 [4,'second-opinion-agenturreport','Agenturreport','Agentur beurteilen oder wechseln']
];
const original=[...shop.matchAll(/<article class="hw-service" id="([^"]+)">([\s\S]*?)<\/article>/g)];
const cards=[];

for(const [g,slug,tag,intent] of extras){
 const card=original.find(m=>m[2].includes('href="/shop/'+slug+'"'));
 if(!card)throw Error('Missing original '+slug);
 const [,id,s]=card;
 const title=match(s,/<h2>.*?<\/h2>/).slice(4,-5);
 const price=match(s,/<div class="hw-price">.*?<\/div>/);
 const period=price.includes('pro Stunde')?'stunde':'einmalig';
 const refs=[...s.matchAll(/<span [^>]*class="hw-anchor"[^>]*><\/span>/g)].map(m=>m[0]).join('');

 const body=match(s,/<p>.*?<\/p>/);
 const note=match(s,/<p class="hw-scope-note">.*?<\/p>/).replace('Ab-Preise','Einstiegspreise');
 cards.push({g,id,slug,tag,title,intent,period,refs,body,note,price,url:'/shop/'+slug,search:slug==='strategie-sparring'?'Marketing-Sparring für Geschäftsführer '+registry.get(60).q:''});
}
const product=a=>`<a href="${a.url}">${esc(a.t)}</a>`;
const href=a=>'/kontakt?service='+(a.i===60?'strategie-sparring':'shop-'+a.url.slice(6))+'#projektanfrage';
const sampleNames={ad:'Motiv und Aussage',film:'Storyboard',steps:'Ablauf',metric:'Vergleich',table:'Auszug'};
const printBtn='<button type="button" class="hw-print" data-print-sample hidden>Muster drucken oder als PDF sichern <span aria-hidden="true">↓</span></button>';
function example(a){
 const rows=a.rows.map(r=>r.map(esc));
 let content='';
 if(a.chart){
  const [cap,left,x,right,y]=a.chart;
  content=`<div class="ex-bars"><strong>${esc(cap)}</strong>${[[left,x],[right,y]].map(([k,v])=>`<div><span>${esc(k)}</span><i aria-hidden="true" style="width:${(v/Math.max(x,y)*100).toFixed(2)}%"></i><b>${v.toLocaleString('de-DE')}</b></div>`).join('')}</div>`;
 }
 if(a.kind==='steps'||a.kind==='film'){
  content+=`<ol class="ex-steps ${a.kind==='film'?'film':''}">${rows.map(([k,v],i)=>`<li><span aria-hidden="true">0${i+1}</span><div><b>${k}</b><p>${v}</p></div></li>`).join('')}</ol>`;
 }else if(a.kind==='ad'){
  const [[k,x],[l,y],[m,z]]=rows;
  content+=`<div class="ex-mock"><small>${k}</small><p>${x}</p><div><b>${l}</b> · ${y}</div></div><div class="ex-note"><b>${m}</b> · ${z}</div>`;
 }else{
  content+=`<table aria-label="Arbeitsprobe mit fiktiven Daten"><tbody>${rows.map(([k,x])=>`<tr><th scope="row">${k}</th><td>${x}</td></tr>`).join('')}</tbody></table>`;
 }
 return `<section class="hw-example hw-tone-${a.g}" id="arbeitsprobe" aria-label="Arbeitsprobe">
 <div><div class="hw-kicker">Musterbeispiel · fiktive Daten</div><h2>${esc(a.result)}</h2></div>
 <div class="ex-sheet"><div class="ex-head"><strong>${esc(a.focus)}</strong><span>${sampleNames[a.kind]}</span></div>${content}</div>${printBtn}</section>`
}
const basis=['','Weitere Konten, Zeiträume und Märkte','Zusätzliche Zielgruppen und Anzeigenvarianten','Weitere Systeme, Datenquellen und Testfälle','Zusätzliche Märkte, Angebote oder Abstimmungstermine','Weitere Seiten, Geräte und Testvarianten','Weitere Formate, Sprachen und Korrekturschleifen','Weitere Datenquellen, Integrationen und Freigabestufen','Häufigere Prüfungen oder zusätzliche Aufgaben'];
const method=['','Wir gleichen die Vorgaben mit den Kontodaten ab und halten fest, welche Entscheidung sich daraus ableiten lässt.','Wir stimmen Zielgruppe, Botschaft und gewünschte Handlung aufeinander ab.','Wir prüfen den Weg von der Quelle zur Auswertung und dokumentieren, wo Messwerte fehlen oder abweichen.','Wir vergleichen die Optionen und benennen die Annahmen, die Ihre Entscheidung verändern können.','Wir verfolgen den Weg aus Sicht des Besuchers und prüfen die entscheidende Stelle auch auf kleinen Bildschirmen.','Wir stimmen den Einsatz mit Ihnen ab und legen einen prüfbaren Arbeitsstand zur Freigabe vor.','Wir prüfen den Anwendungsfall anhand freigegebener Daten. Die fachliche Entscheidung bleibt bei Ihrem Team.','Wir legen Turnus, Eingriffsrechte und Meldewege gemeinsam fest. Änderungen außerhalb dieses Rahmens stimmen wir vorab ab.'];
function faq(a){
 const q=[a.faq,['Was brauchen Sie von uns?',a.inp+'. Wir klären vorab, welche Auszüge genügen. Für Konten nutzen wir freigegebene Rollen. Bitte senden Sie keine Passwörter.']];
 if(a.g===8)q.push(['Welche Laufzeit gilt?','Wir vereinbaren Laufzeit, Kündigungsmöglichkeiten, Reaktionszeiten und den ersten Termin vor dem Start. Die monatliche Angabe beschreibt den Abrechnungszeitraum.']);
 else if(a.g===6&&a.i!==85)q.push(['Wie erfolgt die Freigabe?', 'Sie prüfen den Arbeitsstand anhand des vereinbarten Briefings. Weitere Nutzungsrechte, Formate und zusätzliche Feedbackrunden klären wir vor der Produktion.']);
 else if(a.i===87)q.push(['Wie viel Zeit sollten wir einplanen?','Drei Stunden für den gemeinsamen Workshop. Das vorbereitende Gespräch führen wir mit der projektverantwortlichen Person.']);
 else if([1,2,3,4,5,6,8,9,19,24,49,55,56,58,61,62,63,64,70,71,72].includes(a.i))q.push(['Können wir die Ergebnisse an unsere Agentur weitergeben?','Ja. Wir unterscheiden in der Übergabe zwischen belegbaren Beobachtungen und offenen Annahmen. So kann Ihr Team die Empfehlung nachvollziehen und selbst umsetzen.']);
 else q.push(['Wann können wir mit dem Ergebnis rechnen?', 'Für den genannten Umfang planen wir '+a.term+' ein. Der Zeitraum beginnt zum vereinbarten Start, sobald uns die erforderlichen Unterlagen und Rechte vorliegen. Abhängigkeiten von Dritten besprechen wir vorab.']);
 return q.map(([k,v])=>`<details><summary>${esc(k)}</summary><p>${esc(v)}</p></details>`).join('');
}
const pointers={
 1:['google-ads-audit','Für eine vollständige Kontoanalyse empfehlen wir das Google Ads Audit.'],
 24:['meta-ads-audit','Für das gesamte Werbekonto eignet sich unser Meta Ads Audit.'],
 33:['tracking-check','Die Ursache ist noch unklar? Mit der Tracking-Prüfung grenzen wir den Fehler zuerst ein.'],
 41:['google-analytics-4-einrichten','Wenn die Grundlage fehlt, richten wir Google Analytics 4 ein.'],
 98:['chatgpt-ads-pilot','Für einen konkreten Kampagnentest steht der 60-Tage-Pilot zur Verfügung.'],
 101:['second-opinion-agenturreport','Für einen einzelnen Monatsreport genügt die einmalige Zweitmeinung.'],
 108:['marketing-unterstuetzung','Für gelegentliche Aufgaben bieten wir auch einzelne Stunden an.']
};
const related=(url,markup)=>`<!--shop-related:${url.slice(6)}-->${markup}<!--/shop-related-->`;
function head(title,description,url){
 const t=esc(title+' | Heidewitzka'),d=esc(description);
 return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
 <title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="${origin+url}">
 <meta property="og:type" content="website"><meta property="og:site_name" content="Heidewitzka"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${origin+url}"><meta name="twitter:card" content="summary">
 <link href="/styles.css" rel="stylesheet"><link href="/site-refinement.css?v=20261027" rel="stylesheet">${publicCss}
 <link rel="stylesheet" href="/analytics-consent.css"><script defer src="/analytics-consent.js"></script>${scripts}</head><body class="hw-refined">${nav}`
}
function page(a){
 const alt=registry.get(a.alt),next=registry.get(a.nxt);
 const more=pointers[a.i];
 const period=a.g===8?'Monatliches Honorar':'Einmaliges Honorar';
 const name=esc(a.t),pay=esc(a.price),link=href(a);
 const norm=`${basis[a.g]} kalkulieren wir gesondert.`;
 const text=a.g===8?'Den ersten Termin, die Laufzeit und den Umfang der Betreuung stimmen wir vorab mit Ihnen ab.':a.i===87?'Den Workshoptermin vereinbaren wir persönlich.':'Voraussichtlich '+a.term+' ab dem vereinbarten Projektstart.';
 const schema={'@context':'https://schema.org','@type':'Service',name:a.t,description:a.lead,url:origin+a.url,provider:{'@type':'Organization',name:'Heidewitzka GmbH',url:origin+'/'}};
 return head(a.t,a.q+' '+a.lead,a.url)+`
 <main class="hw-pdp hw-tone-${a.g}">

 <div class="wrap hw-split">
 <div class="hw-offer"><div class="hw-kicker"><a href="/shop?bereich=${groups[a.g]}#leistungen">${esc(names[a.g])}</a> · ${esc(a.role)}</div><h1>${name}</h1>
 <p class="hw-question">${esc(a.q)}</p><p class="product-detail-lead">${esc(a.lead)}</p>
 <div class="hw-cost">${pay} <span>${a.cad} · netto zzgl. USt.</span></div><p class="hw-deadline">${text}</p>
 <ul class="hw-includes"><li>${esc(a.scope)}</li><li>${esc(a.result)}</li></ul>
 <div class="hw-buttons"><a class="btn" href="${link}">${esc(a.focus)} anfragen <span aria-hidden="true">→</span></a><a href="#arbeitsprobe">Muster ansehen ↓</a></div>
 <p class="hw-limit">Unverbindliche Anfrage. Honorar, Umfang und Termin bestätigen wir vor der Beauftragung.</p></div>
 ${example(a)}</div>
 <section class="hw-soft hw-chapter"><div class="wrap hw-halves"><div><div class="hw-kicker">Ihre Entscheidung</div><h2>Wann passt die Leistung?</h2>
 <p>${esc(a.context)}</p>${related(alt.url,`<p>Wenn ${esc(a.when)}, passt das Angebot „${product(alt)}“.</p>`)}
 ${more?related('/shop/'+more[0],`<p><a href="/shop/${more[0]}">${esc(more[1])}</a></p>`):''}</div>
 <div><div class="hw-kicker">${period}</div><h2>Was ist im Preis enthalten?</h2>
 <p><strong>${esc(a.scope)}.</strong> ${norm} Werbebudgets und externe Kosten wie Lizenzgebühren kommen gegebenenfalls hinzu.</p><p><strong>Außerhalb des beschriebenen Umfangs</strong><br>${esc(a.exc)}.</p></div></div></section>
 <section class="wrap hw-chapter"><div class="hw-kicker">Zusammenarbeit</div><h2>Von der Anfrage zur Übergabe</h2>
 <div class="hw-process"><div><h3>01 · Ausgangslage</h3><p>${esc(a.inp)}. Wir klären, was bereits vorliegt und welche Unterlagen wir benötigen.</p></div>
 <div><h3>02 · ${esc(a.focus)}</h3><p>${[7,11,12,17,31,86,87,97,98,99].includes(a.i)?'Wir vergleichen die Möglichkeiten und zeigen, welche Voraussetzungen für Ihren nächsten Schritt noch fehlen.':method[a.g]}</p></div>
 <div><h3>03 · Ergebnis</h3><p>${esc(a.result)}. Wir erläutern die nächsten Schritte und halten offene Fragen fest.</p></div></div></section>
 <section class="wrap hw-halves hw-chapter hw-qa"><div><div class="hw-kicker">Vor der Beauftragung</div><h2>Häufige Fragen</h2><p>Sie können das Ergebnis unabhängig von einem Folgeauftrag nutzen.</p>
 ${related(next.url,`<a class="hw-next" href="${next.url}"><span class="hw-kicker">Bei weiterem Bedarf</span><strong>${esc(next.t)} →</strong><span>${esc(next.q)}</span></a>`)}</div>
 <div class="hw-questions">${faq(a)}</div></section>
 <section class="wrap hw-contact" id="gespraech" aria-label="Gespräch mit Tim Vogt"><img alt="Tim Vogt" width="230" height="170" loading="lazy" src="/assets/tim-vogt-portrait-rectangular.jpg"><div class="hw-contact-copy"><p>Schildern Sie mir Ihre Ausgangslage. Gemeinsam klären wir, was für „${name}“ bereits vorliegt und welche Schritte wir übernehmen.</p><p class="hw-contact-author">Tim Vogt – Heidewitzka GmbH</p></div>
 <div class="hw-contact-actions"><a href="${link}">Leistung anfragen <span aria-hidden="true">→</span></a><a href="/shop">Alle Leistungen <span aria-hidden="true">→</span></a></div></section>
 <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script></main>`+footer;
}

// Static cards for the full selection. Filtering and progressive disclosure only enhance the HTML.
for(const a of all){
 if(a.i===60)continue;
 const slug=a.url.slice(6),id='angebot-'+slug;
 const [k,v]=a.rows[0];
 cards.push({g:a.g,id,slug,url:a.url,tag:a.focus,intent:a.intent,period:a.cad,title:esc(a.t),refs:'',search:a.role+' '+a.result,
  body:`<p>${esc(a.q)}</p><div class="shop-example"><b>Beispiel · ${esc(k)}</b>${esc(v)}</div>`,
  note:`<p class="hw-scope-note">${esc(a.scope)}</p>`,price:`<div class="hw-price">${esc(a.price)}<span>${a.cad} · netto</span></div>`});
}
if(new Set(cards.map(c=>c.url)).size!==cards.length||cards.length!==121)throw Error('Product URL collision');
const card=c=>`<article class="hw-service shop-teaser hw-tone-${c.g}" id="${c.id}" data-shop-product="${c.slug}" data-cycle="${c.period}" data-need="${esc(c.intent)}" data-find="${esc(c.slug+' '+c.search)}">${c.refs}<div class="hw-kicker">${esc(c.tag)}</div>
 <h3>${c.title}</h3>${c.body}${c.note}${c.price}<a class="btn" href="${c.url}">Leistung ansehen <span aria-hidden="true">→</span></a></article>`;
const first={1:['google-ads-audit','microsoft-ads-audit','google-ads-quick-check'],2:['meta-ads-audit','linkedin-ads-audit','linkedin-zielgruppenanalyse'],3:['tracking-check','conversion-tracking-reparieren','leadqualitaet-analysieren'],4:['strategie-sparring','second-opinion-agenturreport','werbebudget-check'],5:['landingpage-quick-check','landingpage-audit','kampagnenlandingpage-erstellen'],6:['google-ads-textpaket','social-ads-creative-paket','whitepaper-erstellen'],7:['chatgpt-ads-potenzialanalyse','chatgpt-ads-pilot','ki-potenziale-im-marketing'],8:['marketing-unterstuetzung','marketing-support-kontingent','unabhaengige-agenturkontrolle']};
const groupsHTML=groups.slice(1).map((tag,i)=>{
 const g=i+1, priority=s=>{const n=first[g].indexOf(s);return n<0?100:n};
 const subset=cards.filter(c=>c.g===g).sort((a,b)=>priority(a.slug)-priority(b.slug));
 return `<section class="shop-group" id="bereich-${tag}" data-group="${tag}"><div class="shop-group-title"><h2>${esc(names[g])}</h2><span>${subset.length} Leistungen</span></div>
 <div class="hw-services" id="liste-${tag}">${subset.map(card).join('\n')}</div><button hidden class="shop-more" type="button" aria-controls="liste-${tag}">Alle Leistungen in diesem Bereich anzeigen</button></section>`
}).join('\n');
const needs=[...new Set(cards.map(c=>c.intent))].sort((a,b)=>a.localeCompare(b,'de'));
const options=groups.slice(1).map((t,i)=>`<option value="${t}">${esc(names[i+1])}</option>`).join('');
const endShop=match(shop,/<section class="section hw-soft">[\s\S]*?<\/main>/);
const catalog=head('Leistungen & Preise','Was kosten Kampagnen, Tracking, Beratung und KI im Marketing? Leistungen nach Aufgabe auswählen, Beispiele ansehen und unverbindlich anfragen.','/shop')+`
 <main><section class="wrap shop-intro"><div class="hw-kicker">Leistungen &amp; Preise</div><h1>Was möchten Sie erreichen?</h1>
 <p class="lead">Ein Werbekonto prüfen, Anfragen verlässlich messen oder die nächste Budgetentscheidung vorbereiten. Finden Sie die passende Leistung für Ihre Aufgabe.</p>
 </section>
 <div class="wrap" id="leistungen">
 <form id="shop-filters" hidden role="search" aria-label="Leistungen suchen">
 <label>Suche<input type="search" name="suche" placeholder="z. B. Tracking, LinkedIn, Agenturwechsel" maxlength="100"></label>
 <label>Bereich<select name="bereich"><option value="">Alle Bereiche</option>${options}</select></label>
 <label>Anliegen<select name="anliegen"><option value="">Alle Anliegen</option>${needs.map(k=>`<option>${esc(k)}</option>`).join('')}</select></label>
 <label>Abrechnung<select name="turnus"><option value="">Alle Modelle</option><option value="einmalig">Einmalig</option><option value="monatlich">Monatlich</option><option value="stunde">Pro Stunde</option></select></label>
 <button type="reset" class="btn">Zurücksetzen</button></form>
 <div class="shop-count"><strong role="status" id="shop-count">${cards.length} Leistungen in 8 Bereichen</strong><button hidden type="button" id="shop-expand">Alle Leistungen aufklappen</button></div>
 <p class="shop-terms">Alle Honorare netto zzgl. Umsatzsteuer. Preise und Zeitangaben dienen der Orientierung. Vor der Beauftragung bestätigen wir Umfang, Honorar und Termin. Werbebudgets und externe Kosten werden gesondert vereinbart.</p>
 <div class="shop-empty" hidden><h2>Keine passende Leistung gefunden?</h2><p>Versuchen Sie einen anderen Suchbegriff, setzen Sie die Filter zurück oder <a href="/kontakt#projektanfrage">beschreiben Sie uns Ihre Aufgabe</a>.</p></div>
 ${groupsHTML}</div>${endShop}${footer}`;
const labelMap=read('service-inquiry.js');
for(const a of all){
 if(a.i===60)continue;
 if(!labelMap.includes('"shop-'+a.url.slice(6)+'"'))throw Error('Missing contact label '+a.url);
 const file=a.url.slice(1)+'.html';
 if(fs.existsSync(file)&&!read(file).includes('class="hw-pdp hw-tone-'))throw Error('Existing file '+file);
 const markup=page(a);
 if(/undefined|noindex|\[object Object\]/.test(markup))throw Error('Unexpected public copy '+file);
 write(file,markup);
}
// Keep the existing sparring URL and the existing hourly checkout intact.
function attach(slug,extra){
 const path='shop/'+slug+'.html';
 let s=read(path);
 if(!s.includes('id="shop-ergaenzung"')){
  const at=s.indexOf('<section class="section product-detail-section" id="leistungsumfang">');
  if(at<0)throw Error('Missing service marker '+path);
  s=s.slice(0,at)+extra+s.slice(at);
  write(path,s.replace('</head>',publicCss+scripts+'</head>'));
 }
}
const a=registry.get(60);
attach('strategie-sparring',`<section class="wrap shop-extension hw-halves hw-tone-4" id="shop-ergaenzung"><div><div class="hw-kicker">Marketing-Sparring für Geschäftsführer</div><h2>${esc(a.q)}</h2><p>${esc(a.context)}</p><p>${esc(a.lead)}</p><p><strong>${esc(a.faq[0])}</strong><br>${esc(a.faq[1])}</p><p><a href="${href(a)}">Strategie-Sparring anfragen →</a></p>${related(registry.get(103).url,`<p>Für regelmäßige Entscheidungen bieten wir auch das Angebot „${product(registry.get(103))}“ an.</p>`)}</div>${example(a)}</section>`);
attach('marketing-unterstuetzung',`<aside class="wrap shop-extension" id="shop-ergaenzung">${related(registry.get(108).url,`<div class="hw-kicker">Regelmäßige Unterstützung</div><h2>Sie brauchen jeden Monat Zeit für mehrere Aufgaben?</h2><p>Alternativ zu einzelnen Stunden können Sie das Paket „${product(registry.get(108))}“ anfragen. Sie erhalten eine Übersicht über die verteilten Stunden und Ihr Restbudget.</p>`)}</aside>`);
write('shop.html',catalog);

// Package the same generated pages and prices for the storefront and the editor.
const entities={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"};
const billing={einmalig:'einmalig',monatlich:'monatlich',stunde:'pro Stunde'};
const legacy=new Set(extras.map(([,slug])=>slug));
const editorProducts=cards.map(c=>{
 const match=c.price.match(/^<div class="hw-price">(ab )?([\d.]+) €<span>/);
 if(!match||!billing[c.period]) throw Error('Invalid editor price or billing model: '+c.slug);
 return {
  slug:c.slug,
  title:c.title.replace(/&(?:amp|lt|gt|quot|#39);/g,entity=>entities[entity]),
  group:names[c.g],
  billing:billing[c.period],
  prefix:match[1]||'',
  baseCents:Number(match[2].replaceAll('.',''))*100,
  baseLabel:match[2]+' €',
  legacy:legacy.has(c.slug)
 };
});
write('api/_shop/catalog.json',JSON.stringify(editorProducts));
write('api/_shop/pages.json',JSON.stringify({
 catalog,
 details:Object.fromEntries(cards.map(c=>[c.slug,read(c.url.slice(1)+'.html')]))
}));
console.log('Shop: '+cards.length+' services, '+(all.length-1)+' new detail pages.');

