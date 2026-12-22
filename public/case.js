/* ---------- Showreel player ---------- */
function player() {
  const frame = $('.frame'), v = $('#reel'), seek = $('#seek'), play = $('#play'), full = $('#full');
  let stopped = calm, held = false;                               // stopped: the visitor paused it
  const start = () => v.play().catch(() => {});
  const toggle = () => { if (v.paused) { stopped = false; start(); } else { stopped = true; v.pause(); } };
  const state = () => { frame.classList.toggle('playing', !v.paused); play.setAttribute('aria-label', v.paused ? 'Play' : 'Pause'); };
  const clock = () => {
    const s = Math.floor(v.currentTime), text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('#time').textContent = text; seek.setAttribute('aria-valuetext', text);
    if (!held && v.duration) seek.value = v.currentTime / v.duration;
  };
  v.addEventListener('play', state); v.addEventListener('pause', state); v.addEventListener('timeupdate', clock);
  v.addEventListener('click', toggle); play.addEventListener('click', toggle);
  seek.addEventListener('input', () => { held = true; if (v.duration) v.currentTime = seek.value * v.duration; });
  seek.addEventListener('change', () => { held = false; });
  full.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else if (frame.requestFullscreen) frame.requestFullscreen(); else v.webkitEnterFullscreen?.(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !stopped) start(); else if (!e.isIntersecting) v.pause(); }, { threshold: 0.25 }).observe(v);
}

/* ---------- Looped clips inside the mock-ups play only in view ---------- */
function loops() {
  const io = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (isIntersecting && !calm) v.play().catch(() => {}); else v.pause(); }), { rootMargin: '120px' });
  $$('video[data-loop]').forEach((v) => io.observe(v));
}

function motion() {
  const lenis = smoothScroll(), wide = innerWidth > 900;
  moveLines();
  $$('[data-lines]').forEach((el) => gsap.from(splitLines(el), { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.03, delay: el.closest('.c-head') ? 0.75 : 0, scrollTrigger: { trigger: el, start: 'top 85%' } }));
  gsap.from('.c-head .ch', { yPercent: 60, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.04, delay: 0.45 });
  gsap.from('.c-info > *', { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 1.1 });
  gsap.to('.loader i', { yPercent: -101, duration: 0.9, ease: 'expo.inOut', stagger: 0.05, onComplete: () => $('.loader').remove() });
  $$('.c-story article').forEach((el, i) => gsap.from(el, { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', delay: wide ? i * 0.1 : 0, scrollTrigger: { trigger: el, start: 'top 88%' } }));

  if (wide) gsap.fromTo('.frame', { scale: 0.58, borderRadius: 44 }, { scale: 1, borderRadius: 0, ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top 70%', end: 'top -45%', scrub: true } });
  gsap.fromTo('.monitor', { transformPerspective: 1600, rotateX: 38, scale: 0.8, transformOrigin: '50% 100%' }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.monitor', start: 'top bottom', end: 'top 18%', scrub: true } });
  $$('.phone').forEach((el) => gsap.fromTo(el, { y: wide ? 160 : 40 }, { y: wide ? +el.dataset.y : -30, ease: 'none', scrollTrigger: { trigger: '.phones', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }));
  $$('.col').forEach((el) => gsap.fromTo(el, { yPercent: 14 * el.dataset.dir }, { yPercent: -14 * el.dataset.dir, ease: 'none', scrollTrigger: { trigger: '.wall', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }));
  gsap.from('.nums dd', { yPercent: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.nums', start: 'top 85%' } });
  $$('.jobs li').forEach((li) => gsap.from($$('.yr,h3,div', li), { y: 60, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: li, start: 'top 92%' } }));
  return lenis;
}

(async () => {
  header(); player(); loops();
  await startLines();
  if (!calm && window.gsap && window.ScrollTrigger) motion(); else $('.loader').remove();
})();
