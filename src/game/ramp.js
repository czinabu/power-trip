// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RUN FOR THE CAPTAIN (data/ramp.js has the words, the lenses and the numbers): the last objective of the Marshal's
// Garrison in the ARC trooper's story, and a kind of its own, RAMP_KIND.
//
//   KNEE    the duel ends with him down (game/mission.js escapeDuel hands it over here, in the breath between the two
//           objectives): a scene in your hands (game/in-hand.js), and by the end of it his gunship is on its way down
//   RUN     two of his have the Captain by the arms, and the ramp is open. The Captain tells you to stay where you are, and the
//           HUD says so too: STAND DOWN, and a marker where you stood when he said it
//   REACH   you ran on, and you have his hand  ·  STOOD   you didn't
//
// Every screen of a party draws the ship and the people on its ramp out of two clocks, which the host sends (story-wire);
// the scenes go out by themselves, and only the host decides, speaks and fires.

import * as THREE from 'three';
import { G, shared, player, solids, enemies } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { net } from '../net/session.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { fireBolt } from '../enemies/bolts.js';
import { PURGE } from '../data/factions.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, solidsChanged } from '../world/collision.js';
import { buildGunship } from '../world/arenas/outpost.js';
import { dropLive } from '../world/camblock.js';
import { dispose } from './twists/kit.js';
import { burst } from '../fx/particles.js';
import { puff, sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { engine } from '../audio/sky.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, dropComms } from './story.js';
import { roomAt } from './clearing.js';
import { shoulderOf, reachFor, youReach } from './shoulder.js';
import { castBody, stepBody, dropBody, visor, unarm, VISOR, squadAt, letGo } from './bodies.js';
import { tell, onTold } from './story-wire.js';
import { RAMP as D } from '../data/ramp.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff };
export function bindRamp(api){ API = { ...API, ...api }; }
const TAG = 'ramp', RED = 0xff3a2a, B = 1.15, L = 4.2, SLOPE = 0.36, LONG = 3.2;   // (B, L, SLOPE, LONG: the gunship's own ramp, world/arenas/outpost.js: its hinge's height and how far back, how steep, how long)
const FRESH = () => ({ st: 'off', t: 0, sc: -1, lc: -1, up: 0, S: null, C: null, gang: [], M: null, told: null, away: 0, best: 99, said: {}, mark: null, gunT: 1, def: null, tellT: 0, at: null });
let N = FRESH();
export const rampState = () => N;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, r2 = (n) => Math.round(n * 100) / 100, lines = (q, o) => comms(q, { now: true, brisk: true, tag: TAG, ...o });
const go = (st) => { N.st = st; N.t = 0; share(); };
const share = () => tell('ramp', { s: N.st, t: r2(N.t), c: r2(N.sc), l: r2(N.lc), u: r2(N.up) });
const shipAt = () => N.def && N.def.at, footZ = () => shipAt()[1] + L + LONG * Math.cos(SLOPE);
const once = (k) => N.said[k] ? false : (N.said[k] = true);

/* ---------- it begins: he is down ---------- */
// true if it has taken it from here (the caller has its own way out for him)
export function rampStart(def, p){
  clearRamp(); N.def = def; const y = groundAt(p.x, p.z, p.y + 1), [mx, mz] = def.mark, near = Math.abs(p.x) < 4 && Math.abs(p.z - mz) < 4 && roomAt(p.x, y, p.z, 1.8);
  const [x, z] = near ? [p.x, p.z] : [mx, mz], [tx, tz] = shipAt();
  N.st = 'knee'; sweep();
  if (playInHand('knee', [r2(x), r2(z), r2(Math.atan2(x - tx, z - tz))])) return true;
  N.st = 'off'; return false;
}
// his company falls back to the ship
function sweep(){ for (const e of [...enemies]){ if (!e.dead && e.group) burst(V3(e.group.position.x, 1.2, e.group.position.z), 0x40444c, 12, 4, 3, 0.9); removeEnemy(e); } enemies.length = 0; G.spawnQueue.length = 0; }

export const RAMP_KIND = {
  cue: 'chase',
  music: () => ({ urgency: 0.8, danger: false, focus: true }),
  begin(o, s){ N.def = o; if (N.st === 'off') N.sc = 0.01; if (N.st !== 'knee') run(); },   // (a retry: he is already on his way to it)
  update(o, s, dt){
    if (N.st === 'over') return true;
    if (N.st === 'knee'){ if (inHand() !== 'knee') run(); return false; }
    if (N.st === 'reach' || N.st === 'stood'){ if (!inHand() && N.t > 0.5) go('over'); return false; }
    const [fx] = shipAt(), fz = footZ(), h = nearHero(fx, fz), d = Math.hypot(h.pos.x - fx, h.pos.z - fz);
    talk(d); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    if (d < N.best - 0.4){ N.best = d; N.away = 0; } else if (N.told) N.away += dt;
    if (d < D.reach + 1.4 && climbed() > 0.9){ offerWork({ id: 'ramp', x: fx, z: fz + 0.5, r: D.reach, kind: 'call', what: 'hishand' }); if (takeCall('ramp')) return end('onramp', null); }
    if (d > 8 && N.told && (N.away > D.sit || N.t > D.max)) end('stood', [r2(h.pos.x), r2(h.pos.z), r2(Math.atan2(h.pos.x - fx, h.pos.z - fz + L))]);
    return false;
  },
};
function run(){
  go('run'); if (N.sc < 0) N.sc = 0.01; const [x] = shipAt(); if (N.mark) API.unmark(N.mark);
  N.mark = API.mark(makeBeacon(x, footZ() + 0.8, 0, API.color(), 1.6)); lines(D.say.run);
}
function end(id, arg){
  dropComms(TAG); if (N.mark){ API.unmark(N.mark); N.mark = null; } go(id === 'stood' ? 'stood' : 'reach'); setObjectiveHud(null);
  if (!playInHand(id, arg)){ N.lc = Math.max(N.lc, 0); go('over'); }
  return false;
}
// what the HUD says, and what is said over it. From the moment he gives the order it is his order that is up there
function talk(d){
  const H = D.hud, hud = (title, status) => setObjectiveHud({ kicker: API.kick(), title, as: title, status, frac: null, warn: true });
  if (!N.told){ hud(H.run, H.status + ' · ' + Math.round(d) + ' M');
    if (N.t < D.order || d < 6) return;
    const p = nearHero(shipAt()[0], footZ()).pos; N.told = [p.x, p.z]; N.best = d; N.away = 0; lines(D.say.order); sfx(980, 0.12, 'square', 0.04, 700, 'ui'); sfx(620, 0.2, 'square', 0.04, 480, 'ui');
    if (N.mark) API.unmark(N.mark); N.mark = API.mark(makeBeacon(p.x, p.z, groundAt(p.x, p.z, p.y + 1), API.color(), D.ring));
    return;
  }
  const h = nearHero(shipAt()[0], footZ()).pos, off = Math.hypot(h.x - N.told[0], h.z - N.told[1]);
  if (off > D.ring + 1 && once('moved')) lines(D.say.moved, { now: false });
  if (d < 14 && once('near')){ if (N.mark) API.unmark(N.mark); N.mark = API.mark(makeBeacon(shipAt()[0], footZ() + 0.8, 0, API.color(), 1.6)); lines(D.say.near, { now: false }); }
  if (N.said.near) hud(H.near, Math.round(d) + ' M'); else hud(H.order, off > D.ring ? H.back + ' · ' + Math.round(off) + ' M' : H.stay);
}

/* ---------- the ship, on every screen: in over your heads, and down with its tail to the gate ----------
   sc: s since it came over the ridge · lc: s since it left (or below 0) · up: m it has already lifted with you on the end of his arm */
function ship(dt){
  if (!N.def || N.sc < 0){ dropShip(); return; }
  if (!N.S) callShip(); const S = N.S, g = S.group, [x, z] = shipAt(), Q = D.ship, u = clamp(N.sc / Q.come, 0, 1), far = (1 - u) ** 3, down = u >= 1;
  S.glow.color.setHex(N.sc % 0.2 < 0.1 ? 0xffb070 : 0xff8a40);
  if (N.lc < 0){
    g.position.set(x + Math.sin(u * 2.2) * far * 8, Q.high * far ** 1.2 + N.up, z + Q.away * far); g.rotation.set(0.2 * Math.sin(Math.min(1, far * 1.4) * Math.PI), Math.PI, Math.sin(u * 5) * far * 0.3 + (N.up ? Math.sin(N.sc * 2.3) * 0.02 : 0));
    S.ramp.rotation.x = 1.3 - (1.3 + SLOPE) * smooth((N.sc - Q.come * 0.75) / (Q.come * 0.3));
    if (!down && g.position.y < 9 || N.up > 0) dust(x, z, dt, N.up ? 18 : 40);
    solid(down && !N.up); if (down && once('down')){ SFX.boom(V3(x, 0.5, z), 0.6); G.shake = Math.max(G.shake, 0.3); }
  } else {
    solid(false); const t = N.lc, v = Q.lift * t; g.position.set(x, N.up + (v < Q.top ? v * t / 2 : Q.top * (t - Q.top / Q.lift / 2)), z - Q.go * Math.max(0, t - 0.7) ** 2 / 2);
    g.rotation.set(-0.16 * smooth(t / 1.4), Math.PI, Math.sin(t * 2) * 0.03); S.ramp.rotation.x = -SLOPE + (1.3 + SLOPE) * smooth((t - 0.5) / 1.6); if (t < 1.4) dust(x, z, dt, 40);
    if (t > Q.over){ dropShip(); N.sc = -1; dropCast(); if (N.st === 'gone') N.st = 'off'; }
  }
}
function dust(x, z, dt, n){ G.shake = Math.max(G.shake, 0.1); if (Math.random() < dt * n){ const a = rand(0, Math.PI * 2); puff(V3(x + Math.cos(a) * 5, 0.4, z + Math.sin(a) * 6), 0x9a949a, rand(1.4, 2.4), 0.8, V3(Math.cos(a) * 9, 1, Math.sin(a) * 9)); } }
function callShip(){
  const n0 = solids.length, [x, z] = shipAt(), look = N.look || D.ship, S = buildGunship(x, z, look); solids.length = n0; solidsChanged();   // (nothing to bump into until it is down)
  if (S.group.parent) S.group.parent.remove(S.group); scene.add(engine(S.group, 'gunship', { size: 1.2, bus: 'sfx' })); S.group.rotation.y = Math.PI; S.hatch.material.color.setHex(look.door);
  for (const s of S.solids) s.z = 2 * z - s.z; N.S = S; N.solid = false;
}
function solid(on){
  if (!N.S || N.solid === on) return; N.solid = on;
  if (on) solids.push(...N.S.solids); else for (const s of N.S.solids){ const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); }
  solidsChanged();
}
function dropShip(){ if (!N.S) return; solid(false); dropLive(N.S.group); scene.remove(N.S.group); dispose(N.S.group); N.S = null; }
// a point on its ramp: d m down it from the hinge, x across it, y above it, wherever the ship is
const onRamp = (d, x, y, to) => N.S.group.localToWorld(to.set(-x, B - Math.max(0, d) * Math.sin(SLOPE) + y, -L - d * Math.cos(SLOPE)));

