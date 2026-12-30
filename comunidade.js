
(() => {
  "use strict";
  const repo = 'MasterTyranomon/digimon-digital-gate-cafe';
  const github = 'https://github.com/' + repo;
  const api = 'https://api.github.com/repos/' + repo + '/issues';
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const link = (text, href) => {
    const el = make('a', text); el.href = href; el.target = '_blank'; el.rel = 'noopener noreferrer'; return el;
  };
  async function getIssues(since = null) {
    const all = [];
    for (let page = 1; page <= 10; page++) {
      const params = new URLSearchParams({state:'open',sort:'created',direction:'desc',per_page:'100',page:String(page)});
      if (since !== null) params.set('since', new Date(since).toISOString());
      const res = await fetch(api + '?' + params, {headers: {'Accept':'application/vnd.github+json'}});
      if (!res.ok) throw new Error('GitHub indisponível');
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Resposta inválida');
      all.push(...data);
      if (data.length < 100 || (since !== null && data.some(i => Date.parse(i.created_at) < since))) return {all, partial:false};
    }
    return {all, partial:true};
  }
  const isPublication = i => !i.pull_request && typeof i.body === 'string' && i.user && typeof i.user.login === 'string' && i.user.login;
  const readRating = i => i.body.match(/^Nota: ([0-5])\/5(?:\r?\n|$)/);
  function average(values) {
    return values.length ? values.reduce((a,b)=>a+b,0)/values.length : null;
  }
  const formatScore = (avg,count) => '★ ' + avg.toFixed(1).replace('.',',') + ' / 5 · ' + count + (count === 1 ? ' voto' : ' votos');

  // A semana corrente começa na segunda-feira à meia-noite, em Brasília (UTC−3).
  function weekStart(now = Date.now()) {
    const offset = 3 * 60 * 60 * 1000;
    const local = new Date(now - offset);
    local.setUTCHours(0,0,0,0);
    local.setUTCDate(local.getUTCDate() - (local.getUTCDay() + 6) % 7);
    return local.getTime() + offset;
  }

  function weeklyRanking(all, games, start, now) {
    const byId = new Map(games.map(game => ['[DGC] ' + game.id, {game, votes:new Map()}]));
    // O voto mais recente de cada perfil em cada jogo é o válido, inclusive nota zero.
    const sorted = all.slice().sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.number - a.number);
    for (const i of sorted) {
      const created = Date.parse(i.created_at);
      if (!isPublication(i) || !Number.isFinite(created) || created < start || created > now) continue;
      const entry = byId.get(i.title);
      if (!entry) continue;
      const match = readRating(i);
      const user = i.user.login.toLowerCase();
      if (match && !entry.votes.has(user)) entry.votes.set(user,Number(match[1]));
    }
    return [...byId.values()]
      .filter(entry => entry.votes.size > 0)
      .map(({game,votes}) => ({...game,count:votes.size,avg:average([...votes.values()])}))
      .sort((a,b) => b.count-a.count || b.avg-a.avg || a.titulo.localeCompare(b.titulo,'pt-BR'))
      .slice(0,3);
  }

  function initWeekly(panel) {
    const list = panel.querySelector('[data-weekly-list]');
    const status = panel.querySelector('[data-weekly-status]');
    const games = [
      ...jogosWonderSwan.map(game => ({id:game.id,titulo:game.titulo,capa:game.capa,href:'jogo.html?id='+encodeURIComponent(game.id)})),
      ...catalogoJogos.map(game => ({id:game.id,titulo:game.titulo,capa:'capas/'+game.id+'.webp',href:'jogo.html?id='+encodeURIComponent(game.id)})),
      {id:'digimon-world-2',titulo:'Digimon World 2',capa:'digimon-world-2-em-breve.webp',href:'digimon-world-2.html'}
    ];
    // World 4 tem uma ficha original e um projeto PT-BR; ambos usam o mesmo ID.
    const now = Date.now();
    const start = weekStart(now);
    getIssues(start).then(({all,partial}) => {
      if (partial) throw new Error('Ranking incompleto');
      const ranked = weeklyRanking(all,games,start,now);
      if (!ranked.length) {
        status.textContent = 'Ainda não há votos nesta semana. Explore a biblioteca e seja o primeiro a avaliar um jogo!';
        return;
      }
      status.textContent = ranked.length < 3 ? 'O ranking será preenchido conforme novos jogos receberem votos.' : '';
      status.hidden = ranked.length === 3;
      for (const [index,game] of ranked.entries()) {
        const item = make('li');
        const card = make('a',null,'weekly-game'); card.href = game.href;
        const cover = make('img'); cover.src = game.capa; cover.alt = ''; cover.loading = 'lazy';
        const info = make('div',null,'weekly-game-info');
        info.append(make('span',(index+1)+'º lugar','weekly-game-position'),make('strong',game.titulo,'weekly-game-title'),make('span',formatScore(game.avg,game.count),'weekly-game-score'));
        card.append(cover,info); item.append(card); list.append(item);
      }
      list.hidden = false;
    }).catch(() => {
      status.textContent = 'Não foi possível carregar o ranking agora. Tente novamente mais tarde.';
    });
  }

  function init(panel) {
    const id = panel.dataset.feedback;
    const ratingEnabled = panel.dataset.rating === 'true';
    const title = '[DGC] ' + id;
    const issueList = github + '/issues?q=' + encodeURIComponent('is:issue is:open "' + title + '" in:title');
    const ratingTarget = ratingEnabled && panel.dataset.ratingTarget ? document.getElementById(panel.dataset.ratingTarget) : null;
    const ratingPanel = ratingTarget || panel;
    panel.append(make('h2', ratingTarget ? 'Conversa no café' : ratingEnabled ? 'Avaliações e comentários' : 'Conversa no café'));
    if (ratingTarget) ratingPanel.append(make('h2','Avalie este jogo'));
    const score = make('p', 'Carregando avaliações…', 'rating-summary');
    if (ratingEnabled) ratingPanel.append(score);
    const form = make('form');
    form.id = 'feedback-form-' + id;
    let ratingSubmit = null, ratingResult = null;
    if (ratingEnabled) {
      const field = make('fieldset');
      field.append(make('legend', ratingTarget ? 'Escolha de 0 a 5 estrelas' : 'Qual nota você dá para este jogo? (opcional)'));
      const choices = make('div', null, 'rating-choices');
      for (let n = 0; n <= 5; n++) {
        const label = make('label', null, 'rating-option');
        const input = make('input'); input.type = 'radio'; input.name = 'nota'; input.value = String(n);
        input.setAttribute('aria-label', n + (n === 1 ? ' estrela' : ' estrelas'));
        if (ratingTarget) input.setAttribute('form', form.id);
        const span = make('span', n === 0 ? '0 ☆' : n + ' ★');
        label.append(input, span); choices.append(label);
      }
      field.append(choices);
      if (ratingTarget) {
        ratingSubmit = make('button','Votar no GitHub'); ratingSubmit.type = 'submit'; ratingSubmit.setAttribute('form',form.id);
        ratingResult = make('p'); ratingResult.setAttribute('role','status');
        ratingPanel.append(field,ratingSubmit,make('p','Confirme o voto com sua conta GitHub.', 'feedback-note'),ratingResult);
      } else form.append(field);
    }
    const label = make('label', ratingTarget ? 'Deixe seu comentário' : 'Deixe seu comentário (opcional se votar)');
    if (!ratingEnabled) label.textContent = 'Deixe seu comentário';
    const area = make('textarea'); area.name = 'comentario'; area.maxLength = 450;
    area.id = 'comentario-' + id; area.placeholder = 'Conte o que achou, domador!';
    label.htmlFor = area.id;
    if (!ratingEnabled) area.required = true;
    const note = make('p', 'Seu comentário e sua nota serão públicos, vinculados ao seu perfil do GitHub. Não inclua dados pessoais. Você confirmará o envio na página do GitHub. O autor do site pode moderar publicações.', 'feedback-note');
    const submit = make('button', 'Continuar no GitHub →'); submit.type = 'submit';
    const result = make('p'); result.setAttribute('role','status');
    form.append(label, area, note, submit, result);
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const vote = new FormData(form).get('nota');
      const votingOnly = ratingSubmit && ev.submitter === ratingSubmit;
      const message = votingOnly ? '' : area.value.trim();
      if (votingOnly && vote == null) { ratingResult.textContent = 'Escolha uma nota de 0 a 5.'; return; }
      if (ratingTarget && !votingOnly && !message) { result.textContent = 'Escreva um comentário ou use o botão de votação abaixo da capa.'; return; }
      if (vote == null && !message) { result.textContent = 'Escolha uma nota ou escreva um comentário.'; return; }
      const body = (vote == null ? '' : 'Nota: ' + vote + '/5\n\n') + 'Comentário:\n' + message;
      const url = github + '/issues/new?' + new URLSearchParams({title,body});
      location.href = url;
    });
    panel.append(form, make('h3','Comentários da comunidade'));
    const list = make('div', null, 'comment-list'); list.setAttribute('aria-live','polite');
    list.append(make('p','Carregando comentários…'));
    panel.append(list, link('Ver publicações no GitHub', issueList));
    getIssues().then(({all,partial}) => {
      const items = all.filter(i => isPublication(i) && i.title === title);
      const votes = new Map();
      const comments = [];
      for (const i of items) {
        const match = readRating(i);
        const marker = i.body.match(/(?:^|\n)Comentário:\r?\n([\s\S]*)$/);
        if (ratingEnabled && match && !votes.has(i.user.login.toLowerCase())) votes.set(i.user.login.toLowerCase(), Number(match[1]));
        if (marker && marker[1].trim()) comments.push({issue:i,message:marker[1].trim(),rating:match ? Number(match[1]) : null});
      }
      if (ratingEnabled) {
        const values = [...votes.values()];
        const avg = average(values);
        score.textContent = avg === null ? 'Ainda sem avaliações.' : formatScore(avg,values.length);
        if (partial) score.textContent += ' (resultados recentes)';
      }
      list.replaceChildren();
      if (!comments.length) list.append(make('p','Nenhum comentário publicado ainda. Seja o primeiro!'));
      for (const {issue,message,rating} of comments.slice(0,30)) {
        const article = make('article', null, 'comment-entry');
        const name = make('strong', issue.user.login + (ratingEnabled && rating !== null ? ' · ' + rating + '/5 ★' : ''));
        const time = make('time', new Date(issue.created_at).toLocaleDateString('pt-BR')); time.dateTime = issue.created_at;
        article.append(name, make('p',message), time);
        if (Number.isInteger(issue.number)) {
          const p = make('p'); p.append(link('Ver publicação original', github + '/issues/' + issue.number)); article.append(p);
        }
        list.append(article);
      }
      if (partial || comments.length > 30) list.append(make('p','Mostrando os comentários mais recentes. Veja o histórico no GitHub.'));
    }).catch(() => {
      if (ratingEnabled) score.textContent = 'Não foi possível consultar as notas agora.';
      list.replaceChildren(make('p','Não foi possível carregar a comunidade. Tente novamente mais tarde ou consulte o GitHub.'));
    });
  }
  document.querySelectorAll('[data-feedback]').forEach(init);
  document.querySelectorAll('[data-weekly-games]').forEach(initWeekly);
})();
