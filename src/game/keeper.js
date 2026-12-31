// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KEEPER, played (data/keeper.js has the mission, the words and the lenses). It is the Quiet House's own ground with the gate torn open
// (world/arenas/recuts/quiet-house.js, shared.house). Two objectives of its own round a duel (its twist: game/twists/stillness.js):
//   keeperhands   whose hands are on the gate, and then the ring, where she is waiting: 'keeperterms', a scene in your hands
//   (duel)        beaten, she is handed to 'keeperknees' (`yields`): the blade is lowered, and there are lights on the road
//   keeperstand   the gate held with her beside you (the mission's `guests`), and the House's hands up with yours. Then 'keeperafter'

import * as THREE from 'three';
import { G, shared, player, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase, toggleBlade, bladeUnlit, wakeBlade } from '../player/holster.js';
import { allies, removeSquadmate } from '../allies/squad.js';
import { damageEnemy } from '../enemies/damage.js';
import { spawnPushWave } from '../fx/vfx.js';
import { burst } from '../fx/particles.js';
import { groundRing } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { folkOf, floorAt, HOUSE_LOOKS, THREE_OF } from './house-folk.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { KEEPER_ID, HANDS, STAND, HUD, WORDS, TERMS, KNEES, AFTER } from '../data/keeper.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindKeeper(api){ API = { ...API, ...api }; }
const TAG = 'keeper', P = CUT_SPOTS.house, Y = P.top, KEEPER = 'THE KEEPER', SCENES = ['keeperterms', 'keeperknees', 'keeperafter'], CROWD = ['sit0', 'sit1', 'sit2', 'sit3', 'rows'];
const FRESH = () => ({ on: false, st: '', t: 0, said: {}, who: {}, seen: [], sent: 0, sentT: 0, pushed: false, askT: 0, mark: null, markAt: null });
let N = FRESH();
export const keeperState = () => N;
const _p = new THREE.Vector3(), _a = new THREE.Vector3();
const { person, stand, leave, goTo, step: stepFolk } = folkOf(() => N.who);
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); };
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], floorAt(at[0], at[1]), API.color(), 1.3)) : null; }
const put = (F, D, at, yaw) => { if (F) stand(F, D.at.x + at[0], D.at.z + at[1], yaw); };
// anybody of the House, and the three from the village: made if they aren't there yet, and stood here
const crowd = (spots, yaw) => CROWD.forEach((id, k) => { const [x, z] = spots[k], F = person(id, 'SOMEBODY OF THE HOUSE', x, z, yaw, HOUSE_LOOKS[k]); stand(F, x, z, yaw); if (F) F.eyes = null; });
const named = (id, name, x, z, yaw) => { const F = person(id, name, x, z, yaw); stand(F, x, z, yaw); if (F) F.eyes = null; return F; };
const three = (spots, yaw) => THREE_OF.forEach(([id, name], k) => named(id, name, ...spots[k], yaw));
// her hilt in her hand, and not lit
function inHandOf(F, lit){ const T = F && F.target; if (!T || !T.saberHand) return; T.saberHand.visible = true; if (T.blade) T.blade.blade.visible = T.blade.glow.visible = !!lit; F.grip = { L: 0, R: 1 }; }

