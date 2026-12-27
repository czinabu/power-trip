// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEN MINUTES BEFORE MIDNIGHT (data/midnight.js has the words, the lenses and the numbers): the first objective of the ARC
// trooper's prologue, and a kind of its own, BROTHERS_KIND. The Marshal is still your brother, and he is with you:
//
//   GO      he leads the way to a tree with a droid nest on the other side of it, and waits if you fall behind
//   STACK   F: your hand on his shoulder (a scene in your hands, game/in-hand.js). He throws a popper, and you both go
//   FIGHT   the nest. Two of them, and he keeps score
//   FRONT   the third time you are the one in front. His hand on your shoulder, midnight, and what he does then
//   RUIN    out of the black: the General, the guns, and the two of your squad who are asking you what to do
//
// The host runs it. A guest's screen gets the scenes from him, and the squad, him with it, as it always does; all it does by
// itself is dress the foes (they are droids until midnight, and the company after it: enemies/look.js).

import * as THREE from 'three';
import { G, player, enemies } from '../state.js';
import { V3, clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { allies, noteGuests, handWalk } from '../allies/squad.js';
import { heroDeflect } from '../allies/hero-ally.js';
import { bringMate, standMate, sendOff, mate } from '../allies/company.js';
import { fireBolt } from '../enemies/bolts.js';
import { setFoeLook, foeLook } from '../enemies/look.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { fadeTo } from '../world/doorway.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { strikeFx } from '../fx/strikes.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, commsBusy, dropComms } from './story.js';
import { shoulderOf, reachFor, youReach } from './shoulder.js';
import { visor } from './bodies.js';
import { MIDNIGHT as D, BROTHER_FIGHTS, DROIDS, BRO } from '../data/midnight.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff, spawn(){}, vip: () => null };
export function bindMidnight(api){ API = { ...API, ...api }; }
const TAG = 'midnight', VANT = 'SGT. VANT', BRISK = 'BRISK', RED = 0xff3a2a, BLUE = 0x5ab8ff;
const FRESH = () => ({ st: 'off', k: 0, t: 0, nag: 0, guards: [], sent: false, mark: null, A: null, K: null, sides: [] });
let N = FRESH();
export const midnightState = () => N;
const him = () => mate(BRO), lines = (L, o) => comms(L, { brisk: true, tag: TAG, ...o });
const go = (st) => { N.st = st; N.t = 0; N.nag = 0; };
// a stack's own frame: whoever is in front at 0, 0, and what they are looking at down -z
const frameOf = ([x, z], [tx, tz]) => ({ x, y: groundAt(x, z, 3), z, yaw: Math.atan2(x - tx, z - tz) });
const spotIn = (A, [x, z]) => { const p = inFrame(A, x, 0, z); return [p.x, p.z]; };
const facing = (A) => A.yaw + Math.PI;

export const BROTHERS_KIND = {
  get cue(){ return N.st === 'fight' ? 'battle' : 'calm'; },
  music: () => ({ urgency: N.st === 'fight' ? 0.4 : 0, danger: false, focus: N.st !== 'fight' }),
  begin(o, s){
    clearMidnight(); N = FRESH(); N.A = o.stacks.map(q => frameOf(q.at, q.nest)); N.K = frameOf(o.ruin, o.stacks[2].at);
    const p = playerPos(), f = N.A[0], d = Math.hypot(f.x - p.x, f.z - p.z) || 1;
    bringMate(BROTHER_FIGHTS, p.x + (f.x - p.x) / d * 3.2, p.z + (f.z - p.z) / d * 3.2, Math.atan2(p.x - f.x, p.z - f.z));
    post(); nest(o); lines(D.open); go('open');
  },
  update(o, s, dt){
    if (N.st === 'over') return true;
    N.t += dt; const a = him(), A = N.A[N.k]; if (a) a.hp = a.maxHp;
    if (N.st === 'scene'){ if (!inHand() && N.t > 0.5) next(o); return false; }
    if (!a && N.st !== 'fight') { bringMate(BROTHER_FIGHTS, ...spotIn(A, [1.5, 3]), facing(A)); return false; }
    hud(N.st === 'open' ? 'go' : N.st);
    if (N.mark){ pulseMarker(N.mark, dt, G.gt); N.mark.visible = N.st !== 'fight' && N.st !== 'said'; }
    if (STATES[N.st]) STATES[N.st](o, dt, a, A);
    return false;
  },
};
const hud = (k) => setObjectiveHud({ kicker: API.kick(), title: 'TEN MINUTES TO MIDNIGHT', status: D.clock[N.k] + ' · ' + (D.status[k] || D.status.go), frac: null });
const STATES = {
  // he has his say to you, and is off
  open(o, dt, a, A){ if (N.t > 1.6) lead(a, A, o); },
  // on his way to the tree, or waiting for you to catch up
  go(o, dt, a, A){
    if (stirred()) return early(o);
    const front = N.k === 2, h = nearYou(A, front ? [0, 0] : [0, D.behind]); if (!N.there || h > D.near) return nag(h);
    go(front ? 'front' : 'stack');
  },
  stack(o, dt, a, A){ if (stirred()) return early(o); at(A, [0, D.behind], 'shoulder', () => play(N.k ? 'second' : 'first')); },
  front(o, dt, a, A){ at(A, [0, 0], 'takefront', () => play('midnight')); },
  // the nest
  fight(o, dt){
    const up = N.guards.filter(e => !e.dead && enemies.includes(e)).length, q = o.stacks[N.k];
    if (up <= 2 && !N.sent && q.more){ N.sent = true; const [x, z] = spotIn(N.A[N.k], [0, -(D.behind + Math.hypot(q.nest[0] - q.at[0], q.nest[1] - q.at[1]) + 6)]); send(q.more, x, z, false); return; }
    if (up || N.t < 1) return;
    lines(D.after[N.k]); N.k++; const a = him(); go('said'); if (a) lead(a, N.A[N.k], o, true);
  },
  // walking on while the two of you talk
  said(o){ if (N.t > 0.6){ nest(o); go('go'); } },
};
const nearYou = (A, at) => { const [x, z] = spotIn(A, at), h = nearHero(x, z).pos; return Math.hypot(h.x - x, h.z - z); };
function at(A, spot, what, then){
  const [x, z] = spotIn(A, spot), id = 'stack' + N.k; if (nearYou(A, spot) > D.near + 0.8) return go('go');
  offerWork({ id, x, z, r: D.near + 0.4, kind: 'call', what }); if (takeCall(id)){ dropComms(TAG); then(); }
}
function nag(far){ if (N.t < D.slow * (N.nag + 1) || far < 8 || commsBusy()) return; lines([{ who: BRO, say: D.slowSay[N.nag++ % D.slowSay.length] }]); }
// he goes ahead to his place at stack N.k: in front, or, the last time, behind you
function lead(a, A, o, quiet){
  const front = N.k === 2, [x, z] = spotIn(A, front ? D.midnight.him : [0, 0]), face = facing(A); N.there = false; a.idle = false;
  a.hand = (a, dt) => {
    const g = a.group, p = g.position, d = Math.hypot(x - p.x, z - p.z), h = nearHero(p.x, p.z).pos, far = Math.hypot(h.x - p.x, h.z - p.z);
    if (d < 0.25 || N.there){ N.there = true; turn(g, face, dt); return { face: g.rotation.y, still: true }; }
    const f = nearHero(x, z).pos;   // (one of you ahead of him already is enough: he doesn't stand about for the other)
    if (far > D.lead && Math.hypot(f.x - x, f.z - z) > d){ turn(g, Math.atan2(h.x - p.x, h.z - p.z), dt); return { face: g.rotation.y, still: true }; }
    handWalk(a, x, z, D.walk * (far < 3.5 ? 1.15 : 1), dt); return { still: false };
  };
  if (N.mark) API.unmark(N.mark); const [mx, mz] = spotIn(A, front ? [0, 0] : [0, D.behind]); N.mark = API.mark(makeBeacon(mx, mz, A.y, API.color(), 0.9));
  if (!quiet) go('go');
}
const turn = (g, want, dt, rate = 6) => { const d = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * rate); return Math.abs(d); };

