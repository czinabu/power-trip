// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWENTY-SEVEN NIGHTS (data/twenty-seven.js): the lamp, the chalk on the wall (NIGHTMARKS_KIND), the asking ('nightsask'), and what comes after
// the duel ('nightsend', which the beaten Vexis is handed to: `yields`). The duel's own twist is game/twists/nights.js: it dims the place, and what he
// answers each time is said from here (shared.nights.answer).

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { storyWords } from './choices.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase, bladeLit } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workHeld, workAny } from './handwork.js';
import { shareChapter, following } from './chapter-wire.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { stepBody } from './bodies.js';
import { reachFor } from './shoulder.js';
import * as OWN from '../data/twenty-seven.js';
import * as KNIGHTS from '../data/knight-nights.js';
import { SIX, told } from '../data/knight-road.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindNights(api){ API = { ...API, ...api }; }
const { NIGHTS_ID, CHALK } = OWN;
// (the Knight's, when it is the Knight who asks him: data/knight-nights.js)
let { HUD, WORDS, ASKED, ASK, AFTER } = OWN;
const tell = (def) => { ({ HUD, WORDS, ASKED, ASK, AFTER } = told(OWN, KNIGHTS, def.id === KNIGHTS.KNIGHT_NIGHTS, storyWords)); };
const TAG = 'nights', VEXIS = 'DARTH VEXIS', ONE = 'THE FIRST BLADE', SCENES = ['nightsask', 'nightsend'], _p = new THREE.Vector3(), clamp = THREE.MathUtils.clamp;
const FRESH = () => ({ on: false, st: '', t: 0, i: -1, k: 0, lit: 0, want: 0, n: 0, said: {}, who: {}, mark: null, markAt: null, lamp: null, wall: null, moon: null, said3: 0 });
let N = FRESH();
export const nightsState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0, API.color(), 1.2)) : null; }

/* ---------- whoever comes in ---------- */
function fig(id, name, x, z, yaw){ if (N.who[id]) dropFigure(N.who[id]); const F = makeFigure(name, x, z, yaw, { scene: true, empty: true }); if (!F) return null; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; F.g.position.y = groundAt(x, z, 3); return N.who[id] = F; }
const dropAll = () => { for (const F of Object.values(N.who)) dropFigure(F); N.who = {}; };
function stepFolk(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ const g = F.g.position; F.talk = sp === F.name; if (F.step){ F.step(dt); continue; }
    if (F.away){ const dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, (F.pace || 2.2) * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; g.y = groundAt(g.x, g.z, g.y + 1); F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else F.away = null; }
    else if (F.face != null) F.g.rotation.y = turn(F.g.rotation.y, F.face, dt * 5); stepFigure(F, dt); }
}

const inD = (D, [x, z, yaw = 0]) => { const a = inFrame(D.at, x, 0, z, _p); return [a.x, a.z, D.at.yaw + yaw]; };
// (Six is there for the Knight's: by the wall while you draw, and at the children's door while you ask)
const six = (D) => { if (!D.six) return null; const F = fig('six', SIX, ...inD(D, D.six)); if (F) F.face = F.g.rotation.y; return F; };
const post = () => { if (!AFTER.post) return; const [x, z, y] = AFTER.post, F = fig('six', SIX, AFTER.door[0] + x, AFTER.door[1] + z, y); if (F) F.face = y; };

/* ---------- every frame of the mission ---------- */
function place(i){ const S = shared.nights; dropAll(); if (!i && six(ASK)) N.who.six.face = 0; N.want = i ? 1 : 0; N.lit = N.want; N.n = i ? 27 : 0; S.chalk.set(N.n); if (i) setMark(null); }
const dropWho = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; };
const share = shareChapter('nights', { N: () => N, keys: ['st', 'want', 'n', 'k'], fig: (id, name, x, z, yaw) => fig(id, name, x, z, yaw), drop: dropWho, into: () => shared.nights.chalk.set(N.n) });
export function updateNights(dt, def, i){
  const S = shared.nights; if (!def || (def.tells || def.id) !== NIGHTS_ID || !S) return;
  if (!N.on){ N.on = true; tell(def); N.lamp = holdPoolLight(0xffb060, 0, 17); N.wall = holdPoolLight(0xffc088, 0, 11); S.dark = 0; S.answer = answered; }
  if (N.i !== i){ const was = N.i; N.i = i; if (was < 0 || i !== was + 1) place(i); if (i === 1) post(); }
  if (!(dt > 0)) return; N.lit += clamp(N.want - N.lit, -dt * 4, dt * 1.6); const k = N.lit * (1 + Math.sin(G.gt * 11.3) * 0.035 + Math.sin(G.gt * 27.1) * 0.025), [x, z] = S.at.lamp, [wx, wz] = S.at.wall; S.lamp.set(k);
  if (N.lamp){ N.lamp.position.set(x, 1.3, z); N.lamp.intensity = (17 + 12 * (S.dark || 0)) * k; }
  // (what it throws on the wall is a light of its own: the real one is on the floor and nine metres off)
  if (N.wall){ N.wall.position.set(wx + 1.4, 2.6, wz - 3.4); N.wall.intensity = (4 + 9 * k) * (1 - (S.dark || 0)); }
  share(dt, def, i); if (following() && !inHand() && i === 0){ if (N.st === 'chalk' && workHeld('nchalk' + N.k)) chalkHand(); else player.touch = null; } stepFolk(dt);
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.15, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }

