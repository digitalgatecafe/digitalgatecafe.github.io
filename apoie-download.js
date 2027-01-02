(() => {
  'use strict';
  // Ativar junto com a página de apoio, somente após autorização do responsável.
  const PAYMENTS_ACTIVE = false;
  if (!PAYMENTS_ACTIVE || !('HTMLDialogElement' in window) || !HTMLDialogElement.prototype.showModal) return;
  const key = 'dgc-support-invite-day';
  const day = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  let shown = '';
  function alreadyShown() {
    try { return shown === day() || localStorage.getItem(key) === day(); }
    catch { return shown === day(); }
  }
  function remember() {
    shown = day();
    try { localStorage.setItem(key, shown); } catch {}
  }
  const dialog = document.createElement('dialog');
  dialog.className = 'support-download-dialog';
  dialog.setAttribute('aria-labelledby','supportInviteTitle');
  dialog.innerHTML = '<div class="support-dialog-header"><span>DIGITAL GATE CAFÉ</span><button type="button" aria-label="Fechar convite" data-support-close>×</button></div><div class="support-dialog-body"><h2 id="supportInviteTitle">☕ Que tal pagar um café?</h2><p>Se você gosta do nosso trabalho, ajude o café a conquistar seu próprio domínio. O apoio é opcional e o conteúdo continua gratuito.</p><div class="support-dialog-goal"><span>Meta inicial para o domínio</span><strong>R$ 40</strong></div><ul class="support-amounts" aria-label="Sugestões de apoio"><li>R$ 2</li><li>R$ 5</li><li>R$ 10</li><li>R$ 20</li></ul><a class="support-link" href="apoie.html" target="_blank" rel="noopener noreferrer">APOIAR VIA PIX</a><div data-support-continue></div><p class="support-dialog-note">Você pode continuar sem contribuir.</p></div>';
  document.body.append(dialog);
  const continueBox = dialog.querySelector('[data-support-continue]');
  let original;
  dialog.querySelector('[data-support-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { if(original?.isConnected) original.focus(); original=null; continueBox.replaceChildren(); });
  dialog.addEventListener('click', event => { if(event.target===dialog) dialog.close(); });
  document.addEventListener('click', event => {
    if(event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || alreadyShown()) return;
    const link = event.target instanceof Element ? event.target.closest('a[data-support-download]') : null;
    if(!link || !link.getAttribute('href') || link.closest('[hidden]') || link.getAttribute('aria-disabled')==='true') return;
    let url;
    try { url = new URL(link.href, location.href); } catch { return; }
    if(!['https:','http:'].includes(url.protocol)) return;
    const next = document.createElement('a');
    next.className = 'support-continue-link';
    next.href = url.href;
    for(const name of ['target','rel','download','referrerpolicy']) if(link.hasAttribute(name)) next.setAttribute(name,link.getAttribute(name));
    if(link.id==='gameDownload') next.setAttribute('data-game-download','');
    next.textContent='Não, obrigado. Continuar download.';
    // O clique de continuação preserva a ação nativa do link e a contabilização existente.
    next.addEventListener('click', () => { setTimeout(() => { if(dialog.open) dialog.close(); }, 0); });
    continueBox.replaceChildren(next);
    original=link;
    try { dialog.showModal(); } catch { original=null;continueBox.replaceChildren();return; }
    remember();
    event.preventDefault();
    event.stopImmediatePropagation();
    next.focus();
  }, {capture:true});
})();