/* ---------- the nests ---------- */
function nest(o){
  const q = o.stacks[N.k]; N.guards = []; N.sent = false; if (!q || !q.guards) return;
  send(q.guards, q.nest[0], q.nest[1], true);
}
function send(group, x, z, asleep){
  let i = 0, n = 0; for (const t in group) n += group[t];
  for (const t in group) for (let k = 0; k < group[t]; k++, i++){
    const a = i / n * Math.PI * 2 + 0.6, r = n > 1 ? 2.6 : 0, e = API.spawn(t, x + Math.sin(a) * r, z + Math.cos(a) * r); if (!e) continue;
    N.guards.push(e); if (!asleep) continue;
    const p = e.group.position; e.state = 'chase'; e.st = 0; e.group.rotation.y = a;
    e.patrol = { pts: i % 3 === 1 ? [[p.x, p.z], [p.x + Math.cos(a) * 3, p.z - Math.sin(a) * 3]] : [[p.x, p.z]], k: 0, dir: 1, wait: 0, pause: 2.2, spd: 1.1, face: i % 3 === 1 ? null : a, sweep: 0.7, period: 5 + i, look: null, alert: false };
  }
}
const stirred = () => N.guards.some(e => e.dead || e.patrol && (e.patrol.alert || e.hp < e.maxHp));
const rouse = (secs) => { for (const e of N.guards) if (!e.dead){ if (e.patrol) e.patrol.alert = true; if (secs){ e.state = 'stagger'; e.st = secs * (0.8 + Math.random() * 0.3); e.stumble = 0; } } };
function early(o){ dropComms(TAG); lines([{ who: BRO, say: D.early }], { front: true }); rouse(0); fight(); }
function fight(){ const a = him(); if (a) a.hand = null; go('fight'); }

