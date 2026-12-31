// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TOVE, played (data/tove.js has the mission, the words and the lenses; the place is world/arenas/recuts/tove.js, and hands over the
// tracks and the lamp as shared.tove). Two objectives of its own, and a duel:
//   tovehunt      three forks. Stoop to each set of tracks, or just follow one: hers goes on, a false one ends in a flash, a noise and a word from her
//   tovehunters   the Empire, who only had to follow Six
//   (the duel)    she goes behind the sand (twists/stalker.js), and is handed over at the last breath to 'tovetalk', with the chapter's choice in it

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { burst } from '../fx/particles.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel, onHeels } from './kneeling.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { TOVE_ID, HUNT, HUD, WORDS, HUNTERS, TALK } from '../data/tove.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindTove(api){ API = { ...API, ...api }; }
const TAG = 'tove', P = CUT_SPOTS.tove, TOVE = 'TOVE', SAND = 0xd4a878, _p = new THREE.Vector3(), _q = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, fork: 0, forkT: 0, looked: [], gone: [], back: false, said: {}, marks: [], mark: null, markAt: null, sent: 0, sentT: 0, light: null, lit: false, took: null });
let N = FRESH();
export const toveState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, frameOf = (at) => ({ x: at.x, y: 0, z: at.z, yaw: at.yaw });
const beacon = (at, r = 1.2) => API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.4), API.color(), r));
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? beacon(at, 1.4) : null; }
const waysOf = (n) => P.forks[n].ways.map(w => w.slice(1)), endOf = (way) => way[way.length - 1];
// m along a set of tracks from its fork
function onWay(way, d){ for (let i = 0; i < way.length - 1; i++){ const [ax, az] = way[i], [bx, bz] = way[i + 1], l = Math.hypot(bx - ax, bz - az); if (d <= l) return [ax + (bx - ax) * d / l, az + (bz - az) * d / l]; d -= l; } return endOf(way); }
const SIGNS = P.forks.map((_, n) => waysOf(n).map(w => onWay(w, HUNT.sign)));

/* ---------- every frame of the mission ---------- */
export function updateTove(dt, def, i){
  const O = shared.tove; if (!def || def.id !== TOVE_ID || !O) return;
  if (!N.on) N.on = true;
  O.lamp.set(N.lit); if (i === 2 && !N.light && (N.light = holdPoolLight(0xffa070, 0, 15))) N.light.position.set(O.lamp.at[0] + 0.5, O.lamp.at[1] + 0.5, O.lamp.at[2] + 1.0);
  if (N.light) N.light.intensity = N.lit ? 11 * (0.95 + 0.05 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3)) : 5;   // (what the window lets in, until the lamp is lit)
}

