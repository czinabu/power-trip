// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LEDGER, COME BACK (data/returns.js pens and chains; the engine: game/returns.js): the children running out have a plate over
// their heads. If you carried the Ledger out you can read every name on it. If you burned it they have the number they were given,
// until one of you is near enough to be told.

import { playerPos } from '../../player/helpers.js';
import { nearHero } from '../objectives.js';
import { inHand } from '../in-hand.js';
import { floater } from '../../fx/floaters.js';
import { V3, clamp } from '../../utils.js';
import { S as SFX } from '../../audio/sfx.js';
import { plate, dropPlate } from '../name-tag.js';

const LATE = [0.8, 0.97];   // of the way through their run
const HIGH = 2.36, WIDE = 1.5;   // over their feet and across, in their own size
const number = (W, i) => 'No. ' + String(W.first + i * 3 + (i > 3 ? 1 : 0)).padStart(3, '0');
function tag(A, i, k){
  const W = A.W, known = A.told.has(i), L = known ? W.look.saved : W.look.number, was = A.tags[i];
  if (was && was.known === known && was.m === k.m) return was;
  if (was) dropPlate(was.s);
  const s = plate(known ? W.names[i % W.names.length] : number(W, i), { ...L, w: WIDE }); s.position.y = HIGH; k.m.add(s);
  return A.tags[i] = { s, m: k.m, known, pop: known && !W.known ? 1 : 0 };
}
export const NAMES = {
  begin(A){ A.tags = []; A.told = new Set(); if (A.W.known) A.W.names.forEach((n, i) => A.told.add(i)); },
  step(A, dt, host){
    const L = A.API.line(), W = A.W; if (!L || !L.kids || !L.kids.length) return A.past ? false : undefined;
    const me = playerPos(); A.n = L.kids.length;
    L.kids.forEach((k, i) => {
      const p = k.m.position, out = k.m.visible && k.d > 0 && k.d < L.len - 0.4;
      if (host && !W.known && out && !A.told.has(i)){ const h = nearHero(p.x, p.z).pos; if (Math.hypot(h.x - p.x, h.z - p.z) < W.near) A.told.add(i); }
      const T = tag(A, i, k), d = Math.hypot(me.x - p.x, me.z - p.z);
      T.s.visible = out && d < W.far && !inHand(); if (!T.s.visible) return;
      T.s.material.opacity = clamp((W.far - d) / 6, 0, 1) * clamp((d - 0.7) / 0.8, 0.25, 1);
      if (T.pop === 1){ SFX.reward && SFX.reward(0); floater(V3(p.x, p.y + 2.3, p.z), W.names[i % W.names.length], W.look.saved.ink); }
      T.pop = Math.max(0, T.pop - dt * 2.5);
      const q = WIDE * (1 + T.pop * 0.5); T.s.scale.set(q, q * 0.2476, 1);
    });
    // (the last word on them while the last of them run: what comes next has words of its own)
    const f = A.API.frac(); if (host && A.on && (A.told.size >= A.n && !W.known || f >= LATE[0] && f < LATE[1])) last(A);
    if (A.past) return false;
  },
  snap: (A) => [...A.told],
  sync(A, w){ for (const i of w) A.told.add(i); },
  end(A){ for (const T of A.tags) if (T) dropPlate(T.s); A.tags = []; },
};
const last = (A) => A.close(A.W.known || A.told.size >= (A.n || 14) ? A.W.said : A.W.some);
