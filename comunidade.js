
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
  async function getIssues() {
    const all = [];
    for (let page = 1; page <= 10; page++) {
      const res = await fetch(api + '?state=open&sort=created&direction=desc&per_page=100&page=' + page, {headers: {'Accept':'application/vnd.github+json'}});
      if (!res.ok) throw new Error('GitHub indisponível');
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Resposta inválida');
      all.push(...data);
      if (data.length < 100) return {all, partial:false};
    }
    return {all, partial:true};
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
      const items = all.filter(i => !i.pull_request && i.title === title && typeof i.body === 'string' && i.user && i.user.login);
      const votes = new Map();
      const comments = [];
      for (const i of items) {
        const match = i.body.match(/^Nota: ([0-5])\/5(?:\r?\n|$)/);
        const marker = i.body.match(/(?:^|\n)Comentário:\r?\n([\s\S]*)$/);
        if (ratingEnabled && match && !votes.has(i.user.login.toLowerCase())) votes.set(i.user.login.toLowerCase(), Number(match[1]));
        if (marker && marker[1].trim()) comments.push({issue:i,message:marker[1].trim(),rating:match ? Number(match[1]) : null});
      }
      if (ratingEnabled) {
        const values = [...votes.values()];
        const avg = values.length ? (values.reduce((a,b)=>a+b,0)/values.length).toFixed(1).replace('.',',') : null;
        score.textContent = avg === null ? 'Ainda sem avaliações.' : '★ ' + avg + ' / 5 · ' + values.length + (values.length === 1 ? ' voto' : ' votos');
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
})();
