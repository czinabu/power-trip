// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LIFT DOOR (data/lift-door.js has the words, the lenses and the numbers): an objective kind of its own, DOOR_KIND, before the
// Marshal in the ARC trooper's last chapter. A light comes down the spire, the squad stacks up on the door it will stop at,
// and the Captain, behind you, tells you what he never told anybody: a scene in your hands (game/in-hand.js).
//
// He is a squadmate from here to the end of the chapter (allies/company.js), at your back in the last fight: an objective with
// `captain` makes sure of him, however it was got to. The last order doesn't take him, and he is how you get through yours
// (boss/marshal-order.js, boss/order-reach.js).
//
// The light is drawn by every screen, out of where the objective is; the squad is the host's, as ever.

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { burst } from '../fx/particles.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { bringMate, mate } from '../allies/company.js';
import { handWalk, noteGuests } from '../allies/squad.js';
import { CAPTAIN } from '../data/allies.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, dropComms } from './story.js';
import { reachFor, shoulderOf } from './shoulder.js';
import { squadAt, letGo } from './bodies.js';
import { LIFT_DOOR as D } from '../data/lift-door.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff };
export function bindLiftDoor(api){ API = { ...API, ...api }; }
const TAG = 'liftdoor', FRONT = 2.76, SILL = 2.55, LIGHT = 0x4ad2ff, FRESH = () => ({ st: 'off', t: 0, y: D.lift.from, fall: 0, band: null, leaf: null, open: 0, mark: null, hold: 0, called: 0 });   // (FRONT, SILL: the spire's own door, world/arenas/relay-look.js)
let N = FRESH();
export const liftDoorState = () => N;
// the stack's own frame: -z at the door
export function doorFrame(){
  const m = shared.signalMast; if (!m) return null; const z = m.z - FRONT - D.off;
  return { x: m.x, y: groundAt(m.x, z, 3), z, yaw: Math.PI, door: { x: m.x, y: SILL, z: m.z - FRONT } };
}

/* ---------- the Captain ---------- */
const captain = () => mate(CAPTAIN.name);
function call(at, A){
  const p = inFrame(A, at[0], 0, at[1]), h = playerPos(), a = bringMate(CAPTAIN, p.x, p.z, Math.atan2(h.x - p.x, h.z - p.z)); if (!a) return null;
  a.story = true; a.hand = () => { const q = a.group.position, w = nearHero(q.x, q.z).pos, d = Math.atan2(w.x - q.x, w.z - q.z); a.group.rotation.y = d; return { face: d, still: true }; };
  return a;
}

export const DOOR_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.2, danger: false, focus: true }),
  begin(o){
    const A = doorFrame(); N.st = 'go'; N.t = 0; if (!A) return;
    call(D.him, A); const q = inFrame(A, D.door.you[0], 0, D.door.you[2]); N.mark = API.mark(makeBeacon(q.x, q.z, A.y, API.color(), 1.1)); comms(D.say, { now: true, brisk: true, tag: TAG });
  },
  update(o, s, dt){
    const A = doorFrame(); if (!A || N.st === 'over') return true;
    N.t += dt; if (N.st === 'scene'){ if (!inHand() && N.t > 0.5) N.st = 'over'; return false; }
    const q = inFrame(A, D.door.you[0], 0, D.door.you[2]), x = q.x, z = q.z, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    setObjectiveHud({ kicker: API.kick(), title: D.hud.title, as: D.hud.title, status: D.hud.status + ' · ' + Math.round(d) + ' M', frac: null });
    if (N.mark) pulseMarker(N.mark, dt, G.gt); if (d > D.near) return false;
    if (N.mark){ API.unmark(N.mark); N.mark = null; } N.st = 'scene'; N.t = 0; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('liftdoor', null)) N.st = 'over';
    return false;
  },
};

