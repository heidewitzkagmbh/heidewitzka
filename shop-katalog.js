(() => {
 'use strict';
 const print = document.querySelector('[data-print-sample]');
 if (print) {
  print.hidden=false;
  print.addEventListener('click',()=>{
   document.body.classList.add('hw-sample-only');
   window.print();
  });
  window.addEventListener('afterprint',()=>document.body.classList.remove('hw-sample-only'));
 }
 const form=document.getElementById('shop-filters');
 if(!form)return;
 const count=document.getElementById('shop-count');
 const expand=document.getElementById('shop-expand');
 const empty=document.querySelector('.shop-empty');
 const normalize=s=>s.toLocaleLowerCase('de-DE').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
 const sections=[...document.querySelectorAll('[data-group]')].map(el=>{
  const label=el.querySelector('h2').textContent;
  const items=[...el.querySelectorAll('.shop-teaser')].map(node=>({node,text:normalize([node.textContent,node.dataset.find,node.dataset.need,label].join(' '))}));
  const button=el.querySelector('.shop-more');
  const group={el,items,button,label,opened:false};
  button.addEventListener('click',()=>{
   group.opened=!group.opened;
   update();
   if(group.opened)items[3]?.node.querySelector('a.btn')?.focus();
   else group.el.scrollIntoView({block:'start'});
  });
  return group;
 });
 const fields=['suche','bereich','anliegen','turnus'];
 const field=name=>form.elements.namedItem(name);
 const update=()=>{
  const [query,area,need,cycle]=fields.map(f=>field(f).value.trim());
  const words=normalize(query).split(' ').filter(Boolean);
  const filtered=!!(words.length||area||need||cycle);
  let num=0;
  sections.forEach(g=>{
   let n=0;
   for(const {node,text} of g.items){
    const show=(!area||area===g.el.dataset.group)&&(!need||need===node.dataset.need)&&(!cycle||cycle===node.dataset.cycle)&&words.every(w=>text.includes(w));
    if(show)n++;
    node.hidden=!show||(!filtered&&!g.opened&&n>3);
   }
   g.el.hidden=n===0;
   g.el.querySelector('.shop-group-title span').textContent=n+(n===1?' Leistung':' Leistungen');
   g.button.hidden=filtered||n<=3;
   g.button.textContent=g.opened?'Weniger anzeigen':'Alle '+n+' Leistungen anzeigen';
   g.button.setAttribute('aria-expanded',String(g.opened));
   g.button.setAttribute('aria-label',g.label+' – '+g.button.textContent);
   num+=n;
  });
  const all=sections.every(g=>g.opened);
  const areaCount=sections.length===1?'einem Bereich':sections.length+' Bereichen';
  count.textContent=num+(num===1?' Leistung':' Leistungen')+(filtered?' gefunden':' in '+areaCount);
  empty.hidden=num!==0;expand.hidden=filtered||sections.every(g=>g.items.length<=3);
  expand.textContent=all?'Auswahl kompakt anzeigen':'Alle '+num+' Leistungen anzeigen';
  expand.setAttribute('aria-expanded',String(all));
 };
 function setUrl(){
  const url=new URL(location.href);
  for(const name of fields){const v=field(name).value.trim();if(v)url.searchParams.set(name,v);else url.searchParams.delete(name)}
  if(url.hash&&url.hash!=='#leistungen')url.hash='';
  history.replaceState(history.state,'',url);
 }
 let pending;
 function change(){update();clearTimeout(pending);pending=setTimeout(setUrl,200)}
 function reveal(){
  if(!location.hash||location.hash==='#leistungen')return;
  const target=document.getElementById(location.hash.slice(1));
  const group=sections.find(g=>target&&g.el.contains(target));
  if(!group)return;
  for(const name of fields)field(name).value='';
  group.opened=true;update();requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 }
 const initial=new URLSearchParams(location.search);
 for(const name of fields){const v=initial.get(name);if(v&&v.length<=100)field(name).value=v}
 form.hidden=false;
 form.addEventListener('input',change);
 form.addEventListener('change',change);
 form.addEventListener('submit',e=>{e.preventDefault();update();setUrl()});
 form.addEventListener('reset',()=>{sections.forEach(g=>g.opened=false);requestAnimationFrame(()=>{change();field('suche').focus()})});
 expand.addEventListener('click',()=>{const open=!sections.every(g=>g.opened);sections.forEach(g=>g.opened=open);update()});
 window.addEventListener('hashchange',reveal);
 window.addEventListener('pageshow',update);
 update();reveal();
})();
