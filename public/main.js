/* ---------- Year ---------- */
$('#year').textContent = new Date().getFullYear();

/* ---------- Halftone portrait ---------- */
function portrait() {
  const cv = $('#portrait'), ctx = cv.getContext('2d'), img = new Image();
  const N = 76;
  img.crossOrigin = 'anonymous';
  img.src = 'https://dmitrydovgal.github.io/Portfolio/assets/dmitry-portrait.webp';
  img.onload = () => {
    const o = document.createElement('canvas'); o.width = o.height = N;
    const oc = o.getContext('2d'); oc.drawImage(img, 0, 0, N, N);
    const px = oc.getImageData(0, 0, N, N).data;
    const dots = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const l = px[(y * N + x) * 4] / 255;
      if (l > 0.07) dots.push({ x: (x + 0.5) / N, y: (y + 0.5) / N, r: Math.sqrt(l) * 0.62 / N, dx: 0, dy: 0 });
    }
    let visible = false, grow = calm ? 1 : 0, still = 0;
    const draw = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2), W = Math.round(cv.clientWidth * dpr);
      if (cv.width !== W) cv.width = cv.height = W;
      const mx = (pointer.x - r.left) / r.width, my = (pointer.y - r.top) / r.height;
      let energy = 0;
      ctx.clearRect(0, 0, W, W); ctx.fillStyle = '#f0f1fa'; ctx.beginPath();
      for (const d of dots) {
        const ax = d.x - mx, ay = d.y - my, q = ax * ax + ay * ay, f = calm ? 0 : Math.exp(-q / 0.012) * 0.075, len = Math.sqrt(q) || 1;
        d.dx += (ax / len * f - d.dx) * 0.1; d.dy += (ay / len * f - d.dy) * 0.1;
        energy += Math.abs(ax / len * f - d.dx) + Math.abs(ay / len * f - d.dy);
        const g = clamp(grow * 2 - d.y, 0, 1), rad = d.r * g * W;
        if (rad < 0.2) continue;
        const X = (d.x + d.dx) * W, Y = (d.y + d.dy) * W;
        ctx.moveTo(X + rad, Y); ctx.arc(X, Y, rad, 0, 6.284);
      }
      ctx.fill();
      return energy;
    };
    const loop = () => {
      if (!visible) return;
      if (grow < 1) grow = Math.min(1, grow + 0.012);
      const over = pointer.t > still;
      if (grow < 1 || over || draw.e > 0.02) { still = pointer.t; draw.e = draw(); }
      requestAnimationFrame(loop);
    };
    if (calm) { draw(); return; }
    new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) loop(); }, { threshold: 0.15 }).observe(cv);
    addEventListener('resize', draw);
  };
}

