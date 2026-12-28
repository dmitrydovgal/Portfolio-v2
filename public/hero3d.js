// First screen. The name is real 3D type: the letters take their widths from the Stretch solver (core.js), so they
// still answer the cursor. With the scroll they fall apart into small copies of themselves, which build five
// figures: a phone, a crystal, a spark, a knot and a cursor. At last they become the walls of a funnel, and the camera flies through its throat to the statement. One world unit is one CSS pixel at z = 0.
const host = document.querySelector('#object'), hero = document.querySelector('.hero');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const NAME = 'DMITRYDOVGAL', WORLD = 'https://fonts.gstatic.com/s/archivo/v25/k3k6o8UDI-1M0wlSV9XAw6lQkqWY8Q';
const WIDTHS = [62, 100, 125], FILES = ['-EsJaRE-NWIDdgffTTtDRp8A', '82sJaRE-NWIDdgffTTtDRp8A', '8EsJaRE-NWIDdgffTTtDRp8A'];
const CAP = 0.686;                                               // height of a capital, em
const INK = '#f0f1fa', BLUE = '#3a42ff', DEEP = '#2329b8', SOFT = '#8d92ff', CORAL = '#ff7a52', NIGHT = '#3a3a58';

/* ---------- outlines: the same points at every width ---------- */
function contours(font, c, steps) {
  const g = font.glyphs[c], a = g.o.split(' '), k = 0.72 / font.resolution,   // TTFLoader enlarges outlines by 100 / 72
     all = [];
  let cur = null, i = 0, x = 0, y = 0;
  while (i < a.length) {
    const op = a[i++];
    if (op === 'm') { x = +a[i++] * k; y = +a[i++] * k; cur = [[x, y]]; all.push(cur); }
    else if (op === 'l') { x = +a[i++] * k; y = +a[i++] * k; cur.push([x, y]); }
    else if (op === 'q') {
      const X = +a[i++] * k, Y = +a[i++] * k, cx = +a[i++] * k, cy = +a[i++] * k;
      for (let s = 1; s <= steps; s++) { const t = s / steps, u = 1 - t; cur.push([u * u * x + 2 * u * t * cx + t * t * X, u * u * y + 2 * u * t * cy + t * t * Y]); }
      x = X; y = Y;
    }
  }
  return { list: all, advance: g.ha * k };
}
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function inside(p, x, y) {
  let on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
  return on;
}

