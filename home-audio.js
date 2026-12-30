(() => {
  const audio = document.getElementById('homeAudio');
  const button = document.getElementById('homeAudioToggle');
  const label = document.getElementById('homeAudioLabel');
  if (!audio || !button || !label) return;
  const preferenceKey = 'digitalgatecafe-home-audio';
  audio.volume = 0.25;
  function preference() { try { return sessionStorage.getItem(preferenceKey); } catch (_) { return null; } }
  function remember(value) { try { sessionStorage.setItem(preferenceKey, value); } catch (_) {} }
  function sync() {
    const playing = !audio.paused;
    button.setAttribute('aria-pressed', String(playing));
    label.textContent = playing ? 'Pausar som' : 'Ligar som';
  }
  async function play() {
    try { await audio.play(); } catch (_) { sync(); }
  }
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  audio.addEventListener('error', () => {
    label.textContent = 'Som indisponível';
    button.setAttribute('aria-pressed', 'false');
  });
  button.addEventListener('click', () => {
    if (audio.paused) { remember('on'); play(); }
    else { remember('off'); audio.pause(); }
  });
  sync();
  if (preference() !== 'off') {
    play();
    // Se a reprodução inicial for bloqueada, a primeira interação a libera.
    // O botão de som mantém prioridade e uma pausa explícita é respeitada.
    document.addEventListener('click', (event) => {
      if (button.contains(event.target) || preference() === 'off') return;
      if (audio.paused && !audio.error) play();
    }, {capture: true, once: true});
  }
})();
