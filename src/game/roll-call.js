// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NAMES COME BACK (data/roll-call.js): Pell in the pens and Joss in the Citadel, each called by the name the Ledger had for
// them. Pell's is a scene in your hands (game/in-hand.js) in front of the mission's own "take her with you" (game/endings.js
// BEFORE_TAKE); Joss's happens in the middle of the fight, and goes by itself in the end, so nobody can fail it.
//
// The Jedi's story only. Co-op: the host has both of them. The prompts reach the guests by themselves (game/handwork.js), and
// how Joss stands is told ('joss', game/story-wire.js); each screen hears Pell from where its own hero is.

import * as THREE from 'three';
import { G, player, enemies } from '../state.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian } from '../enemies/civilian.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { storyHero } from '../data/campaign.js';
import { humTune } from '../audio/hum.js';
import { CHILDREN, PELL as P, JOSS as J } from '../data/roll-call.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, commsBusy, clearComms } from './story.js';
import { BEFORE_TAKE, endingState } from './endings.js';
import { missionState } from './mission.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { tell, onTold, follows } from './story-wire.js';

const PELL = 'pell', JOSS = 'joss';
const FRESH = () => ({ key: '', called: false, wait: 0, humT: 0.6, heard: false, joss: null, st: 0, told: 0, tellT: 0 });
const R = FRESH();
export const rollState = () => R;
const tale = () => G.mode === 'play' && G.chapter >= 0 && storyHero() === 'jedi';
const say = (L, o) => comms(L.map(([who, s]) => ({ who, say: s })), { brisk: true, ...o });
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const foeWithin = (x, z, r) => enemies.some(e => !e.dead && !e.converted && Math.hypot(e.group.position.x - x, e.group.position.z - z) < r);

export function clearRollCall(){ if (R.joss) drop(); Object.assign(R, FRESH()); }

/* ---------- PELL ---------- */
const hers = (o) => !!(o && o.prize && o.prize.name === P.prize);
// the host: what the last child waits for before she can be taken along
BEFORE_TAKE.child = (o, s, dt) => {
  if (!tale() || !hers(o)) return null;
  s.mark.visible = inHand() !== PELL; if (!s.mark.visible) return P.call;
  if (R.called){ s.hush = false; return true; }
  const [x, z] = o.prize.at, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z), foes = foeWithin(x, z, P.clear);
  s.hush = d < P.clear && !foes;   // (nobody new comes while it is only the two of you)
  if (d > P.clear) return P.listen; if (foes) return P.guards; if (d > P.r) return P.call;
  offerWork({ id: PELL, x, z, r: P.r, kind: 'call', what: 'hername' }); R.wait += dt;
  if (takeCall(PELL) || R.wait > P.nag){ if (!playInHand(PELL, [x, z])) R.called = true; }
  return P.call;
};
sceneBook(PELL, ([x, z], S) => {
  const Q = endingState().prize, m = Q && Q.m; if (!m) return null;
  let up = false, come = 0;
  return {
    D: P.scene, A: { x, y: groundAt(x, z, 1), z, yaw: 0 },
    over: () => endingState().prize !== Q || endingState().taken,
    begin(){ if (!S.follows){ clearComms(); for (const e of [...enemies]) removeEnemy(e); enemies.length = 0; G.spawnQueue.length = 0; } },   // (whoever was still on the way: they come again with the alarm)
    act(what){
      if (what === 'kneel' && S.me) player.kneel = {};
      if (what === 'up') up = true;
      if (what === 'come'){ come = 1; if (S.mine) player.kneel = { reach: 1 }; }
    },
    step(dt){
      if (S.me && !player.kneel) player.kneel = S.mine && come ? { reach: 1 } : {};
      if (up){ Q.cower = Math.max(0, Q.cower - dt * 1.4); m.rotation.y = turn(m.rotation.y, 0, Math.min(1, dt * 5)); }
      if (come && m.position.z < z + 0.72) m.position.z += dt * 0.7;
    },
    end(){ Q.cower = 0; },
    done(){ R.called = true; },
  };
});
// every screen: her tune, until somebody is near enough to be looked at
function pell(dt, o){
  const Q = endingState().prize; if (!Q || endingState().taken || R.called || inHand()) return;
  const p = Q.m.position, me = playerPos(), d = Math.hypot(me.x - p.x, me.z - p.z);
  if (!R.wait && Q.cower === 1) Q.m.rotation.y = Math.PI * 0.86;   // (her back to it all, and her face to the wall)
  if (d < P.r) return;
  if ((R.humT -= dt) <= 0 && d < P.hum.near) R.humT = humTune({ x: p.x, y: p.y + 1.1, z: p.z }, P.hum) + P.hum.rest;
  if (!R.heard && d < P.heard.r && !commsBusy() && !follows()){ R.heard = true; say(P.heard.lines); }
}

