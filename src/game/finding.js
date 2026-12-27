// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DAY YOU FOUND HIM: what the Mandalorian's prologue asks of a mission (data/missions-finding.js has the missions and
// lists the fields; the boy himself is game/rook.js).
//
//   KNOCK_KIND    an objective kind: somebody knocking on the inside of something. Hear it, follow it, open it
//   STROLL_KIND   an objective kind: a walk with Rook, from stop to stop, talking
//   any objective's   rook (where he is) · chat (what is said over comms as it goes) · watcher (somebody up on a height)
//   a mission's       folk (people who are only there, at something of their own: Skye and her engine)
//
// Everything seen runs on every screen, out of a few numbers the host sends (findingSnap): how far open the door is, how
// many times it has been knocked on, whether his line is cut, and Rook. Only the host counts the work, moves him and speaks.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { sparks, puff } from '../fx/ink.js';
import { S, sfx } from '../audio/sfx.js';
import { makeBeacon, pulseMarker, setObjectiveHud, heroIn, nearHero } from './objectives.js';
import { offerWork, takeWork, takeCall } from './handwork.js';
import { comms, dropComms, lineToCome } from './story.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { playScene, inCast } from './cutscene.js';
import { rook, rookAt, rookGo, rookThere, rookLeft, rookPose, rookWear, rookCheer, rookPoint, rookBang, knock, updateRook, rookSnap, rookSync, rookInScene, clearRook } from './rook.js';
import { bindWord, wordStart, wordDone, updateWord, wordSnap, wordSync, clearWord } from './word.js';
import { HAND } from '../data/handwork.js';
import { ROOK, KNOCK, HEIGHTS, ROOK_MOVE as MOVE } from '../data/rook.js';

// what the mission lends it (game/mission.js)
let API = { mark: (m) => m, kick: () => '', voice: () => '', color: () => 0xffffff };
export function bindFinding(api){ API = { ...API, ...api }; }

const FRESH = () => ({ i: -1, live: false, t: 0, run: null, said: new Set(), open: 0, swing: 0, n: 0, on: 'hull', at: [0, 0, 0], cut: 0, cutNow: false, line: null, W: null, folk: null, smokeT: 0, net: null, seen: -1 });
const F = FRESH();
export const findingState = () => F;
const TALK = 'stroll', CHAT = 'finding';
const said = (l) => typeof l === 'string' ? { who: API.voice(), say: l } : l;
const speak = (lines, tag, front = false) => { if (lines && lines.length) comms(lines.map(said), { brisk: true, tag, front }); };
const hud = (o, status, frac = null) => setObjectiveHud({ kicker: API.kick(), title: o.title, status, frac });
// a knock everybody hears (a guest is sent the count, and where it was)
function knockOn(on, x, y, z){ F.n++; F.on = on; F.at = [x, y, z]; knock(on, { x, y, z }); }

/* ---------- SOMEBODY IS KNOCKING ---------- */
export const KNOCK_KIND = {
  cue: 'calm',
  music: (o, s) => ({ urgency: 0, focus: s.heard, danger: false }),
  begin(o, s){ s.t = 0; s.next = KNOCK.first; s.sets = 0; s.heard = s.near = false; s.prog = 0; s.open = null; s.done = false; },
  update(o, s, dt){
    const [x, y, z] = o.door, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    s.t += dt;
    if (s.open != null){   // it's off its hinge: a breath, then the two of them
      s.open += dt; hud(o, 'IT\'S OPEN', 1);
      if (!s.asked && s.open > 0.55){
        s.asked = true;
        if (!playScene(o.scene, { mark: o.prize.at.slice(0, 2), key: 'film:' + o.scene, onDone(){ s.done = true; } })) s.after = 1.2;   // (no scene to be had: straight on)
      }
      if (s.after != null && (s.after -= dt) <= 0) s.done = true;
      return s.done;
    }
    // three of them, a rest, three more. Not over your own hands on the door
    if ((s.next -= dt) <= 0 && s.prog < o.time * 0.3){ s.next = KNOCK.every; s.sets++; knockOn('hull', x, y, z); if (s.sets === 1) s.wait = 1.4; }
    if (!s.heard){
      hud(o, 'LISTEN');
      if (s.sets && (s.wait -= dt) <= 0){ s.heard = true; s.mark = API.mark(makeBeacon(o.at[0], o.at[1], 0, API.color(), o.r / 0.9)); }
      return;
    }
    if (d < 5.5 && !s.near){ s.near = true; s.nearT = s.t; }
    const on = heroIn(o.at[0], o.at[1], o.r), id = 'knock';
    offerWork({ id, x: o.at[0], z: o.at[1], r: o.r, kind: 'beat', what: 'pry' });
    const w = takeWork(id);
    // (it gives on his "stand back", never before it: a quick pair of hands would open it over the words)
    const told = !s.near || s.t - s.nearT > 6 || (s.t - s.nearT > 0.3 && !lineToCome(CHAT));
    s.prog = clamp(s.prog + (on ? dt * HAND.idle : 0) + w, 0, told ? o.time : o.time * 0.92);
    F.open = 0.16 * s.prog / o.time;
    if (w > 0 || on && Math.random() < dt * 7){ sparks(V3(x - 0.3, 0.5 + Math.random() * 1.4, z - 0.9), 0xffc070, w > 0 ? 9 : 2, 6); if (w > 0) sfx(140, 0.16, 'sawtooth', 0.05, 90); }
    pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = !on;
    hud(o, on ? 'GET IT OPEN' : 'FOLLOW THE KNOCKING · ' + Math.round(d) + ' M', s.prog / o.time);
    if (s.prog < o.time) return;
    s.open = 0; F.open = 1; s.mark.visible = false;
    G.shake = Math.max(G.shake, 0.3); S.boom(V3(x, 1, z), 0.35); sparks(V3(x - 0.3, 1.1, z), 0xffc070, 22, 9);
  },
};

