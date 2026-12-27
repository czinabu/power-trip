// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOVEN TRIM: a pattern along the hem of a hero's hanging cloth (cloth.js), and up its open sides, or one large emblem over
// the hem. They are what the ranks bring (data/rank-looks.js: the Jedi's ROBE TRIM, the Mando's CAPE TRIM, three of the
// trooper's KAMA TRIMS), so each one has to read from behind, a few steps away, in three flat shades.
//
// A pattern is drawn once on a small canvas (PATTERNS below: 512 across one repeat, 256 up from the band's foot) and laid
// on in the cloth's shader by the METRE, never by the thread, so it keeps its size on any robe and stays put however the
// cloth swings. Red on the canvas is the trim's own colour, green its shadow and blue its light. One shader variant does
// all of them.
//
// To add one: a drawing here with its size, and a row in data/rank-looks.js (or data/customize.js).

import * as THREE from 'three';

const W = 512, H = 256;                       // the band's picture; an emblem's is W by W, under it
const COL = '#f00', DARK = '#0f0', LIT = '#00f';
const TAU = Math.PI * 2;

/* ---------- drawing helpers: x along the hem, y up from the band's foot ---------- */
const rect = (g, x, y, w, h, c = COL) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function poly(g, pts, c = COL){ g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }
function line(g, pts, w, c = COL, join = 'miter'){ g.strokeStyle = c; g.lineWidth = w; g.lineJoin = join; g.lineCap = 'butt'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
const curve = (f, a, b, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
const rails = (g, w = 18) => { rect(g, 0, 10, W, w); rect(g, 0, H - 10 - w, W, w); };
/* two cords over and under each other: every line is laid with a shadow either side, then the ones that pass on top again,
   only where they cross (`over`: the x of those crossings) */
function plait(g, cords, w, over){
  const lay = f => { const p = curve(f, -20, W + 20, 96); line(g, p, w + 20, DARK, 'round'); line(g, p, w, COL, 'round'); line(g, p.map(([x, y]) => [x, y + w * 0.2]), w * 0.16, LIT, 'round'); };
  cords.forEach(lay);
  cords.forEach((f, i) => over[i].forEach(x => { g.save(); g.beginPath(); g.rect(x - W / over[i].length / 4, 0, W / over[i].length / 2, H); g.clip(); lay(f); g.restore(); }));
}

/* ---------- the patterns ----------
   foot: metres of bare cloth under the band, tall: the band's height, each: the length of one repeat, side: how much of it
   climbs the open sides (0 none), hem: 0 for the sides alone, mirror: it runs out from the middle both ways,
   col: a colour of its own (else the hero's), emblem: { y, r, draw } its middle over the hem, half its size, drawn on
   -1..1 (y up) */
const GLYPHS = [   // the old letters: a few strokes each, in a box 0..1
  [[[0, 1], [0, 0], [1, 0]], [[0.45, 1], [1, 1], [1, 0.42]]],
  [[[0, 0], [0.5, 1], [1, 0]], [[0.5, 0], [0.5, 0.5]]],
  [[[0, 1], [1, 1], [0, 0], [1, 0]]],
  [[[0, 0], [0, 1], [1, 1], [1, 0.5], [0.4, 0.5]], [[1, 0.2], [1, 0]]],
  [[[0, 1], [0.5, 0.5], [1, 1]], [[0.5, 0.5], [0.5, 0]], [[0, 0], [0.22, 0]], [[0.78, 0], [1, 0]]],
];
const bone = {   // the mythosaur's skull, for the cape: half of it, mirrored
  dome: [[0, 0.62], [0.2, 0.6], [0.34, 0.5], [0.4, 0.34], [0.36, 0.14], [0.27, 0.0], [0.24, -0.2], [0.17, -0.46], [0.1, -0.62], [0, -0.68]],
  horn: [[0.36, 0.44], [0.62, 0.36], [0.82, 0.12], [0.86, -0.18], [0.74, -0.52], [0.98, -0.2], [1.0, 0.16], [0.86, 0.5], [0.6, 0.7], [0.3, 0.7], [0.24, 0.58]],
  eye:  [[0.09, 0.2], [0.27, 0.3], [0.3, 0.12], [0.17, 0.02], [0.09, 0.06]],
  nose: [[0.02, -0.1], [0.08, -0.22], [0.06, -0.34], [0.02, -0.38]],
  tusk: [[0.24, -0.06], [0.4, -0.24], [0.4, -0.5], [0.28, -0.78], [0.31, -0.5], [0.24, -0.3]],
};
const both = (g, pts, c) => { poly(g, pts, c); poly(g, pts.map(([x, y]) => [-x, y]), c); };

const PATTERNS = {
  /* a plain hem, on any cloth that wears no other: the turned edge and the thread that holds it, in the cloth's own colour */
  sewn: { foot: 0.0, tall: 0.036, each: 0.1, side: 1, own: 1, draw: g => {
    rect(g, 0, 176, W, 13, '#0a0'); rect(g, 0, 189, W, 9, '#004');
    for (let i = 0; i < 6; i++) rect(g, 14 + i * W / 6, 112, 52, 22, '#0c0');
  } },
  /* the Jedi's */
  band: { foot: 0.022, tall: 0.1, each: 0.2, side: 1, draw: g => { rect(g, 0, 78, W, 100); rect(g, 0, 24, W, 22); rect(g, 0, 210, W, 22); } },
  key: { foot: 0.02, tall: 0.12, each: 0.24, side: 1, draw: g => {
    rails(g);
    for (let i = 0; i < 2; i++) line(g, [[14 + i * 256, 28], [14 + i * 256, 196], [212 + i * 256, 196], [212 + i * 256, 92], [104 + i * 256, 92], [104 + i * 256, 144], [150 + i * 256, 144]], 30);
  } },
  braid: { foot: 0.02, tall: 0.12, each: 0.24, side: 1, draw: g => {
    const y = s => x => H / 2 + s * 52 * Math.sin(x / W * TAU * 2);
    plait(g, [y(1), y(-1)], 44, [[0, 256, 512], [128, 384]]);
    rails(g, 16);
  } },
  script: { foot: 0.02, tall: 0.13, each: 0.26, side: 1, draw: g => {
    rails(g, 14);
    GLYPHS.forEach((G, i) => G.forEach(s => line(g, s.map(([x, y]) => [18 + i * 102.4 + x * 66, 70 + y * 116]), 21)));
  } },
  weave: { foot: 0.02, tall: 0.13, each: 0.26, side: 1, draw: g => {
    const zig = s => x => H / 2 + s * 70 * (Math.abs(((x / 128) % 2 + 2) % 2 - 1) * 2 - 1);
    plait(g, [zig(1), zig(-1)], 30, [[64, 320], [192, 448]]);
    for (let i = 0; i <= 4; i++) poly(g, [[i * 128, 160], [i * 128 + 26, 128], [i * 128, 96], [i * 128 - 26, 128]], LIT);
    rails(g, 16);
  } },
  dawn: { foot: 0.012, tall: 0.2, each: 0.4, side: 0, draw: g => {
    rect(g, 0, 4, W, 14);
    for (const cx of [0, 256, 512]){
      for (let i = 0; i < 9; i++){
        const a = Math.PI * (0.1 + 0.1 * i), far = i % 2 ? 158 : 206, c = Math.cos(a), s = Math.sin(a), w = 9;
        poly(g, [[cx + c * 72 - s * w, 26 + s * 72 + c * w], [cx + c * far, 26 + s * far], [cx + c * 72 + s * w, 26 + s * 72 - c * w]]);
      }
      g.fillStyle = COL; g.beginPath(); g.arc(cx, 26, 56, 0, Math.PI); g.fill();
      g.fillStyle = LIT; g.beginPath(); g.arc(cx, 26, 34, 0, Math.PI); g.fill();
    }
  } },

  // (across the ends of the traveller's scarf)
  ends: { foot: 0.045, tall: 0.075, each: 0.1, side: 0, draw: g => { rect(g, 0, 20, W, 66); rect(g, 0, 132, W, 30); rect(g, 0, 206, W, 30); } },

  /* the Mando's */
  edge: { foot: 0.0, tall: 0.09, each: 0.18, side: 1, draw: g => { rect(g, 0, 0, W, 150); rect(g, 0, 196, W, 28); } },
  chevrons: { foot: 0.02, tall: 0.05, each: 0.1, side: 0, draw: g => rect(g, 0, 40, W, 176),
    emblem: { y: 0.42, r: 0.24, draw: g => { for (let i = 0; i < 3; i++){ const y = 0.62 - i * 0.52; both(g, [[0, y + 0.3], [0.86, y - 0.12], [0.86, y - 0.4], [0, y + 0.02]], COL); } } } },
  knot: { foot: 0.02, tall: 0.05, each: 0.1, side: 0, draw: g => rect(g, 0, 40, W, 176),
    // two links through each other: over, under, over, under
    emblem: { y: 0.44, r: 0.27, draw: g => {
      const link = [[-0.36, 0], [-0.36, 0.62], [0, 0.94], [0.36, 0.62], [0.36, -0.62], [0, -0.94], [-0.36, -0.62], [-0.36, 0]], turn = link.map(([x, y]) => [y, -x]);
      const lay = p => { line(g, p, 0.31, '#000'); line(g, p, 0.19); };
      lay(link); lay(turn);
      for (const [x, y] of [[0.36, 0.36], [-0.36, -0.36]]){ g.save(); g.beginPath(); g.rect(x - 0.2, y - 0.2, 0.4, 0.4); g.clip(); lay(link); g.restore(); }
    } } },
  scales: { foot: 0.0, tall: 0.3, each: 0.44, side: 0, draw: g => {
    // three rows, each hung over the one below: pointed at the foot, and thinning out upward
    for (let r = 0; r < 3; r++) for (let i = -1; i < 5; i++){
      const w = 128, x = i * w + (r % 2 ? w / 2 : 0), y = 4 + r * 78, t = [0, 16, 34][r];
      poly(g, [[x + 5, y + 96], [x + 5, y + 44], [x + w / 2, y], [x + w - 5, y + 44], [x + w - 5, y + 96]], DARK);
      poly(g, [[x + 12 + t / 2, y + 90 - t], [x + 12 + t / 2, y + 48 + t / 3], [x + w / 2, y + 12 + t / 2], [x + w - 12 - t / 2, y + 48 + t / 3], [x + w - 12 - t / 2, y + 90 - t]]);
    }
  } },
  skull: { foot: 0.02, tall: 0.045, each: 0.09, side: 0, draw: g => rect(g, 0, 40, W, 176),
    emblem: { y: 0.44, r: 0.34, draw: g => { for (const k of ['horn', 'tusk', 'dome']) both(g, bone[k], COL); both(g, bone.eye, DARK); both(g, bone.nose, DARK); } } },

  // (the rally banner's: the skull in bone, between two lines)
  war: { foot: 0.045, tall: 0.022, each: 0.1, side: 0, col: 0xe6dac0, draw: g => rect(g, 0, 40, W, 176),
    emblem: { y: 0.3, r: 0.125, draw: g => { for (const k of ['horn', 'tusk', 'dome']) both(g, bone[k], COL); both(g, bone.eye, DARK); both(g, bone.nose, DARK); } } },

  /* the trooper's */
  // (four to a group, one group square behind him)
  bars: { foot: 0.03, tall: 0.15, each: 0.4, side: 0, draw: g => { rect(g, 0, 0, W, 22); for (let i = 0; i < 4; i++) for (const w of [0, W]) rect(g, w - 143 + i * 80, 52, 46, 196); } },
  laurel: { foot: 0.03, tall: 0.15, each: 0.3, side: 0, mirror: 1, draw: g => {
    line(g, [[-10, 128], [W + 10, 128]], 14);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]){
      const x = i * 102.4 + (s > 0 ? 51 : 0) - 30, L = [[0, 0], [22, 44], [66, 78], [118, 92], [104, 44], [62, 10]];
      poly(g, L.map(([a, b]) => [x + a, 128 + s * (b + 8)])); poly(g, L.map(([a, b]) => [x + a + W, 128 + s * (b + 8)])); poly(g, L.map(([a, b]) => [x + a - W, 128 + s * (b + 8)]));
    }
  } },
  rope: { foot: 0.03, tall: 0.11, each: 0.22, side: 1, col: 0xd9ab4c, draw: g => {
    rect(g, 0, 58, W, 140, DARK);
    for (let i = -1; i < 9; i++){ const x = i * 64; poly(g, [[x + 6, 64], [x + 44, 64], [x + 90, 128], [x + 122, 192], [x + 84, 192], [x + 40, 128]]); poly(g, [[x + 44, 98], [x + 54, 98], [x + 80, 140], [x + 70, 140]], LIT); }
    rails(g, 16);
  } },
  // (the command cloak's piping)
  piping: { foot: 0.02, tall: 0.05, each: 0.1, side: 1, draw: g => { rect(g, 0, 0, W, 110); rect(g, 0, 190, W, 40); } },
};
// the rows of the customizer, by the slot that asks for them, and what each option draws
export const TRIMS = {
  robetrim: { band: 'band', key: 'key', braid: 'braid', script: 'script', weave: 'weave', dawn: 'dawn' },
  neck: { scarf: 'ends' },
  capetrim: { edge: 'edge', chevrons: 'chevrons', knot: 'knot', scales: 'scales', skull: 'skull' },
  banner: { war: 'war' },
  kamatrim: { bars: 'bars', laurel: 'laurel', braid: 'rope' },
  cloak: { command: 'piping' },
};

