// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT IS THEIRS: the things that stand in each person's place at home (data/home-folk.js `props`: who, where and which way up).
// Each is built in a frame of its own, its front along +z, then turned: homeProp(kind, x, z, turn, options). The solid parts are
// baked into the room with everything else (world/ink.js); what glows, or was modelled in Blender, stays as it is.
//
// A LAMP is the same wherever somebody is missing: the one light left on.

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { std, glowM, holoM, live, anim } from './hub-kit.js';
import { groundAt } from '../collision.js';
import { looseThing, kitCrate, loneHelmet } from '../find-props.js';
import { practiceHilt, keepsakeModel } from '../keepsake-props.js';
import { smallHelm } from '../small-helm.js';
import { ARROW_LINE } from '../../game/rook.js';

const PI = Math.PI, WOOD = 0x6b4a30, DARKWOOD = 0x47311f, IRON = 0x4a5058, STEEL = 0x8d97a2;
const HELMS = { marshal: [{ plate: 0xe4e2da, mark: 0xc9a040, visor: 0x07090c }, 'phase2', 'crownstripefilm'], brisk: [{ plate: 0xe4e2da, mark: 0x2f7fd6, visor: 0x07090c }, 'phase2', 'crownstripefilm'], moss: [{ plate: 0x8f9a96, mark: 0x2f8a80, visor: 0x07090c }, 'commando', null] };

let glowMap = null;
function pool(){   // (a lamp's light on the floor: a soft round of it)
  if (glowMap) return glowMap;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 128;
  const q = c.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.4, 'rgba(255,255,255,.32)'); q.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = q; c.fillRect(0, 0, 128, 128); return glowMap = new THREE.CanvasTexture(cv);
}
// the soft dark of somebody standing there: a hero's model casts no shadow of its own at home (player/model/slim.js)
let shadeMat = null;
export function footShade(x, y, z, r, parent=shared.arenaGroup){
  shadeMat ||= new THREE.MeshBasicMaterial({ map: pool(), color: 0x0a0e18, transparent: true, opacity: 0.5, depthWrite: false });
  const m = live(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), shadeMat)); m.rotation.x = -PI / 2; m.position.set(x, y + 0.06, z); m.renderOrder = 1; m.userData.passThrough = true; parent.add(m); return m;
}
// a page, a slate or a plate: something drawn on a canvas, w × h m
function drawn(w, h, px, draw, o = {}){
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = px; cv.height = Math.round(px * h / w); draw(c, cv.width, cv.height);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return live(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: o.tint ?? 0xffffff, transparent: !!o.clear, toneMapped: !o.lit })));
}
const FONT = '"Barlow Condensed","Arial Narrow",Arial,sans-serif', HAND = '"Segoe Print","Bradley Hand","Comic Sans MS",cursive';

