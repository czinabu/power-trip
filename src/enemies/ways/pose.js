// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAYS' POSES, laid over whatever the upper body is doing (enemies/upper.js calls it last): arms thrown up to sing, a body
   hanging limp in the light, arms gone slack, a stoop over somebody on the ground. How much of each a foe has is e.raise,
   e.limp, e.slack and e.stoop (0 to 1), set by its side's pose() from its mode (enemies/ways/kit.js posture), so a co-op
   guest's puppet is posed the same way. The one knee they go down on is the legs' (e.kneelOne, enemies/gait.js).

   What is already set every frame (the chest, the head, the free arms) is moved from there; a rifleman's arms and his rifle,
   which nothing else moves, are remembered as they were built, and put back. */

import * as THREE from 'three';

const ease = (cur, want, dt, rate) => cur + (want - cur) * (1 - Math.exp(-rate * dt));
const lerp = (a, b, k) => a + (b - a) * k;
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
const SLUNG = { x: 0.3, y: -0.36, z: -0.24, rx: 1.15, ry: -0.35, rz: 0.2 };   // where a rifle hangs from its sling, off where it is held

function build(u){
  const arm = (bone, elbow) => { const a = u[bone], f = u['fore:' + bone]; return a ? { a, f, q: a.quaternion.clone(), fx: f ? f.rotation.x : 0, elbow } : null; };
  const g = u.rifle;
  return { raise: 0, limp: 0, slack: 0, stoop: 0, on: false,
    held: [arm('arm:L'), arm('arm:R')],
    rifle: g ? { g, p: g.position.clone(), r: g.rotation.clone(), home: g.parent } : null };
}
export function wayPose(o, u, dt){
  let A = u.wayPose;
  if (!(A && A.on) && !o.raise && !o.limp && !o.slack && !o.stoop) return;
  if (!A) A = u.wayPose = build(u);
  A.raise = ease(A.raise, o.raise || 0, dt, 6);
  A.limp = ease(A.limp, o.limp || 0, dt, o.limp ? 5 : 9);
  A.slack = ease(A.slack, o.slack || 0, dt, 8);
  A.stoop = ease(A.stoop, o.stoop || 0, dt, o.stoop ? 7 : 24);   // (straightening is quick: a whole rank's rifles come up as one)
  const most = Math.max(A.raise, A.limp, A.slack, A.stoop);
  A.on = most > 0.004;
  const R = A.on ? A.raise : 0, L = A.on ? A.limp : 0, S = A.on ? A.stoop : 0, down = Math.max(L, A.on ? A.slack : 0), free = Math.max(R, down);
  const ch = u.chest, hd = u.head;
  if (ch){ ch.rotation.x = lerp(ch.rotation.x, 0.72, L) + S * 0.45 - R * 0.14; ch.rotation.y *= 1 - Math.max(L, S * 0.7); ch.rotation.z *= 1 - L; }
  if (hd){ hd.rotation.x = lerp(hd.rotation.x, 0.6, L) + S * 0.4 - R * 0.34; hd.rotation.y *= 1 - Math.max(L, S * 0.6, R); }
  // the arms: thrown up and out, or hanging straight down from however far the chest has gone over
  const hang = -(ch ? ch.rotation.x : 0) * 0.85, up = free > 0 ? R / Math.max(R + down, 1e-4) : 0;
  const set = (s, q) => q.setFromEuler(_e.set(lerp(hang, -2.7, up), 0, s * lerp(0.1, o.way === 'line' ? -0.34 : 0.46, up)));   // ('line': a clone's, both hands on a line over his head. allies/stations.js)
  A.held.forEach((h, i) => {   // (a rifleman's: they let go of it)
    if (!h || h.a.userData.cut) return;
    h.a.quaternion.copy(h.q).slerp(set(i ? 1 : -1, _q), free);
    if (h.f) h.f.rotation.x = lerp(h.fx, lerp(-0.12, -0.3, up), free);
  });
  if (!u.holds) for (const [k, s] of [['offArm', -1], ['offArmR', 1]]){   // (the free arms: upper.js armsSwing has just set them. Not a hand on a shield, or a staff)
    const a = u[k];
    if (!a || !free || a.userData.cut || (u.shield && k === 'offArm')) continue;
    a.quaternion.slerp(set(s, _q), free);
  }
  if (u.weaponArm && free && !o.net && o.state === 'sig' && !u.weaponArm.userData.cut){   // (the weapon hand is the AI's: only while it is ours, and a guest is sent it)
    const a = u.weaponArm, x = lerp(hang, -2.7, up), z = lerp(0.1, 0.46, up);
    a.rotation.x = ease(a.rotation.x, x, dt, 8); a.rotation.z = ease(a.rotation.z, z, dt, 8);
  }
  // the rifle swings down onto its sling
  const G = A.rifle;
  if (G && G.g.parent === G.home && !G.g.userData.cut){
    const p = G.p, r = G.r;
    G.g.position.set(p.x + SLUNG.x * free * 0.4, p.y + SLUNG.y * free, p.z + SLUNG.z * free);
    G.g.rotation.set(r.x + SLUNG.rx * free, r.y + SLUNG.ry * free, r.z + SLUNG.rz * free);
  }
}
