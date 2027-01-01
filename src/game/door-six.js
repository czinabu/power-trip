// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR, FOR SOMEBODY WHO WALKED AWAY (data/door-six.js has the words, the places and the lenses). The port, the tone, the charge and
// the walker are game/open-door.js; here is what comes before them and after:
//
//   doorroad   up the road to the dyke in the half dark, with your blade put out, and then 'doorkast'
//   doorfire   the fire behind the dyke, and 'doorfire'
//
// And the Knight, who wears the Jedi of this save (data/cast.js KNIGHT_LOOK).

import * as THREE from 'three';
import { G, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase, bladeLit } from '../player/holster.js';
import { loadPicks } from '../player/mesh.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { startBattleFx } from '../fx/battle.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { fireBolt } from '../enemies/bolts.js';
import { lookFromPicks, wornPicks } from '../data/customize.js';
import { KNIGHT_LOOK } from '../data/cast.js';
import { allies } from '../allies/squad.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { comms, dropComms, commsBusy } from './story.js';
import { shareChapter, following } from './chapter-wire.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { castBody, stepBody, dropBody, unarm } from './bodies.js';
import { crossOver } from './side-trade.js';
import { drawBlade } from './cast.js';
import { handTo } from '../player/anim/touch.js';
import { cmd, lost, rollArg } from './open-door.js';
import { DOOR_ID, KNIGHT, KAST, HUD, ROAD, DARK, MEET, FIRE } from '../data/door-six.js';
import { WICK, NEEDLE, SERA } from '../data/open-door.js';

KNIGHT_LOOK.of = () => ({ jedi: lookFromPicks({ jedi: wornPicks(loadPicks()).jedi }).jedi });

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindDoorSix(api){ API = { ...API, ...api }; }
const TAG = 'doorsix', SCENES = ['doorkast', 'doorfire'], KINDS = ['doorroad', 'doorfire'], _p = new THREE.Vector3(), LOOKS = [0xa8482e, 0x46587c, 0x7c4f86, 0x8f7a3a, 0x3f7f86, 0x5c6066];
const FRESH = () => ({ on: false, i: -1, st: '', t: 0, said: {}, men: [], mark: null, dark: false, litT: 0, shotT: 0, fire: null });
let N = FRESH();
export const doorSixState = () => N;
const say = (lines) => comms(lines, { now: true, brisk: true, tag: TAG }), once = (k, lines) => { if (N.said[k]) return false; N.said[k] = true; say(lines); return true; };
function setMark(at){ if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 1.4), API.color(), 1.4)) : null; }
const inD = (D, [x, z, yaw = 0]) => { inFrame(D.at, x, 0, z, _p); return [_p.x, _p.z, D.at.yaw + yaw]; };
const hide = (on, names) => { for (const a of allies) if (names.includes(a.def.name)) a.group.visible = !on; };

/* the men on the dyke, before any of them know who you are */
function sentries(on){
  if (on && !N.men.length) N.men = ROAD.men.map(([x, z], i) => castBody({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: LOOKS[i % 6], door: true, variant: i % 4 }, x, z, Math.PI));
  if (!on){ for (const F of N.men) if (F) dropBody(F); N.men = []; }
}
// over your head, and never at it
function warn(){
  const h = playerPos(), F = N.men[Math.floor(Math.random() * N.men.length)]; if (!F) return; const p = F.g.position, from = V3(p.x, p.y + 1.45, p.z), to = V3(h.x + (Math.random() - 0.5) * 3, h.y + 2.9 + Math.random(), h.z);
  fireBolt(from, to.sub(from), 44, 0, true); SFX.squadShot(from, 'heavy');
}
/* the fire, behind the dyke */
function lightFire(on){
  if (!on){ if (N.fire){ scene.remove(N.fire.g); releasePoolLight(N.fire.light); N.fire = null; } return; }
  if (N.fire) return; const g = new THREE.Group(), y = groundAt(FIRE.at.x, FIRE.at.z, 1.4), wood = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 }), glow = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9 });
  for (let k = 0; k < 6; k++){ const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.72, 7), wood); m.position.y = 0.16; m.rotation.set(1.15, k * Math.PI / 3, 0, 'YXZ'); m.castShadow = true; g.add(m); }
  const flames = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17 - k * 0.035, 0.62 - k * 0.1, 7), glow); m.position.set([0, 0.12, -0.1][k], 0.36, [0, 0.07, -0.05][k]); g.add(m); return m; });
  g.traverse(o => { o.userData.noBake = o.userData.noOutline = o.userData.passThrough = true; }); g.position.set(FIRE.at.x, y, FIRE.at.z); scene.add(g);
  const light = holdPoolLight(0xff9a48, 11); if (light) light.position.set(FIRE.at.x, y + 1.0, FIRE.at.z); N.fire = { g, flames, light };
}
function stepFire(){ const F = N.fire; if (!F) return; F.flames.forEach((m, k) => { m.scale.set(1, 0.85 + Math.sin(G.gt * (9 + k * 2.3) + k * 2) * 0.22, 1); m.rotation.y = G.gt * (1.2 + k); }); if (F.light) F.light.intensity = 7.5 + Math.sin(G.gt * 11) * 0.7 + Math.sin(G.gt * 17.3) * 0.5; }

