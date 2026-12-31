// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARDEN'S CLERK, played (data/wardens-clerk.js has the mission, the words and the lenses; the place is
// world/arenas/recuts/wardens-clerk.js, and hands over the grates and the cells as shared.clerk). Two objectives of its own:
//   clerkcount   five cells to look in at, and whoever is in the last one: 'clerkcell'
//   clerkdesk    across the yard, past two children on their way out, to the office: 'clerkdesk', with the chapter's choice in it
// Between them the grates are lifted unseen (a plain `infiltrate`), and whoever counts the bowls comes to see who did it (a plain `duel`).

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { buildCivilian, animateCivilian } from '../enemies/civilian.js';
import { sitRig } from '../player/anim/sit.js';
import { handTo } from '../player/anim/touch.js';
import { headTo } from '../player/anim/kneel.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { CLERK_ID, DOORS, EMPTY, HUD, WORDS, CELL, DESK } from '../data/wardens-clerk.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, set: () => false };
export function bindWardensClerk(api){ API = { ...API, ...api }; }
const TAG = 'clerk', P = CUT_SPOTS.clerk, SERA = 'SERA QUILL', CLERK = 'THE CLERK', STILL = 0.0009, _p = new THREE.Vector3(), _q = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, said: {}, looked: [], empty: 0, open: [0, 0, 0], folk: [], sera: null, him: null, pen: null, kids: [], marks: [], mark: null, markAt: null, light: null, took: null });
let N = FRESH();
export const clerkState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, frameOf = (at) => ({ x: at.x, y: 0, z: at.z, yaw: at.yaw });
const at2 = (A, [x, , z]) => { const q = inFrame(A, x, 0, z, _p); return [q.x, q.z]; };
const beacon = (at, r = 1.2) => API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.4), API.color(), r));
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? beacon(at, 1.4) : null; }
const doorAt = ([s, z]) => [s * (P.row - 1.7), z];

/* ---------- whoever is in ---------- */
// (which cells have somebody in them: the ones you are sent to look in at that aren't empty, and a few that you aren't)
const IN = [[1, 32, 'grey0', 1.9], [1, 23, 'grey1', 1.7], [-1, 32, 1, 2.3], [-1, 23, 2, 2.2], [1, 27.5, 3, 2.3], [1, 18.5, 0, 2.1]];
function peopleIn(){
  N.folk = IN.map(([s, z, look, back], i) => { const m = buildCivilian('prisoner', look), door = DOORS.findIndex((_, k) => P.doors[k][0] === s && P.doors[k][1] === z); m.userData.noBake = true; m.position.set(s * (P.row + back), 0, z + (i % 2 ? 0.5 : -0.4)); m.rotation.y = -s * Math.PI / 2 + (door < 0 ? (i % 2 ? 0.7 : -0.9) : 0); scene.add(m); return { m, anim: {}, door, who: door >= 0 && DOORS[door].lines ? DOORS[door].lines[0].who : '' }; });
}
const peopleOut = () => { for (const q of N.folk) scene.remove(q.m); N.folk = []; };
function seatSera(){ const A = frameOf(CELL.at), [x, z] = at2(A, CELL.her); const F = N.sera = makeFigure(SERA, x, z, A.yaw, { scene: true, empty: true }); if (F && F.target && F.target.saberHand) F.target.saberHand.visible = false; }   // (they took her saber when they brought her in)
const seraOut = () => { if (N.sera) dropFigure(N.sera); N.sera = null; };

