const calculator = document.querySelector('.calc');
const fields = [...calculator.querySelectorAll('input')];
const result = calculator.querySelector('output');
const euro = new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
function update() {
  const [cost, count, actual] = fields.map(field => field.valueAsNumber);
  if (fields.some(field => !field.validity.valid)) {
    result.textContent = 'Bitte alle Beträge und Stückzahlen gültig eintragen.';
    return;
  }
  switch(calculator.dataset.topic){
    case 'chatgpt-ads': {
      const total = Math.ceil((Math.round(cost*100)+190000)/Math.round(count*100));
      result.textContent = 'Mindestens ' + total.toLocaleString('de-DE') + (total===1?' qualifizierte Anfrage':' qualifizierte Anfragen');
      break;
    }
    case 'google-ads':
      result.textContent = euro.format(cost/count) + ' je qualifizierter Anfrage';
      break;
    case 'google-ads-audit':
      result.textContent = euro.format(cost/count) + ' je Conversion · ' + euro.format(cost/actual) + ' je bestätigter Anfrage';
  }
}
calculator.addEventListener('input',update);
update();
