// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST LAMP, played (data/last-lamp.js has both endings: the places, the words and the lenses). One objective, `lastlamp`: you light it, you do
// the one other thing there is to do, and then the scene, 'lastlamp', is all the rest of it. The places are chapter 14's
// (world/arenas/recuts/citadel-night.js, shared.nights) and The Lamp's, eight years on (world/arenas/farmhouse.js, shared.farm).

import * as THREE from 'three';
import { G, shared, player, solids } from '../state.js';
import { scene } from '../engine/renderer.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { groundAt, solidsChanged } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { FARM } from '../world/arenas/farmhouse.js';
import { NINE } from '../data/the-nine.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workHeld, workAny } from './handwork.js';
import { shareChapter } from './chapter-wire.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { LAST, LAST_IDS } from '../data/last-lamp.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindLastLamp(api){ API = { ...API, ...api }; }
const TAG = 'lastlamp', ID = 'lastlamp', STILL = 0.0009, RAPS = [0.5, 0.95], _p = new THREE.Vector3();
const FRESH = () => ({ on: false, D: null, L: null, st: '', t: 0, k: 0, said: false, kids: [], who: {}, mark: null, markAt: null, light: null, fill: null, lit: 0, want: 0, open: 0, swing: 0, rap: 0 });
let N = FRESH();
export const lastLampState = () => N;
const say = (lines) => comms(lines, { now: true, brisk: true, tag: TAG }), floor = (x, z) => groundAt(x, z, 1.4), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], floor(at[0], at[1]) + 0.05, API.color(), 0.7)) : null; }
const inD = ([x, z, yaw = 0]) => { const a = inFrame(N.D.at, x, 0, z, _p); return [a.x, a.z, N.D.at.yaw + yaw]; };
function shutDoor(on){ const q = shared.farm && shared.farm.shut; if (!q) return; const i = solids.indexOf(q); if (on === i >= 0) return; if (on) solids.push(q); else solids.splice(i, 1); solidsChanged(); }

/* ---------- who is there ---------- */
function kid(m, name, x, z, yaw, pace = 2.2){ scene.add(m); const q = { m, name, anim: {}, to: null, yaw, pace }; m.position.set(x, floor(x, z), z); m.rotation.y = yaw; N.kids.push(q); return q; }
function stepKid(q, dt){
  const p = q.m.position; let face = q.yaw;
  if (q.to){ const dx = q.to[0] - p.x, dz = q.to[1] - p.z, d = Math.hypot(dx, dz), m = Math.min(d, q.pace * dt); if (d > 0.03){ p.x += dx / d * m; p.z += dz / d * m; face = Math.atan2(dx, dz); } else q.to = null; }
  p.y += (floor(p.x, p.z) - p.y) * Math.min(1, dt * 14); q.m.rotation.y = turn(q.m.rotation.y, face, dt * 6); animateCivilian(q.m, q.anim, dt, false, STILL); q.m.userData.talk = commsSpeaker() === q.name;
}
function one([x, z], yaw){ const F = makeFigure('THE FIRST BLADE', x, z, yaw, { scene: true, empty: true }); if (!F) return null; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; F.g.position.y = floor(x, z); return N.who.one = F; }
function stepOne(dt){
  const F = N.who.one; if (!F) return; const g = F.g.position, h = playerPos(); F.talk = commsSpeaker() === F.name; F.look = V3(h.x, 1.75, h.z);
  if (F.away){ const dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, (F.pace || 2.2) * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else F.away = null; }
  else { F.walking = false; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(h.x - g.x, h.z - g.z), dt * 5); } g.y += (floor(g.x, g.z) - g.y) * Math.min(1, dt * 12); stepFigure(F, dt);
}
function dropAll(){ for (const q of N.kids) scene.remove(q.m); N.kids = []; for (const F of Object.values(N.who)) dropFigure(F); N.who = {}; }
function place(){
  dropAll(); N.L = N.D.shut ? shared.farm.lamp : shared.nights.lamp; N.L.g.position.set(...N.D.lamp); if (!N.D.shut){ shared.nights.chalk.set(27); shared.nights.dark = 0; }
  if (N.D.shut){ const F = shared.farm; if (F.cell) F.cell.show(false); F.chalk.set(30); if (F.marks) F.marks.set(27); shutDoor(true); }
  NINE.forEach((K, n) => { const [x, z] = inD(N.D.kids[n]), m = nineChild(K), a = N.D.at; kid(m, K.name, x, z, N.D.shut ? Math.atan2(-0.3 - x, 0.6 - z) : a.yaw + Math.PI); if (K.id === 'bex' && answer('bex') === 'taught') nineEyes(m); if (K.id === 'dov' && answer('bex') !== 'taught') nineHands(m); });
}

