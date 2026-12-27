// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FINISH a mastered place leaves on a hero (data/places.js): frost off Hoth, Mustafar's cracks, the star chart to a refuge,
// laid over whatever they wear, in their own colours. Drawn in the hero's resting pose (wear.js vHRest), so it is part of the
// cloth and the plate and moves with them, under the dust and the soot of the fight.
//
// Each finish is a few lines of GLSL in FINISH, by the place's id, run for every pixel of robe, cape or armour (never skin,
// hair, a visor, the suit under the plates, or the leather). It reads
//   q    where the pixel is on the hero at rest, metres (y up from the feet)     n   which way it faces there
//   soft 1 on cloth, 0 on plate                                                  px  a pixel's size here, metres
//   up   how far up the hero it is, 0 at the feet to 1 at the crown              t   seconds
// and changes
//   c     the colour, before any light falls on it
//   glow  light of its own, added after (keep it small: a hero is not a lamp)
// These are everyone's. The Jedi wears drawings of his own under the same ids (finish-jedi.js), where he has one.
// A finish with a `paint` draws a square picture once, `span` metres across, that repeats over the hero: pic(q, n) reads it.
//
// Only a hero wearing one pays for it: the plain hero keeps the shader they had.

import * as THREE from 'three';
import { JEDI_FINISH } from './finish-jedi.js';

const TIME = { value: 0 };
export const finishClock = (s) => { TIME.value = s % 600; };

const LIB = `
  uniform float uFinT;
  float fNoise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
    #define FH(o) fract(sin(dot(i + o, vec3(127.1, 311.7, 74.7))) * 43758.5453)
    return mix(mix(mix(FH(vec3(0,0,0)), FH(vec3(1,0,0)), f.x), mix(FH(vec3(0,1,0)), FH(vec3(1,1,0)), f.x), f.y),
               mix(mix(FH(vec3(0,0,1)), FH(vec3(1,0,1)), f.x), mix(FH(vec3(0,1,1)), FH(vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fHash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float fbm(vec3 p){ return fNoise(p) * 0.55 + fNoise(p * 2.1 + 3.7) * 0.3 + fNoise(p * 4.3 + 9.1) * 0.15; }
  // how far (in cells) from the nearest edge between broken pieces, and which piece
  vec2 shards(vec3 p){
    vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
      vec3 g = vec3(float(x), float(y), float(z)), k = i + g;
      vec3 r = g + 0.15 + 0.7 * vec3(fHash(k), fHash(k + 17.3), fHash(k + 41.9)) - f;
      float d = dot(r, r);
      if (d < a){ b = a; a = d; id = fHash(k + 5.1); } else if (d < b) b = d;
    }
    return vec2(sqrt(b) - sqrt(a), id);
  }
  float lumOf(vec3 c){ return dot(c, vec3(0.3, 0.55, 0.15)); }
  // a line where v crosses 0, w wide on each side, never thinner than the pixel can draw
  float inkLine(float v, float w, float px){ float a = max(px, 1e-5); return (1.0 - smoothstep(w - a * 0.5, w + a, abs(v))) * clamp(2.0 * w / a, 0.0, 1.0); }
`;
const PIC = (span) => `
  uniform sampler2D uFinPic;
  vec4 pic(vec3 q, vec3 n){ vec3 a = abs(n); vec2 uv = a.z >= max(a.x, a.y) ? vec2(-q.x * sign(n.z), q.y) : a.x >= a.y ? vec2(q.z * sign(n.x), q.y) : q.xz; return texture2D(uFinPic, uv / ${span.toFixed(3)}); }
`;

/* ---------- pictures ---------- */
function rng(seed){ let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// drawn nine times over, so whatever runs off one side comes back on the other
function tiled(x, S, draw){ for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]){ x.save(); x.translate(dx, dy); draw(); x.restore(); } }
/* the hidden refuge's star chart, three threads in one picture: red the way there and the star it ends at, green the orbits and
   the lanes nobody takes any more, blue the stars. HOME is the refuge, set to lie on the chest (and between the shoulders) */
