(() => {
  'use strict';
  async function api(article, liked) {
    const opts={credentials:'same-origin',cache:'no-store'};
    let url='/api/article-likes?article='+encodeURIComponent(article);
    if(typeof liked==='boolean'){
      url='/api/article-likes';opts.method='POST';opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify({article,liked});
    }
    const res=await fetch(url,opts);const data=await res.json();
    if(!res.ok){const e=new Error(data.error||'unavailable');e.code=data.error;throw e;}
    if(!Number.isSafeInteger(data.count)||data.count<0||typeof data.liked!=='boolean'||data.article!==article)throw Error('invalid_response');
    return data;
  }
  for(const panel of document.querySelectorAll('[data-article]')){
    const article=panel.dataset.article,like=panel.querySelector('.article-like'),count=panel.querySelector('[data-like-count]'),label=panel.querySelector('[data-like-label]'),heart=like.firstElementChild;
    const status=panel.querySelector('[role=status]'),share=panel.querySelector('[data-share]'),copy=panel.querySelector('[data-copy]'),whatsapp=panel.querySelector('[data-whatsapp]');
    const url=new URL(location.href);url.search='';url.hash='';
    const title=document.querySelector('h1')?.textContent.trim()||document.title;
    const shareData={title,text:title,url:url.href};
    whatsapp.href='https://wa.me/?text='+encodeURIComponent(title+'\n'+url.href);whatsapp.hidden=false;copy.hidden=false;
    async function copyLink(){
      try{await navigator.clipboard.writeText(url.href);status.textContent='Link copiado!';}
      catch{window.prompt('Copie o link da matéria:',url.href);}
    }
    copy.addEventListener('click',copyLink);
    share.hidden=false;
    share.addEventListener('click',async()=>{
      if(typeof navigator.share!=='function'){await copyLink();return;}
      try{await navigator.share(shareData);status.textContent='';}
      catch(e){if(e.name!=='AbortError')await copyLink();}
    });
    let ready=false,busy=false,mine=false;
    function render(data){
      mine=data.liked;ready=true;count.textContent=String(data.count);like.setAttribute('aria-pressed',String(mine));label.textContent=mine?'Curtido':'Curtir';heart.textContent=mine?'♥':'♡';
    }
    async function load(){
      if(busy)return;busy=true;like.disabled=true;
      try{render(await api(article));status.textContent='';}
      catch{ready=false;status.textContent='Curtidas indisponíveis. Toque em Curtir para tentar novamente.';}
      finally{busy=false;like.disabled=false;}
    }
    like.addEventListener('click',async()=>{
      if(busy)return;
      if(!ready){await load();if(!ready)return;}
      busy=true;like.disabled=true;
      try{
        const current=await api(article);const next=!current.liked;
        render(await api(article,next));status.textContent=mine?'Obrigado pela curtida!':'Curtida removida.';
      }catch(e){status.textContent=e.code==='rate_limited'?'Muitas tentativas. Tente mais tarde.':'Não foi possível registrar a curtida. Tente novamente.';}
      finally{busy=false;like.disabled=false;}
    });
    if(document.readyState==='complete')load();
    else window.addEventListener('load',load,{once:true});
  }
})();
