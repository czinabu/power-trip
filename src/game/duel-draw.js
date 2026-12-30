// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DRAW BEFORE A DUEL: in the entrance of a fight with a saber wielder (game/cutscene.js playDuelIntro, the boss's
// arrival), both duellists wait out the scene with their hilts on the belt and the blades out. At its last beat the foe
// reaches down, draws, lights it and comes up into its form's guard as the scene hands over to the fight; the hero's
// stays on the belt for the player to light (5, or any fight move: player/holster.js stowForScene).
//
// This file is the foe's side:
//   · a saber wielder on set (the duel foe's stand-in, the cornered quarry): its hilt clipped at its sword-hand hip,
//     the weapon arm hanging; then the hand goes down to the belt, takes it, the blade runs up out of the emitter (both,
//     a Jar'Kai foe's), and it comes up into its own form's ready stance (data/foe-stances.js `ready`), body, feet and both
//     hands, so the real foe stepping in after picks up from the same stance. A form with a flourish of its own (data/salutes.js)
//     goes there by that, the blade running up part way into it (enemies/salute.js)
//   · anybody else on that body (a staff, a pike, a maul, a rifle): nothing to draw, so at the same beat it takes up its
//     fighting stance (enemies/ready.js; a staff's is its form's)
//   · Darth Vexis: his blade is out and his hilt in his fist while he talks; it lights at the end
// Each co-op screen plays its own copy of the scene, so each draws its own foe; a hero lighting theirs after reaches the
// partner through the pose sync (net/pose.js), sound and all.

import { S } from '../audio/sfx.js';
import { liftHold, guardArm, updateStance } from '../enemies/foestance.js';
import { dropRest } from '../enemies/rest.js';
import { easeWeaponHome } from '../enemies/damage.js';
import { GUARD_POSE } from '../data/duel.js';
import { hasSalute, startFoeSalute } from '../enemies/salute.js';
import { SALUTE } from '../data/salutes.js';
import { G } from '../state.js';
import { holdBetween } from '../player/anim/handoff.js';

// the foe's timing (s): the reach for the belt (the hilt changes hands `swap` of the way through), the blade running up,
// and where the hilt hangs on the belt, in the body's frame
export const FOE_DRAW = { reach: 0.4, swap: 0.5, ext: 0.22, rise: 0.6, hand: 0.12, belt: { pos: [0.27, 0.98, 0.15], rot: [0.12, 0, 0.16] } };
// (rise: how long the arms take from the belt up into the stance; hand: how long the hilt takes to slide from the belt
// into the fist, rather than jumping: player/anim/handoff.js)
// the weapon arm: hanging loose with the hilt on the belt, and reaching across to it
const HANG = { x: 0.05, z: 0.14 }, REACH = { x: 0.12, z: -0.22 };   // (the hilt hangs at the weapon hand's hip: an easy reach down)

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
// the blade meshes in a hilt's group (its glows: the hilt itself is baked), each with where its emitter end is; and how far
// they run out of it, 0..1 (boss/vexis.js: a beaten Sith's goes out in his hand)
export function bladesOf(node){
  const out = [];
  for (const m of node.children){
    if (!m.isMesh || !m.userData.live || !m.geometry || !m.geometry.parameters || !m.geometry.parameters.height) continue;
    const h = m.geometry.parameters.height * m.scale.y, y = m.position.y;
    out.push({ m, y, s: m.scale.y, base: y - Math.sign(y || 1) * h / 2 });   // (the end nearer the grip)
  }
  return out;
}
export function fit(list, k){
  for (const b of list){
    b.m.visible = k > 0.001;
    b.m.scale.y = b.s * Math.max(0.02, k);
    b.m.position.y = b.base + (b.y - b.base) * Math.max(0.02, k);
  }
}
const soundOf = (form) => form === 'staff' ? 'staff' : form || 'niman';

/* the scene opens: put the actor's blade away. a: a cutscene actor ({ g, own, ... }); form: the form it fights in.
   Returns true if it has a blade to draw at the end. */
