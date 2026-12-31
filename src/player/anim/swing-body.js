// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The body behind a cut (data/swing-body.js): the hips, feet and shoulders of the form's chamber, strike and
// follow-through, eased from one to the next with the swing's clock. animation.js lays it over the pose; the feet stay
// planted under it (anim/footing.js). A leap, a flip or a clash's recoil has no footing to push from, so it fades out there.

import { clamp } from '../../utils.js';
import { player, isGunner } from '../../state.js';
import { FORM_OF, SWING_STYLE } from '../../data/poses.js';
import { SWING_BODY, SWING_BODY_CUT } from '../../data/swing-body.js';
import { leapSpan } from '../../data/cut-feet.js';

const KEYS = ['sink', 'step', 'lean', 'roll', 'x', 'z'], LANDS = ['sink', 'x', 'z'];
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const HOP = 0.2;   // a cut that leaves the ground by more than this is a leap: the air carries the body

/* This frame's body offsets. `run` = how much the running stride owns the legs (0 standing .. 1). */
export function swingBody(dt, form, run){
  const B = player._swingBody || (player._swingBody = { sink: 0, step: 0, lean: 0, roll: 0, x: 0, z: 0, keep: 0, at: {} }), sw = player.swing;
  const on = !isGunner() && player.atkT > 0 && sw && sw.anim && !sw.recoil && player.grounded && !player.flip && !player.slamming;
  const D = on ? SWING_BODY[form] : null, A = D && sw.anim, C = SWING_BODY_CUT;
  const rate = Math.min(1, dt * (D ? C.ease : C.out));
  let a = null, b = null, t = 0, leap = false, land = 1;
  if (D){
    const k = Math.min(1, sw.t / sw.dur), strike = A.ts * 0.94;   // (the front foot is down just before the blade lands)
    if (k < A.tc){ b = D.c; t = smooth(k / A.tc); }
    else if (k < strike){ a = D.c; b = D.s; t = smooth((k - A.tc) / (strike - A.tc)); }
    else if (k < A.tf){ a = D.s; b = D.f; t = smooth((k - strike) / (A.tf - strike)); }
    else { a = D.f; t = smooth((k - A.tf) / (1 - A.tf)); }
    leap = A.hop > HOP;
    if (leap){   // a leap: nothing to push from in the air, and he sinks into the landing and stands up out of it
      const [, to] = leapSpan(sw), u = (k - to) / Math.max(0.05, 1 - to);
      a = b = D.f; t = 0; land = k < to ? 0 : smooth(u / 0.12) * (1 - smooth((u - 0.35) / 0.65));
    }
  }
  const id = D && sw.pat && sw.pat.id, spin = D && ((sw.spin && sw.spin.turns) || A.spin);
  const side = (A && A.side) || 1, m = C[id];
  const own = (q, v) => {   // (what this cut makes of the form's own)
    if (m && m[q] !== undefined) v *= m[q];
    if (sw.back && C.back[q] !== undefined) v *= C.back[q];
    if (spin && C.spin[q] !== undefined) v *= C.spin[q];
    if (C.run[q] !== undefined) v *= 1 + (C.run[q] - 1) * run;
    return q === 'roll' || q === 'x' ? v * side : v;
  };
  for (const q of KEYS){
    let v = 0;
    if (D){
      v = ((a ? a[q] : 0) * (1 - t) + (b ? b[q] : 0) * t) * land;
      if (A.drive && A.dual.body[q]) v += A.dual.body[q] * A.drive;   // (Jar'Kai's shoto: carried in by the body, anim/saber.js dualSwing)
      v = own(q, v);
    }
    B[q] += (v - B[q]) * rate;
  }
  for (const q of LANDS) B.at[q] = D ? own(q, D.s[q]) : B[q];   // where the hips will be as the blade lands (anim/jedi-feet.js reach)
  // where the lunge will be as the blade lands: the lead foot is put down there once (anim/footing.js), not chased frame by frame
  B.hit = 0;
  if (D){ B.hit = D.s.step * (leap ? 0.6 : 1); const m = C[id]; if (m && m.step !== undefined) B.hit *= m.step; if (sw.back) B.hit *= C.back.step; if (spin) B.hit *= C.spin.step; B.hit *= 1 - run; }
  B.keep = D ? D.keep * (1 - run) : 0;
  return B;
}