/* ---------- the hunt ---------- */
const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
function dropSigns(){ for (const m of N.marks) if (m) API.unmark(m); N.marks = []; }
function atFork(n){ N.fork = n; N.forkT = 0; N.looked = []; N.gone = []; N.back = false; dropSigns(); setMark(null); N.marks = SIGNS[n].map(at => beacon(at)); if (WORDS.forks[n]) say(WORDS.forks[n]); }
const seeTrail = (n, k, on) => { const T = shared.tove && shared.tove.trails[n]; if (T) T[k].mesh.visible = on; };
// a false one, followed to its end: a flash in the sand, a word from her, and whoever heard it
function sprung(k){
  const at = endOf(waysOf(N.fork)[k]), v = V3(at[0], 0.6, at[1]); N.gone.push(k); N.back = true; seeTrail(N.fork, k, false); if (N.marks[k]) API.unmark(N.marks[k]); N.marks[k] = null;
  burst(v, 0xfff0c0, 26, 9, 6, 0.7); burst(v, SAND, 30, 7, 7, 1.1); SFX.boom(v, 0.6); hurtPlayer(HUNT.dmg, v); say([{ who: TOVE, say: HUNT.forks[N.fork].coin[k] }]);
  const a = Math.atan2(at[0], at[1]); API.send(HUNT.trap, () => ({ x: at[0] + Math.sin(a + (Math.random() - 0.5)) * 9, z: at[1] + Math.cos(a + (Math.random() - 0.5)) * 9 })); setMark(P.forks[N.fork].at);
}
export const HUNT_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'hunt'; N.t = 0; atFork(0); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.t > 1) once('start', WORDS.start); for (const m of N.marks) if (m) pulseMarker(m, dt, G.gt); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const n = N.fork, F = HUNT.forks[n], W = waysOf(n), up = hostilesAlive() + G.spawnQueue.length;
    if (N.st === 'mouth'){ setMark(P.mouth); setObjectiveHud({ title: o.title, status: HUD.mouth, frac: 1 }); if (N.t > 1 && !commsBusy()) once('mouth', WORDS.mouth); return far(P.mouth) < 5.5 && N.said.mouth && !commsBusy() || N.t > 14; }
    if (N.back && far(P.forks[n].at) < 4.5){ N.back = false; setMark(null); }
    if (!N.back && !up) N.forkT += dt;
    if (N.forkT > HUNT.nag && !commsBusy() && once('hint' + n, [{ who: 'YOU', say: F.hint }])) N.forkT = 0;
    setObjectiveHud({ title: o.title, status: up ? HUD.foes : N.back ? HUD.back : N.looked.length ? HUD.hunt : HUD.look, frac: n / P.forks.length, warn: !!up });
    W.forEach((way, k) => {
      if (N.gone.includes(k)) return; const id = 'track' + n + k, [x, z] = SIGNS[n][k];
      if (!N.looked.includes(k) && !up){ offerWork({ id, x, z, r: 2.1, kind: 'call', what: 'look' }); if (takeCall(id)){ N.looked.push(k); if (N.marks[k]) API.unmark(N.marks[k]); N.marks[k] = null; sfx(420, 0.12, 'triangle', 0.02, 300); say([{ who: 'YOU', say: F.look[k] }]); } }
    });
    const k = W.findIndex((way, j) => !N.gone.includes(j) && far(endOf(way)) < HUNT.end); if (k < 0) return false;
    if (k > 0){ sprung(k); return false; }
    sfx(660, 0.18, 'triangle', 0.03, 880); if (n + 1 < P.forks.length) atFork(n + 1); else { dropSigns(); setMark(null); N.st = 'mouth'; N.t = 0; }
    return false;
  },
});

/* ---------- whoever followed ---------- */
export const HUNTERS_KIND = {
  cue: 'battle', music: () => ({ urgency: 0.6, danger: true, focus: false }),
  begin(o, s){ s.on = true; N.st = 'hunters'; N.t = 0; N.sent = 0; N.sentT = 0; dropSigns(); setMark(null); say(WORDS.hunters); },
  update(o, s, dt){
    N.t += dt; N.sentT += dt; if (N.st === 'over') return true; const up = hostilesAlive() + G.spawnQueue.length;
    if (N.sent < HUNTERS.length && N.t > 1.5 && (!N.sent || N.sentT > 4 && up <= 1)){ const n = N.sent++, all = Object.values(HUNTERS[n]).reduce((a, b) => a + b, 0); N.sentT = 0; let i = 0; API.send(HUNTERS[n], () => { const a = -1.15 + 2.3 * (i++ % all) / Math.max(1, all - 1); return { x: Math.sin(a) * 19, z: -11 + Math.cos(a) * 17 }; }); }
    setObjectiveHud({ title: o.title, status: HUD.hunters, frac: N.sent < HUNTERS.length ? 0 : up ? 0.5 : 1, warn: true });
    if (N.sent < HUNTERS.length || N.sentT < 2.5 || up) return false;
    if (once('last', WORDS.last)) N.t = 0; return N.t > 2.5;
  },
};