/* ---------- Skills with physics ---------- */
function pit() {
  if (calm || !window.Matter) return;
  const { Engine, Bodies, Body, Composite, Query, Constraint, Sleeping } = Matter;
  const box = $('#pit'), items = $$('li', box);
  let engine, pills = [], walls = [], running = false, started = false, hold = null, last = 0;
  const build = () => {
    const W = box.clientWidth, H = box.clientHeight;
    engine = Engine.create({ enableSleeping: true }); hold = null;
    const o = { isStatic: true, friction: 0.6 };
    walls = [Bodies.rectangle(W / 2, H + 100, W * 3, 200, o), Bodies.rectangle(-100, -H, 200, H * 6, o), Bodies.rectangle(W + 100, -H, 200, H * 6, o)];
    pills = items.map((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      const b = Bodies.rectangle(clamp(((i * 0.618) % 1) * W, w / 2 + 8, W - w / 2 - 8), -80 - i * h * 1.5, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: 0.35, friction: 0.25, angle: Math.sin(i * 7) * 0.5 });
      return { el, b, w, h };
    });
    Composite.add(engine.world, [...walls, ...pills.map((p) => p.b)]);
    paint();
  };
  const paint = () => pills.forEach(({ el, b, w, h }) => { el.style.transform = `translate(${(b.position.x - w / 2).toFixed(1)}px,${(b.position.y - h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`; });
  const loop = (now) => {
    if (!running) return;
    // Fixed steps keep the speed the same on 60 and 144 Hz screens.
    let n = 0;
    while (now - last > 1000 / 60 && n++ < 3) { Engine.update(engine, 1000 / 60); last += 1000 / 60; }
    if (now - last > 100) last = now;
    paint(); requestAnimationFrame(loop);
  };
  box.classList.add('live'); build();
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio > 0.35) started = true;
    const go = started && e.isIntersecting;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) running = false;
  }, { threshold: [0, 0.4] }).observe(box);

  if (mouse) {
    box.classList.add('grab');
    const at = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let prev = null;
    box.addEventListener('pointerdown', (e) => {
      const p = at(e), hit = Query.point(pills.map((q) => q.b), p)[0];
      if (!hit) return;
      e.preventDefault(); Sleeping.set(hit, false);
      hold = Constraint.create({ pointA: p, bodyB: hit, pointB: { x: p.x - hit.position.x, y: p.y - hit.position.y }, length: 0.01, stiffness: 0.12, damping: 0.1 });
      Composite.add(engine.world, hold); box.classList.add('held');
    });
    addEventListener('pointermove', (e) => {
      if (!running) return;
      const p = at(e);
      if (hold) { hold.pointA = p; Sleeping.set(hold.bodyB, false); }
      else if (prev) { // a passing cursor nudges the pills
        const v = { x: clamp(p.x - prev.x, -30, 30), y: clamp(p.y - prev.y, -30, 30) };
        Query.point(pills.map((q) => q.b), p).forEach((b) => { Sleeping.set(b, false); Body.setVelocity(b, { x: b.velocity.x + v.x * 0.25, y: b.velocity.y + v.y * 0.25 }); });
      }
      prev = p;
    }, { passive: true });
    const drop = () => { if (hold) Composite.remove(engine.world, hold); hold = null; box.classList.remove('held'); };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', drop);
  }
  let W0 = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== W0) { W0 = innerWidth; build(); } });
}

/* ---------- Hovers that depend on cursor position ---------- */
function hovers() {
  const tip = $('.tip');
  $$('.jobs li').forEach((li) => {
    const side = (e) => { const r = li.getBoundingClientRect(); li.style.setProperty('--from', e.clientY < r.top + r.height / 2 ? '-101%' : '101%'); };
    li.addEventListener('pointerenter', (e) => { side(e); const f = $('.fill', li); f.style.transition = 'none'; f.style.transform = `translateY(${li.style.getPropertyValue('--from')})`; f.getBoundingClientRect(); f.style.transition = f.style.transform = ''; });
    li.addEventListener('pointerleave', side);
  });
  if (!mouse || calm || !window.gsap) return;
  const tx = gsap.quickTo(tip, 'x', { duration: 0.5, ease: 'power3' }), ty = gsap.quickTo(tip, 'y', { duration: 0.5, ease: 'power3' });
  addEventListener('pointermove', (e) => { tx(e.clientX); ty(e.clientY); }, { passive: true });
  gsap.ticker.add(() => { // also right while scrolling with a still cursor
    const el = pointer.x > -1 && document.elementFromPoint(pointer.x, pointer.y);
    tip.classList.toggle('show', !!(el && el.closest('.shot')));
  });
  $$('.pill,.go,.reel-btn').forEach((el) => { // magnetic
    const area = el.closest('.case > a') || el;
    area.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, on = Math.hypot(dx, dy) < r.width; gsap.to(el, { x: on ? dx * 0.3 : 0, y: on ? dy * 0.3 : 0, duration: 0.6, ease: 'power3' }); });
    area.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.4)' }));
  });
}

/* ---------- The switch ---------- */
const sw = $('.switch'), sayPin = $('.say-pin');
const setSwitch = (on) => { sw.setAttribute('aria-checked', on); sayPin.classList.toggle('on', on); };
sw.addEventListener('click', () => setSwitch(sw.getAttribute('aria-checked') !== 'true'));

