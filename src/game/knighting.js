// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL'S THREE TRIALS AND THE KNIGHTING (data/knighting.js has the words, the places and the numbers): what comes after the bout with
// Ilsa in the Jedi's prologue. Each trial is an objective of its own, TRIAL_KIND, with `trial` saying which:
//
//   skill    training remotes, whose bolts go back off your blade (game/twists/remotes.js flies them); the last three with the lamps out
//   weight   three stones raised with F held (game/handwork.js); Vael steps up on the last
//   still    your blade out and your feet still, while his stops short of you three times
//
// and the last ends in THE KNIGHTING, a scene in your hands (game/in-hand.js). Nothing here can put you down, a miss is only done
// again, and each lets you by in the end whatever you do. No calm walk after it: the chapter closes on the scene (data/calm.js).
//
// Vael, and Ilsa on her way out, are heroes the game plays itself (allies/hero-ally.js), so they can walk, cut and kneel. He takes
// over from the figure of him that has been stood there watching since the opening (game/onset.js).
//
// Co-op: the host runs it and tells the guests' screens how it stands (game/story-wire.js); each draws its own Vael, stones and
// remotes. Any of the party can turn a bolt or raise a stone. It is the host's hero he tests with the blade, and knights.

import * as THREE from 'three';
import { G, player, enemies, bolts } from '../state.js';
import { V3, rand, clamp, dampAngle } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos, dashSafe } from '../player/helpers.js';
import { bladeUnlit, holstered } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { inkify } from '../world/ink.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { buildHeroAlly, attachHeroAlly, stepHeroAlly, heroCut } from '../allies/hero-ally.js';
import { sheathed, drawn } from '../allies/ally-blade.js';
import { dropStandIn } from '../player/stand-in.js';
import { enrolCastFigure, forgetCastFigure, dropFigure } from './cast.js';
import { borrowSet } from './onset.js';
import { offerWork, takeCall, workFill, workHeld } from './handwork.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { tell, onTold } from './story-wire.js';
import { remoteMesh, drawRemotes, flyRemotes, pop } from './twists/remotes.js';
import { inputKeys } from '../engine/gamepad.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { VAEL_FIGHTS, ILSA_FIGHTS } from '../data/campaign-jedi.js';
import { TRIALS, LEAVE, VAEL_AT, LAMPS_OUT, KNIGHTING } from '../data/knighting.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff };
export function bindKnighting(api){ API = { ...API, ...api }; }
const VAEL = VAEL_FIGHTS.name, ILSA = ILSA_FIGHTS.name, TAG = 'trial', SCENE = 'knighting', WORK = 'trial-stone';
const FRESH = () => ({ on: false, id: '', st: '', t: 0, n: 0, all: 0, vael: null, her: null, hers: null, went: false, out: null, want: 0, dark: 0, mood: false,
  R: { rem: [], mesh: [] }, stones: [], held: -1, up: 0, go: null, cuts: 0, seen: 0, landed: false, stood: null, stirred: false, wait: 0, tellT: 0, mark: null });
let K = FRESH();
export const knightingState = () => K;   // (tests)
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), step = (st) => { K.st = st; K.t = 0; };
const say = (lines) => comms(lines.map(l => ({ from: 'here', ...l })), { now: true, brisk: true, tag: TAG });
const reward = (at, text) => { floater(V3(at.x, at.y + 2.3, at.z), text, '#7bffae', 'key'); if (SFX.reward) SFX.reward(0); };

