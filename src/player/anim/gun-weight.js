// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WEIGHT OF THE ARC TROOPER'S GUNS — a shot drives the stock into his shoulder: the chest rocks back, the gun side is
   pushed round and the helmet nods after it, then he settles (a spring; how hard each gun hits is data/gun-weight.js).
   Holding the trigger, he leans into it. It goes on last, over the finished pose, and comes off again before the next
   one is worked out, so the pose code never sees it. The VENT is here too: when he vents, and how far through he is. */

import { GUN_WEIGHT, BODY_KICK, VENT_ACT } from '../../data/gun-weight.js';
import { G, player, isTrooper, isMando } from '../../state.js';
import { gunId } from '../gun-moves.js';
import { puff, sparks } from '../../fx/ink.js';
import { sfx } from '../../audio/sfx.js';
import { V3, clamp, rand } from '../../utils.js';

const key = () => player.weapon === 'launcher' ? 'launcher' : player.weapon === 'pistols' ? 'pistols' : gunId() || 'burst';
const K = { x: 0, v: 0, side: 1, lean: 0, on: null, c: 0, t: 0, y: 0, h: 0 };

// a shot (mando/weapons.js, gadgets.js launchAtRocket, trooper/setups.js): `side` -1 for the off-hand pistol
export function gunKick(side = 1, mul = 1){
  if (!isTrooper()) return;
  const W = GUN_WEIGHT[key()] || GUN_WEIGHT.burst;
  K.v += W.kick * mul * (player.blockHeld || player.zoom ? 0.75 : 1) * Math.sqrt(BODY_KICK.stiff) * 2;
  K.side = side;
  if (player.ventAct) player.ventAct = null;   // (a shot ends the vent's hands)
}
export function gunWeightOff(){
  const R = K.on;   // (whichever body it was laid on: a stand-in may be posed in between)
  if (!R) return;
  R.chest.rotation.x -= K.c; R.chest.rotation.y -= K.y; R.torso.rotation.x -= K.t; R.head.rotation.x -= K.h;
  K.on = null;
}
export function gunWeight(dt, R){
  updateVentAct(dt);
  const B = BODY_KICK, on = isTrooper() && G.mode === 'play' && !G.cutscene;
  if (!on){ K.x = K.v = K.lean = 0; return; }
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++){ K.v += (-B.stiff * K.x - B.damp * K.v) * h; K.x += K.v * h; }
  K.x = clamp(K.x, -0.5, B.most);
  const W = GUN_WEIGHT[key()] || GUN_WEIGHT.burst;
  K.lean += ((player.firing && !player.overheat ? W.lean : 0) - K.lean) * Math.min(1, dt * 7);
  if (Math.abs(K.x) < 1e-4 && Math.abs(K.v) < 1e-3 && K.lean < 1e-4) return;
  const shake = player.flip || player.meleeT > 0 ? 0.3 : 1;
  K.c = -K.x * B.chest * shake + K.lean; K.t = -K.x * B.torso * shake + K.lean * 0.5;
  K.y = K.x * B.twist * K.side * shake;
  K.h = clamp(K.v / 40, -1, 1) * -B.head * shake + K.x * (B.chest + B.torso) * 0.5 * shake - K.lean * 1.4;   // (the helmet lags the chest, then nods; the eyes stay near the sights)
  R.chest.rotation.x += K.c; R.chest.rotation.y += K.y; R.torso.rotation.x += K.t; R.head.rotation.x += K.h;
  K.on = R;
}
// how far back the stock is driven right now (0..about 1.5), for the hands (anim/guns.js)
export const stockBack = () => isTrooper() ? Math.max(0, K.x) : 0;