/* ---------- the scenes ---------- */
function play(id){ go('scene'); if (N.mark) N.mark.visible = false; N.scene = id; if (!playInHand(id, null)) next(); }
// what comes after the one that has just been played
function next(o){
  const id = N.scene; N.scene = null;
  if (id === 'first' || id === 'second'){ rouse(D.stun); return fight(); }
  if (id === 'midnight'){ gone(); go('scene'); N.scene = 'ruin'; if (!playInHand('ruin', null)) next(o); return; }
  fadeTo(0, 0.6); free(); go('over');
}
const gone = () => { sendOff(BRO); if (N.mark){ API.unmark(N.mark); N.mark = null; } };
// the other two are with the General until it happens
const SIDES = [[VANT, 'vant'], [BRISK, 'brisk']], sides = () => SIDES.map(([n, k]) => { const a = allies.find(q => q.def.name === n && !q.net); return a && { a, at: D.ruin[k] }; }).filter(Boolean);
function post(){ for (const { a, at: [x, z, yaw] } of sides()){ const f = N.K.yaw + yaw; standMate(a, ...spotIn(N.K, [x, z]), f); a.hand = (a, dt) => { a.hp = a.maxHp; turn(a.group, a.wantFace ?? f, dt, 5); return { face: a.group.rotation.y, aim: a.wantAim || null, still: true }; }; N.sides.push(a); } }
function free(){ for (const a of N.sides){ a.hand = null; a.wantFace = a.wantAim = null; } N.sides = []; }

const hand = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt);
const popGeo = new THREE.SphereGeometry(0.075, 10, 8), popMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false });
for (const id of ['first', 'second']) sceneBook(id, () => {
  const o = N.def, k = id === 'first' ? 0 : 1, q = o && o.stacks[k], a = him(); if (!q || !a) return null;
  const A = frameOf(q.at, q.nest), far = Math.hypot(q.nest[0] - q.at[0], q.nest[1] - q.at[1]); let S = null, mine = 0, arm = 0, st = '', ball = null, thrown = 0;
  return {
    D: D[id], A, ready: true, over: () => !him(),
    act(what, late){
      if (what === 'hand'){ mine = 1; if (late < 0.4) SFX.knock && SFX.knock(playerPos(), 'armor', 0.3); }
      if (what === 'arm') st = 'arm';
      if (what === 'throw'){ st = 'throw'; if (late < 0.4){ ball = new THREE.Mesh(popGeo, popMat); scene.add(ball); SFX.whoosh(a.group.position); } }
    },
    step(dt){
      const g = a.group; if (player.hp > 0 && mine) youReach(null, { left: shoulderOf(g, 1, hand).clone(), lean: 0.03, elbow: 0.2 });
      arm = ease(arm, st === 'arm' ? 1 : st === 'throw' ? Math.max(0, 1 - thrown * 1.4) : 0, dt, 3.2, 6);
      if (st === 'throw') thrown += dt;
      const f = clamp(thrown / 0.16, 0, 1); inFrame(A, 0.5 - 0.2 * f, 1.95 + 0.35 * f, 0.42 - 1.1 * f, _p); reachFor(g, -1, _p, arm);
      if (ball){ const u = clamp((thrown - 0.1) / 0.65, 0, 1); inFrame(A, 0.3 * (1 - u), 2.3 + 3.2 * u * (1 - u) - 2.1 * u, -0.7 - (far - 0.7) * u, ball.position); }
    },
    end(played){ player.touch = null; reachFor(a.group, -1, null, 0); if (ball) scene.remove(ball); if (played) strikeFx({ k: 'ion', x: q.nest[0], y: groundAt(q.nest[0], q.nest[1], 2), z: q.nest[1], r: D.popR }); },
  };
});

