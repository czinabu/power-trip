// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SEVEN, played (data/seven.js has the mission, the words and the lenses; the place is world/arenas/recuts/seven.js, and hands over the
// lamp and the blankets as shared.seven). Two objectives of its own, with a duel between them:
//   sevenbeds  down the long room past nine children in bed, with Ilsa's count coming through the wall, and one of them up
//   (the duel) her run in three ways (game/her-run.js `waits`, `words`), and handed over at the last breath to 'sevenhand'
//   sevenlamp  the bench under the lamp, and the two of them on it: a scene in your hands (game/in-hand.js), 'sevenlamp'

import * as THREE from 'three';
import { G, shared, player, solids } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, solidsChanged } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { sitRig } from '../player/anim/sit.js';
import { handTo } from '../player/anim/touch.js';
import { headTo } from '../player/anim/kneel.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure, drawBlade } from './cast.js';
import { kneel, onHeels } from './kneeling.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { STANCES } from '../data/stances.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import { SEVEN_ID, HUD, COUNTS, WORDS, WHO, HAND, LAMP } from '../data/seven.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindSeven(api){ API = { ...API, ...api }; }
const TAG = 'seven', P = CUT_SPOTS.seven, ILSA = 'ILSA VENN', STILL = 0.0009, _p = new THREE.Vector3(), _q = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, kids: [], said: {}, counts: 0, hitT: 0, hit: 0, toma: false, her: null, mark: null, markAt: null, light: null, glow: null });
let N = FRESH();
export const sevenState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const way = () => answer('bex') || 'carried', far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); };
function setMark(at){
  if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = null;
  if (at) N.mark = API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.4), API.color(), 1.2));
}

/* ---------- nine of the thirteen beds ---------- */
const TOMA = 4, DOOR = [1.55, 12.5];   // (which bed is Toma's · where whoever is up stands, looking in at her)
function bedOrder(){ const w = WHO[way()], rest = NINE.filter(k => ![w, 'sefa', 'toma', 'harl'].includes(k.id)), by = (id) => NINE.find(k => k.id === id); return [by(w), by('sefa'), rest[0], rest[1], by('toma'), rest[2], rest[3], by('harl'), rest[4]]; }
function lie(q){ q.up = false; q.to = null; const [x, z] = P.beds[q.n], s = Math.sign(x); q.m.rotation.set(-Math.PI / 2, -s * Math.PI / 2, 0); q.m.position.set(x - s * 0.42, 0.8, z); blanket(q.n, true); }
function stand(q, x, z, yaw){ q.up = true; q.m.rotation.set(0, yaw, 0); q.m.position.set(x, 0, z); blanket(q.n, false); }
// drawn up over whoever is in it, or thrown back off them
function blanket(n, on){ const b = shared.seven && shared.seven.blankets[n], [x, z] = P.beds[n], s = Math.sign(x); if (!b) return; b.position.set(x - s * (on ? 0.36 : 0.78), on ? 0.74 : 0.64, z + (on ? 0 : 0.2)); b.scale.set(on ? 1 : 0.42, on ? 1 : 0.7, 1); b.rotation.y = on ? 0 : 0.3; }
function place(i){
  const w = WHO[way()]; for (const q of N.kids) scene.remove(q.m);
  N.kids = bedOrder().map((K, n) => { const q = { K, n, m: nineChild(K), anim: {}, up: false, to: null }; q.m.position.set(0, 0, 0); scene.add(q.m); animateCivilian(q.m, q.anim, 1 / 30, false, STILL); if (K.id === 'bex' && w === 'bex') nineEyes(q.m); if (K.id === 'dov' && w === 'dov') nineHands(q.m); lie(q); return q; });
  if (i < 1){ stand(N.kids[0], ...DOOR, Math.PI); blanket(TOMA, false); } else N.toma = true;
}
function stepKid(q, dt){
  if (!q.up) return; const p = q.m.position; let go = 0;
  if (q.to){ const dx = q.to[0] - p.x, dz = q.to[1] - p.z, d = Math.hypot(dx, dz), v = Math.min(d, 2.3 * dt); if (d < 0.06){ const f = q.then; q.to = null; if (f) f(); if (!q.up) return; } else { go = 1; p.x += dx / d * v; p.z += dz / d * v; q.m.rotation.y = Math.atan2(dx, dz); } }
  animateCivilian(q.m, q.anim, dt, go > 0, STILL);
}

