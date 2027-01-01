// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HIPS IN A CUT AND A GUARD. The poses author how far the chest is turned (data/poses.js twist); this shares that
// turn with the hips, so the power comes up from the feet and the waist never twists further than a waist can. The
// chest keeps the turn it was given in the world, so the arms, the blade's path and what it hits don't change: the
// same angle is taken off the chest joint as is given to the hips. In a cut the hips run a little ahead of the chest.
//
// (The rig is drawn mirrored: a chest turned by +a inside `vis` is turned by -a in the world, while vis.rotation.y
// itself counts the plain way. So the chest's turn in the world is vis.rotation.y - torso - chest.)

import { clamp } from '../../utils.js';
import { player } from '../../state.js';

export const HIPS = {
  guard: 0.5,      // the hips' share of a guard's turn, standing
  cut: 0.48,       // ...and of a cut's
  forms: { djemso: 0.2, juyo: 0.3 },   // ...where a low cut passes the front leg: more would swing that leg into the blade
  lead: 0.06,      // s: how far ahead of the chest they run in a cut
  waist: 0.75,     // rad: the most the chest may be turned on the hips
  rate: 26,        // how quickly they answer (per second)
  settle: 9,       // ...and in and out of a guard
  most: 1.0,       // rad: the furthest they are ever carried round
};
// (every figure's own: a Jedi the game plays beside you is posed by this same code, player/stand-in.js)
const own = () => player._hipsTurn || (player._hipsTurn = { c: 0, shown: 0, was: null, v: 0, done: true });
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* Take last frame's share off (before the poses that ease from their own values). A move that has set the body's turn
   itself since (a flip, a roll) has already dropped it. */
export function hipsTurnOff(vis, R){
  const S = own(); S.done = false;
  if (Math.abs(vis.rotation.y - S.shown) > 1e-6){ S.c = 0; S.was = null; return; }
  vis.rotation.y -= S.c; R.chest.rotation.y -= S.c;
}
/* Lay this frame's on. `share` = the hips' part of the turn (0: let go); `spin` = whole turns laid over it, left alone. */
export function hipsTurnOn(dt, vis, R, share, cut = false, spin = 0, add = 0){
  const S = own(); S.done = true;
  // (wrapped: a spin-in's turn is kept within half a turn, so the plain difference can be a whole turn out)
  const raw = wrap(vis.rotation.y - spin), C = wrap(raw - R.torso.rotation.y - R.chest.rotation.y);
  let want = 0;
  if (share > 0){
    const v = S.was === null || !(dt > 0) ? 0 : clamp(wrap(C - S.was) / dt, -22, 22);
    S.v += (v - S.v) * Math.min(1, dt * 40);
    const ahead = cut ? C + S.v * HIPS.lead : C;
    let h = ahead * share;
    h = clamp(h, C - HIPS.waist, C + HIPS.waist);
    want = clamp(h + add, -HIPS.most, HIPS.most) - raw;
  } else S.v = 0;
  S.was = share > 0 ? C : null;
  S.c += (want - S.c) * (1 - Math.exp(-(cut ? HIPS.rate : HIPS.settle) * dt));
  if (Math.abs(S.c) < 1e-5) S.c = 0;
  vis.rotation.y += S.c; R.chest.rotation.y += S.c;   // (`add`: the hips turning by themselves under a still chest, as he stands)
  S.shown = vis.rotation.y;
}
/* anything that posed the arms without it lets it go */
export function hipsTurnEnd(dt, vis, R){ if (!own().done) hipsTurnOn(dt, vis, R, 0); }
/* the body square again under it (a cut's end) */
export function hipsSquare(vis){ const S = own(); vis.rotation.y = S.done ? S.c : 0; S.shown = vis.rotation.y; }
/* how much of vis.rotation.y is this layer's (the feet stay planted under it: anim/footing.js) */
export const hipsCarry = () => own().c;
/* where the chest faces in the world, the hips' share off (rad), for the eyes */
export const chestTurn = (vis, R, spin = 0) => wrap(vis.rotation.y - spin - R.torso.rotation.y - R.chest.rotation.y);
