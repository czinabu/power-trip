// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ACADEMY ON MUSTAFAR: the Sith's home, its five rooms (data/hub-academy.js). Like the other homes each room is its own arena build. It
// is the house of data/seven.js and the end of data/ash-road.js, so it is in their stone: violet basalt cut plain, ribs down every
// wall, six-sided pillars, fire running in gutters under iron, and one lamp that somebody lights every evening.
//
// Every station gets an ember ring and a sign (world/arenas/hub-kit.js); game/hub.js reads the same list for its prompts. Anything
// that moves is flagged noBake and listed in shared.hubAnim. Everything past the play square is a picture: no collision.

import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { arenaKit, seeded } from './kit.js';
import { PI, std, glowM, holoM, live, anim, spinner, roundStep, hubStations, hubDoorSigns } from './hub-kit.js';
import { archFrame, roundBlock } from '../shapes.js';
import { ACADEMY_WINGS, LONG_BEDS } from '../../data/hub-academy.js';
import { growWing } from './growth-kit.js';
import { buildGrowth } from '../../game/hub-growth.js';
import { templeFolk } from './tython-folk.js';
import { shuttle } from './tython.js';
import { spot } from '../spots.js';

const EMBER = 0xff8a3a, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const pic = (m) => { m.userData.passThrough = true; m.castShadow = false; return m; };
const blind = (m) => { m.userData.noWindows = true; return m; };

export function buildAcademyHub(L){
  shared.hubAnim = []; shared.anchors = { done: true };
  const wing = Object.keys(ACADEMY_WINGS).find(k => ACADEMY_WINGS[k].level.layout === L.layout) || 'hall', W = ACADEMY_WINGS[wing];
  const K = arenaKit(), R = seeded(wing.length * 41 + 7), M = mats(), st = buildGrowth('academy');   // (how far it has grown: the host's, in a party)
  // (nobody else lives in this mountain: no lit windows in its walls)
  { const { box } = K; K.box = (...a) => blind(box(...a)); }
  ({ hall, floor, longroom, study, gate })[wing]({ L, K, M, R, W, H: shared.arenaHalf });
  growWing(K, 'academy', wing, st, { stone: 0x6e6480, stoneD: 0x4c4258, trim: 0xb08a48, crate: 0x5e4232, wood: 0x5e4232, cloth: 0x7a2428, ink: '#ffcfa0', edge: 'rgba(255,138,58,.85)', plate: 'rgba(22,16,24,.92)' });
  hubStations(W, K, { ring: EMBER, stone: { stone: 0x4c4258, trim: 0xb08a48, glow: EMBER }, tall: ['table', 'shuttle'], beacon: (x, z) => mapPost(K, M, x, z, wing === 'hall' ? 0.9 : 0.45) });
  hubDoorSigns(W, ACADEMY_WINGS, K, { signY: wing === 'longroom' ? 5.5 : 7.5, runner: EMBER });
  templeFolk(wing, 'academy', st);
}

function mats(){
  return { stone: std(0x7a6c80, 0.94), stoneD: std(0x5c5068, 0.95), rib: std(0x473d54, 0.9, 0.1), slab: std(0x67596e, 0.85), black: std(0x1c1622, 0.6, 0.3), iron: std(0x3a3644, 0.55, 0.5), roof: std(0x4a4054, 1),
    wood: std(0x5e4232, 0.86), woodD: std(0x432e26, 0.9), sheet: std(0xb8aca0, 0.95), wool: std(0x7a3436, 0.98), woolD: std(0x54404e, 0.98), brass: std(0xb08a48, 0.45, 0.6), red: std(0x7a2428, 0.95),
    fire: glowM(0xff7a22), hot: glowM(0xffb45a), lamp: glowM(0xffd890), dark: glowM(0x0a070c) };
}

/* ---------------- the pieces the rooms share ---------------- */
const TURN = { n: 0, s: PI, e: -PI / 2, w: PI / 2 };
/* the ROOM: four plain walls just past the play square with a rib down them every `step`, a door where the wing has one (or a window:
   win { side, w (half its width), h }), and a flat stone lid on beams. All of it a picture */
