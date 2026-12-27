// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S OWN DRAWINGS of the finishes (data/places.js, data/bounties.js): the same ids as everyone's, drawn here as a
// Jedi would wear them, sewn, woven or dyed into robes that keep the player's own colours. Ice and iron look right on plate;
// on a robe a place shows as what it means to the Order. finish.js takes a hero's drawing from here first, and lays it on.
//
// A drawing is a picture and a few lines of GLSL. The picture has two parts, each in up to three threads, one to a channel
// (red, green, blue, no two on the same spot):
//   back   one large piece between the shoulders, and small on the front panel. Drawn on -1..1, y up
//   ring   a strip that runs twice round the skirts, over the hem. Drawn on 0..2 across, 0..1 up; what runs off one end
//          comes back at the other
// The GLSL reads what finish.js gives every finish (q, n, soft, px, up, t, c, glow), and
//   B, R      the threads of the back piece and of the strip here (vec3)
//   sew(m, k) lays colour k where thread m is
//   far       how high over the nearest hem of the skirts, metres      pale   1 on light cloth, 0 on dark
// THE HEM: its lowest 3 cm belong to the path's edge and the robe trim (trim.js), so nothing here should need them.
// Leaf file: finish.js imports it.

const TAU = Math.PI * 2, A = '#f00', B = '#0f0', C = '#00f', NO = '#000';
function rng(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- drawing ---------- */
const path = (g, pts, shut) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (shut) g.closePath(); };
const fill = (g, pts, c) => { g.fillStyle = c; path(g, pts, true); g.fill(); };
const line = (g, pts, w, c, shut) => { g.strokeStyle = c; g.lineWidth = w; path(g, pts, shut); g.stroke(); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const hoop = (g, x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const twin = (g, draw) => { draw(); g.save(); g.scale(-1, 1); draw(); g.restore(); };
const at = (g, x, y, k, draw, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, Math.abs(k)); draw(); g.restore(); };
// a smooth closed shape through its points
function blob(g, p, c){
  const n = p.length, mid = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2];
  g.fillStyle = c; g.beginPath(); g.moveTo(...mid(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...p[i % n], ...mid(i)); g.fill();
}
const picture = ({ back, ring }) => (x, S) => {
  x.fillStyle = NO; x.fillRect(0, 0, S, S); x.lineCap = x.lineJoin = 'round';
  const h = S / 2;
  if (back){ x.save(); x.beginPath(); x.rect(0, 0, h, h); x.clip(); x.translate(h / 2, h / 2); x.scale(h / 2, -h / 2); back(x); x.restore(); }
  if (ring) for (const d of [-2, 0, 2]){ x.save(); x.beginPath(); x.rect(0, h, S, h); x.clip(); x.translate(d * h, S); x.scale(h, -h); ring(x); x.restore(); }
};

/* the Order's mark: two wings swept up round a blade, and the light it gives */
function order(g){
  twin(g, () => {
    g.fillStyle = A; g.beginPath(); g.moveTo(0.02, -0.9); g.bezierCurveTo(0.62, -0.84, 1.04, -0.3, 0.66, 0.86);
    g.bezierCurveTo(0.66, 0.3, 0.5, -0.12, 0.1, -0.4); g.lineTo(0.02, -0.46); g.fill();
    for (const [a, b] of [[0.16, 0.0], [0.3, 0.2]]){ g.strokeStyle = NO; g.lineWidth = 0.045; g.beginPath(); g.moveTo(0.12 + a * 0.4, -0.72 + a * 0.5); g.quadraticCurveTo(0.66 - a * 0.3, -0.5 + a, 0.72, 0.1 + b); g.stroke(); }
  });
  fill(g, [[0, 0.98], [0.075, 0.12], [0.065, -0.72], [0, -0.84], [-0.065, -0.72], [-0.075, 0.12]], B);
  for (let i = 0; i < 8; i++) if (i % 4) at(g, 0, 0.12, 1, () => fill(g, [[-0.05, 0], [0, i % 2 ? 0.28 : 0.44], [0.05, 0]], B), i / 8 * TAU);
}
/* a loth-wolf at a run, as somebody drew one on a cave wall: nose at x 1, tail at -1 */
function wolf(g){
  blob(g, [[0.98, 0.34], [0.84, 0.46], [0.7, 0.53], [0.52, 0.46], [0.2, 0.36], [-0.2, 0.26], [-0.5, 0.3], [-0.66, 0.1], [-0.52, -0.1], [-0.16, -0.02], [0.24, -0.2], [0.5, -0.06], [0.62, 0.14], [0.8, 0.2], [0.98, 0.24]], A);
  fill(g, [[0.6, 0.44], [0.52, 0.72], [0.72, 0.5]], A); fill(g, [[0.7, 0.46], [0.68, 0.74], [0.82, 0.46]], A);
  g.fillStyle = A; g.beginPath(); g.moveTo(-0.52, 0.24); g.quadraticCurveTo(-0.78, 0.5, -1.06, 0.26); g.quadraticCurveTo(-0.8, 0.16, -0.56, 0.0); g.fill();
  for (const [p, w] of [[[[0.4, 0.06], [0.66, -0.16], [0.94, -0.18]], 0.1], [[[0.28, 0.0], [0.44, -0.26], [0.7, -0.36]], 0.09], [[[-0.46, 0.1], [-0.58, -0.16], [-0.92, -0.3]], 0.11], [[[-0.4, 0.04], [-0.32, -0.24], [-0.64, -0.42]], 0.09]]) line(g, p, w, A);
  // (the marks down its side)
  for (let i = 0; i < 4; i++) line(g, [[0.3 - i * 0.2, 0.2 - i * 0.02], [0.22 - i * 0.2, 0.05]], 0.035, NO);
  disc(g, 0.78, 0.38, 0.03, NO);
}
/* a crystal standing on its foot: its near faces in one thread, the far one in another */
function crystal(g, x, y, w, h, lean, near, side){
  at(g, x, y, 1, () => {
    fill(g, [[-w, 0], [-w, h * 0.72], [-w * 0.1, h], [-w * 0.1, 0]], near); fill(g, [[w * 0.08, 0], [w * 0.08, h * 0.97], [w, h * 0.66], [w, 0]], side);
    line(g, [[-w * 0.55, h * 0.12], [-w * 0.55, h * 0.66]], w * 0.12, NO);
  }, lean);
}
/* the old letters: strokes in a box 0..1 (the robe trim's Old script has the first five) */
const LETTERS = [
  [[[0, 1], [0, 0], [1, 0]], [[0.45, 1], [1, 1], [1, 0.42]]], [[[0, 0], [0.5, 1], [1, 0]], [[0.5, 0], [0.5, 0.5]]], [[[0, 1], [1, 1], [0, 0], [1, 0]]],
  [[[0, 0], [0, 1], [1, 1], [1, 0.5], [0.4, 0.5]], [[1, 0.2], [1, 0]]], [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]]],
  [[[1, 1], [0, 1], [0, 0], [1, 0], [1, 0.5]]], [[[0, 1], [0, 0]], [[1, 1], [1, 0]], [[0, 0.5], [1, 0.5]]], [[[0, 0], [0, 1], [1, 0.5], [0, 0.5]]],
  [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0.35]], [[0, 0], [1, 0]]], [[[0, 0], [1, 1]], [[0, 0.6], [0, 1], [0.4, 1]], [[1, 0.4], [1, 0], [0.6, 0]]],
  [[[1, 1], [0, 0.5], [1, 0]]], [[[0, 0], [0, 1], [0.5, 0.45], [1, 1], [1, 0]]],
];
// one name after another along a line, from x to x1, `h` tall. Names are two to five letters, so it reads as names
function names(g, R, x, x1, y, h, c){
  while (x < x1 - h * 1.6){
    const n = Math.min(3 + Math.floor(R() * 4), Math.floor((x1 - x) / (h * 0.98)));
    for (let i = 0; i < n; i++, x += h * 0.98) for (const s of LETTERS[Math.floor(R() * LETTERS.length)]) line(g, s.map(([a, b]) => [x + a * h * 0.62, y + b * h]), h * 0.15, c);
    x += h * 0.75;
  }
}
/* frost: a stem that throws smaller ones off both sides, straight and at one angle, as ice does */
function fern(g, x, y, a, len, w, deep){
  const ex = x + Math.sin(a) * len, ey = y + Math.cos(a) * len; line(g, [[x, y], [ex, ey]], w, deep ? A : B);
  if (!deep) return;
  for (let i = 2; i < 11; i++){ const k = i / 11, l = len * 0.3 * Math.sin(Math.PI * (0.25 + 0.72 * k)); for (const s of [-1, 1]) fern(g, x + (ex - x) * k, y + (ey - y) * k, a + s * 1.05, l, w * 0.62, deep - 1); }
}
/* the Republic's wheel: eight spokes in a ring */
function wheel(g){
  hoop(g, 0, 0, 0.84, 0.16, A); disc(g, 0, 0, 0.3, A); disc(g, 0, 0, 0.16, NO);
  for (let i = 0; i < 8; i++) at(g, 0, 0, 1, () => fill(g, [[-0.05, 0.24], [-0.14, 0.8], [0.14, 0.8], [0.05, 0.24]], A), i / 8 * TAU);
}
/* a holocron laid flat: the cube's frame, its corners, and the ring that turns inside */
function holocron(g){
  const sq = (r, k = 0.3) => [[-r, -r + r * k], [-r, r - r * k], [-r + r * k, r], [r - r * k, r], [r, r - r * k], [r, -r + r * k], [r - r * k, -r], [-r + r * k, -r]];
  line(g, sq(0.86, 0.22), 0.05, A, true); line(g, sq(0.7, 0.34), 0.028, A, true);
  for (let i = 0; i < 4; i++) at(g, 0, 0, 1, () => {
    fill(g, [[0.52, 0.78], [0.78, 0.78], [0.78, 0.52]], A); line(g, [[0, 0.7], [0, 0.47]], 0.035, A); line(g, [[-0.26, 0.7], [-0.26, 0.56], [0, 0.4], [0.26, 0.56], [0.26, 0.7]], 0.028, A);
    fill(g, [[0, 0.98], [0.06, 0.9], [0, 0.82], [-0.06, 0.9]], B);
  }, i / 4 * TAU);
  hoop(g, 0, 0, 0.38, 0.04, B); hoop(g, 0, 0, 0.29, 0.02, B); for (let i = 0; i < 12; i++) at(g, 0, 0, 1, () => line(g, [[0, 0.31], [0, 0.35]], 0.02, B), i / 12 * TAU);
  fill(g, [[0, 0.21], [0.21, 0], [0, -0.21], [-0.21, 0]], B); fill(g, [[0, 0.1], [0.1, 0], [0, -0.1], [-0.1, 0]], NO);
}
/* one of those who came before: a hood, a face lost in it, and a robe that thins away before it reaches the ground */
function elder(g, x, y, k, c, R, blade){
  const half = [[0, 1.0], [0.05, 0.985], [0.1, 0.93], [0.125, 0.84], [0.12, 0.76], [0.2, 0.7], [0.27, 0.64], [0.3, 0.52], [0.29, 0.3], [0.31, -0.05]], all = [...half, ...half.map(([a, b]) => [-a, b]).reverse()];
  at(g, x, y, k * (R() < 0.5 ? -1 : 1), () => {
    line(g, all, 0.1, NO, true); fill(g, all, c);   // (cut clear of whoever stands behind)
    fill(g, [[0, 0.93], [0.05, 0.89], [0.062, 0.8], [0.03, 0.735], [0, 0.72], [-0.03, 0.735], [-0.062, 0.8], [-0.05, 0.89]], NO);
    twin(g, () => { line(g, [[0.085, 0.7], [0.0, 0.5]], 0.018, NO); line(g, [[0.19, 0.6], [0.17, 0.42], [0.05, 0.36]], 0.018, NO); line(g, [[0.1, 0.3], [0.13, -0.04]], 0.018, NO); });
    line(g, [[-0.1, 0.33], [0.1, 0.33]], 0.03, NO);
    if (blade){ line(g, [[0.2, 0.4], [0.2, 1.26]], 0.1, NO); line(g, [[0.2, 0.53], [0.2, 1.24]], 0.036, c); line(g, [[0.2, 0.36], [0.2, 0.46]], 0.05, c); }
  });
}
/* a Temple Guard's mask: no face, a slit to see by, and the marks of the office */
function mask(g){
  fill(g, [[-0.44, 0.7], [-0.2, 0.92], [0.2, 0.92], [0.44, 0.7], [0.48, 0.1], [0.3, -0.62], [0.1, -0.92], [-0.1, -0.92], [-0.3, -0.62], [-0.48, 0.1]], B);
  twin(g, () => {
    fill(g, [[0.05, 0.3], [0.4, 0.38], [0.41, 0.24], [0.05, 0.18]], NO); fill(g, [[0.09, 0.42], [0.09, 0.84], [0.19, 0.84], [0.25, 0.46]], A);
    fill(g, [[0.12, 0.08], [0.36, 0.14], [0.22, -0.52], [0.12, -0.7]], A);
    for (let i = 0; i < 3; i++) fill(g, [[0.6 + i * 0.13, 0.62 - i * 0.16], [0.66 + i * 0.13, 0.56 - i * 0.16], [0.62 + i * 0.1, -0.44 + i * 0.12], [0.57 + i * 0.1, -0.52 + i * 0.12]], A);
  });
  line(g, [[0, 0.84], [0, -0.8]], 0.03, NO);
}
/* the uneti tree: `n` limbs that fork, and leaves at the ends of them */
function limb(g, R, x, y, a, len, w, deep){
  const bend = (R() - 0.5) * 0.5, mx = x + Math.sin(a) * len * 0.5, my = y + Math.cos(a) * len * 0.5, ex = mx + Math.sin(a + bend) * len * 0.5, ey = my + Math.cos(a + bend) * len * 0.5;
  line(g, [[x, y], [mx, my], [ex, ey]], w, A);
  if (deep < 2) for (const s of [-1, 1]) at(g, mx, my, 1, () => leaf(g, 0.085), -(a + s * 1.1));
  if (!deep){ at(g, ex, ey, 1, () => leaf(g, 0.11), -a); return; }
  for (const s of [-1, 1]) limb(g, R, ex, ey, a + bend + s * (0.36 + R() * 0.3), len * (0.7 + R() * 0.12), w * 0.66, deep - 1);
}
function leaf(g, k){ g.fillStyle = B; g.beginPath(); g.moveTo(0, k * 0.1); g.quadraticCurveTo(k * 0.55, k * 0.7, 0, k * 1.5); g.quadraticCurveTo(-k * 0.55, k * 0.7, 0, k * 0.1); g.fill(); }
function tree(g){
  const R = rng(77);
  for (const s of [-1, 1]) for (const [a, l] of [[1.15, 0.5], [0.75, 0.36], [1.5, 0.34]]) line(g, [[s * 0.04, -0.6], [s * l * 0.5, -0.66 - l * 0.12], [s * l, -0.6 - l * (1.5 - a) * 0.9]], 0.05, A);
  line(g, [[0, -0.66], [0.03, -0.4], [-0.01, -0.12]], 0.15, A); 
  for (const a of [-1.1, -0.38, 0.34, 1.06]) limb(g, R, 0, -0.2, a, 0.44, 0.07, 2);
}

