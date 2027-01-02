(() => {
  const nav = document.querySelector('.news-filters');
  if (!nav) return;
  const links = [...nav.querySelectorAll('[data-news-filter]')];
  const cards = [...document.querySelectorAll('[data-news-category]')];
  const title = document.getElementById('newsFeedTitle');
  const count = document.getElementById('newsCount');
  const names = {todas:'Últimas matérias',jogos:'Jogos e traduções',vpets:'V-Pets e Digivices',tcg:'Digimon Card Game',fangames:'Fangames',mods:'Mods'};
  function render() {
    const selected = links.find(link => link.hash === location.hash) || links[0];
    const category = selected.dataset.newsFilter;
    let visible = 0;
    for (const card of cards) {
      card.hidden = category !== 'todas' && category !== card.dataset.newsCategory;
      if (!card.hidden) visible++;
    }
    for (const link of links) {
      if (link === selected) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    title.textContent = names[category];
    count.textContent = visible + (visible === 1 ? ' matéria' : ' matérias');
  }
  nav.addEventListener('click', event => {
    const link = event.target.closest('[data-news-filter]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    render();
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', render);
  render();
})();