function room({ K, M, W, H }, { high, step, win = null, dw = 2.9, dh = 6.4, lid = true, sides = 'nsew' }){
  const off = H + 1, T = 1.2, len = off * 2 + T * 2;
  const put = (side, geo, m, a, y, d, rx = 0, ry = 0, rz = 0) => { const th = TURN[side], s = Math.sin(th), c = Math.cos(th), q = K.deco(geo, m, -s * d + c * a, y, -c * d - s * a); q.rotation.set(rx, th + ry, rz, 'YXZ'); return blind(pic(q)); };
  // what is left of a wall over a round head: hw half its width, h to the top of it
  const over = (side, hw, h, d, t, m) => { const q = new THREE.Shape(); q.moveTo(-hw - 0.05, h - hw); q.lineTo(-hw - 0.05, h + 0.3); q.lineTo(hw + 0.05, h + 0.3); q.lineTo(hw + 0.05, h - hw); q.lineTo(hw, h - hw); q.absarc(0, h - hw, hw, 0, PI, false); q.closePath(); put(side, new THREE.ExtrudeGeometry(q, { depth: t, bevelEnabled: false, curveSegments: 18 }), m, 0, 0, d + t / 2); };
  for (const side of sides){
    const door = !!(W.doors && W.doors[side]), isWin = win && win.side === side, hw = door ? dw : isWin ? win.w : 0, hh = door ? dh : isWin ? win.h : 0, mid = off + T / 2;
    if (!hw) put(side, B(len, high, T), M.stone, 0, high / 2, mid);
    else {
      const seg = len / 2 - hw; for (const s of [-1, 1]) put(side, B(seg, high, T), M.stone, s * (hw + seg / 2), high / 2, mid);
      put(side, B(hw * 2 + 0.1, high - hh, T), M.stone, 0, (high + hh) / 2, mid); over(side, hw, hh, mid, T * 0.98, M.stone);
      for (const d of [off - 0.1, off + T - 0.3]) put(side, archFrame(hw * 2, hh, 0.7, 0.4, 14), M.rib, 0, 0, d);
    }
    // the foot of it, a course along the top, and the ribs, each with a bracket up under the beams
    for (const s of hw ? [-1, 1] : [0]){ const w = hw ? len / 2 - hw - 0.7 : len; put(side, B(w, 0.7, 0.4), M.stoneD, s * (hw + 0.7 + w / 2), 0.35, off - 0.2); } put(side, B(len, 0.6, 0.5), M.stoneD, 0, high - 0.9, off - 0.2);
    for (let a = step / 2; a < off; a += step) for (const s of [-1, 1]) if (a > hw + 1.1){ put(side, B(0.9, high, 0.55), M.rib, s * a, high / 2, off - 0.25); put(side, B(0.9, 0.9, 1.7), M.rib, s * a, high - 0.55, off - 1.0, -0.5); }
    if (door){   // the passage beyond: a floor, its walls, and the fire somewhere past the turn of it
      put(side, B(hw * 2, 0.2, 9), M.stoneD, 0, -0.06, off + T + 4.5); for (const s of [-1, 1]) put(side, B(0.5, hh, 9), M.rib, s * (hw + 0.25), hh / 2, off + T + 4.5); put(side, B(hw * 2 + 1, 0.4, 9), M.rib, 0, hh, off + T + 4.5);
      put(side, new THREE.PlaneGeometry(hw * 2, hh), new THREE.MeshBasicMaterial({ color: 0xc8582a, fog: false }), 0, hh / 2, off + T + 8.6);
      for (const s of [-1, 1]){ put(side, B(0.7, hh - 0.6, 0.26), M.black, s * (hw - 0.1), (hh - 0.6) / 2, off + T + 0.6, 0, s * 1.1); }   // (two iron leaves, standing open)
    }
  }
  if (lid){ pic(K.deco(new THREE.PlaneGeometry(len, len), M.roof, 0, high, 0, PI / 2)).receiveShadow = false; for (let z = step / 2; z < off; z += step) for (const s of [-1, 1]) pic(K.deco(B(len, 0.7, 0.8), M.rib, 0, high - 0.3, s * z)); }
  return { off, T, put, over, len };
}
/* fire in a GUTTER let into the floor, under iron bars: light, and nothing that burns you */
function gutter({ K, M }, x0, z0, x1, z1, w = 1.5){
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bar = (a, b, h, along, across, y) => pic(K.deco(alongX ? B(a, h, b) : B(b, h, a), M.iron, cx + (alongX ? along : across), y, cz + (alongX ? across : along)));
  const f = live(K.deco(new THREE.PlaneGeometry(alongX ? l : w, alongX ? w : l), glowM(0xff7a22), cx, 0.03, cz, -PI / 2)); anim(f, (o, t) => { const k = 0.9 + Math.sin(t * 1.7 + cx) * 0.06 + Math.sin(t * 4.3 + cz) * 0.04; o.material.color.setRGB(1.0 * k, 0.2 * k, 0.016 * k); });
  for (const o of [-1, 1]) bar(l + 0.3, 0.18, 0.12, 0, o * (w / 2 + 0.06), 0.06); for (let k = 0; k < l / 0.62; k++) bar(0.2, w + 0.1, 0.08, -l / 2 + 0.3 + k * 0.62, 0, 0.09);
  for (const s of [-0.3, 0.3]) spot('lava', cx + (alongX ? s * l : 0), 0.3, cz + (alongX ? 0 : s * l));
}
// a six-sided PILLAR up to the lid
function pillar({ K, M }, x, z, high, r = 0.95){ K.column(x, z, r, high, M.stoneD, { seg: 6, taper: 0.9 }); pic(K.deco(new THREE.CylinderGeometry(r * 1.42, r * 1.58, 0.6, 6), M.rib, x, 0.3, z)); pic(K.deco(new THREE.CylinderGeometry(r * 1.5, r * 1.05, 0.7, 6), M.rib, x, high - 0.5, z)); }
// an iron BOWL of fire on a stem
function bowl({ K, M }, x, z, h = 1.5){
  K.column(x, z, 0.26, h - 0.3, M.black, { wallKick: false, seg: 6, taper: 0.7 }); pic(K.deco(new THREE.CylinderGeometry(0.72, 0.34, 0.42, 6), M.iron, x, h - 0.1, z)); live(K.deco(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 6), M.hot, x, h + 0.1, z));
  for (let n = 0; n < 3; n++){ const f = live(K.deco(new THREE.ConeGeometry(0.26, 0.86 - n * 0.15, 6), n % 2 ? M.hot : M.fire, x + (n - 1) * 0.2, h + 0.48, z + (n === 1 ? 0.14 : -0.1))); anim(f, (o, t, b) => { const k = 0.85 + Math.sin(t * (7 + n * 2.3) + x) * 0.15; o.scale.y = k; o.position.y = b.y + (k - 1) * 0.4; }); }
  spot('fire', x, h + 0.5, z);
}
// long red CLOTH down a wall or a pillar, with nothing on it
function cloth({ K }, x, y, z, ry, w, h){ K.banner(x, y, z, ry, w, h, 0x7a2428, 0x1c1622, null); }
/* the ACADEMY MAP: a black post with the house's five rooms over it in embers (fast travel) */
function mapPost(K, M, x, z, s){
  K.column(x, z, 0.5 + s * 0.5, 1.05, M.black, { wallKick: false, seg: 6, taper: 0.8 }); pic(K.deco(new THREE.CylinderGeometry(0.68 + s * 0.55, 0.68 + s * 0.55, 0.1, 6), M.brass, x, 1.1, z));
  const g = new THREE.Group(); g.position.set(x, 1.8 + s * 0.4, z); shared.arenaGroup.add(g); const h = holoM(EMBER, 0.24 + s * 0.14), k = 0.34 + s * 0.4;
  const blk = (w, d, bx, bz, t = 0.18) => { const b = live(new THREE.Mesh(B(w * k, t * k, d * k), h)); b.position.set(bx * k, 0, bz * k); g.add(b); };
  blk(1.2, 1.2, 0, 0, 0.5); blk(0.9, 0.9, -1.5, 0); blk(1.3, 1.3, 1.6, 0); blk(0.8, 0.8, 0, 1.4); blk(1.2, 1.2, 1.6, 1.6, 0.06); blk(3, 0.1, 0, 0, 0.04); blk(0.1, 1.5, 0, 0.7, 0.04); spinner(g, 0.3); spot('holo', x, 1.8, z, 0.6 + s * 0.4);
}
// the LAMP: brass, with a flame you can see from the road (as it stands in data/seven.js)
function lamp(M, x, y, z, k = 1){
  const g = new THREE.Group(); for (const [geo, m, py, tall] of [[[0.15, 0.18, 0.07, 10], M.brass, 0.035], [[0.03, 0.03, 0.26, 6], M.brass, 0.17], [[0.09, 0.12, 0.09, 10], M.brass, 0.33], [null, M.lamp, 0.46, 1.35], [[0.04, 0.1, 0.07, 10], M.brass, 0.62]]){
    const q = new THREE.Mesh(geo ? new THREE.CylinderGeometry(...geo) : new THREE.SphereGeometry(0.1, 10, 8), m); q.position.y = py; if (tall) q.scale.y = tall; q.userData.passThrough = q.userData.noBake = true; g.add(q); }
  g.position.set(x, y, z); g.scale.setScalar(k); shared.arenaGroup.add(g); spot('fire', x, y + 0.4, z, 0.5); return g;
}
// a chair with a tall back, facing along ry
function chair({ K, M }, x, z, ry, k = 1){ const s = Math.sin(ry), c = Math.cos(ry), at = (px, py, pz, w, h, d, m) => pic(K.deco(B(w * k, h * k, d * k), m, x + (px * c + pz * s) * k, py * k, z + (-px * s + pz * c) * k, 0, ry)); at(0, 0.32, 0, 1.0, 0.64, 0.95, M.black); at(0, 1.5, -0.42, 1.0, 1.9, 0.18, M.black); at(0, 0.68, 0.02, 0.84, 0.08, 0.8, M.red); for (const q of [-1, 1]) at(q * 0.46, 0.8, 0, 0.12, 0.5, 0.86, M.black); solids.push({ x, z, r: 0.55 * k, h: 2.4 * k }); }

