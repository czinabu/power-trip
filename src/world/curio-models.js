// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CURIOSITIES' SHAPES (data/curios.js says which stands where, world/curios.js puts them down). Each maker draws one round (0, 0)
// on the floor with its front toward +z, out of plain boxes, turned pieces and small painted plates, and says what of it is solid:
//   K.box/cyl/ball/cone/lathe/ring   a still piece, baked into the arena with everything else (it costs no draw of its own)
//   K.plate(key, w, h, px, draw, …)  a flat plate with something drawn on it (its own draw: one or two a map at most)
//   K.live(fn, x, y, z)              a small group that moves: fn draws it; the maker's returned step(t, C) moves it, where
//                                    C = { d, x, z } the hero's distance and place as the piece sees them, open: seen by a Jedi
//   K.solid(x, z, hx, hz, h, o)      its collision. Nothing here is lit by a light: what glows, glows by its material

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const std = (color, m = 0.1, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: m, ...o });
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const TAU = Math.PI * 2;
const plates = new Map();   // a plate's picture, painted once and kept (arenas are rebuilt often)

export function curioKit(){
  const root = new THREE.Group(), solids = [];
  let into = root;
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, s) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    if (s) m.scale.set(...s);
    m.castShadow = m.receiveShadow = true; into.add(m); return m;
  };
  return {
    root, solids,
    box: (w, h, d, mat, ...at) => put(new THREE.BoxGeometry(w, h, d), mat, ...at),
    cyl: (rt, rb, h, seg, mat, ...at) => put(new THREE.CylinderGeometry(rt, rb, h, seg), mat, ...at),
    ball: (r, mat, x, y, z, s, seg = 12) => put(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), mat, x, y, z, 0, 0, 0, s),
    rock: (r, mat, x, y, z, s, ry = 0.4) => put(new THREE.DodecahedronGeometry(r, 0), mat, x, y, z, 0.3, ry, 0.1, s),
    lathe: (pts, mat, x, y, z, seg = 16, from = 0, len = TAU, ...r) => put(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg, from, len), mat, x, y, z, ...r),
    ring: (r, tube, mat, x, y, z, rx, ry, rz, arc = TAU, s) => put(new THREE.TorusGeometry(r, tube, 6, 16, arc), mat, x, y, z, rx, ry, rz, s),
    tube: (pts, r, mat, seg = 12) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6), mat, 0, 0, 0),
    plate(key, w, h, px, draw, x, y, z, rx = 0, ry = 0, rz = 0, o = {}){   // (o.lit: how much of its own light it has, so it can be read in the shade)
      if (!plates.has(key)){
        const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w);
        draw(cv.getContext('2d'), cv.width, cv.height);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plates.set(key, t);
      }
      const m = put(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: plates.get(key), emissive: 0xffffff, emissiveMap: plates.get(key), emissiveIntensity: o.lit ?? 0.42, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, rx, ry, rz);
      m.castShadow = false; m.userData.noBake = true; return m;
    },
    live(fn, x = 0, y = 0, z = 0){   // (each material's pieces laid into one mesh)
      const g = new THREE.Group(), was = into; into = g; fn(); into = was;
      const by = new Map();
      for (const m of [...g.children]){ if (m.userData.noBake) continue; m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; q.applyMatrix4(m.matrix); by.set(m.material, [...(by.get(m.material) || []), q]); g.remove(m); }
      for (const [mat, list] of by){ const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = !mat.isMeshBasicMaterial; g.add(m); }
      g.position.set(x, y, z); g.userData.noBake = true; into.add(g); return g;
    },
    solid: (x, z, hx, hz, h, o = {}) => solids.push({ x, z, hx, hz, h, box: true, ...o }),
  };
}

