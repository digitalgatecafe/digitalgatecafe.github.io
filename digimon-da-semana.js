/* Edite apenas esta ficha para trocar o Digimon em destaque. */
(() => {
  const destaque = {
    nome: 'Tyranomon',
    sprite: 'tyranomon-semana.webp',
    nivel: 'Adulto · Dados',
    descricao: 'Dinossauro de temperamento amigável que domina o ataque Fire Breath.',
    fonte: 'https://wikimon.net/Tyranomon'
  };
  const header = document.querySelector('.site-header');
  if (!header || header.querySelector('.weekly-digimon')) return;
  function make(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  const card = make('aside', 'weekly-digimon');
  card.setAttribute('aria-label', 'Digimon da semana');
  const title = make('h2', 'weekly-digimon-title', 'DIGIMON DA SEMANA');
  const body = make('div', 'weekly-digimon-body');
  const art = make('div', 'weekly-digimon-art');
  const img = make('img', 'weekly-digimon-sprite');
  img.src = destaque.sprite;
  img.alt = 'Ilustração em pixel art de ' + destaque.nome;
  img.width = 72; img.height = 72;
  art.append(img);
  const copy = make('div', 'weekly-digimon-copy');
  const name = make('a', 'weekly-digimon-name', destaque.nome);
  name.href = destaque.fonte; name.target = '_blank'; name.rel = 'noopener noreferrer';
  const meta = make('span', 'weekly-digimon-meta', destaque.nivel);
  const description = make('p', 'weekly-digimon-description', destaque.descricao);
  copy.append(name, meta, description);
  body.append(art, copy);
  card.append(title, body);
  header.append(card);
})();
