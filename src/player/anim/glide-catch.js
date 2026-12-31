// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GLIDE'S CATCH, ON HIS BODY (player/jedi/leap.js glideFall says when). For a moment he weighs what he did falling: he
   goes down on the Force as he would on a floor, his knees taking it over boots that stay where they were, his chest over
   them and his hands a beat behind, and is lifted out of it again. Laid over whatever he flies in once the pose is done, and
   taken off first thing in the next frame, so every form and empty hands have it alike and no pose that damps from its own
   values ever sees it. Shown only. Kept on the player, so an ally or a partner posed with this code has their own. */

import * as THREE from 'three';
import { clamp } from '../../utils.js';
import { player } from '../../state.js';

/* in / out s down into it and up out of it · hip, knee, lean, nod, arm rad at a plain leap's catch, a fast fall's a third more ·
   lag s his hands come after his knees · over m off the floor it takes to have room for it · gone per s it fades if the glide is over */
const GIVE = { in: 0.1, out: 0.42, hip: 0.42, knee: 0.86, lean: 0.13, nod: 0.1, arm: 0.17, lag: 0.05, over: [0.7, 1.7], gone: 10 };
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const bump = t => t <= 0 ? 0 : t < GIVE.in ? smooth(t / GIVE.in) : 1 - smooth((t - GIVE.in) / GIVE.out);
const _p = new THREE.Vector3();
const boot = R => Math.min(R.legL.ank.getWorldPosition(_p).y, R.legR.ank.getWorldPosition(_p).y);

export function glideCatchOff(R, vis){
  const on = player._catchOn; if (!on) return;
  player._catchOn = null;
  if (on.R === R) lay(R, vis, on, -1);
}
function lay(R, vis, on, s){
  for (const L of [R.legL, R.legR]){ L.hip.rotation.x -= on.hip * s; L.knee.rotation.x += on.knee * s; L.ank.rotation.x -= (on.knee - on.hip) * s; }
  R.torso.rotation.x += on.lean * s; R.head.rotation.x += on.nod * s;
  R.armL.sh.rotation.x += on.arm * s; R.armR.sh.rotation.x += on.arm * s;   // (about the line through both shoulders, so two hands on a hilt stay on it)
  vis.position.y -= on.sink * s;
}

export function glideCatch(dt, R, vis){
  const p = player, L = p.glide && p.glide.on ? p.glide : null;
  let C = p._catch;
  if (L && !(C && C.of === L)){
    const h = p.group.position.y - (p.groundY || 0);
    C = p._catch = { of: L, t: 0, w: (0.75 + 0.55 * (L.k || 0.45)) * smooth((h - GIVE.over[0]) / (GIVE.over[1] - GIVE.over[0])) };
  }
  if (!C) return;
  C.t += dt; if (C.of !== L) C.w -= C.w * Math.min(1, dt * GIVE.gone);
  if (C.t > GIVE.in + GIVE.out + GIVE.lag || C.w < 0.01){ if (C.of !== L) p._catch = null; return; }
  const k = bump(C.t) * C.w, on = p._catchOn = { R, hip: GIVE.hip * k, knee: GIVE.knee * k, lean: GIVE.lean * k, nod: GIVE.nod * k, arm: p.atkT > 0 ? 0 : GIVE.arm * bump(C.t - GIVE.lag) * C.w, sink: 0 };
  const was = boot(R); lay(R, vis, on, 1);
  on.sink = Math.max(0, boot(R) - was); vis.position.y -= on.sink;
}
