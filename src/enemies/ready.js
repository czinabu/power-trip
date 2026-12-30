// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE READY STANCE, on the troopers' body: how somebody in a fight stands between blows (data/idles.js READY). Feet apart
// with the weapon side back, hips low, the free hand up or closed on the haft. Eased in while it is squared up to somebody
// (enemies/idle.js says when it is at ease instead), let go of as a blow starts, and kept at a walk but not at a run.
// A saber or a staff duellist already stands in its form (enemies/foestance.js): here it only breathes in it.
// BLOCKING, the same body goes in behind the weapon (or the shield) and gives as the blow lands (stepBlock).
// Looks only: no timing, reach or guard reads it. The host's foes, a guest's puppets and the squad all run it.

import * as THREE from 'three';
import { READY, READY_IN, READY_OUT, READY_RUN, FORM_BOB, BLOCK_BODY, BLOCK_IN, BLOCK_OUT, BLOCK_LEGS, BLOCK_HOLD, BLOCK_FORM, BLOCK_GIVE, SHIELD_SET } from '../data/idles.js';
import { DUEL } from '../data/duel.js';
import { G } from '../state.js';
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
  const b = stepBlock(I, o, u, dt, on);
  o.readyStance = Math.max(I.R ? I.rk * I.R.stance : 0, b.st);
  o.readyDrop = (I.R ? I.rk * I.R.drop : 0) + I.bob + b.dr;
  const c = u.carry || (u.carry = [REST[0], REST[1]]), C = R && R.carry && !calm ? R.carry : REST;
  c[0] = C[0]; c[1] = C[1];   // (where enemies/damage.js easeWeaponHome takes the weapon between blows)
}
const smooth = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const give = (p) => p <= 0 || p >= 1 ? 0 : smooth(0, 0.3, p) * (1 - smooth(0.3, 1, p));   // (down fast, up slower)
const GUARDS = { chase: 1, recover: 1 };
/* how far into a block it is, and on which line. The host's foe says so itself (enemies/duel.js readCut: blockLine); a
   guest's puppet shows the blow it turned (arcFlash) on the line its guard is on. I.B: { k, c: chest, st, dr, give } */
function stepBlock(I, o, u, dt, on){
  const B = I.B || (I.B = { k: 0, c: [0, 0, 0], st: 0, dr: 0, give: 0, fl: 0, at: -9, both: 0 });
  const fl = o.arcFlash || 0;
  if (fl >= 0.5 && fl > B.fl + 0.05){ B.at = G.gt; B.give = 1; }
  B.fl = fl;
  if (o.shieldAt > (B.sh ?? -9)){ if (G.gt - o.shieldAt < 0.3) B.give = 1; B.sh = o.shieldAt; }
  let W = null, m = 1;
  if (on && GUARDS[o.state] && !o.dead && !o.disarm && !o.winded && !(o.wideUntil > G.gt)){
    if (u.shield && u.shield.visible){ if (G.gt - (o.shieldAt ?? -9) < SHIELD_SET.t) W = SHIELD_SET; }
    else if (o.blockLine && !o.blockLate && G.gt - o.blockAt < DUEL.read.hold || G.gt - B.at < BLOCK_HOLD){
      W = BLOCK_BODY[o.blockLine || o.guard || GUARD_LINES[o.ng ? o.ng[0] : 2]] || BLOCK_BODY.H; m = BLOCK_FORM[o.ff] || 1;
    }
  }
  const r = 1 - Math.exp(-dt * (W ? BLOCK_IN : BLOCK_OUT));
  B.k += ((W ? 1 : 0) - B.k) * r;
  for (let i = 0; i < 3; i++) B.c[i] += ((W ? W.chest[i] * m : 0) - B.c[i]) * r;
  B.hi = (B.hi || 0) + ((W === BLOCK_BODY.H ? 1 : 0) - (B.hi || 0)) * r;   // (the free hand up under a high block: enemies/foestance.js)
  const l = 1 - Math.exp(-dt * (W ? BLOCK_LEGS : BLOCK_OUT));   // (the legs follow the arms down, they don't drop with them)
  B.st += ((W ? W.stance : 0) - B.st) * l;
  B.give = Math.max(0, B.give - dt / BLOCK_GIVE.t);
  B.dip = on && B.k > 0.05 ? give(1 - B.give) * B.k * m : 0;
  B.sink = (B.sink || 0) + ((W ? W.drop * m : 0) - (B.sink || 0)) * l;
  B.dr = B.sink + B.dip * BLOCK_GIVE.drop;
  // the shield itself: drawn in and up, the arm that holds it with it
  const sh = u.shield; if (sh && B.sh != null && u.offArm && sh.parent === u.offArm.parent){
    const h = B.sh0 || (B.sh0 = [sh.position.y, sh.position.z, u.offArm.position.y, u.offArm.position.z]);
    const k = B.k, y = SHIELD_SET.up * k, z = -SHIELD_SET.back * (k * 0.4 + B.dip * 0.6);
    sh.position.y = h[0] + y; sh.position.z = h[1] + z; u.offArm.position.y = h[2] + y * 0.5; u.offArm.position.z = h[3] + z;
  }
  return B;
}
const GUARD_LINES = ['L', 'R', 'H', 'Lo'];   // (as enemies/duel.js LINES, which the snapshot counts by)
/* the trunk behind the block, the eyes kept on whoever struck (enemies/upper.js) */
export function blockBody(I, ch, hd, turn = 1){   // (turn: how much of the chest's turn, when the block it stands in has its own)
  const B = I.B; if (!B || B.k < 1e-3 && !B.dip) return;
  const x = B.c[0] + B.dip * BLOCK_GIVE.chest;
  ch.rotation.x += x; ch.rotation.y += B.c[1] * turn; ch.rotation.z += B.c[2];
  if (hd){ hd.rotation.x -= x * 0.8 - B.k * 0.06; hd.rotation.y -= B.c[1] * turn * 0.9; hd.rotation.z -= B.c[2] * 0.6; }
}
export const carryOf = (u) => u.carry || REST;