const GOLD = 'mix(vec3(0.95, 0.68, 0.26), vec3(0.62, 0.36, 0.06), pale)';
const LINES = `
    float edge = max(inkLine(abs(q.x) - 0.128, 0.0035, px), inkLine(abs(q.x) - 0.116, 0.0014, px)) * step(q.y, 1.24) * step(0.69, q.y) * step(0.0, q.z);   // (down both sides of the front panel)
    float cuff = max(inkLine(q.y - (uLong > 0.5 ? 1.2 : 1.4), 0.006, px), inkLine(q.y - (uLong > 0.5 ? 1.222 : 1.42), 0.002, px)) * step(0.27, abs(q.x));
    float hem = max(inkLine(far - 0.06, 0.006, px), inkLine(far - 0.08, 0.002, px));`;

export const JEDI_LIB = `
  uniform float uLong;   // 1 with the long robe on
  vec3 jPic(vec2 uv, vec2 dx, vec2 dy){ return smoothstep(0.25, 0.6, textureGrad(uFinPic, uv, dx, dy).rgb); }
  // a square of the picture's back piece, 2r across, its middle at (0, y), seen from behind (side -1) or in front (1)
  vec3 jBack(vec3 q, vec3 n, float y, float r, float side){
    vec2 k = vec2(-side, 1.0) / (4.0 * r), p = vec2(q.x, q.y - y);
    if (max(abs(p.x), abs(p.y)) > r * 0.99 || q.z * side < 0.0 || n.z * side < 0.35) return vec3(0.0);
    return jPic(vec2(0.25, 0.75) + p * k, dFdx(q.xy) * k, dFdy(q.xy) * k);
  }
  // the strip, its foot at height y and h tall. (its slope worked out by hand: an angle jumps behind him, and would leave a seam)
  vec3 jRing(vec3 q, float y, float h){
    float v = (q.y - y) / h; if (v < 0.005 || v > 0.995) return vec3(0.0);
    vec2 T = vec2(q.z, -q.x) / max(dot(q.xz, q.xz), 1e-4) * -0.31831;
    return jPic(vec2(atan(q.x, q.z) * -0.31831, v * 0.5), vec2(dot(dFdx(q.xz), T), dFdx(q.y) / h * 0.5), vec2(dot(dFdy(q.xz), T), dFdy(q.y) / h * 0.5));
  }
`;
// before every drawing's own lines: where he is on the robe, and the threads there
const START = (y = 0.11, h = 0.3) => `
    vec3 was = c;
    float open = uLong * (1.0 - step(0.0, q.z) * step(abs(q.x), 0.15)), foot = open > 0.5 ? 0.17 : 0.83, far = q.y - foot;
    float pale = smoothstep(0.3, 0.46, lumOf(c)), see = 1.0 - smoothstep(0.0012, 0.004, px);
    float twist = 0.86 + 0.24 * mix(0.5, 0.5 + 0.5 * sin((q.x + q.y + q.z) * 2100.0), see);
    vec3 B = uLong > 0.5 ? jBack(q, n, 1.4, 0.2, -1.0) : jBack(q, n, 1.63, 0.18, -1.0);
    vec3 R = jRing(q, foot + ${y.toFixed(3)}, ${h.toFixed(3)});
    #define sew(m, k) c = mix(c, (k) * twist, clamp(m, 0.0, 1.0) * 0.94)
`;
const SMALL = 'B = max(B, jBack(q, n, 1.06, 0.088, 1.0));\n';
const KEEP = '\n    if (open < 0.5 && q.y < 0.53){ c = was; glow = vec3(0.0); }';   // (nothing on the tops and laces of his boots)
const jedi = (draw, glsl, y, h) => ({ span: 1, paint: picture(draw), lib: JEDI_LIB, glsl: START(y, h) + glsl + KEEP });