const crack = (from, to, color, friendly) => { const d = _q.subVectors(to, from), len = d.length(), b = fireBolt(from.clone(), d.clone().normalize(), 46, 0, friendly, true); b.life = len / 46; b.mesh.material.color.setHex(color); return b; };
sceneBook('midnight', (_, S) => {
  const o = N.def, a = him(), q = o && o.stacks[2]; if (!q || !a) return null;
  const C = D.midnight, A = frameOf(q.at, q.nest), host = !S.follows; let hk = 0, want = 0, red = 0, turnTo = 0, st = 'back', beat = 0, squeeze = 0, leg = 0;
  const K = frameOf(o.ruin, q.at);
  if (host){ N.mark && (N.mark.visible = false); standMate(a, ...spotIn(A, C.him), facing(A)); }
  return {
    D: C, A, ready: true, over: () => !him() && st !== 'gone',
    act(what, late){
      const now = late < 0.4, me = S.mine;
      if (what === 'hand'){ want = 1; if (now) SFX.knock(playerPos(), 'armor', 0.35); }
      if (what === 'word' && now) hush(0);
      if (what === 'order'){ if (now){ hush(5, 0.02, true); sfx(1900, 0.16, 'square', 0.035, 900, 'ui'); sfx(160, 0.5, 'sawtooth', 0.03, 120, 'ui'); } setObjectiveHud({ kicker: API.kick(), title: 'TEN MINUTES TO MIDNIGHT', status: D.clock[3], frac: null }); }
      if (what === 'close'){ st = 'grip'; squeeze = 1; if (now){ sfx(320, 0.35, 'sawtooth', 0.02, 170, 'ui'); G.shake = Math.max(G.shake, 0.12); } }
      if (what === 'turn'){ want = 0; st = 'face'; if (S.me) S.stand(S.slot ? C.party[S.slot - 1][0] : 0, null, S.slot ? C.party[S.slot - 1][2] : 0, 0); }
      if (what === 'name'){ turnTo = 1; if (now) sfx(110, 1.1, 'sine', 0.05, 70, 'ui'); }
      if (what === 'past') st = 'past';
      if (what === 'raise') st = 'raise';
      if (what === 'fire'){ if (now){ const from = gun(a.group), to = V3(K.x, K.y + 1.4, K.z); SFX.squadShot(from, 'rifle'); burst(from, RED, 8, 5, 2, 0.5); crack(from, to, RED, false); G.shake = Math.max(G.shake, 0.35); } }
      if (what === 'black'){ st = 'gone'; fadeTo(1, 0); player.touch = null; if (now){ let t = 0; for (let i = 0; i < 9; i++) setTimeout(() => SFX.squadShot(V3(K.x, 1.4, K.z), i % 3 ? 'rifle' : 'heavy'), (t += 70 + Math.random() * 130)); } if (host) gone(); }
    },
    step(dt){
      if (st === 'gone') return; const g = a.group, y = g.rotation.y;
      red = ease(red, turnTo, dt, 1.4); visor(g, red);   // (blue, the way it is that night, until it isn't)
      if (host){ a.idle = false;
        a.hand = (a, h) => { if (st === 'past' || st === 'raise'){ const [x, z] = spotIn(A, C.past[leg]), d = handWalk(a, x, z, 1.9, h, true); if (d > 0.12) return { still: false }; if (leg < C.past.length - 1){ leg++; return { still: false }; } turn(a.group, Math.atan2(K.x - a.group.position.x, K.z - a.group.position.z), h, 5); }
          else turn(a.group, facing(A), h, 6);
          return { face: a.group.rotation.y, still: true, aim: st === 'raise' ? { x: K.x, y: K.y, z: K.z } : null }; }; }
      // his hand, on yours
      hk = ease(hk, want, dt, 2.6, 2.2); shoulderOf('you', 1, _p); if (squeeze > 0){ squeeze -= dt * 0.5; _p.y -= 0.02 + Math.random() * 0.006; } reachFor(g, -1, S.follows ? shoulderOf(S.doer.group || g, -1, _p) : _p, hk);
      if (st === 'grip' && (beat -= dt) <= 0){ beat = 0.86; sfx(58, 0.16, 'sine', 0.13, 40, 'ui'); sfx(52, 0.18, 'sine', 0.09, 36, 'ui'); }
      if ((st === 'past' || st === 'raise') && S.me){ const p = playerPos(); player.faceYaw = player.group.rotation.y = Math.atan2(g.position.x - p.x, g.position.z - p.z); }
    },
    end(){ player.touch = null; if (him()) reachFor(a.group, -1, null, 0); hush(0); },
  };
});
const gun = (g) => { const f = g.rotation.y; return V3(g.position.x + Math.sin(f) * 0.9, g.position.y + 1.6, g.position.z + Math.cos(f) * 0.9); };