/* ---------- the clerk at his desk: he writes, whoever comes in ---------- */
function seatHim(){
  const A = frameOf(DESK.at), [x, z] = at2(A, DESK.him), F = N.him = makeFigure(CLERK, x, z, A.yaw, { scene: true }); if (!F) return;
  F.busy = true; F.eyes = null; F.write = 1; N.pen = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.26, 6), new THREE.MeshStandardMaterial({ color: 0x2a2430, roughness: 0.5 })); N.pen.userData.noBake = true; scene.add(N.pen);
  F.lay = (dt) => {
    if (F.risen){ N.pen.visible = false; if (F.eyes) headTo(F.target.rig, F.eyes, 0.9); return; }
    const R = F.target.rig; sitRig(R, F.target.vis, DESK.stool, 1, { size: F.scale, lean: 0.3 });
    F.k = (F.k ?? 1) + ((F.write ? 1 : 0) - (F.k ?? 1)) * Math.min(1, dt * 4); const t = G.gt * 5, on = F.write ? 1 : 0, line = (G.gt * 0.16) % 1;
    const hand = inFrame(A, -0.2 + line * 0.42 * on, DESK.h + 0.13 + Math.abs(Math.sin(t)) * 0.012 * on, -0.42 + Math.sin(t * 1.7) * 0.015 * on, _p); handTo(R, 1, hand, 1, 0.8); handTo(R, -1, inFrame(A, 0.42, DESK.h + 0.1, -0.5, _q), 1, 0.8);
    N.pen.position.set(hand.x + 0.02, hand.y + 0.08, hand.z + 0.05); N.pen.rotation.set(0.5, 0, -0.35);
    headTo(R, F.eyes && !F.write ? F.eyes : inFrame(A, 0, DESK.h, -0.1, _q), 0.9);
  };
}
const himOut = () => { if (N.him) dropFigure(N.him); if (N.pen) scene.remove(N.pen); N.him = N.pen = null; };
function stepHim(dt, S){ const F = N.him; if (!F) return; F.talk = !!S && S.speaker === CLERK; stepFigure(F, dt); if (!F.risen) F.g.position.y = 0; }

/* ---------- the two who go tonight ---------- */
const WAY = [[0.1, -15], [-1.6, -12.6], [-5.4, -11.5]];   // (out of the office door, and to the nearest grate)
function kidsUp(){
  N.kids = [0, 1].map(i => { const m = buildCivilian('youngling', i ? 2 : 'dov'); m.userData.noBake = true; m.position.set(0.4 * i - 0.1, 0, -17.6 - i * 1.3); scene.add(m); return { m, anim: {}, i, k: 0, wait: i * 0.5, sink: 0, gone: false }; });
}
const kidsOut = () => { for (const q of N.kids) scene.remove(q.m); N.kids = []; };
function stepKids(dt){
  for (const q of N.kids){
    if (q.gone) continue; const p = q.m.position, h = playerPos(); let go = 0; if ((q.wait -= dt) > 0){ animateCivilian(q.m, q.anim, dt, false, STILL); continue; }
    const to = q.k < WAY.length ? WAY[q.k] : null;
    if (to){ const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), v = Math.min(d, 3.6 * dt); if (d < 0.08) q.k++; else { go = 1; p.x += dx / d * v; p.z += dz / d * v; q.m.rotation.y = Math.atan2(dx, dz); } }
    else {   // the one behind stops at the edge, because somebody is standing there who might not be a guard
      if (q.i && !q.told){ if (!q.stop){ q.stop = 1; q.t = 0; q.m.rotation.y = Math.atan2(h.x - p.x, h.z - p.z); } q.t += dt; if (once('child', WORDS.child)) q.t = 0; q.m.userData.talk = q.t < 1.4; if (q.t > 2.4 && (!commsBusy() || q.t > 9)) q.told = true; animateCivilian(q.m, q.anim, dt, false, STILL); continue; }
      const [gx, gz] = P.grates[2], dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz); if (d > 0.3){ go = 1; const v = Math.min(d, 2.6 * dt); p.x += dx / d * v; p.z += dz / d * v; q.m.rotation.y = Math.atan2(dx, dz); }
      if (d < 0.9){ q.sink += dt * 2.6; p.y = -q.sink * q.sink * 0.5; if (p.y < -1.7){ q.gone = true; q.m.visible = false; sfx(210, 0.25, 'triangle', 0.02, 90); } }
    }
    animateCivilian(q.m, q.anim, dt, go > 0, STILL);
  }
}