const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/* ---------- where everybody is, part by part ---------- */
const PORCH = [[-6.4, -31.6], [-3.4, -31.2], [2.8, -31.3], [5.2, -31.7], [8.0, -31.4]], INSIDE = [[-4.2, -14.2], [-2.4, -15.0], [2.6, -14.8], [4.4, -14.0], [0.9, -15.8]];
function place(i){
  crowd(i < 2 ? PORCH : INSIDE, i < 2 ? 0.1 : 0);
  if (i < 2){ HANDS.forEach((h, k) => named(h.id, THREE_OF[k][1], ...h.stand, h.stand[0] > 0 ? -0.6 : 0.6)); const m = named('miren', 'MIREN', -2.2, -13.6, 0.7); if (m && i === 1) stand(m, -14.4, -23.2, 1.3); }
  else { three([[-1.8, -17.6], [0.2, -18.2], [-0.8, -17.0]], 0); named('miren', 'MIREN', 0.2, -14.0, 0); }
  if (i === 0){ const k = named('keeper', KEEPER, P.ring[0], P.ring[1] - 1.9, 0); if (k) k.eyes = { x: P.gate[0], y: Y + 1.4, z: P.gate[1] }; inHandOf(k); } else leave('keeper');
}
export function updateKeeper(dt, def, i){
  const O = shared.house; if (!def || def.id !== KEEPER_ID || !O) return;
  if (!N.on){ N.on = true; N.i = -1; O.gate.open(1); O.hurdle.open(1); O.shutters.forEach(s => s.open(1)); }
  if (N.i !== i){ N.i = i; if (!inHand()) place(i); }
  if (dt > 0) stepFolk(dt);
}

const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); };
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }
const sceneOver = () => { if (N.st !== 'scene') return false; if (!inHand() && N.t > 0.4) N.st = 'over'; return true; };

/* ---------- the hands on the gate ---------- */
export const HANDS_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'hands'; N.t = 0; N.seen = []; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); if (N.t > 1) once('start', WORDS.start);
    if (N.st === 'hands'){
      const left = HANDS.map((_, k) => k).filter(k => !N.seen.includes(k)); setObjectiveHud({ title: o.title, status: HUD.hands + ' · ' + N.seen.length + ' OF ' + HANDS.length, frac: N.seen.length / HANDS.length });
      if (!left.length){ if (!commsBusy()){ once('ring', WORDS.ring); N.st = 'ring'; N.t = 0; } return false; }
      setMark(HANDS[left.reduce((a, b) => far(HANDS[b].at) < far(HANDS[a].at) ? b : a)].at);
      for (const k of left){ const h = HANDS[k], [x, z] = h.at; offerWork({ id: 'hand' + k, x, z, y: Y, r: 1.7, kind: 'call', what: 'look' }); if (takeCall('hand' + k)){ N.seen.push(k); say(h.lines); setMark(null); } }
      return false;
    }
    setMark(P.ring); setObjectiveHud({ title: o.title, status: HUD.ring, frac: 1 }); if (far(P.ring) < 5.6 && player.grounded && N.t > 0.5) staged('keeperterms'); return false;
  },
});

