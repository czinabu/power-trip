// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST FERRY (data/last-ferry.js has the words, the numbers and the lenses; the ground and the boat are world/arenas/marrowmere.js).
//
//   THE BOAT    loads, goes over, empties and comes back, for as long as there are hands on its two winches. Whose hands: hands()
//   ABOARD      the last objective: a scene in your hands (game/in-hand.js) on the deck of it
//
// The host has the boat's clock and tells the others four times a second (story-wire); who walks aboard, who stands at the wheels and the
// lamp over each (green: a pair of hands of its own · amber: the line's · red: nobody) are every screen's own, out of that.

import * as THREE from 'three';
import { G, enemies, player } from '../state.js';
import { clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { FERRY, MARROWMERE_SPOTS as P } from '../world/arenas/marrowmere.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian, reachArms } from '../enemies/civilian.js';
import { players } from '../player/players.js';
import { bladeUnlit, toggleBlade } from '../player/holster.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { allies, squadWanted } from '../allies/squad.js';
import { batOn } from '../allies/battalion.js';
import { rollOf } from '../allies/kit.js';
import { stopBattleFx } from '../fx/battle.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { comms, dropComms } from './story.js';
import { castBody, stepBody, dropBody } from './bodies.js';
import { frontSec, frontPush, frontWait } from './front.js';
import { tell, onTold, follows } from './story-wire.js';
import { BOAT, BOAT_WORDS as W, BOAT_LINES, ABOARD, CAPTAIN, SEXTON, HINGE } from '../data/last-ferry.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', ashore(){}, color: () => 0xffffff, frac: () => 0, live: () => null };
export function bindFerry(api){ API = { ...API, ...api }; }
const TAG = 'lastferry', WIRE = 'ferry', WALL = 0, HOLD = 3, DECK_AT = 4;
const FRESH = () => ({ on: false, i: -1, t: 0, st: 'load', n: 0, bt: 0, u: 0, hands: [0, 0], who: ['', ''], was: [1, 1], tellT: 0, lead: null, told: 0, warnT: 0, marks: [], men: [], pair: [], folk: null, soundT: 0, scene: '', sceneT: 0, nudge: 0, calm: 0, mark: null });
let N = FRESH();
export const ferryState = () => N;
const say = (L, o) => comms(L.map(q => q.who === 'CMD' ? { ...q, who: lead() } : q), { brisk: true, next: true, tag: TAG, ...o });
// the Commander, unless this save's own story buried him (the host's, on every screen)
const lead = () => N.lead || (N.lead = !follows() && rollOf().gone.sexton ? HINGE : SEXTON);