/* ---------------- THE VENT ---------------- */
export function ventAct(kind, time){
  if (!isTrooper() && !isMando()) return;
  player.ventAct = { kind, t: 0, dur: kind === 'vent' ? Math.max(0.36, time || 0.5) : VENT_ACT[kind] || 0.4, puffs: 0 };
  if (kind === 'perfect' && isTrooper()) player.aiming = Math.max(player.aiming || 0, 0.7);   // ...and straight back on the target
}
function updateVentAct(dt){
  const A = player.ventAct;
  if (!A) return;
  A.t += dt;
  if (!isTrooper()){ if (A.t >= A.dur || player.flip || player.downed) player.ventAct = null; return; }   // (the Mandalorian's guns make their own steam: mando/weapons.js)
  const n = A.kind === 'perfect' ? 7 : A.kind === 'jam' ? 2 : 6, open = A.kind === 'perfect' ? 0.05 : A.dur * 0.22;
  while (A.puffs < n && A.t >= open + A.puffs * (A.kind === 'perfect' ? 0.012 : VENT_ACT.steam)){ steam(A.kind, A.puffs); A.puffs++; }
  if (A.kind === 'perfect' && !A.shut && A.t > A.dur * 0.62){ A.shut = true; sfx(300, 0.05, 'square', 0.06, 120); K.v -= 6; }   // the breech slams home and the gun snaps up
  if (A.kind === 'jam' && !A.shut && A.t > A.dur * 0.5){ A.shut = true; sfx(170, 0.06, 'square', 0.05, 90); K.v += 5; }   // he thumps it
  if (A.t >= A.dur || player.flip || player.downed) player.ventAct = null;
}
const _g = V3(), _s = V3();
function steam(kind, i){
  const twin = player.weapon === 'pistols', gun = twin ? player.pistols[i % 2 ? 'L' : 'R'] : player.rifleMesh;
  if (!gun) return;
  gun.updateWorldMatrix(true, false);
  _g.set(0, 0.04, twin ? 0.05 : 0.2).applyMatrix4(gun.matrixWorld);
  _s.set(i % 2 ? -1 : 1, 0.04, twin ? 0.05 : 0.2).applyMatrix4(gun.matrixWorld).sub(_g).normalize();   // out through the sides of the gun
  if (kind === 'jam'){ puff(_g, 0x3c3a3a, 0.35, 0.5, V3(rand(-0.4, 0.4), 1.4, rand(-0.4, 0.4)), { drag: 2, grav: -1.2, op: 0.9 }); sparks(_g, 0xff9a4a, 3, 4, { life: 0.2, size: 0.3 }); return; }
  const v = kind === 'perfect' ? 6 : 3.4;
  puff(_g, kind === 'perfect' ? 0xe4f6ff : 0xdfe8f0, rand(0.28, 0.42) * (kind === 'perfect' ? 0.95 : 1), rand(0.22, 0.4), V3(_s.x * v + rand(-0.5, 0.5), rand(0.1, 0.7), _s.z * v + rand(-0.5, 0.5)), { drag: 5, grav: -1.8, grow0: 0.25, shade: 0.16, inkW: 0.05, op: 0.9 });
  if (i === 0) sfx(kind === 'perfect' ? 2600 : 1900, kind === 'perfect' ? 0.2 : 0.3, 'sawtooth', 0.018, 420);
}
/* the hands through it, 0 → 1 → 0: `hand` the off hand on the gun's side, `tip` the gun rolled over and dipped */
const _v = { hand: 0, tip: 0, dip: 0 };
export function ventPose(){
  const A = player.ventAct;
  if (!A || !isTrooper() && !isMando()) return null;
  const k = clamp(A.t / A.dur, 0, 1), ss = (a, b) => { const x = clamp((k - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const up = ss(0, 0.2), down = A.kind === 'perfect' ? ss(0.6, 0.78) : ss(0.7, 1);   // (a perfect vent snaps shut)
  _v.hand = _v.tip = up * (1 - down);
  _v.dip = _v.tip * (A.kind === 'jam' ? 0.6 + 0.4 * Math.sin(k * 18) : 1);
  return _v;
}
