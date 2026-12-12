(() => {
const box=document.querySelector('.calc'), inputs=[...box.querySelectorAll('input')], out=box.querySelector('output');
const money=x=>x.toLocaleString('de-DE',{style:'currency',currency:'EUR'});
function update(){
 if(inputs.some(el=>!el.validity.valid)){out.textContent='Bitte prüfen Sie die Eingaben und die Prozentwerte (0 bis 100).';return;}
 const [m,b,c,d,e]=inputs.map(el=>el.valueAsNumber);
 let headline, explanation;
 if(box.dataset.topic==='chatgpt-ads'){
  const total=m+b+1900, limit=c*d/100;
  headline=limit?'Mindestens '+Math.ceil(total/limit-1e-10).toLocaleString('de-DE')+' qualifizierte Kontakte':'Keine Kostendeckung möglich';
  explanation=money(total)+' Gesamtkosten · '+money(limit)+' je Kontakt als Obergrenze. Bei halbierter Abschlussquote '+(limit?'brauchen Sie '+Math.ceil(2*total/limit-1e-10)+' Kontakte.':'bleibt der Ertrag null.');
 }else if(box.dataset.topic==='google-ads'){
  const total=m+b, delta=c*d*e/100-total;
  headline=money(delta)+' nach Kosten';
  explanation='Erwartungswert bei '+(c*d/100).toLocaleString('de-DE')+' Abschlüssen. Kosten pro Kontakt '+(c?money(total/c):'nicht berechenbar')+'. Für die Kostendeckung erforderlich: '+Math.ceil(total/e)+' Aufträge.';
 }else{
  headline=d?money(m/d)+' je bestätigtem Kontakt':'Keine bestätigten Kontakte';
  explanation=(b+c?money(m/(b+c))+' je gemeldeter Aktion. ':'Keine Aktionen gemeldet. ')+(d>b+c?'Weitere Kontaktquellen und Zeitraum prüfen.':d===b+c?'Die Anzahl stimmt überein. Prüfen Sie stichprobenartig die Zuordnung.':'Prüfen Sie Telefonklicks und Formulare auf Überschneidungen. Die Differenz belegt kein Einsparpotenzial.');
 }
 const detail=document.createElement('small');detail.textContent=explanation;out.replaceChildren(headline,detail);
}
function track(event){
 try{if(localStorage.getItem('heidewitzka.analyticsConsent.v1')==='granted' && document.getElementById('heidewitzka-gtm'))
 window.dataLayer.push({event,lp_topic:box.dataset.topic,lp_variant:location.pathname.split('/').pop()});}catch{}
}
box.addEventListener('input',update);update();
box.addEventListener('change',()=>track('lp_calculator_use'),{once:true});
document.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a)return;
 if(a.hasAttribute('download'))track('lp_pdf_click');
 else if(a.hostname==='calendly.com')track('lp_calendar_click');
 else if(a.protocol==='tel:')track('lp_phone_click');
});
const form=document.querySelector('form'), status=form.querySelector('[role=status]'), submit=form.querySelector('button');
fetch('/api/lp-contact',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(s=>{if(s?.available===true)form.hidden=false;}).catch(()=>{});
let key;
form.addEventListener('input',()=>{key=null;});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submit.disabled)return;
 submit.disabled=true;status.textContent='Anfrage wird übermittelt …';
 try{
 const body={...Object.fromEntries(new FormData(form)),source:'contact',topic:box.dataset.topic+' · '+location.pathname.split('/').pop()};
 key ||= crypto.randomUUID();
 const r=await fetch('/api/lp-contact',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok||!(await r.json()).sent)throw Error();
 form.reset();key=null;status.textContent='Vielen Dank. Wir melden uns per E-Mail.';track('generate_lead');
 }catch{status.textContent='Versand nicht bestätigt. Bitte versuchen Sie es erneut oder nutzen Sie den Telefonkontakt.';}
 finally{submit.disabled=false;}
});
})();