/* ---------- the people on it ---------- */
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _r = new THREE.Vector3(), GANG = { ...PURGE.blaster, ranged: true };
// how far they have got him: 0 at the start, 1 at the foot of the ramp, 2 where they stop
function climbed(){
  if (N.st === 'knee' || N.st === 'off') return 0; if (N.st !== 'run') return 2;
  const [x0, z0] = N.def.held, Q = D.drag, a = Math.hypot(shipAt()[0] - x0, footZ() - z0) / Q.pace, t = N.t - Q.wait - Math.max(0, D.ship.come - N.sc0); return clamp(t / a, 0, 1) + clamp((t - a) / ((LONG - Q.at) / Q.up), 0, 1);
}
function people(dt){
  if (!N.S || N.st === 'off' || visit()){ dropCast(); return; }
  const Q = D.drag, k = climbed(), [x0, z0] = N.def.held, [sx] = shipAt(), fz = footZ(), on = N.sc > D.ship.come * 0.4 || N.st !== 'knee';
  if (!on) return;
  if (!N.C){ N.C = castBody('THE CAPTAIN', x0, z0, 0); if (!N.C) return; unarm(N.C); N.gang = [-1, 1].map(s => ({ s, F: castBody(GANG, x0 + s, z0, 0) })); N.M = castBody('THE MARSHAL', sx, fz - 2.6, 0); }
  // him: on his back foot all the way, facing where he came from
  const C = N.C.g, ramp = k > 1, d = LONG - (k - 1) * (LONG - Q.at), moving = k > 0 && k < 2, turn = clamp((k - 0.85) / 0.3, 0, 1);
  if (ramp) onRamp(d, 0, 0, _p); else _p.set(x0 + (sx - x0) * k, 0, z0 + (fz - z0) * k), _p.y = groundAt(_p.x, _p.z, 2);
  const inDoor = N.lc > 0 ? smooth((N.lc - 0.4) / 0.9) : 0; if (inDoor) onRamp(d - inDoor * (d + 0.4), 0, 0, _p);
  const way = Math.atan2(x0 - sx, z0 - fz), yaw = way * (1 - turn);   // (0: down the ramp, at you)
  C.position.copy(_p); C.rotation.y = yaw; const fight = Math.sin(N.sc * 7.3) * 0.05 * (moving ? 1 : 0.4), held = N.hang || 0;
  stepBody(N.C, dt, { still: true, dead: true, knees: moving ? 0 : 1, kneel: moving ? 0.25 : 1, lean: moving ? 0.5 + fight : -0.3 * held + fight, look: nearHero(C.position.x, C.position.z).pos, talk: N.C.talk });
  C.visible = !(N.lc > 1.35);
  // the two of them, an arm each, with their backs to you
  for (const { s, F } of N.gang){
    const g = F.g, back = 0.75, c = Math.cos(yaw), n = Math.sin(yaw); g.visible = C.visible;
    if (ramp || inDoor) onRamp(Math.max(-0.4, d - inDoor * (d + 0.4) - back), s * Q.gang, 0, _q); else _q.set(_p.x + s * Q.gang * c - n * back, _p.y, _p.z - s * Q.gang * n - c * back);
    g.position.copy(_q); g.rotation.y = yaw + (moving ? Math.PI : 0) + s * 0.12; stepBody(F, dt, { still: true, dead: false, face: g.rotation.y });
    shoulderOf(C, moving ? s : s, _r); _r.y -= 0.18; reachFor(g, moving ? s : -s, _r, s < 0 && held > 0.4 ? 1 - held : 1);
  }
  const M = N.M.g; M.visible = C.visible && N.st !== 'knee' && N.t > 1.2; onRamp(0.25 - inDoor * 1.3, 0, 0, M.position);   // (further in than they bring him)
  M.rotation.y = 0; stepBody(N.M, dt, { still: true, face: 0, look: nearHero(M.position.x, M.position.z).pos });
}
function dropCast(){ dropBody(N.C); dropBody(N.M); for (const q of N.gang) dropBody(q.F); N.C = N.M = null; N.gang = []; }
// its door gun, over your head and round your feet
function gun(dt){
  if (N.st !== 'run' || net.role === 'guest' || !N.S || N.sc < D.ship.come || (N.gunT -= dt) > 0) return;
  const Q = D.gun, h = nearHero(shipAt()[0], footZ()).pos, a = rand(0, Math.PI * 2), r = rand(...Q.off); N.gunT = rand(...Q.every);
  N.S.group.localToWorld(_p.set((Math.random() < 0.5 ? -1 : 1) * 2.7, 2.3, -3.4)); const to = V3(h.x + Math.cos(a) * r, 0.1, h.z + Math.sin(a) * r), from = _p.clone();
  if (Math.hypot(h.x - from.x, h.z - from.z) < 7) return; fireBolt(from, to.clone().sub(from).normalize(), 44, Q.dmg, false); SFX.squadShot(from, 'heavy'); burst(from, RED, 4, 4, 2, 0.4);
}