/* ---------------- THE FIRE HALL ---------------- */
function hall(o){
  const { K, M, H } = o, HIGH = 14, S = room(o, { high: HIGH, step: 7.2, win: { side: 'n', w: 5.2, h: 11 } });
  // the great window: its bars, a step up into it, and the fire under the cliff outside
  for (const a of [-2.6, 0, 2.6]) S.put('n', B(0.18, 10.6, 0.2), M.black, a, 5.4, S.off + 0.7); for (const y of [3.8, 7.2]) S.put('n', B(10.4, 0.16, 0.18), M.black, 0, y, S.off + 0.7);
  S.put('n', B(10.4, 0.8, 1.6), M.slab, 0, 0.4, S.off + 0.2); S.put('n', new THREE.PlaneGeometry(34, 8), M.fire, 0, 0.04, S.off + 8, -PI / 2);
  for (const [x, d, h] of [[-10, 5, 3.4], [-6, 9, 1.5], [7, 8.4, 1.9], [11, 5, 4.4], [1.8, 11, 1.1]]) S.put('n', new THREE.CylinderGeometry(h * 0.35, h * 0.62, h, 6), M.stoneD, x, h / 2, S.off + d);
  spot('lava', 0, 0.6, -S.off - 6);
  for (const s of [-1, 1]){
    for (const z of [-24, -13, 13, 24]) pillar(o, s * 17, z, HIGH, 1.1);
    gutter(o, s * 13.6, -26, s * 13.6, -4.6, 2.2); gutter(o, s * 13.6, 4.6, s * 13.6, 26, 2.2); gutter(o, s * 30.6, -27, s * 30.6, -5.4, 1.2); gutter(o, s * 30.6, 5.4, s * 30.6, 27, 1.2);
    for (const z of [-18.5, 18.5]) for (const q of [-1, 1]) K.box(s * 22.5, z + q * 3.4, 0.5, 2.1, 0.55, M.slab, { climbable: true });   // (benches down the aisles, for a house that has never been full)
    for (const z of [-24, -13, 13, 24]) cloth(o, s * 15.75, 7.6, z, -s * PI / 2, 1.5, 6.4);
    bowl(o, s * 6, 26);
  }
  // the BLACK TABLE: a slab nobody has ever sat at the foot of, with the galaxy in it in embers, and his chair
  const tz = -6; K.box(0, tz, 2.9, 1.7, 1.0, M.black, { climbable: true }); pic(K.deco(B(6.2, 0.14, 3.8), M.slab, 0, 1.04, tz)); pic(K.deco(B(5.7, 0.03, 3.3), M.black, 0, 1.125, tz)); chair(o, 0, tz - 3.4, 0, 1.3);
  const g = new THREE.Group(); g.position.set(0, 1.5, tz); shared.arenaGroup.add(g); const R = o.R, pts = []; for (let i = 0; i < 260; i++){ const a = R() * PI * 2, d = Math.pow(R(), 0.7), t = a + d * 5; pts.push(Math.cos(Math.floor(a / PI) * PI + d * 5 + (R() - 0.5) * 0.7) * d * 2.1, (R() - 0.5) * 0.16 * (1.2 - d), Math.sin(Math.floor(t / PI) * PI + d * 5 + (R() - 0.5) * 0.7) * d * 1.35); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const P = live(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffa050, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }))); g.add(P); anim(P, (q, t) => { q.rotation.y = t * 0.05; });
  for (const r of [0.7, 1.35]) { const q = live(new THREE.Mesh(new THREE.RingGeometry(r, r + 0.03, 48), holoM(EMBER, 0.5))); q.rotation.x = -PI / 2; g.add(q); } spot('holo', 0, 1.6, tz);
  // the floor: a black line round the middle, and a runner of old red up to the table
  pic(K.deco(new THREE.PlaneGeometry(4.2, 24), M.red, 0, 0.02, 12, -PI / 2)).receiveShadow = true; for (const s of [-1, 1]) pic(K.deco(new THREE.PlaneGeometry(0.16, 24), M.brass, s * 1.9, 0.026, 12, -PI / 2));
  pic(K.deco(new THREE.RingGeometry(8.3, 8.6, 6), M.black, 0, 0.024, tz, -PI / 2, 0, PI / 6)); pic(K.deco(new THREE.RingGeometry(10.6, 10.74, 6), M.black, 0, 0.024, tz, -PI / 2, 0, PI / 6));
}