const CHART = { span: 0.74, home: [0.085, 1.07] };
function paintChart(x, S){
  const R = rng(19), m = (v) => v / CHART.span * S, at = (px, py) => [((m(px) % S) + S) % S, ((-m(py) % S) + S) % S], TAU = Math.PI * 2;
  const near = (p, q) => { const d = Math.abs(p - q); return Math.min(d, S - d); }, far = (a, b) => Math.hypot(near(a[0], b[0]), near(a[1], b[1]));
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const RED = '#f00', GREEN = '#0f0', BLUE = '#00f';
  const ring = (c, r, w, col, dash) => tiled(x, S, () => { x.strokeStyle = col; x.lineWidth = m(w); x.setLineDash((dash || []).map(m)); x.beginPath(); x.arc(c[0], c[1], m(r), 0, TAU); x.stroke(); x.setLineDash([]); });
  const dot = (c, r, col) => tiled(x, S, () => { x.fillStyle = col; x.beginPath(); x.arc(c[0], c[1], m(r), 0, TAU); x.fill(); });
  const spark = (c, r, col, n = 4) => tiled(x, S, () => { x.fillStyle = col; x.translate(c[0], c[1]); x.beginPath();
    for (let i = 0; i < n * 2; i++){ const a = i / (n * 2) * TAU, k = m(i % 2 ? r * 0.24 : i % 4 && n > 4 ? r * 0.55 : r); x.lineTo(Math.sin(a) * k, -Math.cos(a) * k); } x.closePath(); x.fill(); });
  const on = (c, r, a) => [c[0] + Math.sin(a) * m(r), c[1] - Math.cos(a) * m(r)];
  // the systems: a sun, its orbits, a world or two on them
  const home = at(...CHART.home), sys = [[home, [0.046, 0.074, 0.104]], [[home[0] - m(0.18), home[1] + m(0.1)], [0.028, 0.048]], [[home[0] - m(0.1), home[1] + m(0.36)], [0.034, 0.06, 0.08]], [[home[0] + m(0.25), home[1] + m(0.26)], [0.03, 0.054, 0.07]]];
  sys.forEach(([c, orbits], i) => {
    orbits.forEach((r, k) => { ring(c, r, 0.0034, GREEN, k === 1 ? [0.007, 0.007] : null); dot(on(c, r, 1.1 + i * 1.7 + k * 2.3), 0.0074 - k * 0.0006, GREEN); });
    if (i) dot(c, 0.0105, BLUE);
  });
  // the way there: in at one edge, from sun to sun by the long way round, and stopping at the refuge
  const way = [sys[2][0], sys[1][0], home];
  for (let i = 0; i < 2; i++){ const [a, b] = [way[i], way[i + 1]], bend = i ? 0.05 : -0.05, d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    tiled(x, S, () => { x.strokeStyle = RED; x.lineWidth = m(0.0066); x.setLineDash([m(0.02), m(0.011)]); x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2 + nx * m(bend), (a[1] + b[1]) / 2 + ny * m(bend), b[0], b[1]); x.stroke(); x.setLineDash([]); }); }
  spark(home, 0.04, RED, 8);
  // old lanes from star to star, and the stars that fill the rest of it
  const stars = [];
  for (let i = 0; i < 900 && stars.length < 34; i++){ const c = [R() * S, R() * S]; if (stars.every(o => far(o, c) > m(0.075)) && sys.every(([o, r]) => far(o, c) > m(r[r.length - 1] + 0.018))) stars.push(c); }
  stars.forEach((c, i) => { if (i % 3 === 0) spark(c, 0.0165, BLUE); else dot(c, 0.0044 + R() * 0.0026, BLUE);
    if (i % 2) return; const to = stars.filter(o => o !== c && Math.hypot(o[0] - c[0], o[1] - c[1]) < m(0.13))[0];
    if (to) tiled(x, S, () => { x.strokeStyle = GREEN; x.lineWidth = m(0.003); x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(to[0], to[1]); x.stroke(); }); });
  x.globalCompositeOperation = 'source-over';
}
function paintStencils(x, S){
  const R = rng(31);
  x.fillStyle = x.strokeStyle = '#d9d2b4'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const words = [['4471', 0.2, 0.24, 0.19], ['TL', 0.72, 0.48, 0.22], ['216', 0.26, 0.74, 0.2]];
  for (const [w, u, v, h] of words) tiled(x, S, () => { x.translate(u * S, v * S); x.font = '800 ' + (h * S) + 'px "Arial Narrow", Impact, sans-serif'; x.fillText(w, 0, 0); });
  // (a stencil's bridges: thin gaps cut down every letter)
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 46; i++) x.fillRect(i / 46 * S, 0, S * 0.0035, S);
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 3; i++) tiled(x, S, () => { x.translate((0.6 + i * 0.05) * S, 0.84 * S); x.transform(1, 0, -0.5, 1, 0, 0); x.fillRect(0, 0, S * 0.024, S * 0.09); });
  // and worn thin in spots
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++){ x.globalAlpha = 0.3 + R() * 0.7; x.beginPath(); x.arc(R() * S, R() * S, S * 0.0015 + R() * S * 0.004, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}

/* ---------- the finishes ---------- */
export const FINISH = {
  hoth: { glsl: `
    c = mix(c, c * mix(vec3(0.7, 0.86, 1.06), vec3(0.3, 0.52, 0.78), smoothstep(0.35, 0.7, lumOf(c))), 0.8);   // (white plate goes to deep ice, so the snow on it shows)
    float f = fbm(q * 13.0) + 0.05 * (1.0 - soft), fern = 1.0 - abs(2.0 * fNoise(q * vec3(46.0, 30.0, 46.0) + f * 6.0) - 1.0);
    float ice = f + 0.3 * n.y + 0.12 * smoothstep(0.35, 0.0, up) - 0.02, w = 0.02 + px * 8.0;
    float rime = smoothstep(0.62 - w, 0.62 + w, ice), reach = smoothstep(0.42, 0.6, ice) * smoothstep(0.8, 0.9, fern) * (1.0 - smoothstep(0.004, 0.012, px));
    c = mix(c, vec3(0.62, 0.78, 0.93), max(rime * 0.7, reach * 0.75));
    c = mix(c, vec3(0.93, 0.97, 1.0), smoothstep(0.72 - w, 0.72 + w, ice) * 0.92);` },

  mustafar: { glsl: `
    float l = lumOf(c), a = soft > 0.5 ? 1.0 - smoothstep(0.6, 0.92, up + (fbm(q * 11.0) - 0.5) * 0.4) : 1.0;
    vec2 s = shards(q * vec3(13.0, 11.0, 13.0) + (fbm(q * 9.0) - 0.5) * 1.6);
    vec3 burnt = vec3(0.045, 0.038, 0.04) * (0.75 + 0.6 * s.y) + c * 0.07 + l * 0.02;
    c = mix(c, burnt, a * 0.96);
    float hot = smoothstep(0.38, 0.6, fbm(q * 4.2 + vec3(0.0, -uFinT * 0.05, 0.0))), w = (0.02 + 0.055 * hot), pulse = 0.8 + 0.2 * sin(t * 1.7 + s.y * 6.0);
    float core = (1.0 - smoothstep(w * 0.35, w + px * 13.0, s.x)) * a * (0.25 + 0.75 * hot);
    c = mix(c, vec3(0.3, 0.05, 0.01), (1.0 - smoothstep(w, w * 2.6 + px * 13.0, s.x)) * a * hot * 0.8);
    glow = mix(vec3(0.85, 0.12, 0.01), vec3(1.25, 0.55, 0.12), core * core) * core * pulse * (soft > 0.5 ? 0.75 : 1.0);` },

  jakku: { glsl: `
    float l = lumOf(c), d = fbm(q * vec3(7.0, 5.0, 7.0));
    vec3 sand = vec3(0.8, 0.64, 0.44) * (0.3 + 0.75 * l);
    c = mix(c, sand, 0.5 + 0.3 * smoothstep(0.4, 0.6, d));
    // the stripe off a dead ship, down one side, mostly gone
    float side = q.x + 0.05, wornOff = fbm(q * vec3(30.0, 12.0, 30.0));
    float stripe = max(inkLine(side, 0.032, px), inkLine(side - 0.055, 0.007, px)) * smoothstep(0.62, 0.54, wornOff);
    c = mix(c, vec3(0.42, 0.13, 0.07), stripe * 0.85);
    // scoured on a slant by the wind
    float blow = fNoise(vec3(q.x * 9.0, (q.y + q.x * 0.22 + q.z * 0.18) * 120.0, q.z * 9.0)) * 0.75 + fNoise(q * 9.0 + 4.0) * 0.4, see = 1.0 - smoothstep(0.006, 0.016, px);
    c = mix(c, vec3(0.88, 0.8, 0.66), smoothstep(0.78, 0.84, blow) * 0.7 * see);
    c *= 1.0 - 0.45 * smoothstep(0.26, 0.2, blow) * see;` },

  lothal: { glsl: `
    float a = atan(q.x, q.z + 0.02) * 0.24, low = 1.0 - smoothstep(0.45, 1.0, up);
    // gusts: long lines that run round the hero, dip and close up where the wind leans on the grass
    float bend = sin(a * 13.0 + q.y * 3.0) * 0.05 + sin(a * 31.0 - q.y * 7.0 + 1.0) * 0.012 + (fNoise(q * vec3(5.0, 4.0, 5.0)) - 0.5) * 0.1;
    float v = (q.y + bend) * 34.0, row = floor(v), f = fract(v), aa = px * 34.0, r = fHash(vec3(row, 2.0, 5.0));
    float lift = fNoise(vec3(a * 15.0 + r * 40.0, row * 3.7, 1.0)), w = 0.3 * smoothstep(0.34, 0.72, lift) * (0.5 + 0.5 * low);
    float stroke = smoothstep(w + aa, w - aa, abs(f - 0.5)) * step(0.015, w);
    c = mix(c, mix(c * vec3(0.55, 0.72, 0.5), vec3(0.09, 0.16, 0.09), 0.5 + 0.35 * smoothstep(0.35, 0.7, lumOf(c))), mix(0.3, 0.7, smoothstep(0.35, 0.7, lumOf(c))) + 0.3 * low);
    c = mix(c, r < 0.6 ? vec3(0.78, 0.6, 0.2) : r < 0.85 ? vec3(0.9, 0.82, 0.5) : vec3(0.36, 0.52, 0.24), stroke * 0.95);` },

  // the chart is sewn into cloth and cut into plate, in thread that shows on whatever is under it
  refuge: { span: CHART.span, paint: paintChart, glsl: `
    vec3 h = smoothstep(0.22, 0.6, pic(q, n).rgb); float l = lumOf(c), pale = smoothstep(0.34, 0.5, l);
    float see = 1.0 - smoothstep(0.0012, 0.004, px), sewn = mix(1.0, 0.82 + 0.3 * fNoise(q * 420.0), see * soft);   // (the twist of the thread, close up)
    vec3 line = mix(vec3(0.62, 0.72, 0.8), vec3(0.07, 0.14, 0.3), pale), gold = mix(vec3(1.0, 0.72, 0.26), vec3(0.7, 0.32, 0.02), pale), star = mix(vec3(0.95, 0.96, 0.92), vec3(0.08, 0.14, 0.28), pale);
    c = mix(c, line * sewn, h.g * 0.78);
    c = mix(c, star * sewn, h.b * 0.95);
    c = mix(c, gold * sewn, h.r);
    // the way there catches the light, a stretch at a time
    glow = vec3(0.5, 0.3, 0.07) * h.r * (0.25 + 0.75 * smoothstep(0.5, 0.75, fNoise(q * 5.0 + vec3(0.0, -t * 0.35, 0.0))));` },

  kheldar: { glsl: `
    float s = q.x - 0.055 - (q.y - 1.1) * 0.12;
    vec3 hot = vec3(0.95, 0.36, 0.05), white = vec3(0.92, 0.9, 0.84), dark = vec3(0.05, 0.05, 0.06);
    // two stripes over one side, all the way from the crown to the boot
    c = mix(c, dark, inkLine(s, 0.052, px));
    c = mix(c, hot, inkLine(s + 0.004, 0.036, px));
    c = mix(c, white, inkLine(s - 0.043, 0.0045, px));
    c = mix(c, white, inkLine(s + 0.078, 0.009, px));
    // chequered between them
    vec2 k = vec2(s - 0.0435, q.y) * 62.0;
    c = mix(c, mix(dark, white, mod(floor(k.x) + floor(k.y), 2.0)), inkLine(s - 0.0765, 0.0165, px));` },

  tessaril: { span: 0.56, paint: paintStencils, glsl: `
    float l = lumOf(c);
    vec3 iron = vec3(0.2, 0.225, 0.25) * (0.55 + 0.75 * l) * (0.85 + 0.3 * fbm(q * 8.0));
    c = mix(c, iron, 0.86);
    vec3 a = abs(n); vec2 uv = a.z >= a.x ? q.xy : q.zy;
    vec2 g = uv / vec2(0.15, 0.13) + vec2(0.5, 0.0), e = (fract(g + 0.5) - 0.5) * vec2(0.15, 0.13);
    float seam = max(inkLine(e.x, 0.0022, px), inkLine(e.y, 0.0022, px));
    vec2 b = vec2(abs(e.x) - 0.012, (fract(uv.y / 0.0325 + 0.5) - 0.5) * 0.0325); float rivet = length(b), see = 1.0 - smoothstep(0.003, 0.007, px);
    c = mix(c, c * 0.3, seam * 0.9);
    c = mix(c, c * 0.45, smoothstep(0.0075, 0.006, rivet) * see);
    c = mix(c, c * 2.1 + 0.04, smoothstep(0.0052, 0.004, length(b - vec2(0.0, 0.0008))) * see);
    c = mix(c, c * vec3(1.7, 0.85, 0.5), smoothstep(0.6, 0.72, fbm(q * vec3(16.0, 7.0, 16.0) + 5.0)) * 0.55);   // rust
    vec4 h = pic(q, n);
    c = mix(c, vec3(0.8, 0.74, 0.52), smoothstep(0.3, 0.7, h.a) * 0.85);` },

  kamino: { glsl: `
    c = mix(c, c * mix(vec3(0.55, 0.78, 0.9), vec3(0.2, 0.42, 0.55), smoothstep(0.35, 0.7, lumOf(c))) + vec3(0.0, 0.012, 0.022), 0.85);
    float a = atan(q.x, q.z + 0.02), wet = 0.0, bead = 0.0, see = 1.0 - smoothstep(0.006, 0.014, px);
    for (int i = 0; i < 3; i++){
      float k = float(i), n0 = 26.0 + k * 13.0, col = a * n0 / 6.2832 * 2.0 + k * 0.37, id = floor(col), r = fHash(vec3(id, k, 3.0));
      float wob = (fNoise(vec3(id * 3.1, q.y * 13.0, k)) - 0.5) * 0.7, x = abs(fract(col) - 0.5 + wob * 0.5);
      float run = fract(q.y * (0.9 + r) + t * (0.12 + 0.22 * r) + r * 7.0);                  // each runs down at its own pace, a drop with its trail above it
      float trail = smoothstep(0.62, 0.0, run) * step(0.32, r), w = 0.07 + 0.05 * r;
      wet = max(wet, trail * smoothstep(w + 0.05, w, x));
      bead = max(bead, step(0.32, r) * smoothstep(0.17, 0.1, length(vec2(x, (run - 0.02) * 5.5))));
    }
    c = mix(c, c * 0.62, wet * 0.75);
    c = mix(c, vec3(0.7, 0.93, 1.0), (bead * 0.9 + wet * 0.28) * see);
    float drop = shards(q * 60.0).x; 
    c = mix(c, vec3(0.6, 0.85, 0.95), smoothstep(0.62, 0.7, drop) * 0.6 * step(0.5, fNoise(q * 19.0)) * see);
    glow = vec3(0.12, 0.42, 0.55) * bead * 0.35 * see;` },

  // a stroke for everyone brought in (data/bounties.js HUNT_FINISH): cut into plate, chalked on cloth
  tally: { glsl: `
    vec3 a = abs(n); vec2 uv = a.z >= max(a.x, a.y) ? vec2(-q.x * sign(n.z), q.y) : a.x >= a.y ? vec2(q.z * sign(n.x), q.y) : q.xz;
    float row = floor(uv.y / 0.105); vec2 cell = vec2(0.128, 0.105); uv.x += 0.05 * fHash(vec3(row, 2.0, 7.0));
    vec2 id = floor(uv / cell), f = fract(uv / cell) * cell; f.y += (fNoise(vec3(uv * 60.0, 1.0)) - 0.5) * 0.004;
    float ink = 0.0, h = fHash(vec3(id, 3.0)), some = step(0.16, h), many = 2.0 + floor(h * 5.99) * 0.6;
    for (int i = 0; i < 4; i++){
      float fi = float(i), r = fHash(vec3(id, 10.0 + fi)), x = 0.024 + 0.0185 * fi + (r - 0.5) * 0.005, lean = (r - 0.5) * 0.14;
      float in1 = smoothstep(0.018, 0.022, f.y) * smoothstep(0.086 - r * 0.012, 0.08 - r * 0.012, f.y);
      ink = max(ink, inkLine(f.x - x - (f.y - 0.05) * lean, 0.0026, px) * in1 * step(fi, many));
    }
    float along = f.x - 0.05, cut = inkLine(f.y - 0.05 - along * 0.62, 0.0026, px) * smoothstep(0.044, 0.04, abs(along)) * step(4.0, many);
    ink = max(ink, cut) * some * (0.72 + 0.28 * fNoise(vec3(uv * 150.0, 4.0)));
    float l = lumOf(c);
    vec3 bright = soft > 0.5 ? vec3(0.9, 0.87, 0.78) : vec3(0.86, 0.88, 0.9), dark = c * 0.12;
    c = mix(c, l > 0.42 ? dark : bright, ink * (soft > 0.5 ? 0.82 : 0.94));` },

  // the grey they go home in: it set while it was still running
  carbonite: { glsl: `
    float l = lumOf(c), slow = fbm(q * vec3(5.0, 3.0, 5.0));
    vec3 p = q * vec3(9.0, 5.5, 9.0) + (slow - 0.5) * 2.6;
    float w1 = sin((p.y + fNoise(p) * 1.6) * 6.2831), w2 = sin((p.y * 2.3 + p.x * 0.7 + fNoise(p * 1.7 + 4.0) * 2.2) * 6.2831);
    float rip = w1 * 0.62 + w2 * 0.38, w = 0.05 + px * 8.0;
    float cover = smoothstep(0.30 - w, 0.30 + w, slow + 0.12 * n.y + 0.16 * (1.0 - up));
    vec3 set = mix(vec3(0.17, 0.19, 0.215), vec3(0.4, 0.43, 0.46), 0.5 + 0.5 * rip) * (0.72 + 0.5 * l);
    set *= 0.9 + 0.2 * fNoise(q * 70.0);                                               // the grain of it
    set = mix(set, vec3(0.66, 0.7, 0.74), smoothstep(0.62, 0.95, rip) * 0.7);           // the tops of the ripples, where it is polished
    c = mix(c, set, cover * 0.96);
    float edge = smoothstep(0.30 - w * 2.4, 0.30 - w * 0.6, slow + 0.12 * n.y + 0.16 * (1.0 - up)) * (1.0 - cover);
    c = mix(c, c * 0.35, edge);` },

  jedha: { glsl: `
    vec2 s = shards(q * vec3(8.5, 6.5, 8.5) + (fbm(q * 12.0) - 0.5) * 0.9);
    float w = 0.022 + 0.035 * fNoise(q * 15.0), aa = px * 9.0;
    c *= 0.86 + 0.24 * s.y;                                                       // each piece a shade of its own
    c = mix(c, c * 0.35, 1.0 - smoothstep(w, w + 0.035 + aa, s.x));
    float mend = 1.0 - smoothstep(w - aa * 0.5, w + aa * 0.6, s.x);
    vec3 gold = mix(vec3(0.72, 0.4, 0.09), vec3(1.0, 0.78, 0.34), smoothstep(0.3, 0.7, fNoise(q * vec3(30.0, 60.0, 30.0)) + 0.2 * n.y));
    c = mix(c, gold, mend);
    glow = vec3(0.34, 0.2, 0.05) * mend * 0.5;` },

  exegol: { glsl: `
    float l = lumOf(c);
    c = mix(c, vec3(0.022, 0.026, 0.045) * (0.5 + fbm(q * 7.0)) + c * 0.05 + l * 0.01, 0.96);
    vec3 p = q * vec3(6.5, 4.4, 6.5) + (fbm(q * 10.0) - 0.5) * 1.9;
    vec2 v1 = shards(p), v2 = shards(p * 2.1 + 11.0); float g = px * 7.0;
    // one strike after another, each in a different part of the hero
    float beat = floor(t * 1.6), k = fract(t * 1.6), at = fNoise(q * 2.6 + beat * 7.3), hit = smoothstep(0.52, 0.66, at) * exp(-k * 3.2);
    // the big fork, and small ones off it that come to nothing
    float gap = smoothstep(0.36, 0.5, fNoise(q * 9.0 + 2.0)), near = 1.0 - smoothstep(0.05, 0.4, v1.x);
    float vein = (1.0 - smoothstep(0.004, 0.035 + g, v1.x)) * (0.3 + 0.7 * gap) + 0.6 * (1.0 - smoothstep(0.004, 0.045 + g * 2.0, v2.x)) * near * gap;
    vec3 blue = vec3(0.3, 0.5, 1.0);
    c = mix(c, blue * 0.3, min(1.0, vein) * 0.8);
    glow = mix(blue, vec3(0.8, 0.9, 1.0), hit) * vein * (0.3 + 1.15 * hit) * (soft > 0.5 ? 0.8 : 1.0);` },

  fleet: { glsl: `
    vec3 a = abs(n); vec2 uv = a.z >= max(a.x, a.y) ? q.xy : a.x >= a.y ? q.zy : q.xz;
    float l = lumOf(c), see = 1.0 - smoothstep(0.004, 0.011, px);
    // long plates, no two decks cut alike
    float deckY = uv.y / 0.074, dk = floor(deckY), wide = 0.1 + 0.16 * fHash(vec3(dk, 1.0, 2.0)), bx = uv.x / wide + fHash(vec3(dk, 3.0, 2.0)) * 9.0;
    vec2 id = vec2(floor(bx), dk), e = (0.5 - abs(fract(vec2(bx, deckY)) - 0.5)) * vec2(wide, 0.074);
    float tone = fHash(vec3(id, 4.0));
    c = mix(c, vec3(0.2, 0.215, 0.24) * (0.45 + 0.7 * l), 0.86) * (0.78 + 0.4 * tone);
    vec2 sm = uv / vec2(0.021, 0.0123), si = floor(sm); float busy = step(0.6, fHash(vec3(id, 9.0)));
    c *= 1.0 - busy * see * 0.4 * step(0.62, fHash(vec3(si, 6.0)));
    c = mix(c, c * 0.3, (1.0 - smoothstep(0.001, 0.001 + max(px, 0.001), min(e.x, e.y))) * (soft > 0.5 ? 0.45 : 0.85));
    // rows of lit windows, on some of them
    vec2 wn = uv / vec2(0.0094, 0.0148), wi = floor(wn), wf = abs(fract(wn) - 0.5);
    float deck = step(0.5, fHash(vec3(id, 2.0))) * step(0.45, fHash(vec3(wi.y, dk, 2.0))), lit = deck * step(0.4, fHash(vec3(wi, 8.0)));
    float some = mix(lit * 0.16, lit * step(wf.x, 0.26) * step(wf.y, 0.17), see);   // (from afar: a soft light where the row is)
    float blink = 0.7 + 0.3 * step(0.06, fract(t * 0.07 + fHash(vec3(wi, 5.0))));
    c = mix(c, vec3(0.5, 0.4, 0.22), some * 0.8);
    glow = vec3(1.0, 0.76, 0.4) * some * blink * 0.95;` },

  holdfast: { glsl: `
    float f = fbm(q * 10.0), m = f + 0.28 * n.y + 0.14 * smoothstep(0.5, 0.0, up) - 0.05, w = 0.025 + px * 6.0;
    c = mix(c, c * vec3(0.8, 0.88, 0.74), 0.6);
    float moss = smoothstep(0.5 - w, 0.5 + w, m), deep = smoothstep(0.6 - w, 0.6 + w, m), tuft = fNoise(q * 95.0), see = 1.0 - smoothstep(0.004, 0.011, px);
    vec3 g1 = vec3(0.1, 0.17, 0.05), g2 = vec3(0.24, 0.36, 0.09), g3 = vec3(0.46, 0.56, 0.18);
    c = mix(c, mix(g1, g2, deep) * (1.0 + (tuft - 0.5) * 0.9 * see), moss * 0.94);
    c = mix(c, g3, deep * smoothstep(0.68, 0.76, tuft) * see * 0.8);
    c = mix(c, c * 0.4, (smoothstep(0.44, 0.5, m) - moss) * 0.7);
    // lichen on the bare plate, and a few pale flowers in the moss
    c = mix(c, vec3(0.6, 0.62, 0.5), (1.0 - moss) * smoothstep(0.69, 0.72, fNoise(q * 34.0 + 5.0)) * 0.55);
    vec3 k = floor(q * 26.0), o = fract(q * 26.0) - 0.5;
    c = mix(c, vec3(0.93, 0.9, 0.78), deep * step(0.86, fHash(k)) * smoothstep(0.24, 0.17, length(o)) * see);` },
};

// a hero's own drawing of a finish comes before everyone's
const OWN = { jedi: JEDI_FINISH };
const pics = new Map();
function picture(F){
  if (pics.has(F)) return pics.get(F);
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  F.paint(cv.getContext('2d'), S);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  pics.set(F, t); return t;
}

/* lay the finish `id` over every material of one hero's parts. After heroWear (wear.js), which it goes under and whose
   resting place it reads. `hero`: whose parts, `long`: they wear the long robe */
export function heroFinish(parts, id, hero, long){
  const own = OWN[hero] && OWN[hero][id], F = own || FINISH[id]; if (!F) return;
  const U = { uFinT: TIME, ...(F.paint ? { uFinPic: { value: picture(F) } } : {}), ...(own ? { uLong: { value: long ? 1 : 0 } } : {}) }, seen = new Set();
  const patch = (m) => {
    if (!m || seen.has(m) || !m.userData.heroWear || m.transparent) return;
    seen.add(m);
    const base = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      base.call(m, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vFinN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFinN = normal;');
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'varying vec3 vFinN;' + LIB + (F.span ? PIC(F.span) : '') + (F.lib || '') + 'void main() {\n  vec3 finGlow = vec3(0.0); float finCoat = 0.0;')
        // (on bare beskar a finish is a coat of paint: the mirror goes dull under it)
        .replace('float bare = beskarBare(diffuseColor.rgb);', 'float bare = beskarBare(diffuseColor.rgb) * (1.0 - 0.85 * finCoat);')
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float soft = uBeskar < 3.5 ? 1.0 : 0.0, px = max(length(dFdx(vHRest)), length(dFdy(vHRest))), t = uFinT;
          vec3 q = vHRest, n = vFinN / max(length(vFinN), 1e-6);
          if (uBeskar > 3.5 || (uBeskar > 1.5 && uBeskar < 2.5 && uRough > 0.82)){   // (plate, or woven cloth: styles.js MATERIALS)
            float up = clamp(q.y / 1.55, 0.0, 1.0);
            vec3 c = diffuseColor.rgb, glow = vec3(0.0);
            ${F.glsl}
            finCoat = smoothstep(0.03, 0.16, distance(c, diffuseColor.rgb)); diffuseColor.rgb = max(c, vec3(0.0)); finGlow = glow;
          }
        }`)
        .replace('#include <opaque_fragment>', 'outgoingLight += finGlow;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => key + '-fin-' + (own ? hero + '-' : '') + id;
    m.needsUpdate = true;
  };
  for (const p of parts) p.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(patch); });
}
