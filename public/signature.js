// The scenes made for one case each: Aurelia (flight, floors, evening), Ledger (board) and FreeBlock (blocks).
// Same contract as the scenes in gallery.js, which picks them up: draw(p, enter, time).
const cover = (w, h, W, H) => Math.max(W / w, H / h);

/* ---------- A film that the scroll plays in both directions ---------- */
function scrubber(room, v) {
  let ready = false, want = 0, now = 0, asked = false;
  const load = async () => {
    if (asked) return; asked = true;
    const src = innerWidth > 900 ? v.dataset.src : v.dataset.small;
    // The whole film in memory: seeking never waits for the network.
    try { v.src = URL.createObjectURL(await (await fetch(src)).blob()); } catch { v.src = src; }
    v.load();
    v.addEventListener('loadeddata', async () => { try { await v.play(); v.pause(); } catch { /* a paused film can be seeked too */ } ready = true; }, { once: true });
  };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '250% 0px' }).observe(room);
  return (t) => {
    want = t * ((v.duration || 1) - 0.05); now += (want - now) * 0.16;
    if (ready && !v.seeking && Math.abs(v.currentTime - now) > 0.012) v.currentTime = now;
  };
}

/* ---------- Blocks of the FreeBlock site, drawn live ---------- */
const blocksFilm = { film: null, asked: null, canvas: null };
function loadBlocks() {
  return blocksFilm.asked ||= (async () => {
    const lite = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 640;
    const canvas = blocksFilm.canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const { createFilm } = await import('./freeblock-film.js');
    const film = await createFilm(canvas, {
      lite, band: [0.12, 0.7],
      shapes: ['bird', 'birdX', 'cube', 'tunnel', 'n88', 'n51', 'n137', 'n8', 's0', 's1'], later: ['s2', 's9', 's10', 's11', 'orb', 'flock', 'stairs', 'chain'],
    });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); blocksFilm.film = null; canvas.remove(); });
    return blocksFilm.film = film;
  })().catch((e) => { console.warn('The 3D scene is off:', e); blocksFilm.canvas?.remove(); });
}