/* ---------- somebody of the story's, as a hero the game plays itself ---------- */
function body(def, x, z, yaw){
  const S = buildHeroAlly(def), g = S.group; g.position.set(x, groundAt(x, z, 3), z); g.rotation.y = yaw; scene.add(g);
  const a = { name: def.name, group: g, mv: V3(0, 0, 0), t: {}, lit: false, face: yaw, y: 0, S }; attachHeroAlly(a, S, () => { if (a.name === VAEL) K.landed = true; });
  S.state.easy = true; sheathed(S); S.ext = null;
  a.F = enrolCastFigure({ name: def.name, g, target: S.state, kind: 'hero', own: true, scale: 1 });
  return a;
}
function drop(a){ if (!a) return; forgetCastFigure(a.F); a.hb = null; dropStandIn(a.S); }
function light(a, on, quiet){
  if (!a || a.lit === on) return; a.lit = on; const p = a.group.position; if (on) drawn(a.S); else sheathed(a.S); a.S.ext = null; a.S.state.easy = !on;
  if (!quiet) SFX[on ? 'ignite' : 'retract']('soresu', p);
}
// toward (x, z) with his eyes on `at`: how far is left
function walk(a, dt, x, z, at, pace = VAEL_AT.pace){
  const p = a.group.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), v = d > 0.06 ? Math.min(pace, d * 5) : 0, k = Math.min(1, dt * 8);
  a.mv.x += ((d ? dx / d : 0) * v - a.mv.x) * k; a.mv.z += ((d ? dz / d : 0) * v - a.mv.z) * k; p.x += a.mv.x * dt; p.z += a.mv.z * dt;
  a.face = v > 1.4 && d > 2.2 ? Math.atan2(dx, dz) : Math.atan2(at.x - p.x, at.z - p.z); return d;
}
function pose(a, dt, look){
  const g = a.group, P = a.S.state; g.rotation.y = dampAngle(g.rotation.y, a.face, 7, dt); g.position.y = groundAt(g.position.x, g.position.z, 2) + a.y;
  g.userData.talk = commsSpeaker() === a.name; if (look && !P.touch && !(P.atkT > 0)) P.touch = { look };
  stepHeroAlly(a, dt, { e: null, face: g.rotation.y, still: true });
  if (look && P.touch && P.touch.look === look) P.touch = null;
}
const eyes = (p, y = 1.95) => V3(p.x, p.y + y, p.z);