/* ---------- Ilsa at the post: one, two, three, and nothing in the middle of it ---------- */
const POST = P.posts[1], CUTS = [[-0.5, 2.2], [0.75, 2.1], [0.1, 2.45]], BEAT = 0.5, REST = 2.1;   // (where each cut starts from, across and up · s from one to the next · and between one count and another)
function atPost(){
  const F = makeFigure(ILSA, POST[0] - 0.15, POST[1] + 1.75, Math.PI, { scene: true }); if (!F) return null; F.busy = true; F.grip = { L: 1, R: 1 }; if (F.target.saberHand) drawBlade(F.target, true); if (F.target.blade) F.target.blade.glow.material.color.setHex(STANCES.djemso.blade);   // (the form she fights you in)
  F.lay = () => {
    const u = N.hitT / BEAT, k = Math.min(2, Math.floor(u)), f = u < 3 ? u - k : 0, dn = f < 0.55 ? 0 : (f - 0.55) / 0.45, [sx, sy] = CUTS[u < 3 ? k : 0], e = dn * dn * (3 - 2 * dn), g = F.g.position;
    const x = sx + (0.12 - sx * 0.35 - sx) * e, y = sy + (1.35 - sy) * e, z = 0.45 + 0.35 * e;
    handTo(F.target.rig, 1, V3(g.x - x, g.y + y, g.z - z), 1); headTo(F.target.rig, V3(POST[0], 1.75, POST[1]), 1);
  };
  return F;
}
function post(dt){
  const F = N.her; if (!F) return; const was = N.hitT; N.hitT += dt; if (N.hitT > BEAT * 3 + REST) N.hitT = 0;
  for (let k = 0; k < 3; k++) if (was < BEAT * (k + 0.97) && N.hitT >= BEAT * (k + 0.97)){ N.hit++; const at = V3(POST[0], 1.6, POST[1] + 0.35); sparks(at, 0xff9a50, 7, 4, { life: 0.4, size: 0.16 }); SFX.saberHit(at, 0.55); }
  stepFigure(F, dt);
}
const herAway = () => { if (N.her) dropFigure(N.her); N.her = null; };

/* ---------- the door between them: shut while anybody is fighting, so nobody does it among the beds ---------- */
function door(dt, i){
  const D = shared.seven.door, h = playerPos().z, want = i === 1 && (D.shut || h < 10.6);
  if (want !== D.shut){ D.shut = want; if (want) solids.push(...D.solids); else for (const s of D.solids){ const n = solids.indexOf(s); if (n >= 0) solids.splice(n, 1); } solidsChanged(); SFX.heavy(V3(0, 2, 12.6)); }
  D.k = Math.max(0, Math.min(1, D.k + (D.shut ? dt : -dt) * 2.2)); for (const q of D.leaves){ q.visible = D.k > 0; q.position.x = q.userData.s * (3.5 - 2.35 * D.k * D.k * (3 - 2 * D.k)); }
}

/* ---------- every frame of the mission ---------- */
export function updateSeven(dt, def, i){
  const O = shared.seven; if (!def || def.id !== SEVEN_ID || !O) return;
  if (!N.on){ N.on = true; place(i); if (i < 1) N.her = atPost(); }
  if (!N.light && (N.light = holdPoolLight(0xffc070, 0, 15))) N.light.position.set(O.lamp.at[0], O.lamp.at[1] + 0.55, O.lamp.at[2] - 0.9);
  if (N.light) N.light.intensity = 7 * (0.94 + 0.06 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3));
  if (i === 1 && !N.glow && (N.glow = holdPoolLight(0xff6a2a, 0, 30))) N.glow.position.set(0, 3.2, -22); if (N.glow){ N.glow.intensity = 11 * (0.9 + 0.1 * Math.sin(G.gt * 2.3)); if (i !== 1){ releasePoolLight(N.glow); N.glow = null; } }
  if (!(dt > 0)) return; door(dt, i); if (i > 0) herAway(); else if (!G.cutscene) post(dt);
  if (inHand() !== 'sevenlamp') for (const q of N.kids) stepKid(q, dt);
}