sceneBook('ruin', (_, S) => {
  const o = N.def, v = API.vip(); if (!o) return null;
  const C = D.ruin, A = frameOf(o.ruin, o.stacks[2].at), host = !S.follows; let up = false, shotT = 0.1, near = [], stood = false;
  const three = host ? sides() : [];
  const face = (i, spot) => { const q = three[i]; if (!q) return; const p = q.a.group.position; inFrame(A, spot[0], 0, spot[1], _p); q.a.wantFace = Math.atan2(_p.x - p.x, _p.z - p.z); };
  const line = () => { for (const q of three){ q.a.wantFace = facing(A); q.a.wantAim = inFrame(A, 0, 0, -14).clone(); } };
  return {
    D: C, A, ready: true, armed: true,
    begin(){ fadeTo(1, 0); G.calm = true; if (v){ v.g.visible = true; v.g.position.set(A.x, A.y, A.z); v.face = facing(A); } for (const q of three) standMate(q.a, ...spotIn(A, q.at.slice(0, 2)), A.yaw + q.at[2]); },
    act(what, late){
      if (what === 'light'){ up = true; fadeTo(0, 0.12, true); if (late < 0.4) SFX.ignite('makashi', V3(A.x, 1.4, A.z)); }
      if (what === 'vant') face(0, C.you.filter((_, i) => i !== 1).slice(0, 2));
      if (what === 'brisk') face(1, C.you.filter((_, i) => i !== 1).slice(0, 2));
      if (what === 'stand'){ stood = true; if (S.mine) S.stand(C.stand[0], null, C.stand[1], Math.PI); line(); three.forEach((q, i) => standMate(q.a, ...spotIn(A, C.line[i]), facing(A))); }
    },
    // the company's bolts, out of the dark, and the blade that meets them
    step(dt){
      if (!up) return; if (v) v.face = facing(A);
      if ((shotT -= dt) <= 0){ shotT = 0.16 + Math.random() * (stood ? 0.5 : 0.34); inFrame(A, (Math.random() - 0.5) * 9, 1.4 + Math.random() * 0.5, -15 - Math.random() * 3, _p); inFrame(A, (Math.random() - 0.5) * 0.5, 1.2 + Math.random() * 0.6, -0.95, hand); const from = _p.clone(), to = hand.clone(); near.push({ t: crack(from, to, RED, false).life, from, to }); SFX.squadShot(from, 'rifle'); burst(from, RED, 3, 4, 2, 0.4); }
      for (const b of near) if ((b.t -= dt) <= 0){ b.done = true; if (v && v.guard) heroDeflect(v.guard, b.from); sparks(b.to, 0xdfe8ff, 8, 7, { life: 0.3, size: 0.26 }); SFX.saberHit(b.to, 0.5); const off = b.from.clone(); off.x += (Math.random() - 0.5) * 10; off.y += Math.random() * 5; crack(b.to, off, BLUE, true); }
      near = near.filter(b => !b.done);
    },
    end(){ if (up) return; fadeTo(0, 0.4, true); },
  };
});

/* ---------- every screen, every frame ----------
   def, i: the mission and its objective: whose uniform the foes come in is that objective's (`foes`), or the mission's own */
export function updateMidnight(def, i){
  const o = def.objectives[i]; N.def = o && o.kind === 'brothers' ? o : null;
  if (!def.objectives.some(q => q.kind === 'brothers')) return;
  noteGuests([BROTHER_FIGHTS]);
  const want = N.def ? DROIDS : def.foeLook || null; if (foeLook() !== want) setFoeLook(want);
}
export function clearMidnight(){
  if (N.st === 'off') return;
  clearSceneOf(); dropComms(TAG); free(); gone(); fadeTo(0, 0.2, true); const def = N.def; N = FRESH(); N.def = def;
}
const clearSceneOf = () => { if (['first', 'second', 'midnight', 'ruin'].includes(inHand())) clearInHand(); };
export function skipMidnight(){ clearMidnight(); }
export const midnightSpot = (o) => o.stacks[0].at;
export const midnightFrac = () => clamp(N.k / 3, 0, 1);