/* ---------- every frame of the mission ---------- */
const share = shareChapter('lastlamp', { N: () => N, keys: ['st', 'want', 'open'], into: () => { if (N.D.shut) shutDoor(!N.open); } });
export function updateLastLamp(dt, def){
  const key = def && Object.keys(LAST_IDS).find(k => LAST_IDS[k] === def.id); if (!key || !(LAST[key].shut ? shared.farm : shared.nights)) return;
  if (!N.on){ N.on = true; N.D = LAST[key]; N.light = holdPoolLight(0xffb060, 0, N.D.glow[1]); N.fill = holdPoolLight(0xffc890, 0, 13); place(); }
  if (!(dt > 0)) return; share(dt, def, 0); const h = playerPos(), [x, y, z] = N.D.lamp; for (const q of N.kids) stepKid(q, dt); stepOne(dt);
  if (N.D.shut) shared.room = Math.abs(h.x) < FARM.hx && Math.abs(h.z) < FARM.hz ? { hx: FARM.hx - 0.3, hz: FARM.hz - 0.3 } : null;
  N.lit += clamp(N.want - N.lit, -dt * 4, dt * 1.6); const k = clamp(N.lit, 0, 1) * (1 + Math.sin(G.gt * 11.3) * 0.035 + Math.sin(G.gt * 27.1) * 0.025); N.L.set(k);
  // (a little of the night comes in before it is lit, so that you can find it)
  if (N.light){ N.light.position.set(x - (N.D.shut ? 0.4 : 0), y + 1.1, z - 0.7); N.light.color.setHex(N.lit > 0.02 ? 0xffb060 : 0x86a8e0); N.light.intensity = N.lit > 0.02 ? N.D.glow[0] * k : 7; }
  if (N.fill){ const [fx, fy, fz, I] = N.D.fill; N.fill.position.set(fx, fy, fz); N.fill.intensity = I * k; }   // (what it does for a room, or a face in front of it)
  N.swing += clamp(N.open - N.swing, -dt, dt * 0.8); const w = N.swing * N.swing * (3 - 2 * N.swing);
  if (N.D.shut) shared.farm.door.rotation.y = w * 1.75; else shared.nights.leaf.forEach((g, n) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + (n ? 1 : -1) * w * 1.55; });
  if (N.rap){ const was = N.rap; N.rap += dt; for (const t of RAPS) if (was < t && N.rap >= t) SFX.knock(V3(FARM.door.x, 1.6, FARM.hz), 'wood', 1); if (N.rap > 2) N.rap = 0; }
}
function opened(){ N.open = 1; shutDoor(false); SFX.knock(playerPos(), 'wood', 0.5); sfx(90, 0.8, 'triangle', 0.03, 60); }
export const LASTLAMP_KIND = {
  cue: 'calm', music: () => ({ urgency: 0.1, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.k = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (!N.D) return false; if (N.st === 'scene'){ if (!inHand() && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); if (N.t > 1.2 && !N.said){ N.said = true; say(N.D.start); } const q = N.D.jobs[N.k];
    if (!q || N.k && commsBusy()){ setMark(null); setObjectiveHud(null); player.touch = null; if (!q && N.t > 0.8 && !commsBusy()) play(); return false; }
    const id = 'lastjob' + N.k; setMark(q.at); setObjectiveHud({ title: q.hud, status: '', frac: null }); offerWork({ id, x: q.at[0], z: q.at[1], r: q.r, kind: q.kind, what: q.what, time: q.time, trouble: false });
    const held = q.kind === 'hold' && workHeld(id); player.touch = held && q.eye ? { at: V3(...q.eye), look: V3(...q.eye), lean: 0.12, elbow: 0.4 } : null; if (q.what === 'lightlamp') N.want = workAny(id) ? 0.08 + 0.12 * Math.max(0, Math.sin(N.t * 23)) : 0;
    if (!takeCall(id)) return false; player.touch = null; if (q.what === 'lightlamp'){ N.want = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); } if (q.act === 'open') opened(); if (q.say) say(q.say); N.k++; N.t = 0; if (q.what === 'sitdown') play(); return false;
  },
};
function play(){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; player.touch = null; N.want = 1; if (!playInHand(ID)) N.t = 1; }

sceneBook(ID, (_, S) => {
  const D = N.D; if (!D) return null; atEase(); let sat = !!D.shut, up = false; const size = player.group.scale.x || 1;
  return { D, A: D.at,
    act(what){
      if (what === 'come'){ const o = one(inD(D.one.from), 0); if (o){ o.away = inD(D.one.to).slice(0, 2); o.pace = 3.4; } for (const c of D.two){ const m = makeEvacuee('youngling', c.seed); m.userData.noBake = true; m.rotation.order = 'YXZ'; const [x, z] = inD(c.from), q = kid(m, c === D.two[0] ? 'A CHILD' : '', x, z, D.at.yaw, 3.3); q.to = inD(c.to).slice(0, 2); q.guest = true; } }
      if (what === 'in') N.kids.filter(q => q.guest).forEach((q, n) => { q.pace = 1.7; q.to = inD([n ? 1.5 : 1.3, n ? 1.2 : 2.0]).slice(0, 2); q.yaw = D.at.yaw + Math.PI; });
      if (what === 'knock') N.rap = 0.001;
      if (what === 'open'){ up = true; sat = false; player.sit = null; player._sit = 0; if (S.me) S.stand(...D.stand); opened(); const o = one(inD(D.one.from), Math.PI); if (o){ o.g.position.x = inD(D.one.to)[0]; o.g.position.z = inD(D.one.to)[1]; } }
    },
    step(){
      const o = N.who.one, h = playerPos(), door = V3(FARM.door.x, 1.4, FARM.hz), to = D.shut ? N.rap || up ? door : null : o ? o.g.position : null;
      for (const q of N.kids) if (!q.to && to && !q.guest) q.yaw = Math.atan2(to.x - q.m.position.x, to.z - q.m.position.z);
      if (!S.mine) return; const c = N.kids.find(q => q.name === S.speaker), at = c || N.kids.find(q => q.guest);
      if (sat) player.sit = { high: FARM.seat, now: true, lean: 0.1, size };
      player.touch = { look: up ? V3(o ? o.g.position.x : door.x, 1.75, FARM.hz + 1.7) : N.rap ? door : c ? V3(c.m.position.x, 1.0, c.m.position.z) : D.shut ? V3(D.lamp[0], 1.2, D.lamp[2]) : S.speaker === 'THE FIRST BLADE' && o ? V3(o.g.position.x, 1.75, o.g.position.z) : at && at.guest ? V3(at.m.position.x, 1.0, at.m.position.z) : V3(h.x, 1.5, h.z - 6) };
    },
    end(){ player.touch = player.sit = null; player._sit = 0; } };
});

export function clearLastLamp(){
  if (!N.on) return; if (inHand() === ID) clearInHand(); dropComms(TAG); setMark(null); dropAll(); for (const l of [N.light, N.fill]) if (l) releasePoolLight(l); shared.room = null; player.touch = player.sit = null; N = FRESH();
}
export function skipLastLamp(k){ if (k !== 'lastlamp') return false; if (inHand() === ID) clearInHand(); setMark(null); dropComms(TAG); player.touch = player.sit = null; N.st = 'over'; return true; }
export const lastLampSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const lastLampApi = { state: lastLampState, spot: lastLampSpot };   // tests (window.GAME.last)