/* ---------- down the long room ---------- */
const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
export const BEDS_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'beds'; N.t = 0; },
  update(o, s, dt){
    N.t += dt; const h = playerPos(), q = N.kids[0], quiet = !commsBusy(); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    if (N.t > 1) once('start', WORDS.start);
    // (each in its turn, however fast you walk)
    if (N.counts < COUNTS.length && h.z < COUNTS[N.counts] && N.said.start && quiet){ N.counts++; if (N.counts !== 2) say(WORDS.count, { now: false }); }
    if (!N.toma){
      const [x, z] = P.beds[TOMA], at = [x + 1.9, z]; setMark(TOMA_AT); setObjectiveHud({ title: HUD.beds, status: HUD.toma, frac: null });
      offerWork({ id: 'seventoma', x: at[0], z: at[1], r: 2.2, kind: 'hold', what: 'tuckin', time: 0.9 });
      if (takeCall('seventoma')){ N.toma = true; blanket(TOMA, true); sfx(320, 0.25, 'triangle', 0.02, 180); say(WORDS.toma, { now: false }); }
      return false;
    }
    if (h.z < 20.5 && quiet && once('cold', WORDS.cold[answer('daybook') || 'took'])) return false;
    if (N.st === 'beds'){
      setMark(DOOR); setObjectiveHud({ title: HUD.beds, status: HUD.out, frac: null });
      if (far(DOOR) < 3.2 && quiet){ N.st = 'up'; N.t = 0; q.m.rotation.y = Math.atan2(h.x - DOOR[0], h.z - DOOR[1]); say(WORDS.up[way()]); }
      return false;
    }
    if (N.st === 'up'){ setMark(null); setObjectiveHud({ title: HUD.beds, status: '8 OF 9', frac: 8 / 9 }); if (N.t < 1 || !quiet) return false; N.st = 'hall'; N.t = 0; toBed(q); }
    setMark(HALL); setObjectiveHud({ title: HUD.hall, status: '9 OF 9', frac: 1 });
    return h.z < 10.2 && N.t > 0.5;
  },
});
const HALL = [0, 8.5], TOMA_AT = [P.beds[TOMA][0] + 1.9, P.beds[TOMA][1]];
function toBed(q){ const [x, z] = P.beds[q.n]; q.to = [0.6, 15]; q.then = () => { q.to = [x + 2.0, z]; q.then = () => lie(q); }; }

/* ---------- after it: she is on her knees in the circle ---------- */
const frameOf = (at) => ({ x: at.x, y: 0, z: at.z, yaw: at.yaw }), smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
sceneBook('sevenhand', (_, S) => {
  const D = HAND, A = frameOf(D.at), her = makeFigure(ILSA, A.x, A.z, A.yaw, { scene: true }); let up = 0, reach = 0, ask = false; if (!her) return null;
  if (her.target.saberHand) her.target.saberHand.visible = false;
  const clasp = () => inFrame(A, ...D.clasp, _p);
  return {
    D, A,
    act(what, late){ if (what === 'offer') ask = true; if (what === 'up'){ ask = false; up = 0.001; if (late < 0.5) SFX.uiHover(); } },
    step(dt){
      if (up) up = Math.min(1, up + dt / 0.9);
      her.busy = up < 1; her.talk = S.speaker === ILSA; her.look = up >= 1 ? playerPos() : null; stepFigure(her, dt);
      const R = her.target.rig, k = smooth(up);
      if (k < 1){ const y0 = her.target.vis.position.y; kneel(her); onHeels(her); if (k > 0){ const J = [R.legL, R.legR]; for (const L of J){ L.hip.rotation.x *= 1 - k; L.knee.rotation.x *= 1 - k; L.ank.rotation.x *= 1 - k; } her.target.vis.position.y *= 1 - k; } R.head.rotation.x = S.i < 1 ? 0.35 : -0.28; }
      else her.target.vis.position.y = 0;
      reach += ((ask || up && up < 1 ? 1 : 0) - reach) * Math.min(1, dt * 6); const c = clasp(); c.y += 0.35 * k; if (reach > 0.02) handTo(R, 1, c, reach);
      if (S.mine) player.touch = ask || up && up < 1 ? { at: c.clone().setY(c.y + 0.03), look: inFrame(A, 0, 1.25 + 0.7 * k, 0, _q).clone(), lean: 0.22 * (1 - k), elbow: 0.3 } : { look: inFrame(A, 0, up ? 1.95 : 1.25, 0, _q).clone() };
    },
    end(){ dropFigure(her); player.touch = null; },
  };
});