/* ---------- every frame of the mission ---------- */
export function updateWardensClerk(dt, def, i){
  const O = shared.clerk; if (!def || def.id !== CLERK_ID || !O) return;
  if (!N.on){ N.on = true; if (i > 1) N.open = [1, 1, 1]; if (i < 2){ peopleIn(); seatSera(); } }
  O.grates.forEach((g, k) => { if (i > 1 || API.set(k)){ if (!N.open[k]) SFX.heavy(V3(P.grates[k][0], 0.5, P.grates[k][1])); N.open[k] = Math.min(1, N.open[k] + dt * 1.8); } const e = N.open[k]; g.rotation.z = e * e * (3 - 2 * e) * 1.95; });
  const h = playerPos(), want = i === 0 ? [0, 2.9, h.z] : i === 3 ? O.lamp.at : null;
  if (!want && N.light){ releasePoolLight(N.light); N.light = null; } if (want && !N.light) N.light = holdPoolLight(0xffd8a0, 0, 16);
  if (N.light){ if (i === 0) N.light.position.set(0, 3.6, Math.max(12, Math.min(37, h.z - 2))); else N.light.position.set(want[0] - 0.2, want[1] + 0.7, want[2] + 0.9); N.light.intensity = (i === 0 ? 5 : 8) * (0.97 + 0.03 * Math.sin(G.gt * 9)); }
  if (!(dt > 0)) return;
  if (i > 1 && N.folk.length){ peopleOut(); seraOut(); }
  for (const q of N.folk){ const p = q.m.position; q.m.userData.talk = q.who && commsBusy() && N.talkT > 0 && N.talker === q.who; if (Math.abs(p.z - h.z) < 14) animateCivilian(q.m, q.anim, dt, false, STILL); } N.talkT = Math.max(0, (N.talkT || 0) - dt);
  if (N.sera && inHand() !== 'clerkcell'){ N.sera.look = Math.abs(h.z - CELL.at.z) < 9 && i === 0 ? h : null; stepFigure(N.sera, dt); }
  if (i === 3 && inHand() !== 'clerkdesk') stepHim(dt);
  if (N.kids.length) stepKids(dt);
}

/* ---------- the count ---------- */
const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
function dropDoors(){ for (const m of N.marks) if (m) API.unmark(m); N.marks = []; }
export const COUNT_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'count'; N.t = 0; N.looked = []; N.empty = 0; dropDoors(); N.marks = P.doors.map(d => beacon(doorAt(d))); },
  update(o, s, dt){
    N.t += dt; if (N.t > 1) once('start', WORDS.start); for (const m of N.marks) if (m) pulseMarker(m, dt, G.gt);
    if (N.st === 'count'){
      const n = N.looked.length; setObjectiveHud({ title: o.title, status: HUD.count + ' ' + n + ' / ' + DOORS.length, frac: n / DOORS.length });
      DOORS.forEach((D, k) => { if (N.looked.includes(k)) return; const id = 'cell' + k, [x, z] = doorAt(P.doors[k]); offerWork({ id, x, z, r: 2.2, kind: 'call', what: 'look' });
        if (takeCall(id)){ N.looked.push(k); if (N.marks[k]) API.unmark(N.marks[k]); N.marks[k] = null; sfx(520, 0.12, 'triangle', 0.02, 380); const lines = D.empty ? EMPTY[N.empty++] : D.lines; if (lines){ say(lines); N.talker = D.empty ? '' : lines[0].who; N.talkT = 3; } } });
      if (N.looked.length === DOORS.length && !commsBusy()){ N.st = 'last'; N.t = 1; once('sera', WORDS.sera); setMark(doorAt(P.sera)); }
      return false;
    }
    if (N.st === 'scene'){ if (inHand() !== 'clerkcell' && N.t > 0.4) N.st = 'over'; return false; }
    if (N.st === 'over') return true;
    if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: o.title, status: HUD.sera, frac: 1 });
    if (far(doorAt(P.sera)) > CELL.near || N.t < 1.6 || commsBusy() && N.t < 6) return false;
    setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand('clerkcell')) N.st = 'over'; return false;
  },
});
sceneBook('clerkcell', (_, S) => {
  const D = CELL, A = frameOf(D.at); if (!N.sera) seatSera(); const her = N.sera, eye = V3();
  return {
    D, A,
    step(dt){ if (her){ her.talk = S.speaker === SERA; her.look = playerPos(); stepFigure(her, dt); } if (S.mine) player.touch = { look: eye.copy(inFrame(A, D.her[0], 1.95, D.her[2], _p)) }; },
    end(){ player.touch = null; },
  };
});