/* ---------- the three of them (the host's) ---------- */
export const TRIAL_KIND = {
  music: () => ({ urgency: 0.15, danger: false, focus: true }), cue: 'regroup',
  begin(o, s){ s.live = true; begin(o.trial); },
  update(o, s, dt){
    if (K.st === 'scene') return inHand() !== SCENE;
    const D = TRIALS[K.id], live = K.st !== 'open' && K.st !== 'close'; K.t += dt; if (live) K.all += dt;
    const done = RUN[K.id](D, dt);
    setObjectiveHud({ kicker: API.kick(), title: o.title, status: live ? D.how + ' · ' + K.n + ' / ' + need(D) + (K.id === 'still' && ready() ? '' : ' · ' + inputKeys(D.key, 'jedi')) : null, frac: live ? K.n / need(D) : null });
    if (K.st === 'close' && (K.t > 0.6 && !commsBusy() || K.t > 9)){ if (K.id !== 'still') return true; step('scene'); K.want = LAMPS_OUT.scene; share(); return !playInHand(SCENE); }
    return done === true;
  },
};
const need = (D) => D.waves ? D.waves.reduce((a, b) => a + b, 0) : (D.stones || D.cuts).length;
const ready = () => G.hero !== 'jedi' || bladeUnlit() || holstered();
export const trialFrac = () => K.id ? clamp(K.n / need(TRIALS[K.id]), 0, 1) : 0;
function begin(id){
  Object.assign(K, { on: true, id, n: 0, all: 0, wave: -1, go: null, want: 0, landed: false }); step('open'); say(TRIALS[id].open);
  if (id === 'weight') layStones();
  share();
}
function close(late){ const D = TRIALS[K.id]; if (K.mark){ API.unmark(K.mark); K.mark = null; } say(late ? D.late : D.done); step('close'); K.want = 0; share(); }
const opened = (most) => K.t > 0.5 && !commsBusy() || K.t > most;
const RUN = {
  skill(D, dt){
    const R = K.R, hp = playerPos(); if (player.hp < 30) player.hp = 30;
    if (K.st === 'open'){ if (opened(22)) step('call'); return; }
    if (K.st === 'call'){
      if (K.wave < 0 || K.t > D.first){
        K.wave++; if (K.wave >= D.dark) K.want = LAMPS_OUT.remotes; event('whistle', eyes(K.vael ? K.vael.group.position : hp)); R.rem = [];
        for (let i = 0; i < D.waves[K.wave]; i++){ const a = Math.atan2(-Math.sin(G.yaw), -Math.cos(G.yaw)) + Math.PI + (i - (D.waves[K.wave] - 1) / 2) * 1.1; R.rem.push({ x: hp.x + Math.sin(a) * 5, y: 2.2, z: hp.z + Math.cos(a) * 5, a, move: 0.9 + i * 0.4, shot: 1.5 + i * 0.8, hot: 0, dead: false }); }
        K.waveAt = K.n; step('fly'); share();
      }
      return;
    }
    if (K.st !== 'fly') return;
    flyRemotes(R, dt, hp, { every: D.every * (1 + 0.35 * (R.rem.filter(r => !r.dead).length - 1)), tell: D.tell, spd: D.spd, dmg: D.dmg, src: { nid: 0, remote: true } });
    K.n = K.waveAt + R.rem.filter(r => r.dead).length;
    const late = K.t > D.by; if (late) for (const r of R.rem) if (!r.dead){ r.dead = true; pop(r.x, r.y, r.z); }
    if (!R.rem.every(r => r.dead)) return;
    for (const b of bolts) if (b.remote && !b.friendly) b.life = 0;
    if (K.wave + 1 < D.waves.length){ K.n = K.waveAt + R.rem.length; say(D.next); step('call'); } else close(late);
  },
  weight(D, dt){
    if (K.st === 'open'){ if (K.t > D.fetch && opened(10)) step('lift'); return; }
    if (K.st === 'hang'){ if (K.t > 0.7 && K.held >= 0) next(D); return; }
    if (K.st !== 'lift') return;
    const s = K.stones[K.n], d = D.stones[K.n], x = d.at[0], z = d.at[1];
    if (d.his && !s.told){ s.told = true; say(D.his); }
    if (!K.mark) K.mark = API.mark(makeBeacon(x, z, 0, API.color(), 1.3)); pulseMarker(K.mark, dt, G.gt);
    if (d.his && K.vael && flat(K.vael.group.position, { x, z }) > 0.5 && K.t < 9) return;   // (he is still getting up on it)
    offerWork({ id: WORK, x, z, r: D.reach, kind: 'hold', what: 'liftstone', time: d.time });
    if (takeCall(WORK) || K.t > D.by){ const late = K.t > D.by; K.held = K.n; s.up = 1; reward(V3(x, D.lift, z), (K.n + 1) + ' / ' + need(D)); SFX.push(V3(x, 1, z)); burst(V3(x, 0.4, z), 0xcfd8e4, 14, 5, 3, 0.7); API.unmark(K.mark); K.mark = null; K.late = late; step('hang'); share(); }
  },
  still(D, dt){
    const pp = playerPos(), a = K.vael; if (!a) return;
    if (K.all > D.by && K.st !== 'close'){ light(a, false); return void close(true); }
    if (K.st === 'open'){ if (opened(12)) step('arm'); return; }
    if (K.st === 'arm'){ K.go = { r: D.stops, a: 0 }; if (ready() && K.t > 0.4){ K.yaw = player.group.rotation.y; light(a, true); if (K.n === 2) say(D.behind); step('come'); share(); } return; }
    if (K.st === 'come'){
      K.go = { a: K.yaw + D.cuts[K.n], r: D.stops }; const to = goal();
      if (flat(a.group.position, to) < 0.35 && K.t > 0.6 && ready() && !(K.n === 2 && commsBusy() && K.t < 6)){ K.stood = { x: pp.x, z: pp.z }; K.stirred = false; K.landed = false; K.wait = rand(D.wait[0], D.wait[1]); step('tell'); }
      return;
    }
    if (K.st === 'tell' || K.st === 'cut'){
      if (flat(pp, K.stood) > D.still || player.blockHeld || player.atkT > 0 || dashSafe() || !player.grounded || !ready()) K.stirred = true;
      if (K.st === 'tell'){ if (K.stirred) return miss(D); if (K.t > K.wait){ K.landed = false; K.cuts++; step('cut'); share(); } return; }
      if (K.stirred && K.landed) return miss(D);
      if (K.landed || K.t > 1.2){ K.landed = false; if (K.stirred) return miss(D); K.n++; G.shake = Math.max(G.shake, 0.12); SFX.whoosh(eyes(pp)); reward(a.group.position, K.n + ' / ' + need(D)); step('rest'); share(); }
      return;
    }
    if (K.st === 'rest' && K.t > 1.0){ if (K.n >= D.cuts.length){ light(a, false); close(false); } else step('arm'); }
  },
};
function miss(D){ K.landed = false; say(D.bad); step('rest'); share(); }
function next(D){ const late = K.late; K.n++; if (K.n >= D.stones.length) close(late); else { step('lift'); share(); } }
// where he is walking to: round you at `r` m, or where he watches from
function goal(){
  const pp = K.follow || playerPos(), g = K.go; if (!g) return null;
  return { x: clamp(pp.x + Math.sin(g.a) * g.r, -26, 26), z: clamp(pp.z + Math.cos(g.a) * g.r, -26, 26) };
}