/* ---------- the gate held ---------- */
const FROM = [[-32, -4.4], [31, -4.2], [-28, -3.4], [28, -5.2], [0, 9], [-35, -5], [34, -3.2]];
const mine = () => allies.find(a => a.def.name === KEEPER);
// both hands out in front, and held there
const handsUp = (F) => { let k = 0; F.after = (dt) => { k = Math.min(1, k + dt * 2.2); const R = F.target.rig, q = smooth(k); for (const [A, s] of [[R.armL, 1], [R.armR, -1]]){ A.sh.rotation.set(-1.5 * q, 0, 0.16 * s); A.el.rotation.set(-0.25, 0, 0); } }; };
// every hand in the House, and yours: one shove, out through the gateway and along the road both ways
function shove(){
  const A = STAND.push; N.pushed = true; for (const id of CROWD) if (N.who[id]) N.who[id].after = null; sfx(70, 0.9, 'sine', 0.12, 38); SFX.push(); G.shake = Math.max(G.shake, 0.8); const at = V3(P.gate[0], Y + 0.1, P.gate[1] + 1); groundRing(at, 0xe8f0e0, A.range, 0.7, 1); burst(V3(at.x, Y + 1, at.z), 0xd6d0be, 46, 13, 5, 1.0);
  for (const s of [-0.7, 0, 0.7]) spawnPushWave(V3(at.x + s * 2, Y, at.z), V3(Math.sin(s), 0, Math.cos(s)), 0xe8f0e0, 0.9);
  for (const e of [...enemies]){ if (e.dead || e.converted || e.state === 'spawn') continue; const d = V3(e.group.position.x - at.x, 0, e.group.position.z - at.z), l = d.length(); if (l > A.range || e.group.position.z < P.gate[1] - 1) continue; damageEnemy(e, A.dmg, d.normalize(), A.knock * (1 - 0.4 * l / A.range), false, false); }
}
export const GATE_STAND_KIND = {
  cue: 'battle', music: () => ({ urgency: 0.4 + 0.2 * N.sent, danger: true, focus: false }),
  begin(o, s){ s.on = true; N.st = 'stand'; N.t = 0; N.sent = 0; N.sentT = 9; N.pushed = false; N.askT = 0; setMark(null); if (!commsBusy()) say(WORDS.stand); },
  update(o, s, dt){
    N.t += dt; N.sentT += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; const up = hostilesAlive() + G.spawnQueue.length, W = STAND.waves, A = STAND.push;
    if (N.sent < W.length && N.t > 3 && N.sentT > STAND.gap && up <= STAND.left){ const g = W[N.sent++], n0 = N.sent * 2; N.sentT = 0; let i = 0; API.send(g, () => { const [x, z] = FROM[(n0 + i++) % FROM.length]; return { x: x + (Math.random() - 0.5) * 3, z: z + (Math.random() - 0.5) }; }); }
    if (N.sent === 2 && N.sentT > 3 && !commsBusy()) once('more', WORDS.more);
    const asking = N.sent > A.wave && N.sentT > A.after && !N.pushed;
    if (asking){
      N.askT += dt; if (once('hands', WORDS.hands)) CROWD.forEach((id, k) => goTo(N.who[id], [-1.4, -0.5, 0.5, 1.4, 0][k], [-11.8, -12.4, -12.4, -11.8, -13.4][k], 2.6)); else for (const id of CROWD){ const F = N.who[id]; if (F && !F.to && !F.after) handsUp(F); }
      const h = playerPos(); offerWork({ id: 'pushwith', x: h.x, z: h.z, y: h.y, r: 3, kind: 'hold', what: 'pushwith', time: A.hold }); if (takeCall('pushwith') || N.askT > A.wait){ shove(); say(WORDS.pushed); }
    }
    setObjectiveHud({ title: o.title, status: asking ? HUD.push : HUD.gate, frac: N.sent / (W.length + 1), warn: true });
    if (N.sent < W.length || N.sentT < 3 || up || !N.pushed) return false;
    if (once('won', null)) N.t = 0; if (N.t > 1.2 && !commsBusy() && player.grounded) staged('keeperafter'); return false;
  },
};