const signature = {
  // One take: from the river to the sofa.
  flight(room) {
    const v = $('video', room), seek = scrubber(room, v), marks = JSON.parse(room.dataset.marks), say = captions(room, marks.map((m) => m[1]));
    return (p, enter) => {
      const t = ease((enter * 0.55 + part(p, 0, 0.1) * 0.6) / 1.1), q = part(p, 0.03, 0.97);
      v.style.transform = `translateY(${(1 - t) * 12}vh) rotateX(${(1 - t) * 46}deg) scale(${lerp(0.62, 1, t)})`;
      v.style.borderRadius = `${(1 - t) * 40}px`;
      seek(q);
      let n = -1; marks.forEach((m, i) => { if (q >= m[0]) n = i; });
      say(enter > 0.9 && p > 0.02 ? n : -1);
    };
  },

  // The lit floor climbs the tower; a cursor over the tower chooses a floor itself.
  floors(room) {
    const box = $('.tower', room), img = $('.tower img', room), beam = $('.beam', room), num = $('.num', room), pics = $$('.peek img', room), names = $$('.type', room);
    const list = JSON.parse(room.dataset.floors), iw = +img.getAttribute('width'), ih = +img.getAttribute('height');
    const digits = document.createElement('span'); num.append(digits);
    let y = 0, now = -1, hover = -1, still = 0;
    const show = (i) => {
      if (i === now) return; now = i; const f = list[i]; digits.textContent = f.n;
      pics.forEach((im) => im.classList.toggle('on', im.dataset.of.split(' ').includes(String(f.n))));
      names.forEach((el) => el.classList.toggle('on', f.n >= +el.dataset.from && f.n <= +el.dataset.to));
      digits.animate([{ transform: 'translateY(38%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    return (p, enter) => {
      const W = room.clientWidth, H = innerHeight, k = cover(iw, ih, W, H), z = lerp(1.12, 1, ease(enter * 0.5 + p * 0.5));
      box.style.width = `${iw * k}px`; box.style.height = `${ih * k}px`; box.style.transform = `translate(-50%,-50%) scale(${z})`;
      if (mouse && pointer.t !== still) {
        still = pointer.t; const r = img.getBoundingClientRect(), x = (pointer.x - r.left) / r.width, v = (pointer.y - r.top) / r.height;
        hover = x > 0.4 && x < 0.6 ? list.findIndex((f) => v <= f.y1 && v > f.y0) : -1;
      }
      const at = hover >= 0 && performance.now() - pointer.t < 2500 ? hover : clamp(Math.floor(part(p, 0.06, 0.95) * list.length), 0, list.length - 1), f = list[at];
      y = y ? y + (f.y0 - y) * 0.16 : f.y0;
      beam.style.top = `${y * 100}%`; beam.style.height = `${(f.y1 - f.y0) * 100}%`;
      room.style.setProperty('--lit', inOut(part(enter, 0.6, 1)).toFixed(3));
      show(at);
    };
  },

  // The same view from golden hour to night.
  evening(room) {
    const pics = $$('.sky img', room), n = pics.length, say = captions(room, JSON.parse(room.dataset.words)), sky = $('.sky', room), sun = $('.dial i', room);
    return (p, enter) => {
      const t = part(p, 0.08, 0.92), at = t * (n - 1), q = ease(enter);
      pics.forEach((im, i) => { im.style.opacity = i ? inOut(at - i + 1).toFixed(3) : 1; });
      sky.style.transform = `scale(${lerp(0.7, 1, q) + t * 0.07})`; sky.style.borderRadius = `${(1 - q) * 48}px`;
      sun.style.transform = `rotate(${lerp(-72, 72, t)}deg)`;
      say(enter > 0.9 ? Math.min(2, Math.floor(t * 3)) : -1);
    };
  },

  // The overview flies together from its real panels; then the cursor switches the theme and the night spreads from the switch.
  board(room) {
    const pin = $('.pin', room), day = $('.sheet-day', room), night = $('.night', room), dark = $('.sheet-night', room), spot = $('.spot', room), cur = $('.cursor', room);
    const bits = $$('img', day).map((el) => ({ el, x: +el.dataset.x, y: +el.dataset.y, w: +el.dataset.w, h: +el.dataset.h })), say = captions(room, JSON.parse(room.dataset.words));
    const BW = 1600, BH = 1506, SX = 182, SY = 1455;                                   // size of the screen, place of the switch
    return (p, enter, time) => {
      const W = pin.clientWidth, H = innerHeight, slim = W < 761;
      const fit = Math.min((W * (slim ? 1.9 : 0.94)) / BW, (H * 1.42) / BH), whole = Math.min((W * 0.92) / BW, (H * 0.9) / BH), close = Math.max(fit * 1.15, slim ? 1.15 : 1.5);
      const come = enter * 0.14 + part(p, 0, 0.36) * 0.86, go = inOut(part(p, 0.44, 0.6)), back = inOut(part(p, 0.74, 0.93)), k = inOut(part(p, 0.02, 0.36));
      // camera: x and y of the board that stay in the middle of the screen, and the zoom
      const x0 = slim ? 640 : BW / 2, y0 = Math.min(BH / 2, H / 2 / fit - 10);
      const cx = lerp(lerp(x0, SX + (W * (slim ? 0.12 : 0.2)) / close, go), BW / 2, back), cy = lerp(lerp(y0, SY - (H * 0.12) / close, go), BH / 2, back);
      const z = Math.exp(lerp(lerp(Math.log(fit), Math.log(close), go), Math.log(whole), back));
      const rx = lerp(46, 0, k) + 9 * Math.sin(back * Math.PI) + 5 * back, ry = lerp(-20, 0, k) - 12 * back + Math.sin(time * 0.5) * 1.6 * back, rz = lerp(20, 0, k) + 3 * back;
      const cam = `translate(${W / 2}px,${H / 2}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale3d(${z.toFixed(4)},${z.toFixed(4)},${z.toFixed(4)}) translate(${-cx.toFixed(1)}px,${-cy.toFixed(1)}px)`;
      day.style.transform = cam; dark.style.transform = cam;
      bits.forEach((b) => {
        const mx = b.x + b.w / 2, my = b.y + b.h / 2, late = (mx / BW) * 0.22 + (my / BH) * 0.42, t = part(come, late, late + 0.36), q = 1 - (1 - t) ** 4, r = 1 - q;
        b.el.style.opacity = Math.min(1, t * 5).toFixed(3);
        b.el.style.transform = r > 0.0005 ? `translate3d(${((mx - BW / 2) * 0.7 * r).toFixed(1)}px,${(((my - 500) * 0.35 + 160) * r).toFixed(1)}px,${(760 * r).toFixed(1)}px) rotateX(${(-58 * r).toFixed(2)}deg) rotateY(${((mx < BW / 2 ? -34 : 34) * r).toFixed(2)}deg)` : 'none';
      });
      // cursor and switch
      const c = spot.getBoundingClientRect(), o = pin.getBoundingClientRect(), tx = c.left - o.left, ty = c.top - o.top, near = inOut(part(p, 0.52, 0.645)), hit = 1 - Math.abs(part(p, 0.65, 0.675) * 2 - 1);
      cur.style.opacity = (part(p, 0.52, 0.55) * (1 - part(p, 0.75, 0.79))).toFixed(3);
      cur.style.transform = `translate(${tx + (1 - near) * W * 0.36}px,${ty + (1 - near) * H * -0.3 - Math.sin(near * Math.PI) * 40}px) scale(${1 - hit * 0.2})`;
      const w = part(p, 0.665, 0.85), R = inOut(w) * Math.hypot(W, H) * 1.05;
      night.style.visibility = w > 0 ? 'visible' : 'hidden'; night.style.clipPath = w >= 1 ? 'none' : `circle(${R.toFixed(1)}px at ${tx.toFixed(1)}px ${ty.toFixed(1)}px)`;
      day.style.visibility = w >= 1 ? 'hidden' : 'visible'; room.classList.toggle('dark', w > 0.45);
      const line = enter < 0.9 || p < 0.1 ? -1 : p < 0.46 ? 0 : p > 0.8 ? 1 : -1;
      say(line); room.classList.toggle('said', line >= 0);
    };
  },

  // One set of blocks: the scroll moves the camera and the shapes, the cursor pushes the blocks apart.
  blocks(room) {
    const pin = $('.pin', room), way = JSON.parse(room.dataset.way), say = captions(room, JSON.parse(room.dataset.words)), last = way.length - 1;
    let v = null, before = 0, sum = 0, frames = 0, tx = 0, ty = 0; const ptr = { x: 0, y: 0, push: 0 };
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); loadBlocks(); } }, { rootMargin: '200% 0px' }).observe(room);
    // A step is [from, to] or [from, to, leave, land]: the film jumps while the blocks are in the air.
    const place = (s) => {
      const i = Math.min(last - 1, Math.floor(s)), t = s - i, a = way[i], b = way[i + 1];
      if (b.length === 1) return lerp(a[0], b[0], t);
      const [to, leave, land] = b, d = t * (leave - a[0] + to - land);
      return d < leave - a[0] ? a[0] + d : land + d - (leave - a[0]);
    };
    return (p, enter, time) => {
      const steps = part(p, 0.02, 0.985) * last, i = Math.floor(steps), goal = Math.min(last, i + inOut(((steps % 1) - 0.12) / 0.76));
      const { film, canvas } = blocksFilm, dt = Math.min(0.1, time - before); before = time;
      say(enter > 0.75 ? Math.round(goal) : -1);
      const world = way[Math.round(goal)][0] < 3.5 || (way[Math.round(goal)][0] > 26 && way[Math.round(goal)][0] < 29.5) ? 'blue' : room.dataset.worlds.split(' ')[Math.round(goal)];
      if (pin.dataset.world !== world) pin.dataset.world = world;
      if (!film || enter <= 0) return;
      if (canvas.parentNode !== pin) { pin.prepend(canvas); v = null; }
      v = v === null ? goal : v + (goal - v) * (1 - Math.exp(-dt * 9));
      const r = pin.getBoundingClientRect();
      if (mouse && pointer.x > -1) { const x = ((pointer.x - r.left) / r.width) * 2 - 1, y = 1 - ((pointer.y - r.top) / r.height) * 2; ptr.push = Math.min(1, ptr.push + Math.hypot(x - tx, y - ty) * 1.5); tx = x; ty = y; }
      ptr.x += (tx - ptr.x) * (1 - Math.exp(-dt * 6)); ptr.y += (ty - ptr.y) * (1 - Math.exp(-dt * 6)); ptr.push *= Math.exp(-dt * 2.6);
      film.resize(pin.clientWidth, pin.clientHeight); film.draw(place(v), time, ptr);
      pin.classList.add('drawn');
      if (dt < 0.1) { sum += dt; if (++frames === 50) { if (sum / 50 > 1 / 40) film.cheaper(); sum = frames = 0; } }
    };
  },
};
