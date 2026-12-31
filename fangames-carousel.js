(() => {
  'use strict';
  const section = document.getElementById('fangames');
  if (!section) return;
  const grid = section.querySelector('[data-fan-slides]');
  const controls = section.querySelector('.fan-carousel-controls');
  if (!grid || !controls) return;
  const cards = Array.from(grid.querySelectorAll(':scope > .fan-news-card'));
  if (cards.length < 2) return;
  const prev = controls.querySelector('[data-fan-prev]');
  const next = controls.querySelector('[data-fan-next]');
  const toggle = controls.querySelector('[data-fan-toggle]');
  const position = controls.querySelector('[data-fan-position]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hover = window.matchMedia('(hover: hover)');
  let current = 0;
  let running = !motion.matches;
  let timer = null;
  let hovered = false;
  let focused = false;
  const period = 3000;
  function show(index) {
    current = (index + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const active = i === current;
      card.classList.toggle('is-current', active);
      card.inert = !active;
      card.setAttribute('aria-hidden', String(!active));
    });
    position.textContent = (current + 1) + ' / ' + cards.length;
  }
  function schedule() {
    clearTimeout(timer);
    timer = null;
    toggle.textContent = running ? 'Ⅱ' : '▶';
    toggle.setAttribute('aria-label', running ? 'Pausar rotação automática' : 'Retomar rotação automática');
    toggle.title = toggle.getAttribute('aria-label');
    if (running && !document.hidden && !hovered && !focused) {
      timer = setTimeout(() => { show(current + 1); schedule(); }, period);
    }
  }
  prev.addEventListener('click', () => { show(current - 1); schedule(); });
  next.addEventListener('click', () => { show(current + 1); schedule(); });
  toggle.addEventListener('click', () => { running = !running; schedule(); });
  grid.addEventListener('pointerenter', (event) => { if (hover.matches && event.pointerType === 'mouse') { hovered = true; schedule(); } });
  grid.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  grid.addEventListener('focusin', () => { focused = true; schedule(); });
  grid.addEventListener('focusout', (event) => { if (!grid.contains(event.relatedTarget)) { focused = false; schedule(); } });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', (event) => { if (event.matches) { running = false; schedule(); } });
  show(0);
  section.classList.add('fan-carousel-ready');
  controls.hidden = false;
  schedule();
})();