/* ---------- the picture ---------- */
const made = new Map();
function picture(id){
  if (made.has(id)) return made.get(id);
  const P = PATTERNS[id], cv = document.createElement('canvas'), tall = P.emblem ? H + W : H;
  cv.width = W; cv.height = tall;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, tall);
  g.save(); g.beginPath(); g.rect(0, 2, W, H - 4); g.clip(); g.setTransform(1, 0, 0, -1, 0, H); P.draw(g); g.restore();
  if (P.emblem){ g.save(); g.setTransform(W * 0.47, 0, 0, -W * 0.47, W / 2, H + W / 2); P.emblem.draw(g); g.restore(); }
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  t.userData.share = H / tall;
  made.set(id, t);
  return t;
}

/* ---------- on the cloth ----------
   the pattern a hero's look asks for in `slot`, or null */
export const trimOf = (parts, slot) => (typeof document === 'undefined' ? null : (TRIMS[slot] || {})[parts[slot]]) || null;

/* where every particle sits on the cloth, in metres: along the hem from its middle, up from the hem, in from the nearer
   side; and 1 on the outside, 0 on the lining. The width is taken past its folds (straight across a cape, in a few long
   steps round a robe), so a pattern looks its size from outside and does not squeeze into the valleys. Returns half of it */
function measure(C, both){
  const { W: w, Hn: h, n, local } = C, at = new Float32Array(n * 2 * 4);
  const hem = (h - 1) * w, steps = Math.min(w - 1, 8), across = local[hem].distanceTo(local[hem + w - 1]);
  let round = 0;
  for (let i = 0; i < steps; i++) round += local[hem + Math.round(i / steps * (w - 1))].distanceTo(local[hem + Math.round((i + 1) / steps * (w - 1))]);
  const half = (across > round * 0.6 ? across : round) / 2;
  for (let c = 0; c < w; c++){
    let up = 0; const u = c / (w - 1) * 2 - 1;
    for (let r = h - 1; r >= 0; r--){
      if (r < h - 1) up += local[r * w + c].distanceTo(local[(r + 1) * w + c]);
      for (const side of [0, 1]){ const i = (r * w + c + side * n) * 4; at[i] = u * half; at[i + 1] = up; at[i + 2] = (1 - Math.abs(u)) * half; at[i + 3] = both || side === C.outer ? 1 : 0; }
    }
  }
  C.mesh.geometry.setAttribute('trimAt', new THREE.BufferAttribute(at, 4));
  return half;
}