/* ---------- the stones ---------- */
function layStones(){
  if (K.stones.length) return;
  TRIALS.weight.stones.forEach((d, i) => {
    const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: [0x8f8c84, 0x7f8288, 0x95897a][i], roughness: 0.95, flatShading: true });
    const geo = d.his ? new THREE.CylinderGeometry(d.r * 0.92, d.r, d.h, 11, 1) : new THREE.DodecahedronGeometry(d.r, 1), m = new THREE.Mesh(geo, mat);
    if (!d.his) m.scale.set(1.1, d.h / d.r / 1.9, 1); m.position.y = d.h / 2; m.rotation.y = i * 1.7; m.castShadow = m.receiveShadow = true; inkify(m, 0.016); g.add(m); scene.add(g);
    K.stones.push({ g, m, d, up: 0, k: 0, fly: 0, wob: 0 });
  });
}
function stepStones(dt){
  const D = TRIALS.weight; let holding = false;
  K.stones.forEach((s, i) => {
    const [x, z] = s.d.at, away = K.id !== 'weight' ? -1 : 1, was = s.fly; s.fly = clamp(s.fly + away * dt / (D.fetch - i * 0.2), 0, 1);
    if (away > 0 && was < 1 && s.fly >= 1){ SFX.heavy ? SFX.heavy(V3(x, 0, z)) : 0; burst(V3(x, 0.1, z), 0xcfc4ae, 10, 4, 1.4, 0.6); G.shake = Math.max(G.shake, 0.1); }
    // rising with whoever has hold of it, held up while there is one to come, and down again
    const mine = K.st === 'lift' && K.n === i ? workFill(WORK) : 0, set = s.up && K.id === 'weight' && !(K.st === 'close' && K.t > D.hang);
    if (K.st === 'lift' && K.n === i && workHeld(WORK)) holding = true;
    const want = set ? 1 : mine; s.k += (want - s.k) * Math.min(1, dt * (want > s.k ? 7 : 2.2));
    const e = s.fly * s.fly * (3 - 2 * s.fly), y = s.k * D.lift + (s.k > 0.05 ? Math.sin(G.gt * 1.7 + i * 2) * 0.05 * s.k : 0) + Math.sin(e * Math.PI) * 2.4;
    s.g.position.set(D.from[0] + (x - D.from[0]) * e, y, D.from[1] + (z - D.from[1]) * e); s.g.visible = s.fly > 0.02; s.m.rotation.y += dt * (0.2 + (1 - e) * 3) * (s.d.his ? 0 : s.k + 1 - e);
  });
  // your hand out to it, while you have hold of it
  if (holding){ const s = K.stones[K.n], p = s.g.position, hand = V3(p.x, p.y + s.d.h * 0.6, p.z); player.touch = { left: hand, look: hand, lean: 0.1, elbow: 0.4 }; K.reach = true; }
  else if (K.reach){ K.reach = false; if (!inHand()) player.touch = null; }
  if (K.id !== 'weight' && K.stones.length && K.stones.every(s => s.fly <= 0)) dropStones();
}
function dropStones(){ for (const s of K.stones){ scene.remove(s.g); s.g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); [].concat(o.material).forEach(m => m.dispose()); } }); } K.stones = []; }