async function init() {
  const THREE = await import('three');
  const [{ SVGLoader }, { TTFLoader }] = await Promise.all([import('three/addons/loaders/SVGLoader.js'), import('three/addons/loaders/TTFLoader.js')]);
  const fonts = await Promise.all(FILES.map((f) => new TTFLoader().loadAsync(`${WORLD}${f}.ttf`)));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  /* ---------- a letter: caps and walls over shared outline points ---------- */
  function glyph(c, steps) {
    const sets = fonts.map((f) => contours(f, c, steps));
    // Drop closing points that repeat the first one, in all widths alike; the largest outline comes first.
    // The same goes for doubled neighbours, which would break the triangulation.
    sets[1].list.forEach((p, n) => {
      const same = p.map((_, i) => sets.every((s) => { const l = s.list[n], a = l[i], b = l[(i + 1) % l.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3; }));
      sets.forEach((s) => { s.list[n] = s.list[n].filter((_, i) => !same[i]); });
    });
    const order = sets[1].list.map((p, n) => [Math.abs(area(p)), n]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    const turned = sets[1].list.map((p, n) => (area(p) > 0) !== (n === order[0]));   // outside runs one way, holes the other
    sets.forEach((s) => { s.list = order.map((n) => (turned[n] ? [...s.list[n]].reverse() : s.list[n])); });
    const pts = sets.map((s) => s.list.flat()), n = pts[1].length;
    const v2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
    const faces = THREE.ShapeUtils.triangulateShape(v2(sets[1].list[0]), sets[1].list.slice(1).map(v2));
    const ref = [], end = [], index = [];                          // vertex -> outline point, front (1) or back (0)
    for (const e of [1, 0]) for (let i = 0; i < n; i++) { ref.push(i); end.push(e); }
    for (const [a, b, d] of faces) index.push(a, b, d);
    for (const [a, b, d] of faces) index.push(n + a, n + d, n + b);
    const caps = index.length;
    let start = 0;
    for (const p of sets[1].list) {
      for (let i = 0; i < p.length; i++) { const a = start + i, b = start + ((i + 1) % p.length), k = ref.length; ref.push(a, b, b, a); end.push(0, 0, 1, 1); index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      start += p.length;
    }
    return { sets, pts, n, ref, end, index, caps, adv: sets.map((s) => s.advance) };
  }
  function geometry(g) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.ref.length * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.ref.length * 3), 3));
    geo.setIndex(g.index); geo.addGroup(0, g.caps, 0); geo.addGroup(g.caps, g.index.length - g.caps, 1);
    return geo;
  }
  // Centred on the advance width and on the cap height; depth runs from -0.5 to 0.5.
  function shape(geo, g, w) {
    const k = w < 100 ? 0 : 1, t = w < 100 ? (w - 62) / 38 : (w - 100) / 25, A = g.pts[k], B = g.pts[k + 1], half = mix(g.adv[k], g.adv[k + 1], t) / 2;
    const p = geo.attributes.position.array, m = geo.attributes.normal.array;
    for (let i = 0; i < g.ref.length; i++) { const r = g.ref[i]; p[i * 3] = mix(A[r][0], B[r][0], t) - half; p[i * 3 + 1] = mix(A[r][1], B[r][1], t) - CAP / 2; p[i * 3 + 2] = g.end[i] - 0.5; }
    for (let i = 0; i < g.n * 2; i++) m[i * 3 + 2] = i < g.n ? 1 : -1;
    for (let i = g.n * 2; i < g.ref.length; i += 4) {
      const dx = p[i * 3 + 3] - p[i * 3], dy = p[i * 3 + 4] - p[i * 3 + 1], l = Math.hypot(dx, dy) || 1;
      for (let j = i; j < i + 4; j++) { m[j * 3] = dy / l; m[j * 3 + 1] = -dx / l; m[j * 3 + 2] = 0; }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  }

  /* ---------- scene ---------- */
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.2;
  const studio = new THREE.Scene(); studio.background = new THREE.Color('#0c0c22');
  const lamp = (color, power, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  lamp('#ffffff', 9, 7, 1.6, 0, 6, 3); lamp('#dfe2ff', 6, 1, 7, -6, 1, 3); lamp('#7d86ff', 7, 1.6, 7, 6, -1, 2); lamp('#ff9d7a', 5, 5, 1, 2, -6, 2); lamp('#ffffff', 2.5, 3, 3, 2, 3, 7);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 10, 9000), world = new THREE.Group();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.03).texture; scene.environmentIntensity = 0.55;
  scene.fog = new THREE.Fog('#0b0b12', 1000, 4000);
  const key = new THREE.DirectionalLight('#ffffff', 2.5); key.position.set(-0.45, 0.7, 1); scene.add(key, world);

  const letters = [], big = new THREE.Group(); world.add(big);
  const face = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.55, emissive: INK, emissiveIntensity: 0.16 }), wall = new THREE.MeshStandardMaterial({ color: BLUE, roughness: 0.3, metalness: 0.1 });
  const large = {}, small = {};
  for (const c of new Set(NAME)) { large[c] = glyph(c, 9); small[c] = glyph(c, 2); }
  [...NAME].forEach((c, i) => { const mesh = new THREE.Mesh(geometry(large[c]), [face, wall]); mesh.frustumCulled = false; big.add(mesh); letters.push({ c, i, mesh, w: 0, x: 0, y: 0, em: 1 }); });

  /* ---------- small letters, one instanced mesh per letter of the name ---------- */
  const phone = innerWidth <= 760, N = phone ? 1128 : 1800, unit = [];
  const tiny = [new THREE.MeshStandardMaterial({ roughness: 0.5 }), new THREE.MeshStandardMaterial({ roughness: 0.35, color: '#7f86ff' })];
  // Letters of the ground colour take no light at all, so they dissolve in the dark without glints.
  tiny.forEach((m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(vec3(11., 11., 18.) / 255., gl_FragColor.rgb, smoothstep(.0065, .09, max(vColor.r, max(vColor.g, vColor.b))));'); }; });
  const swarms = [...NAME].map((c) => {
    const geo = geometry(small[c]); shape(geo, small[c], 92);
    geo.scale(1 / CAP, 1 / CAP, 0.34);                            // capital = 1 unit high
    const m = new THREE.InstancedMesh(geo, tiny, N / 12); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, new THREE.Color()); world.add(m); return m;
  });
  for (let i = 0; i < N; i++) unit.push({ r: [hash(i), hash(i + 0.31), hash(i + 0.67)], axis: V(hash(i + 1.1) - 0.5, hash(i + 2.2) - 0.5, hash(i + 3.3) - 0.5).normalize() });

  /* ---------- figures: position, direction, size, colour of every small letter ---------- */
  const Z = V(0, 0, 1), col = (h) => new THREE.Color(h);
  let W = 1, H = 1, S = 1, figures = [], centre = V(), source = [];
  const facing = (n) => { const q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = Math.abs(n.y) > 0.95 ? V(0, 0, -1) : V(0, 1, 0), x = up.clone().cross(n).normalize(); m.makeBasis(x, n.clone().cross(x), n); return q.setFromRotationMatrix(m); };
  // What is left over floats around the figure as dust.
  function fill(list) {
    for (let i = list.length; i < N; i++) { const r = unit[i].r, a = r[0] * 6.283, d = S * (0.75 + r[1] * 1.5); list.push({ p: V(Math.cos(a) * d, (r[2] - 0.5) * S * 1.7, Math.sin(a) * d * 0.9 - S * 0.2), q: new THREE.Quaternion().setFromAxisAngle(unit[i].axis, r[1] * 6), s: S * (0.008 + r[2] * 0.014), c: col(r[0] < 0.3 ? BLUE : NIGHT) }); }
    return list.slice(0, N);
  }
  function makePhone() {
    const cols = phone ? 15 : 20, rows = cols * 2 + 1, w = S * 0.5, cell = w / cols, h = cell * rows, d = cell * 2.2, out = [], s = cell * 0.98;
    const put = (x, y, z, n, c, k = 1) => out.push({ p: V(x, y, z), q: facing(n), s: s * k, c: col(c) });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1), v = r / (rows - 1), edge = !r || !c || r === rows - 1 || c === cols - 1;
      if ((r === 0 || r === rows - 1) && (c === 0 || c === cols - 1)) continue;
      let k = NIGHT;
      if (edge) k = BLUE;
      else if (v < 0.07) k = u > 0.34 && u < 0.66 ? BLUE : NIGHT;
      else if (v > 0.12 && v < 0.38 && u > 0.1 && u < 0.9) k = v > 0.29 && u < 0.5 ? INK : SOFT;
      else if (v > 0.43 && v < 0.5 && u > 0.1 && u < 0.9) k = Math.floor(u * 9) % 3 === 2 ? NIGHT : CORAL;
      else if (v > 0.55 && v < 0.87 && u > 0.1 && u < 0.9) { const line = Math.floor((v - 0.55) / 0.11), f = ((v - 0.55) / 0.11) % 1; if (f < 0.62) k = u < 0.22 ? CORAL : u > 0.28 && u < 0.62 + 0.24 * hash(line + 5) ? INK : NIGHT; }
      else if (v > 0.91 && u > 0.34 && u < 0.66) k = INK;
      put((c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, d / 2, V(0, 0, 1), k);
    }
    for (let r = 1; r < rows - 1; r++) for (const z of [-0.5, 0.5]) for (const x of [-1, 1]) put(x * (w / 2 + cell * 0.1), ((rows - 1) / 2 - r) * cell, z * cell, V(x, 0, 0), BLUE);
    for (let c = 1; c < cols - 1; c++) for (const z of [-0.5, 0.5]) for (const y of [-1, 1]) put((c - (cols - 1) / 2) * cell, y * (h / 2 + cell * 0.1), z * cell, V(0, y, 0), BLUE);
    for (let r = 1; r < rows && out.length < N * 0.94; r += 2) for (let c = 1; c < cols && out.length < N * 0.94; c += 2) put((c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, -d / 2, V(0, 0, -1), DEEP, 1.9);
    return fill(out);
  }
  function makeCrystal() {
    const rows = phone ? 14 : 19, R = S * 0.4, T = S * 0.56, out = [];
    const ring = [0, 1, 2, 3].map((i) => V(Math.cos((i * Math.PI) / 2) * R, 0, Math.sin((i * Math.PI) / 2) * R));
    for (const y of [1, -1]) for (let f = 0; f < 4; f++) {
      const a = V(0, y * T, 0), b = ring[f], c = ring[(f + 1) % 4], n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      if (n.dot(b) < 0) n.negate();
      const q = facing(n), size = (T / rows) * 1.18;
      for (let r = 1; r <= rows; r++) for (let k = 0; k < r; k++) {
        const v = (r - 0.35) / rows, u = r === 1 ? 0.5 : (k + 0.5) / r, p = a.clone().lerp(b.clone().lerp(c, u), v);
        const rim = k === 0 || k === r - 1 || r === rows;
        out.push({ p, q, s: size, c: col(rim ? INK : y > 0 ? (f % 2 ? SOFT : BLUE) : f % 2 ? BLUE : DEEP) });
      }
    }
    return fill(out);
  }
  function makeCursor() {
    const P = [[0, 0], [0, -17], [3.9, -13.4], [6.6, -19.6], [9.7, -18.3], [7.1, -12.2], [12.2, -12.2]].map(([x, y]) => [(x - 5.4) * S * 0.05, (y + 9.8) * S * 0.05]), out = [];
    const cell = S * (phone ? 0.0245 : 0.0198), deep = cell * 5, s = cell * 1.02;
    for (const z of [1, -1]) for (let y = S * 0.5; y > -S * 0.52; y -= z > 0 ? cell : cell * 2) for (let x = -S * 0.3; x < S * 0.36; x += z > 0 ? cell : cell * 2) if (inside(P, x, y)) out.push({ p: V(x, y, (z * deep) / 2), q: facing(V(0, 0, z)), s: z > 0 ? s : s * 1.9, c: col(z > 0 ? INK : DEEP) });
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), n = V(-dy / l, dx / l, 0), m = Math.max(1, Math.round(l / cell));
      if (inside(P, (a[0] + b[0]) / 2 + n.x, (a[1] + b[1]) / 2 + n.y)) n.negate();
      const q = facing(n);
      for (let k = 0; k < m; k++) for (let z = -2; z <= 2; z++) out.push({ p: V(a[0] + (dx * (k + 0.5)) / m, a[1] + (dy * (k + 0.5)) / m, z * cell), q, s, c: col(Math.abs(z) === 2 ? SOFT : BLUE) });
    });
    return fill(out);
  }
  // Largest letter size at which a figure still fits into the number of letters.
  const fit = (make, cell) => { let out = make(cell); for (let i = 0; i < 6 && out.length > N * 0.94; i++) out = make(cell *= Math.max(1.012, Math.sqrt(out.length / (N * 0.94)))); return fill(out); };
  // Four-pointed spark with a puffed surface, and a small one beside it.
  function makeSpark() {
    const K = 0.6;
    return fit((cell) => {
      const out = [];
      for (const [cx, cy, R, D, tone] of [[-S * 0.05, -S * 0.04, S * (phone ? 0.45 : 0.54), S * 0.2, 0], [S * (phone ? 0.27 : 0.31), S * 0.33, S * (phone ? 0.17 : 0.2), S * 0.08, 1]]) for (const side of [1, -1]) {
        const step = side > 0 ? cell : cell * 1.7, m = Math.ceil(R / step);
        for (let r = m; r >= -m; r--) for (let c = -m; c <= m; c++) {
          const x = c * step, y = r * step, ax = Math.abs(x) / R, ay = Math.abs(y) / R, f = ax ** K + ay ** K;
          if (f > 0.99) continue;
          const lift = (1 - f) ** 0.75, n = V(Math.sign(x) * Math.min(1.1, 0.5 * (ax + 0.06) ** (K - 1)) * (ax > 0.01), Math.sign(y) * Math.min(1.1, 0.5 * (ay + 0.06) ** (K - 1)) * (ay > 0.01), 1.5 * side).normalize();
          const k = side < 0 ? DEEP : tone ? CORAL : f < 0.5 ? INK : f < 0.76 ? SOFT : BLUE;
          out.push({ p: V(cx + x, cy + y, side * (lift * D + cell * 0.3)), q: facing(n), s: step * 1.02, c: col(k) });
        }
      }
      return out;
    }, S * 0.012);
  }
  // Torus knot: lines of letters run along the tube.
  function makeKnot() {
    const R = S * 0.27, r = S * 0.075, M = 600, P = [];
    for (let i = 0; i < M; i++) { const u = (i / M) * Math.PI * 2, k = 1 + 0.42 * Math.cos(3 * u); P.push(V(Math.cos(2 * u) * R * k, Math.sin(2 * u) * R * k, Math.sin(3 * u) * R * 0.62)); }
    const len = [0]; for (let i = 1; i <= M; i++) len.push(len[i - 1] + P[i % M].distanceTo(P[i - 1]));
    return fit((cell) => {
      const out = [], n = Math.round(len[M] / (cell * 0.86)), m = Math.round((Math.PI * 2 * r) / cell);
      for (let a = 0; a < m; a++) { let j = 0; for (let i = 0; i < n; i++) {
        const want = (len[M] * i) / n; while (len[j + 1] < want) j++;
        const f = (want - len[j]) / (len[j + 1] - len[j]), c = P[j % M].clone().lerp(P[(j + 1) % M], f), x = P[(j + 1) % M].clone().sub(P[(j + M - 1) % M]).normalize();
        const e1 = V(0, 0, 1).addScaledVector(x, -x.z).normalize(), e2 = x.clone().cross(e1), g = (a / m) * Math.PI * 2, o = e1.multiplyScalar(Math.cos(g)).addScaledVector(e2, Math.sin(g));
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, o.clone().cross(x), o));
        const band = (a / m) * 6 | 0;
        out.push({ p: c.addScaledVector(o, r), q, s: cell * 0.98, c: col([INK, BLUE, SOFT, DEEP, BLUE, CORAL][band]) });
      } }
      return out;
    }, S * 0.026);
  }
  // Funnel around the line of sight: wide at the viewer, it narrows and twists towards a round throat, where the
  // letters get small and go out. z counts from the throat.
  let lead = 0, long = 0, throat = 1;
  function makeFunnel() {
    const lanes = phone ? 24 : 30, rings = N / lanes, M = 240, TAU = Math.PI * 2;
    throat = Math.sqrt(W * H) * 0.13;
    const wide = (z, L) => clamp(z / L) ** 1.9, axes = (z, L) => { const g = wide(z, L); return [mix(throat, W * 0.78, g), mix(throat, H * 0.78, g)]; };
    const size = (z, L) => { const [a, b] = axes(z, L); return ((Math.PI * (a + b)) / lanes) * 0.86; };
    // Rings stand as far apart as their letters are wide; the length is found so that all of them fit.
    const lay = (L) => { const zs = [0]; while (zs.length < rings + 1) zs.push(zs.at(-1) + size(zs.at(-1), L) * 0.98); return zs; };
    let lo = far * 0.5, hi = far * 12;
    for (let k = 0; k < 40; k++) { const L = (lo + hi) / 2; if (lay(L)[rings] > L) lo = L; else hi = L; }
    const L = lo, zs = lay(L);
    lead = far * 0.88; long = lead + L - far * 0.25;
    // Even places along the ellipse of every ring, turned further the deeper it lies
    const place = zs.map((z) => {
      const [a, b] = axes(z, L), arc = [0], at = (k) => [Math.cos((k / M) * TAU) * a, Math.sin((k / M) * TAU) * b], turnBy = 0.3 * (1 - clamp(z / L)) ** 2;
      for (let k = 1; k <= M; k++) { const p = at(k - 1), q = at(k); arc.push(arc[k - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
      return (f) => { const want = ((((f + turnBy) % 1) + 1) % 1) * arc[M]; let k = 0; while (k < M - 1 && arc[k + 1] < want) k++; const [x, y] = at(k + (want - arc[k]) / (arc[k + 1] - arc[k])); return V(x, y, z); };
    });
    const out = [], ground = col('#0b0b12');
    for (let l = 0; l < lanes; l++) {
      const f = (l + 0.5) / lanes, way = place[rings](f).x < 0 ? -1 : 1, tone = col([INK, BLUE, SOFT, BLUE, INK, DEEP, SOFT, BLUE, CORAL, DEEP][l % 10]);
      for (let r = 0; r < rings; r++) {
        const k = (r + l * 5) % rings, ring = way > 0 ? k : rings - 1 - k, p = place[ring](f), ax = place[ring + 1](f).sub(p).normalize().multiplyScalar(way);
        const n = V(-p.x, -p.y, 0).normalize(); n.addScaledVector(ax, -n.dot(ax)).normalize();
        const light = smooth(0, 0.42, ring / rings), c = tone.clone().lerp(col(DEEP), (1 - light) * 0.8).lerp(ground, (1 - light) ** 1.6);
        out.push({ p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, n.clone().cross(ax), n)), s: size(zs[ring], L) * mix(0.3, 1, smooth(0, 0.3, ring / rings)), c });
      }
    }
    return out;
  }
  // Places inside the big letters, in shares of the letter's own size.
  const seeds = {};
  for (const c of new Set(NAME)) {
    const [outer, ...holes] = large[c].sets[1].list, adv = large[c].adv[1], ok = [];
    for (let k = 0; ok.length < 40 + N / 12 && k < 9000; k++) { const x = hash(k + 0.13) * adv, y = hash(k * 1.7 + 0.57) * CAP; if (inside(outer, x, y) && !holes.some((h) => inside(h, x, y))) ok.push([x / adv - 0.5, y / CAP - 0.5]); }
    seeds[c] = ok;
  }

  /* ---------- the logo: only over the name, it leaves with the first scroll ---------- */
  const d = document.querySelector('#mark path').getAttribute('d');
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`);
  let geo = new THREE.ExtrudeGeometry(svg.paths.flatMap((p) => SVGLoader.createShapes(p)), { depth: 5, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.45, bevelOffset: -0.3, bevelSegments: 6, curveSegments: 32 });
  geo.center(); geo.rotateX(Math.PI); geo.scale(1 / 28, 1 / 28, 1 / 28);
  const mark = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: BLUE, metalness: 0.1, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8 }));
  world.add(mark);

  /* ---------- layout ---------- */
  const rows = [...document.querySelectorAll('.name .stretch')];
  let far = 1000, spots = [];
  function place() {
    W = host.clientWidth; H = host.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(W, H, false);
    far = H / 2 / Math.tan((camera.fov * Math.PI) / 360); camera.aspect = W / H; camera.position.z = far; camera.near = far / 40; camera.far = far * 8; camera.updateProjectionMatrix();
    scene.fog.near = far * 1.05; scene.fog.far = far * 2.4;
    const slim = W <= 760; S = slim ? Math.min(W * 1.02, H * 0.58) : Math.min(H * 0.8, W * 0.5);
    centre.set(slim ? 0 : W * 0.2, slim ? H * 0.08 : 0, 0);
    figures = [null, makePhone(), makeCrystal(), makeSpark(), makeKnot(), makeCursor(), makeFunnel()];
  }
  function solve() {                                               // widths of the big letters, from the solver behind the hidden heading
    let i = 0;
    const box = host.getBoundingClientRect();                      // read every time: the lines move when the font arrives
    spots = rows.map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - box.left - W / 2, y: H / 2 - (r.top - box.top + r.height / 2) }; });
    rows.forEach((el, r) => {
      const line = lines.find((l) => l.el === el); let x = spots[r].x;
      if (!line?.now) return;
      line.now.forEach(([w, px]) => { const o = letters[i++]; o.x = x + px / 2; o.y = spots[r].y; o.em = line.size; o.px = px; if (Math.abs(o.w - w) > 0.08) { o.w = w; shape(o.mesh.geometry, large[o.c], w); } x += px; });
    });
  }

  host.append(renderer.domElement);
  place();
  let resize = 0; addEventListener('resize', () => { clearTimeout(resize); resize = setTimeout(place, 180); });

  /* ---------- frame ---------- */
  const caps = [...document.querySelectorAll('.figure-cap')];
  const pa = V(), pb = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qt = new THREE.Quaternion(), sc = V(), mat = new THREE.Matrix4(), tint = new THREE.Color(), eul = new THREE.Euler(), WHITE = col(INK);
  const F = 5, turn = Array.from({ length: F + 2 }, () => new THREE.Quaternion()), off = turn.map(() => V());
  const stage = document.querySelector('.hero-in');
  let flight = -1, mx = 0, my = 0, tx = 0, ty = 0, t0 = 0, visible = true, shown = -1, pos = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  addEventListener('intro', () => { t0 = performance.now(); });
  if (window.introDone) t0 = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  function frame(now) {
    if (!t0) return;
    // Scroll in screens: every figure takes 1.15, the flight through the funnel (w) the last 2.6. See also .hero.deep in style.css.
    const s = Math.max(0, scrollY - hero.offsetTop) / stage.offsetHeight, q = Math.min(s / 1.15, F + 0.35), w = clamp((s - 1.15 * (F + 0.35)) / 2.6);
    const tr = smooth(0.04, 0.97, w), end = -long * (1 - tr);      // the wall with the grid, in depth; the throat stands before it by `lead`
    if (w !== flight) {
      flight = w; window.heroFlight = w;
      // For the grid in main.js: how large the throat looks, px, and how far the wall still is, in doublings.
      const gap = far - end - lead; window.heroThroat = w < 1 && gap > 1 ? (throat * far) / gap : 1e5; window.heroZoom = Math.log2(far / (far - end));
    }
    if (!visible || window.reelOpen) return;                       // the showreel covers the screen, see reel.js
    const t = now / 1000, k = w > 0 ? F : Math.min(F - 1, Math.floor(q)), m = w > 0 ? clamp((w - 0.01) / 0.4) : clamp((q - k - 0.04) / 0.62), first = k === 0 ? m : 1;   // first: how far the name has come apart
    pos = k + m;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    const calmer = 1 - smooth(0, 0.35, w) * 0.85;
    world.rotation.set(my * 0.07 * calmer, mx * 0.07 * calmer, 0); scene.fog.far = far * mix(2.4, 3.8, smooth(0, 0.3, w));

    // name
    big.visible = first < 0.5;
    if (big.visible) {
      solve();
      const life = 1 - first;
      letters.forEach((o, i) => {
        const up = clamp((now - t0 - i * 55) / 1300), rise = 1 - (1 - up) ** 4, go = smooth(i * 0.014, 0.2 + i * 0.014, first), wave = Math.sin(t * 0.9 - i * 0.62);
        o.mesh.position.set(o.x, o.y - (1 - rise) * o.em * 0.9, (wave * 0.04 - 0.14) * o.em * life + go * o.em * 0.7);
        o.mesh.rotation.set((1 - rise) * -1.5 + go * (hash(i) - 0.5) * 2.4, wave * 0.07 * life + go * (hash(i + 9) - 0.5) * 2.6, go * (hash(i + 4) - 0.5) * 1.2);
        const s = o.em * (1 - go) * Math.min(1, up * 5); o.mesh.scale.set(s || 0.001, s || 0.001, o.em * 0.2 * (1 - go) || 0.001);
      });
    }

    // live turn and place of every figure
    const near = (f) => pos - f;
    turn[1].setFromEuler(eul.set(0.08 + Math.sin(t * 0.7) * 0.03, -0.55 + near(1) * 0.5 + Math.sin(t * 0.5) * 0.09, 0.09));
    turn[2].setFromEuler(eul.set(0.22, t * 0.35 + near(2) * 1.6, 0.1));
    turn[3].setFromEuler(eul.set(0.06 + Math.sin(t * 0.6) * 0.06, -0.3 + near(3) * 0.9 + Math.sin(t * 0.5) * 0.28, 0.06));
    turn[4].setFromEuler(eul.set(-0.35 + Math.sin(t * 0.4) * 0.12, 0.25 + near(4) * 1.1 + Math.sin(t * 0.3) * 0.3, t * 0.12));
    turn[5].setFromEuler(eul.set(0.1 + Math.sin(t * 0.6) * 0.05, 0.5 + near(5) * 0.6 + Math.sin(t * 0.45) * 0.12, 0.1));
    const click = smooth(F + 0.02, F + 0.14, q) * (1 - smooth(F + 0.14, F + 0.26, q));
    for (let f = 1; f <= F; f++) off[f].copy(centre).setY(centre.y + Math.sin(t * 0.8 + f) * S * 0.012);
    off[F].z -= click * S * 0.35;
    turn[F + 1].setFromEuler(eul.set(0, 0, (1 - tr) * 1.1)); off[F + 1].set(0, 0, end + lead);

    // small letters
    const on = first > 0.002 && w < 1;
    swarms.forEach((s) => { s.visible = on; });
    if (on) {
      const A = figures[k], B = figures[k + 1];
      for (let i = 0; i < N; i++) {
        const c = i % 12, n = (i / 12) | 0, u0 = unit[i], b = B[i], late = (k === 0 ? c / 12 * 0.5 + u0.r[0] * 0.5 : u0.r[0] * 0.45 + clamp(0.5 - A[i].p.y / S) * 0.55) * 0.42;
        const u = clamp((m - late) / 0.58), e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2, arch = Math.sin(e * Math.PI);
        let sa, ca;
        if (k === 0) {
          const o = letters[c], g = seeds[o.c][n % seeds[o.c].length], grow = smooth(0, 0.06, first - c * 0.008);
          pa.set(o.x + g[0] * o.px, o.y + g[1] * o.em * CAP, (u0.r[1] - 0.5) * o.em * 0.2); qa.identity(); sa = o.em * 0.1 * grow; ca = WHITE;
        } else { const a = A[i]; pa.copy(a.p).applyQuaternion(turn[k]).add(off[k]); qa.copy(turn[k]).multiply(a.q); sa = a.s; ca = a.c; }
        pb.copy(b.p).applyQuaternion(turn[k + 1]).add(off[k + 1]); qb.copy(turn[k + 1]).multiply(b.q);
        pa.lerp(pb, e); qa.slerp(qb, e);
        if (arch > 0.001) {                                        // on the way: a loose cloud that swings towards the viewer
          const w = arch * S * 0.34; pa.x += (u0.r[0] - 0.5) * w * 2.4; pa.y += (u0.r[1] - 0.5) * w * 1.9; pa.z += (u0.r[2] - 0.25) * w * 2.2;
          qa.multiply(qt.setFromAxisAngle(u0.axis, arch * 3.2));
        }
        const s = mix(sa, b.s, e) * (1 + arch * 0.5);
        mat.compose(pa, qa, sc.set(s, s, s)); swarms[c].setMatrixAt(n, mat); swarms[c].setColorAt(n, tint.lerpColors(ca, b.c, e));
      }
      swarms.forEach((s) => { s.instanceMatrix.needsUpdate = s.instanceColor.needsUpdate = true; });
    }

    // logo: spins away towards the viewer's side while the name comes apart
    const gone = smooth(0.02, 0.3, first);
    mark.visible = gone < 1;
    if (mark.visible) {
      const slim = W <= 760, base = slim ? Math.min(W * 0.52, H * 0.22) : Math.min(W * 0.17, H * 0.34), show = 1 - (1 - clamp((now - t0) / 2000)) ** 5;
      mark.position.set(slim ? 0 : W * 0.235, (slim ? H * 0.2 : H * 0.075) + Math.sin(t * 0.9) * S * 0.012 + gone * H * 0.12, base * 0.55);
      mark.scale.setScalar(Math.max(0.001, base * show * (1 - gone)));
      mark.rotation.set(0.2 + my * 0.45 + Math.sin(t * 0.6) * 0.1, -0.35 + Math.sin(t * 0.45) * 0.45 + mx * 0.7 + (1 - show) * -5 + gone * 4, 0);
    }

    // captions
    const cap = q < 0.45 || w > 0.02 ? 0 : clamp(Math.floor(q - 0.35) + 1, 1, F);
    if (cap !== shown) { shown = cap; caps.forEach((el, i) => el.classList.toggle('on', i === cap - 1)); }
    renderer.render(scene, camera);
  }
  solve(); await renderer.compileAsync(scene, camera);
  performance.mark('hero-ready');
  lines.forEach((l) => { if (rows.includes(l.el)) l.ghost = true; });
  hero.classList.add('gl'); window.markDone?.();
  renderer.setAnimationLoop(frame);
}

if (calm || !hero.classList.contains('deep')) { host.classList.add('flat'); window.markDone?.(); }
else init().catch((e) => { console.warn('3D hero unavailable:', e); hero.classList.remove('deep', 'gl'); host.classList.add('flat'); window.markDone?.(); window.ScrollTrigger?.refresh(); });