/* ---------- the scene ---------- */
const ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt), _p = new THREE.Vector3(), _q = new THREE.Vector3();
sceneBook('liftdoor', (arg, S) => {
  const A = doorFrame(); if (!A) return null; let k = 0, want = 0, posted = [], C = null, look = null;
  return {
    D: D.door, A, ready: true,
    begin(){
      C = captain(); if (S.follows) return;
      posted = squadAt(A, D.door.squad, 0, -3, () => true, C); C = C || call(D.him, A);
      if (C){ const p = inFrame(A, D.him[0], 0, D.him[1]); C.group.position.set(p.x, A.y, p.z); C.group.rotation.y = A.yaw + Math.PI; C.hand = () => ({ face: A.yaw + Math.PI, still: true, e: null }); posted.push(C); }
    },
    act(what, late){
      const now = late < 0.4, p = playerPos();
      if (what === 'stack'){ want = 1; if (now) setTimeout(() => SFX.knock(p, 'armor', 0.4), 420); }
      if (what === 'turn') look = C && C.group.position;
      if (what === 'front') look = null;
      if (what === 'count'){ const v = mate('SGT. VANT'); if (v && C && !S.follows) v.hand = () => { const q = v.group.position, c = C.group.position; return { face: Math.atan2(c.x - q.x, c.z - q.z), still: true }; }; if (now) hush(2, 0.5); }
      if (what === 'near'){ N.y = Math.min(N.y, 17); if (now) clunk(0.12); }
      if (what === 'open'){ N.fall = 1; if (now) SFX.knock(p, 'armor', 0.5); }
      if (what === 'back'){ want = 0; for (const a of posted) a.hand = a === C ? null : (m, h) => { const q = m.group.position, f = A.yaw + Math.PI, u = Math.sin(f), w = Math.cos(f); handWalk(m, q.x - u, q.z - w, 3, h, true); m.group.rotation.y = f; return { face: f, aim: { x: A.door.x, y: A.y + 1.6, z: A.door.z } }; }; }
    },
    step(dt){
      k = ease(k, want, dt, 2.4, 2); C = C || captain(); if (!C) return;
      shoulderOf(S.mine || !S.doer ? 'you' : S.doer.group || 'you', -1, _p); reachFor(C.group, -1, _p, k); C.group.userData.talk = S.speaker === 'THE CAPTAIN';
      if (S.mine) player.touch = look ? { look: _q.set(look.x, look.y + 2.1, look.z).clone() } : null;
    },
    end(){ player.touch = null; if (C){ reachFor(C.group, -1, null, 0); C.group.userData.talk = false; } letGo(posted); hush(0); N.fall = Math.max(N.fall, 1); },
  };
});
const clunk = (v) => { sfx(70, 0.5, 'sine', v, 44); sfx(190, 0.12, 'square', v * 0.25, 90); };

/* ---------- every screen, every frame: the light of it, down the spire, and the door ---------- */
function light(o, dt){
  const A = doorFrame(); if (!A) return;
  if (!N.band){
    const mat = new THREE.MeshBasicMaterial({ color: LIGHT, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    N.band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.5, 20, 1, true), mat); N.leaf = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.65), new THREE.MeshBasicMaterial({ color: 0xc8ecff, toneMapped: false, side: THREE.DoubleSide }));
    N.leaf.position.set(A.door.x, A.door.y, A.door.z - 0.04); N.leaf.scale.x = 0.001; N.leaf.visible = false; scene.add(N.band, N.leaf);
  }
  const L = D.lift, was = N.y; N.y = N.fall ? Math.max(SILL, N.y - dt * (L.wait - SILL) / L.last) : Math.max(L.wait, N.y - dt * L.rate);
  if ([27, 20.6].some(y => was > y && N.y <= y)) clunk(0.08);
  if (N.fall && N.y <= SILL){ if (!N.open){ clunk(0.2); burst(V3(A.door.x, A.door.y, A.door.z - 0.2), LIGHT, 20, 5, 3, 0.7); } N.open = Math.min(1, N.open + dt * 1.4); N.leaf.visible = true; N.leaf.scale.x = Math.max(0.02, 1.9 * N.open); }
  const m = shared.signalMast; N.band.position.set(m.x, N.y, m.z); const r = (N.y < 2 ? 2.4 : 2.2 - (N.y - 2) / 28 * 1.3) + 0.3; N.band.scale.set(r, 1, r); N.band.material.opacity = (0.55 + 0.25 * Math.sin(G.gt * 9)) * (1 - N.open);
}
export function updateLiftDoor(def, i, dt, live, guest){
  const o = def.objectives[i]; if (!o) return; if (guest && (o.kind === 'liftdoor' || o.captain)) noteGuests([CAPTAIN]);   // (so the host's Captain is the Captain here too: allies/squad.js)
  if (o.kind === 'liftdoor') return light(o, dt);
  if (N.band){ if (N.fall && (N.open < 1 || (N.hold += dt) < 6)) light(o, dt); else drop(); }
  // the last fight, whichever way it was got to: he is at your back
  if (o.captain && live && !guest && !captain() && N.called < 3){ const A = doorFrame(); N.called++; const a = A && call([0.4, 5.4], A); if (a) a.hand = null; }
}
function drop(){ for (const m of [N.band, N.leaf]) if (m){ scene.remove(m); m.geometry.dispose(); m.material.dispose(); } N.band = N.leaf = null; }
export function clearLiftDoor(){ if (inHand() === 'liftdoor') clearInHand(); dropComms(TAG); if (N.mark) API.unmark(N.mark); drop(); N = FRESH(); }
export const skipLiftDoor = () => { if (inHand() === 'liftdoor') clearInHand(); const a = captain(); if (a) a.hand = null; N.fall = 1; };
export const liftDoorSpot = () => { const A = doorFrame(); return A && [A.x, A.z]; };
export const liftDoorFrac = () => N.st === 'scene' ? 0.5 : N.st === 'over' ? 1 : 0;