/* ---------- Ilsa, getting up and going ---------- */
function stepHer(dt, i){
  const e = enemies.find(e => e.callName === ILSA && e.group.visible); if (e) K.hers = { x: e.group.position.x, z: e.group.position.z, yaw: e.group.rotation.y };
  if (i < 1 || K.went) return;
  if (!K.her){
    if (e || !K.hers) return; const h = K.hers;
    const a = K.her = body(ILSA_FIGHTS, h.x, h.z, h.yaw); a.t0 = 0; a.said = 0; a.S.state.kneel = {}; a.S.state._kneel = 1;
  }
  const a = K.her, P = a.S.state, L = LEAVE, pp = playerPos(), g = a.group, was = a.talking; a.t0 += dt; a.talking = commsSpeaker() === ILSA; if (a.talking && !was) a.said++;
  if (a.t0 > L.knee) P.kneel = null;
  if (!a.off && (a.said > 1 && a.t0 > L.knee + 1 || a.t0 > L.by)) a.off = true;
  if (!a.off){ walk(a, dt, g.position.x, g.position.z, pp); return pose(a, dt, P.kneel ? null : eyes(pp)); }
  const d = walk(a, dt, L.door[0], L.door[1] + 2, { x: L.door[0], z: 40 }, L.pace); pose(a, dt);
  if (!K.out && Math.hypot(g.position.x - L.door[0], g.position.z - L.door[1]) < 4) K.out = doorway();
  if (d < 1.2 || a.t0 > L.by + 22){ drop(a); K.her = null; K.went = true; }
}
// the door she goes out by, standing open for as long as it takes: the dark beyond it, and its two leaves swung in
function doorway(){
  const g = new THREE.Group(), s = new THREE.Shape(), w = 1.98, h = 3.9; s.moveTo(-w, 0); s.lineTo(-w, h); s.absarc(0, h, w, Math.PI, 0, true); s.lineTo(w, 0); s.closePath();
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), new THREE.MeshBasicMaterial({ color: 0x07080f })), leaves = [];
  dark.rotation.y = Math.PI; g.add(dark);
  for (const k of [-1, 1]){ const hinge = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.9, 0.1), new THREE.MeshStandardMaterial({ color: 0x5a2a1c, roughness: 0.75 })); m.position.set(-k * 0.95, 2.45, 0); hinge.position.set(k * w, 0, -0.08); hinge.add(m); g.add(hinge); leaves.push([hinge, k]); }
  g.position.set(LEAVE.door[0], 0, LEAVE.door[1] + 0.72); scene.add(g); SFX.heavy && SFX.heavy(g.position.clone());
  return { g, leaves, k: 0 };
}
function stepDoor(dt){
  const O = K.out; if (!O) return; O.k = clamp(O.k + dt * (K.went ? -0.9 : 1.6), 0, 1); const e = O.k * O.k * (3 - 2 * O.k);
  for (const [h, k] of O.leaves) h.rotation.y = -k * e * 1.35;
  if (K.went && O.k <= 0){ dropDoor(); }
}
function dropDoor(){ const O = K.out; if (!O) return; scene.remove(O.g); O.g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); K.out = null; }

/* ---------- once a frame, every screen (game/mission.js) ---------- */
export function updateKnighting(dt, def, i, guest){
  if (!def || !def.objectives.some(o => o.kind === 'trial') || !(dt > 0)) return;
  stepHer(dt, i); stepDoor(dt);
  // the lamps
  K.dark += clamp(K.want - K.dark, -dt * 0.9, dt * LAMPS_OUT.ease);
  if (K.dark > 0 && !K.mood){ K.mood = true; setMood(LAMPS_OUT.mood); }
  if (K.mood){ MOOD.k = K.dark; if (K.dark <= 0 && !K.want){ K.mood = false; setMood(null); } }
  if (i < 1) return;
  if (guest) K.t += dt;
  const F = borrowSet(VAEL);   // (the figure of him from the opening steps aside for the one who can do things)
  if (!K.vael){ const p = F ? F.g.position : { x: VAEL_AT.watch[0], z: VAEL_AT.watch[1] }; K.vael = body(VAEL_FIGHTS, p.x, p.z, F ? F.g.rotation.y : Math.PI); }
  if (F) dropFigure(F);
  // remotes and stones
  while (K.R.mesh.length < K.R.rem.length){ const m = remoteMesh(); m.visible = false; scene.add(m); K.R.mesh.push(m); }
  drawRemotes(K.R, dt);
  if (K.id === 'weight' && !K.stones.length) layStones();
  if (K.stones.length) stepStones(dt);
  if (inHand() !== SCENE) stepVael(dt);
  if (!guest && (K.tellT -= dt) <= 0) share();
}
function stepVael(dt){
  const a = K.vael, pp = K.follow || playerPos(), g = a.group, D = TRIALS.weight; let to = goal(), at = pp;
  if (K.id === 'weight' && (K.n === 2 && K.st !== 'open' || K.st === 'close')){
    const s = K.stones[2], [x, z] = s ? s.d.at : [0, 6]; to = { x, z }; const d = Math.hypot(g.position.x - x, g.position.z - z);
    const on = d < (s ? s.d.r + 0.5 : 0) && s && !(K.st === 'close' && K.t > D.hang + 3); a.y += ((on ? s.g.position.y + s.d.h : 0) - a.y) * Math.min(1, dt * (s && s.k > 0.05 ? 20 : 7));
  } else {
    a.y += (0 - a.y) * Math.min(1, dt * 8);
    if (!to){ const [x, z] = VAEL_AT.watch; to = K.id ? { x, z } : { x: g.position.x, z: g.position.z }; const off = flat(pp, to); if (off < 3) to = { x: to.x + 4, z: to.z }; }
  }
  // (round you, never through you)
  const dx = to.x - g.position.x, dz = to.z - g.position.z, L = Math.hypot(dx, dz); let gx = to.x, gz = to.z;
  if (L > 1){ const u = clamp(((pp.x - g.position.x) * dx + (pp.z - g.position.z) * dz) / (L * L), 0, 1), cx = g.position.x + dx * u - pp.x, cz = g.position.z + dz * u - pp.z, off = Math.hypot(cx, cz);
    if (off < 2.1 && u > 0.02 && u < 0.98){ const k = off > 0.05 ? 1 / off : 0, nx = k ? cx * k : dz / L, nz = k ? cz * k : -dx / L; gx = pp.x + nx * 2.9; gz = pp.z + nz * 2.9; } }
  walk(a, dt, gx, gz, at, K.id === 'still' ? 3 : VAEL_AT.pace);
  if (K.seen !== K.cuts){ K.seen = K.cuts; heroCut(a, K.cuts % 2 ? 0 : 2, ['right', 'left', 'diagL'][K.cuts % 3]); }
  pose(a, dt, a.lit ? null : eyes(pp));
}

