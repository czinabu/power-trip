// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET HOUSE, played (data/quiet-house.js has the mission, the words and the lenses; the place is world/arenas/recuts/quiet-house.js,
// and hands over what moves in it as shared.house). Five objectives of its own:
//   housegate     up the path, and your blade left on their shelf: 'quietgate', a scene in your hands (game/in-hand.js)
//   houseday      a bowl of water carried without spilling it, a while of doing nothing ('quietsit'), and the shutters ('quietview')
//   housevalley   three things in the burned village to look at, and whoever is under it
//   housestand    the Empire, two waves by hand; then the blade is called for, all the way down the hill
//   houseknock    three people up to a shut gate: 'quietknock'
// Everybody in it stands in one list, N.who, and the scenes only say where. shared.noBlade: the blade is on the shelf (player/holster.js).

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { V3 } from '../utils.js';
import { padMove } from '../engine/gamepad.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { syncHolster, toggleHolster, atEase } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel } from './kneeling.js';
import { castOf } from './cast.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { HOUSE_ID, WATER, SIT, KNOCK, FIGHT, HUD, WORDS, ARRIVE, RING, VIEW, KNOCKING } from '../data/quiet-house.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindQuietHouse(api){ API = { ...API, ...api }; }
const TAG = 'house', P = CUT_SPOTS.house, Y = P.top, KINDS = ['housegate', 'houseday', 'housevalley', 'housestand', 'houseknock'], SCENES = ['quietgate', 'quietsit', 'quietview', 'quietknock'];
const FRESH = () => ({ on: false, st: '', t: 0, said: {}, who: {}, away: false, bowl: null, full: 0, last: null, v: 0, still: 0, knockT: 0, seen: [], sent: 0, sentT: 0, called: false, fly: -1, gate: 1, gateTo: 1, hurdle: 0, hatch: 0, hatchTo: 0, shut: 0, shutTo: 0, mark: null, markAt: null, d: [0, 0, 0], held: false });
let N = FRESH();
export const houseState = () => N;
const _p = new THREE.Vector3(), _a = new THREE.Vector3();
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, floorAt = (x, z) => groundAt(x, z, z < P.edge ? Y + (x > P.gallery.x[0] && x < P.gallery.x[1] && z > P.gallery.z[0] && z < P.gallery.z[1] ? P.gallery.up + 1 : 2.4) : 1);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], floorAt(at[0], at[1]), API.color(), 1.3)) : null; }