/* ---------- the office ---------- */
const DESK_AT = [P.desk[0], P.desk[1] + 2.4];
export const DESK_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'walk'; N.t = 0; setMark(DESK_AT); if (!N.him) seatHim(); if (!N.kids.length) kidsUp(); say(WORDS.after); for (const q of N.kids) q.wait += 1.2; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.st === 'scene'){ if (inHand() !== 'clerkdesk' && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: o.title, status: HUD.desk, frac: null });
    if (far(DESK_AT) > DESK.near || N.t < 0.8) return false;
    setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand('clerkdesk')) N.st = 'over'; return false;
  },
});
sceneBook('clerkdesk', (_, S) => {
  const D = DESK, A = frameOf(D.at), ch = sceneChoice(D.choice), W = ch && twoWays(ch, D.ways); if (!N.him) seatHim(); const him = N.him, eye = V3(); if (!him) return null;
  let st = '', said = null, held = false, wrote = 0;
  return {
    D, A, get noSkip(){ return st === 'ask' || held; },   // (F still down from the answer goes past nothing)
    skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what, late){
      if (what === 'ask') st = 'ask';
      if (what === 'write'){ wrote = 2.2; for (let k = 0; k < 4 && late < 0.5; k++) setTimeout(() => sfx(1500 + k * 90, 0.07, 'triangle', 0.008, 900), k * 330); }
      if (what === 'take'){ him.risen = true; him.busy = false; him.target.vis.position.y = 0; const [x, z] = at2(A, D.risen); him.g.position.set(x, 0, z); him.g.rotation.y = A.yaw - 0.7; if (late < 0.5) SFX.whoosh(); }
      if (what === 'go'){ const [x1, z1] = at2(A, D.door), a = him.g.position; him.walk = { x0: a.x, z0: a.z, x1, z1, k: 0, t: 4.4 }; }
    },
    wait(){
      if (said) return false; if (!ch){ give(answer(D.choice) || 'dragged'); return false; }
      const k = askTwo(W, 1 / 60); if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); } return !said;
    },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null; wrote = Math.max(0, wrote - dt);
      // (he looks up for what is said to him, and goes on writing over what isn't)
      const p = playerPos(); him.write = wrote > 0 || S.t < 3.4 || S.speaker === 'DARTH VEXIS' ? 1 : 0; him.eyes = him.eyes || V3(); him.eyes.set(p.x, p.y + 2.0, p.z); him.look = him.risen && !him.walk ? p : null; stepHim(dt, S);
      if (S.mine){ const g = him.g.position; player.touch = { look: wrote > 0 ? inFrame(A, 0, D.h, -0.3, eye) : eye.set(g.x, him.risen ? 1.95 : 1.6, g.z) }; }
    },
    end(){ dropTwo(); shared.sceneAsk = null; player.touch = null; if (!said && ch){ settleChoice(ch, 'dragged'); said = 'dragged'; } N.took = said || answer(D.choice); if (N.took === 'dragged') himOut(); else { him.write = 1; him.eyes = null; } },
  };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});

const SCENES = ['clerkcell', 'clerkdesk'];
export function clearWardensClerk(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); dropDoors(); peopleOut(); seraOut(); himOut(); kidsOut(); if (N.light) releasePoolLight(N.light); N = FRESH(); player.touch = null;
}
export function skipWardensClerk(kind){
  if (!['clerkcount', 'clerkdesk'].includes(kind)) return false;
  if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropDoors(); dropComms(TAG); N.st = 'over'; return true;
}
export const clerkSpot = () => { if (N.markAt) return [N.markAt[0], N.markAt[1]]; const k = DOORS.findIndex((_, i) => !N.looked.includes(i)); return N.st === 'count' && k >= 0 ? doorAt(P.doors[k]) : null; };
export const wardensClerkApi = { state: clerkState, spots: P };   // tests (window.GAME.wardensClerk)