/* the trim this look wears in `slot`, put on cloth C (nothing, when it wears none). key: the cloth's material (it gets one
   of its own here, since no two pieces are the same width); color: the material whose colour the trim takes. `scale`:
   smaller on a small piece (a tabard's tail); `sides` false: none up its sides, whatever the pattern says; `both`: on both
   its faces (a banner); `over`: more for the cloth's material (styles.js mat) */
const SEWN = { robetrim: ['plain', 'none'], capetrim: ['plain', 'none'], kamatrim: ['plain'] };   // (what each slot calls bare cloth)
let _n = 0;
export function wearTrim(k, C, slot, key, color, { scale = 1, sides = true, both = false, over = {} } = {}){
  const id = trimOf(k.parts, slot) || (SEWN[slot] && typeof document !== 'undefined' && SEWN[slot].includes(k.parts[slot] || 'plain') ? 'sewn' : null);
  if (!id) return C;
  if (key) C.mesh.material = k.mat(key, { ...(C.mesh.geometry.attributes.color ? { paint: 1 } : {}), ...over, trim: ++_n });
  C.mesh.userData.threadSlot = slot;
  return putTrim(C, id, k.mat(color).color, scale, sides, both);
}
function putTrim(C, id, color, scale, sides, both){
  const P = PATTERNS[id], m = C.mesh.material, half = measure(C, both), E = P.emblem;
  const tex = picture(id), col = P.own ? m.color : P.col != null ? new THREE.Color(P.col) : color;
  // (a whole number of repeats from side to side, so both ends finish alike)
  const each = 2 * half / Math.max(1, Math.round(2 * half / (P.each * scale)));
  const U = { uTrimMap: { value: tex }, uTrimCol: { value: col },
    uTrimB: { value: new THREE.Vector4(P.foot * scale, P.tall * scale, each, sides ? P.side : 0) },
    uThread: { value: new THREE.Vector4(0, 0, 0, 0) },   // (the Jedi's path: dyeThread, below)
    uTrimE: { value: new THREE.Vector4(E ? E.y : 0, E ? Math.min(E.r, half * 0.94) : 0, tex.userData.share, P.mirror || 0) } };
  C.mesh.userData.thread = U.uThread;
  const base = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (base) base.call(m, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec4 trimAt;\nvarying vec4 vTrim;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTrim = trimAt;');
    sh.fragmentShader = `varying vec4 vTrim;
      uniform sampler2D uTrimMap;
      uniform vec3 uTrimCol;
      uniform vec4 uThread;        // the edge's own dye, and how wide it is (0: none)
      uniform vec4 uTrimB, uTrimE;   // the band: foot, height, repeat, up the sides. The emblem: its middle, half its size, the band's share of the picture, mirrored
      vec3 trimBand(float along, float up){
        float b = (up - uTrimB.x) / uTrimB.y;
        return texture2D(uTrimMap, vec2(along / uTrimB.z, (1.0 - clamp(b, 0.0, 1.0)) * uTrimE.z)).rgb * step(0.0, b) * step(b, 1.0);
      }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        // (both ways read, then one kept: a jump in the coordinate would blur a line along the mitre)
        vec3 low = trimBand(mix(vTrim.x, abs(vTrim.x), uTrimE.w), vTrim.y), side = trimBand(vTrim.y, vTrim.z);
        vec3 t = mix(low, side, uTrimB.w * step(vTrim.z, vTrim.y));
        vec2 e = vec2(vTrim.x, vTrim.y - uTrimE.x) / max(uTrimE.y, 1e-3);
        vec3 mark = texture2D(uTrimMap, vec2(e.x * 0.47 + 0.5, uTrimE.z + (0.5 - clamp(e.y, -1.05, 1.05) * 0.47) * (1.0 - uTrimE.z))).rgb;
        t = max(t, mark * step(1e-3, uTrimE.y) * step(max(abs(e.x), abs(e.y)), 1.04));
        t *= step(0.5, vTrim.w);
        float fold = 1.0;
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
          fold = clamp(vColor.r, 0.0, 1.5);
        #endif
        vec3 dye = (uTrimCol * t.r + uTrimCol * 0.3 * t.g + min(uTrimCol * 1.45 + 0.05, vec3(1.0)) * t.b) * fold;
        diffuseColor.rgb = diffuseColor.rgb * (1.0 - min(t.r + t.g + t.b, 1.0)) + dye;
        diffuseColor.rgb = mix(diffuseColor.rgb, uThread.rgb * fold, step(vTrim.y, uThread.w) * step(0.5, vTrim.w) * step(1e-4, uThread.w));
      }`);
  };
  m.customProgramCacheKey = () => key + '-trim';
  m.needsUpdate = true;
  return C;
}

/* THE THREAD OF A JEDI'S PATH (data/jedi-paths.js, game/jedi-path-show.js): the very bottom of every hem the robe trim is woven
   on (never up an open front, where it would shout), dyed in the path's colour under whatever trim is worn, wider once they are deep in it. A uniform, so it can change in
   the middle of a fight with nothing rebuilt. col null: none. A look that hides it (`paththread`) is left alone */
const THREAD = { lean: 0.013, deep: 0.024 };
const _dye = new THREE.Color();
export function dyeThread(model, col, deep){
  const J = model.look && model.look.jedi;
  const off = col == null || (J && (J.parts.paththread === 'hidden' || J.world === 'mustafar'));   // (the EMBER HEM is burnt away there: nothing left to dye)
  if (!off) _dye.setHex(col);
  for (const C of model.cloth || []){
    const u = C.mesh.userData.thread;
    if (u && C.mesh.userData.threadSlot === 'robetrim') u.value.set(_dye.r, _dye.g, _dye.b, off ? 0 : deep ? THREAD.deep : THREAD.lean);
  }
}
