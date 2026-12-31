(() => {
  "use strict";
  const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
  const formatScore=(avg,count)=>'★ '+Number(avg).toFixed(1).replace('.',',')+' / 5 · '+count+(count===1?' voto':' votos');
  async function api(path,payload){
    const options={credentials:'same-origin',cache:'no-store'};
    if(payload!==undefined){options.method='POST';options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(payload);}
    const res=await fetch(path,options);const data=await res.json();
    if(!res.ok){const e=new Error(data.error||'unavailable');e.code=data.error;throw e;}
    return data;
  }
  function errorMessage(err){
    switch(err.code){
      case 'offensive_language':return 'Seu texto contém linguagem inadequada. Revise o nome ou comentário e tente novamente.';
      case 'links_not_allowed':return 'Não inclua links nem endereços de e-mail nos comentários.';
      case 'invalid_comment':return 'Confira o nome (até 32 caracteres) e o comentário (até 450 caracteres).';
      case 'rate_limited':return 'Você atingiu o limite de envios por enquanto. Tente novamente mais tarde.';
      case 'session_required':return 'Não foi possível reconhecer seu navegador. Permita os cookies do site e tente novamente.';
      default:return 'Não foi possível concluir agora. Tente novamente mais tarde.';
    }
  }
  function initWeekly(panel){
    const list=panel.querySelector('[data-weekly-list]'),status=panel.querySelector('[data-weekly-status]');
    const games=[
      ...jogosWonderSwan.map(g=>({id:g.id,titulo:g.titulo,capa:g.capa,href:'jogo.html?id='+encodeURIComponent(g.id)})),
      ...catalogoJogos.map(g=>({id:g.id,titulo:g.titulo,capa:'capas/'+g.id+'.webp',href:'jogo.html?id='+encodeURIComponent(g.id)})),
      {id:'digimon-world-2',titulo:'Digimon World 2',capa:'digimon-world-2-em-breve.webp',href:'digimon-world-2.html'}
    ];
    const byId=new Map(games.map(g=>[g.id,g]));
    api('/api/ratings/weekly').then(data=>{
      if(!Array.isArray(data.games))throw Error('invalid_response');
      const ranked=data.games.filter(g=>byId.has(g.id)&&Number.isInteger(g.count)&&g.count>0&&Number.isFinite(g.avg)).map(g=>({...byId.get(g.id),count:g.count,avg:g.avg})).sort((a,b)=>b.count-a.count||b.avg-a.avg||a.titulo.localeCompare(b.titulo,'pt-BR')).slice(0,3);
      if(!ranked.length){status.textContent='Ainda não há votos nesta semana. Explore a biblioteca e seja o primeiro a avaliar um jogo!';return;}
      status.textContent=ranked.length<3?'O ranking será preenchido conforme novos jogos receberem votos.':'';
      status.hidden=ranked.length===3;
      for(const [index,g] of ranked.entries()){
        const item=make('li'),card=make('a',null,'weekly-game');card.href=g.href;
        const cover=make('img');cover.src=g.capa;cover.alt='';cover.loading='lazy';
        const info=make('div',null,'weekly-game-info');info.append(make('span',(index+1)+'º lugar','weekly-game-position'),make('strong',g.titulo,'weekly-game-title'),make('span',formatScore(g.avg,g.count),'weekly-game-score'));
        card.append(cover,info);item.append(card);list.append(item);
      }list.hidden=false;
    }).catch(()=>{status.textContent='Não foi possível carregar o ranking agora. Tente novamente mais tarde.';});
  }
  function initRating(panel,game){
    panel.append(make('h2','Avalie este jogo'));
    const score=make('p','Carregando avaliações…','rating-summary');panel.append(score);
    const form=make('form');form.className='native-rating-form';
    const field=make('fieldset');field.disabled=true;field.append(make('legend','Escolha de 0 a 5 estrelas'));
    const choices=make('div',null,'rating-choices'),inputs=[];
    for(let n=0;n<=5;n++){
      const label=make('label',null,'rating-option'),input=make('input');
      input.type='radio';input.name='nota';input.value=String(n);input.required=true;input.setAttribute('aria-label',n+(n===1?' estrela':' estrelas'));
      label.append(input,make('span',n===0?'0 ☆':n+' ★'));choices.append(label);inputs.push(input);
    }
    field.append(choices);form.append(field);
    const submit=make('button','Votar');submit.type='submit';submit.disabled=true;
    const retry=make('button','Tentar novamente');retry.type='button';retry.hidden=true;
    const status=make('p');status.setAttribute('role','status');status.className='community-status';
    form.append(submit,retry,make('p','Sem cadastro. Um voto por jogo por navegador na semana; você pode alterar sua nota. Usamos um cookie e limites temporários por rede para evitar abusos.','feedback-note'),status);
    panel.append(form);panel.querySelector('[data-community-placeholder]')?.remove();let ready=false;
    function apply(data){
      if(!Number.isInteger(data.count)||data.count<0||(data.count>0&&!Number.isFinite(data.avg)))throw Error('invalid_response');
      score.textContent=data.count?formatScore(data.avg,data.count):'Ainda sem avaliações.';
      if(Number.isInteger(data.myRating)&&data.myRating>=0&&data.myRating<=5)inputs[data.myRating].checked=true;
      submit.textContent=data.votedThisWeek?'Atualizar voto':'Votar';
      ready=true;field.disabled=false;submit.disabled=false;retry.hidden=true;
    }
    async function load(){
      status.textContent='';field.disabled=true;submit.disabled=true;retry.hidden=true;ready=false;
      try{apply(await api('/api/ratings?game='+encodeURIComponent(game)));}
      catch{score.textContent='Não foi possível carregar as notas.';status.textContent='Tente novamente.';retry.hidden=false;}
    }
    retry.addEventListener('click',load);
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!ready||submit.disabled)return;
      const selected=inputs.find(x=>x.checked);
      if(!selected){status.textContent='Escolha uma nota de 0 a 5.';return;}
      field.disabled=true;submit.disabled=true;status.textContent='Registrando voto…';
      try{const data=await api('/api/ratings',{game,rating:Number(selected.value)});apply(data);status.textContent=data.changed===false?'Sua nota já está registrada nesta semana.':'Voto registrado! Obrigado, domador.';}
      catch(err){status.textContent=errorMessage(err);if(err.code==='session_required'){ready=false;retry.hidden=false;}}
      finally{field.disabled=!ready;submit.disabled=!ready;}
    });
    return load();
  }
  function initComments(panel,topic,sessionReady){
    panel.append(make('h2','Conversa no café'));
    const form=make('form');form.className='native-comment-form';
    const nameLabel=make('label','Nome de domador (opcional)'),nickname=make('input');
    nickname.type='text';nickname.name='nickname';nickname.id='nickname-'+topic;nickname.maxLength=32;nickname.placeholder='Domador anônimo';nickname.autocomplete='nickname';nameLabel.htmlFor=nickname.id;
    const label=make('label','Deixe seu comentário'),area=make('textarea');
    area.name='comentario';area.required=true;area.maxLength=450;area.id='comentario-'+topic;area.placeholder='Conte o que achou, domador!';label.htmlFor=area.id;
    const note=make('p','Comentários públicos, sem cadastro. Respeite a comunidade: palavrões, linguagem ofensiva e links não são permitidos. Não compartilhe dados pessoais. Um cookie identifica seu navegador; há limites temporários de envios por navegador e rede.','feedback-note');
    const submit=make('button','Publicar comentário');submit.type='submit';submit.disabled=true;
    const retry=make('button','Tentar novamente');retry.type='button';retry.hidden=true;
    const result=make('p');result.setAttribute('role','status');result.className='community-status';
    form.append(nameLabel,nickname,label,area,note,submit,retry,result);
    panel.append(form,make('h3','Comentários da comunidade'));
    const list=make('div',null,'comment-list');list.setAttribute('aria-live','polite');list.append(make('p','Carregando comentários…'));panel.append(list);
    panel.querySelector('[data-community-placeholder]')?.remove();
    let ready=false,busy=false;
    function render(data){
      if(!Array.isArray(data.comments))throw Error('invalid_response');
      list.replaceChildren();if(!data.comments.length)list.append(make('p','Nenhum comentário publicado ainda. Seja o primeiro!'));
      for(const c of data.comments){
        const article=make('article',null,'comment-entry'),name=make('strong',c.nickname);
        const time=make('time',new Date(c.createdAt).toLocaleString('pt-BR',{timeZone:'America/Bahia',dateStyle:'short',timeStyle:'short'}));time.dateTime=c.createdAt;
        article.append(name,make('p',c.message),time);
        if(c.mine){
          const remove=make('button','Excluir meu comentário','comment-remove');remove.type='button';
          remove.addEventListener('click',async()=>{
            if(busy||!window.confirm('Excluir este comentário?'))return;
            busy=true;remove.disabled=true;submit.disabled=true;
            try{render(await api('/api/comments',{action:'delete',topic,id:c.id}));result.textContent='Comentário excluído.';}
            catch(err){result.textContent=errorMessage(err);remove.disabled=false;}
            finally{busy=false;submit.disabled=!ready;}
          });article.append(remove);
        }list.append(article);
      }
      if(data.comments.length===30)list.append(make('p','Mostrando os 30 comentários mais recentes.','feedback-note'));
    }
    async function load(){
      retry.hidden=true;submit.disabled=true;ready=false;
      try{render(await api('/api/comments?topic='+encodeURIComponent(topic)));ready=true;submit.disabled=false;result.textContent='';}
      catch{list.replaceChildren(make('p','Não foi possível carregar os comentários.'));retry.hidden=false;}
    }
    retry.addEventListener('click',load);
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!ready||busy)return;
      const message=area.value.trim();if(!message){result.textContent='Escreva um comentário antes de publicar.';return;}
      busy=true;submit.disabled=true;result.textContent='Publicando…';
      try{render(await api('/api/comments',{action:'create',topic,nickname:nickname.value.trim(),message}));area.value='';result.textContent='Comentário publicado!';}
      catch(err){result.textContent=errorMessage(err);if(err.code==='session_required'){ready=false;retry.hidden=false;}}
      finally{busy=false;submit.disabled=!ready;}
    });
    Promise.resolve(sessionReady).then(load);
  }
  function init(panel){
    const id=panel.dataset.feedback,rating=panel.dataset.rating==='true';
    const target=rating&&panel.dataset.ratingTarget?document.getElementById(panel.dataset.ratingTarget):null;
    const session=rating?initRating(target||panel,id):null;initComments(panel,id,session);
  }
  document.querySelectorAll('[data-feedback]').forEach(init);
  document.querySelectorAll('[data-weekly-games]').forEach(initWeekly);
})();