/* ---------- the lamp, and the chalk ---------- */
// your hand where the chalk has got to
function chalkHand(){ const [wx, wz] = shared.nights.at.wall, col = Math.floor(N.n / 5) % 5, q = V3(wx + 1.75 - col * 0.72 - (N.n % 5) * 0.12, 2.95 - Math.floor(N.n / 25) * 0.8 - (N.n % 1) * 0.45, wz - 0.05); player.touch = { at: q, look: q, lean: -0.05, elbow: 0.6 }; const p = playerPos(); player.faceYaw = Math.atan2(wx - p.x, wz - p.z); }
export const NIGHTMARKS_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'lamp'; N.t = 0; N.k = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); const S = shared.nights;
    if (N.st === 'lamp'){
      if (N.t > 0.7 && !N.said.start){ N.said.start = true; say(WORDS.start); } const at = S.at.lamp; setMark(at); setObjectiveHud({ title: HUD.lamp, status: '', frac: null }); offerWork({ id: 'nlamp', x: at[0], z: at[1], r: 2.2, kind: 'hold', what: 'lightlamp', time: 1.5 });
      const mine = workHeld('nlamp'), held = workAny('nlamp'); N.want = held ? 0.08 + 0.12 * Math.max(0, Math.sin(N.t * 23)) : 0; player.touch = mine ? { at: V3(at[0], 0.6, at[1]), look: V3(at[0], 0.4, at[1]), lean: 0.4, elbow: 0.4 } : null;
      if (takeCall('nlamp')){ N.want = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); say(WORDS.lamp); player.touch = null; N.st = 'chalk'; N.t = 0; } return false;
    }
    // hold F by the wall, and your hand goes along it
    const C = CHALK, to = C.goes[N.k]; if (to == null){ if (N.t > 0.9 && !commsBusy()) staged('nightsask'); return false; } const from = N.k ? C.goes[N.k - 1] : 0;
    if (far(C.at) < 3 && bladeLit()) atEase(); setMark(C.at); setObjectiveHud({ title: HUD.chalk, status: Math.floor(N.n) ? Math.floor(N.n) + '' : '', frac: N.n / 27 });
    const id = 'nchalk' + N.k, busy = commsBusy() && N.k > 0; if (busy){ player.touch = null; return false; } offerWork({ id, x: C.at[0], z: C.at[1], r: C.r, kind: 'hold', what: 'drawmarks', time: C.time, trouble: false }); const held = workAny(id);
    if (held){ N.held = Math.min(1, (N.held || 0) + dt / C.time); N.n = from + (to - from) * N.held; S.chalk.set(N.n); if (workHeld(id)) chalkHand(); else player.touch = null;
      if (Math.floor(N.n * 2) !== N.tick){ N.tick = Math.floor(N.n * 2); sfx(1500 + (N.tick % 5) * 70, 0.05, 'triangle', 0.025, 900); } }
    else { player.touch = null; if (N.held){ N.held = 0; N.n = from; S.chalk.set(from); } }
    if (takeCall(id)){ player.touch = null; N.n = to; N.held = 0; S.chalk.set(to); say(WORDS.marks[N.k]); N.k++; N.t = 0; } return false;
  },
});

/* ---------- what he answers, in the duel ---------- */
function answered(n){ if (n < 0){ say(ASKED.missed); return; } const w = ASKED.found[N.said3]; if (w){ N.said3++; say(w); } }