/* ---------- the scenes ---------- */
const eyesOn = (F, h = 1.98) => F && _a.set(F.g.position.x, F.g.position.y + h, F.g.position.z);
sceneBook('keeperterms', (_, S) => {
  const D = TERMS, k = named('keeper', KEEPER, 0, 0, 0); if (!k) return null; put(k, D, D.keeper, D.keeper[2]); inHandOf(k); three(D.three.map(([x, z]) => [D.at.x + x, D.at.z + z]), -2.2); const m = named('miren', 'MIREN', 0, 0, 0); put(m, D, D.miren, D.miren[2]);
  for (const [id] of THREE_OF) if (N.who[id]) N.who[id].eyes = { x: D.at.x, y: Y + 1.9, z: D.at.z };
  return { D, A: D.at, act(){}, step(){ inHandOf(k); if (S.mine) player.touch = { look: eyesOn(k) }; }, end(){ player.touch = null; leave('keeper'); } };
});
sceneBook('keeperknees', (_, S) => {
  const D = KNEES, k = named('keeper', KEEPER, 0, 0, 0), m = named('miren', 'MIREN', 0, 0, 0); if (!k) return null; put(k, D, D.keeper, 0); put(m, D, D.miren, Math.PI + 0.5); if (k.target.saberHand) k.target.saberHand.visible = false;
  k.sits = true; let up = 0, aim = false, going = false;
  k.after = () => {   // on her knees, and up off them
    const R = k.target.rig; if (!k.sits) return; const u = smooth(up); if (u > 0){ for (const L of [R.legL, R.legR]){ L.hip.rotation.x *= 1 - u; L.knee.rotation.x *= 1 - u; L.ank.rotation.x *= 1 - u; } k.target.vis.position.y *= 1 - u; }
    R.head.rotation.x = S.speaker === KEEPER ? -0.22 : up ? 0 : 0.2;
  };
  return { D, A: D.at, begin(){ if (S.me) wakeBlade(); }, act(what, late){
      if (what === 'ask') aim = true;
      if (what === 'lower'){ aim = false; if (S.me && !bladeUnlit()) toggleBlade(); }
      if (what === 'lights'){ if (late < 0.5) sfx(48, 1.6, 'sawtooth', 0.05, 40); }
      if (what === 'up') up = 0.001;
      if (what === 'go'){ up = 1; going = true; goTo(k, D.at.x + D.go[0], D.at.z + D.go[1], 2.0); goTo(m, 0.2, -14, 2.4); }
    },
    step(dt){
      if (up && up < 1) up = Math.min(1, up + dt / 1.1); if (up >= 1 && !going){ k.sits = false; k.busy = false; k.target.vis.position.y = 0; }
      if (!S.mine) return; const at = S.shot === 'miren' ? eyesOn(m) : S.speaker === 'MIREN' ? eyesOn(m) : eyesOn(k, going || up > 0.5 ? 1.98 : 1.28); player.touch = aim ? { at: _p.set(D.at.x + 0.2, Y + 1.5, D.at.z + 1.25), look: at, elbow: 0.3 } : { look: at };
    },
    end(){ player.touch = null; k.after = null; leave('keeper'); } };
});
sceneBook('keeperafter', (_, S) => {
  const D = AFTER, at = D.at, a = mine(); if (a) removeSquadmate(a); let sleep = 0;
  const k = named('keeper', KEEPER, 0, 0, 0), m = named('miren', 'MIREN', 0, 0, 0); if (!k) return null; put(k, D, D.keeper, D.keeper[2]); k.sits = true; if (k.target.saberHand) k.target.saberHand.visible = false; put(m, D, D.miren, D.miren[2]);
  put(named('olla', 'OLLA', 0, 0, 0), D, D.olla, D.olla[2]); put(named('brant', 'BRANT', 0, 0, 0), D, D.brant, 0.2); put(named('pip', 'PIP', 0, 0, 0), D, D.pip, 0.2); crowd(D.folk.map(([x, z]) => [at.x + x, at.z + z]), 0); atEase();
  // sat back against the post. Asleep, her chin goes down and her breath gets slow
  k.after = () => { const R = k.target.rig, q = smooth(sleep); R.head.rotation.x = -0.16 + 0.72 * q + Math.sin(G.gt * 1.3) * 0.02 * q; R.head.rotation.z = 0.2 * q; };
  if (N.who.olla) N.who.olla.eyes = { x: at.x + D.keeper[0], y: Y + 1.1, z: at.z + D.keeper[1] };
  let down = false;
  return { D, A: at, act(what){ if (what === 'sleep') down = true; },
    step(dt){ if (down) sleep = Math.min(1, sleep + dt / 2.2); if (!S.mine) return; const who = S.speaker; player.touch = { look: who === KEEPER || S.shot === 'her' || down && who !== 'DARTH VEXIS' ? eyesOn(k, 1.2) : S.shot === 'out' || who === 'DARTH VEXIS' ? _a.set(at.x + 2, Y + 1.7, at.z + 12) : eyesOn(m) }; },
    end(){ player.touch = null; N.slept = true; } };
});

export function clearKeeper(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); for (const id of Object.keys(N.who)) leave(id); N = FRESH(); player.touch = null;
}
export function skipKeeper(kind){
  if (!['keeperhands', 'keeperstand'].includes(kind)) return false; if (SCENES.includes(inHand())) clearInHand();
  setMark(null); dropComms(TAG); N.st = 'over'; return true;
}
export const keeperSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const keeperApi = { state: keeperState, spots: P, mine };   // tests (window.GAME.keeper)