/* ---------- THE WINCHES ---------- */
const flat = (a, b, x, z) => Math.hypot(a - x, b - z);
// who has hold of the i-th wheel, and how much of a pair of hands that is
function hands(i, obj){
  const [x, z] = P.winches[i];
  for (const p of players) if (p.here && !p.down && flat(p.pos.x, p.pos.z, x, z) < BOAT.r) return ['hero', 1];
  if (allies.some(a => !a.net && a.state !== 'down' && !a.def.aide && (a.ord.kind !== 'follow' || a.sent) && flat(a.group.position.x, a.group.position.z, x, z) < BOAT.r)) return ['man', 1];
  if (batOn('hold')) return ['line', 1];
  const s = obj === WALL ? frontSec(i ? 2 : 0) : null, busy = s ? s.push || s.k < 1 : enemies.some(e => !e.dead && !e.converted && flat(e.group.position.x, e.group.position.z, x, z) < 13);
  return busy ? ['', 0] : ['line', BOAT.line];
}
function pull(dt, obj){
  for (const i of [0, 1]){ const [w, k] = hands(i, obj); N.who[i] = w; N.hands[i] = k;
    if (!k && N.was[i] && N.warnT <= 0 && moving()){ N.warnT = 14; const q = W.stop(W.sides[i]); showBanner(q[0], q[1], 3, { kicker: 'THE FERRY' }); SFX.uiDeny(); } N.was[i] = k; }
  N.warnT -= dt;
  // (a Mandalorian has nobody's orders to give, so his own go to a stopped winch unasked)
  const w = G.hero === 'mando' && [0, 1].find(i => N.who[i] === 'man' || !N.hands[i]); if (w === 0 || w) squadWanted(...P.winches[w], BOAT.r);
}
const moving = () => N.st === 'over' || N.st === 'back';
/* ---------- THE BOAT (the host's) ---------- */
function sail(dt, obj){
  const v = (N.hands[0] + N.hands[1]) / 2; N.bt += dt;
  if (N.st === 'load' && N.bt > BOAT.load) go('over');
  else if (N.st === 'over'){ N.u = Math.min(1, N.u + dt * v / BOAT.cross); if (N.u >= 1){ N.n++; go('unload'); const w = W.away(N.n, BOAT.trips); showBanner(w[0], w[1], 3.2, { kicker: 'THE FERRY' }); SFX.reward(2); const l = BOAT_LINES.over[N.n - 1]; if (l) say(l); } }
  else if (N.st === 'unload' && N.bt > BOAT.unload) go(N.n < BOAT.trips ? 'back' : 'far');
  // (the last time over it comes as far as the landing has been held)
  else if (obj === HOLD){ if (N.st !== 'back') go('back'); N.u = 1 - clamp(API.frac() || 0, 0, 1); }
  else if (N.st === 'back'){ N.u = Math.max(0, N.u - dt * v / (BOAT.cross * BOAT.back)); if (N.u <= 0) go('load'); }
}
export const ferryPull = () => N.on ? BOAT.slow + (1 - BOAT.slow) * (N.hands[0] + N.hands[1]) / 2 : 1;
function go(st){ N.st = st; N.bt = 0; N.tellT = 0; }
const status = () => N.st === 'load' ? W.load : N.st === 'over' ? W.over(N.u) : N.st === 'back' ? W.back : N.st === 'far' || N.st === 'unload' ? W.far : '';