/* ---------- A WALK WITH HIM ----------
   s.st: 'go' (he's on his way, so are you) · 'meet' (you're there; so is he, in a moment) · 'act' (he is waiting for you to do
   something. Walk off, and you both move on) · 'told' (the two of you, told: game/word.js) */
export const STROLL_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, focus: true, danger: false }),
  begin(o, s){ s.k = 0; next(o, s); },
  update(o, s, dt){
    const P = o.stops[s.k], [x, z] = P.at, R = rook(), h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z), n = o.stops.length, r = P.r || MOVE.near;
    s.t += dt; const part = (k) => (s.k + k) / n;
    pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = s.st === 'go'; s.mark.visible = s.st !== 'told';
    if (s.st === 'go'){
      hud(o, P.status + (d > 4 ? ' · ' + Math.round(d) + ' M' : ''), part(0));
      // he's a little ahead of you, and never lets you get away from him
      if (R && R.end && !P.race){ const left = rookLeft(), far = Math.hypot(h.x - R.x, h.z - R.z); R.hold = far > MOVE.lead && left < d; R.end.pace = left > d + 1.5 ? 'run' : 'walk'; }
      if (d > r) return;
      s.won = rookLeft() > MOVE.beat; go(s, 'meet');
      speak(s.won ? P.won || P.lost : P.lost, TALK);
      if (R){ R.hold = false; if (R.end) R.end.pace = 'run'; }
      return;
    }
    if (s.st === 'meet'){
      hud(o, P.status, part(0.2));
      if (!rookThere() && s.t < 7) return;
      if (!rookThere() && R) rookAt(P.rook[0], P.rook[1], P.rook[2]);   // (stuck behind something: he's there)
      if (P.wear && R && !R.wear) rookWear(true);
      if (P.act.pose) rookPose(P.act.pose);
      speak(P.act.before, TALK); return void go(s, 'act');
    }
    if (s.st === 'act'){
      const id = 'act' + s.k; hud(o, P.act.status, part(0.4));
      if (R && R.hatT > 0 || s.t < 5 && lineToCome(TALK)) return;   // (he's still putting it on, or asking)
      offerWork({ id, x, z, r: r + 0.9, kind: 'call', what: P.act.what });
      if (takeCall(id)){ dropComms(TALK); wordStart(s.k, P.told); return void go(s, 'told'); }
      return left(s, h, dt) ? step(o, s) : undefined;
    }
    hud(o, P.act.status, part(0.7));   // (the two of you: game/word.js)
    if (wordDone()) return step(o, s);
  },
};
const go = (s, st) => { s.st = st; s.t = 0; s.gone = 0; };
// you've walked off on him
function left(s, h, dt){ const R = rook(); s.gone = R && Math.hypot(h.x - R.x, h.z - R.z) > MOVE.bored[1] ? (s.gone || 0) + dt : 0; return s.gone > MOVE.bored[0]; }
function step(o, s){
  dropComms(TALK); rookPose('stand');
  if (++s.k >= o.stops.length){ hud(o, '', 1); return true; }
  next(o, s);
}
function next(o, s){
  const P = o.stops[s.k]; go(s, 'go'); s.won = false;
  if (!s.mark) s.mark = API.mark(makeBeacon(P.at[0], P.at[1], 0, API.color(), 1.6)); else s.mark.position.set(P.at[0], 0, P.at[1]);
  speak(P.go, TALK);
  rookGo(P.rook[0], P.rook[1], { yaw: P.rook[2], pace: P.race ? 'run' : 'walk' });
}

