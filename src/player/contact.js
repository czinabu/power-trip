// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* BODY CONTACT — a hero who attacks is stopped by the body he attacks. A cut's step, a punch's lunge, a momentum strike
   and a held W all used to carry him on through the foe and out the other side. While a blow is under way (CONTACT.after
   s past it too) every standing foe holds him off at its body's edge plus CONTACT.gap: he slides round it, never through.
   A foe that has stepped in on him eases him back instead of shoving him.

   A foe is just as solid to a hero who only walks, runs, jumps or flies into it (CONTACT.walk, a little nearer than a blow
   is struck from): he stops, or slides round it. It never moves him, though: the foe is the one who gives room
   (enemies/heroroom.js). A dash, a dodge, a roll and a slide are stopped the same, or slide round it. His way out of a crowd is
   over their heads: a jump, a flip, the jetpack. One that comes down on somebody is let out of them (CONTACT.leave).

   Everybody else is as solid as a foe, to a walk and to a blow's step alike: a partner, the squad, whoever is being got out,
   the people of a hub, somebody the story left standing there (others(), world/persons.js).

   A finisher that ends BEHIND its foe (data/finishers.js travel: 'past') goes round the body on a curve, unless it leaps
   over it. Every foe, the bosses and a duel's other fighters count, in every mode; only the hero is moved.

   A final boss on his knees keeps everyone off, striking or not, and further off than his body (e.clear: boss/stand-clear.js). */

import { G, shared, player, enemies } from '../state.js';
import { clamp } from '../utils.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { duelHooks } from '../game/duel-hooks.js';
import { TROOPER } from '../data/trooper.js';
import { CONTACT } from '../data/movement.js';
import { spotBlocked } from '../world/collision.js';
import { standing } from '../world/persons.js';
import { players } from './players.js';

const FLOORED = { knockdown: 1, getup: 1, ragdoll: 1, fade: 1, spawn: 1 };
let x0 = 0, z0 = 0, blowAt = -9, freeAt = -9;

const striking = p => p.atkT > 0 || p.meleeT > 0 || p.palmT > 0 || p.kickT > 0 || p.darkT > 0 || p.bashCd > TROOPER.bash.cd - CONTACT.bash;
/* a move that is not his feet's, so no body stops it: the grapple's reel, a plunge or a cut out of the air, a blow that throws him,
   a ledge, a vault or a flip over somebody's head (its path is worked out: `mantle`). A dash, a dodge, a roll and a slide are not here:
   they stop at a body or go round it, as a run does. Over their heads (CONTACT.high) is the way past */
export const passing = (p = player) => !!(p.slamming || p.airCut || p.airDive || p.thrown || p.grappleActive || p.ride
  || p.clinch || p.saberLock || p.hang || p.mantle || p.wallRun || p.meleeKind === 'dive' && p.meleeT > 0);

// where he stood before this frame's movement
export function contactBefore(pp){ x0 = pp.x; z0 = pp.z; }

// ...and after it: out of any body he was carried into
export function contactAfter(dt, pp){
  const p = player;
  if (striking(p)) blowAt = G.gt; else if (blowAt > G.gt) blowAt = -9;   // (the clock starts over with a new run)
  const K = shared.finale;
  if (dt > 0 && K && K.clear > 0 && K.group && (!p.fin || p.fin.spent) && !p.downed) apart(dt, pp, K.group.position, K.clear - CONTACT.gap, K.clearPace);
  if (!(dt > 0) || G.cutscene || p.downed) return;
  if (freeAt > G.gt) freeAt = -9;
  const free = passing(p);
  if (free || !p.grounded) freeAt = G.gt;
  if (!free && !p.fin && !shared.handsFull) others(dt, pp);
  if (G.gt - blowAt > CONTACT.after){ if (!free) eachBody(p, null, (at, r) => walkInto(dt, pp, at, r)); return; }
  if (p.slamming || p.clinch || p.saberLock || p.hang || p.mantle || p.wallRun || p.airDive || p.meleeKind === 'dive' && p.meleeT > 0) return;
  const b = p.atkT > 0 && p.swing && p.swing.finBeat;
  const past = b && b.travel === 'past' ? p.fin && p.fin.e : null;
  if (past && past.group && !past.dead){ if (!(b.hop > CONTACT.over)) goRound(p.swing, past, pp); }
  eachBody(p, past, (at, r) => apart(dt, pp, at, r));
  // a blade is struck from its own length: his step ends there, and one who is nearer already isn't driven in further (the foe
  // is the one who gives: enemies/duel-ground.js bladeGives)
  if (p.atkT > 0 && p.swing && p.grounded && !p.airCut) eachBody(p, past, (at, r) => apart(dt, pp, at, r, 0, false, CONTACT.blade));
}