/* ---------------- THE PRACTICE FLOOR ---------------- */
function floor(o){
  const { K, M } = o, HIGH = 15; room(o, { high: HIGH, step: 8.2 });
  // the RING, worn pale in the middle by everybody who has stood in it (data/duel-mode.js ring.academy: keep it clear out to `big`)
  const x = 12, z = 0; pic(K.deco(new THREE.CircleGeometry(9.6, 64), std(0x83768a, 0.8), x, 0.02, z, -PI / 2)).receiveShadow = true; pic(K.deco(new THREE.CircleGeometry(3.4, 48), std(0x958898, 0.75), x, 0.026, z, -PI / 2)).receiveShadow = true;
  for (const [a, b] of [[9.6, 10.0], [3.4, 3.55], [15.4, 15.55]]) pic(K.deco(new THREE.RingGeometry(a, b, 72), M.black, x, 0.03, z, -PI / 2));
  for (let i = 0; i < 7; i++){ const a = i / 7 * PI * 2 + PI / 2, m = B(0.3, 0.03, 1.2); pic(K.deco(m, i === 6 ? M.fire : M.black, x + Math.cos(a) * 8.8, 0.03, z - Math.sin(a) * 8.8, 0, a - PI / 2)); }   // (seven strokes: the last of them is hers)
  for (const s of [-1, 1]){ gutter(o, -30, s * 33.4, s > 0 ? -6 : 30, s * 33.4, 2.4); if (s > 0) gutter(o, 6, 33.4, 30, 33.4, 2.4); for (const px of [-24, -8, 8, 24]) if (s < 0 || Math.abs(px) > 6) pillar(o, px, s * 28.4, HIGH, 1.15); for (const px of [-24, -8, 24]) cloth(o, px, 8, s * 27.1, s > 0 ? PI : 0, 1.7, 7); }
  // the POSTS: to hit, and the marks on them
  for (const [px, pz] of [[-18, -24], [-14, -25.2], [-10, -24], [-20, -18.4], [-8, -18.4]]) post(o, px, pz);
  // the LONG NIGHT: a low black altar of a gate with nothing behind it, where they come at you
  for (const s of [-1, 1]) K.box(-14 + s * 2.6, 25.4, 0.5, 0.5, 4.2, M.black); pic(K.deco(B(6.6, 0.7, 1.2), M.black, -14, 4.5, 25.4)); live(K.deco(new THREE.PlaneGeometry(4.2, 4.2), holoM(0xff3a20, 0.3), -14, 2.1, 25.5, 0, PI));
  // racks of plain hilts, and benches; the honours wall
  for (const [px, pz, ax] of [[-26, -28.2, 1], [35.2, 28, 0], [35.2, 32, 0]]){ K.box(px, pz, ax ? 1.8 : 0.35, ax ? 0.35 : 1.8, 1.1, M.woodD); for (let k = 0; k < 6; k++) pic(K.deco(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), M.iron, px + (ax ? -1.4 + k * 0.56 : -0.05), 1.3, pz + (ax ? -0.05 : -1.4 + k * 0.56), 0.2)); }
  K.box(28, -25.4, 2.2, 0.3, 3.0, M.black); for (let i = 0; i < 8; i++) pic(K.deco(B(0.8, 0.12, 0.05), i % 3 ? M.brass : M.fire, 26.6 + (i % 4) * 0.95, 1.4 + (i >> 2) * 0.7, -25.08));
  // the STEP along the east wall, to watch from
  K.box(35, 0, 2.4, 9, 0.45, M.slab, { climbable: true, step: true }); K.box(36.2, 0, 1.2, 9, 0.9, M.stoneD, { climbable: true, step: true });
  // the BALANCE: seven cut stones, each a little higher than the last, over a bed of raked ash
  pic(K.deco(new THREE.CircleGeometry(6.4, 6), std(0x3c3442, 0.98), 28, 0.024, 19.5, -PI / 2)).receiveShadow = true; pic(K.deco(new THREE.RingGeometry(6.4, 6.8, 6), M.black, 28, 0.03, 19.5, -PI / 2));
  for (let i = 0; i < 7; i++){ const a = i * 0.98 + 2.6, d = i === 6 ? 0 : 4.3, h = 0.5 + i * 0.32; K.column(28 + Math.cos(a) * d, 19.5 + Math.sin(a) * d, 0.82, h, i % 2 ? M.slab : M.stoneD, { wallKick: false, seg: 6, taper: 0.94, climbable: true }); }
  for (const pz of [-14, 14]) K.box(-34.6, pz, 0.5, 3, 0.55, M.slab, { climbable: true });   // (benches either side of the door)
  bowl(o, -33, -6.4); bowl(o, -33, 6.4); bowl(o, -6.4, 35, 1.6); bowl(o, 6.4, 35, 1.6);
}
function post({ K, M, R }, x, z){
  K.column(x, z, 0.34, 2.5, M.woodD, { wallKick: false, seg: 10, taper: 0.95 }); pic(K.deco(new THREE.CylinderGeometry(0.62, 0.7, 0.24, 10), M.rib, x, 0.12, z));
  for (let k = 0; k < 7; k++) pic(K.deco(B(0.5, 0.05, 0.06), k % 3 ? M.black : M.fire, x + (R() - 0.5) * 0.1, 1.05 + R() * 1.1, z + 0.31, 0, 0, (R() - 0.5) * 1.6));
}