/* ---------- whoever is there ---------- */
const HOUSE_LOOKS = [['short', 0x7a5238, 0x1e1712], ['bald', 0xc69a78, 0x6a5a4a], ['long', 0x5a3a28, 0x2a2018], ['topknot', 0xe0b48e, 0x9a7a4c], ['buzz', 0x9a6a4a, 0x8a8680]];
function person(id, name, x, z, yaw, look){
  if (N.who[id]) return N.who[id]; let opts = { scene: true, empty: true };
  if (look){ const D = castOf(name).look.jedi; opts.look = { jedi: { ...D, parts: { ...D.parts, hair: look[0] }, palette: { ...D.palette, skin: look[1], hair: look[2] } } }; }
  const F = makeFigure(name, x, z, yaw, opts); if (!F) return null; F.id = id; F.sits = false; F.eyes = null; F.g.position.y = floorAt(x, z); return N.who[id] = F;
}
const stand = (F, x, z, yaw) => { if (!F) return; F.to = null; F.walking = false; F.sits = false; F.busy = false; F.target.vis.position.y = 0; F.g.position.set(x, floorAt(x, z), z); if (yaw != null) F.g.rotation.y = yaw; F.g.visible = true; };
const leave = (id) => { if (N.who[id]){ dropFigure(N.who[id]); delete N.who[id]; } };
const goTo = (F, x, z, v = 1.7) => { if (F){ F.sits = F.busy = false; F.target.vis.position.y = 0; F.to = { x, z, v }; } };
function stepFolk(dt){
  const h = playerPos(), sp = commsSpeaker(), scened = !!inHand();
  for (const F of Object.values(N.who)){
    const g = F.g.position, d = Math.hypot(g.x - h.x, g.z - h.z); F.talk = sp === F.name && F.name !== 'SOMEBODY OF THE HOUSE'; if (!F.g.visible) continue;
    if (F.to){ const dx = F.to.x - g.x, dz = F.to.z - g.z, l = Math.hypot(dx, dz), v = F.to.v * dt; if (l <= v + 0.02){ F.to = null; F.walking = false; } else { g.x += dx / l * v; g.z += dz / l * v; F.walking = true; const a = Math.atan2(dx, dz); F.g.rotation.y += Math.atan2(Math.sin(a - F.g.rotation.y), Math.cos(a - F.g.rotation.y)) * Math.min(1, dt * 7); } }
    F.look = F.sits || F.to ? null : F.eyes || (scened || d < 9 ? _a.set(h.x, h.y + 1.9, h.z).clone() : null); F.busy = F.sits;
    if (d < 40 || scened || !F.posed){ F.posed = true; stepFigure(F, dt); if (F.sits) kneel(F); }
  }
}
// the ones who sit, round the ring with the empty seat left empty, one in the rows, and the Keeper at the house door all day
const ringSpot = (k) => { const a = Math.PI / 2 - [0.95, 1.75, 2.7, 3.65][k] * 1.0 - 0.0, r = 3.9; return [P.ring[0] + Math.cos(a) * r, P.ring[1] + Math.sin(a) * r]; };
function houseFolk(){
  for (let k = 0; k < 4; k++){ const [x, z] = ringSpot(k), F = person('sit' + k, 'SOMEBODY OF THE HOUSE', x, z, Math.atan2(P.ring[0] - x, P.ring[1] - z), HOUSE_LOOKS[k]); if (F) F.sits = true; }
  const g = person('rows', 'SOMEBODY OF THE HOUSE', 13.2, -20.3, -1.2, HOUSE_LOOKS[4]); if (g) g.eyes = { x: 11, y: Y + 0.4, z: -20.1 };
  const k = person('keeper', 'THE KEEPER', ...P.porch, 0); if (k) k.eyes = { x: P.gate[0], y: Y + 1.9, z: P.gate[1] + 6 };
}
function atWindow(){ const { x: [x0, x1], z: [, z1] } = P.gallery, b = (x1 - x0) / 3; [0.22, 0.75, 1.45, 2.2, 2.75].forEach((u, i) => { const id = i < 4 ? 'sit' + i : 'rows', x = x0 + u * b, F = person(id, 'SOMEBODY OF THE HOUSE', x, z1 - 1.0, 0, HOUSE_LOOKS[i]); stand(F, x, z1 - 1.0, 0); if (F){ F.g.position.y = Y + P.gallery.up; F.eyes = { x: P.hatch[0], y: 1.5, z: P.hatch[1] }; } }); leave('keeper'); leave('miren'); }
const THREE_OF = [['olla', 'OLLA'], ['brant', 'BRANT'], ['pip', 'PIP']], HATCH = [[-1.2, 0.2], [0.1, -1.3], [0.3, 1.2]];
const below = (up) => THREE_OF.forEach(([id, name], k) => { const [x, z] = [P.hatch[0] + HATCH[k][0], P.hatch[1] + HATCH[k][1]], F = person(id, name, x, z, -Math.PI / 2); if (F) F.g.visible = up; });