/* ---------- every frame ---------- */
const share = shareChapter('doorsix', { N: () => N, keys: ['st'], into: (_, N0, first) => { if (first) atEase(); } });
// a blade lit on the road is shot over, on the screen of whoever lit it
function shoo(dt, lit){ if (!lit){ N.litT = 0; return; } N.litT += dt; if (N.litT > ROAD.shy && (N.shotT -= dt) <= 0){ N.shotT = ROAD.every * (0.6 + Math.random() * 0.6); warn(); } }
export function updateDoorSix(dt, def, i){
  if (!def || def.id !== DOOR_ID) return; N.on = true; const last = def.objectives.length - 1;
  if (N.i !== i){ if (N.i === 0 && i === def.ahead) startBattleFx(0x4aa8ff); N.i = i; sentries(i === 0); lightFire(i === last); const m = i === 0 ? DARK.road : i === last ? DARK.fire : null; if (m || N.dark) setMood(m); N.dark = !!m; if (m) MOOD.k = 1; }
  if (!(dt > 0)) return; share(dt, def, i); if (following() && i === 0 && N.st === 'on') shoo(dt, bladeLit()); for (const F of N.men) if (F) stepBody(F, dt, { face: Math.PI, look: playerPos() }); stepFire();
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.15, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }
const through = (dt) => { N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st !== 'scene') return null; if (N.t > 0.4) N.st = 'over'; return false; };
export const DOORROAD_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.said = {}; N.litT = 0; atEase(); setMark(ROAD.to); },
  update(o, s, dt){
    const r = through(dt); if (r !== null) return r; if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const h = playerPos(), lit = bladeLit(); setObjectiveHud({ title: lit ? HUD.lit : HUD.road, status: '', frac: null, warn: lit });
    if (N.t > 1.2) once('begin', ROAD.begin);
    if (lit) once('lit', ROAD.lit); else if (N.litT > 0.5) once('out', ROAD.out); shoo(dt, lit);
    if (h.z > (ROAD.start[1] + ROAD.to[1]) / 2 && !commsBusy()) once('half', ROAD.half);
    if (!lit && N.said.half && !commsBusy() && player.grounded && Math.hypot(h.x - ROAD.to[0], h.z - ROAD.to[1]) < ROAD.near) staged('doorkast');
    return false;
  },
});
export const DOORFIRE_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; atEase(); setMark([FIRE.at.x, FIRE.at.z - 1.8]); },
  update(o, s, dt){
    const r = through(dt); if (r !== null) return r; if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: HUD.fire, status: '', frac: null });
    const h = playerPos(); if (player.grounded && Math.hypot(h.x - FIRE.at.x, h.z - FIRE.at.z) < FIRE.near) staged('doorfire'); return false;
  },
});