/* ---------- JOSS: 0 not here · 1 he won't move · 2 he runs · 3 through the gate ---------- */
const his = (M, i) => J.on.includes(M.def.id) && i === J.i;
function sit(){
  const [x, z, yaw] = J.at, m = makeEvacuee('youngling', CHILDREN.joss.seed); m.rotation.order = 'YXZ'; m.userData.noBake = true;
  m.traverse(q => { if (q.isMesh) q.castShadow = true; }); m.position.set(x, groundAt(x, z, 1), z); m.rotation.y = yaw; scene.add(m);
  R.joss = { m, anim: {}, cower: 1, k: 0, mk: null, near: false, seen: false }; R.st = 1;
}
function drop(){ const q = R.joss; if (q.mk) removeMarker(q.mk); scene.remove(q.m); R.joss = null; }
function run(){ R.st = 2; R.tellT = 0; if (R.joss && R.joss.mk){ removeMarker(R.joss.mk); R.joss.mk = null; } }
function joss(dt, M){
  if (!R.st) sit(); const q = R.joss; if (!q) return;
  const p = q.m.position, [x, z] = J.at, k = M.s && M.o ? (M.s.prog || 0) / M.o.time : 0;
  if (R.st === 1){
    if (!follows()){
      if (!q.seen && k >= J.from && !commsBusy()){ q.seen = true; R.tellT = 0; say(J.seen); }
      const h = nearHero(x, z).pos; if (!q.near && q.seen && Math.hypot(h.x - x, h.z - z) < J.near && !commsBusy()){ q.near = true; say(J.number); }
      if (q.seen) offerWork({ id: JOSS, x, z, r: J.r, kind: 'call', what: 'hisname' });
      const you = takeCall(JOSS); if (you || k >= J.last){ say([...(you ? J.yours : J.his), ...J.runs], { now: true }); return run(); }
    }
    if (q.seen && !q.mk) q.mk = makeBeacon(x, z, p.y, J.color, 0.9);
    if (q.mk) pulseMarker(q.mk, dt, G.gt);
  } else {
    q.cower = Math.max(0, q.cower - dt * 2); q.hold = (q.hold ?? 1.2) - dt;   // (it takes him a moment)
    const to = J.path[q.k]; if (!to){ drop(); R.st = 3; return; }
    const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz); q.m.rotation.y = turn(q.m.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9));
    if (q.hold <= 0){ const v = Math.min(d, J.speed * dt); if (d > 0.01){ p.x += dx / d * v; p.z += dz / d * v; } p.y = groundAt(p.x, p.z, p.y + 0.6); if (d < 0.3) q.k++; }
  }
  animateCivilian(q.m, q.anim, dt, false, q.cower);
}
onTold(JOSS, ([st, seen]) => { if (st === 2 && R.st === 1) run(); if (R.joss && seen) R.joss.seen = true; });

/* ---------- once a frame, every screen (main.js), on the fight's own clock ---------- */
export function updateRollCall(dt){
  const M = missionState(); if (!tale() || !G.mission || !M.def) { if (R.key) clearRollCall(); return; }
  const o = M.def.objectives[Math.max(0, M.i)], key = M.def.id + M.i;
  if (R.key !== key){ const mid = R.st === 2 ? { joss: R.joss, st: 2 } : null; if (R.joss && !mid) drop(); Object.assign(R, FRESH(), { key }, mid); }   // (he runs on through the end of it)
  if (!(dt > 0)) return;
  if (hers(o)) pell(dt, o);
  if (R.st === 2 || his(M, M.i) && R.st < 3 && (follows() || M.o)) joss(dt, M);
  if (R.st && !follows() && (R.tellT -= dt) <= 0){ R.tellT = 1.2; tell(JOSS, [R.st, R.joss && R.joss.seen ? 1 : 0]); }
}