// every standing body that is in his way: the foes, a boss, a duel's other fighters
function eachBody(p, past, f){
  const pp = p.group.position;
  for (const e of enemies){
    if (e === past || e.dead || (e.converted && !e.beaten) || FLOORED[e.state] || (e.t && e.t.fly)) continue;
    f(e.group.position, bodyRadius(e, pp));
  }
  const B = shared.boss;
  if (B && B.hp > 0 && B !== past) f(B.group.position, CONTACT.boss);
  if (G.duel && duelHooks.bodies) for (const d of duelHooks.bodies()) f(d.pos, d.r);
}

/* everybody else, striking or not: a partner, his own people, whoever the place or the story has put there (world/persons.js),
   and a foe he has turned. One on a walk of their own (a line of people being got out, somebody on their rounds) who comes
   up against him moves him along with them, gently, and never into a wall */
function others(dt, pp){
  for (const e of enemies) if (e.converted && !e.beaten && !e.dead && !FLOORED[e.state] && !(e.t && e.t.fly)) walkInto(dt, pp, e.group.position, bodyRadius(e, pp));
  const duel = G.duel && duelHooks.bodies ? duelHooks.bodies() : null;
  for (const P of standing()){
    const dx = pp.x - P.pos.x, dz = pp.z - P.pos.z;
    if (Math.abs(dx) > 3 || Math.abs(dz) > 3 || duel && duel.some(d => Math.hypot(d.pos.x - P.pos.x, d.pos.z - P.pos.z) < 0.3)) continue;
    walkInto(dt, pp, P.pos, P.r);
    if (Math.abs(pp.y - P.pos.y) > CONTACT.high || players.some(o => o.pos === P.pos)) continue;
    const d = Math.hypot(dx, dz), nx = dx / (d || 1), nz = dz / (d || 1), in2 = Math.min(P.vx * nx + P.vz * nz, CONTACT.nudge * dt);
    if (d > 0.05 && d < P.r + CONTACT.walk - 0.05 && in2 > 1e-4 && !spotBlocked(pp.x + nx * 0.4, pp.z + nz * 0.4, 0.5)){ pp.x += nx * in2; pp.z += nz * in2; }
  }
}

// everybody standing within `far` of him, foe or not: [{ x, y, z, r, tall }] (tall: too big to go over by hand: trooper/vault-over.js)
export function bodiesNear(far){
  const p = player, pp = p.group.position, out = [], add = (at, r, tall) => { if (Math.hypot(at.x - pp.x, at.z - pp.z) < far) out.push({ x: at.x, y: at.y, z: at.z, r, tall }); };
  for (const e of enemies) if (!e.dead && !FLOORED[e.state] && !(e.t && e.t.fly)) add(e.group.position, bodyRadius(e, pp), !!(e.t && e.t.beast) || e.group.scale.y > 1.45);
  if (shared.boss && shared.boss.hp > 0) add(shared.boss.group.position, CONTACT.boss, true);
  if (G.duel && duelHooks.bodies) for (const d of duelHooks.bodies()) add(d.pos, d.r, true);
  for (const P of standing()) add(P.pos, P.r, false);
  return out;
}