/* ---------- the scenes ---------- */
sceneBook('doorkast', (_, S) => {
  const D = MEET, A = { ...D.at, y: groundAt(D.at.x, D.at.z, 1.4) }, [x, z, yaw] = inD(D, D.kast.from), F = castBody(KAST, x, z, yaw); atEase(); sentries(true); let to = null, near = true;
  const glow = holdPoolLight(0x5ad2ff, 6), hilt = player.saberHand, was = hilt ? hilt.visible : true; if (F && F.target) drawBlade(F.target, true); SFX.ignite('makashi', V3(x, 1.4, z));
  const go = (p) => { to = inD(D, p); };
  // the blade held across in front of your throat, whatever the arm does (frame: MEET.hold, MEET.across)
  let k = 1; const Q = new THREE.Quaternion();
  if (F && F.target) F.lay = (dt) => {
    k = Math.max(0, Math.min(1, k + (near ? dt : -dt) * 2.6)); if (!(k > 0)) return; const R = F.target.rig, H = F.target.saberHand, a = D.hold, b = D.across, p = V3(A.x + a[0], A.y + a[1], A.z + a[2]);
    handTo(R, 1, p, k, 0.7); if (!near || !H || !H.parent) return; const L = F.target.saberBladeRoot; H.updateWorldMatrix(true, true);
    const inv = H.parent.matrixWorld.clone().invert(), now = F.target.blade.blade.getWorldPosition(V3()).sub(L.getWorldPosition(V3())).transformDirection(inv);   // (in the hand's own space: the right hand may be mirrored)
    H.quaternion.premultiply(Q.setFromUnitVectors(now, V3(b[0], b[1], b[2]).transformDirection(inv)));
  };
  return { D, A,
    act(what){
      if (what === 'took' && hilt) hilt.visible = false;
      if (what === 'front'){ near = false; if (F && F.target) drawBlade(F.target, false); sfx(260, 0.5, 'sine', 0.05, 60); go(D.kast.front); }
      if (what === 'back' && hilt){ hilt.visible = was; SFX.knock(playerPos(), 'armor', 0.3); }
      if (what === 'go') go(D.kast.go);
    },
    step(dt){
      const h = playerPos();
      if (F){
        const g = F.g.position; let face = Math.atan2(h.x - g.x, h.z - g.z);
        if (to){ const dx = to[0] - g.x, dz = to[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 2.3 * dt); if (d > 0.05){ g.x += dx / d * v; g.z += dz / d * v; if (d > 0.4) face = Math.atan2(dx, dz); } else to = null; }
        g.y = groundAt(g.x, g.z, 1.4); stepBody(F, dt, { face, rate: 7, look: V3(h.x, h.y + 1.7, h.z), talk: S.speaker === KAST });
        if (glow){ glow.position.set(h.x - 0.45, h.y + 1.75, h.z + 0.55); glow.intensity = near ? 5 + Math.sin(G.gt * 23) * 0.4 : Math.max(0, glow.intensity - dt * 14); }
      }
      if (S.mine) player.touch = { look: near || !F ? V3(h.x, 1.75, h.z + 6) : V3(F.g.position.x, 1.75, F.g.position.z) };
    },
    end(){ player.touch = null; if (hilt) hilt.visible = was; if (F) dropBody(F); releasePoolLight(glow); },
  };
});
sceneBook('doorfire', (_, S) => {
  const q = rollArg(), D = { ...FIRE, beats: FIRE.beats(q, cmd()) }, A = { ...FIRE.at, y: groundAt(FIRE.at.x, FIRE.at.z, 1.4) }, C = cmd(), X = {}, names = { cmd: C, wick: q.wick ? null : WICK, needle: q.needle ? null : NEEDLE, sera: SERA, knight: KNIGHT };
  atEase(); lightFire(true); for (const k in names) if (names[k]){ const [x, z] = inD(D, FIRE.who[k]); X[k] = castBody(names[k], x, z, Math.atan2(A.x - x, A.z - z)); if (X[k] && k !== 'sera' && k !== 'knight') unarm(X[k]); } hide(true, Object.values(names));
  let ward = 0;
  return { D, A, act(what, late){ if (what === 'ward'){ ward = 1; crossOver(); if (late < 0.5) sfx(180, 0.9, 'sine', 0.05, 320); } },
    step(dt){
      const h = playerPos(), fire = V3(A.x, A.y + 0.4, A.z), at = Object.keys(X).find(k => X[k] && names[k] === S.speaker), sp = at && X[at].g.position; ward = Math.max(0, ward - dt * 0.42);
      for (const k in X) if (X[k]){ const p = X[k].g.position, on = sp && sp !== p ? V3(sp.x, 1.7, sp.z) : S.speaker === 'YOU' || sp === p ? V3(h.x, h.y + 1.65, h.z) : fire; stepBody(X[k], dt, { look: on, talk: at === k }); }
      if (S.mine) player.touch = ward > 0 ? { at: V3(h.x + 0.12, h.y + 1.5, h.z + 0.62), look: V3(h.x, 1.6, h.z + 3), elbow: 0.4 } : { look: sp ? V3(sp.x, 1.7, sp.z) : fire };
    },
    end(){ crossOver(); player.touch = null; for (const k in X) if (X[k]) dropBody(X[k]); hide(false, Object.values(names)); } };
});

export function clearDoorSix(){ if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); if (N.dark) setMood(null); sentries(false); lightFire(false); N = FRESH(); player.touch = null; }
export function skipDoorSix(k){ if (!KINDS.includes(k)) return false; if (k === 'doorfire') crossOver(); if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); player.touch = null; N.st = 'over'; return true; }
export const doorSixSpot = (o) => o.kind === 'doorroad' ? ROAD.to : [FIRE.at.x, FIRE.at.z - 1.8];
export const doorSixApi = { state: doorSixState, lost };   // tests (window.GAME.doorSix)