/* ---------------- things to draw on a plate ---------------- */
function dice(seed){ let s = seed; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; }
// lines of an old hand nobody in the story reads: short strokes in rows, always the same ones
function glyphs(c, x, y, w, size, gap, col, seed, repeat){
  const word = [], R = dice(seed); for (let i = 0; i < (repeat || 40); i++) word.push(R() < 0.18 ? null : [0, 1, 2, 3].map(() => [R(), R(), R(), R()].map(v => Math.round(v * 2) / 2)));
  c.strokeStyle = col; c.lineWidth = Math.max(1.5, size * 0.13); c.lineCap = 'round';
  for (let px = x, i = 0; px + size * 0.7 <= x + w; px += size * 0.7 + gap, i++){
    const g = word[i % word.length]; if (!g) continue;
    c.beginPath(); for (const [a, b, d, e] of g.slice(0, 3)){ c.moveTo(px + a * size * 0.6, y + b * size); c.lineTo(px + d * size * 0.6, y + e * size); } c.stroke();
  }
}
const say = (c, text, x, y, px, col, o = {}) => { c.fillStyle = col; c.font = `${o.w || 700} ${px}px ${o.font || '"Barlow Condensed", "Arial Narrow", Arial, sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y); };
function rough(c, pts, wob, R){ c.beginPath(); pts.forEach(([x, y], i) => { const a = x + (R() - 0.5) * wob, b = y + (R() - 0.5) * wob; i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); }

/* ---------------- the pieces ---------------- */
const STONE = 0x8d8272, RUST = 0x7a4a30, STEEL = 0x6c7580, DARK = 0x23262b, BONE = 0xd8ccb0, WOOD = 0x6b4a30, BRASS = 0xb08a3e;

export const MAKE = {
  mantra(K){
    const a = std(0xa08a68), b = std(0x83705a), dark = std(0x4c3f32);
    K.box(2.1, 0.22, 1.7, b, 0, 0.11, 0.25); K.box(1.5, 0.34, 0.6, a, 0, 0.3, -0.35);
    K.box(1.24, 1.9, 0.3, a, 0, 1.4, -0.35); K.cyl(0.62, 0.62, 0.3, 18, a, 0, 2.35, -0.35, Math.PI / 2, 0, 0);
    K.plate('mantra', 1.06, 1.9, 384, (c, w, h) => { for (let r = 0; r < 10; r++) glyphs(c, w * 0.06, h * 0.05 + r * h * 0.093, w * 0.9, h * 0.055, 7, 'rgba(44,30,20,.95)', 77, 11); }, 0, 1.55, -0.195);
    for (const s of [-1, 1]) K.ball(0.17, dark, s * 0.24, 0.215, 0.62, [1, 0.09, 1.35]);   // where people have knelt
    for (const [x, h] of [[-0.62, 0.2], [-0.48, 0.12], [0.6, 0.16]]){ K.cyl(0.045, 0.05, h, 8, std(0xe8dcc0), x, 0.47 + h / 2, -0.2); }
    K.solid(0, 0.25, 1.05, 0.85, 0.22, { climbable: true }); K.solid(0, -0.35, 0.75, 0.3, 2.6);
  },
  hat(K){
    const r = std(0x3a3234), cloth = std(0x5e3a78), burnt = std(0x1c1618), gold = std(0xc89a3c, 0.5);
    K.rock(0.72, r, 0, 0.42, 0, [1.05, 0.72, 0.85]); K.box(0.9, 0.1, 0.7, r, 0, 0.88, 0);
    const pts = [[0.17, 0], [0.18, 0.1], [0.15, 0.26], [0.19, 0.5], [0.28, 0.74], [0.24, 0.84], [0.001, 0.86]];
    K.lathe(pts, cloth, 0, 0.93, 0, 14, -1.1, TAU * 0.68); K.lathe(pts, burnt, 0, 0.93, 0, 14, -1.1 + TAU * 0.68, TAU * 0.32);
    K.ring(0.182, 0.022, gold, 0, 1.0, 0, Math.PI / 2, 0, 0); K.ring(0.282, 0.018, gold, 0, 1.67, 0, Math.PI / 2, 0, 0);
    K.box(0.07, 0.62, 0.02, gold, 0, 1.31, 0.215, 0.14); K.ball(0.05, std(0x9a2f3a, 0.4), 0, 1.52, 0.27);
    for (const s of [-1, 1]) K.box(0.1, 0.46, 0.03, s > 0 ? burnt : cloth, s * 0.19, 0.93, 0.16, -0.75, 0, s * 0.2);   // the two bands that hung over the ears
    K.solid(0, 0, 0.62, 0.52, 0.93);
  },
  mask(K){
    const st = std(0x6a6c74), pale = std(0xa3a6ad), slit = std(0x14151a);
    const was = K.root, g = new THREE.Group();
    // drawn upright, then the whole head is laid over and sunk
    const H = curioKit();
    H.ball(1.5, st, 0, 0, -0.45, [1.02, 1.28, 1]);                                  // the hood
    H.ring(1.34, 0.17, st, 0, 0, 0.5, 0, 0, 0, TAU, [1, 1.2, 1]);
    H.lathe([[0.72, -1.35], [1.0, -0.75], [1.12, 0.1], [1.06, 0.75], [0.6, 1.25], [0.001, 1.34]], pale, 0, 0, 0.32, 12, -Math.PI / 2, Math.PI);   // the plate
    H.lathe([[1.1, 0.12], [1.16, 0.15], [1.15, 0.4], [1.08, 0.44]], slit, 0, 0, 0.32, 14, -1.25, 2.5); H.lathe([[1.1, 0.44], [1.2, 0.46], [1.17, 0.58], [1.05, 0.6]], st, 0, 0, 0.32, 14, -1.3, 2.6);   // one long slit, and the brow over it
    H.box(0.17, 1.1, 0.2, slit, 0, -0.42, 1.34, 0.2); for (const s of [-1, 1]) H.box(0.12, 0.85, 0.16, st, s * 0.5, -0.45, 1.2, 0.2, s * 0.45, s * 0.1);
    g.add(H.root); g.position.set(0, 1.18, -0.1); g.rotation.set(-0.38, 0.2, 0.42); was.add(g);
    K.box(1.1, 0.42, 0.5, pale, -1.5, 0.2, 1.35, 0, 0.5, 0.1); K.rock(0.55, st, 1.75, 0.25, 0.95, [1.2, 0.7, 1]);
    K.box(1.5, 0.6, 0.35, st, 0.3, 0.28, 1.75); for (let i = 0; i < 7; i++) K.box(0.07, 0.34, 0.05, slit, -0.25 + i * 0.18, 0.3, 1.92, 0, 0, i % 2 ? 0.5 : -0.4);   // the name, struck out
    K.solid(0, -0.1, 1.75, 1.45, 2.7); K.solid(0.3, 1.75, 0.75, 0.2, 0.58); K.solid(1.75, 0.95, 0.5, 0.45, 0.6);
  },
  boots(K){
    const ice = std(0xa9cfe2, 0.05), deep = std(0x7fb0cc, 0.05), boot = std(0x8a5a38), sole = std(0x3a2c24), bone = std(BONE);
    K.box(1.5, 3.5, 0.9, deep, 0, 1.75, -0.6); K.rock(0.85, ice, -0.65, 0.5, -0.5, [1, 1, 0.8]); K.rock(0.7, ice, 0.75, 0.4, -0.55, [1, 1.3, 0.9], 1.2);
    K.box(1.7, 0.75, 1.7, ice, 0, 3.4, 0.05, 0.12); K.box(1.0, 0.4, 0.8, deep, 0.05, 3.0, 0.32, 0.1);
    for (const [x, y, z, h] of [[-0.62, 2.72, 0.6, 0.6], [0.66, 2.75, 0.5, 0.75], [0.5, 2.85, 0.78, 0.4], [-0.45, 2.85, 0.8, 0.45]]) K.cyl(0.09, 0.005, h, 6, ice, x, y, z);
    for (const s of [-1, 1]){   // upside down: the sole in the ice, the empty top hanging open
      const x = s * 0.2, z = 0.42 + s * 0.04;
      K.box(0.21, 0.07, 0.5, sole, x, 2.76, z + 0.07); K.box(0.2, 0.17, 0.46, boot, x, 2.64, z + 0.07); K.cyl(0.12, 0.145, 0.58, 9, boot, x, 2.31, z - 0.06, 0, 0, s * 0.05); K.ring(0.14, 0.035, std(0xe0d8c8), x + s * 0.014, 2.03, z - 0.06, Math.PI / 2, 0, 0);
    }
    for (let i = 0; i < 5; i++) K.ring(0.34 - i * 0.025, 0.028, bone, -0.55 + i * 0.17, 0.05, 0.75, 0, Math.PI / 2, 0, Math.PI);   // supper, last week
    K.tube([[-0.65, 0.38, 0.75], [-0.1, 0.4, 0.75], [0.4, 0.2, 0.8]], 0.035, bone);
    K.solid(0, -0.6, 0.95, 0.45, 3.5); K.solid(-0.2, 0.75, 0.45, 0.35, 0.4, { climbable: true });
  },
  eyes(K){
    const sand = std(0xb8925e), hull = std(0x7c7a78, 0.6), in_ = std(0x0b0a0a);
    K.ball(1.5, sand, 0, -0.35, -0.35, [1.15, 0.72, 0.9], 14); K.ball(0.7, sand, -1.1, -0.2, 0.35, [1.1, 0.7, 1]); K.ball(0.7, sand, 1.15, -0.2, 0.3, [1, 0.6, 1.1]);
    K.box(2.3, 0.12, 1.5, hull, 0.1, 1.12, 0.05, 0.3, 0.1, 0.09); K.box(0.12, 0.12, 1.4, std(0x56504c, 0.6), -0.55, 1.22, 0.05, 0.3, 0.1, 0.09); K.box(0.12, 0.12, 1.4, std(0x56504c, 0.6), 0.6, 1.3, 0.05, 0.3, 0.1, 0.09);
    K.ball(0.62, in_, 0, 0.44, 0.52, [1.35, 0.72, 0.75], 14);   // the hollow under it
    const eyes = K.live(() => { for (const s of [-1, 1]) K.ball(0.062, glow(0xff2a18), s * 0.2, 0, 0, [1.25, 0.8, 0.5]); }, 0, 0.5, 0.97);
    K.solid(0, -0.2, 1.35, 0.95, 1.2); K.solid(0, 0.3, 1.6, 0.4, 0.4, { climbable: true });
    // it blinks when it likes, looks where you stand, and when you are right on top of it the eyes sink
    return (t, C) => { const k = t % 5.3, shut = k < 0.13 || (k > 0.34 && k < 0.45); eyes.scale.y = shut ? 0.06 : 1; eyes.position.x = Math.max(-0.12, Math.min(0.12, C.x * 0.03)); eyes.position.y = 0.5 - Math.max(0, 1.6 - C.d) * 0.12; };
  },
  broom(K){
    const w = std(0xd6dce0, 0.15), g = std(0x9aa4ac, 0.2), dark = std(0x2b3138), blue = std(0x3f6ea8), gold = std(0xe0b040, 0.6);
    K.box(1.0, 2.1, 0.06, g, 0, 1.05, -0.32); for (const s of [-1, 1]) K.box(0.06, 2.1, 0.62, w, s * 0.5, 1.05, -0.03);
    for (const y of [0.05, 1.45, 2.1]) K.box(1.06, 0.07, 0.62, w, 0, y, -0.03); K.box(0.94, 1.95, 0.03, dark, 0, 1.05, -0.27);
    K.box(0.96, 1.96, 0.05, w, 0.94, 1.05, 0.56, 0, -1.15, 0); K.box(0.7, 0.1, 0.06, blue, 0.94, 1.75, 0.57, 0, -1.15, 0);   // the door, left open
    K.plate('n99', 0.5, 0.36, 192, (c, W, H) => say(c, '99', W / 2, H / 2, H * 0.95, '#2b3a4a'), 0, 2.32, 0.16); K.box(0.62, 0.42, 0.05, w, 0, 2.32, 0.12);
    K.cyl(0.17, 0.13, 0.32, 12, g, -0.22, 0.25, 0.02); K.ring(0.17, 0.012, dark, -0.22, 0.42, 0.02, 1.2, 0, 0, Math.PI);
    K.cyl(0.018, 0.018, 1.25, 6, std(0x8a7a5a), 0.22, 0.78, -0.02, 0.09, 0, -0.1); K.box(0.32, 0.16, 0.09, std(0x4e5a66), 0.16, 0.16, 0.04);
    K.box(0.02, 0.2, 0.01, blue, -0.1, 1.93, 0.08, 0, 0, 0.22); K.box(0.02, 0.2, 0.01, blue, 0.1, 1.93, 0.08, 0, 0, -0.22);   // his friend's medal, on its ribbon
    K.cyl(0.095, 0.095, 0.025, 16, gold, 0, 1.76, 0.09, Math.PI / 2, 0, 0); K.cyl(0.05, 0.05, 0.035, 5, w, 0, 1.76, 0.095, Math.PI / 2, 0, 0);
    K.solid(0, 0, 0.56, 0.36, 2.5); K.solid(0.94, 0.56, 0.24, 0.42, 2.0);
  },
  fives(K){
    const s = std(0x7e8894, 0.4), d = std(0x545e6a, 0.4), y = std(0xc0982e);
    K.box(2.2, 2.3, 0.22, s, 0, 1.15, 0); for (const x of [-1.08, 1.08]) K.box(0.18, 2.5, 0.34, d, x, 1.25, 0); K.box(2.3, 0.2, 0.34, d, 0, 2.4, 0); K.box(2.3, 0.3, 0.5, d, 0, 0.15, 0);
    for (const x of [-0.92, 0.92]) for (const h of [0.5, 2.1]) K.cyl(0.04, 0.04, 0.03, 6, y, x, h, 0.12, Math.PI / 2, 0, 0);
    K.plate('fives', 1.5, 1.0, 512, (c, w, h) => {
      const R = dice(5555); c.lineCap = 'round';
      const five = (x, top, k) => { const pts = [[1, 0], [0.12, 0.02], [0.08, 0.44], [0.6, 0.38], [0.95, 0.62], [0.8, 0.92], [0.05, 0.98]].map(([a, b]) => [x + a * k * 0.56, top + b * k]);
        for (const [col, lw, dx] of [['rgba(18,22,28,.9)', 9, 2], ['#e6edf2', 5, 0], ['#ffffff', 2, -1]]){ c.strokeStyle = col; c.lineWidth = lw; rough(c, pts.map(([a, b]) => [a + dx, b + dx]), 5, R); } };
      for (let i = 0; i < 4; i++) five(w * (0.08 + i * 0.225), h * (0.1 + (i % 2) * 0.03), h * 0.5);
      say(c, 'he was right', w * 0.62, h * 0.82, h * 0.13, '#dfe7ec', { w: 400, font: '"Segoe Print", "Comic Sans MS", cursive' });
    }, 0, 1.4, 0.118);
    K.solid(0, 0, 1.18, 0.24, 2.5);
  },
  target(K){
    const post = std(WOOD), bag = std(0x8d8160), bag2 = std(0x7a7052), board = std(0xd8d0ba);
    for (const s of [-1, 1]) K.box(0.12, 2.5, 0.12, post, s * 0.9, 1.25, -0.12); K.box(1.7, 2.0, 0.07, board, 0, 1.45, 0);
    K.plate('target', 1.66, 1.96, 512, (c, w, h) => {
      c.strokeStyle = 'rgba(150,40,30,.55)'; c.lineWidth = 5; for (const r of [0.2, 0.33, 0.46]){ c.beginPath(); c.arc(w / 2, h * 0.45, w * r, 0, TAU); c.stroke(); }
      c.fillStyle = '#22262c'; c.beginPath(); c.ellipse(w / 2, h * 0.24, w * 0.085, h * 0.085, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(w * 0.33, h * 0.42); c.quadraticCurveTo(w / 2, h * 0.27, w * 0.67, h * 0.42); c.lineTo(w * 0.65, h * 0.68); c.lineTo(w * 0.6, h * 0.96); c.lineTo(w * 0.4, h * 0.96); c.lineTo(w * 0.35, h * 0.68); c.closePath(); c.fill();
      const R = dice(1977); let n = 0;
      for (let i = 0; n < 30 && i < 900; i++){ const x = R() * w, y = R() * h, in_ = x > w * 0.26 && x < w * 0.74 && y > h * 0.1; if (in_ || x < 14 || x > w - 14 || y < 14 || y > h - 14) continue; n++;
        const g = c.createRadialGradient(x, y, 2, x, y, 19); g.addColorStop(0, '#0a0807'); g.addColorStop(0.42, '#1c1410'); g.addColorStop(1, 'rgba(60,40,24,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 19, 0, TAU); c.fill(); }
    }, 0, 1.45, 0.045);
    for (let i = 0; i < 4; i++) K.ball(0.3, i % 2 ? bag : bag2, -0.84 + i * 0.56, 0.15, 0.22, [1.05, 0.52, 0.7]); for (let i = 0; i < 3; i++) K.ball(0.3, i % 2 ? bag2 : bag, -0.56 + i * 0.56, 0.4, 0.18, [1.05, 0.5, 0.66]);
    K.solid(0, 0.05, 1.05, 0.38, 2.5);
  },
  drain(K){
    const s = std(0x565d66, 0.4), d = std(0x363c44, 0.4), wet = std(0x12161a, 0.2), skin = std(0x6e5a48), lid = std(0x584536);
    for (const [x, z, w, l] of [[0, -0.75, 1.7, 0.2], [0, 0.75, 1.7, 0.2], [-0.75, 0, 0.2, 1.7], [0.75, 0, 0.2, 1.7]]) K.box(w, 0.42, l, s, x, 0.21, z);
    K.box(1.4, 0.04, 1.4, wet, 0, 0.16, 0); for (const x of [-0.5, -0.28, 0.42, 0.6]) K.box(0.07, 0.06, 1.4, d, x, 0.38, 0);
    K.box(0.07, 0.06, 0.8, d, 0.2, 0.52, -0.5, 0.5, 0.2, 0); K.box(0.07, 0.06, 0.7, d, -0.04, 0.5, 0.55, -0.5, -0.15, 0);   // two bars, bent up from below
    K.cyl(0.42, 0.42, 0.02, 14, std(0x56684a), 0.62, 0.012, 1.02);
    const neck = K.live(() => { K.tube([[0, -0.75, 0], [0.05, -0.45, -0.05], [-0.04, -0.2, -0.03], [0, 0, 0]], 0.075, skin); }, 0.08, 0.9, 0);
    const eye = K.live(() => { K.ball(0.2, skin, 0, 0, -0.02); K.ball(0.16, std(0xf0d070), 0, 0, 0.08); K.ball(0.07, std(0x120a08), 0, 0, 0.21, [0.7, 1.4, 0.5]); K.ball(0.208, lid, 0, 0.04, -0.04, [1.02, 1, 1]); }, 0.08, 0.95, 0);
    K.solid(0, 0, 0.85, 0.85, 0.44, { climbable: true });
    // it turns to whoever is near, and goes back down a little way when they come close
    return (t, C) => { const y = 0.95 - Math.max(0, 2.2 - C.d) * 0.16 + Math.sin(t * 1.3) * 0.03, a = Math.atan2(C.x - 0.08, C.z), b = C.d < 14 ? a : Math.sin(t * 0.4) * 1.2;
      let k = b - eye.rotation.y; k = Math.atan2(Math.sin(k), Math.cos(k)); eye.rotation.y += k * 0.08; eye.position.y = y; neck.position.y = y - 0.05; };
  },
  dejarik(K){
    const w = std(0xc8ccd0, 0.2), d = std(0x3a4048, 0.3), pad = std(0x7a3f30), fur = std(0x6a4526);
    K.cyl(0.2, 0.42, 0.72, 12, d, 0, 0.36, 0); K.cyl(0.78, 0.72, 0.12, 20, w, 0, 0.78, 0);
    K.plate('dejarik', 1.44, 1.44, 256, (c, W) => { const m = W / 2; for (const [r0, r1, o] of [[0.96, 0.66, 0], [0.66, 0.34, 1]]) for (let i = 0; i < 12; i++){ c.beginPath(); c.arc(m, m, m * r0, i * TAU / 12, (i + 1) * TAU / 12); c.arc(m, m, m * r1, (i + 1) * TAU / 12, i * TAU / 12, true); c.closePath(); c.fillStyle = (i + o) % 2 ? '#2b3a34' : '#d6d2b0'; c.fill(); } c.beginPath(); c.arc(m, m, m * 0.34, 0, TAU); c.fillStyle = '#d6d2b0'; c.fill(); }, 0, 0.846, 0, -Math.PI / 2);
    const holo = (c) => glow(c, { transparent: true, opacity: 0.62 }), blue = holo(0x7fd0ff), green = holo(0xb6ff9a);
    const men = K.live(() => { [[0.5, 0.1, blue, 0], [-0.42, 0.34, blue, 1], [0.1, -0.52, blue, 2], [-0.56, -0.1, green, 1], [0.22, 0.14, green, 2]].forEach(([x, z, m, k]) => {
      if (k === 0){ K.cyl(0.03, 0.07, 0.16, 7, m, x, 0.08, z); K.ball(0.05, m, x, 0.2, z); for (const s of [-1, 1]) K.cyl(0.012, 0.02, 0.15, 5, m, x + s * 0.075, 0.13, z, 0, 0, s * -0.7); }
      else if (k === 1){ K.ball(0.07, m, x, 0.08, z, [1, 0.8, 1.4]); K.cyl(0.018, 0.035, 0.15, 6, m, x, 0.17, z + 0.06, 0.4); K.ball(0.035, m, x, 0.25, z + 0.09); }
      else { K.cyl(0.075, 0.05, 0.13, 7, m, x, 0.075, z); K.ball(0.055, m, x, 0.17, z, [1.4, 0.8, 1]); K.cyl(0.004, 0.02, 0.09, 5, m, x, 0.24, z); } }); }, 0, 0.86, 0);
    K.cyl(0.26, 0.3, 0.44, 12, pad, -1.12, 0.22, 0.1);                                     // your seat
    K.box(1.0, 0.44, 0.95, d, 1.35, 0.22, -0.05); K.box(1.02, 0.12, 0.97, fur, 1.35, 0.48, -0.05); K.box(0.16, 1.1, 1.0, d, 1.86, 0.85, -0.05); for (let i = 0; i < 9; i++) K.cyl(0.004, 0.02, 0.13, 4, fur, 0.95 + (i % 5) * 0.19, 0.57, -0.42 + (i % 3) * 0.34, 0.5 - i * 0.15, 0, 0.4 - (i % 4) * 0.3);
    K.solid(0, 0, 0.76, 0.76, 0.85); K.solid(-1.12, 0.1, 0.28, 0.28, 0.44, { climbable: true }); K.solid(1.4, -0.05, 0.55, 0.5, 0.54);
    return (t) => { men.position.y = 0.86 + Math.sin(t * 2) * 0.006; men.visible = Math.sin(t * 7.3) + Math.sin(t * 3.1) > -1.92; };
  },
  array(K){
    const w = std(WOOD), d = std(0x4a3222), felt = std(0x2f5a44), coin = std(BRASS, 0.6);
    K.cyl(0.12, 0.3, 0.72, 8, d, 0, 0.36, 0); K.cyl(0.7, 0.7, 0.08, 14, w, 0, 0.76, 0); K.cyl(0.62, 0.62, 0.02, 14, felt, 0, 0.805, 0);
    const card = (key, x, rz, draw) => K.plate('sabacc-' + key, 0.24, 0.36, 128, (c, W, H) => { c.fillStyle = '#efe6cf'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 14); c.fill(); c.strokeStyle = '#7a2d2a'; c.lineWidth = 5; c.stroke(); draw(c, W, H); }, x, 0.825, 0.24, -Math.PI / 2, 0, rz);
    card('two', -0.27, 0.16, (c, W, H) => { say(c, '2', W / 2, H * 0.28, H * 0.34, '#1f5a86'); for (const s of [-1, 1]){ c.fillStyle = '#1f5a86'; c.beginPath(); c.arc(W / 2 + s * W * 0.17, H * 0.68, W * 0.1, 0, TAU); c.fill(); } });
    card('three', 0, 0, (c, W, H) => { say(c, '3', W / 2, H * 0.28, H * 0.34, '#1f5a86'); for (const s of [-1, 0, 1]){ c.fillStyle = '#1f5a86'; c.beginPath(); c.arc(W / 2 + s * W * 0.23, H * (s ? 0.75 : 0.6), W * 0.09, 0, TAU); c.fill(); } });
    card('fool', 0.27, -0.16, (c, W, H) => { c.strokeStyle = '#9a2f3a'; c.fillStyle = '#9a2f3a'; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, H * 0.56, W * 0.2, 0, TAU); c.stroke(); for (const s of [-1, 0, 1]){ c.beginPath(); c.moveTo(W / 2 + s * W * 0.14, H * 0.42); c.lineTo(W / 2 + s * W * 0.3, H * 0.18); c.stroke(); c.beginPath(); c.arc(W / 2 + s * W * 0.3, H * 0.16, 7, 0, TAU); c.fill(); } c.beginPath(); c.arc(W / 2, H * 0.58, W * 0.1, 0.2, Math.PI - 0.2); c.stroke(); });
    const R = dice(23); for (let i = 0; i < 26; i++){ const a = R() * TAU, r = R() * 0.17; K.cyl(0.035, 0.035, 0.014, 8, coin, Math.cos(a) * r, 0.825 + (i % 7) * 0.014, -0.24 + Math.sin(a) * r); }
    K.cyl(0.05, 0.04, 0.12, 8, std(0x9ab0b4, 0.3), -0.46, 0.87, -0.2); K.cyl(0.05, 0.04, 0.12, 8, std(0x9ab0b4, 0.3), 0.44, 0.86, -0.14, 0, 0, Math.PI / 2);
    K.cyl(0.24, 0.24, 0.07, 10, w, -1.05, 0.42, 0.3); K.cyl(0.05, 0.16, 0.4, 8, d, -1.05, 0.2, 0.3);
    K.cyl(0.24, 0.24, 0.07, 10, w, 1.18, 0.24, 0.35, 0, 0.4, Math.PI / 2); K.cyl(0.05, 0.16, 0.4, 8, d, 1.4, 0.2, 0.26, 0, 0.4, Math.PI / 2);   // somebody left in a hurry
    K.solid(0, 0, 0.68, 0.68, 0.81); K.solid(-1.05, 0.3, 0.24, 0.24, 0.45, { climbable: true }); K.solid(1.3, 0.3, 0.3, 0.26, 0.48, { climbable: true });
  },
  pod(K){
    const w = std(0xc6c2b4, 0.25), d = std(0x666a6e, 0.35), red = std(0x9a4a38), in_ = std(0x0e1013), sand = std(0xe2dccc);
    const lay = [0, 0, Math.PI / 2 - 0.1];
    K.cyl(0.95, 0.95, 2.0, 14, w, 0, 0.85, 0, ...lay); K.cyl(0.55, 0.95, 0.7, 14, d, -1.33, 0.72, 0, ...lay); K.cyl(0.95, 0.8, 0.4, 14, red, 1.18, 0.97, 0, ...lay);
    for (const [y, z] of [[0.6, 0], [1.3, 0], [0.95, 0.38], [0.95, -0.38]]) K.cyl(0.14, 0.2, 0.3, 9, d, 1.5, y, z, ...lay);
    K.box(0.86, 0.8, 0.14, in_, 0.1, 0.86, 0.9); for (const s of [-1, 1]) K.box(0.08, 0.9, 0.18, d, 0.1 + s * 0.46, 0.86, 0.92); K.box(1.0, 0.08, 0.18, d, 0.1, 1.3, 0.92);
    K.box(0.86, 0.05, 0.8, d, 0.1, 0.24, 1.3, 0.5); for (const x of [-0.72, 0.8]) K.box(0.04, 0.06, 1.7, d, x, 1.8 - x * 0.02, 0);
    K.ball(0.9, sand, -1.2, -0.25, 0.4, [1.5, 0.6, 1.3]); K.ball(0.7, sand, 1.2, -0.25, -0.5, [1.5, 0.6, 1.2]);
    K.plate('tracks', 1.6, 6, 192, (c, w, h) => {
      const R = dice(42), way = (y) => Math.sin(y / h * 4.2) * w * 0.13;
      for (const o of [0.2, 0.31, 0.42]) for (let y = h; y > 0; y -= 7){ c.fillStyle = `rgba(96,78,62,${0.55 * Math.min(1, y / h * 2.5)})`; c.fillRect(w * o + way(y) + (R() - 0.5) * 2, y, 9, 5); }   // three wheels, straight on
      for (let i = 0; i < 15; i++){ const y = h - 24 - i * h / 16, s = i % 2 ? 1 : -1, turned = i === 6 || i === 7; c.save(); c.translate(w * 0.7 + way(y) + s * 13, y); c.rotate(turned ? 2.2 : 0.06 * s); c.fillStyle = `rgba(96,78,62,${0.7 * Math.min(1, y / h * 2.5)})`; c.beginPath(); c.roundRect(-7, -13, 14, 26, 5); c.fill(); c.restore(); }   // two feet: they turn back once
    }, 0.1, 0.03, 4.6, -Math.PI / 2, 0, Math.PI, { lit: 0 });
    K.solid(0, 0, 1.6, 0.95, 1.75);
  },
  slab(K){
    const c = std(0x6a7078, 0.55), f = std(0x8d949c, 0.55), d = std(0x3e4248, 0.4), lamp = glow(0x66ff9a), amber = glow(0xffb040);
    K.box(1.5, 0.3, 0.9, d, 0, 0.15, 0); K.box(1.12, 2.3, 0.26, c, 0, 1.42, 0);
    for (const s of [-1, 1]) K.box(0.14, 2.36, 0.36, d, s * 0.62, 1.42, 0); K.box(1.36, 0.12, 0.36, d, 0, 2.6, 0);
    const y = 0.13;
    K.ball(0.17, f, 0, 2.16, y, [0.85, 1.12, 0.6]); K.box(0.07, 0.05, 0.06, d, 0, 2.08, y + 0.09); K.ball(0.3, f, 0, 1.68, y - 0.03, [1.0, 1.15, 0.42]); K.box(0.36, 0.42, 0.12, f, 0, 1.24, y - 0.01);
    for (const s of [-1, 1]){ K.box(0.13, 0.95, 0.12, f, s * 0.12, 0.68, y - 0.01, 0, 0, s * 0.04); K.cyl(0.055, 0.07, 0.42, 7, f, s * 0.33, 1.72, y, 0, 0, s * -0.35); K.box(0.1, 0.12, 0.07, f, s * 0.31, 2.0, y + 0.06, -0.3); for (let i = 0; i < 4; i++) K.box(0.018, 0.1, 0.03, f, s * 0.31 - 0.036 + i * 0.024, 2.1, y + 0.05, -0.2); }
    K.box(0.09, 0.8, 0.1, std(0x6e737a, 0.4), 0.72, 1.5, 0.1); for (let i = 0; i < 5; i++) K.box(0.05, 0.035, 0.03, i === 3 ? amber : lamp, 0.72, 1.24 + i * 0.13, 0.16);
    K.solid(0, 0, 0.78, 0.45, 2.65);
  },
  beast(K){
    const m = std(0x8a8478, 0.45), d = std(0x5c5a56, 0.45), rust = std(0x9a5a38, 0.3), moss = std(0x5a7a3a), hide = std(0x6a3f28), eye = std(0x2a0e0a);
    K.ball(1, m, -0.1, 0.85, 0, [1.55, 0.72, 0.82], 14); K.box(1.9, 0.28, 0.9, d, -0.15, 1.44, 0, 0, 0, 0.04); for (let i = 0; i < 5; i++) K.box(0.24, 0.3, 1.02 - Math.abs(i - 2) * 0.1, i % 2 ? rust : m, -1.0 + i * 0.4, 1.58, 0, 0, 0, 0.35);
    K.cyl(0.42, 0.6, 0.7, 8, d, 1.35, 0.68, 0.05, 0, 0, -Math.PI / 2 - 0.25); K.box(0.95, 0.36, 0.72, m, 1.9, 0.5, 0.12, 0, 0, -0.16); K.box(0.6, 0.2, 0.5, m, 2.5, 0.32, 0.12, 0, 0, -0.2); K.box(0.95, 0.1, 0.56, d, 2.2, 0.14, 0.12);   // the head, down on its paws
    K.box(0.5, 0.12, 0.8, rust, 1.72, 0.72, 0.12, 0, 0, -0.16);
    for (const s of [-1, 1]){ K.box(0.26, 0.06, 0.05, eye, 2.12, 0.54, 0.12 + s * 0.365, 0, 0, -0.35); K.cyl(0.015, 0.1, 0.85, 6, rust, 1.35, 1.0, 0.1 + s * 0.45, s * 0.3, 0, 0.95); for (let i = 0; i < 4; i++) K.cyl(0.035, 0.002, 0.17, 5, std(BONE), 2.3 + i * 0.14, 0.2, 0.12 + s * 0.24); }
    for (const [x, s] of [[1.0, 1], [1.0, -1], [-1.0, 1], [-1.0, -1]]){ K.cyl(0.4, 0.46, 0.3, 8, m, x * 0.9, 0.85, s * 0.84, s * Math.PI / 2, 0, 0); K.cyl(0.16, 0.16, 0.34, 8, rust, x * 0.9, 0.85, s * 0.86, Math.PI / 2, 0, 0); K.box(0.26, 0.66, 0.22, d, x * 0.95 - 0.02, 0.56, s * 0.98, 0, 0, 0.3); K.box(1.0, 0.24, 0.26, m, x + 0.32, 0.26, s * 1.02, 0, 0, -0.08); K.box(0.34, 0.2, 0.4, d, x + 0.82, 0.12, s * 1.02); for (let i = -1; i < 2; i++) K.cyl(0.005, 0.045, 0.44, 5, rust, x + 1.14, 0.1, s * 1.02 + i * 0.13, 0, 0, -Math.PI / 2 - 0.12); }
    K.box(0.62, 0.12, 0.6, hide, 0.35, 1.72, 0); K.box(0.12, 0.42, 0.56, hide, 0.04, 1.9, 0, 0, 0, 0.2); K.tube([[-1.5, 0.8, 0], [-2.1, 0.55, 0.15], [-2.5, 0.2, 0.5]], 0.13, d);
    for (const [x, y, z, s] of [[-0.75, 1.6, 0.2, 0.42], [-1.15, 1.32, -0.2, 0.4], [0.85, 1.3, 0.3, 0.34], [-0.25, 1.3, 0.5, 0.36], [1.75, 0.72, 0.1, 0.3]]) K.ball(s, moss, x, y, z, [1.25, 0.5, 1]);
    K.solid(-0.1, 0, 1.55, 0.95, 1.75); K.solid(2.05, 0.1, 0.75, 0.6, 0.95);
  },
  wolf(K){
    const s = std(0x9a958a), l = std(0x7e8a5e);
    K.box(1.9, 2.5, 0.55, s, 0, 1.2, -0.05, 0, 0, 0.02); K.box(1.3, 0.5, 0.5, s, -0.15, 2.6, -0.05, 0, 0, 0.12); K.box(0.6, 0.6, 0.45, s, 0.7, 2.35, -0.05, 0, 0, -0.5);
    K.rock(0.45, s, -1.05, 0.2, 0.15, [1.1, 0.7, 1]); K.rock(0.4, s, 1.1, 0.15, 0.1, [1, 0.7, 1], 1.3); K.ball(0.4, l, 0.6, 2.66, -0.05, [1.1, 0.2, 0.7]); K.ball(0.3, l, -0.8, 0.45, 0.2, [1, 0.3, 0.8]);
    K.plate('lothwolf', 1.7, 1.9, 512, (c, w, h) => {
      const R = dice(66); c.lineCap = c.lineJoin = 'round'; const X = x => x * w, Y = y => y * h;
      const P = (pts, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; rough(c, pts.map(([x, y]) => [X(x), Y(y)]), 4, R); };
      const body = [[0.1, 0.5], [0.2, 0.36], [0.4, 0.33], [0.62, 0.32], [0.7, 0.2], [0.76, 0.09], [0.8, 0.17], [0.87, 0.1], [0.88, 0.2], [0.99, 0.28], [0.97, 0.33], [0.84, 0.36], [0.78, 0.48], [0.77, 0.74], [0.7, 0.74], [0.68, 0.53], [0.6, 0.54], [0.36, 0.52], [0.32, 0.6], [0.34, 0.74], [0.27, 0.74], [0.23, 0.6], [0.22, 0.52], [0.13, 0.62], [0.04, 0.72]];
      c.beginPath(); body.forEach(([x, y], i) => i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))); c.closePath(); c.fillStyle = 'rgba(238,234,220,.92)'; c.fill(); P([...body, body[0]], '#7a3524', 7);
      for (let i = 0; i < 6; i++) P([[0.26 + i * 0.07, 0.37], [0.29 + i * 0.07, 0.43], [0.26 + i * 0.07, 0.49]], '#7a3524', 4);
      c.fillStyle = '#c8961e'; c.beginPath(); c.arc(X(0.86), Y(0.235), 9, 0, TAU); c.fill();
      for (let i = 0; i < 4; i++){ const x = 0.14 + i * 0.13 + (i > 1 ? 0.03 : 0), y = 0.8; P([[x, y], [x, y + 0.08], [x - 0.02, y + 0.15]], '#7a3524', 6); P([[x, y + 0.08], [x + 0.025, y + 0.15]], '#7a3524', 6); P([[x - 0.03, y + 0.05], [x + 0.03, y + 0.03]], '#7a3524', 5); c.fillStyle = '#7a3524'; c.beginPath(); c.arc(X(x), Y(y - 0.015), 8, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(200,150,30,.9)'; c.lineWidth = 5; c.beginPath(); c.arc(X(0.86), Y(0.88), w * 0.07, 0, TAU); c.stroke(); c.beginPath(); c.arc(X(0.86), Y(0.88), w * 0.035, 0, TAU); c.stroke();
      c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++){ c.beginPath(); c.arc(R() * w, R() * h, 1 + R() * 4, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over';
    }, 0, 1.25, 0.232, 0, 0, 0.02);
    K.solid(0, 0, 1.0, 0.32, 2.75);
  },
  bust(K){
    const st = std(0x8a8f98, 0.15), d = std(0x4e545e, 0.2), br = std(0x8a6236, 0.6);
    K.box(0.9, 0.16, 0.9, d, 0, 0.08, 0); K.box(0.66, 1.05, 0.66, st, 0, 0.68, 0); K.box(0.82, 0.1, 0.82, d, 0, 1.25, 0);
    K.box(0.44, 0.24, 0.02, br, 0, 0.82, 0.34); K.plate('lost20', 0.4, 0.2, 192, (c, w, h) => { say(c, 'XX', w / 2, h * 0.34, h * 0.46, '#2a1c0e'); glyphs(c, w * 0.12, h * 0.66, w * 0.78, h * 0.2, 3, '#2a1c0e', 20); }, 0, 0.82, 0.353);
    // he has been turned to the wall: everything below faces away
    K.cyl(0.16, 0.24, 0.12, 12, br, 0, 1.36, 0); K.ball(0.36, br, 0, 1.55, 0, [1.05, 0.62, 0.62]); K.cyl(0.095, 0.12, 0.2, 10, br, 0, 1.78, 0); K.ball(0.17, br, 0, 1.98, 0, [0.86, 1.15, 1]);
    K.ball(0.175, br, 0, 2.03, 0.025, [0.92, 1.05, 0.98]); K.cyl(0.05, 0.006, 0.18, 7, br, 0, 1.8, -0.15, 0.15); K.box(0.045, 0.08, 0.05, br, 0, 1.97, -0.18); K.ring(0.2, 0.03, br, 0, 1.68, 0, Math.PI / 2, 0, 0); K.tube([[-0.22, 1.66, -0.16], [0, 1.58, -0.23], [0.22, 1.66, -0.16]], 0.014, br);
    K.box(0.34, 0.012, 0.02, d, -0.2, 1.305, 0.3, 0, 0.25, 0);   // (the scrape where the base was dragged round)
    K.solid(0, 0, 0.45, 0.45, 2.1);
  },
  racer(K){
    const b = std(0x2f63a8, 0.35), s = std(0xb4bcc4, 0.55), d = std(0x3a4048, 0.4), in_ = std(0x14171b), or = std(0xc06a2a);
    const lie = [0, 0, Math.PI / 2];
    for (const x of [-0.95, 0.85]){ K.box(0.14, 0.62, 0.1, d, x, 0.3, 0.42, -0.35); K.box(0.14, 0.62, 0.1, d, x, 0.3, -0.42, 0.35); K.box(0.16, 0.1, 0.9, d, x, 0.58, 0); }
    K.cyl(0.4, 0.44, 1.5, 14, b, 0.35, 1.02, 0, ...lie); K.cyl(0.44, 0.36, 0.85, 14, s, -0.82, 1.02, 0, ...lie); K.cyl(0.3, 0.42, 0.7, 14, d, 1.42, 1.02, 0, 0, 0, -Math.PI / 2); K.cyl(0.26, 0.26, 0.06, 14, in_, 1.76, 1.02, 0, ...lie);
    for (const x of [-0.42, 0.0, 0.9]) K.ring(0.445, 0.035, s, x, 1.02, 0, 0, Math.PI / 2, 0);
    K.cyl(0.38, 0.38, 0.05, 14, in_, -1.26, 1.02, 0, ...lie); K.cyl(0.02, 0.2, 0.34, 10, s, -1.36, 1.02, 0, ...lie); for (let i = 0; i < 9; i++) K.box(0.03, 0.34, 0.08, s, -1.28, 1.02 + Math.cos(i * TAU / 9) * 0.2, Math.sin(i * TAU / 9) * 0.2, i * TAU / 9, 0, 0.3);
    for (let i = 0; i < 3; i++){ const a = i * TAU / 3 + Math.PI / 2; K.box(0.72, 0.05, 0.42, i ? b : or, -1.42, 1.02 + Math.sin(a) * 0.62, Math.cos(a) * 0.62, Math.PI / 2 - a, 0, 0); K.box(0.5, 0.26, 0.05, d, -1.05, 1.02 + Math.sin(a) * 0.5, Math.cos(a) * 0.5, Math.PI / 2 - a, 0, 0); }   // the three scoops, open
    for (let i = 0; i < 4; i++) K.tube([[-0.3 + i * 0.12, 1.42, 0.14], [0.1 + i * 0.12, 1.54, 0.2], [0.6 + i * 0.1, 1.4, 0.18]], 0.022, i % 2 ? or : d, 8);
    K.tube([[1.0, 0.7, 0.3], [1.6, 0.1, 0.7], [2.0, 0.04, 0.35]], 0.03, d); K.box(0.42, 0.24, 0.26, std(0x8a2f2a, 0.2), 0.1, 0.12, 0.66); K.cyl(0.015, 0.015, 0.42, 5, s, -0.4, 0.03, 0.72, 0, 0.6, Math.PI / 2);
    K.solid(0, 0, 1.78, 0.58, 1.6);
  },
  omen(K){
    const h = std(0x8c6a6a, 0.5), d = std(0x5a4648, 0.5), e = std(0xb09a86, 0.5), r = std(0x8a6a4c);
    K.box(2.5, 1.75, 0.16, h, 0, 0.98, 0, -0.2, 0, 0.1); K.box(1.1, 0.8, 0.14, h, 1.25, 1.7, -0.14, -0.2, 0, 0.38); K.box(0.7, 0.9, 0.14, d, -1.35, 0.55, 0.05, -0.2, 0, -0.35);
    for (const [x, y] of [[-0.95, 0.9], [0, 0.98], [0.95, 1.08]]) K.box(0.1, 1.85, 0.12, d, x, y, -0.11, -0.2, 0, 0.1); K.box(2.4, 0.05, 0.05, e, 0.08, 1.78, -0.08, -0.2, 0, 0.1);
    for (const [x, y, a] of [[-0.7, 1.86, 0.5], [0.45, 2.0, -0.3], [1.65, 2.0, 0.2]]) K.box(0.22, 0.34, 0.1, h, x, y, -0.2, -0.2, 0, a);
    K.plate('omen', 1.9, 0.72, 512, (c, w, H) => {   // (its own long letters: O M E N)
      const L = [[[0.5, 0], [0.1, 0.35], [0.1, 0.7], [0.5, 1], [0.9, 0.7], [0.9, 0.35], [0.5, 0]], [[0.05, 1], [0.05, 0.05], [0.5, 0.55], [0.95, 0.05], [0.95, 1]], [[0.95, 0.02], [0.1, 0.14], [0.1, 0.52], [0.72, 0.5], [0.1, 0.52], [0.1, 0.88], [0.95, 0.98]], [[0.08, 1], [0.08, 0.05], [0.92, 0.95], [0.92, 0]]];
      c.lineCap = 'butt'; c.lineJoin = 'miter'; L.forEach((p, i) => { for (const [col, lw, o] of [['rgba(10,4,6,.95)', 17, 3], ['#ffd9a8', 10, 0]]){ c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); p.forEach(([x, y], k) => { const a = w * (0.05 + i * 0.24) + x * w * 0.17 + o, b = H * 0.12 + y * H * 0.76 + o; k ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); } });
    }, 0.02, 1.08, 0.09, -0.2, 0, 0.1);
    K.rock(0.5, r, -0.8, 0.12, 0.45, [1.4, 0.6, 0.9]); K.rock(0.45, r, 0.9, 0.12, 0.4, [1.3, 0.7, 0.9], 1.4); K.rock(0.6, r, 0.2, 0.15, -0.55, [1.6, 0.8, 0.9]);
    K.solid(0.1, -0.1, 1.55, 0.5, 2.1);
  },
  starmap(K){
    const m = std(0x7a8288, 0.5), d = std(0x50575e, 0.5), run = glow(0x49b8a4);
    K.cyl(0.95, 1.15, 0.26, 6, d, 0, 0.13, 0); K.cyl(0.55, 0.78, 0.3, 6, m, 0, 0.4, 0); for (let i = 0; i < 6; i++) K.box(0.05, 0.025, 0.24, run, Math.sin(i * TAU / 6) * 0.86, 0.27, Math.cos(i * TAU / 6) * 0.86, 0, i * TAU / 6, 0);
    const arms = [0, 1, 2].map(i => { const a = i * TAU / 3 + Math.PI / 3;
      const hold = K.live(() => { K.box(0.52, 0.9, 0.2, m, 0, 0.45, 0.02); K.box(0.4, 0.9, 0.17, m, 0, 1.25, -0.07, -0.14); K.cyl(0.02, 0.2, 0.75, 4, m, 0, 1.98, -0.24, -0.28, Math.PI / 4, 0); K.box(0.12, 0.7, 0.08, d, 0, 0.5, 0.13); for (let k = 0; k < 5; k++) K.box(0.05 + (k % 2) * 0.06, 0.03, 0.02, run, 0, 0.28 + k * 0.13, 0.175); }, Math.sin(a) * 0.34, 0.5, Math.cos(a) * 0.34);
      hold.rotation.order = 'YXZ'; hold.rotation.y = a; return hold; });
    const R = dice(30000), star = K.live(() => { const s = glow(0x9ff4e4), g = glow(0xffd98a); for (let i = 0; i < 46; i++){ const a = R() * TAU, u = R() * 2 - 1, r = 0.3 + R() * 0.34, q = Math.sqrt(1 - u * u); K.ball(0.016 + R() * 0.016, s, Math.cos(a) * q * r, u * r, Math.sin(a) * q * r, null, 5); } for (const [x, y, z] of [[0.3, 0.2, 0.1], [-0.35, 0.1, 0.2], [0.05, -0.3, -0.3], [-0.1, 0.4, -0.2], [0.2, -0.1, 0.42]]) K.ball(0.05, g, x, y, z, null, 7); }, 0, 1.9, 0);
    star.visible = false; let open = 0;
    K.solid(0, 0, 0.95, 0.95, 0.27, { climbable: true }); K.solid(0, 0, 0.62, 0.62, 2.7);
    return (t, C, dt) => { open += ((C.open ? 1 : 0) - open) * Math.min(1, dt * 1.4); for (const h of arms) h.rotation.x = open * 0.62; star.visible = open > 0.05; star.scale.setScalar(Math.max(0.01, open)); star.rotation.y = t * 0.25; };
  },
  hound(K){
    const b = std(BONE), d = std(0xa89a7c), dust = std(0x8a7a66);
    K.ball(1.2, dust, 0, -0.32, 0, [1.35, 0.34, 0.75]);
    K.tube([[-0.9, 0.42, 0], [-0.35, 0.66, 0], [0.3, 0.66, 0], [0.8, 0.5, 0.05], [1.05, 0.38, 0.1]], 0.055, b); for (let i = 0; i < 8; i++) K.cyl(0.004, 0.035, 0.2, 5, b, -0.75 + i * 0.22, 0.68 - Math.abs(i - 4) * 0.025, 0, 0, 0, 0.35);
    for (let i = 0; i < 7; i++){ const x = -0.3 + i * 0.15, r = 0.3 - Math.abs(i - 3) * 0.022; K.ring(r, 0.024, b, x, 0.36, 0, 0, Math.PI / 2, 0, TAU * 0.86, [0.85, 1.05, 1]); }
    K.ball(0.2, b, 1.25, 0.26, 0.14, [1.15, 0.8, 0.85]); K.box(0.42, 0.13, 0.2, b, 1.52, 0.2, 0.16, 0, -0.1, -0.1); K.box(0.42, 0.05, 0.18, d, 1.5, 0.08, 0.16, 0, -0.1, 0.06);
    for (const s of [-1, 1]){ K.ball(0.05, std(0x1c1612), 1.38, 0.31, 0.15 + s * 0.12); K.cyl(0.004, 0.05, 0.44, 6, d, 1.08, 0.48, 0.14 + s * 0.17, s * 0.55, 0, 0.8); for (let i = 0; i < 4; i++) K.cyl(0.018, 0.002, 0.1, 4, b, 1.45 + i * 0.085, 0.115, 0.17 + s * 0.085);
      K.tube([[0.65, 0.48, s * 0.12], [0.8, 0.2, s * 0.42], [1.15, 0.07, s * 0.44]], 0.038, b, 8); K.tube([[-0.7, 0.42, s * 0.12], [-0.42, 0.26, s * 0.46], [-0.75, 0.07, s * 0.52], [-0.45, 0.06, s * 0.55]], 0.04, b, 8); for (let i = -1; i < 2; i++) K.cyl(0.002, 0.018, 0.15, 4, d, 1.27, 0.06, s * 0.44 + i * 0.05, 0, 0, -Math.PI / 2); }
    K.tube([[-0.9, 0.42, 0], [-1.3, 0.2, 0.1], [-1.55, 0.08, 0.45], [-1.35, 0.06, 0.8]], 0.034, b, 14); for (let i = 0; i < 4; i++) K.cyl(0.003, 0.022, 0.14, 4, d, -1.32 - Math.sin(i) * 0.15, 0.2 - i * 0.03, 0.12 + i * 0.18, 0, 0, 0.6);
    K.solid(0.1, 0, 1.3, 0.42, 0.72); K.solid(1.4, 0.15, 0.32, 0.24, 0.45, { climbable: true });
  },
  remote(K){
    const w = std(WOOD), w2 = std(0x54402e), h = std(0xc4bca8, 0.1), vis = std(0x55606a, 0.4), st = std(0x9aa2aa, 0.5), d = std(0x2a2e34, 0.4);
    K.box(0.95, 0.72, 0.62, w, 0, 0.36, 0); for (const x of [-0.4, 0.4]) K.box(0.08, 0.76, 0.66, w2, x, 0.38, 0); K.box(1.0, 0.06, 0.66, w2, 0, 0.74, 0);
    K.lathe([[0.2, 0], [0.215, 0.1], [0.2, 0.22], [0.12, 0.32], [0.001, 0.35]], h, -0.12, 0.78, 0, 16); K.ring(0.205, 0.018, d, -0.12, 0.8, 0, Math.PI / 2, 0, 0); K.lathe([[0.222, 0.03], [0.24, 0.1], [0.222, 0.19]], vis, -0.12, 0.78, 0.012, 12, -0.95, 1.9); for (const s of [-1, 1]) K.cyl(0.05, 0.05, 0.05, 10, d, -0.12 + s * 0.215, 0.92, 0, 0, 0, Math.PI / 2);
    K.box(0.34, 0.03, 0.26, std(0x8a7a5a), 0.24, 0.785, 0.08, 0, 0.3, 0); K.cyl(0.022, 0.022, 0.24, 8, st, 0.25, 0.825, 0.08, 0, 0.7, Math.PI / 2);   // a practice hilt, small, for a small hand
    const ball = K.live(() => { K.ball(0.11, st, 0, 0, 0); K.ring(0.111, 0.012, d, 0, 0, 0, Math.PI / 2, 0, 0); for (let i = 0; i < 7; i++){ const a = i * 2.4, u = -0.8 + i * 0.27, q = Math.sqrt(1 - u * u); K.ball(0.024, d, Math.cos(a) * q * 0.1, u * 0.1, Math.sin(a) * q * 0.1, null, 6); } }, 0.55, 1.5, 0.15);
    K.solid(0, 0, 0.5, 0.33, 0.78);
    return (t, C) => { const near = C.d < 6, a = near ? Math.sin(t * 0.7) * 1.1 : 0.6; ball.position.set(Math.sin(a) * 0.62, 1.42 + Math.sin(t * 1.9) * 0.07 + (near ? Math.sin(t * 4.1) * 0.04 : 0), 0.1 + Math.cos(a) * 0.25); ball.rotation.y = t * (near ? 1.6 : 0.4); };
  },
  coat(K){
    const bin = std(0x6a727c, 0.4), rim = std(0x8a929c, 0.5), out = std(0x7a4a3a), lin = std(0xb08a5a), cap = std(0xc8ccd2, 0.5), hot = glow(0xff8a4a), cold = glow(0x7ae0c8);
    const stick = (x, y, z, m, ...r) => { K.cyl(0.02, 0.02, 0.2, 6, m, x, y, z, ...r); };
    K.cyl(0.4, 0.36, 0.95, 14, bin, 0, 0.475, 0); for (const y of [0.12, 0.5, 0.94]) K.cyl(0.42, 0.42, 0.05, 14, rim, 0, y, 0);
    K.box(0.94, 0.07, 0.8, out, 0, 1.0, -0.02); K.box(0.94, 0.72, 0.06, out, 0, 0.68, 0.45); K.box(0.82, 0.62, 0.03, lin, 0, 0.68, 0.488);   // over the bin, its lining to the front
    for (const s of [-1, 1]) K.box(0.2, 0.7, 0.16, out, s * 0.53, 0.68, 0.06, 0, 0, s * 0.14);   // the sleeves
    K.box(0.44, 0.1, 0.16, out, 0, 1.07, -0.2, 0.3);   // the collar
    for (const [y, m] of [[0.84, hot], [0.54, cold]]){ K.box(0.76, 0.05, 0.03, out, 0, y - 0.06, 0.515); for (let i = 0; i < 6; i++) if (y > 0.6 || i !== 4){ const x = -0.3 + i * 0.12; stick(x, y, 0.52, m); K.cyl(0.024, 0.024, 0.03, 6, cap, x, y + 0.11, 0.52); } }
    for (const [x, z, a, m] of [[0.34, 0.74, 0.5, cold], [-0.2, 0.8, 1.9, hot], [0.02, 0.7, 2.7, hot]]) stick(x, 0.025, z, m, Math.PI / 2, 0, a);   // …and three on the ground
    K.solid(0, 0.04, 0.6, 0.5, 1.05);
  },
  chalk(K){
    const s = std(0x4c525a), d = std(0x363b42);
    K.box(2.1, 1.7, 0.3, s, 0, 0.85, 0); K.box(2.2, 0.14, 0.42, d, 0, 1.74, 0); K.box(2.2, 0.16, 0.42, d, 0, 0.08, 0);
    K.plate('chalk', 1.9, 1.4, 512, (c, w, h) => {
      const R = dice(900), X = x => x * w, Y = y => y * h; c.lineCap = c.lineJoin = 'round';
      const L = (pts, col, lw = 7) => { for (const [a, l] of [[0.95, lw], [0.4, lw + 4]]){ c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = l; rough(c, pts.map(([x, y]) => [X(x), Y(y)]), 5, R); } c.globalAlpha = 1; };
      const O = (x, y, r, q, col, lw) => L(Array.from({ length: 17 }, (_, i) => [x + Math.cos(i * TAU / 16) * r * h / w, y + Math.sin(i * TAU / 16) * r * q]), col, lw);
      const G = '#9be08a', B = '#d2a878', W = '#f2f0e8', Y1 = '#f6d85a', U = '#8ec8f0';
      O(0.4, 0.5, 0.115, 0.85, G); L([[0.33, 0.47], [0.12, 0.38], [0.2, 0.52], [0.335, 0.54]], G); L([[0.47, 0.47], [0.68, 0.38], [0.6, 0.52], [0.465, 0.54]], G);   // the ears
      for (const x of [0.37, 0.43]){ c.fillStyle = W; c.beginPath(); c.arc(X(x), Y(0.48), 6, 0, TAU); c.fill(); } L([[0.365, 0.55], [0.4, 0.575], [0.44, 0.545]], W, 5); for (const x of [0.37, 0.4, 0.43]) L([[x, 0.405], [x + (x - 0.4) * 0.6, 0.36]], W, 3);
      L([[0.36, 0.6], [0.3, 0.88], [0.51, 0.88], [0.45, 0.6]], B); L([[0.33, 0.68], [0.24, 0.76]], B); L([[0.46, 0.66], [0.62, 0.62], [0.71, 0.5]], B); L([[0.24, 0.72], [0.22, 0.9]], '#c08a50', 5);   // one hand on his stick, one up
      L([[0.62, 0.36], [0.6, 0.2], [0.7, 0.07], [0.86, 0.09], [0.95, 0.22], [0.9, 0.37], [0.76, 0.42], [0.62, 0.36]], W, 8); L([[0.7, 0.17], [0.76, 0.22], [0.73, 0.3]], W, 4); for (const [a, b] of [[0.7, 0.46], [0.78, 0.47], [0.86, 0.44]]) L([[a, b], [a, b + 0.045]], U, 4);
      O(0.1, 0.14, 0.075, 1, Y1); for (let i = 0; i < 8; i++){ const a = i * TAU / 8, q = h / w; L([[0.1 + Math.cos(a) * 0.1 * q, 0.14 + Math.sin(a) * 0.1], [0.1 + Math.cos(a) * 0.14 * q, 0.14 + Math.sin(a) * 0.14]], Y1, 5); }
      for (const [x, col] of [[0.68, U], [0.79, '#f0a0b8'], [0.9, Y1]]){ O(x, 0.72, 0.035, 1, col, 5); L([[x, 0.76], [x, 0.86], [x - 0.025, 0.94]], col, 5); L([[x, 0.86], [x + 0.025, 0.94]], col, 5); L([[x - 0.04, 0.78], [x, 0.8], [x + 0.04, 0.76]], col, 5); }   // the class
      L([[0.05, 0.96], [0.3, 0.95], [0.6, 0.97], [0.95, 0.95]], '#7fae70', 6);
    }, 0, 0.92, 0.158);
    for (const [x, c, a] of [[-0.5, 0x9be08a, 0.3], [-0.3, 0xf2f0e8, 1.2], [0.1, 0xf6d85a, -0.5]]) K.cyl(0.018, 0.018, 0.12, 6, std(c), x, 0.02, 0.42, Math.PI / 2, 0, a);
    K.solid(0, 0, 1.1, 0.22, 1.8);
  },
};