/* ---------- co-op ---------- */
const r2 = (n) => Math.round(n * 100) / 100;
function share(){
  K.tellT = K.st === 'fly' ? 0.12 : 0.5; const pp = playerPos();
  tell('trials', { id: K.id, st: K.st, t: r2(K.t), n: K.n, w: K.want, l: K.vael && K.vael.lit ? 1 : 0, c: K.cuts, g: K.go ? [r2(K.go.a), K.go.r] : 0, p: [r2(pp.x), r2(pp.z)],
    r: K.R.rem.map(r => [r2(r.x), r2(r.y), r2(r.z), r.dead ? 1 : 0, r.hot > 0 ? 1 : 0]), s: K.stones.map(s => s.up ? 1 : 0) });
}
onTold('trials', (w) => {
  if (G.mode !== 'play') return;
  if (K.id !== w.id || K.st !== w.st || Math.abs(K.t - w.t) > 1) K.t = w.t;
  Object.assign(K, { on: true, id: w.id, st: w.st, n: w.n, want: w.w, go: w.g ? { a: w.g[0], r: w.g[1] } : null, follow: { x: w.p[0], y: 0, z: w.p[1] } });
  if (Math.abs(w.c - K.cuts) > 1) K.seen = w.c; K.cuts = w.c;
  if (K.vael && inHand() !== SCENE) light(K.vael, !!w.l);
  w.r.forEach((a, i) => { const R = K.R.rem[i] || (K.R.rem[i] = {}); if (a[3] && !R.dead && R.x != null) pop(a[0], a[1], a[2]); Object.assign(R, { x: a[0], y: a[1], z: a[2], dead: !!a[3], hot: a[4] }); }); K.R.rem.length = w.r.length;
  w.s.forEach((u, i) => { if (K.stones[i]) K.stones[i].up = u; });
});

/* ---------- put away ---------- */
export function skipTrial(kind){ if (kind !== 'trial') return false; clearInHand(); dropComms(TAG); K.R.rem = []; K.want = 0; if (K.mark){ API.unmark(K.mark); K.mark = null; } light(K.vael, false, true); player.touch = null; return true; }
export function clearKnighting(){
  if (inHand() === SCENE) clearInHand();
  if (!K.on && !K.vael && !K.her && !K.hers) return;
  drop(K.vael); drop(K.her); dropDoor(); dropStones(); for (const m of K.R.mesh){ scene.remove(m); m.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); }
  if (K.mood) setMood(null); if (K.reach) player.touch = null; dropComms(TAG); K = FRESH();
}