/* ---------------- THE LONG ROOM ---------------- */
function longroom(o){
  const { K, M, H } = o, HIGH = 7, S = room(o, { high: HIGH, step: 5, dw: 2.1, dh: 4.7, win: { side: 's', w: 1.1, h: 4.2 } }), zs = S.off;
  // the window: a deep sill, a bench under it, and the lamp
  const sill = 1.35; pic(K.deco(B(2.3, sill, 1.3), M.stone, 0, sill / 2, zs + 0.6)); pic(K.deco(B(2.9, 0.14, 1.7), M.slab, 0, sill, zs + 0.45)); for (const [w, h, x, y] of [[0.08, 2.8, 0, 2.8], [2.2, 0.08, 0, 2.7]]) pic(K.deco(B(w, h, 0.08), M.black, x, y, zs + 0.9));
  lamp(M, 0, sill + 0.07, zs + 0.2, 1.25); const pool = live(K.deco(new THREE.CircleGeometry(3.4, 32), holoM(0xffa04a, 0.13), 0, 0.03, H - 2.2, -PI / 2)); anim(pool, (q, t) => { q.material.opacity = 0.12 + Math.sin(t * 6.1) * 0.008 + Math.sin(t * 2.7) * 0.012; });
  K.box(0, H - 0.7, 1.9, 0.42, 0.5, M.wood, { climbable: true });
  S.put('s', new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: 0x4a2636, fog: false }), 0, 3, zs + 14, 0, 0); S.put('s', new THREE.PlaneGeometry(30, 2.4), M.fire, 0, -0.6, zs + 13.8);   // (the road, a long way down in the dark)
  // posts of old timber down either side, holding the beams up
  for (const s of [-1, 1]) for (const z of [-11, -4, 6, 13]){ K.box(s * 7.4, z, 0.3, 0.3, HIGH - 0.6, M.woodD); pic(K.deco(B(2.4, 0.3, 0.42), M.woodD, s * 7.4, HIGH - 0.85, z)); }
  LONG_BEDS.forEach(([x, z], i) => bed(o, x, z, i % 2 ? M.woolD : M.wool, i < 9, i));
  // the TABLE they eat at, with the stools pushed under it, and a stove
  K.box(0, -2, 1.0, 3.2, 0.92, M.wood, { climbable: true }); pic(K.deco(B(2.2, 0.1, 6.7), M.woodD, 0, 0.95, -2)); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) pic(K.deco(new THREE.CylinderGeometry(0.24, 0.2, 0.5, 8), M.woodD, s * 1.35, 0.25, -4.6 + k * 1.3));
  for (let k = 0; k < 9; k++) pic(K.deco(new THREE.CylinderGeometry(0.17, 0.11, 0.1, 10), k % 4 ? M.sheet : M.brass, (k % 2 ? 0.62 : -0.62), 1.05, -4.7 + k * 0.66));
  K.column(0, 6.4, 0.75, 1.5, M.black, { wallKick: false, seg: 8, taper: 0.85 }); pic(K.deco(new THREE.CylinderGeometry(0.2, 0.2, HIGH - 1.4, 8), M.black, 0, (HIGH + 1.4) / 2, 6.4)); live(K.deco(B(0.62, 0.36, 0.04), M.hot, 0, 0.72, 5.68)); spot('fire', 0, 0.8, 5.6);
  pic(K.deco(new THREE.PlaneGeometry(5.4, 10), M.woolD, 0, 0.022, -2, -PI / 2)).receiveShadow = true; for (const s of [-1, 1]) pic(K.deco(new THREE.PlaneGeometry(0.3, 10), M.wool, s * 2.3, 0.028, -2, -PI / 2));   // (a rug under the table)
  // small LIGHTS on the timber, and nine hooks by the door with nine cloaks on them: the four after those are bare
  for (const s of [-1, 1]) for (const z of [-4, 6]){ pic(K.deco(B(0.5, 0.07, 0.07), M.iron, s * 6.9, 3.2, z)); live(K.deco(new THREE.OctahedronGeometry(0.2), M.lamp, s * 6.7, 2.95, z)); }
  pic(K.deco(B(8.4, 0.14, 0.1), M.woodD, -9.4, 2.1, H + 0.62)); for (let k = 0; k < 13; k++){ const a = -13.2 + k * 0.63; pic(K.deco(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), M.brass, a, 2.08, H + 0.5, PI / 2)); if (k < 9) pic(K.deco(roundBlock(0.2, 1.0 - (k % 3) * 0.12, 0.07, { r: 0.06, batter: 0.05, lip: 0, seg: 1 }), k % 2 ? M.woolD : M.wool, a, 1.5 + (k % 3) * 0.06, H + 0.48)); }
  // YOUR THINGS: an older bed than the others, a chest at the foot of it, and a hook with a small cloak still on it
  const tx = -10.6, tz = -18.4; bed(o, tx, tz, M.woolD, false, 20); K.box(-7.4, -19.2, 0.9, 0.5, 0.75, M.wood, { climbable: true }); pic(K.deco(B(1.9, 0.12, 1.1), M.woodD, -7.4, 0.8, -19.2)); pic(K.deco(B(0.2, 0.22, 0.05), M.brass, -7.4, 0.6, -18.68));
  pic(K.deco(B(1.6, 0.14, 0.12), M.woodD, -7.4, 2.4, -H + -0.6)); pic(K.deco(B(0.62, 1.05, 0.14), M.red, -7.75, 1.8, -H - 0.5)); for (const a of [-7.75, -7.1]) pic(K.deco(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), M.brass, a, 2.36, -H - 0.44, PI / 2));
}
function bed({ K, M }, x, z, wool, used, i){
  const s = Math.sign(x); K.box(x, z, 1.15, 0.62, 0.5, M.wood, { climbable: true }).visible = false;
  pic(K.deco(B(2.3, 0.22, 1.24), M.wood, x, 0.36, z)); for (const a of [-1, 1]) for (const b of [-1, 1]) pic(K.deco(B(0.12, 0.5, 0.12), M.woodD, x + a * 1.05, 0.25, z + b * 0.55)); pic(K.deco(B(0.12, 0.95, 1.28), M.woodD, x + s * 1.16, 0.5, z));
  pic(K.deco(B(2.16, 0.14, 1.12), M.sheet, x, 0.52, z)); pic(K.deco(B(0.46, 0.13, 0.82), M.sheet, x + s * 0.82, 0.64, z, 0, 0, s * 0.12));
  // (the ones that are slept in have been left the way children leave them. The other four are flat, with the corners square)
  const q = pic(K.deco(roundBlock(0.72, used ? 0.3 : 0.12, 0.61, { r: 0.1, batter: used ? 0.09 : 0.02, lip: 0, seg: 2 }), wool, x - s * 0.36, used ? 0.56 : 0.57, z, 0, used ? ((i * 7 % 5) - 2) * 0.05 : 0)); q.receiveShadow = true;
  pic(K.deco(B(0.7, 0.44, 0.5), M.woodD, x - s * 1.75, 0.22, z + 0.2));
}

