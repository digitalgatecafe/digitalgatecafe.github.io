/* A ficha semanal e seu histórico são mantidos em digimon-da-semana.json. */
(async () => {
  let destaque = {
    "weekStart": "2026-12-28",
    "identity": "tyranomon",
    "nome": "Tyranomon",
    "sprite": "sprites-semana/tyranomon-2026-12-28.png",
    "nivel": "Adulto · Dados",
    "descricao": "Dinossauro de temperamento amigável que domina o ataque Fire Breath.",
    "fonte": "https://wikimon.net/Tyranomon",
    "credito": "garudo9",
    "sourceFile": "sprite thread/087_Tyrannomon.png"
  };
  const header = document.querySelector('.site-header');
  if (!header || header.querySelector('.weekly-digimon')) return;
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Sao_Paulo', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(now);
    const date = Object.fromEntries(parts.map(({type,value}) => [type,value]));
    const monday = new Date(Date.UTC(Number(date.year), Number(date.month)-1, Number(date.day)));
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
    const response = await fetch('digimon-da-semana.json?semana=' + monday.toISOString().slice(0,10), {cache:'no-cache'});
    if (response.ok) {
      const data = await response.json();
      const ficha = data.current;
      if (ficha && ficha.nome && ficha.sprite && ficha.nivel && ficha.descricao && ficha.fonte) destaque = ficha;
    }
  } catch (_) { /* Exibe a ficha de reserva quando não há conexão. */ }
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
  if (destaque.credito) {
    img.title = 'Sprite: ' + destaque.credito;
    const credit = make('small', 'weekly-digimon-credit', destaque.credito);
    credit.style.cssText = 'font: 11px/1.2 system-ui, sans-serif; color:#355b4c; padding:1px 2px 3px; text-align:center;';
    art.append(credit);
  }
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