/* ---------- THE KNIGHTING ---------- */
// a lightsaber nobody is holding: the hilt's emitter at the origin, the blade up from it. blade(k): how much of it is out
function loneSaber(color, n){
  const g = new THREE.Group(), std = (c, m = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: m }), steel = std([0xb8bcc4, 0x8a8f98, 0xc8b48a][n % 3]), dark = std(0x24262c, 0.3);
  const put = (r, r1, h, y, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r1, r, h, 12), m); q.position.y = y; q.castShadow = true; g.add(q); return q; };
  inkify(put(0.026, 0.026, 0.16, -0.16, dark), 0.006); put(0.029, 0.034, 0.08, -0.04, steel); put(0.034, 0.028, 0.05, -0.262, steel); for (let i = 0; i < 2 + n % 3; i++) put(0.031, 0.031, 0.012, -0.11 - i * 0.035, steel);
  const add = (r, op) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1.05, 4, 10).translate(0, 0.525, 0), new THREE.MeshBasicMaterial(op ? { color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false } : { color: 0xffffff, toneMapped: false })); g.add(m); return m; };
  const B = [add(0.017, 0), add(0.042, 0.5), add(0.085, 0.14)]; g.traverse(o => { o.userData.noBake = true; });
  g.userData.blade = (k) => { for (const m of B){ m.visible = k > 0.01; m.scale.y = Math.max(0.01, k); } }; g.userData.blade(0); return g;
}
const pool = (color) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.4, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = f; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.y = 0.06; return m; };
const bin = (g) => { scene.remove(g); g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); };
const smooth = (k) => k * k * (3 - 2 * k), UP = new THREE.Vector3(0, 1, 0);