/* ---------- under the window ---------- */
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
sceneBook('tovetalk', (_, S) => {
  const D = TALK, A = frameOf(D.at), ch = sceneChoice(D.choice), W = ch && twoWays(ch, D.ways), her = makeFigure(TOVE, A.x, A.z, A.yaw, { scene: true, empty: true }), eye = V3(); if (!her) return null;
  if (her.target.saberHand) her.target.saberHand.visible = false;
  let st = '', said = null, held = false, up = 0, gone = false, lighting = 0;
  const lampAt = () => { const L = shared.tove && shared.tove.lamp; return L ? _p.set(L.at[0], L.at[1] + 0.05, L.at[2] + 0.12) : inFrame(A, 0, 1.6, -2.2, _p); };
  return {
    D, A, get noSkip(){ return st === 'ask' || held; },   // (F still down from the answer goes past nothing)
    skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what, late){
      if (what === 'ask') st = 'ask';
      if (what === 'up'){ up = 0.001; const [x, , z] = D.risen, q = inFrame(A, x, 0, z, _q); her.rise = { x0: her.g.position.x, z0: her.g.position.z, x1: q.x, z1: q.z }; if (late < 0.5) SFX.uiHover(); }
      if (what === 'go'){ up = 1; const a = her.g.position, q = inFrame(A, ...D.door, _q); her.walk = { x0: a.x, z0: a.z, x1: q.x, z1: q.z, k: 0, t: 8.4 }; gone = true; }
      if (what === 'sill'){ lighting = 1; if (S.me) S.stand(...D.sill); }
      if (what === 'light'){ N.lit = true; lighting = 2; if (late < 0.5) sfx(900, 0.2, 'triangle', 0.02, 1400); }
    },
    wait(){
      if (said) return false; if (!ch){ give(answer(D.choice) || 'back'); return false; }
      const k = askTwo(W, 1 / 60); if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); } return !said;
    },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null; if (up) up = Math.min(1, up + dt / 1.0);
      const p = playerPos(), k = smooth(up), g = her.g.position; her.busy = up < 1; her.talk = S.speaker === TOVE; her.look = up >= 1 && !gone ? p : null;
      if (her.rise && !gone){ g.x = her.rise.x0 + (her.rise.x1 - her.rise.x0) * k; g.z = her.rise.z0 + (her.rise.z1 - her.rise.z0) * k; }
      if (gone && !her.walk) her.g.visible = false; stepFigure(her, dt);
      if (k < 1){ const R = her.target.rig; kneel(her); onHeels(her); if (k > 0){ for (const L of [R.legL, R.legR]){ L.hip.rotation.x *= 1 - k; L.knee.rotation.x *= 1 - k; L.ank.rotation.x *= 1 - k; } her.target.vis.position.y *= 1 - k; }
        R.head.rotation.x = S.speaker === TOVE || S.speaker === 'YOU' ? -0.26 : 0.12; }
      else her.target.vis.position.y = 0;
      if (!S.mine) return;
      if (lighting){ const at = lampAt().clone(); player.touch = lighting === 2 ? { at, look: at, lean: 0.05, elbow: 0.3 } : { look: at }; }
      else player.touch = { look: eye.set(g.x, up ? 1.95 : 1.25, g.z) };
    },
    end(){ dropTwo(); shared.sceneAsk = null; player.touch = null; if (!said && ch){ settleChoice(ch, 'back'); said = 'back'; } N.took = said || answer(D.choice); if (N.took === 'run') N.lit = true; dropFigure(her); },
  };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});

export function clearTove(){
  if (!N.on) return; if (inHand() === 'tovetalk') clearInHand();
  dropComms(TAG); setMark(null); dropSigns(); if (N.light) releasePoolLight(N.light); N = FRESH(); player.touch = null;
}
export function skipTove(kind){
  if (!['tovehunt', 'tovehunters'].includes(kind)) return false;
  setMark(null); dropSigns(); dropComms(TAG); N.st = 'over'; return true;
}
// (which way the pointer sends you: to a set of tracks not looked at yet, or back. Never which are hers)
export const toveSpot = () => { if (N.markAt) return [N.markAt[0], N.markAt[1]]; if (N.st !== 'hunt') return null; const k = SIGNS[N.fork].findIndex((_, i) => !N.looked.includes(i) && !N.gone.includes(i)); return k < 0 ? null : SIGNS[N.fork][k]; };
export const toveApi = { state: toveState, spots: P, signs: SIGNS };   // tests (window.GAME.tove)