export function stowFoe(a, form){
  const g = a && a.g, u = g && g.userData;
  if (!u || a.draw) return !!(a && a.draw);
  dropRest(a);
  if (u.saber && u.weaponArm && u.vis){   // a saber wielder (enemies/mesh.js weaponArm: the hilt and blade are one slot)
    const D = a.draw = { kind: 'saber', u, form, t: -1, lit: false,
      home: u.saber.parent, pos: u.saber.position.clone(), quat: u.saber.quaternion.clone(), blades: bladesOf(u.saber),
      arm: u.weaponArm.rotation.clone(), off: null };
    u.vis.add(u.saber);
    u.saber.position.set(...FOE_DRAW.belt.pos); u.saber.rotation.set(...FOE_DRAW.belt.rot);
    fit(D.blades, 0);
    if (u.offSaber) u.offSaber.visible = false;
    u.weaponArm.rotation.set(HANG.x, D.arm.y, HANG.z);
    return true;
  }
  if (a.bind === 'boss' && u.hand){   // Darth Vexis: the hilt stays in his fist, the blade out
    const lights = [];
    u.hand.traverse(o => { if (o.isLight) lights.push([o, o.intensity]); });
    a.draw = { kind: 'boss', u, form, t: -1, lit: false, blades: bladesOf(u.hand), lights };
    fit(a.draw.blades, 0);
    for (const [l] of lights) l.intensity = 0;
    return true;
  }
  return false;
}
// one with nothing to draw: it squares up at the last beat (t: its type; form: a staff's)
export function standFoe(a, t, form){ if (a && a.g && !a.draw) a.draw = { kind: 'stand', u: a.g.userData, type: t, form, t: -1 }; }
// the scene's last beat: reach for it
let drawing = null;
export function drawFoe(a){ if (a && a.draw && a.draw.t < 0){ a.draw.t = 0; drawing = a; } }
export const duelActor = () => { const a = drawing, D = a && a.draw; return D ? { g: a.g, t: D.t, own: !!D.own, on: !!a.salute, hold: a.hold } : null; };   // (tests and films: whoever is drawing now)
// the lit blade's middle in world space (into out), and its colour (hex); null while it's still dark
export function litBlade(a, out){
  const D = a && a.draw, b = D && D.lit && D.blades[0];
  if (!b) return null;
  let c = 0xffffff, sat = -1;   // (the glow round the blade has its colour: the core is near white)
  for (const { m } of D.blades){ const q = m.material.color; if (!q) continue; const v = Math.max(q.r, q.g, q.b) - Math.min(q.r, q.g, q.b); if (v > sat){ sat = v; c = q.getHex(); } }
  b.m.getWorldPosition(out);
  return c;
}
const at = (g) => ({ x: g.position.x, y: g.position.y + 1.2 * g.scale.y, z: g.position.z });

const light = (D, a) => { D.lit = true; S.ignite(soundOf(D.form), at(a.g), true); };