const P = new THREE.Vector3(), H2 = new THREE.Vector3(), Q = new THREE.Quaternion(), out = { b: 0 };
/* the free hand, after the arms have swung (enemies/upper.js) */
export function readyArm(I, u){
  const R = I.R, a = u.offArm, f = u['fore:offArm'];
  if (R && R.wrist && u.wrist) u.wrist.rotation.x = R.wrist * I.rk * (1 - (I.B ? I.B.k : 0));   // (the point comes up at whoever it faces, and straightens for the blow or the block)
  // (a one-handed sword's block is taken in both hands)
  const b = R && R.off && R.clasp && I.B ? I.B.k : 0, H = R && (R.off || R.haft);
  if (!H || !a || !f || u.shield && u.shield.visible && R === READY.shield) return;
  if (!I.off) I.off = { home: a.parent, fx: f.rotation.x, on: false };
  if (a.parent !== I.off.home || f.parent !== a || a.userData.cut) return;   // (a cut took it off)
  const k = Math.max(I.rk, b);
  if (!(k > 1e-3)){ if (I.off.on){ f.rotation.x = I.off.fx; I.off.on = false; } return; }
  if (!R.haft) P.set(a.position.x + H.at[0], a.position.y + H.at[1], a.position.z + H.at[2]);
  if (R.haft || b > 1e-3){
    const w = u['fore:weaponArm']; if (!w || !u.weaponArm || u.weaponArm.parent !== a.parent) return;
    a.parent.updateWorldMatrix(true, false); w.updateWorldMatrix(true, false);
    a.parent.worldToLocal(w.localToWorld(H2.set(0, -0.38 + (R.haft ? H.at * Math.cos(H.tilt || 0) : R.clasp), 0.03 + (R.haft ? H.at * Math.sin(H.tilt || 0) : 0))));   // (the fist sits there on the forearm: enemies/mesh.js arm)
    if (R.haft) P.copy(H2); else P.lerp(H2, b);
  }
  reachPose(a.position, P, H.tw, out, Q);
  a.quaternion.slerp(Q, k); f.rotation.x = I.off.fx + (-out.b - I.off.fx) * k; I.off.on = true;
}