/* ---------- Cases as a flight through space ----------
   A case is a title, a preview and a text hanging in the dark, each at its own depth. The scroll moves the camera:
   the next case comes out of the dark turned to the side, straightens in front of you and leaves past your shoulder. */
function tunnel(lenis) {
  const stack = $('.stack'), room = $('.tunnel'), cases = $$('.case'), n = cases.length;
  stack.classList.add('deep');
  const parts = cases.map((c) => ({ link: $('a', c), title: $('h3', c), shot: $('.shot', c), clip: $('video', c), info: $('.case-info', c), line: lines.find((l) => l.el === $('h3', c)), tint: c.style.getPropertyValue('--c').trim() }));
  const draw = pattern(room, { line: 0.07, glow: 0.08 }), fade = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
  let p = 0, way = 0, tx = 0, ty = 0, px = 0, py = 0;
  // Only the clip in front of the visitor runs. The next ones are fetched one case ahead.
  const play = (v, on) => { if (!v || v.on === on) return; v.on = on; if (on) v.play().catch(() => {}); else v.pause(); };
  // Each case holds still for a part of its way, so it can be read and clicked.
  const place = (v) => { const k = Math.min(n - 1, Math.floor(v)), f = v - k; return k + (f < 0.3 ? f * 0.1 : 0.03 + 0.97 * gsap.parseEase('sine.inOut')((f - 0.3) / 0.7)); };
  const paint = () => {
    const W = innerWidth, slim = W < 761;
    cases.forEach((c, i) => {
      const d = i - p, side = i % 2 ? 1 : -1, off = d >= 0.95 || d < -0.72, live = Math.abs(d) < 0.4, { title, shot, info } = parts[i];
      play(parts[i].clip, !off);
      c.style.visibility = off ? 'hidden' : 'visible'; c.style.pointerEvents = live ? 'auto' : 'none'; c.style.zIndex = n - i;
      if (parts[i].line) parts[i].line.still = Math.abs(d) > 0.12;
      if (off) return;
      const near = Math.max(0, -d), a = Math.min(1, Math.max(0, d)), rest = 1 - Math.min(1, Math.abs(d) * 2.2);
      const x = d > 0 ? side * W * (slim ? 0.5 : 0.62) * Math.sin(Math.min(d, 1) * Math.PI * 0.5)  : side * W * 1.5 * near ** 1.4;
      const z = (d > 0 ? -d * 1900 : near * 820) - (slim ? 42 : 84), ry = d > 0 ? -side * 46 * a : -side * 58 * near, y = d > 0 ? -d * 40 : near * 60;
      c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(ry + px * 5 * rest).toFixed(2)}deg) rotateX(${(-py * 4 * rest + a * 6).toFixed(2)}deg) rotateZ(${(side * a * 3).toFixed(2)}deg)`;
      const show = d > 0 ? 1 - fade((d - 0.22) / 0.5) : 1 - fade((near - 0.14) / 0.4);   // on the parts, a group would lose its depth
      title.style.opacity = shot.style.opacity = info.style.opacity = show.toFixed(3);
      const depth = slim ? 0.5 : 1, spread = 1 + Math.abs(d) * 2.4;    // the parts stand apart in depth
      title.style.transform = `translateZ(${(50 * depth * spread).toFixed(1)}px)`; info.style.transform = `translateZ(${(80 * depth * spread).toFixed(1)}px)`;
      shot.style.transform = `translateZ(${(10 * depth * spread).toFixed(1)}px) rotateY(${(px * 7 * rest).toFixed(2)}deg) rotateX(${(-py * 6 * rest).toFixed(2)}deg)`;
    });
  };
  const st = ScrollTrigger.create({ trigger: stack, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { way = place(s.progress * (n - 1 + 0.3)); }, onRefresh: (s) => { way = place(s.progress * (n - 1 + 0.3)); } });
  room.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  gsap.ticker.add(() => {
    const r = stack.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) { parts.forEach(({ clip }) => play(clip, false)); return; }
    // While the room scrolls into view the first case is still on its way out of the depth.
    p = way - 0.62 * Math.min(1, Math.max(0, r.top / innerHeight)) ** 1.2;
    px += (tx - px) * 0.07; py += (ty - py) * 0.07;
    paint();
    parts.forEach(({ clip }, i) => { if (clip && clip.preload === 'none' && Math.abs(i - p) < 1.7) clip.preload = 'auto'; });
    const open = r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.75, over = mouse && pointer.x > -1;
    draw(+open, 1 + p * 0.5, parts[Math.min(n - 1, Math.max(0, Math.round(p)))].tint, over ? pointer.x : -9999, over ? pointer.y - Math.max(0, r.top) : -9999);
  });
  // Pictures are decoded before the flight reaches them, one after another.
  new IntersectionObserver(async ([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    for (const im of $$('.shot img', stack)) { im.loading = 'eager'; im.decoding = 'async'; await im.decode().catch(() => {}); }
  }, { rootMargin: '300% 0px' }).observe(stack);

  // Keyboard: focusing a case brings it to the front.
  parts.forEach(({ link }, i) => link.addEventListener('focus', () => { if (!link.matches(':focus-visible') || Math.abs(i - p) < 0.5) return; const to = st.start + ((st.end - st.start) * (i + 0.15)) / (n - 1 + 0.3); if (lenis) lenis.scrollTo(to, { duration: 1.2 }); else scrollTo(0, to); }));
}

/* ---------- Scroll scenes ---------- */
function scenes() {
  const lenis = smoothScroll();

  // Statement: words light up, then the switch turns on
  const deep = () => $('.hero').classList.contains('deep'), after = (n) => `top+=${Math.round(innerHeight * n)} top`;   // with the 3D hero the text arrives out of its tunnel
  // The words rise out of nothing, one line of the text after another.
  const words = $$('.say .w'); let row = [], count = 1, seen = -1;
  const rows = () => { let y = null; count = 0; row = words.map((el) => { if (y === null || el.offsetTop > y + el.offsetHeight * 0.5) { y = el.offsetTop; count++; } return count - 1; }); seen = -1; };
  const reveal = { v: 0 }, show = () => {
    if (reveal.v === seen) return; seen = reveal.v;
    words.forEach((el, i) => {
      const t = Math.min(1, Math.max(0, seen * (count + 0.35) - row[i]) / 1.35), e = 1 - (1 - t) ** 3;
      el.style.transform = t < 1 ? `translateY(${((1 - e) * 105).toFixed(2)}%)` : ''; el.style.clipPath = t < 1 ? `inset(-15% -5% ${((1 - e) * 125 - 20).toFixed(2)}%)` : ''; el.style.opacity = Math.min(1, t * 1.6).toFixed(3);
    });
  };
  words.forEach((el) => { el.style.display = 'inline-block'; });
  gsap.to(reveal, { v: 1, ease: 'none', onUpdate: show, scrollTrigger: { trigger: '.say', start: () => (deep() ? after(1.5) : 'top 35%'), end: () => (deep() ? after(2.65) : '72% bottom'), scrub: 0.5, onRefresh: () => { rows(); show(); } } });
  const pin = $('.say-pin'), net = pattern(pin, { line: 0.16, glow: 0.3 });
  gsap.ticker.add(() => {
    const r = pin.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
    const f = deep() ? window.heroFlight ?? 0 : 1, over = mouse && pointer.x > -1;
    net(+(deep() ? f > 0.2 : r.top < innerHeight * 0.4), deep() ? window.heroZoom ?? 0 : 0, pin.classList.contains('on') ? '#ffffff' : '#8d92ff', over ? pointer.x : -9999, over ? pointer.y - r.top : -9999, deep() ? window.heroThroat : undefined);
  });
  ScrollTrigger.create({ trigger: '.say', start: () => (deep() ? after(3.05) : '80% bottom'), onEnter: () => setSwitch(true), onLeaveBack: () => setSwitch(false) });

  $$('[data-lines]').forEach((el) => gsap.from(splitLines(el), { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.035, scrollTrigger: { trigger: el, start: 'top 82%' } }));
  $$('[data-count]').forEach((el) => { const o = { v: 0 }, n = +el.dataset.count; gsap.to(o, { v: n, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: 'top 90%' } }); });
  gsap.from('.facts dd', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.facts', start: 'top 88%' } });

  $$('[data-slide]').forEach((el) => gsap.fromTo(el, { xPercent: 45 * el.dataset.slide }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.slide', start: 'top bottom', end: 'top 12%', scrub: 0.6 } }));

  tunnel(lenis);

  gsap.from('.portrait', { scale: 0.7, ease: 'none', scrollTrigger: { trigger: '.bio', start: 'top bottom', end: 'top 25%', scrub: true } });
  $$('.jobs li').forEach((li) => gsap.from($$('.yr,h3,div', li), { y: 70, opacity: 0, duration: 1, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: li, start: 'top 90%' } }));
  gsap.from('.contact .stretch', { yPercent: 60, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 20%', scrub: true } });
  gsap.from('.links a', { y: 90, duration: 1.1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: '.links', start: 'top 98%' } });
  return lenis;
}

/* ---------- Start ---------- */
async function start() {
  const motion = !calm && window.gsap && window.ScrollTrigger;
  // The long 3D scene needs WebGL; hero3d.js takes the class away again if it cannot start.
  if (motion && document.createElement('canvas').getContext('webgl2')) $('.hero').classList.add('deep');
  const loader = $('.loader'), num = $('.loader b');
  let lenis = null;
  if (motion) { scrollTo(0, 0); history.scrollRestoration = 'manual'; }
  await startLines();
  portrait(); pit(); hovers(); header();
  if (!motion) { loader.remove(); window.introDone = true; window.dispatchEvent(new Event('intro')); return; }

  lenis = window.scroller = scenes(); lenis?.stop();             // scroller: stopped by reel.js too
  moveLines();
  if (/\/(vitworker|beexpay|superearn|splitbill|aurelia|ledger|freeblock)\.html/.test(document.referrer)) {            // back from a case: no loader, straight to the work
    loader.remove(); window.introDone = true; window.dispatchEvent(new Event('intro')); lenis?.start(); ScrollTrigger.refresh();
    const to = location.hash.length > 1 && $(location.hash);
    if (to && lenis) lenis.scrollTo(to, { immediate: true, force: true });
    return;
  }
  const letters = $$('.name .ch');
  gsap.set(letters, { yPercent: 105 });

  const count = { v: 0 };
  const draw = () => { num.textContent = Math.round(count.v); num.style.fontStretch = `${62 + count.v * 0.5}%`; };
  gsap.to(count, { v: 88, duration: 1, ease: 'power2.inOut', onUpdate: draw });
  await Promise.all([wait(1000), Promise.race([window.markReady || wait(0), wait(6000)])]);
  gsap.timeline()
    .to(count, { v: 100, duration: 0.35, overwrite: true, onUpdate: draw })
    .to(num, { yPercent: 120, duration: 0.6, ease: 'expo.in' }, '+=.05')
    .to('.loader i', { yPercent: -101, duration: 0.95, ease: 'expo.inOut', stagger: 0.06 }, '-=.3')
    .add(() => { window.introDone = true; window.dispatchEvent(new Event('intro')); }, '-=.75')
    .to(letters, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.045 }, '-=.6')
    .add(() => { loader.remove(); lenis?.start(); ScrollTrigger.refresh(); }, '<.35');
  if (location.hash && $(location.hash) && location.hash !== '#top') setTimeout(() => lenis?.scrollTo(location.hash, { duration: 1.6 }), 2600);
}
let markDone; window.markReady = new Promise((r) => { markDone = r; }); window.markDone = () => markDone();
start();