// walk: he isn't eased back out of it, he walks out (m/s), unless his back is to something
// blade: the hold is this far out, and only stops him going in
function apart(dt, pp, at, r, walk = 0, afoot = false, blade = 0){
  const reach = r + (blade || (afoot ? CONTACT.walk : CONTACT.gap));
  if (Math.abs(pp.y - at.y) > CONTACT.high) return;
  const ax = x0 - at.x, az = z0 - at.z, d0 = Math.hypot(ax, az), sx = pp.x - x0, sz = pp.z - z0;
  if (!afoot && !blade && Math.hypot(pp.x - at.x, pp.z - at.z) < reach + CONTACT.touch && Math.hypot(sx, sz) > 1e-4) blowAt = G.gt;   // (while he goes on pushing at it, it goes on holding)
  let nx, nz;
  if (d0 >= reach){
    // he came in from outside: his step goes as far as the body's edge, and what is left of it slides along the edge
    const a = sx * sx + sz * sz, b = ax * sx + az * sz, disc = b * b - a * (d0 * d0 - reach * reach);
    if (a < 1e-9 || b >= 0 || disc <= 0) return;
    const t = (-b - Math.sqrt(disc)) / a;
    if (t >= 1) return;
    const cx = ax + sx * t, cz = az + sz * t, k = 1 - t;
    nx = cx / reach; nz = cz / reach;
    const into = sx * nx + sz * nz, qx = cx + (sx - nx * into) * k, qz = cz + (sz - nz * into) * k, q = Math.hypot(qx, qz) || 1;
    nx = qx / q; nz = qz / q;
    pp.x = at.x + nx * reach; pp.z = at.z + nz * reach;
  } else {
    // it stepped in on him: no further in, and eased back out if he is facing it
    if (d0 > 0.05){ nx = ax / d0; nz = az / d0; } else { nx = -Math.sin(player.faceYaw); nz = -Math.cos(player.faceYaw); }
    const front = nx * Math.sin(player.faceYaw) + nz * Math.cos(player.faceYaw) < 0;
    const out = sx * nx + sz * nz, go = walk && reach - d0 > CONTACT.touch && player.grounded && !spotBlocked(pp.x + nx * 0.4, pp.z + nz * 0.4, 0.5);
    const need = Math.min(reach - d0, blade ? 0 : walk ? go ? walk * dt : 0 : (afoot ? G.gt - freeAt < CONTACT.leave : front) ? CONTACT.ease * dt : 0);
    if (out < need){ pp.x += nx * (need - out); pp.z += nz * (need - out); }
    if (go){ player.moveVel.x = nx * walk; player.moveVel.z = nz * walk; }   // (which is what his legs go by: player/animation.js)
  }
  if (!player.grounded && player.vy > 0) return;   // (on the way up he keeps his pace, held at the body, and goes over it once he is high enough)
  // nothing goes on driving him into it: the walk, the shove, or what is left of the cut's step (which is where the lead foot lands)
  for (const v of [player.vel, player.moveVel]){ const into = -(v.x * nx + v.z * nz); if (into > 0){ v.x += nx * into; v.z += nz * into; } }
  const tr = player.atkT > 0 && player.swing && player.swing.travel;
  if (tr && tr.done < 1){ const into = -(tr.x * nx + tr.z * nz); if (into > 0){ tr.x += nx * into; tr.z += nz * into; } }
}

// not striking: the same hold, nearer in, and he is only moved out of a body that a dodge or a fall has just left him in
const walkInto = (dt, pp, at, r) => apart(dt, pp, at, r, 0, true);

// a pass that ends behind the foe: bent out round its body, on the side it already leans to, and back onto its line
function goRound(sw, e, pp){
  const tr = sw.travel;
  if (!tr) return;
  const l = Math.hypot(tr.x, tr.z) || 1, dx = tr.x / l, dz = tr.z / l, at = e.group.position, r = bodyRadius(e, player.group.position) + CONTACT.round;
  const ox = pp.x - at.x, oz = pp.z - at.z, along = ox * dx + oz * dz;
  if (!sw.round) sw.round = { side: ox * dz - oz * dx < -0.05 ? -1 : 1, out: 0 };
  const R = sw.round, c = Math.cos(Math.PI / 2 * clamp(along / (r * CONTACT.bend), -1, 1)), out = r * c * c;
  pp.x += dz * R.side * (out - R.out); pp.z -= dx * R.side * (out - R.out);
  R.out = out;
}