/* ---------- the finishes, by id ---------- */
export const JEDI_FINISH = {
  // JEDHA: the Order's mark in gold
  jedha: jedi({ back: order }, SMALL + LINES + `
    vec3 gold = ${GOLD};
    sew(max(B.r, max(edge, max(cuff, hem))), gold);
    sew(B.g, mix(vec3(1.0, 0.93, 0.74), vec3(0.5, 0.27, 0.04), pale));
    glow = vec3(0.2, 0.13, 0.04) * B.g * 0.4;`),

  // MUSTAFAR: a hem that caught, and was put out
  mustafar: { lib: 'uniform float uLong;\n', glsl: `
    float foot = uLong > 0.5 && !(q.z > 0.0 && abs(q.x) < 0.15) ? 0.17 : 0.82, far = q.y - foot;
    float burn = far + (fbm(q * vec3(15.0, 9.0, 15.0)) - 0.5) * 0.2, w = 0.012 + px * 2.0;
    float smoke = 1.0 - smoothstep(0.08, 0.5, burn), char_ = 1.0 - smoothstep(0.1 - w, 0.1 + w, burn);
    c = mix(c, c * vec3(0.34, 0.27, 0.23), smoke * 0.85);
    c = mix(c, vec3(0.035, 0.03, 0.03) * (0.7 + 0.7 * fNoise(q * 60.0)), char_ * 0.95);
    // the line it stopped at still glows, here and there, and a few threads behind it
    float live = smoothstep(0.46, 0.72, fNoise(q * 9.0 + vec3(0.0, -t * 0.12, 3.0))), rim = 1.0 - smoothstep(0.001, 0.0055 + px * 1.5, abs(burn - 0.1));
    float spark = step(0.9, fHash(floor(q * 130.0))) * char_ * smoothstep(0.02, 0.08, burn) * smoothstep(0.5, 0.7, fNoise(q * 14.0 + vec3(t * 0.1))) * (1.0 - smoothstep(0.003, 0.008, px));
    glow = vec3(1.1, 0.34, 0.05) * (rim * live * 0.6 + spark * 0.6);` },

  // LOTHAL: the wolves off the cave wall, running under the moons
  lothal: jedi({
    back: (g) => {
      hoop(g, 0, 0, 0.9, 0.05, B); hoop(g, 0, 0, 0.76, 0.022, B); for (let i = 0; i < 28; i++) at(g, 0, 0, 1, () => disc(g, 0, 0.83, 0.022, B), i / 28 * TAU);
      disc(g, 0.3, 0.42, 0.15, C); disc(g, -0.22, 0.5, 0.075, C); at(g, 0, -0.12, 0.66, () => wolf(g));
      for (let i = 0; i < 5; i++) line(g, [[-0.44 + i * 0.22, -0.5 - (i % 2) * 0.03], [-0.36 + i * 0.22, -0.38]], 0.025, B);
    },
    ring: (g) => { for (const [x, k, y] of [[0.34, 0.31, 0.5], [1.0, 0.34, 0.54], [1.67, 0.29, 0.48]]) at(g, x, y, k, () => wolf(g));
      for (let i = 0; i < 40; i++) line(g, [[i * 0.05, 0.06], [i * 0.05 + 0.014, 0.17 + 0.05 * Math.sin(i * 1.9)]], 0.012, B);
      line(g, [[-0.1, 0.05], [2.1, 0.05]], 0.016, B); [[0.67, 0.84, 0.06], [1.34, 0.88, 0.042], [0.02, 0.88, 0.036]].forEach(([x, y, r]) => disc(g, x, y, r, C)); },
  }, `
    float worn = 0.72 + 0.28 * smoothstep(0.3, 0.55, fNoise(q * 38.0));   // (chalk and ochre, a little rubbed)
    sew(max(B.r, R.r) * worn, mix(vec3(0.9, 0.87, 0.76), vec3(0.2, 0.13, 0.09), pale));
    sew(max(B.g, R.g) * worn, mix(vec3(0.8, 0.5, 0.2), vec3(0.6, 0.3, 0.08), pale));
    sew(max(B.b, R.b) * worn, mix(vec3(0.95, 0.76, 0.42), vec3(0.72, 0.42, 0.1), pale));`, 0.09, 0.34),

  // KHEL DAR: a crystal that was made to bleed, and is healing
  kheldar: jedi({
    back: (g) => { crystal(g, -0.28, -0.72, 0.17, 0.95, 0.3, A, B); crystal(g, 0.3, -0.72, 0.16, 0.85, -0.34, A, B); crystal(g, 0, -0.8, 0.24, 1.66, 0, A, B); },
    ring: (g) => { const R = rng(5); for (let i = 0; i < 6; i++){ const x = i / 3 + 0.16, k = i % 2 ? 0.72 : 1; for (const [d, w, h, a] of [[-0.085, 0.026, 0.34, 0.42], [0.09, 0.028, 0.4, -0.4], [-0.045, 0.034, 0.56, 0.17], [0.05, 0.032, 0.48, -0.2], [0, 0.044, 0.84, 0]]) crystal(g, x + d * k, 0, w * k, h * k * (0.92 + R() * 0.16), a, A, B); } line(g, [[-0.1, 0.012], [2.1, 0.012]], 0.03, B); },
  }, `
    // red at the foot of it and down one side, clear at the top of it
    float well = smoothstep(0.3, 0.7, clamp((B.r + B.g > 0.01 ? (q.y - (uLong > 0.5 ? 1.24 : 1.47)) / 0.34 : far / 0.3), 0.0, 1.0) + (fNoise(q * 14.0) - 0.5) * 0.3);
    vec3 near = mix(vec3(0.72, 0.04, 0.05), vec3(0.88, 0.93, 0.97), well), side = mix(vec3(0.32, 0.01, 0.03), vec3(0.5, 0.62, 0.72), well);
    float a = max(B.r, R.r), b = max(B.g, R.g);
    sew(a, near); sew(b, side);
    glow = mix(vec3(0.55, 0.02, 0.03), vec3(0.2, 0.26, 0.3), well) * a * (0.4 + 0.25 * sin(t * 1.3 + q.y * 9.0));`, 0.06, 0.36),

  // TESSARIL: the children's names
  tessaril: jedi({
    back: (g) => { const R = rng(41); for (let i = 0; i < 9; i++) names(g, R, -0.82, 0.86, 0.78 - i * 0.2, 0.115, i === 4 ? B : A); },
    ring: (g) => { const R = rng(23); for (let i = 0; i < 5; i++) names(g, R, 0.02, 1.99, 0.84 - i * 0.195, 0.1, i === 1 ? B : A); },
  }, `
    sew(max(B.r, R.r), mix(vec3(0.86, 0.82, 0.7), vec3(0.13, 0.17, 0.32), pale));
    sew(max(B.g, R.g), ${GOLD});`, 0.06, 0.34),

  // HOTH: frost, up from the hem and down off the shoulders
  hoth: jedi({
    ring: (g) => { const R = rng(12); for (let i = 0; i < 9; i++){ const x = i / 4.5 + R() * 0.08; for (let k = -2; k <= 2; k++) fern(g, x, -0.04, k * 0.52 + (R() - 0.5) * 0.3, (0.62 - Math.abs(k) * 0.13) * (0.7 + R() * 0.6), 0.011, 1); } },
  }, `
    float ice = 1.0 - smoothstep(0.0, 0.42, far + (fNoise(q * 10.0) - 0.5) * 0.12), high = uLong > 0.5 ? 1.9 : 1.87;
    float fallen = smoothstep(high - 0.05, high + 0.02, q.y + (fbm(q * 22.0) - 0.5) * 0.14);
    c = mix(c, c * vec3(0.72, 0.88, 1.04) + vec3(0.02, 0.05, 0.08), ice * 0.8);
    vec3 F = jRing(vec3(q.x, high - q.y, q.z), 0.0, 0.26); F *= step(q.y, high) * smoothstep(0.27, 0.12, high - q.y);   // (the same frost upside down, off the shoulders)
    float snow = (1.0 - smoothstep(-0.02, 0.13, far + (fbm(q * 20.0) - 0.5) * 0.22)) * mix(open, 1.0, smoothstep(0.55, 0.8, q.y));   // (it thins out down his trousers)
    vec3 rime = mix(vec3(0.8, 0.92, 1.0), vec3(0.28, 0.5, 0.7), pale);
    sew(max(R.r, F.r), rime); sew(max(R.g, F.g) * 0.85, mix(vec3(0.6, 0.78, 0.92), vec3(0.42, 0.62, 0.8), pale));
    c = mix(c, vec3(0.86, 0.93, 1.0), max(fallen * 0.8, snow * 0.6));
    glow = vec3(0.25, 0.34, 0.4) * step(0.985, fHash(floor(q * 210.0))) * max(ice, fallen) * (0.5 + 0.5 * sin(t * 2.0 + q.x * 40.0)) * see;`, 0.03, 0.42),

  // JAKKU: a Jedi general's colours, out of the sand
  jakku: jedi({ back: wheel }, SMALL + LINES + `
    float wear = smoothstep(0.24, 0.36, fbm(q * vec3(24.0, 14.0, 24.0))), arm = step(0.0, -q.x) * step(0.24, abs(q.x));
    vec3 red = mix(vec3(0.56, 0.11, 0.09), vec3(0.45, 0.08, 0.08), pale);
    float band = max(inkLine(q.y - 1.63, 0.03, px), inkLine(q.y - 1.575, 0.007, px)) * arm;
    c = mix(c, mix(c, vec3(0.74, 0.6, 0.42) * (0.45 + 0.65 * lumOf(c)), 0.7), 1.0 - smoothstep(0.02, 0.45, far + (fbm(q * vec3(12.0, 5.0, 12.0)) - 0.5) * 0.3));   // the dunes, up from the hem
    sew(max(max(band, B.r), max(inkLine(abs(q.x) - 0.118, 0.012, px) * step(q.y, 1.24) * step(0.69, q.y) * step(0.0, q.z), inkLine(far - 0.1, 0.02, px))) * (0.25 + 0.75 * wear), red);`),

  // KAMINO: a holocron's pattern, lit
  kamino: jedi({ back: holocron,
    ring: (g) => { for (let i = 0; i < 6; i++){ const x = i / 3 + 1 / 6;
      line(g, [[x - 0.166, 0.1], [x - 0.1, 0.1], [x - 0.04, 0.24], [x + 0.04, 0.24], [x + 0.1, 0.1], [x + 0.166, 0.1]], 0.018, A); line(g, [[x - 0.166, 0.04], [x + 0.166, 0.04]], 0.018, A);
      line(g, [[x, 0.24], [x, 0.4 + (i % 2) * 0.16]], 0.016, A); at(g, x, 0.48 + (i % 2) * 0.16, 0.075, () => { fill(g, [[0, 1], [1, 0], [0, -1], [-1, 0]], B); fill(g, [[0, 0.45], [0.45, 0], [0, -0.45], [-0.45, 0]], NO); });
      line(g, [[x + 0.166, 0.1], [x + 0.166, 0.3]], 0.014, A); disc(g, x + 0.166, 0.32, 0.018, B); } },
  }, `
    float a = max(B.r, R.r), b = max(B.g, R.g), pulse = 0.55 + 0.45 * sin(t * 0.9 - far * 7.0);
    sew(a, mix(vec3(0.42, 0.74, 0.86), vec3(0.05, 0.3, 0.44), pale)); sew(b, mix(vec3(0.75, 0.95, 1.0), vec3(0.02, 0.42, 0.6), pale));
    glow = vec3(0.08, 0.42, 0.6) * (a * 0.3 + b * 0.75) * pulse;`, 0.06, 0.34),

  // EXEGOL: those who came before, standing with him
  exegol: jedi({
    ring: (g) => { const R = rng(9); for (let i = 0; i < 16; i++) elder(g, i / 8 + 0.06, 0.5 + R() * 0.04, 0.34, C, R); for (let i = 0; i < 10; i++) elder(g, i / 5 + 0.03, 0.26 + R() * 0.03, 0.47, B, R, i % 3 === 1); for (let i = 0; i < 6; i++) elder(g, i / 3 + 0.13, 0, 0.62 + R() * 0.05, A, R, i % 2); },
  }, `
    float night = 1.0 - smoothstep(0.25, 1.0, far);
    c = mix(c, vec3(0.03, 0.045, 0.1) + c * 0.1, night * 0.93);
    float fade = smoothstep(0.0, 0.14, far - 0.03), breath = 0.7 + 0.3 * sin(t * 0.8 + atan(q.x, q.z) * 3.0);
    float who = (R.r * 0.8 + R.g * 0.36 + R.b * 0.16) * fade * (0.45 + 0.55 * smoothstep(0.02, 0.3, far));
    c = mix(c, vec3(0.3, 0.5, 0.78), who * 0.42);
    glow = vec3(0.13, 0.3, 0.6) * who * breath * 0.34;
    // and past them, one light for each of the rest
    vec3 k = floor(q * 34.0), o = fract(q * 34.0) - 0.5; float h = fHash(k), star = step(0.9, h) * (1.0 - smoothstep(0.05, 0.13 + px * 20.0, length(o + (h - 0.95) * 4.0))) * smoothstep(0.3, 0.45, far) * (1.0 - smoothstep(0.55, 1.05, far));
    glow += vec3(0.4, 0.62, 1.0) * star * (0.4 + 0.6 * sin(t * 1.4 + h * 400.0) * sin(t * 1.4 + h * 400.0));`, 0.04, 0.44),

  // THE BUYER'S FLEET: a Jedi Shadow's cloth, that shows its weave only up close and against the light
  fleet: { glsl: `
    vec3 a = abs(n); vec2 uv = a.z >= a.x ? q.xy : q.zy;
    float l = lumOf(c), see = 1.0 - smoothstep(0.005, 0.013, px);
    c = mix(c, vec3(0.034, 0.037, 0.05) + c * 0.13, 0.95);
    vec2 g = vec2(uv.x + uv.y, uv.x - uv.y) / 0.05, f = abs(fract(g) - 0.5), id = floor(g);
    float over = mod(id.x + id.y, 2.0), d = max(f.x, f.y), nest = step(0.5, fract(d * 6.0));
    c *= 1.0 + see * (0.75 * nest * (0.55 + 0.45 * over) - 0.2);
    float line = inkLine(0.5 - d, 0.022, px / 0.05); c = mix(c, vec3(0.1, 0.11, 0.145), line * 0.7);` },

  // BOUNTIES: the Temple Guard's white and gold
  tally: jedi({ back: mask,
    ring: (g) => { for (let i = 0; i < 12; i++){ const x = i / 6 + 1 / 12; fill(g, [[x - 0.05, 0], [x - 0.05, 0.42], [x, 0.56], [x + 0.05, 0.42], [x + 0.05, 0]], A); line(g, [[x, 0.05], [x, 0.4]], 0.018, NO); } line(g, [[-0.1, 0.02], [2.1, 0.02]], 0.05, A); },
  }, LINES + `
    float l = lumOf(c);
    c = mix(c, mix(vec3(0.5, 0.42, 0.29), vec3(0.8, 0.75, 0.63), pale) * (0.86 + 0.16 * fNoise(q * vec3(90.0, 14.0, 90.0))), 0.9);
    vec3 gold = vec3(0.6, 0.34, 0.07);
    // two bars down the chest, as the Guard wore them
    float bars = max(inkLine(abs(q.x) - 0.155, 0.011, px), inkLine(abs(q.x) - 0.118, 0.004, px)) * step(1.36, q.y) * step(0.0, q.z);
    sew(B.g, vec3(0.93, 0.9, 0.82));
    sew(max(max(B.r, R.r), max(max(edge, cuff), bars)), gold);`, 0.05, 0.3),

  // BOUNTIES, ALIVE: the uneti tree, that grew in the temple
  carbonite: jedi({ back: tree,
    // one branch the whole way round, its leaves by turns above and below
    ring: (g) => { const wave = (u) => 0.36 + 0.16 * Math.sin(u * TAU * 1.5), pts = Array.from({ length: 121 }, (_, i) => [i / 50 - 0.2, wave(i / 50 - 0.2)]); line(g, pts, 0.026, A);
      for (let i = 0; i < 18; i++){ const u = i / 9, s = i % 2 ? 1 : -1, lean = 1.57 - s * 0.85, d = 0.1; line(g, [[u, wave(u)], [u + Math.sin(lean) * d, wave(u) + Math.cos(lean) * d]], 0.013, A);
        at(g, u + Math.sin(lean) * d * 0.8, wave(u) + Math.cos(lean) * d * 0.8, 1, () => leaf(g, 0.13), -lean); } },
  }, `
    sew(max(B.r, R.r), mix(vec3(0.8, 0.72, 0.52), vec3(0.3, 0.2, 0.11), pale));
    sew(max(B.g, R.g), mix(vec3(0.62, 0.76, 0.42), vec3(0.2, 0.36, 0.14), pale));
    glow = vec3(0.12, 0.2, 0.05) * max(B.g, R.g) * (0.25 + 0.75 * smoothstep(0.5, 0.75, fNoise(q * 5.0 + vec3(0.0, -t * 0.25, 0.0))));`, 0.05, 0.38),
};