/* ---------- the scenes ---------- */
const ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt), a3 = (a) => ({ x: a[0], y: groundAt(a[0], a[1], 3), z: a[1], yaw: a[2] });
sceneBook('knee', (at, S) => {
  if (!at || !N.def) return null;
  const C = D.knee, A = a3(at), F = castBody('THE MARSHAL', A.x, A.z, A.yaw); if (!F) return null;
  let down = 1, k = 0, want = 0, his = 0, his1 = 0, col = 0, to = VISOR.red, colTo = 0, thrown = 0, st = 'down', gone = false, posted = []; const g = F.g, r = inFrame(A, 0.75, 0, 0.35).clone();
  unarm(F, true, { x: r.x, z: r.z, yaw: A.yaw + 1.1 });
  return {
    D: C, A, ready: true,
    begin(){
      if (!S.follows) posted = squadAt(A, C.squad, 0, 0, () => st !== 'gone');
    },
    act(what, late){
      const now = late < 0.4, p = g.position;
      if (what === 'down' && now) SFX.knock(p, 'armor', 0.5);
      if (what === 'hand'){ want = 1; if (now) SFX.knock(playerPos(), 'armor', 0.35); }
      if (what === 'blue'){ st = 'blue'; to = VISOR.blue; colTo = 1; his1 = 1; if (now){ hush(2.2, 0.3); sfx(420, 0.9, 'sine', 0.03, 520, 'ui'); } }
      if (what === 'red'){ st = 'red'; to = VISOR.red; colTo = 0; his1 = 0; col = 0; if (now){ hush(0); sfx(1900, 0.14, 'square', 0.03, 900, 'ui'); sfx(110, 0.8, 'sine', 0.05, 70, 'ui'); } }
      if (what === 'throw'){ st = 'up'; want = 0; his1 = 0; if (now){ SFX.impact(playerPos(), 0.7); G.shake = Math.max(G.shake, 0.4); sparks(inFrame(A, 0, 1.6, 0.6).clone(), 0xffd090, 8, 5); } if (S.mine) thrown = 0.001; }
      if (what === 'stood' && S.mine) S.stand(0, null, 2.1, Math.PI);
      if (what === 'ship') N.sc = Math.max(0.01, late);
      if (what === 'gone'){ st = 'gone'; if (!gone){ gone = true; if (now){ burst(V3(p.x, 1.0, p.z), 0x40444c, 34, 7, 3, 1.4); burst(V3(p.x, 1.4, p.z), 0xc9a040, 14, 8, 4, 0.7); SFX.whoosh(p); } g.visible = false; if (F.prop) F.prop.visible = false; } }
    },
    step(dt){
      down = ease(down, st === 'down' || st === 'blue' || st === 'red' ? 1 : 0, dt, 4, 3.4); col = ease(col, colTo, dt, 1.5, 4); visor(g, col, to);
      const me = playerPos(); stepBody(F, dt, { kneel: down, face: A.yaw, look: k > 0.2 || st !== 'down' ? { x: me.x, y: me.y + (down ? 0.5 : 0), z: me.z } : null, bow: st === 'down' ? 0.34 * (1 - k) : st === 'blue' ? 0.16 : 0 });
      // your hand on him, his coming up to it, and what he does with it
      k = ease(k, want, dt, 2.4, 8); shoulderOf(g, -1, _p); if (k > 0.02 && S.mine) youReach(null, { left: _q.copy(_p).setY(_p.y + 0.02).clone(), lean: 0.12, elbow: 0.25 }); else if (S.mine) player.touch = null;
      his = ease(his, his1, dt, 0.75, 6); _p.y += 0.07; reachFor(g, 1, _p, his * 0.9);
      if (thrown > 0 && thrown < 0.4){ thrown += dt; const p = playerPos(), z = 1.12 + 1.0 * Math.min(1, thrown / 0.32); inFrame(A, 0.12, 0, z, _q); p.x = _q.x; p.z = _q.z; }
    },
    end(){ player.touch = null; hush(0); dropBody(F); letGo(posted); },
    after(){ if (N.sc < 0) N.sc = 0.01; },
  };
});
const rampFrame = () => ({ x: shipAt()[0], y: 0, z: footZ(), yaw: 0 });
sceneBook('onramp', (_, S) => {
  if (!N.def || !N.C) return null; const C = D.onramp, A = rampFrame(), mid = new THREE.Vector3(); let k = 0, want = 0, st = '', posted = [];
  return {
    D: C, A, ready: true,
    begin(){ if (!S.follows) posted = squadAt(A, C.squad, 0, -4, () => st !== 'up' && st !== 'cut'); },
    act(what, late){
      const now = late < 0.4;
      if (what === 'grab'){ want = 1; if (now) SFX.knock(playerPos(), 'armor', 0.45); }
      if (what === 'climb'){ st = 'climb'; if (now) sfx(70, 2.6, 'sawtooth', 0.05, 130); }
      if (what === 'slip'){ st = 'slip'; N.up = Math.max(N.up, C.lift); if (now){ SFX.impact(playerPos(), 0.5); G.shake = Math.max(G.shake, 0.35); } want = 0; }
      if (what === 'up'){ st = 'up'; want = 0; N.lc = Math.max(N.lc, late, 0); if (S.mine) S.stand(0.12, null, 1.4, Math.PI); }
      if (what === 'ear' && now){ hush(4.5, 0.25); }
      if (what === 'cut'){ st = 'cut'; if (now){ sfx(2200, 0.05, 'square', 0.03, 200, 'ui'); sfx(90, 0.4, 'square', 0.02, 60, 'ui'); } }
    },
    step(dt){
      if (st === 'climb') N.up = Math.max(N.up, C.lift * S.fill); else if (st === '') N.up = 0.06 * Math.min(1, S.t); N.hang = k = ease(k, want, dt, 2.6, 5);
      if (N.C && N.S && N.lc < 0){
        shoulderOf(N.C.g, -1, _p); if (S.mine) shoulderOf('you', -1, _q); else inFrame(A, 0, 1.9, 0.4, _q); mid.lerpVectors(_p, _q, 0.52); mid.y -= 0.12 * (1 - S.fill * 0.6); if (st === 'climb') mid.x += Math.sin(S.t * 31) * 0.008;
        reachFor(N.C.g, -1, mid, k); if (S.mine && k > 0.03) youReach(null, { left: mid.clone(), lean: 0.14, elbow: 0.1 });
        N.C.talk = S.speaker === 'THE CAPTAIN';
      }
      if (!(k > 0.03) && S.mine) player.touch = null;
      if (S.me && (st === 'up' || st === 'cut') && N.S){ const p = playerPos(), q = N.S.group.position; player.faceYaw = player.group.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
    },
    end(){ player.touch = null; N.hang = 0; if (N.lc < 0) N.lc = 0; hush(0); letGo(posted); },
  };
});
sceneBook('stood', (at, S) => {
  if (!at || !N.def) return null; const C = D.stood, A = a3(at); let posted = [];
  return {
    D: C, A, ready: true,
    begin(){ if (!S.follows) posted = squadAt(A, C.squad, 0, -20, () => false); },
    act(what, late){
      const now = late < 0.4;
      if (what === 'leave' || what === 'ear') N.lc = Math.max(N.lc, what === 'ear' ? 2 : late, 0);
      if (what === 'ear' && now) hush(5.5, 0.25);
      if (what === 'cut' && now){ sfx(2200, 0.05, 'square', 0.03, 200, 'ui'); sfx(90, 0.4, 'square', 0.02, 60, 'ui'); }
    },
    end(){ if (N.lc < 0) N.lc = 0; hush(0); letGo(posted); },
  };
});

/* ---------- every screen, every frame ---------- */
export function updateRamp(def, i, dt, live, guest){
  const o = def.objectives[i], mine = o && o.kind === 'ramp' ? o : null; if (mine) N.def = mine;
  if (N.st === 'off' && !(guest && mine)) return;
  if (!mine && N.st !== 'over' && !visit()){ if (!def.objectives.some(q => q.kind === 'ramp')) return clearRamp(); }
  const was = N.sc; N.t += dt; if (N.st !== 'over' && !visit()) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);   // (whatever has been earned waits)
  if (N.sc >= 0) N.sc += dt; if (N.lc >= 0) N.lc += dt; if (N.st === 'run' && N.sc0 == null) N.sc0 = was < 0 ? 0 : was;
  if (N.st === 'visit' && N.lc < 0 && N.sc > D.ship.come + N.stay){ N.lc = 0; N.st = 'gone'; }
  N.down = N.sc > D.ship.come && N.lc < 0; ship(dt); people(dt); gun(dt);
  if (!guest && N.st !== 'off' && (N.tellT -= dt) <= 0){ N.tellT = 0.6; share(); }
}
onTold('ramp', (w) => {
  if (w.s === 'over' && N.st === 'off' || ['gone', 'visit'].includes(w.s)) return;   // (a ship that only comes or goes is every screen's own)
  if (w.s !== N.st){ N.st = w.s; N.t = w.t; if (w.s === 'run') N.sc0 = Math.max(0, w.c - w.t); } else if (Math.abs(N.t - w.t) > 0.5) N.t = w.t;
  if (Math.abs(N.sc - w.c) > 0.5) N.sc = w.c; if ((N.lc < 0) !== (w.l < 0) && !inHand() || Math.abs(N.lc - w.l) > 1.2) N.lc = w.l;
});
// the same ship, going up off somewhere else with nobody on its ramp (THE HUNT, once he has got away again: game/no-answer.js)
export function flyOff(at){ clearRamp(); N.def = { at, held: at }; N.sc = D.ship.come + 1; N.lc = 0; N.st = 'gone'; N.said.down = true; }
// ...or coming down with friends in it, for a few seconds (THE LAST ASSAULT: game/the-list.js)
// (look: somebody else's colours, and its foot: game/returns/ship.js)
export function flyIn(at, stay, look){ clearRamp(); N.def = { at, held: at }; N.sc = 0.01; N.st = 'visit'; N.stay = stay; N.look = look || null; }
export const rampFoot = () => N.def && { x: shipAt()[0], z: footZ() };
const visit = () => N.st === 'gone' || N.st === 'visit';
export function clearRamp(){
  if (['knee', 'onramp', 'stood'].includes(inHand())) clearInHand();
  const def = N.def, off = N.st === 'off' && !N.S && !N.C;
  if (off){ Object.assign(N, FRESH(), { def }); return; }   // (a ship that has flown off leaves its clock behind, and the next one would never come down)
  dropComms(TAG); if (N.mark) API.unmark(N.mark); dropCast(); dropShip(); N = FRESH(); N.def = def;
}
export const skipRamp = clearRamp;
export const rampSpot = (o) => [o.at[0], o.at[1] + 8];
export const rampFrac = () => N.st === 'run' ? clamp(N.t / 12, 0, 0.8) : N.st === 'over' ? 1 : 0;
