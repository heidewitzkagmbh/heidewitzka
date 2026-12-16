const askAi = document.querySelector('[data-ask-ai]');

if (askAi) {
  const details = askAi.querySelector('#ask-ai-details');
  const question = askAi.querySelector('#ask-ai-question');
  const gemini = askAi.querySelector('[data-ask-ai-gemini]');
  const copy = askAi.querySelector('[data-ask-ai-copy]');
  const status = askAi.querySelector('.ask-ai-status');

  gemini.hidden = false;
  copy.hidden = false;

  gemini.addEventListener('click', () => {
    details.open = true;
    status.textContent = 'Kopieren Sie die Frage und fügen Sie sie in Gemini ein.';
    copy.focus();
  });

  details.addEventListener('toggle', () => {
    gemini.setAttribute('aria-expanded', String(details.open));
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(question.value);
      status.textContent = 'Frage in die Zwischenablage kopiert.';
    } catch {
      question.focus();
      question.select();
      status.textContent = 'Die Frage ist markiert und lässt sich manuell kopieren.';
    }
  });
}