/* ---------- the blade, on their shelf ---------- */
function away(on){
  N.away = shared.noBlade = on; if (shared.house) shared.house.hilt.visible = on;
  if (on){ player.unlit = player.stowed = false; player.reach = null; player.holstered = true; syncHolster(); } else if (player.saberHand) player.saberHand.visible = true;
}
// all the way down the hill, end over end, and into the hand lit
function stepFlight(dt){
  if (N.fly < 0) return; const H = shared.house, m = H.hilt, k = N.fly = Math.min(1, N.fly + dt / FIGHT.fly), h = playerPos(), q = k * k * (3 - 2 * k), [x, y, z] = H.shelf;
  m.visible = true; m.scale.setScalar(1 + Math.sin(k * Math.PI)); m.position.set(x + (h.x - x) * q, y + (h.y + 1.7 - y) * q + Math.sin(k * Math.PI) * 5, z + (h.z - z) * q); m.rotation.set(k * 22, 0, k * 4); m.updateMatrix(); m.updateMatrixWorld(true); if (Math.random() < 0.8) sparks(m.position.clone(), 0xff4a3a, 2, 2, { life: 0.3, size: 0.14 });
  if (k < 1) return;
  N.fly = -1; m.visible = false; m.position.set(x, y, z); m.rotation.set(0, 0, 0); m.scale.setScalar(1); away(false); if (player.holstered) toggleHolster(); G.shake = Math.max(G.shake, 0.25); burst(V3(h.x, h.y + 1.6, h.z), 0xff5a4a, 18, 6, 4, 0.4); once('called', WORDS.called);
}

/* ---------- every frame of the mission ---------- */
function place(i){
  if (i <= 1){ houseFolk(); const m = person('miren', 'MIREN', P.gate[0] + ARRIVE.miren[0], P.gate[1] + ARRIVE.miren[1], ARRIVE.miren[2]); if (i === 1) stand(m, 0.9, -16.4, Math.PI); }
  if (i === 2){ houseFolk(); stand(person('miren', 'MIREN', 2.6, -3.2, 0), 2.6, -3.2, 0.4); N.shut = N.shutTo = 1; N.hurdle = 1; }
  if (i >= 3){ N.shut = N.shutTo = N.hurdle = 1; N.gate = N.gateTo = 0; atWindow(); below(i > 3); }
  if (i >= 1 && i <= 3) away(true);
}
export function updateQuietHouse(dt, def, i){
  const O = shared.house; if (!def || def.id !== HOUSE_ID || !O) return;
  if (!N.on){ N.on = true; place(i); }
  const ease = (a, b, v) => a + Math.max(-v * dt, Math.min(v * dt, b - a));
  N.gate = ease(N.gate, N.gateTo, N.gateTo ? 5 : 0.8); N.shut = ease(N.shut, N.shutTo, 0.7); N.hatch = ease(N.hatch, N.hatchTo, 1.3);
  if (O.gate.k !== N.gate) O.gate.open(N.gate); if (O.hurdle.k !== N.hurdle) O.hurdle.open(N.hurdle); if (O.hatch.k !== N.hatch) O.hatch.open(N.hatch); O.shutters.forEach((s, k) => { const u = Math.max(0, Math.min(1, N.shut * 1.6 - Math.abs(k - 1) * 0.3)); if (s.k !== u) s.open(u); });
  if (N.away){ if (!player.holstered || player.unlit){ player.unlit = player.stowed = false; player.holstered = true; syncHolster(); } if (player.saberHand) player.saberHand.visible = false; }
  if (!(dt > 0)) return; stepFlight(dt); stepFolk(dt);
}

const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o }), begins = (st) => (o, s) => { s.on = true; N.st = st; N.t = 0; };
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); };
// a scene to play from here, and what comes when it has been
function staged(id, next){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene:' + next; N.t = 0; if (!playInHand(id)) N.t = 1; }
const sceneOver = () => { if (!N.st.startsWith('scene:')) return false; if (!inHand() && N.t > 0.4){ N.st = N.st.slice(6); N.t = 0; } return true; };

/* ---------- up the path ---------- */
const FRONT = [0, -5.6];
export const GATE_KIND = spotKind({
  begin: begins('path'),
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt);
    if (N.t > 1) once('start', WORDS.start); setMark(FRONT); setObjectiveHud({ title: o.title, status: Math.round(far(FRONT)) + ' M', frac: 0 });
    if (far(P.gate) < 6 && player.grounded) staged('quietgate', 'over'); return false;
  },
});