/* ---------------- THE STUDY ---------------- */
function study(o){
  const { K, M, R } = o, HIGH = 11, S = room(o, { high: HIGH, step: 6.2 });
  // his BOOKS: cases from the floor to over your head round three walls
  const book = [std(0x5a2a2c, 0.9), std(0x3c3448, 0.9), std(0x6a5438, 0.9), std(0x2a3440, 0.9), std(0x8a7a5c, 0.9)];
  const shelf = (side, a) => { const w = 4.6, h = 6.4, d = S.off - 0.75; S.put(side, B(w, h, 0.9), M.black, a, h / 2, d + 0.2); S.put(side, B(w + 0.4, 0.3, 1.2), M.woodD, a, h + 0.1, d + 0.1);
    for (let r = 0; r < 5; r++){ S.put(side, B(w - 0.2, 0.08, 1.05), M.woodD, a, 0.35 + r * 1.18, d + 0.05); let u = -w / 2 + 0.25; while (u < w / 2 - 0.4){ const t = 0.18 + R() * 0.5, y = 0.6 + R() * 0.42; if (R() > 0.12) S.put(side, B(t - 0.03, y, 0.5), book[R() * 5 | 0], a + u + t / 2, 0.39 + r * 1.18 + y / 2, d - 0.18, 0, 0, R() < 0.08 ? 0.12 : 0); u += t; } } };
  for (const a of [-21.5, -15.5, 15.5, 21.5]) shelf('n', a); for (const a of [-3.1, 3.1]) shelf('n', a); for (const a of [-21, -14.8, -8.6, 8.6, 14.8, 21]) shelf('w', a); for (const a of [-20, 20]) shelf('s', a);
  // the LOCKED BOOKS: a round black stand with one of them open on it and the rest chained shut
  roundStep(K, 0, 0, 3.4, 0.3, M.slab, 6); K.column(0, 0, 1.15, 1.35, M.black, { wallKick: false, seg: 6, taper: 0.9 }); pic(K.deco(new THREE.CylinderGeometry(1.5, 1.4, 0.14, 6), M.brass, 0, 1.4, 0));
  for (const s of [-1, 1]) pic(K.deco(B(0.5, 0.06, 0.74), M.sheet, s * 0.26, 1.52, 0.1, 0, 0, s * 0.1)); for (let i = 0; i < 4; i++){ const a = 0.9 + i * 0.95; pic(K.deco(B(0.5, 0.2, 0.36), book[i], Math.sin(a) * 1.02, 1.57, Math.cos(a) * 1.02 - 0.2, 0, a)); }
  const page = live(K.deco(new THREE.PlaneGeometry(1.7, 1.1), holoM(EMBER, 0.35), 0, 2.5, 0)); anim(page, (q, t, b) => { q.position.y = b.y + Math.sin(t * 0.8) * 0.06; q.rotation.y = PI / 2 + Math.sin(t * 0.25) * 0.4; }); spot('holo', 0, 2.3, 0);
  // his DESK, and the chair he does not sit in while you are standing
  K.box(-14, 6, 0.9, 2.2, 1.0, M.black, { climbable: true }); pic(K.deco(B(2.1, 0.12, 4.7), M.woodD, -14, 1.05, 6)); for (const [dz, w, m] of [[-1.3, 0.5, M.sheet], [-0.4, 0.62, M.sheet], [0.9, 0.44, book[0]]]) pic(K.deco(B(w, 0.05, 0.7), m, -13.9, 1.14, 6 + dz, 0, dz * 0.3)); lamp(M, -14.4, 1.11, 7.7, 0.8); chair(o, -16.6, 6, PI / 2, 1.3);
  // the BLACK GLASS: as tall as he is, and it only ever has you in it
  K.box(-10, -20.4, 1.6, 0.25, 5.0, M.iron); const gl = K.deco(B(2.7, 4.5, 0.08), new THREE.MeshStandardMaterial({ color: 0x0a0810, roughness: 0.06, metalness: 0.9, emissive: 0x2a0c10, emissiveIntensity: 0.7 }), -10, 2.5, -20.1); pic(gl); for (const s of [-1, 1]) pic(K.deco(B(0.14, 5.0, 0.3), M.brass, -10 + s * 1.5, 2.5, -20.1));
  // the RECORDS: a tall frame of slates, one to a thing you were sent to do
  K.box(10, -20.4, 2.4, 0.3, 4.2, M.black); for (let i = 0; i < 12; i++) pic(K.deco(B(0.92, 0.9, 0.06), i % 5 === 2 ? M.fire : M.stoneD, 8.4 + (i % 4) * 1.07, 0.95 + Math.floor(i / 4) * 1.12, -20.06));
  gutter(o, -24, -24.6, 12.8, -24.6, 1.1); gutter(o, 4.8, 25.2, 24, 25.2, 1.1); gutter(o, -24, 25.2, -4.8, 25.2, 1.1);
  pic(K.deco(new THREE.PlaneGeometry(20, 3.6), M.red, 14, 0.02, 0, -PI / 2)).receiveShadow = true;
  for (const s of [-1, 1]) for (const x of [-12, 8]) pillar(o, x, s * 11.5, HIGH, 0.8);
}

