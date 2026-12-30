(() => {
  const card = document.getElementById('projects');
  const picker = card.querySelector('.project-picker');
  const [two, four, toggle] = picker.querySelectorAll('button');
  const cover = card.querySelector('img');
  const title = card.querySelector('h3');
  const link = card.querySelector('a');
  let number = 2;
  let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;
  function show(n) {
    number = n;
    const name = 'Digimon World ' + n;
    cover.src = 'digimon-world-' + n + '-em-breve.webp';
    cover.alt = 'Capa de ' + name + ' — em breve em português brasileiro';
    title.textContent = name + ' — PT-BR';
    card.querySelector('p').textContent = 'Tradução em andamento para ' + (n === 2 ? 'PlayStation.' : 'PlayStation 2.');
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