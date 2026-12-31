(() => {
  'use strict';
  const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
  const endpoint='/api/popular';
  const weekDay=()=>new Date(Date.now()-3*3600000).toISOString().slice(0,10);
  let session;
  function browserSession(){
    if(session)return session;
    // Identificador aleatório renovado diariamente; não identifica a pessoa.
    const day=weekDay(),key='dgc-activity-session';
    try{
      const raw=JSON.parse(localStorage.getItem(key)||'null');
      if(raw&&raw.day===day&&/^[0-9a-f-]{36}$/i.test(raw.id))return session=raw.id;
    }catch{}
    if(!globalThis.crypto?.randomUUID)return null;
    session=crypto.randomUUID();
    try{localStorage.setItem(key,JSON.stringify({day,id:session}));}catch{}
    return session;
  }
  function track(game,kind,edition){
    if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
    const id=browserSession();if(!id)return;
    // Não interrompe a navegação nem depende do serviço externo.
    fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({game,kind,session:id,edition})}).catch(()=>{});
  }
  const feedback=document.querySelector('[data-feedback][data-rating="true"]');
  if(feedback&&!feedback.hidden&&feedback.dataset.feedback){
    const game=feedback.dataset.feedback,edition=/\/digimon-world-[24](?:\.html)?\/?$/.test(location.pathname)?'project':'catalog';
    let viewed=false;
    const access=()=>{if(!viewed&&document.visibilityState==='visible'){viewed=true;track(game,'view',edition);}};
    access();document.addEventListener('visibilitychange',access);
    function click(event){
      if(event.type==='auxclick'&&event.button!==1)return;
      const link=event.target instanceof Element?event.target.closest('a.download-button, a#gameDownload, a[data-game-download]'):null;
      if(!link||link.closest('[hidden]')||link.getAttribute('aria-disabled')==='true')return;
      try{const url=new URL(link.href,location.href);if(url.origin===location.origin||!['https:','http:'].includes(url.protocol))return;}catch{return;}
      track(game,'download',edition);
    }
    document.addEventListener('click',click,{capture:true});
    document.addEventListener('auxclick',click,{capture:true});
  }
  const panel=document.querySelector('[data-popularity]');
  if(!panel)return;
  const byId=new Map();
  if(typeof catalogoJogos!=='undefined')for(const g of catalogoJogos)byId.set(g.id,{title:g.titulo,cover:'capas/'+g.id+'.webp',href:'jogo.html?id='+encodeURIComponent(g.id)});
  if(typeof jogosWonderSwan!=='undefined')for(const g of jogosWonderSwan)byId.set(g.id,{title:g.titulo,cover:g.capa,href:'jogo.html?id='+encodeURIComponent(g.id)});
  const projects=new Map([
    ['digimon-world-2',{title:'Digimon World 2',cover:'digimon-world-2-em-breve.webp',href:'digimon-world-2.html'}],
    ['digimon-world-4',{title:'Digimon World 4',cover:'capas/digimon-world-4.webp',href:'digimon-world-4.html'}]
  ]);
  byId.set('digimon-world-2',projects.get('digimon-world-2'));
  const groups=[...panel.querySelectorAll('[data-popularity-kind]')];
  function populate(rows){
    for(const group of groups){
      const kind=group.dataset.popularityKind,status=group.querySelector('[data-popularity-status]'),list=group.querySelector('[data-popularity-list]');
      const ranked=rows.filter(g=>g.kind===kind&&byId.has(g.id)&&Number.isInteger(g.count)&&g.count>0).map(g=>({...((g.project&&projects.get(g.id))||byId.get(g.id)),count:g.count})).sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title,'pt-BR')).slice(0,3);
      list.replaceChildren();
      if(!ranked.length){list.hidden=true;status.hidden=false;status.textContent=kind==='view'?'Ainda sem acessos registrados nesta semana.':'Ainda sem cliques de download registrados nesta semana.';continue;}
      for(const [i,g] of ranked.entries()){
        const item=make('li'),card=make('a',null,'weekly-game');card.href=g.href;
        const cover=make('img');cover.src=g.cover;cover.alt='';cover.loading='lazy';cover.addEventListener('error',()=>{if(!cover.src.endsWith('/patamon.png'))cover.src='patamon.png';},{once:true});
        const info=make('div',null,'weekly-game-info');
        const unit=kind==='view'?(g.count===1?' acesso':' acessos'):(g.count===1?' clique':' cliques');
        info.append(make('span',(i+1)+'º lugar','weekly-game-position'),make('strong',g.title,'weekly-game-title'),make('span',g.count.toLocaleString('pt-BR')+unit,'weekly-game-score'));
        card.append(cover,info);item.append(card);list.append(item);
      }
      list.hidden=false;status.hidden=true;
    }
  }
  fetch(endpoint,{credentials:'same-origin',cache:'no-store'}).then(async res=>{if(!res.ok)throw Error('unavailable');const data=await res.json();if(!Array.isArray(data.games))throw Error('invalid');populate(data.games);}).catch(()=>{for(const group of groups){const status=group.querySelector('[data-popularity-status]');status.hidden=false;status.textContent='Ranking temporariamente indisponível.';}});
})();
