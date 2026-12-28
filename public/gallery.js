// Case pages built from still pictures. Every room is a pinned scene driven only by the scroll position.
const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const inOut = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rest = (t) => Math.floor(t) + inOut((t % 1 - 0.18) / 0.64);          // every step pauses in front of the camera
const part = (p, a, b) => clamp((p - a) / (b - a), 0, 1);

/* ---------- Captions that roll over as the scene turns ---------- */
function captions(room, words) {
  const box = document.createElement('div'); box.className = 'cap'; box.setAttribute('aria-hidden', 'true');
  const spans = words.map((w) => { const s = document.createElement('span'), i = document.createElement('i'); i.textContent = w; s.append(i); box.append(s); return s; });
  $('.pin', room).append(box);
  let now = -1;
  return (n) => { if (n === now) return; spans[now]?.classList.remove('on'); spans[n]?.classList.add('on'); now = n; };
}
const words = (list) => list.map((f) => $('figcaption', f)?.textContent || '');

/* ---------- Scenes: each returns draw(p, enter, time) ----------
   p: 0 to 1 while pinned; enter: 0 to 1 while the room slides into view. */
const scenes = {
  // The cover stands up from the floor and grows until it touches the edges.
  open(room) {
    const img = $('img,video', room);
    return (p, enter) => {
      const t = ease((enter * 0.55 + p * 1.1) / 1.2);
      img.style.transform = `translateY(${(1 - t) * 14}vh) rotateX(${(1 - t) * 52}deg) scale(${lerp(0.62, 1, t)})`;
    };
  },
  // Screens leave one pile, form a ring and turn past the camera.
  ring(room) {
    const box = $('.ring', room), f = $$('figure', box), n = f.length, uniq = f.filter((x) => !x.hasAttribute('aria-hidden')).length;
    const say = captions(room, words(f).slice(0, uniq)), step = 360 / n;
    return (p, enter) => {
      const w = f[0].offsetWidth, R = (w * 1.16) / (2 * Math.tan(Math.PI / n)), open = inOut(enter * 0.5 + part(p, 0, 0.12) * 0.5);
      const turn = rest(part(p, 0.08, 0.97) * (uniq - 1));
      const r = R * open;
      box.style.transform = `translateY(-5vh) translateZ(${-r - (1 - open) * 500}px) rotateX(${lerp(-24, -7, open)}deg) rotateY(${-turn * step + (1 - open) * 70}deg)`;
      f.forEach((el, i) => {
        const a = i * step * open ** 2, face = Math.cos(((i - turn) * step * open * Math.PI) / 180);
        el.style.transform = `translate(-50%,-50%) rotateY(${a}deg) translateZ(${r + (n / 2 - i) * -18 * (1 - open)}px)`;
        el.style.opacity = lerp(0.16, 1, part(face, -0.35, 0.8)).toFixed(3);
      });
      say(open > 0.7 ? Math.round(turn) : -1);
    };
  },
  // Cards circle the mascot: in front of it, then behind.
  orbit(room) {
    const box = $('.orbit-in', room), hero = $('.hero-img', room), f = $$('figure', box), n = f.length;
    return (p, enter, time) => {
      const open = inOut(enter * 0.6 + part(p, 0, 0.1) * 0.4), turn = rest(part(p, 0.06, 0.97) * (n - 1)) - 0.5;
      const R = (innerWidth > 760 ? Math.min(innerWidth * 0.46, 700) : innerWidth * 0.6) * open, step = (Math.PI * 2) / n;
      hero.style.transform = `translate(-50%,-62%) translateY(${Math.sin(time * 1.3) * 10 + (1 - open) * 300}px) translateZ(${-R * 0.95 + 40}px) rotateY(${Math.sin(turn * 0.9) * 22}deg) rotateZ(${Math.sin(time * 0.9) * 2.5 + (1 - open) * -30}deg) scale(${lerp(0.5, 1, open)})`;
      f.forEach((el, i) => {
        const a = (i - turn) * step, z = Math.cos(a);
        el.style.transform = `translate(-50%,-50%) translate3d(${Math.sin(a) * R * 1.12}px,${z * innerHeight * 0.19 + 0.04 * innerHeight}px,${(z - 1) * R * 0.95 + 40}px) rotateY(${Math.sin(a) * -30}deg) scale(${lerp(0.62, 1, (z + 1) / 2) * open})`;
        el.style.opacity = part(z, -1.25, -0.2).toFixed(3);
      });
    };
  },
  // Windows arrive from the depth one by one, stop, then pass the camera.
  fly(room) {
    const f = $$('.fly figure', room), n = f.length, say = captions(room, words(f));
    return (p, enter) => {
      const at = lerp(-0.55, n - 1, part(p, 0, 0.93) * 0.94 + enter * 0.06);
      f.forEach((el, i) => {
        const d = i - at, side = i % 2 ? 1 : -1, k = Math.sign(d) * Math.max(0, Math.abs(d) - 0.16) / 0.84;   // a short rest in front
        const show = k > 0 ? 1 - part(k, 1.6, 2.7) : 1 - part(-k, 0.35, 0.8);
        el.style.visibility = show > 0.004 ? 'visible' : 'hidden';
        if (show <= 0.004) return;
        const z = k > 0 ? -k * 1500 : -k * 1250;
        el.style.transform = `translate(-50%,-56%) translate3d(${side * k * innerWidth * (k > 0 ? 0.3 : -0.42)}px,${k * innerHeight * (k > 0 ? -0.16 : -0.1)}px,${z}px) rotateY(${side * k * -34}deg) rotateX(${k * 9}deg)`;
        el.style.opacity = show.toFixed(3); el.style.zIndex = n - i;
      });
      say(at > -0.4 ? clamp(Math.round(at), 0, n - 1) : -1);
    };
  },
  // A very long page lies on a tilted plane; the camera travels over it and lands on the last screen.
  long(room) {
    const el = $('.sheet', room), marks = JSON.parse(room.dataset.marks), say = captions(room, marks.map((m) => m[1]));
    return (p, enter) => {
      const t = part(p, 0, 0.9), lay = 1 - inOut(part(p, 0.8, 1)), h = el.offsetHeight, y = lerp(0.07, 0.93, t);
      el.style.transform = `translate(-50%,0) translateZ(${lerp(-60, -260, lay) - (1 - ease(enter)) * 700}px) rotateX(${lay * 42}deg) rotateZ(${lay * lerp(-16, 13, t)}deg) translateY(${-y * h}px)`;
      el.style.transformOrigin = '50% 0';
      let n = 0; marks.forEach((m, i) => { if (y >= m[0]) n = i; });
      say(enter > 0.8 ? n : -1);
    };
  },
  // One bank card with real thickness turns in the air.
  card3d(room) {
    const layers = $$('.cards img', room), box = $('.cards', room), say = captions(room, JSON.parse(room.dataset.words));
    layers.forEach((l, i) => { if (i < layers.length - 1) l.style.filter = 'brightness(.62)'; });
    return (p, enter, time) => {
      const t = p, q = ease(enter), turn = lerp(-68, 58, inOut(part(p, 0.02, 0.62))) * (1 - inOut(part(p, 0.68, 0.96)));
      box.style.transform = `translateY(${(1 - q) * 60 - 5 + Math.sin(time) * 0.8}vh) translateZ(${lerp(-900, 40, inOut(t * 0.8 + enter * 0.2))}px) rotateX(${lerp(34, 0, inOut(t))}deg) rotateY(${turn}deg) rotateZ(${lerp(-26, 0, inOut(t))}deg)`;
      layers.forEach((l, i) => { l.style.transform = `translate(-50%,-50%) translateZ(${(i - layers.length + 1) * 2}px)`; });
      const n = $$('.cap span', room).length;
      say(enter > 0.7 ? Math.min(n - 1, Math.floor(p * n)) : -1);
    };
  },
  // Horizontal line: neighbours turn away, the middle one faces the visitor.
  strip(room) {
    const track = $('.track', room), f = $$('figure', track);
    const caps = f.map((x) => $('figcaption', x));
    let mid = [], w = 0;
    f.forEach((el, i) => $('button', el).addEventListener('focus', (e) => {              // keyboard: bring the picture to the middle
      if (!e.target.matches(':focus-visible')) return;
      const top = room.getBoundingClientRect().top + scrollY, y = top + (room.offsetHeight - innerHeight) * lerp(0.03, 0.97, (mid[i] - mid[0]) / (mid.at(-1) - mid[0]));
      if (window.lenis) lenis.scrollTo(y, { duration: 0.8 }); else scrollTo(0, y);
    }));
    return (p, enter) => {
      if (w !== innerWidth + track.scrollWidth) { mid = f.map((x) => x.offsetLeft + x.offsetWidth / 2); w = innerWidth + track.scrollWidth; }
      const c = lerp(mid[0] - innerWidth * 0.5 * (1 - enter), mid.at(-1), part(p, 0.03, 0.97)), x = innerWidth / 2 - c;
      track.style.transform = `translate3d(${x}px,0,0)`;
      f.forEach((el, i) => {
        const d = clamp((mid[i] - c) / innerWidth, -1.4, 1.4), k = Math.sign(d) * Math.max(0, Math.abs(d) - 0.05);
        el.style.transform = `translateZ(${-Math.abs(k) * 420}px) rotateY(${k * -46}deg)`;
        caps[i].style.opacity = (1 - part(Math.abs(d), 0.18, 0.42)).toFixed(3);
      });
    };
  },
};

