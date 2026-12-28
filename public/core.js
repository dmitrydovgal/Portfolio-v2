// Shared by the home page and the case pages.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pointer = { x: -1e4, y: -1e4, t: -1e9 };
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') Object.assign(pointer, { x: e.clientX, y: e.clientY, t: performance.now() }); }, { passive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Stretch headlines ----------
   Each line always fills its container. Letters near the cursor take width
   (Archivo's wdth axis, 62–125) and the others give it up, so the total is constant. */
const STOPS = [62, 100, 125];
class Stretch {
  constructor(el) {
    this.el = el;
    const text = el.dataset.text || el.textContent;
    if (!el.hasAttribute('aria-hidden')) el.setAttribute('aria-label', text);
    el.textContent = '';
    this.ch = [...text].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true');
      el.append(s); return s;
    });
    this.pull = this.ch.map(() => 0);
    this.visible = false;
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { rootMargin: '60px' }).observe(el);
    this.measure();
  }
  measure() {
    const { el, ch } = this;
    el.style.fontSize = '1000px';
    ch.forEach((s) => { s.style.width = ''; });
    this.adv = STOPS.map((w) => { ch.forEach((s) => { s.style.fontStretch = `${w}%`; }); return ch.map((s) => s.offsetWidth / 1000); });   // not changed by 3D transforms
    this.w = el.clientWidth;
    const sum = (i) => this.adv[i].reduce((a, b) => a + b, 0);
    // Large enough to fill the line at a middling width, unless the height limit comes first.
    const mid = lerp(sum(0), sum(1), 0.62);
    this.size = Math.min(this.w / mid, (innerHeight * (el.dataset.h || 0.3)) / 0.74);
    el.style.fontSize = `${this.size}px`;
    this.draw();
  }
  adv1(i, w) {
    const [a, b, c] = this.adv;
    return (w < 100 ? lerp(a[i], b[i], (w - 62) / 38) : lerp(b[i], c[i], (w - 100) / 25)) * this.size;
  }
  draw() {
    let lo = -40, hi = 190;
    const at = (base, i) => clamp(base + this.pull[i], 62, 125);
    for (let k = 0; k < 15; k++) {
      const m = (lo + hi) / 2;
      let total = 0;
      for (let i = 0; i < this.ch.length; i++) total += this.adv1(i, at(m, i));
      if (total > this.w) hi = m; else lo = m;
    }
    this.now = this.ch.map((_, i) => { const w = at(lo, i); return [w, this.adv1(i, w)]; });   // read by hero3d.js
    if (this.ghost) return;                                        // drawn in 3D, the DOM copy stays as it is
    this.ch.forEach((s, i) => {
      const [w] = this.now[i];
      s.style.fontStretch = `${w.toFixed(1)}%`;
      s.style.width = `${this.adv1(i, w).toFixed(2)}px`;
    });
  }
  frame(now) {
    if (!this.visible || this.still) return;                      // still: the panel is flying, see tunnel()
    const r = this.el.getBoundingClientRect();
    const near = mouse && now - pointer.t < 4000 && pointer.y > r.top - r.height * 0.6 && pointer.y < r.bottom + r.height * 0.6;
    let moved = 0, x = r.left;
    const zoom = r.width / this.w;
    this.ch.forEach((s, i) => {
      const half = (this.now[i][1] * zoom) / 2, mid = x + half; x = mid + half;
      const goal = near
        ? 62 * Math.exp(-(((pointer.x - mid) / (r.width * 0.16)) ** 2))
        : 15 * Math.sin(now / 1100 - i * 0.85 + this.w % 7);
      const d = (goal - this.pull[i]) * 0.09;
      this.pull[i] += d; moved = Math.max(moved, Math.abs(d));
    });
    if (moved > 0.02) this.draw();
  }
}
const lines = [];

/* ---------- Split text into rising lines ---------- */
function splitLines(el) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  if (!el.matches('h1,h2,h3')) el.setAttribute('role', 'text');
  el.innerHTML = '';
  return text.split(' ').map((w, i, all) => {
    const o = document.createElement('span'), n = document.createElement('span');
    o.setAttribute('aria-hidden', 'true');
    o.style.cssText = 'display:inline-block;overflow:clip;padding-bottom:.14em;margin-bottom:-.14em';
    n.style.display = 'inline-block'; n.textContent = w;
    o.append(n); el.append(o); if (i < all.length - 1) el.append(' ');
    return n;
  });
}

/* ---------- Header colour follows what lies under it ---------- */
function header() {
  const top = $('.top');
  let y0 = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - y0) < 6) return;
    top.classList.toggle('away', scrollY > y0 && scrollY > innerHeight * 0.3); y0 = scrollY;
  }, { passive: true });
  setInterval(() => {
    const under = document.elementsFromPoint(innerWidth / 2, 40).find((e) => !top.contains(e));
    top.classList.toggle('solid', !!under?.closest('.contact,.say-pin.on,.mocks,.wall,.strip,.next'));
  }, 120);
}

/* ---------- Smooth scrolling and page links ---------- */
function smoothScroll() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = window.Lenis ? new Lenis({ lerp: 0.11 }) : null;
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const id = a.hash; lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.6, easing: (t) => 1 - (1 - t) ** 4 }); history.replaceState(null, '', id); }));
  }
  return lenis;
}

/* ---------- Fonts first, then the stretched lines ---------- */
async function startLines() {
  await Promise.race([Promise.all([document.fonts.load('800 100px Archivo', 'DMITRY'), document.fonts.load('400 16px Manrope')]), wait(3500)]).catch(() => {});
  $$('[data-stretch]').forEach((el) => lines.push(new Stretch(el)));
  // A late font changes every letter width, so measure again once it arrives.
  const remeasure = () => lines.forEach((l) => l.measure());
  document.fonts.load('800 100px Archivo', 'DMITRY').then(remeasure, () => {});
  document.fonts.addEventListener('loadingdone', remeasure);
  let rw = 0;
  addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(remeasure, 120); });
}
const moveLines = () => gsap.ticker.add(() => { const now = performance.now(); lines.forEach((l) => l.frame(now)); });

/* ---------- Looped clips inside the mock-ups play only in view ---------- */
function loops() {
  const io = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (isIntersecting && !calm) v.play().catch(() => {}); else v.pause(); }), { rootMargin: '120px' });
  $$('video[data-loop]').forEach((v) => io.observe(v));
}