/* ---------- what is drawn of it, on every screen ---------- */
const colour = new THREE.Color();
function wheels(dt, obj){
  const on = obj === WALL || obj === HOLD, way = N.st === 'back' ? -1 : 1;
  for (const i of [0, 1]){
    const k = N.hands[i], [x, z] = P.winches[i]; if (on && moving() && k) FERRY.turn(i, way * BOAT.turn * k * dt);
    const l = FERRY.lamps[i]; if (l) l.material.color.lerp(colour.setHex(!on ? BOAT.look.half : k >= 1 ? BOAT.look.full : k ? BOAT.look.half : BOAT.look.none), Math.min(1, dt * 5));
    let F = N.men[i]; if (!on){ if (F){ dropBody(F); N.men[i] = null; } continue; }
    if (!F) F = N.men[i] = castBody({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x8f9296, door: true, variant: i }, x, z + 0.4, 0);
    // (he has the wheel, or he has stepped off it: for somebody else, or to shoot)
    const at = N.who[i] === 'line', g = F.g.position, tx = x + (at ? 0 : i ? 2.6 : -2.6), tz = at ? z + 0.4 : z - 1.6, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 3.6 * dt); if (d > 0.02){ g.x += dx / d * v; g.z += dz / d * v; }
    stepBody(F, dt, { face: at && d < 0.3 ? 0 : d > 0.3 ? Math.atan2(dx, dz) : Math.PI, rate: 8, bow: at && moving() ? 0.25 + Math.sin(G.gt * 5 * k) * 0.2 : 0, aim: !at && !k ? 0.2 : 0 });
  }
  if (on && moving() && (N.soundT -= dt) <= 0 && (N.hands[0] || N.hands[1])){ N.soundT = 0.62 / Math.max(0.5, (N.hands[0] + N.hands[1]) / 2); const p = playerPos(), near = Math.min(...P.winches.map(([x, z]) => flat(p.x, p.z, x, z))); if (near < 34) sfx(92, 0.09, 'triangle', 0.045 * (1 - near / 38), 64); }
}
const SEAT = (k) => [-2.7 + (k % 4) * 1.75, -3.6 + Math.floor(k / 4) * 3.4 + (k % 2) * 0.7];
function folk(dt, obj){
  if (obj > WALL){ if (N.folk){ for (const w of N.folk) scene.remove(w.m); N.folk = null; } return; }
  if (!N.folk) N.folk = Array.from({ length: BOAT.aboard }, (_, k) => { const m = makeEvacuee(k % 3 === 1 ? 'youngling' : 'archivist', 40 + k); m.userData.noBake = true; scene.add(m); return { m, an: {} }; });
  const z0 = FERRY.z;
  N.folk.forEach((w, k) => {
    const [sx, sz] = SEAT(k), m = w.m; m.visible = N.n < BOAT.trips || N.st === 'unload'; if (!m.visible) return;
    if (N.st === 'back'){ m.position.set((k % 2 ? 1 : -1) * 1.1, groundAt(0, 50, 1), 57 - k * 1.25); m.rotation.y = 0; }
    else if (N.st === 'load'){ const from = [(k % 2 ? 1 : -1) * 1.1, 57 - k * 1.25], to = [sx, z0 + sz], u = clamp((N.bt - k * 0.32) / 4.2, 0, 1); m.position.set(from[0] + (to[0] - from[0]) * u, 0, from[1] + (to[1] - from[1]) * u); m.position.y = m.position.z > 61.9 ? FERRY.deck.y : groundAt(m.position.x, m.position.z, 1); m.rotation.y = u < 1 ? Math.atan2(to[0] - from[0], to[1] - from[1]) : 0; }
    else { const u = N.st === 'unload' ? clamp(N.bt / BOAT.unload, 0, 1) : 0; m.position.set(sx * (1 - u * 0.6), FERRY.g.position.y + FERRY.deck.y, z0 + sz + u * 12); m.rotation.y = 0; }
    animateCivilian(m, w.an, dt);
  });
}
// the two of them, down at the landing
function pair(dt, obj){
  const on = (obj === WALL || obj >= HOLD) && inHand() !== 'lastferry';
  [[lead(), -7.2], [CAPTAIN, 7.2]].forEach(([who, x], k) => {
    let F = N.pair[k]; if (!on || allies.some(a => a.def.name === who)){ if (F){ dropBody(F); N.pair[k] = null; } return; }
    if (!F) F = N.pair[k] = castBody(who, x, 51.5, Math.PI); if (!F) return;
    const p = playerPos(), near = flat(p.x, p.z, x, 51.5) < 9; stepBody(F, dt, near ? { face: Math.atan2(p.x - x, p.z - 51.5), look: p } : { face: Math.PI });
  });
}
function posts(dt, obj){   // (the host's: a light on each wheel while the boat wants it)
  const want = obj === WALL || obj === HOLD;
  P.winches.forEach(([x, z], i) => { let m = N.marks[i]; if (want && !m) m = N.marks[i] = API.mark(makeBeacon(x, z, groundAt(x, z, 1), API.color(), 1.5)); else if (!want && m){ API.unmark(m); N.marks[i] = null; } if (want && m) pulseMarker(m, dt, G.gt); });
}