/* ---------------- THE ASH GATE ---------------- */
function gate(o){
  const { K, M, R, H } = o, off = H + 1, S = room(o, { high: 13, step: 8, lid: false, sides: 'nw', dw: 3.0, dh: 7 });
  // the FRONT, as the road sees it: two towers, ribs stepped down from the door, a pointed head over it, and the window with the lamp in it
  for (const s of [-1, 1]){ for (let k = 0; k < 5; k++) S.put('n', B(0.6, 16 - k * 2.2, 0.9), k % 2 ? M.stone : M.slab, s * (4.6 + k * 1.9), (16 - k * 2.2) / 2, off - 0.5); S.put('n', B(6, 23, 6), M.stoneD, s * 17, 11.5, off + 2.2); S.put('n', B(6.8, 1.0, 6.8), M.rib, s * 17, 23, off + 2.2); S.put('n', B(1.1, 5.4, 1.4), M.slab, s * 2.1, 11.2, off - 0.2, 0, 0, s * 0.62); }
  S.put('n', B(7.4, 8, 1.8), M.stone, 0, 14.4, off + 0.8); S.put('n', B(90, 9, 8), M.stoneD, 0, 15, off + 7); S.put('w', B(90, 6, 8), M.stoneD, 0, 14, off + 7); S.put('w', B(8, 20, 7), M.stoneD, 26, 10, off + 3);
  { const a = -9, y = 4.6, d = off - 0.25; S.put('w', B(2.3, 3.0, 0.3), M.slab, a, y, d); S.put('w', B(1.7, 2.4, 0.2), M.lamp, a, y, d - 0.12); for (const [w, h] of [[0.12, 2.4], [1.7, 0.12]]) S.put('w', B(w, h, 0.12), M.slab, a, y, d - 0.26); const q = live(K.deco(new THREE.CircleGeometry(4.2, 32), holoM(0xffa04a, 0.12), -H + 3.4, 0.03, -a, -PI / 2)); anim(q, (m, t) => { m.material.opacity = 0.11 + Math.sin(t * 2.7) * 0.012; }); }
  // the EDGE: a low broken wall on the two open sides, the cliff, and the fire below it
  for (const side of ['s', 'e']) for (let a = -H; a < H; a += 3.1){ if (side === 's' && Math.abs(a + 1.5) < 5) continue; const h = 0.9 + R() * 0.7; S.put(side, roundBlock(1.45, h, 0.5, { r: 0.14, batter: 0.05, lip: 0.06, seg: 1 }), R() < 0.5 ? M.stoneD : M.slab, a + 1.5, 0, off - 0.2).castShadow = true; }
  for (const side of ['s', 'e']){ S.put(side, B(110, 0.4, 5), M.stoneD, side === 's' ? 0 : 0, -0.16, off + 2.4); if (side === 'e') S.put(side, new THREE.PlaneGeometry(130, 30), M.fire, 0, 0.02, off + 20, -PI / 2); }
  for (const s of [-1, 1]) pic(K.deco(new THREE.PlaneGeometry(46, 40), M.fire, s * 29, 0.02, off + 26, -PI / 2)); spot('lava', 30, 0.5, H + 10); spot('lava', H + 10, 0.5, 0); spot('lava', -28, 0.5, H + 10);
  for (let i = 0; i < 26; i++){ const s = i % 2 ? 1 : -1, r = 0.8 + R() * 1.8, h = 1.4 + R() * 5; pic(K.deco(new THREE.CylinderGeometry(r * 0.8, r, h, 6), R() < 0.5 ? M.stoneD : M.rib, s * (7.4 + R() * 30), h / 2 - 0.3, off + 5 + R() * 34, 0, R(), 0)); }
  // the ROAD, going away south between the fires, a post with a light on it every so often
  pic(K.deco(B(11, 0.3, 60), M.rib, 0, -0.1, off + 30)); for (let k = 0; k < 5; k++) for (const s of [-1, 1]){ const z = off + 3 + k * 10; pic(K.deco(B(0.3, 2.3, 0.3), M.iron, s * 4.6, 1.15, z)); live(K.deco(new THREE.OctahedronGeometry(0.28), M.hot, s * 4.6, 2.55, z)); }
  // the PAD, its ring lit in embers, and the ship on it: an old courier, painted over black. Its name was somebody else's idea
  const px = 8, pz = 9; roundStep(K, px, pz, 12, 0.35, M.slab, 6); live(K.deco(new THREE.RingGeometry(9.9, 10.2, 6), glowM(EMBER, 0.7), px, 0.38, pz, -PI / 2)); for (let i = 0; i < 6; i++){ const a = i / 6 * PI * 2; live(K.deco(new THREE.OctahedronGeometry(0.22), M.hot, px + Math.cos(a) * 11.4, 0.5, pz + Math.sin(a) * 11.4)); }
  { const n = new Set(shared.arenaGroup.children); shuttle(K, { cloth: 0x7a2428, trim: 0xb08a48 }, px, pz + 1, 0.35, null, true); wick([...shared.arenaGroup.children].filter(c => !n.has(c))); }
  // what the road has brought: crates under a sheet, cairns, bowls of fire by the doors
  const crate = std(0x4c3c40, 0.85); for (const [x, z, n] of [[-24, 20, 2], [-27.6, 17.4, 1], [27, -18, 2], [29, 26, 1]]) for (let k = 0; k < n; k++){ K.box(x + k * 1.7, z, 0.75, 0.75, 1.4, crate, { climbable: true }); pic(K.deco(B(1.56, 0.12, 1.56), M.iron, x + k * 1.7, 1.1, z)); }
  for (const [x, z] of [[-8, 30], [9, 32], [-30, 30]]) for (let k = 0; k < 4; k++){ const m = pic(K.deco(new THREE.DodecahedronGeometry(0.46 - k * 0.09, 0), k % 2 ? M.slab : M.rib, x, 0.26 + k * 0.44, z, R() * 3, R() * 3, 0)); m.scale.y = 0.6; }
  for (const [x, z] of [[-5.4, -33], [5.4, -33], [-33, -5.4], [-33, 5.4]]) bowl(o, x, z, 1.7);
}
// the shuttle the other homes keep pale, painted over: a colour for each of its own
const PAINT = { ebe5d6: 0x3a3440, b4ad9c: 0x2a2530, d8d1c0: 0x453c4c, '8a8476': 0x1c1822 };
function wick(made){ const done = new Set(); for (const g of made) g.traverse(m => { for (const q of [].concat(m.material || [])){ if (!q.color || done.has(q)) continue; done.add(q); const p = PAINT[q.color.getHexString()]; if (p != null) q.color.setHex(p); } }); }