if (typeof signature === 'object') Object.assign(scenes, signature);        // scenes of single cases, see signature.js

/* ---------- One loop moves only the rooms that are on screen ---------- */
function stage() {
  const rooms = $$('[data-scene]').map((room) => {
    const live = { room, draw: scenes[room.dataset.scene](room), seen: false };
    new IntersectionObserver(([e]) => { live.seen = e.isIntersecting; }, { rootMargin: '10%' }).observe(room);
    if (room.hasAttribute('data-grid') && window.pattern) live.grid = pattern($('.pin', room), { line: 0.09, glow: 0.2 });
    return live;
  });
  const hex = getComputedStyle(document.body).getPropertyValue('--c').trim();
  gsap.ticker.add((time) => rooms.forEach((s) => {
    if (!s.seen) return;
    const r = s.room.getBoundingClientRect(), vh = innerHeight;
    const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1), enter = clamp(1 - r.top / vh, 0, 1);
    s.draw(p, enter, time);
    s.grid?.(enter > 0.45 ? 1 : 0, p * 1.6, hex, pointer.x, pointer.y - Math.max(0, r.top));
  }));
}

/* ---------- Picture viewer ---------- */
function viewer() {
  const all = $$('.track button'); if (!all.length) return;
  const d = document.createElement('dialog'); d.className = 'view'; d.setAttribute('aria-label', 'Picture');
  d.innerHTML = '<div class="pan" data-lenis-prevent><img alt=""></div><button class="p" aria-label="Previous picture"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="n" aria-label="Next picture"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button class="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
  document.body.append(d);
  const img = $('img', d), pan = $('.pan', d); let at = 0;
  const show = (i) => { at = (i + all.length) % all.length; const s = $('img', all[at]); img.src = s.src; img.alt = s.alt; pan.scrollTo(Math.max(0, (pan.scrollWidth - pan.clientWidth) / 2), 0); };
  all.forEach((b, i) => b.addEventListener('click', () => { window.lenis?.stop(); d.showModal(); show(i); $('.x', d).focus(); }));
  $('.x', d).addEventListener('click', () => d.close());
  $('.p', d).addEventListener('click', () => show(at - 1)); $('.n', d).addEventListener('click', () => show(at + 1));
  pan.addEventListener('click', (e) => { if (e.target === pan) d.close(); });
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  d.addEventListener('close', () => { window.lenis?.start(); all[at].focus({ preventScroll: true }); });
}