/* ---------- every screen, every frame ---------- */
export function updateFerry(dt, def, i){
  if (!def.ferry || !def.objectives[i] || !FERRY.g) return;
  const host = !follows();
  if (N.i !== i){
    const fresh = !N.on; N.on = true; N.i = i; N.t = 0; N.told = 0; if (fresh || i === WALL) Object.assign(N, i === WALL ? { st: 'load', n: 0, u: 0, bt: 0 } : { st: i > HOLD ? 'in' : 'far', n: BOAT.trips, u: i > HOLD ? 0 : 1, bt: 0 });
    if (i !== WALL && host) frontWait(null); N.tellT = 0;
  }
  if (!(dt > 0)) return; N.t += dt;
  const live = API.live();
  if (host){
    if (i === WALL || i === HOLD) pull(dt, i); if (live || i !== WALL) sail(dt, i);
    if (i === WALL) frontWait(() => N.i === WALL && N.n < BOAT.trips);
    // (they have had their orders to try so many times. Nobody told them to stop while there is a boat on the water)
    if (i === WALL && live && N.n < BOAT.trips && ![0, 1, 2].some(k => (frontSec(k) || {}).push)){ if ((N.calm += dt) > BOAT.calm && frontPush(Math.floor(Math.random() * 3))) N.calm = 0; } else N.calm = 0;
    if (i === WALL && !N.told && N.t > 5){ N.told = 1; say(BOAT_LINES.open, { next: false }); } if (i === HOLD && !N.told && N.t > 9){ N.told = 1; say(BOAT_LINES.last); }
    posts(dt, i); if ((N.tellT -= dt) <= 0){ N.tellT = 0.25; tell(WIRE, [i, N.st, N.n, Math.round(N.u * 1000) / 1000, N.hands, N.who, Math.round(N.bt * 10) / 10, lead()]); }
  } else { N.bt += dt; const v = (N.hands[0] + N.hands[1]) / 2; if (N.st === 'over') N.u = Math.min(1, N.u + dt * v / BOAT.cross); else if (N.st === 'back' && i === WALL) N.u = Math.max(0, N.u - dt * v / (BOAT.cross * BOAT.back)); }
  if (i === WALL && N.told < 2 && N.t > 13){ N.told = 2; const w = W.tell[G.hero] || W.tell.mando; showBanner(w[0], w[1], 5.5, { kicker: 'THE FERRY' }); }
  if (live && i === WALL) live.note = [W.kick(Math.min(N.n + 1, BOAT.trips), BOAT.trips) + ' · ' + status() + (moving() ? ' · ' + W.hands[(N.hands[0] > 0) + (N.hands[1] > 0)] : ''), W.kick(Math.min(N.n + 1, BOAT.trips), BOAT.trips) + (N.st === 'over' ? ' ' + Math.round(N.u * 100) + '%' : '')];
  if (live && (i === WALL || i === HOLD)) live.kicker = (i === WALL ? W.kick(Math.min(N.n + 1, BOAT.trips), BOAT.trips) + ' · ' : 'THE BOAT · ') + status() + (moving() ? ' · ' + W.hands[(N.hands[0] > 0) + (N.hands[1] > 0)] : '');
  if (inHand() !== 'lastferry'){ FERRY.at(N.u, N.nudge); FERRY.bob(G.gt); }
  wheels(dt, i); folk(dt, i); pair(dt, i);
}
onTold(WIRE, ([i, st, n, u, h, who, bt, ld]) => { if (!N.on || i !== N.i) return; N.st = st; N.n = n; if (Math.abs(u - N.u) > 0.03 || st !== 'over' && st !== 'back') N.u = u; N.hands = h; N.who = who; N.bt = bt; N.lead = ld; });

export function clearFerry(){
  if (inHand() === 'lastferry') clearInHand(); dropComms(TAG);
  for (const m of [...N.marks, N.mark]) if (m) API.unmark(m); for (const F of [...N.men, ...N.pair]) if (F) dropBody(F); if (N.folk) for (const w of N.folk) scene.remove(w.m); N = FRESH();
}
export function skipFerry(kind){ if (kind !== 'aboard') return false; if (inHand() === 'lastferry') clearInHand(); N.scene = 'over'; return true; }
export const ferrySpot = () => P.dock;
export const ferryFrac = () => N.scene === 'on' ? 0.5 : 0;

/* ============================================================
   GET ABOARD
   ============================================================ */
