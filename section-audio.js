(() => {
  const tracks = {
    perfil: '/audio/sanctuary.mp3',     // Sanctuary Theme
    biblioteca: '/audio/leomon.mp3', // Theme of Leomon
    guias: '/audio/tournament.mp3'       // Tournament Championship Theme
  };
  function section(url) {
    if (url.origin !== location.origin) return;
    const page = url.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    if (page === '/sobre') return 'perfil';
    if (['/biblioteca','/jogo','/digimon-world-2','/digimon-world-4'].includes(page)) return 'biblioteca';
    if (page === '/guias' || /^\/guia-[\w-]+$/.test(page)) return 'guias';
  }
  const group = section(new URL(location.href));
  if (!tracks[group]) return;
  const audio = new Audio(tracks[group]);
  audio.loop = true;
  audio.volume = 0.25;
  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:90;padding:10px 14px;border:2px solid #bee4aa;background:#172e2b;color:#fff;font:bold 14px system-ui;cursor:pointer;border-radius:8px';
  document.body.append(button);
  const key = 'digitalgatecafe-home-audio';
  let muted = false;
  try { muted = sessionStorage.getItem(key) === 'off'; } catch {}
  function sync() {
    button.textContent = audio.error ? 'Som indisponível' : audio.paused ? '♫ Ligar som' : '♫ Pausar som';
    button.setAttribute('aria-pressed', String(!audio.paused));
  }
  function start() {
    if (!muted && audio.paused && !audio.error) audio.play().catch(sync);
  }
  for (const event of ['play','pause','error']) audio.addEventListener(event, sync);
  button.onclick = () => {
    muted = !audio.paused;
    try { sessionStorage.setItem(key, muted ? 'off' : 'on'); } catch {}
    if (muted) audio.pause();
    else start();
  };
  sync();
  start();
  document.addEventListener('click', e => { if (!button.contains(e.target)) start(); }, true);
  if (group === 'perfil') return;

  // Troca apenas o conteúdo da seção. O áudio, o cabeçalho e o contador permanecem.
  const loaded = new Set([...document.scripts].filter(s => s.src).map(s => s.src));
  function script(src) {
    return new Promise((resolve,reject) => {
      const node = document.createElement('script');
      node.onload = () => { loaded.add(src); node.remove(); resolve(); };
      node.onerror = reject;
      node.src = src;
      document.body.append(node);
    });
  }
  let request = 0;
  async function navigate(url, back) {
    const current = ++request;
    try {
      const response = await fetch(url);
      const final = new URL(response.url);
      if (!response.ok || section(final) !== group) throw Error();
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const main = page.querySelector('main');
      if (!main) throw Error();
      if (current !== request) return;
      for (const dep of page.querySelectorAll('script[src]')) {
        const src = new URL(dep.getAttribute('src'),final);
        if (src.origin !== location.origin || !/^\/(jogos|catalogo-jogos|catalogo-mods|detalhes-jogos)\.js$/.test(src.pathname)) continue;
        if (!loaded.has(src.href)) await script(src.href);
        if (current !== request) return;
      }
      if (!back) history.pushState({}, '', final);
      if (document.querySelector('#gateButton[aria-expanded="true"]')) document.getElementById('gateButton').click();
      document.head.querySelectorAll('style[data-section],link[href^="css/comunidade.css"]').forEach(n => n.remove());
      for (const style of page.head.querySelectorAll('style[data-section],link[href^="css/comunidade.css"]')) document.head.append(style);
      document.title = page.title;
      const next = document.importNode(main,true);
      const nav = document.querySelector('main .route-tree');
      if (nav && next.querySelector('.route-tree')) next.querySelector('.route-tree').replaceWith(nav);
      document.querySelector('main').replaceWith(next);
      const init = page.querySelector('script[data-section]');
      if (init) {
        const node = document.createElement('script');
        node.textContent = '(() => {\n' + init.textContent + '\n})();';
        document.body.append(node);
        node.remove();
      }
      if (page.querySelector('script[src="comunidade.js?v=2"]')) await script('/comunidade.js?v=2');
      if (current !== request) return;
      const target = document.querySelector('main');
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      window.scrollTo(0,0);
    } catch {
      if (current === request) back ? location.reload() : location.assign(url);
    }
  }
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download') || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const url = new URL(link.href);
    if (section(url) !== group || url.hash || link.getAttribute('href').startsWith('#')) return;
    e.preventDefault();
    navigate(url,false);
  });
  window.addEventListener('popstate', () => navigate(new URL(location.href),true));
})();