/* ---------- the scenes ---------- */
const eyeTo = (F, h) => { if (F && !F.away) F.face = Math.atan2(h.x - F.g.position.x, h.z - F.g.position.z); if (F) F.look = V3(h.x, 1.7, h.z); };
sceneBook('nightsask', (_, S) => {
  const D = ASK; let v = null; shared.nights.chalk.set(27); N.n = 27; N.want = 1; atEase(); six(D);
  return { D, A: D.at, act(what){ if (what === 'come' && !v){ v = fig('vexis', VEXIS, ...inD(D, [...D.vexis.from, 0])); if (v){ v.away = inD(D, D.vexis.to).slice(0, 2); v.pace = 2.6; } } if (what === 'draw'){ G.sceneLit = true; SFX.knock(playerPos(), 'metal', 0.25); } },
    step(){ const h = playerPos(), F = N.who.six; eyeTo(v, S.speaker === SIX && F ? F.g.position : h); if (F && v) eyeTo(F, v.g.position); if (S.mine) player.touch = { look: S.shot === 'marks' || !v ? V3(shared.nights.at.wall[0], 2.3, shared.nights.at.wall[1]) : V3(v.g.position.x, 2.55, v.g.position.z) }; },
    end(){ player.touch = null; G.sceneLit = false; dropAll(); } };
});
const RAPS = [0.35, 0.8];   // his two knocks, s
sceneBook('nightsend', (_, S) => {
  const D = AFTER, v = fig('vexis', VEXIS, ...inD(D, D.vexis)); let o = null, down = true; if (!v) return null; six(D); G.sceneLit = true; N.want = 1; if (shared.nights) shared.nights.dark = 0;
  // (he is on his knees until the news comes, and gets up slowly)
  let k = 1; v.step = (dt) => { if (!down) k = Math.max(0, k - dt * 1.1); const h = playerPos(); stepBody(v, dt, { knees: k, kneel: k, look: V3(h.x, 1.7, h.z), talk: v.talk, bow: S.speaker === VEXIS || !down ? 0 : 0.2 * k }); if (!down && !(k > 0)) stand(); };
  const stand = () => { down = false; v.step = null; v.kneel = v.knees = v.kneelOne = 0; };
  return { D, A: D.at,
    act(what){
      if (what === 'lower') G.sceneLit = false;
      if (what === 'come' && !o){ o = fig('one', ONE, ...inD(D, [...D.one.from, 0])); if (o){ o.away = inD(D, D.one.to).slice(0, 2); o.pace = 4.2; } }
      if (what === 'rise') down = false;
      if (what === 'aside' && N.who.six){ const [x, z, y] = inD(D, D.aside); N.who.six.g.position.set(x, 0, z); N.who.six.face = y; }
      if (what === 'door'){ stand(); v.g.position.set(D.door[0], 0, D.door[1] - 4.2); v.g.rotation.y = 0; v.face = 0; v.at = true; v.away = [D.door[0], D.door[1] - 1.7]; v.pace = 1.5; }
      if (what === 'knock'){ const at = V3(D.door[0], 1.6, D.door[1]); v.rap = 0.001; v.at3 = at; } },
    step(dt){ const h = playerPos(), door = V3(D.door[0], 1.3, D.door[1]); if (!v.step){ if (v.at){ if (!v.away) v.face = 0; v.look = door; } else eyeTo(v, S.speaker === ONE && o ? o.g.position : h); } if (o) eyeTo(o, v.at ? h : v.g.position); if (N.who.six) eyeTo(N.who.six, v.at ? door : S.speaker === ONE && o ? o.g.position : v.g.position);
      if (v.rap){ const was = v.rap; v.rap += dt; const on = Math.max(0, Math.min(1, v.rap * 4)) * Math.max(0, Math.min(1, (1.5 - v.rap) * 3)), hit = Math.max(0, ...RAPS.map(t => 1 - Math.abs(v.rap - t) / 0.16)); for (const t of RAPS) if (was < t && v.rap >= t) SFX.knock(v.at3, 'wood', 0.9); reachFor(v.g, 1, _p.set(D.door[0] - 0.25, 2.3, D.door[1] - 0.5 + 0.3 * hit), on); }
      if (S.mine) player.touch = { look: v.at ? door : S.speaker === ONE && o ? V3(o.g.position.x, 1.8, o.g.position.z) : V3(v.g.position.x, down ? 1.75 : 2.55, v.g.position.z) }; },
    end(){ player.touch = null; G.sceneLit = false; dropAll(); } };
});

export function clearNights(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropAll(); for (const l of [N.lamp, N.wall]) if (l) releasePoolLight(l); if (shared.nights) shared.nights.answer = null; N = FRESH(); player.touch = null; G.sceneLit = false;
}
export function skipNights(k){ if (k !== 'nightmarks') return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); player.touch = null; N.want = 1; N.n = 27; shared.nights.chalk.set(27); N.st = 'over'; return true; }
export const nightsSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const nightsApi = { state: nightsState, spot: nightsSpot, place, words: () => ({ HUD, WORDS, ASKED, ASK, AFTER }) };   // tests (window.GAME.nights)
