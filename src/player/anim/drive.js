// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HIPS UNDER A BLOW — a punch, a palm or a knife drives the whole body at the foe. The blows (player/animation.js)
   write that as a shift of the torso on the hips, and past a hand's width the waist can't follow it: the chest slid off
   the hips and the belly was pulled out into a slant between them. So the waist takes the first WAIST of the shift and
   the HIPS carry the rest: they travel in under the chest (which stays exactly where the blow put it, so reach and
   contact are unchanged) and sink a little, and the legs are solved again to leave the feet where they stood, so the blow
   reads as a lunge. A body dropping (a sweep, a palm driven at the floor) goes down on its knees the same way instead of
   the chest sinking into the hips.

   The poses damp from their own values, so `driveReset` hands them back at the top of the frame and `driveApply` lays
   the shift on once they are done. */

import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { solveLeg } from './gait.js';

const WAIST = { fwd: 0.09, back: 0.06, down: 0.05, sink: 0.22, rate: 24 };   // m the torso may shift on the hips; how far the hips sink per metre they are carried; and how fast they follow (per s)
const REACH = (DIM.thigh + DIM.shin) * 0.96;
const OWN_LEGS = { knee: 1, takedownLow: 1, dive: 1 };   // blows that place their own legs on the body's drop

let was = null;
export function driveReset(R){
  const w = was; was = null;
  if (!w || w.R !== R) return;
  // (unless something else has moved the body since: a cutscene, a team-up)
  if (Math.abs(R.torso.position.z - w.tz) < 1e-6){ R.torso.position.z += w.z; R.torso.position.y -= w.y; }
  if (Math.abs(R.hips.position.z - w.hz) < 1e-6){ R.hips.position.z -= w.z; R.hips.position.y += w.y + w.sink; }
  for (const [j, set, raw] of w.legs) if (Math.abs(j.x - set) < 1e-6) j.x = raw;
  for (const [j, set, raw] of w.rolls) if (Math.abs(j.z - set) < 1e-6) j.z = raw;
}

export function driveApply(dt, R){
  const p = player, blow = p.grounded && !p.flip && !p.airDive && !(p.atkT > 0) && (p.meleeT > 0 || p.palmT > 0 || p.kickT > 0 || p.clinch);
  const k = p._driveK = clamp((p._driveK || 0) + (blow ? 14 : -7) * dt, 0, 1);   // (it outlasts the blow while the shift settles)
  if (!(k > 0) || !p._legIK){ p._driveZ = 0; return; }
  // (the chest snaps out with the fist; the hips come through a beat behind it, as the legs push them)
  const tz = R.torso.position.z, z = p._driveZ = (p._driveZ || 0) + ((tz - clamp(tz, -WAIST.back, WAIST.fwd)) * k - (p._driveZ || 0)) * Math.min(1, dt * WAIST.rate);
  const y = Math.max(0, DIM.torsoY - WAIST.down - R.torso.position.y) * k;
  const sink = Math.abs(z) * WAIST.sink;
  if (Math.abs(z) < 1e-4 && y < 1e-4) return;
  const legs = [], rolls = [];
  if (!OWN_LEGS[p.meleeT > 0 ? p.meleeKind : '']) for (const L of [R.legL, R.legR]){
    const h = L.hip.rotation, n = L.knee.rotation, a = L.ank.rotation;
    // where the ankle hangs from the hip joint now (rolled, then pitched: anim/gait.js solveLeg), and where it must hang from the shifted one
    const reach = DIM.thigh * Math.cos(h.x) + DIM.shin * Math.cos(h.x + n.x), ahead = -(DIM.thigh * Math.sin(h.x) + DIM.shin * Math.sin(h.x + n.x));
    const dy = -reach * Math.cos(h.z) + y + sink, dx = reach * Math.sin(h.z);
    // a foot the lunge leaves out of reach is dragged along the floor after him, instead of coming up off it
    const far = Math.sqrt(Math.max(0.01, REACH * REACH - dy * dy - dx * dx)), dz = clamp(ahead - z, Math.min(-far, ahead), Math.max(far, ahead));
    const [hx, kx, rz] = solveLeg(dz, dy, dx, 0);
    const ax = a.x + h.x + n.x - hx - kx;
    legs.push([h, hx, h.x], [n, kx, n.x], [a, ax, a.x]); rolls.push([h, rz, h.z]);
    h.x = hx; n.x = kx; a.x = ax; h.z = rz;
  }
  R.torso.position.z -= z; R.torso.position.y += y;
  R.hips.position.z += z; R.hips.position.y -= y + sink;
  was = { R, z, y, sink, tz: R.torso.position.z, hz: R.hips.position.z, legs, rolls };
}