sceneBook(SCENE, (_, S) => {
  const C = KNIGHTING, Q = C.ring, A = { ...C.at, y: groundAt(C.at.x, C.at.z, 2) }, a = K.vael || (K.vael = body(VAEL_FIGHTS, 0, 1, Math.PI));
  const twelve = [], his = loneSaber(VAEL_FIGHTS.blade, 1), glow = LAMPS_OUT.face, light1 = new THREE.PointLight(glow.color, 0, glow.reach, 1.6), at = (x, y, z) => S.at(x, y, z, new THREE.Vector3()), hand = new THREE.Vector3(), tip = new THREE.Vector3(), dir = new THREE.Vector3();
  let st = 'dim', ringAt = -1, side = 0, over = 0, blade = 0, sal = 0, outAt = -1, lit = 0;
  return {
    D: C.scene, A, ready: true,
    begin(){
      K.want = LAMPS_OUT.scene; K.R.rem = []; dropStones(); drop(K.her); K.her = null; K.went = true; light(a, false, true); a.y = 0; a.mv.set(0, 0, 0); a.group.position.copy(at(0, 0, -0.1)); a.group.rotation.y = a.face = A.yaw; a.S.state.kneel = null;
      if (G.hero === 'jedi' && S.mine) player.blockHeld = false; his.visible = false; light1.position.copy(at(...glow.at)); scene.add(his, light1);
      for (let i = 0; i < Q.n; i++){ const g = loneSaber(Q.colors[i % Q.colors.length], i), p = pool(Q.colors[i % Q.colors.length]); g.visible = false; scene.add(g, p); twelve.push({ g, p, a: (i + 0.5) / Q.n * Math.PI * 2, k: 0, on: false }); }
    },
    act(what, late){
      const loud = late < 0.6;
      if (what === 'ring'){ st = 'ring'; ringAt = S.t - late; if (loud) event('whirl', eyes(a.group.position, 1.4), { k: 0.4 }); }
      if (what === 'kneel'){ st = 'kneel'; if (loud) SFX.whoosh(playerPos()); }
      if (what === 'right'){ st = 'right'; side = 1; his.visible = true; if (loud) SFX.ignite('soresu', a.group.position); }
      if (what === 'left'){ st = 'left'; side = -1; }
      if (what === 'lift'){ st = 'lift'; if (loud) SFX.retract('soresu', a.group.position); }
      if (what === 'rise'){ st = 'rise'; his.visible = false; if (loud) sfx(392, 1.6, 'sine', 0.035, 587); }
      if (what === 'salute'){ st = 'salute'; if (loud){ sfx(196, 1.8, 'sine', 0.04, 294); sfx(294, 1.8, 'sine', 0.03, 440); } }
      if (what === 'out'){ st = 'out'; outAt = S.t - late; }
    },
    step(dt){
      const me = eyes(playerPos(), st === 'kneel' || side && st !== 'rise' && st !== 'salute' && st !== 'out' ? 1.45 : 2.1), P = a.S.state, down = st === 'kneel' || st === 'right' || st === 'left' || st === 'lift', q = S.doer && S.doer.group ? S.doer.group.position : playerPos();
      // the twelve: off the benches to their places round the mat, then lit one after another, and out the same way
      const u = ringAt < 0 ? 0 : clamp((S.t - ringAt) / Q.fly, 0, 1), e = smooth(u); sal += ((st === 'salute' ? 1 : 0) - sal) * Math.min(1, dt * 3); let n = 0;
      twelve.forEach((s, i) => {
        if (ringAt < 0) return; const x = Math.sin(s.a) * Q.r, z = Math.cos(s.a) * Q.r + 0.5, w = S.at(x, 0, z, hand), fx = Q.from[0] * (w.x >= 0 ? 1 : -1), g = s.g; g.visible = true;
        g.position.set(fx + (w.x - fx) * e, Q.from[1] + (Q.y - Q.from[1]) * e + Math.sin(e * Math.PI) * (1.2 + (i % 3) * 0.5) + sal * 0.45 + Math.sin(S.t * 1.3 + i) * 0.025, w.z);
        g.rotation.set(0, i, (1 - e) * (1.5 + i % 4)); const on = S.t > ringAt + Q.fly + i * Q.each && !(outAt >= 0 && S.t > outAt + i * 0.2);
        if (on !== s.on){ s.on = on; if (lit++ % 2 === 0 || !on) SFX[on ? 'ignite' : 'retract']('niman', g.position); }
        s.k = clamp(s.k + (on ? dt / 0.25 : -dt / 0.3), 0, 1); g.userData.blade(s.k); s.p.position.set(g.position.x, 0.06, g.position.z); s.p.material.opacity = s.k * 0.34; n += s.k / Q.n;
      });
      for (const k in LAMPS_OUT.glow) MOOD[k] = LAMPS_OUT.mood[k] + (LAMPS_OUT.glow[k] - LAMPS_OUT.mood[k]) * n;
      light1.intensity = glow.I * n;
      // his own, over one shoulder and then the other: the blade lies flat, and goes over your head between them
      blade += (((st === 'right' || st === 'left') ? 1 : 0) - blade) * Math.min(1, dt * 7); over += (side - over) * Math.min(1, dt * 2.6); his.userData.blade(st === 'lift' || st === 'rise' ? Math.max(0, blade) : blade);
      const arc = (1 - over * over) * (st === 'left' ? 1 : st === 'right' ? 0.6 : 0), hold = side && st !== 'rise' && st !== 'salute' && st !== 'out';
      S.at(0.2 + over * 0.1, 1.6 + arc * 0.4, 0.42, hand); S.at(over * 0.3, 1.62 + (over < 0 ? 0.07 : 0) + arc * 0.6, 1.75, tip); dir.copy(tip).sub(hand).normalize();
      his.position.copy(hand).addScaledVector(dir, 0.13); his.quaternion.setFromUnitVectors(UP, dir);
      P.easy = true; P.touch = hold ? { at: hand.clone(), look: me, elbow: 0.5, lean: 0.06 } : st === 'ring' && u < 1 ? { at: at(0.55, 1.75, 0.35), left: at(-0.55, 1.75, 0.35), look: at(0, 1.6, 4), elbow: 0.6, lean: 0 } : { look: st === 'out' ? at(-4, 2, -10) : me };
      a.group.position.copy(at(0, 0, -0.1)); a.y = 0; a.face = A.yaw; pose(a, dt);
      // and you
      if (S.me && !S.slot){ const his2 = eyes(a.group.position, 2.05); if (down) player.kneel = { look: st === 'kneel' ? undefined : his2 }; else player.kneel = null; player.touch = down ? null : { look: st === 'ring' && u > 0.3 && u < 1 || st === 'salute' ? at(Math.sin(S.t * 0.7) * 3, 1.7, -4) : S.shot === 'gone' ? at(-9, 2, -29) : his2 }; }
      else if (S.me) player.touch = { look: V3(q.x, q.y + 1.6, q.z) };
    },
    end(){ K.want = 0; for (const s of twelve){ bin(s.g); bin(s.p); } bin(his); scene.remove(light1); a.S.state.touch = null; player.touch = null; },
  };
});