/* ---------- a day of theirs ---------- */
function bowl(){
  if (N.bowl) return N.bowl; const g = new THREE.Group(), pts = [[0.06, 0], [0.2, 0.03], [0.3, 0.13], [0.34, 0.22], [0.31, 0.22], [0.26, 0.13], [0, 0.06]].map(p => new THREE.Vector2(...p));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), new THREE.MeshStandardMaterial({ color: 0x7c6c58, roughness: 0.8, side: THREE.DoubleSide }))); const w = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa8c8cc, roughness: 0.12, metalness: 0.1 })); g.add(w); g.userData.water = w; g.userData.noBake = true; scene.add(g); return N.bowl = g;
}
const dropBowl = () => { if (N.bowl){ scene.remove(N.bowl); N.bowl.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); N.bowl = null; } player.touch = null; };
function carry(dt){
  const h = playerPos(), b = bowl(), yaw = player.faceYaw ?? G.yaw, w = b.userData.water; N.v += ((N.last && dt > 0 ? Math.min(14, Math.hypot(h.x - N.last.x, h.z - N.last.z) / dt) : 0) - N.v) * Math.min(1, dt * 8); N.last = { x: h.x, z: h.z };
  const over = Math.max(0, N.v - WATER.calm) + (player.grounded ? 0 : 3); if (over > 0){ N.full = Math.max(0, N.full - WATER.spill * over * dt); if (Math.random() < dt * 14) sparks(b.position.clone(), 0xb8dce0, 2, 2.4, { life: 0.4, size: 0.1 }); }
  b.position.set(h.x + Math.sin(yaw) * 0.85 - Math.cos(yaw) * 0.62, h.y + 1.55 + Math.sin(G.gt * 1.9) * 0.05, h.z + Math.cos(yaw) * 0.85 + Math.sin(yaw) * 0.62); b.rotation.set(Math.sin(G.gt * 7) * 0.02 * over, 0, Math.cos(G.gt * 6.1) * 0.025 * over); w.position.y = 0.08 + 0.12 * N.full; w.scale.setScalar(0.2 + 0.11 * N.full);
  player.touch = { at: _p.set(h.x + Math.sin(yaw) * 0.58 - Math.cos(yaw) * 0.36, h.y + 1.42, h.z + Math.cos(yaw) * 0.58 + Math.sin(yaw) * 0.36), lean: 0, elbow: 0.4 };
}
function knocking(dt){
  if ((N.knockT -= dt) > 0) return; N.knockT = KNOCK.every[0] + Math.random() * (KNOCK.every[1] - KNOCK.every[0]); const d = far(P.gallery.at), v = 0.12 * Math.max(0.12, 1 - d / KNOCK.far) ** 1.4; thumps(v, 3 + (Math.random() * 5 | 0));
}
function thumps(v, n){ let t = 0; for (let i = 0; i < n; i++){ const p = 62 + Math.random() * 46; setTimeout(() => { if (G.mode === 'play') sfx(p, 0.16, 'sine', v * (0.6 + Math.random() * 0.4), p * 0.6); }, t); t += 90 + Math.random() * 190; } }
const AT = P.gallery.at, GY = Y + P.gallery.up;
export const DAY_KIND = spotKind({
  begin: begins('fill'),
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (N.st.startsWith('scene:')){ if (sceneOver()) return N.st === 'over'; } pulse(dt);
    const hud = (status, frac = 0) => setObjectiveHud({ title: o.title, status, frac });
    if (N.st === 'fill'){
      if (N.t > 0.6) once('water', WORDS.water); setMark(P.spring); hud(N.said.spilled ? HUD.again : HUD.fill); offerWork({ id: 'fillbowl', x: P.spring[0], z: P.spring[1], y: Y, r: 2.9, kind: 'hold', what: 'fillbowl', time: WATER.fill });
      if (takeCall('fillbowl')){ N.full = 1; N.last = null; N.v = 0; N.st = 'carry'; N.t = 0; bowl(); once('walk', WORDS.walk); goTo(N.who.miren, -5.6, -17.2); }
    } else if (N.st === 'carry'){
      carry(dt); setMark(P.seat); hud(far(P.seat) < WATER.near ? HUD.set : HUD.water, N.full);
      if (N.full < WATER.back){ dropBowl(); N.st = 'fill'; N.t = 0; N.said.spilled = false; once('spilled', WORDS.spilled); return false; }
      if (far(P.seat) < WATER.near){ offerWork({ id: 'setbowl', x: P.seat[0], z: P.seat[1], y: Y, r: WATER.near, kind: 'call', what: 'setbowl' }); if (takeCall('setbowl')){ const b = N.bowl; player.touch = null; b.position.set(P.seat[0] - 1.3, Y + 0.08, P.seat[1] - 0.7); b.rotation.set(0, 0, 0); N.st = 'sit'; N.t = 0; say(WORDS.set); } }
    } else if (N.st === 'sit'){
      setMark(P.seat); hud(HUD.sit); offerWork({ id: 'sitwith', x: P.seat[0], z: P.seat[1], y: Y, r: 2.4, kind: 'call', what: 'sitwith' }); if (N.t > 0.6 && takeCall('sitwith')) staged('quietsit', 'knock');
    } else if (N.st === 'knock'){
      knocking(dt); if (N.t > KNOCK.tell) once('knock', WORDS.knock); setMark(AT); hud(far(AT) < 6 ? HUD.shutter : HUD.knock); if (N.who.miren && !N.who.miren.to && N.t < 0.2) goTo(N.who.miren, 3.6, -15.8);
      offerWork({ id: 'openshutter', x: AT[0], z: AT[1], y: GY, r: 3.2, kind: 'hold', what: 'openshutter', time: 1.4 }); if (takeCall('openshutter')) staged('quietview', 'over');
    }
    return false;
  },
});

