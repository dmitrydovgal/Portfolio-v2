// Showreel. The preview in the button on the first screen flies out of it and becomes the player, on the way back it lands in the button.
(() => {
  const btn = $('.reel-btn'), hero = $('.hero');
  if (!btn || !window.HTMLDialogElement) return;                  // the button is then a plain link to the film
  const loop = $('video', btn), thumb = $('.reel-thumb', btn);
  const PARTS = [[0, 'Intro'], [8, 'Aurelia'], [15.5, 'Vitworker'], [26, 'FreeBlock'], [39, 'Ledger'], [58.5, 'Portfolio'], [70, 'Outro']], LENGTH = 80;
  const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* ---------- the button: comes with the name, leaves with the first scroll ---------- */
  btn.classList.add('wait');
  const arrive = () => setTimeout(() => btn.classList.remove('wait'), calm ? 0 : 900);
  if (window.introDone) arrive(); else addEventListener('intro', arrive, { once: true });
  const leave = () => btn.classList.toggle('gone', hero.classList.contains('gl') && scrollY > innerHeight * 0.06);
  addEventListener('scroll', leave, { passive: true });
  let seen = false;
  const preview = () => { if (seen && !calm && !document.hidden && !btn.classList.contains('gone') && !dialog.classList.contains('rolling')) loop.play().catch(() => {}); else loop.pause(); };
  addEventListener('scroll', preview, { passive: true }); document.addEventListener('visibilitychange', preview);

  /* ---------- the player ---------- */
  const icon = (body, attr = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${attr}>${body}</svg>`;
  const PLAY = '<path class="solid" d="M8 5.2v13.6L19 12z"/>';
  const dialog = document.createElement('dialog');
  dialog.className = 'reel'; dialog.setAttribute('aria-label', 'Showreel 2026');
  dialog.innerHTML = `<div class="reel-stage">
    <div class="reel-wall" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<i style="--i:${i}"></i>`).join('')}</div>
    <canvas class="reel-glow" width="32" height="18" aria-hidden="true"></canvas>
    <div class="reel-frame"><video class="reel-film" playsinline preload="none"></video><canvas class="reel-first" width="640" height="360" aria-hidden="true"></canvas><div class="reel-big" aria-hidden="true"><span>${icon(PLAY)}</span></div></div>
    <div class="reel-top"><h2>Showreel 2026</h2><button type="button" data-reel="close" aria-label="Close the showreel">${icon('<path d="M5 5l14 14M19 5 5 19"/>')}</button></div>
    <div class="reel-bar">
      <button type="button" data-reel="play" aria-label="Play">${icon(PLAY, 'data-off')}${icon('<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>', 'data-on')}</button>
      <div class="reel-seek"><input type="range" min="0" max="${LENGTH}" step="0.1" value="0" aria-label="Position in the film"><ol class="reel-parts" aria-hidden="true">${PARTS.map(([a, name], i) => `<li style="--len:${(PARTS[i + 1]?.[0] ?? LENGTH) - a}">${name}</li>`).join('')}</ol></div>
      <span class="reel-time"></span>
      <button type="button" data-reel="mute" aria-label="Mute" aria-pressed="false">${icon('<path class="solid" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.2a8.2 8.2 0 0 1 0 11.6"/>', 'data-off')}${icon('<path class="solid" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>', 'data-on')}</button>
      <button type="button" data-reel="full" aria-label="Full screen">${icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')}</button>
    </div>
  </div>`;
  document.body.append(dialog);
  const stage = $('.reel-stage', dialog), frame = $('.reel-frame', dialog), film = $('.reel-film', dialog), first = $('.reel-first', dialog), glow = $('.reel-glow', dialog);
  const seek = $('.reel-seek input', dialog), parts = $$('.reel-parts li', dialog), clock = $('.reel-time', dialog), playBtn = $('[data-reel=play]', dialog), muteBtn = $('[data-reel=mute]', dialog);
  const flat = calm || !window.gsap;
  let state = 'closed', want = false, flight = null, paintAt = 0;  // want: the film should run once the frame has landed

  new IntersectionObserver(([e]) => { seen = e.isIntersecting; preview(); }).observe(btn);

  const paint = () => {
    const t = film.currentTime;
    seek.value = t; seek.setAttribute('aria-valuetext', `${time(t)} of ${time(LENGTH)}`); clock.textContent = `${time(t)} / ${time(LENGTH)}`;
    parts.forEach((li, i) => { const a = PARTS[i][0], b = PARTS[i + 1]?.[0] ?? LENGTH; li.style.setProperty('--p', clamp((t - a) / (b - a), 0, 1)); li.classList.toggle('now', t >= a && (t < b || i === PARTS.length - 1)); });
  };
  const tick = (now) => {
    if (state === 'closed') return;
    // The preview runs on until the film has loaded and moves.
    if (!dialog.classList.contains('rolling') && loop.readyState > 1) first.getContext('2d').drawImage(loop, 0, 0, 640, 360);
    if (state === 'open') {
      paint();
      if (!calm && now - paintAt > 80 && film.readyState > 1) { paintAt = now; glow.getContext('2d').drawImage(film, 0, 0, 32, 18); }
    }
    requestAnimationFrame(tick);
  };
  const run = () => { want = true; film.play().catch(() => { want = false; dialog.classList.add('paused'); }); };
  const toggle = () => { if (state !== 'open') return; if (film.paused) run(); else { want = false; film.pause(); } };
  const jump = (t) => { film.currentTime = clamp(t, 0, LENGTH - 0.05); paint(); };

  // Where the frame has to stand to cover the preview in the button
  const inButton = () => {
    const t = thumb.getBoundingClientRect(), w = frame.offsetWidth, s = t.width / w;
    return { x: t.left + t.width / 2 - innerWidth / 2, y: t.top + t.height / 2 - innerHeight / 2, scale: s, borderRadius: parseFloat(getComputedStyle(thumb).borderRadius) / s };
  };

  function open() {
    if (state !== 'closed') return;
    state = 'opening'; window.scroller?.stop(); if (!window.scroller) document.documentElement.style.overflow = 'hidden';
    if (!film.src) film.src = matchMedia('(max-width:760px)').matches || navigator.connection?.saveData ? './media/showreel/showreel-720.mp4' : btn.href;
    dialog.classList.remove('rolling', 'paused'); dialog.showModal();
    playBtn.focus({ preventScroll: true });
    // Browsers allow sound only from inside the click, so the film starts here and waits at its first frame until the landing.
    want = true; film.currentTime = 0;
    film.play().then(() => { if (state === 'opening') { film.pause(); film.currentTime = 0; } }, () => { if (state !== 'opening' && film.paused) dialog.classList.add('paused'); });
    requestAnimationFrame(tick);
    const landed = () => { state = 'open'; window.reelOpen = true; dialog.classList.add('ready'); if (want) run(); };
    frame.getBoundingClientRect(); dialog.classList.add('on');
    if (flat) { landed(); return; }
    btn.classList.add('out');
    const radius = getComputedStyle(frame).borderTopLeftRadius;
    flight = gsap.timeline({ onComplete: () => { gsap.set(frame, { clearProps: 'all' }); landed(); } })
      .fromTo(frame, inButton(), { x: 0, y: 0, scale: 1, borderRadius: radius, duration: 1.25, ease: 'expo.inOut' }, 0)
      .fromTo(frame, { rotationX: 0, rotationY: 0, rotationZ: 0 }, { keyframes: [{ rotationX: 24, rotationY: -20, rotationZ: -5, duration: 0.6, ease: 'sine.inOut' }, { rotationX: 0, rotationY: 0, rotationZ: 0, duration: 0.75, ease: 'power3.out' }] }, 0);
  }

  async function close() {
    if (state !== 'open') return;
    state = 'closing'; want = false; window.reelOpen = false;
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    dialog.classList.remove('ready'); film.pause();
    const done = () => { state = 'closed'; dialog.close(); dialog.classList.remove('rolling', 'paused', 'on'); btn.classList.remove('out'); window.scroller?.start(); if (!window.scroller) document.documentElement.style.overflow = ''; preview(); };
    if (flat) { done(); return; }
    dialog.classList.remove('rolling', 'on'); preview();           // the preview comes back over the film
    flight = gsap.timeline({ onComplete: () => { done(); gsap.set(frame, { clearProps: 'all' }); } })
      .to(frame, { ...inButton(), duration: 1, ease: 'expo.inOut' }, 0)
      .to(frame, { keyframes: [{ rotationX: -16, rotationY: 14, rotationZ: 3, duration: 0.5, ease: 'sine.inOut' }, { rotationX: 0, rotationY: 0, rotationZ: 0, duration: 0.5, ease: 'power2.out' }] }, 0);
  }

  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    else film.webkitEnterFullscreen?.();                           // iPhone: its own player
  }
  const mute = () => { film.muted = !film.muted; };

  btn.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(); });
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('close', () => { if (state === 'closed') return; flight?.kill(); gsap?.set(frame, { clearProps: 'all' }); film.pause(); state = 'closed'; window.reelOpen = false; dialog.classList.remove('ready', 'rolling', 'paused', 'on'); btn.classList.remove('out'); window.scroller?.start(); document.documentElement.style.overflow = ''; preview(); });   // the browser may close it by itself
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reel]')?.dataset.reel;
    if (b) ({ play: toggle, mute, full, close })[b]();
    else if (e.target.closest('.reel-frame')) toggle();
    else if (!e.target.closest('.reel-bar,.reel-top') && !document.fullscreenElement) close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || state !== 'open') return;
    const onButton = e.target.closest('button') && (e.key === ' ' || e.key === 'Enter');
    const act = { ' ': toggle, k: toggle, m: mute, f: full, ArrowLeft: () => jump(film.currentTime - 5), ArrowRight: () => jump(film.currentTime + 5), Home: () => jump(0) }[e.key.length > 1 ? e.key : e.key.toLowerCase()];
    if (act && !onButton) { e.preventDefault(); wake(); act(); }
  });
  seek.addEventListener('input', () => jump(+seek.value));
  film.addEventListener('playing', () => { if (state === 'open') { dialog.classList.add('rolling'); preview(); } });
  film.addEventListener('play', () => { dialog.classList.remove('paused'); playBtn.setAttribute('aria-pressed', 'true'); playBtn.setAttribute('aria-label', 'Pause'); });
  film.addEventListener('pause', () => { if (state === 'open' && !film.seeking) dialog.classList.add('paused'); playBtn.setAttribute('aria-pressed', 'false'); playBtn.setAttribute('aria-label', 'Play'); });
  film.addEventListener('volumechange', () => { muteBtn.setAttribute('aria-pressed', film.muted); });

  let rest = 0;
  const wake = () => { stage.classList.remove('idle'); clearTimeout(rest); rest = setTimeout(() => { if (!film.paused) stage.classList.add('idle'); }, 2500); };
  dialog.addEventListener('pointermove', wake); dialog.addEventListener('focusin', wake);
  paint();
})();