// every frame of the scene, before the actor's upper body is posed (game/cutscene.js updateActor)
export function stepFoe(a, dt){
  const D = a && a.draw;
  if (!D || D.t < 0 || D.done || !(dt > 0)) return;   // (no time gone by, the frame the lens cuts away: it stands as it stood)
  D.t += dt; liftHold(a);
  if (D.kind === 'boss'){
    if (!D.lit && D.t >= 0.15){ D.lit = true; D.t0 = D.t; S.ignite(soundOf(D.form), at(a.g), true); }
    if (D.lit){
      const e = Math.min(1, (D.t - D.t0) / FOE_DRAW.ext);
      fit(D.blades, 1 - Math.pow(1 - e, 3));
      for (const [l, i] of D.lights) l.intensity = i * e;
      if (e >= 1) D.done = true;
    }
    return;
  }
  if (D.kind === 'stand'){
    const st = D.u.staff;
    a.t = D.type; a.state = 'chase'; a.group = a.g; a.ff = st ? D.form : undefined;   // (as one on the field: enemies/ready.js reads these)
    if (st){
      const p = guardArm(a, GUARD_POSE, 'ready', false), k = 1 - Math.exp(-dt * 7);
      updateStance(a, dt, true, 'ready'); st.rotation.z += (p[0] - st.rotation.z) * k; st.rotation.x += (p[1] - st.rotation.x) * k;
    } else if (D.u.weaponArm) easeWeaponHome(a.g, dt);
    return;
  }
  const u = D.u, arm = u.weaponArm;
  if (!arm || !u.saber) return;   // (a cut took the arm)
  const k = Math.min(1, D.t / FOE_DRAW.reach);
  if (!D.armFrom){
    const r = Math.sin(Math.PI * k) ** 2;   // (sin²: the hand sets off from still)
    arm.rotation.x = lerp(HANG.x, REACH.x, r); arm.rotation.z = lerp(HANG.z, REACH.z, r);
    if (k >= FOE_DRAW.swap && u.saber.parent !== D.home){
      // the hilt off the belt and into the hand, sliding into the fist from where it hung (below); lit there and then,
      // and the arm carries it straight up from the hip into the guard (not back down to the thigh first)
      D.from = { pos: u.saber.position.clone(), quat: u.saber.quaternion.clone() };
      D.home.add(u.saber); u.saber.position.copy(D.pos); u.saber.quaternion.copy(D.quat);
      D.t0 = D.t; D.armFrom = [arm.rotation.x, arm.rotation.z];
      a.group = a.g; a.ff = D.form;   // its form's stance from here (enemies/foestance.js reads these off the actor)
      if (D.from) holdBetween(u.saber, u.vis, D.from.pos, D.from.quat, D.pos, D.quat, 0);
      if (hasSalute(D.form)) D.own = startFoeSalute(a, D.form, a.name || a.bind);
      if (!D.own) light(D, a);
    }
    return;
  }
  // lit: the blade runs up (both, in Jar'Kai: the off hand's copy is made from the main one on its first frame,
  // enemies/foestance.js offSaber), and it comes up into its stance, easing off the belt and settling into it
  const lt = D.t - D.t0, L = D.own && D.own.S, run = at => { const e = Math.min(1, Math.max(0, lt - at) / FOE_DRAW.ext); return 1 - Math.pow(1 - e, 3); };
  if (!D.lit && lt >= L.light) light(D, a);
  const s = run(L ? L.light : 0), s2 = L ? run(L.light2 || L.light) : s;
  if (L && L.light2 && !D.lit2 && lt >= L.light2){ D.lit2 = true; S.ignite(soundOf(D.form), at(a.g), true); }   // (Jar'Kai's second blade, a beat after the first)
  fit(D.blades, s);
  if (u.offSaber && u.offSaber.visible){ if (!D.off) D.off = bladesOf(u.offSaber).map((b, i) => ({ ...b, ...(D.blades[i] ? { y: D.blades[i].y, s: D.blades[i].s, base: D.blades[i].base } : {}) })); fit(D.off, s2); }
  if (D.armFrom){ arm.rotation.x = D.armFrom[0]; arm.rotation.z = D.armFrom[1]; }   // (the stance is laid over the arm where the reach left it)
  a.riseK = Math.min(1, lt / (L ? SALUTE.settle : FOE_DRAW.rise));
  if (D.from){
    const hk = lt / FOE_DRAW.hand;
    if (hk >= 1){ u.saber.position.copy(D.pos); u.saber.quaternion.copy(D.quat); D.from = null; }
    else { arm.updateWorldMatrix(true, true); holdBetween(u.saber, u.vis, D.from.pos, D.from.quat, D.pos, D.quat, smooth(hk)); }
  }
  updateStance(a, dt, true, 'ready');
}
/* THE REAL ONE STEPS IN where its stand-in stood, already in that stance: no rise out of the ground, and nothing to take
   up again. Only straight after an entrance (a retry has none, and it comes in as any foe does) */
let left = null;
export function stepIn(e){
  const L = left; left = null;
  if (!L || !e || G.gt - L.gt > 1 || e.t.fly) return;
  e.salutedAt = G.gt;   // (it has just shown you its own)
  e.state = 'chase'; e.st = 0; e.group.position.y = L.a.g.position.y; e.group.rotation.y = L.yaw;
  const A = L.a; if (!A.hold) return;
  e.stk = A.stk; e.rdk = A.rdk; e.hold = A.hold; e.thk = A.thk;
}
// the scene is over: anything left half drawn is put back as it was (a stand-in leaves the set anyway; the quarry and
// the boss carry on into the fight with their blades lit)
export function endFoe(a){
  const D = a && a.draw;
  if (!D) return;
  a.draw = null; liftHold(a); a.riseK = null; a.salute = null;
  left = D.kind !== 'boss' && D.t > 0 ? { yaw: a.g.rotation.y, a, gt: G.gt } : null;
  if (D.kind === 'stand') return;
  if (D.kind === 'boss'){ fit(D.blades, 1); for (const [l, i] of D.lights) l.intensity = i; return; }
  const u = D.u;
  if (u.saber && D.from){ u.saber.position.copy(D.pos); u.saber.quaternion.copy(D.quat); }
  if (u.saber && u.saber.parent !== D.home){ D.home.add(u.saber); u.saber.position.copy(D.pos); u.saber.quaternion.copy(D.quat); }
  fit(D.blades, 1);
  if (D.off) fit(D.off, 1);
  if (u.weaponArm && !D.armFrom) u.weaponArm.rotation.copy(D.arm);
}