/* ---------- down the hill ---------- */
export const VALLEY_KIND = spotKind({
  begin: begins('look'),
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; pulse(dt);
    if (N.st === 'look'){
      setObjectiveHud({ title: o.title, status: HUD.look + ' · ' + N.seen.length + ' OF ' + P.signs.length, frac: N.seen.length / P.signs.length }); const left = P.signs.map((_, k) => k).filter(k => !N.seen.includes(k)); if (!left.length){ if (!commsBusy() && once('all', WORDS.all)) N.t = 0; if (N.said.all && !commsBusy()){ N.st = 'hatch'; N.t = 0; } return false; }
      setMark(P.signs[left.reduce((a, b) => far(P.signs[b]) < far(P.signs[a]) ? b : a)]); for (const k of left){ const id = 'sign' + k, [x, z] = P.signs[k]; offerWork({ id, x, z, r: 2.6, kind: 'call', what: 'look' }); if (takeCall(id)){ N.seen.push(k); say(WORDS.signs[k]); setMark(null); } }
    } else {
      setMark(P.hatch); setObjectiveHud({ title: o.title, status: Math.round(far(P.hatch)) + ' M', frac: 1 });
      if (!N.said.hatch && far(P.hatch) < 7.5){ N.hatchTo = 1; below(true); SFX.heavy(V3(P.hatch[0], 0, P.hatch[1])); once('hatch', WORDS.hatch); N.t = 0; }
      return !!N.said.hatch && N.t > 1.5 && !commsBusy();
    }
    return false;
  },
});