/* ---------- the bench under the lamp ---------- */
const BENCH = [0, LAMP.at.z - 1.6];
let waiting = null;   // (she is sat there already, when you come in)
function sitHer(dt, S){
  const F = waiting; if (!F) return; F.busy = true; F.talk = !!S && S.speaker === ILSA; F.look = null; stepFigure(F, dt); F.g.position.y = 0;
}
function seatHer(){
  const A = frameOf(LAMP.at), [hx, , hy] = LAMP.her, at = inFrame(A, hx, 0, 0.02, _p), F = waiting = makeFigure(ILSA, at.x, at.z, A.yaw + hy, { scene: true }); if (!F) return;
  F.lay = () => { const R = F.target.rig; sitRig(R, F.target.vis, P.bench, 1, { size: F.scale, lean: 0.16 }); const p = playerPos(); headTo(R, F.eyes || V3(p.x, p.y + (player.sit ? 1.6 : 2.05), p.z), 0.9); };
}
const herUp = () => { if (waiting) dropFigure(waiting); waiting = null; };
export const LAMP_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'walk'; N.t = 0; setMark(BENCH); if (!waiting) seatHer(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.st === 'scene'){ if (inHand() !== 'sevenlamp' && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); sitHer(dt); setObjectiveHud({ title: o.title, status: HUD.back, frac: null });
    if (far(BENCH) > LAMP.near || N.t < 0.8) return false;
    setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand('sevenlamp')) N.st = 'over'; return false;
  },
});
sceneBook('sevenlamp', (_, S) => {
  const w = way(), D = { ...LAMP, you: LAMP.stand, beats: [...LAMP.open, ...LAMP.mid[w], ...LAMP.close] }, A = frameOf(LAMP.at), q = N.kids[0], eye = V3(); if (!waiting) seatHer();
  let sat = false, mask = null, kid = 0;
  const seat = () => { sat = true; S.stand(LAMP.you[0], null, LAMP.you[2], -0.4); player.sit = { high: P.bench, now: true, lean: 0.14 }; };
  return {
    D, A,
    act(what, late){
      if (what === 'sat' && S.me) seat();
      if (what === 'come'){ const [x0, z0] = LAMP.child.from, [x1, z1] = LAMP.child.to, a = inFrame(A, x0, 0, z0, _p); stand(q, a.x, a.z, Math.PI); const b = inFrame(A, x1, 0, z1, _q); q.to = [b.x, b.z]; q.then = () => { q.m.rotation.y = 0; }; kid = 1; }
      if (what === 'morning'){ herUp(); kid = 0; q.to = null; lie(q); sat = false; player.sit = null; player._sit = 0; if (S.me) S.stand(0.95, null, 1.4, 0.25);
        const a = inFrame(A, LAMP.masked[0], 0, LAMP.masked[1], _p); mask = makeFigure('THE INQUISITOR', a.x, a.z, A.yaw + Math.PI, { scene: true, empty: true }); }
      if (what === 'go' && mask){ const a = mask.g.position, b = inFrame(A, ...[LAMP.gone[0], 0, LAMP.gone[1]], _q); mask.walk = { x0: a.x, z0: a.z, x1: b.x, z1: b.z, k: 0, t: 5.4 }; }
    },
    step(dt){
      const p = playerPos(), said = S.speaker, small = q.K.name;
      if (waiting) waiting.eyes = kid && (said === small || said === ILSA) ? V3(q.m.position.x, 1.2, q.m.position.z) : null; sitHer(dt, S);
      for (const c of N.kids) stepKid(c, dt); q.m.userData.talk = said === small;
      if (mask){ mask.talk = said === ILSA; if (!mask.walk && !mask.left) mask.look = p; if (mask.walk) mask.left = true; if (mask.left && !mask.walk) mask.g.visible = false; stepFigure(mask, dt); }
      if (!S.mine) return;
      if (sat && waiting) inFrame(A, LAMP.her[0], 1.62, 0.1, eye); else if (mask) eye.set(mask.g.position.x, 2.3, mask.g.position.z); else if (waiting) inFrame(A, LAMP.her[0], 1.6, 0.1, eye);
      if (kid && said === small) eye.set(q.m.position.x, 1.2, q.m.position.z); player.touch = { look: eye };
    },
    end(){ herUp(); if (mask) dropFigure(mask); player.touch = player.sit = null; player._sit = 0; q.to = null; lie(q); },
  };
});

const SCENES = ['sevenhand', 'sevenlamp'];
export function clearSeven(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); herAway(); herUp(); for (const l of [N.light, N.glow]) if (l) releasePoolLight(l); for (const q of N.kids) scene.remove(q.m); N = FRESH(); player.touch = null;
}
export function skipSeven(kind){
  if (!['sevenbeds', 'sevenlamp'].includes(kind)) return false;
  if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); if (kind === 'sevenbeds'){ N.toma = true; for (const q of N.kids) lie(q); } else herUp();
  return true;
}
export const sevenSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const sevenApi = { state: sevenState, place, her: () => waiting };   // tests (window.GAME.seven)
