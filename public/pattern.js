// Thin grid behind the statement and the cases, drawn by one small fragment shader. It opens from the middle,
// can be flown into (twice as fine lines fade in as it grows) and bends a little around the cursor.
// line: opacity of the lines, glow: how much brighter they are at the cursor.
function pattern(room, { line = 0.13, glow = 0.3 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pattern'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return () => {};

  const FRAG = `precision highp float;
uniform vec2 r, m, k; uniform float p, q, u, h; uniform vec3 c;
float net(vec2 f, float cell) {
  vec2 d = abs(fract(f / cell + .5) - .5) * cell;                // distance to the nearest lines, px
  vec2 l = 1. - smoothstep(.5 * u, 1.15 * u, d);
  return max(l.x, l.y);
}
void main() {
  vec2 f = gl_FragCoord.xy, v = f - m;
  float near = exp(-dot(v, v) / (52000. * u * u));
  f -= v * near * .16;
  float z = fract(p), cell = 84. * u * exp2(z);
  vec2 g = f - r * .5;
  float a = max(net(g, cell), net(g, cell * .5) * z);
  float far = length((gl_FragCoord.xy - r * .5) / max(r.x, r.y));
  float hole = smoothstep(1.02, .45, length(gl_FragCoord.xy - r * .5) / (h * u));   // seen through the throat of the funnel
  a *= smoothstep(0., .3, q * 1.08 - far) * hole * (k.x + k.y * near);
  gl_FragColor = vec4(c * a, a);
}`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Pattern unavailable:', gl.getProgramInfoLog(prog)); return () => {}; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['r', 'm', 'k', 'p', 'q', 'u', 'h', 'c'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  room.prepend(canvas);
  const unit = Math.min(devicePixelRatio, 2), col = [1, 1, 1], cur = [-9999, -9999];
  const size = () => { canvas.width = room.clientWidth * unit; canvas.height = room.clientHeight * unit; gl.viewport(0, 0, canvas.width, canvas.height); };
  size(); new ResizeObserver(size).observe(room);
  let q = 0, last = 0, blank = true;

  // open: should the grid be there; way: how far it has been flown into; hex: colour; x, y: cursor inside the room;
  // hole: radius of the opening it is seen through, px
  return (open, way, hex, x, y, hole = 1e5) => {
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last); last = now;
    q += Math.sign(open - q) * Math.min(Math.abs(open - q), dt / 1.3);
    if (q <= 0) { if (!blank) { gl.clear(gl.COLOR_BUFFER_BIT); blank = true; } return; }
    blank = false;
    const n = parseInt(hex.slice(1), 16); [n >> 16, (n >> 8) & 255, n & 255].forEach((v, i) => { col[i] += (v / 255 - col[i]) * Math.min(1, dt * 4); });
    if (cur[0] < -5000 || x < -5000) { cur[0] = x; cur[1] = y; }
    cur[0] += (x - cur[0]) * 0.12; cur[1] += (y - cur[1]) * 0.12;
    gl.uniform2f(at.r, canvas.width, canvas.height); gl.uniform2f(at.m, cur[0] * unit, canvas.height - cur[1] * unit); gl.uniform2f(at.k, line, glow);
    gl.uniform1f(at.p, way); gl.uniform1f(at.h, hole); gl.uniform1f(at.q, 1 - (1 - q) ** 2); gl.uniform1f(at.u, unit); gl.uniform3fv(at.c, col);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