/* ---------- the tenth day ---------- */
const FROM = [[0, 44], [-9, 44], [9, 45], [-24, 33], [25, 30], [-20, 21]];
export const STAND_KIND = {
  cue: 'battle', music: () => ({ urgency: 0.4 + 0.2 * N.sent, danger: true, focus: false }),
  begin(o, s){ s.on = true; N.st = 'stand'; N.t = 0; N.sent = 0; N.sentT = 9; N.called = false; if (!N.away) away(true); setMark(null); say(WORDS.bare); atWindow(); N.gateTo = 0; N.hatchTo = 0; THREE_OF.forEach(([id]) => goTo(N.who[id], P.hatch[0] + 1.4, P.hatch[1], 2.6)); },
  update(o, s, dt){
    N.t += dt; N.sentT += dt; if (N.st === 'over') return true; const up = hostilesAlive() + G.spawnQueue.length, W = FIGHT.waves;
    for (const [id] of THREE_OF){ const F = N.who[id]; if (F && F.g.visible && !F.to) F.g.visible = false; }
    const calling = N.sent > FIGHT.call && !N.called;
    if (N.sent < W.length && N.t > 2.5 && N.sentT > FIGHT.gap && up <= FIGHT.left && !(calling && N.sent > FIGHT.call + 1)){ const g = W[N.sent++], n0 = N.sent * 2; N.sentT = 0; let i = 0; API.send(g, () => { const [x, z] = FROM[(n0 + i++) % FROM.length]; return { x: x + (Math.random() - 0.5) * 3, z: z + (Math.random() - 0.5) * 2 }; }); }
    if (N.sent === 2 && N.sentT > 3 && !commsBusy()) once('watch', WORDS.watch);
    if (N.sent >= W.length && N.sentT > 2 && !N.called && N.fly < 0){
      if (!commsBusy()) once('call', WORDS.call); const h = playerPos(); offerWork({ id: 'callblade', x: h.x, z: h.z, y: h.y, r: 3, kind: 'hold', what: 'callblade', time: FIGHT.hold }); if (takeCall('callblade') || !up && N.sentT > 6){ N.called = true; N.fly = 0; sfx(240, 0.5, 'sine', 0.05, 720); }
    }
    setObjectiveHud({ title: o.title, status: N.called ? HUD.lit : N.sent >= W.length ? HUD.call : HUD.bare, frac: N.sent / (W.length + 1), warn: true });
    if (N.sent < W.length || N.sentT < 3 || up || !N.called || N.fly >= 0) return false;
    if (once('won', null)){ N.hatchTo = 1; below(true); say(WORDS.won); N.t = 0; } return N.t > 1.5 && !commsBusy();
  },
};

/* ---------- back up it, with three people ---------- */
const UP = P.up, LEN = UP.map((p, i) => i ? Math.hypot(p[0] - UP[i - 1][0], p[1] - UP[i - 1][1]) : 0), TOTAL = LEN.reduce((a, b) => a + b, 0);
function alongUp(d){ d = Math.max(0, Math.min(TOTAL, d)); for (let i = 1; i < UP.length; i++){ if (d <= LEN[i] || i === UP.length - 1){ const k = Math.min(1, d / (LEN[i] || 1)), [ax, az] = UP[i - 1], [bx, bz] = UP[i]; return [ax + (bx - ax) * k, az + (bz - az) * k]; } d -= LEN[i]; } }
export const KNOCK_KIND = spotKind({
  cue: 'infiltrate',
  begin(o, s){ s.on = true; N.st = 'climb'; N.t = 0; N.hatchTo = 1; N.gateTo = 0; if (N.away) away(false); below(true); N.d = [2.4, 1.2, 0]; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); setMark(FRONT);
    THREE_OF.forEach(([id], k) => { const F = N.who[id]; if (!F) return; const g = F.g.position; if (playerPos().z < g.z + 5) N.d[k] = Math.min(TOTAL - 1.4 * k, N.d[k] + 3.1 * dt); const [x, z] = alongUp(N.d[k]), side = [0.7, -0.7, 0.2][k]; if (Math.hypot(x + side - g.x, z - g.z) > 0.3) F.to = { x: x + side, z, v: 3.5 }; });
    const near = N.d[2] > TOTAL - 7; setObjectiveHud({ title: o.title, status: HUD.up, frac: N.d[2] / TOTAL });
    if (near && far(P.gate) < 6 && player.grounded) staged('quietknock', 'over'); return false;
  },
});