function frame(x, z, turn){
  const g = new THREE.Group(), y0 = groundAt(x, z, 3); g.position.set(x, y0, z); g.rotation.y = turn; shared.arenaGroup.add(g);
  const mats = new Map(), M = (c, r = 0.9, m = 0.05) => { const k = c + '|' + r + '|' + m; if (!mats.has(k)) mats.set(k, std(c, r, m)); return mats.get(k); };
  const put = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0, to = g) => { const m = new THREE.Mesh(geo, typeof mat === 'number' ? M(mat) : mat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const P = {
    g, M, put,
    box: (w, h, d, c, px, py, pz, rx, ry, rz) => put(new THREE.BoxGeometry(w, h, d), c, px, py, pz, rx, ry, rz),   // (py: its middle)
    cyl: (r0, r1, h, c, px, py, pz, rx, ry, rz, seg = 16) => put(new THREE.CylinderGeometry(r0, r1, h, seg), c, px, py, pz, rx, ry, rz),
    add(o, px, py, pz, ry = 0){ if (!o) return null; o.position.set(px, py, pz); o.rotation.y = ry; o.traverse(m => { m.userData.noBake = true; m.userData.passThrough = true; }); g.add(o); return o; },
    // round (a box can only stand square to the room): enough to walk round, and to stand on
    solid(px, pz, r, h){ const c = Math.cos(turn), s = Math.sin(turn); solids.push({ x: x + px * c + pz * s, z: z - px * s + pz * c, r, h }); },
    lamp(px, py, pz, k = 1){
      const L = looseThing('find-lamp', 0.95 * k); if (L) P.add(L, px, py, pz, 0.5); else P.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glowM(0xffc060)), px, py + 0.12, pz);
      const m = live(new THREE.Mesh(new THREE.PlaneGeometry(3 * k, 3 * k), new THREE.MeshBasicMaterial({ map: pool(), color: 0xffa040, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      m.rotation.x = -PI / 2; m.position.set(px, Math.max(0.03, py + 0.015), pz); m.renderOrder = 2; g.add(m);
      anim(m, (o, t) => { o.material.opacity = 0.46 + Math.sin(t * 7.3 + x) * 0.03 + Math.sin(t * 3.1 + z) * 0.04; });
    },
    label(text, w, px, py, pz, o = {}){
      const h = w * 0.24, m = drawn(w, h, 256, (c, W, H) => { c.fillStyle = o.plate || '#2a2219'; c.fillRect(0, 0, W, H); c.fillStyle = o.ink || '#e8d9b4'; c.font = '600 ' + Math.round(H * 0.7) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 2, W - 16); });
      m.position.set(px, py, pz); g.add(m); return m;
    },
  };
  return P;
}
const helmet = (P, id, x, y, z, ry = 0) => P.add(loneHelmet('trooper', HELMS[id][1], HELMS[id][0], HELMS[id][2]), x, y, z, ry);

/* ---------- a book on a stand ---------- */
const NAMES = ['Pell Arrin', 'Joss Teel', 'Oda Merrin', 'Tib Harrow', 'Marn Sules', 'Sesk Odane', 'Wren Calloway', 'Ilo Dass', 'Dav Kestrin', 'Suni Vale', 'Rho Antill', 'Bex Morrow', 'Annik Thole', 'Tal Verrin', 'Nim Osk', 'Orry Lathe', 'Fen Darrow', 'Jun Sabel', 'Sela Quist', 'Mot Berrick'];
function page(c, W, H, list, o){
  c.fillStyle = o.old ? '#d9c69a' : '#ece4cf'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(80,50,20,.12)'; c.fillRect(o.left ? W - 26 : 0, 0, 26, H);
  c.textBaseline = 'middle';
  list.forEach((n, i) => {
    const y = H * 0.1 + i * H * 0.085; c.fillStyle = o.old ? '#3a2614' : '#20283a'; c.font = o.old ? 'italic 600 ' + Math.round(H * 0.062) + 'px Georgia,"Times New Roman",serif' : '600 ' + Math.round(H * 0.056) + 'px ' + HAND; c.fillText(n, W * 0.16, y, W * 0.62);
    if (o.marks > i + (o.left ? 0 : 5)){ c.strokeStyle = '#a8741a'; c.lineWidth = H * 0.012; c.beginPath(); c.moveTo(W * 0.05, y); c.lineTo(W * 0.075, y + H * 0.02); c.lineTo(W * 0.125, y - H * 0.026); c.stroke(); }
  });
}
function book(P, y, z, tilt, o){
  const q = new THREE.Group(); q.position.set(0, y, z); q.rotation.x = tilt; P.g.add(q);
  P.put(new THREE.BoxGeometry(0.76, 0.03, 0.52), o.old ? 0x4a2218 : 0x34404e, 0, 0.015, 0, 0, 0, 0, q);
  for (const s of [-1, 1]){
    P.put(new THREE.BoxGeometry(0.35, 0.035, 0.47), 0xd8cba8, s * 0.178, 0.046, 0, 0, 0, s * 0.05, q);
    const m = drawn(0.345, 0.465, 420, (c, W, H) => page(c, W, H, o.names.slice(s < 0 ? 0 : 10, s < 0 ? 10 : 20), { ...o, left: s < 0 }), { tint: 0xe6e0d4 });
    m.rotation.set(-PI / 2, 0, 0); m.position.set(s * 0.178, 0.074, 0); const t = new THREE.Group(); t.rotation.z = s * 0.05; t.add(m); q.add(t);
  }
  return q;
}

/* ---------- the numbers on the Halcyon's list ---------- */
// ours are the first three; whoever answers lights up, always the same ones in the same order
const OURS = ['0452', '7714', '7709'], GONE = ['4471', '4480', '4492', '4417'];
function numbers(){
  const out = OURS.slice(); for (let i = 0; out.length < 200; i++){ const n = String(4401 + i); out.push(n); } return out;
}
function listFace(c, W, H, o){
  const N = numbers(), cols = 20, rows = 10, order = [0, 1, 2]; let s = 7;
  while (order.length < o.lit){ s = (s * 61 + 17) % 200; if (!order.includes(s) && !GONE.includes(N[s])) order.push(s); }
  c.fillStyle = '#0a121a'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  N.forEach((n, i) => {
    const x = W * 0.03 + (i % cols + 0.5) * W * 0.94 / cols, y = H * 0.05 + (Math.floor(i / cols) + 0.5) * H * 0.9 / rows, on = order.includes(i);
    c.font = (on ? '700 ' : '500 ') + Math.round(H * 0.052) + 'px ' + FONT; c.shadowBlur = on ? 14 : 0; c.shadowColor = '#5cc8ff'; c.fillStyle = on ? '#d6f3ff' : o.dark ? '#3a4a58' : '#4a6072'; c.fillText(n, x, y); c.shadowBlur = 0;
    if (GONE.includes(n) && o.mourn){ c.strokeStyle = '#c8b08a'; c.lineWidth = H * 0.006; c.beginPath(); c.moveTo(x - W * 0.02, y + H * 0.036); c.lineTo(x + W * 0.02, y + H * 0.036); c.stroke(); }
  });
}

const PROPS = {
  /* ---------- the temple ---------- */
  mat(P, o){   // Vael's: a woven mat, his lamp, and his robe folded on it while he is gone
    P.cyl(0.82, 0.84, 0.05, 0x8a7350, 0, 0.025, 0, 0, 0, 0, 32); P.cyl(0.62, 0.62, 0.06, 0x6e4a34, 0, 0.032, 0, 0, 0, 0, 32); P.cyl(0.5, 0.5, 0.065, 0x9a8460, 0, 0.036, 0, 0, 0, 0, 32);
    P.cyl(0.2, 0.24, 0.16, 0x8d8474, -0.72, 0.08, -0.62); P.lamp(-0.72, 0.16, -0.62, 1.15);
    if (o.robe){ P.box(0.52, 0.07, 0.4, 0x3b2a1e, 0.02, 0.1, 0.04, 0, 0.12); P.box(0.5, 0.06, 0.38, 0x453226, 0.02, 0.165, 0.04, 0, 0.1); P.box(0.48, 0.05, 0.3, 0x6b4f37, 0.02, 0.22, 0.02, 0, 0.14); }
  },
  rail(P, o){   // the practice blades, a hook to each. gave: Ilsa's is on yours · back: hers is on her own again
    for (const s of [-1, 1]){ P.box(0.13, 2.05, 0.13, DARKWOOD, s * 1.72, 1.025, 0); P.box(0.3, 0.1, 0.42, DARKWOOD, s * 1.72, 0.05, 0); P.solid(s * 1.72, 0, 0.2, 2.05); }
    P.box(3.6, 0.4, 0.07, WOOD, 0, 1.72, 0); P.box(3.6, 0.06, 0.12, DARKWOOD, 0, 1.95, 0); P.box(3.6, 0.06, 0.12, DARKWOOD, 0, 1.49, 0);
    const hang = (x, z = 0.13, mine = false) => {
      const h = P.add(practiceHilt(), x, 1.36, z); if (h) h.rotation.set(PI, 0, 0);
      if (mine) live(P.put(new THREE.PlaneGeometry(0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0x9a3a24, side: THREE.DoubleSide }), x + 0.035, 1.36, z + 0.045, 0, 0, 0.1));   // (a strip of red cloth on hers: you can tell where it has gone)
    };
    [['ILSA', -1.2], ['KNIGHT', -0.4], ['', 0.4], ['', 1.2]].forEach(([name, x], i) => {
      P.cyl(0.018, 0.018, 0.16, 0xb08a4a, x, 1.6, 0.1, PI / 2); if (name) P.label(name, 0.66, x, 1.78, 0.042);
      if (i === 0){ if (!o.gave) hang(x, 0.13, true); } else if (i === 1){ if (o.gave) hang(x, 0.13, true); else if (!o.back) hang(x); } else hang(x);
    });
    if (o.lamp){ P.cyl(0.2, 0.24, 0.14, 0x8d8474, -1.2, 0.07, 0.34); P.lamp(-1.2, 0.14, 0.34, 1.15); }
  },
  lectern(P, o){
    P.box(0.62, 0.12, 0.52, 0x8f8672, 0, 0.06, 0); P.box(0.3, 1.06, 0.26, 0xb8ae98, 0, 0.65, -0.02); P.box(0.92, 0.06, 0.66, WOOD, 0, 1.23, 0, 0.32); P.box(0.92, 0.07, 0.05, DARKWOOD, 0, 1.15, 0.33, 0.32);
    P.solid(0, 0, 0.36, 1.3);
    if (o.book === 'ledger') book(P, 1.26, 0.01, 0.32, { old: true, names: NAMES, marks: o.marks || 0 });
    if (o.book === 'new') book(P, 1.26, 0.01, 0.32, { names: NAMES.slice(0, o.n || 0) });
    if (o.book === 'ledger' || o.book === 'new'){ const c = P.cyl(0.035, 0.04, 0.06, 0x2c2a30, 0.4, 1.33, -0.18); c.rotation.x = 0.32; }
  },
  stool(P, o){ P.cyl(0.27, 0.27, 0.07, WOOD, 0, o.high - 0.035, 0); for (let i = 0; i < 3; i++){ const a = i * 2.1; P.cyl(0.03, 0.035, o.high - 0.06, DARKWOOD, Math.sin(a) * 0.18, (o.high - 0.06) / 2, Math.cos(a) * 0.18, 0, 0, 0, 8); } P.solid(0, 0, 0.27, o.high); },
  bench(P){ P.box(1.5, 0.08, 0.44, WOOD, 0, 0.46, 0); for (const s of [-1, 1]) P.box(0.1, 0.42, 0.38, DARKWOOD, s * 0.6, 0.21, 0); P.box(1.2, 0.07, 0.07, DARKWOOD, 0, 0.2, 0); for (const s of [-0.5, 0, 0.5]) P.solid(s, 0, 0.24, 0.5); },
  // somebody held, but not in the dark: a ring of light he can see out of (iron: bars, the clans' way)
  cell(P, o){
    const R = o.iron ? 1.75 : 1.5, H = o.high || 3.3;
    P.cyl(R + 0.14, R + 0.24, 0.14, o.iron ? 0x3c3a38 : 0x9a917e, 0, 0.07, 0, 0, 0, 0, 36); P.put(new THREE.TorusGeometry(R, 0.1, 8, 40), o.iron ? 0x3c3a38 : 0xb8a06a, 0, H, 0, PI / 2);
    const n = o.iron ? 18 : 6; for (let i = 0; i < n; i++){ const a = i / n * PI * 2 + PI / n; P.cyl(o.iron ? 0.035 : 0.055, o.iron ? 0.035 : 0.07, H, o.iron ? 0x55504a : 0xb8a06a, Math.sin(a) * R, H / 2, Math.cos(a) * R, 0, 0, 0, 8); }
    if (o.iron) for (const y of [1.1, 2.2]) P.put(new THREE.TorusGeometry(R, 0.04, 6, 40), 0x55504a, 0, y, 0, PI / 2);
    const wall = live(new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, H, 40, 1, true), holoM(o.col, o.iron ? 0.05 : 0.13))); wall.position.y = H / 2; P.g.add(wall);
    const rim = live(new THREE.Mesh(new THREE.RingGeometry(R - 0.12, R - 0.04, 48), glowM(o.col, 0.9))); rim.rotation.x = -PI / 2; rim.position.y = 0.15; P.g.add(rim);
    if (!o.iron){ const band = live(new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.05, 40, 1, true), holoM(o.col, 0.7))); P.g.add(band); anim(band, (q, t) => { q.position.y = 0.3 + (t * 0.35 % 1) * (H - 0.4); }); }
    P.solid(0, 0, R + 0.1, H);
  },

  /* ---------- the covert ---------- */
  slate(P, o){   // Rook's corner: where he sleeps when he says he isn't tired, and how many days he has gone without breaking anything
    P.box(1.0, 0.1, 0.62, 0x6a4a3a, 0.75, 0.05, 0.1, 0, 0.1); P.box(0.98, 0.05, 0.36, 0x8a5a3c, 0.77, 0.12, 0.22, 0, 0.1); P.box(0.3, 0.12, 0.42, 0x9a8a70, 0.38, 0.15, 0.05, 0, 0.16);
    P.box(0.05, 1.0, 0.05, DARKWOOD, -0.32, 0.5, -0.1, -0.16); P.box(0.05, 1.0, 0.05, DARKWOOD, 0.32, 0.5, -0.1, -0.16); P.box(0.92, 0.66, 0.04, WOOD, 0, 0.82, -0.12, -0.16);
    const n = o.days ?? 11, m = drawn(0.82, 0.56, 512, (c, W, H) => {
      c.fillStyle = '#25282a'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(240,235,220,.06)'; c.fillRect(W * 0.1, H * 0.5, W * 0.7, H * 0.3);
      c.strokeStyle = c.fillStyle = '#efe7d6'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 9;
      c.beginPath(); ARROW_LINE.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](W * 0.84 + x * 110, H * 0.62 - y * 150)); c.closePath(); c.fill();
      for (let i = 0; i < n; i++){ const k = Math.floor(i / 5), j = i % 5, x = W * 0.09 + k * 118 + j * 20, y = H * 0.3; c.beginPath(); if (j === 4){ c.moveTo(x - 92, y + 116); c.lineTo(x - 4, y + 18); } else { c.moveTo(x + Math.sin(i * 5) * 4, y); c.lineTo(x + Math.sin(i * 9) * 5, y + 132); } c.stroke(); }
      c.font = '700 40px ' + HAND; c.textAlign = 'left'; c.fillText(o.own ? 'DAYS (NEW)' : 'DAYS', W * 0.08, H * 0.2);
    }, { tint: 0xe0dcd2 });
    m.rotation.x = -0.16; m.position.set(0, 0.825, -0.095); P.g.add(m); P.solid(0, -0.1, 0.4, 1.1);
    P.add(looseThing('find-bowl', 0.9), -0.62, 0, 0.32); if (o.lamp) P.lamp(0.06, 0, 0.42, 1.15);
  },
  engine(P){   // out of the ship and up on trestles, its side open
    for (const s of [-0.55, 0.55]){ for (const f of [-1, 1]) P.box(0.08, 0.84, 0.08, IRON, s, 0.4, f * 0.26, f * 0.2); P.box(0.1, 0.08, 0.7, IRON, s, 0.78, 0); }
    const M = P.M(0x7c8894, 0.45, 0.6), D = P.M(0x353a41, 0.6, 0.4), C = P.M(0xb0642e, 0.45, 0.5);
    const tube = (r0, r1, l, m, x) => P.put(new THREE.CylinderGeometry(r0, r1, l, 20), m, x, 1.18, 0, 0, 0, PI / 2);
    tube(0.36, 0.36, 0.9, M, 0.05); tube(0.4, 0.4, 0.09, D, -0.4); tube(0.4, 0.4, 0.09, D, 0.5); tube(0.36, 0.24, 0.3, M, 0.7); tube(0.2, 0.26, 0.26, C, 0.95); tube(0.33, 0.33, 0.12, D, -0.5);
    for (let i = 0; i < 8; i++) P.box(0.02, 0.27, 0.07, STEEL, -0.57, 1.18 + Math.cos(i * PI / 4) * 0.16, Math.sin(i * PI / 4) * 0.16, i * PI / 4);
    P.box(0.52, 0.32, 0.1, 0x20242a, 0.05, 1.2, 0.32); for (const [x, y, c] of [[-0.12, 1.28, 0xb0642e], [0.02, 1.12, 0xc9a24a], [0.16, 1.24, 0x4a7a9a]]) P.cyl(0.028, 0.028, 0.3, c, x, y, 0.385, 0, 0, PI / 2 - 0.3 * (x > 0 ? 1 : -1), 8);
    P.box(0.56, 0.36, 0.04, 0x3e5f8a, 0.75, 0.18, 0.55, -1.2, 0.5); P.solid(-0.4, 0, 0.4, 1.55); P.solid(0.45, 0, 0.4, 1.55);
  },
  crate(P, o){
    const h = o.high, a = o.metal ? 0x5c666f : WOOD, b = o.metal ? 0x3a4149 : DARKWOOD;
    P.box(0.92, h - 0.06, 0.66, a, 0, (h - 0.06) / 2, 0); P.box(0.98, 0.07, 0.72, b, 0, h - 0.035, 0); P.box(0.98, 0.07, 0.72, b, 0, 0.035, 0); for (const s of [-0.3, 0.3]) P.box(0.08, h - 0.05, 0.7, b, s, h / 2 - 0.02, 0);
    P.solid(-0.2, 0, 0.38, h); P.solid(0.2, 0, 0.38, h);
    if (o.bar){ const m = keepsakeModel('ration', { whole: true }); m.scale.setScalar(0.75); P.add(m, 0, h + 0.05, 0, 0.4); m.rotation.x = -PI / 2; m.rotation.z = 0.5; }
    if (o.bucket) helmet(P, 'brisk', 0, h, 0.02, 0.2); if (o.lamp) P.lamp(0.72, 0, 0.36, 1.05);
  },
  supplies(P){ for (const [x, y, z, w, r] of [[-0.5, 0, 0, 0.8, 0.06], [0.42, 0, 0.1, 0.76, -0.1], [-0.12, 0.62, 0.02, 0.72, 0.2]]){ P.box(w, 0.6, w * 0.9, WOOD, x, y + 0.31, z, 0, r); P.box(w + 0.05, 0.07, w * 0.9 + 0.05, DARKWOOD, x, y + 0.56, z, 0, r); P.box(w + 0.05, 0.07, w * 0.9 + 0.05, DARKWOOD, x, y + 0.06, z, 0, r); } P.cyl(0.24, 0.27, 0.7, 0x7a6a52, 0.95, 0.35, 0.72); P.add(looseThing('find-rope', 1.1), -0.95, 0, 0.7); P.solid(-0.5, 0, 0.5, 0.62); P.solid(0.42, 0.1, 0.48, 0.62); P.solid(0.95, 0.72, 0.27, 0.7); },
  plates(P, o){   // a small anvil on a block, and on it what the smiths of Caldus know how to make
    P.cyl(0.3, 0.34, 0.6, DARKWOOD, 0, 0.3, 0, 0, 0, 0, 12); P.cyl(0.315, 0.32, 0.05, IRON, 0, 0.46, 0, 0, 0, 0, 12);
    P.box(0.36, 0.1, 0.24, 0x3a4048, 0, 0.65, 0); P.box(0.2, 0.1, 0.16, 0x3a4048, 0, 0.74, 0); P.box(0.56, 0.13, 0.25, 0x565e68, 0, 0.855, 0); P.cyl(0.02, 0.11, 0.24, 0x565e68, -0.39, 0.86, 0, 0, 0, PI / 2, 10); P.solid(0, 0, 0.36, 0.9);
    if (o.mould){ const m = keepsakeModel('mould', { whole: true }); m.scale.setScalar(1.25); P.add(m, 0, 1.14, 0, 0.2); P.cyl(0.5, 0.62, 0.03, 0x2a2826, 0, 0.016, 0, 0, 0, 0, 20); }
    else { const q = smallHelm(o.red ? { color: 0xa2442f } : {}); q.scale.setScalar(0.95); q.rotation.set(-0.5, 0, 0); P.add(q, 0.02, 1.06, -0.02, 0.5); }
  },
  board(P, o){
    for (const s of [-1, 1]) P.box(0.11, 2.3, 0.11, DARKWOOD, s * 0.86, 1.15, 0); P.box(1.7, 1.34, 0.07, WOOD, 0, 1.5, 0); P.box(2.0, 0.09, 0.2, DARKWOOD, 0, 2.3, 0); P.solid(-0.7, 0, 0.24, 2.3); P.solid(0.7, 0, 0.24, 2.3); P.solid(0, 0, 0.24, 2.3);
    const m = drawn(1.56, 1.2, 640, (c, W, H) => { c.fillStyle = '#cdb98f'; c.fillRect(0, 0, W, H); c.fillStyle = '#4a1c14'; c.font = '700 64px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.title, W / 2, 56); c.fillRect(W * 0.1, 96, W * 0.8, 4); c.textAlign = 'left'; c.font = '600 58px ' + FONT;
      o.rows.forEach((r, i) => { const y = 154 + i * 88; c.fillStyle = '#2c2016'; c.fillText(r, W * 0.12, y); if ((o.struck || []).includes(i)){ c.strokeStyle = '#8a2a1c'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.1, y + 4); c.lineTo(W * 0.14 + c.measureText(r).width, y - 6); c.stroke(); } }); }, { tint: 0xe2dccc });
    m.position.set(0, 1.5, 0.042); P.g.add(m);
  },

  /* ---------- the citadel ---------- */
  kit(P, o){   // the Captain's crate: his cup on it, or its lid up and nothing in it
    const C = kitCrate(0x7a6a3a), top = 0.62; if (C){ P.add(C.g, 0, 0, 0); if (o.open) C.open(1); } else P.box(0.9, 0.55, 0.6, 0x5c666f, 0, 0.28, 0);
    const b = C ? new THREE.Box3() : null; if (C && !o.open){ C.g.updateMatrixWorld(true); b.setFromObject(C.g); } const y = b && isFinite(b.max.y) && !o.open ? b.max.y - P.g.position.y : top;
    P.solid(0, 0, 0.5, o.open ? 0.5 : y);
    if (o.mug){ P.cyl(0.052, 0.045, 0.12, 0xc8ccd0, 0.12, y + 0.06, 0.04); P.put(new THREE.TorusGeometry(0.034, 0.009, 6, 12), 0xc8ccd0, 0.18, y + 0.065, 0.04); live(P.cyl(0.044, 0.044, 0.004, new THREE.MeshBasicMaterial({ color: 0x24140c }), 0.12, y + 0.112, 0.04)); }
    if (o.lamp) P.lamp(-0.62, 0, 0.42, 1.1);
  },
  desk(P){
    P.box(1.5, 0.06, 0.72, 0x6a747d, 0, 1.03, 0); for (const s of [-1, 1]) P.box(0.08, 1.0, 0.6, 0x3a4149, s * 0.66, 0.5, 0); P.box(1.3, 0.5, 0.05, 0x4c565f, 0, 0.7, -0.28); P.solid(-0.4, 0, 0.42, 1.06); P.solid(0.4, 0, 0.42, 1.06);
    book(P, 1.065, 0.08, 0.02, { names: ['Plate, 2 crates', 'Rations, 9', 'Rations, stale, 1', 'Bolts, 40 cases', 'Bacta, 6', 'Caf, 1 tin', 'Boots, 12 pair', 'Blankets, 41', 'Relay parts', 'Paint, blue'] });
    for (let i = 0; i < 3; i++) P.box(0.2, 0.025, 0.28, [0x2f7fd6, 0x8d97a2, 0x7a6a3a][i], -0.58, 1.075 + i * 0.026, -0.1, 0, 0.1 * i - 0.1);
  },
  numbers(P, o){
    for (const s of [-1, 1]){ P.box(0.14, 3.5, 0.14, 0x5c6a76, s * 2.62, 1.75, -0.06); P.box(0.5, 0.1, 0.7, 0x5c6a76, s * 2.62, 0.05, -0.06); P.solid(s * 2.62, 0, 0.3, 3.5); } P.box(5.4, 2.7, 0.12, 0x2a333c, 0, 2.05, -0.06); P.box(5.5, 0.08, 0.2, 0x8ea0ae, 0, 3.42, -0.04); P.box(5.5, 0.08, 0.2, 0x8ea0ae, 0, 0.68, -0.04);
    for (const s of [-2, -1, 0, 1, 2]) P.solid(s, -0.06, 0.3, 3.5);
    const m = drawn(5.2, 2.56, 1600, (c, W, H) => listFace(c, W, H, o), { lit: true }); m.position.set(0, 2.05, 0.012); P.g.add(m);
  },
  spot(P, o){   // the third place in the line: Moss's, and yours
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const a = live(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.05), glowM(0x3fd0c0, 0.8))), b = a.clone(); live(b); for (const q of [a, b]){ q.rotation.x = -PI / 2; q.position.set(x * 0.42, 0.03, z * 0.42); P.g.add(q); } b.rotation.z = PI / 2; a.position.x -= x * 0.095; b.position.z -= z * 0.095; }
    P.box(0.5, 0.42, 0.42, 0x4c565f, 0, 0.21, -0.62); P.box(0.54, 0.05, 0.46, 0x3a4149, 0, 0.425, -0.62); P.solid(0, -0.62, 0.32, 0.45); helmet(P, 'moss', 0, 0.45, -0.6, 0);
  },
  pegs(P, o){   // two hooks off the same wall
    for (const s of [-1, 1]){ P.box(0.1, 2.2, 0.1, 0x4c565f, s * 0.86, 1.1, -0.05); P.box(0.3, 0.08, 0.46, 0x4c565f, s * 0.86, 0.04, 0); P.solid(s * 0.86, 0, 0.18, 2.2); } P.box(1.84, 0.62, 0.07, 0xb8c2ca, 0, 1.72, -0.05); P.box(1.9, 0.06, 0.13, 0x4c565f, 0, 2.06, -0.05); P.box(1.9, 0.06, 0.13, 0x4c565f, 0, 1.38, -0.05);
    ['CT-0451', 'CT-0452'].forEach((n, i) => { const x = i ? 0.42 : -0.42; P.label(n, 0.6, x, 1.9, -0.012, { plate: '#25303a', ink: '#d6e2ea' }); P.cyl(0.02, 0.02, 0.2, 0x8d97a2, x, 1.66, 0.06, PI / 2); });
    if (o.helm) helmet(P, 'marshal', -0.42, 1.36, 0.17, 0);
    if (o.tag){ const m = keepsakeModel('tag', { whole: true }); m.scale.setScalar(0.6); P.add(m, 0.0, 1.62, 0.02); }
    if (o.lamp){ P.box(0.46, 0.34, 0.36, 0x4c565f, -0.42, 0.17, 0.16); P.lamp(-0.42, 0.34, 0.16, 1.1); }
  },
};
export function homeProp([kind, x, z, turn = 0, o = {}]){ const B = PROPS[kind]; if (B) B(frame(x, z, turn), o); }