/* ---------- what is said as it goes ---------- */
function chatter(o, s, dt){
  const run = s && s.phase === 'run';
  F.t += dt; if (run) F.run = (F.run || 0) + dt;
  const on = { begin: F.t > 0.3, heard: s && s.heard, near: s && s.near, run, lift: s && s.phase === 'lift' };
  if (o.watcher && (run || !o.take)){ const [x, z] = o.watcher.at, h = nearHero(x, z).pos; on.watched = Math.hypot(h.x - x, h.z - z) < (o.watcher.near || 26); }
  o.chat.forEach((c, i) => {
    if (F.said.has(i) || !(typeof c.when === 'number' ? (o.take ? F.run || 0 : F.t) >= c.when : on[c.when])) return;
    F.said.add(i); speak(c.lines, CHAT, c.when === 'lift');
  });
}

/* ---------- the wreck, on every screen ---------- */
const _v = new THREE.Vector3();
function wreck(dt){
  const W = shared.wreck; if (!W) return;
  const t = G.gt;
  W.flames.forEach((f, i) => { const u = f.userData, k = 1 + Math.sin(t * 9.1 + i * 2.3) * 0.13 + Math.sin(t * 15.7 + i) * 0.09; f.scale.set(1 + (1 - k) * 0.5, k, 1 + (1 - k) * 0.5); f.position.y = u.y + u.h * k * 0.46; f.rotation.y = t * 0.7 + i; });
  if (W.smoke.length && (F.smokeT -= dt) <= 0){   // (a dead engine by day, a whole ship by night)
    F.smokeT = W.night ? 0.16 : 0.5; const [x, y, z] = W.smoke[Math.floor(Math.random() * W.smoke.length)], p = playerPos();
    if (Math.hypot(p.x - x, p.z - z) < 60) puff(V3(x + (Math.random() - 0.5) * 2, y, z + (Math.random() - 0.5) * 2), W.night ? 0x2c2434 : 0x8c8488, W.night ? 3.2 : 1.1, W.night ? 2.6 : 1.8, V3(0.7, W.night ? 3.4 : 1.6, 0.3));
  }
  if (W.door && W.night){ F.swing += (F.open - F.swing) * Math.min(1, dt * (F.open === 1 ? 9 : 16)); W.door.rotation.y = -2.0 * F.swing + (F.open > 0 && F.open < 0.5 ? Math.sin(t * 40) * 0.006 : 0); }
  // his line, cut into the plate over his head
  if (F.cut && !F.line && W.plate){
    const m = F.line = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }));
    m.userData.noBake = true; m.position.set(W.plate[0], HEIGHTS.at(-1), W.plate[1]); m.scale.x = 0.02; scene.add(m); F.cutT = F.cutNow ? CUT : 0;
    sfx(980, 0.5, 'sawtooth', 0.03, 420);
  }
  if (F.line && F.cutT < 3){
    F.cutT += dt; const k = clamp(F.cutT / CUT, 0, 1); F.line.scale.x = Math.max(0.02, k); F.line.position.x = W.plate[0] - 0.31 * (1 - k);
    F.line.material.color.setHex(0xffe0a0).lerp(_white, clamp((F.cutT - CUT) / 1.6, 0, 1));
    if (k < 1) sparks(_v.set(W.plate[0] - 0.31 + 0.62 * k, HEIGHTS.at(-1), W.plate[1]), 0xffc070, 2, 5);
  }
}
const _white = new THREE.Color(0xfff8ec);
const CUT = 0.95;   // s it takes to cut it
// for the hand that is at it (game/word.js). now: nobody was watching, and it is there
bindWord({ start(now){ F.cut = 1; if (now) F.cutNow = true; }, at: () => F.line ? F.cutT / CUT : 0 });

/* ---------- the people who are only there ----------
   def.folk: [{ who, at: [x, z, yaw], work: [x, y, z] }…]. Busy at something (sparks off it), until you come up to them */