/* ---------- the scenes ---------- */
const put = (F, D, at, yaw) => { if (F) stand(F, D.at.x + at[0], D.at.z + at[1], yaw); };
sceneBook('quietgate', (_, S) => {
  const D = ARRIVE, m = N.who.miren; if (!m) return null; let hand = 0;
  put(m, D, D.miren, D.miren[2]);
  return { D, A: D.at, act(what){
      if (what === 'shelf' && S.me){ S.stand(...D.shelfyou); hand = 1; }
      if (what === 'put'){ hand = 2; away(true); sfx(420, 0.09, 'square', 0.03, 300); }
      if (what === 'in'){ hand = 0; goTo(m, D.at.x + D.inside[0], D.at.z + D.inside[1], 1.5); }
    },
    step(){ if (!S.mine) return; const q = shared.house.shelf; player.touch = hand ? { at: _p.set(q[0] + (hand === 1 ? 0.1 : 0.02), q[1] - 0.02, q[2] + 0.12), look: _a.set(...q), lean: 0.05, elbow: 0.4 } : { look: _a.set(m.g.position.x, Y + 1.95, m.g.position.z) }; },
    end(){ player.touch = null; if (!N.away) away(true); } };
});
sceneBook('quietsit', (_, S) => {
  const D = RING, m = N.who.miren; let still = 0, done = false, moved = 0, stir = 0; const stirred = (e) => { if (!['p', 'm', 'escape', 'tab'].includes((e.key || '').toLowerCase())) stir = 0.2; };   // (hands full in a scene: a key never reaches `keys`, engine/input.js)
  document.addEventListener('keydown', stirred); document.addEventListener('mousedown', stirred);
  put(m, D, D.miren, Math.PI); if (m){ m.sits = true; m.g.rotation.y = Math.atan2(P.ring[0] - m.g.position.x, P.ring[1] - m.g.position.z); }
  return { D, A: D.at, act(what, late){
      if (what === 'sit') player.sit = { high: D.high, now: true, lean: 0.08 };
      if (what === 'heard'){ done = true; setObjectiveHud(null); if (late < 0.5) thumps(0.09, 9); }
    },
    wait(b, t){
      stir = Math.max(0, stir - 1 / 60); const any = stir > 0 || !!keys.f || padMove.on; if (any && still > 0.5) moved = 1.6; still = any ? 0 : still + 1 / 60; moved = Math.max(0, moved - 1 / 60); N.still = still; if (moved) once('moved', WORDS.moved); else if (t > 14 && still < 2 && !commsBusy()) once('hands', WORDS.hands);
      setObjectiveHud({ title: HUD.still, status: moved ? HUD.moved : '', frac: still / SIT.still }); return !done && still < SIT.still && t < SIT.nag;
    },
    step(){ if (S.mine) player.touch = null; },
    end(){ document.removeEventListener('keydown', stirred); document.removeEventListener('mousedown', stirred); player.sit = null; player._sit = 0; setObjectiveHud(null); if (m) m.sits = false; } };
});
sceneBook('quietview', (_, S) => {
  const D = VIEW, m = N.who.miren; put(m, D, D.miren, 0.6);
  return { D, A: D.at, act(what, late){ if (what === 'open'){ N.shutTo = 1; if (late < 0.5) sfx(120, 0.5, 'sawtooth', 0.03, 70); } },
    step(){ if (S.mine) player.touch = S.speaker === 'MIREN' ? { look: _a.set(m ? m.g.position.x : 0, D.at.y + 1.95, m ? m.g.position.z : 0) } : { look: _a.set(-2, 0.5, 26) }; },
    end(){ player.touch = null; N.shutTo = N.shut = 1; N.hurdle = 1; if (m) stand(m, 2.6, -3.2, 0.4); dropBowl(); } };
});
sceneBook('quietknock', (_, S) => {
  const D = KNOCKING, at = D.at; let hand = '', t = 0; if (!N.who.olla) below(true);
  THREE_OF.forEach(([id], k) => put(N.who[id], D, D.three[k], Math.PI)); const m = person('miren', 'MIREN', at.x + D.miren[0], at.z + D.miren[1], 0); put(m, D, D.miren, 0); if (N.away) away(false); atEase();
  const inside = () => { const K = person('keeper', 'THE KEEPER', at.x + D.keeper[0], at.z + D.keeper[1], 0); put(K, D, D.keeper, 0); if (K) K.eyes = null; ['sit0', 'sit1', 'sit2', 'sit3', 'rows'].forEach((id, k) => { const F = person(id, 'SOMEBODY OF THE HOUSE', at.x + D.folk[k][0], at.z + D.folk[k][1], 0, HOUSE_LOOKS[k]); put(F, D, D.folk[k], 0); if (F) F.eyes = null; }); };
  return { D, A: at, act(what, late){
      if (what === 'reach') hand = 'door';
      if (what === 'knock'){ hand = 'door'; if (late < 0.5) thumps(0.16, 4); }
      if (what === 'grip'){ hand = 'tear'; inside(); }
      if (what === 'burst'){ hand = ''; N.gateTo = 1; if (late < 0.5){ const v = V3(at.x, Y + 1.8, at.z); G.shake = Math.max(G.shake, 0.9); SFX.boom(v, 0.9); burst(v, 0x8a6a4a, 40, 11, 7, 1.0); burst(v, 0xe8e2d4, 30, 8, 6, 1.3); } }
      if (what === 'three') THREE_OF.forEach(([id], k) => goTo(N.who[id], at.x - 2.6 - k * 0.8, at.z - 9 - k, 2.0));
      if (what === 'first'){ const K = N.who.keeper; if (K) { put(K, D, D.first, Math.PI); K.eyes = { x: P.shelf[0] - 1.5, y: Y + 1.8, z: P.shelf[1] - 0.48 }; } if (S.me) S.stand(-1.5, null, 3.6, Math.PI + 0.9); hand = 'first'; }
    },
    step(dt){
      t += dt; const K = N.who.keeper; if (hand === 'tear') G.shake = Math.max(G.shake, 0.3 * S.fill); if (!S.mine) return; const x = playerPos().x;
      player.touch = hand === 'door' ? { at: _p.set(x - 0.1, Y + 1.75 + 0.03 * Math.sin(t * 14), at.z + 0.24), look: _a.set(x, Y + 1.9, at.z), lean: 0.06 } : hand === 'tear' ? { at: _p.set(x - 0.35, Y + 1.65, at.z + 0.3), left: V3(x + 0.35, Y + 1.65, at.z + 0.3), lean: 0.2 * S.fill } : { look: K && N.gate > 0.5 ? _a.set(K.g.position.x, Y + 2.05, K.g.position.z) : _a.set(at.x, Y + 1.9, at.z) };
    },
    end(){ player.touch = null; inside(); N.gate = N.gateTo = 1; } };
});

export function clearQuietHouse(){
  shared.noBlade = false; if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  const was = N.away; dropComms(TAG); setMark(null); dropBowl(); for (const id of Object.keys(N.who)) leave(id); N = FRESH(); player.touch = player.sit = null; if (player.saberHand) player.saberHand.visible = true; if (was) atEase();
}
export function skipQuietHouse(kind){
  if (!KINDS.includes(kind)) return false; if (SCENES.includes(inHand())) clearInHand();
  setMark(null); dropComms(TAG); dropBowl(); N.fly = -1;
  if (kind === 'housegate') away(true); if (kind === 'houseday'){ N.shut = N.shutTo = N.hurdle = 1; } if (kind === 'housevalley') below(true); if (kind === 'housestand' && N.away){ away(false); atEase(); }
  N.st = 'over'; return true;
}
export const houseSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const houseApi = { state: houseState, spots: P };   // tests (window.GAME.quietHouse)