export const ABOARD_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.1, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.scene = ''; },
  update(o, s, dt){
    if (N.scene === 'over') return true;
    if (N.scene === 'on'){ if (inHand() !== 'lastferry' && (N.sceneT += dt) > 0.5) N.scene = 'over'; return false; }
    const [x, z] = P.dock, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z), here = N.u <= 0;
    setObjectiveHud({ kicker: API.kick(), title: ABOARD.hud.title, status: here ? ABOARD.hud.status + (d > 6 ? ' · ' + Math.round(d) + ' M' : '') : W.back, frac: null });
    if (here && !N.mark) N.mark = API.mark(makeBeacon(x, z, FERRY.deck.y, API.color(), 1.6)); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    if (!here || d > ABOARD.near) return false;
    API.unmark(N.mark); N.mark = null; N.scene = 'on'; N.sceneT = 0; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('lastferry', { lead: lead() })) N.scene = 'over';
    return false;
  },
};
sceneBook('lastferry', (q, S) => {
  const A = { x: P.dock[0], y: FERRY.deck.y, z: P.dock[1], yaw: ABOARD.yaw }, X = {}, who = { cmd: q.lead, capt: CAPTAIN, wick: null, hinge: null }, hid = [], _p = new THREE.Vector3(), men = { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x8f9296, door: true };
  for (const k in ABOARD.stand){ const [x, z] = ABOARD.stand[k]; X[k] = castBody(who[k] || { ...men, variant: k === 'wick' ? 1 : 0 }, A.x + x, A.z + z, 0); }
  const kid = (seed, kind = 'youngling') => { const m = makeEvacuee(kind, seed); m.userData.noBake = true; scene.add(m); return { m, an: {}, c: 0 }; };
  const kin = ABOARD.kin.map((_, i) => kid(70 + i, i === 3 ? 'archivist' : 'youngling')), far = Array.from({ length: 10 }, (_, i) => kid(40 + i, i % 3 === 1 ? 'youngling' : 'archivist'));
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 13, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc0a478, roughness: 1 })); rope.position.set(-5.02, 1.5, P.far + 6); scene.add(rope);
  let gone = 0, sound = 0; for (const a of allies) if (a.group.visible){ a.group.visible = false; hid.push(a); }
  return {
    D: { ...ABOARD, beats: ABOARD.beats(q.lead) }, A,
    begin(){ stopBattleFx(); API.ashore(); if (S.me && !player.holstered && !bladeUnlit()) toggleBlade(); },
    act(what, late){ if (what === 'taut' && late < 0.5) sfx(70, 0.9, 'sawtooth', 0.05, 38); },
    step(dt){
      // over the water, a little at a time: the deck, everybody on it, and the lens with them
      const was = gone; if (S.t > ABOARD.drift.from) gone = Math.min(ABOARD.drift.most, gone + dt * ABOARD.drift.rate * Math.min(1, (S.t - ABOARD.drift.from) / 2.5));
      const d = gone - was; A.z += d; FERRY.at(0, gone); FERRY.bob(G.gt); if (S.me) playerPos().z += d;
      if (d > 0 && (sound -= dt) <= 0){ sound = 0.9; sfx(88, 0.1, 'triangle', 0.03, 60); }
      const me = _p.set(A.x + ABOARD.you[0], A.y, A.z + ABOARD.you[2]), out = S.shot === 'far' || S.shot === 'back' || S.shot === 'rope', back = S.shot === 'wheel', to = out ? { x: 0, y: 1, z: P.far } : back ? { x: P.winches[0][0], y: 1, z: P.winches[0][1] } : null;
      for (const k in X) if (X[k]){ const g = X[k].g.position, o = k === 'cmd' ? X.capt : k === 'capt' ? X.cmd : null, L = to || (S.speaker === who[k] || !o || S.speaker === 'YOU' ? me : o.g.position); g.z += d; stepBody(X[k], dt, { look: L, still: true, face: to && !back || !who[k] ? 0 : Math.atan2(L.x - g.x, L.z - g.z), rate: 3, talk: !!who[k] && S.speaker === who[k] }); g.y = A.y + FERRY.g.position.y; }
      kin.forEach((w, i) => { const [x, z] = ABOARD.kin[i]; w.m.position.set(A.x + x, A.y + FERRY.g.position.y, A.z + z); w.m.rotation.y = 0; animateCivilian(w.m, w.an, dt); });
      far.forEach((w, i) => { const h = Math.sin(G.gt * 2.4) * 0.5 + 0.5; w.m.rotation.order = 'YXZ'; w.m.position.set(-5.02 + (i % 2 ? 0.55 : -0.55), 0.6, P.far + 1.2 + i * 1.05 + h * 0.3); w.m.rotation.y = Math.PI; animateCivilian(w.m, w.an, dt); w.c = Math.min(0.74, w.c + dt * 3); reachArms(w.m, w.c, G.gt); w.m.rotation.x = -0.16 - h * 0.16; });
      if (S.me) player.touch = { look: to ? new THREE.Vector3(to.x, to.y, to.z) : (S.speaker === who.capt ? X.capt : X.cmd).g.position.clone().setY(A.y + 1.7) };
    },
    end(){ player.touch = null; for (const k in X) if (X[k]) dropBody(X[k]); for (const w of [...kin, ...far]) scene.remove(w.m); scene.remove(rope); rope.geometry.dispose(); rope.material.dispose(); for (const a of hid) a.group.visible = true; if (N.on) N.nudge = gone; },
  };
});
