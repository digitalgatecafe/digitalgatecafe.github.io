

    const gateButton = document.getElementById('gateButton');
    const gateRoutes = document.getElementById('gateRoutes');
    const gateLabel = document.getElementById('gateLabel');

    const gateWind = new Audio('/audio/digital-gate.mp3');
    gateWind.volume = 0.45;
    gateWind.preload = 'auto';

    gateButton.addEventListener('click', function () {

      const isOpen = gateRoutes.classList.toggle('is-open');

      gateButton.setAttribute('aria-expanded', String(isOpen));

      gateRoutes.setAttribute('aria-hidden', String(!isOpen));

      gateRoutes.inert = !isOpen;

      gateLabel.textContent = isOpen
        ? 'FECHAR DIGITAL GATE'
        : 'ABRIR DIGITAL GATE';

      if (!isOpen) {
        gateWind.pause();
        return;
      }
      try {
        if (sessionStorage.getItem('digitalgatecafe-home-audio') === 'off') return;
      } catch {}
      gateWind.currentTime = 0;
      gateWind.play().catch(() => {});

    });

  
const giftButton=document.getElementById('giftButton');
const giftDialog=document.getElementById('yearGift');
if(giftButton && giftDialog){giftButton.addEventListener('click',()=>giftDialog.showModal());document.getElementById('closeGift').addEventListener('click',()=>giftDialog.close());giftDialog.addEventListener('click',e=>{if(e.target===giftDialog)giftDialog.close();});giftDialog.addEventListener('close',()=>giftButton.focus());}

/* Presença anônima do café — contador compartilhado entre as páginas. */
(() => {
  const footer=document.querySelector('.visitor-counter') || document.querySelector('.site-footer');
  if(!footer||document.getElementById('liveVisitors')) return;
  const badge=document.createElement('div');
  badge.id='liveVisitors';
  badge.style.cssText='display:inline-flex;align-items:center;justify-content:center;gap:7px;margin:4px auto;padding:5px 9px;background:#172e2b;color:#d5ebce;border:1px solid #638b75;font:400 17px/1.1 VT323,monospace;';
  badge.title='Navegadores ativos no café nos últimos 2 minutos e meio. Atualizado a cada minuto.';
  const light=document.createElement('span');light.setAttribute('aria-hidden','true');light.style.cssText='width:8px;height:8px;display:inline-block;background:#90d39e;box-shadow:0 0 5px #90d39e;';
  const label=document.createElement('span');label.textContent='Online agora: —';badge.append(light,label);footer.prepend(badge);
  const KEY='digitalgatecafe-presence-v1';
  let temporary=null,lastSent=0,running=false;
  function session(){
    try{
      const now=Date.now();let entry=JSON.parse(localStorage.getItem(KEY)||'null');
      if(!entry||typeof entry.id!=='string'||entry.expires<now)entry={id:crypto.randomUUID()};
      entry.expires=now+30*60*1000;localStorage.setItem(KEY,JSON.stringify(entry));return entry.id;
    }catch(_){if(!temporary)temporary=crypto.randomUUID();return temporary;}
  }
  async function heartbeat(){
    if(document.visibilityState!=='visible'||running||Date.now()-lastSent<20_000)return;
    running=true;lastSent=Date.now();
    try{
      const res=await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'text/plain'},body:session(),cache:'no-store',credentials:'same-origin'});
      if(!res.ok)throw new Error('presence');
      const data=await res.json();
      if(!Number.isInteger(data.online)||data.online<0)throw new Error('invalid count');
      label.textContent='Online agora: '+data.online;
      light.style.background='#90d39e';
    }catch(_){label.textContent='Online agora: indisponível';light.style.background='#8d958e';}
    finally{running=false;}
  }
  heartbeat();
  setInterval(heartbeat,60_000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')heartbeat();});
  window.addEventListener('pageshow',heartbeat);
})();