function motion() {
  document.body.classList.add('live');
  const lenis = window.lenis = smoothScroll(), wide = innerWidth > 900;
  moveLines(); stage();
  $$('[data-lines]').forEach((el) => gsap.from(splitLines(el), { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.03, delay: el.closest('.c-head') ? 0.75 : 0, scrollTrigger: { trigger: el, start: 'top 88%' } }));
  gsap.from('.c-head .ch', { yPercent: 60, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.04, delay: 0.45 });
  gsap.from('.c-info > *', { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 1.1 });
  gsap.to('.loader i', { yPercent: -101, duration: 0.9, ease: 'expo.inOut', stagger: 0.05, onComplete: () => $('.loader').remove() });
  $$('.c-story article').forEach((el, i) => gsap.from(el, { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', delay: wide ? i * 0.1 : 0, scrollTrigger: { trigger: el, start: 'top 88%' } }));
  $$('.photo img').forEach((el) => gsap.fromTo(el, { scale: 0.55, rotateY: el.closest('.photo').matches('.r') ? 34 : -34, borderRadius: 40 }, { scale: 1, rotateY: 0, borderRadius: 0, ease: 'none', scrollTrigger: { trigger: el.closest('.photo'), start: 'top bottom', end: 'center center', scrub: true } }));
  $$('.wall .col').forEach((el) => gsap.fromTo(el, { yPercent: 14 * el.dataset.dir }, { yPercent: -14 * el.dataset.dir, ease: 'none', scrollTrigger: { trigger: '.wall', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }));
  if ($('.nums')) gsap.from('.nums dd', { yPercent: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.nums', start: 'top 85%' } });
  $$('.jobs li').forEach((li) => gsap.from($$('h3,div', li), { y: 60, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: li, start: 'top 92%' } }));
  // Lazy pictures already have their size, but late fonts can still move the page.
  document.fonts.addEventListener('loadingdone', () => ScrollTrigger.refresh());
  return lenis;
}

(async () => {
  header(); viewer(); loops();
  await startLines();
  if (!calm && window.gsap && window.ScrollTrigger) motion(); else { $('.loader')?.remove(); $$('video[data-src]').forEach((v) => { v.src = v.dataset.src; v.controls = true; }); }
})();