function folk(def, dt){
  F.folk = F.folk || def.folk.map(w => { const f = makeFigure(w.who, w.at[0], w.at[1], w.at[2]); if (f) f.g.userData.noBake = true; return f && { f, w, arc: 0 }; }).filter(Boolean);
  const p = playerPos();
  for (const q of F.folk){
    const { f, w } = q, far = Math.hypot(p.x - w.at[0], p.z - w.at[1]);
    if (far > 60) continue;
    if (w.lie != null){ const [x, z] = w.at; f.g.rotation.set(-Math.PI / 2, 0, w.at[2]); f.g.position.set(x, w.lie + 0.12, z); continue; }   // (on a cot, on their back)
    f.look = far < 5 ? p : null; stepFigure(f, dt);
    if (!w.work || far < 3.4) continue;
    if ((q.arc -= dt) < -0.9) q.arc = 0.5 + Math.random() * 1.6;   // (an arc welder's: on, off, a look at it, on again)
    if (q.arc > 0 && Math.random() < dt * 26){ const at = V3(...w.work); sparks(at, Math.random() < 0.3 ? 0xd8f0ff : 0xffc870, 2, 5); if (Math.random() < 0.2 && far < 22) sfx(2400 + Math.random() * 900, 0.05, 'sawtooth', 0.008, 1800); }
  }
}
// main.js, every frame: anybody a scene has on its own set isn't on the field as well
export function findingInScene(){
  if (rook()) rookInScene(inCast(ROOK));
  if (F.folk) for (const q of F.folk) q.f.g.visible = !inCast(q.w.who);
}

/* ---------- every frame, every screen ----------
   def, i: the mission, and the objective that is on (or the next one, while a breath is taken) · live: it has begun · s: its state (host) */
const HAS_HIM = new Set(['stroll', 'snatch', 'tells']);   // what brings him on, and sees him off, itself (snatch: game/snatch.js · tells: game/twists/tells.js)
export function updateFinding(dt, def, i, s, live, guest){
  const o = def.objectives[i]; if (!o || !(o.kind === 'knock' || o.kind === 'stroll' || o.rook || o.chat || o.watcher || def.folk || F.i >= 0 || shared.wreck || rook())) return;
  if (F.i !== i){
    F.i = i; F.live = false; F.run = null; F.said = new Set();
    // what is already behind it (a retry from further along)
    const was = def.objectives.slice(0, i); if (was.some(q => q.kind === 'knock')) F.open = 1; if (was.some(q => (q.stops || []).some(p => p.act && p.act.what === 'notch'))) F.cut = 1, F.cutNow = true;
    if (F.W){ dropFigure(F.W); F.W = null; }
    if (o.watcher){ const w = o.watcher; F.W = makeFigure(w.who, w.at[0], w.at[1], w.at[2]); if (F.W){ F.W.g.position.y = w.y || 0; F.W.g.userData.noBake = true; } }
    if (!guest && o.rook){ const [x, z, yaw] = o.rook.at, p = { yaw, y: o.rook.y, up: o.rook.up, pose: o.rook.pose, pace: 'haul' }; if (rook()) rookGo(x, z, p); else rookAt(x, z, yaw, p); }
    else if (!guest && rook() && !o.rook && !HAS_HIM.has(o.kind) && !(o.twist && HAS_HIM.has(o.twist.kind))) clearRook();
  }
  if (live && !F.live){ F.live = true; F.t = 0; }
  if (!guest && live && o.chat) chatter(o, s, dt);
  if (F.W){ F.W.look = playerPos(); stepFigure(F.W, dt); }
  if (def.folk) folk(def, dt);
  wreck(dt); updateRook(dt, guest); updateWord(dt, o.stops);
}
const r2 = (n) => Math.round(n * 100) / 100;
export const findingSnap = () => F.open || F.n || F.cut || rook() ? [r2(F.open), F.n, F.on, r2(F.at[0]), r2(F.at[1]), r2(F.at[2]), F.cut, rookSnap() || 0, wordSnap()] : undefined;
export function findingSync(w){
  if (!w) return;
  F.open = w[0]; F.cut = w[6];
  if (F.seen < 0) F.seen = w[1]; else if (w[1] !== F.seen){ F.seen = w[1]; knock(w[2], { x: w[3], y: w[4], z: w[5] }); }
  rookSync(w[7]); wordSync(w[8]);
}
export function clearFinding(){
  clearWord(); dropComms(TALK); dropComms(CHAT);
  if (F.W) dropFigure(F.W);
  if (F.folk) for (const q of F.folk) dropFigure(q.f);
  if (F.line){ scene.remove(F.line); F.line.geometry.dispose(); F.line.material.dispose(); }
  if (shared.wreck && shared.wreck.door && shared.wreck.night) shared.wreck.door.rotation.y = 0;
  clearRook(); Object.assign(F, FRESH());
}
// where the objective is, before its marker is up (game/mission.js nextSpot): the knocking is for you to find
export const findingSpot = (o) => o.kind === 'stroll' ? o.stops[0].at : null;
// tests and pictures (window.GAME.finding)
export const findingApi = { state: findingState, snap: () => findingSnap(), rook, at: rookAt, go: rookGo, pose: rookPose, wear: rookWear, cheer: rookCheer, point: rookPoint, bang: rookBang };
export const findingFrac = (o, s) => o.kind === 'knock' ? s.prog / o.time : clamp((s.k || 0) / o.stops.length, 0, 1);
