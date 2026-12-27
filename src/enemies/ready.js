// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE READY STANCE, on the troopers' body: how somebody in a fight stands between blows (data/idles.js READY). Feet apart
// with the weapon side back, hips low, the free hand up or closed on the haft. Eased in while it is squared up to somebody
// (enemies/idle.js says when it is at ease instead), let go of as a blow starts, and kept at a walk but not at a run.
// A saber or a staff duellist already stands in its form (enemies/foestance.js): here it only breathes in it.
// Looks only: no timing, reach or guard reads it. The host's foes, a guest's puppets and the squad all run it.

import * as THREE from 'three';
import { READY, READY_IN, READY_OUT, READY_RUN, FORM_BOB } from '../data/idles.js';
import { reachPose } from './mesh.js';

const REST = [-0.35, 0];   // the weapon arm's plain carry (enemies/mesh.js weaponArm)
const READIES = { chase: 1, recover: 1, idle: 1, think: 1, move: 1, order: 1 }, SHOOTS = { ...READIES, windup: 1, strike: 1 };
const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;

function styleOf(o, u){
  const t = o.t; if (!t || t.beast || t.bomber || t.fly && !o.grounded || u.civ || o.ff || u.staff || u.saber) return null;
  if (u.rifle) return t.sniper ? READY.long : READY.gun;
  return t.shield && u.shield ? READY.shield : u.weaponArm ? READY[t.weapon || 'maul'] || null : null;
}
/* once a frame (enemies/idle.js stepIdle). Leaves I.rk (how far into it), I.R (the stance), I.bob (m) */
export function stepReady(I, o, u, dt, on, calm, sp){
  const R = styleOf(o, u); if (R) I.R = R;
  const up = on && !calm && R && !o.held && (R.aims ? SHOOTS : READIES)[o.state] && !(o.kneelOne > 0.02) && !(o.raise || o.limp || o.slack || o.stoop) && !(o.flinch > 0 && !R.aims);
  const run = clamp01((sp - READY_RUN[0]) / (READY_RUN[1] - READY_RUN[0])), want = up ? 1 - run : 0;
  I.rk = (I.rk || 0) + (want - (I.rk || 0)) * (1 - Math.exp(-dt * (want > (I.rk || 0) ? READY_IN : READY_OUT)));
  const k = Math.max(I.rk, o.stk || 0), B = o.ff ? FORM_BOB[o.ff] || FORM_BOB.other : R && R.bob;
  I.bt = (I.bt ?? Math.random() * 6) + dt * (B ? B[1] : 0);
  I.bob = B && k > 0.01 ? (0.5 + 0.5 * Math.sin(I.bt * Math.PI * 2)) * B[0] * k * (1 - run) : 0;
  o.readyStance = I.R ? I.rk * I.R.stance : 0;
  o.readyDrop = (I.R ? I.rk * I.R.drop : 0) + I.bob;
  const c = u.carry || (u.carry = [REST[0], REST[1]]), C = R && R.carry && !calm ? R.carry : REST;
  c[0] = C[0]; c[1] = C[1];   // (where enemies/damage.js easeWeaponHome takes the weapon between blows)
}
export const carryOf = (u) => u.carry || REST;

const P = new THREE.Vector3(), Q = new THREE.Quaternion(), out = { b: 0 };
/* the free hand, after the arms have swung (enemies/upper.js) */
export function readyArm(I, u){
  const R = I.R, a = u.offArm, f = u['fore:offArm'], H = R && (R.off || R.haft);
  if (!H || !a || !f || u.shield && u.shield.visible && R === READY.shield) return;
  if (!I.off) I.off = { home: a.parent, fx: f.rotation.x, on: false };
  if (a.parent !== I.off.home || f.parent !== a || a.userData.cut) return;   // (a cut took it off)
  const k = I.rk;
  if (!(k > 1e-3)){ if (I.off.on){ f.rotation.x = I.off.fx; I.off.on = false; } return; }
  if (R.haft){
    const w = u['fore:weaponArm']; if (!w || !u.weaponArm || u.weaponArm.parent !== a.parent) return;
    a.parent.updateWorldMatrix(true, false); w.updateWorldMatrix(true, false);
    a.parent.worldToLocal(w.localToWorld(P.set(0, -0.38 + H.at, 0.03)));   // (the fist sits there on the forearm: enemies/mesh.js arm)
  } else P.set(a.position.x + H.at[0], a.position.y + H.at[1], a.position.z + H.at[2]);
  reachPose(a.position, P, H.tw, out, Q);
  a.quaternion.slerp(Q, k); f.rotation.x = I.off.fx + (-out.b - I.off.fx) * k; I.off.on = true;
}
