(() => {
  const card = document.getElementById('projects');
  const picker = card.querySelector('.project-picker');
  const [two, four, toggle] = picker.querySelectorAll('button');
  const previewImages = card.querySelectorAll('.next-project-cover img');
  const previewCaption = card.querySelector('.project-preview-caption');
  const previews = {"2":[[115,"missao","Diálogo em português sobre a missão de treinamento"],[112,"cidade","Diálogo de Zudokorn na cidade"],[108,"creditos","Créditos de Mestre Tyranomon na abertura"]],"4":[[82,"digielfo","Diálogo de boas-vindas do Digi-Elfo em português"],[75,"tecnicas","Menu de técnicas, atributos e comandos traduzidos"],[7,"escolher","Seleção do Digimon com instruções em português"]]};
  const title = card.querySelector('h3');
  const link = card.querySelector('a');
  let number = 2;
  let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  function show(n) {
    number = n;
    const name = 'Digimon World ' + n;
    previews[n].forEach((item,index) => {
      previewImages[index].src = 'traducoes/digimon-world-' + n + '/' + item[1] + '.webp';
      previewImages[index].alt = item[2];
    });
    previewCaption.textContent = 'Prévia PT-BR · ' + previews[n][0][2];
    title.textContent = name + ' — PT-BR';
    card.querySelector('p').textContent = n === 2 ? 'Tradução em andamento para PlayStation. Confira diálogos da aventura e os créditos PT-BR.' : 'Tradução em andamento para PlayStation 2. Confira diálogos, seleção de Digimon e menus em português.';
    link.href = 'digimon-world-' + n + '.html';
    link.setAttribute('aria-label', 'Ver projeto de ' + name);
    two.setAttribute('aria-pressed', String(n === 2));
    four.setAttribute('aria-pressed', String(n === 4));
  }
  function schedule() {
    clearInterval(timer);
    toggle.textContent = running ? 'Ⅱ' : '▶';
    toggle.title = (running ? 'Pausar' : 'Retomar') + ' troca automática';
    toggle.setAttribute('aria-label', toggle.title);
    if (running && !document.hidden) timer = setInterval(() => {
      if (!(window.matchMedia('(hover: hover)').matches && card.matches(':hover')) && document.activeElement !== link) show(number === 2 ? 4 : 2);
    }, 7000);
  }
  for (const [btn,n] of [[two,2],[four,4]]) btn.onclick = () => {
    running = false;
    show(n);
    schedule();
  };
  toggle.onclick = () => { running = !running; schedule(); };
  document.addEventListener('visibilitychange',schedule);
  picker.hidden = false;
  show(2);
  schedule();
})();