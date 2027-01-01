// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT COMES OUT OF THE CHAIR (data/empty-chair.js RING): a ring that goes out across the whole floor from the foot of the steps, and hurts whoever
// has their feet on the ground as it passes. Jump it, or dash through it. The sleepers' part of the chapter and the duel (game/twists/chair.js)
// both use it.
//   rings()  → { fire(dmg), step(dt), clear(), n, last }   n: how many are out · last: 'hit' or 'over', the last one to reach you
import { scene } from '../engine/renderer.js';
import { G, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { ringMesh, hurtMe, shoveMe, dispose } from './twists/kit.js';
import { flashLight } from '../fx/lights.js';
import { sfx } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { RING } from '../data/empty-chair.js';

const FROM = 2.4;   // m from the middle of the chair: the front of the steps
export function rings(){
  const [cx, cz] = CUT_SPOTS.chair.seat, out = [], C = {
    last: '', hits: 0, fired: 0, get n(){ return out.length; },
    fire(dmg){ C.fired++; const m = ringMesh(0xa85cff, 0.05, 0.9), lo = ringMesh(0xd8b8ff, 0.012, 1); m.position.set(cx, 0.12, cz); lo.position.set(cx, 0.32, cz); scene.add(m, lo); out.push({ m, lo, r: FROM, dmg, done: false }); flashLight(0xa85cff, 9, 16, V3(cx, 3, cz + 2), 0.25); sfx(74, 0.9, 'sine', 0.1, 38); sfx(300, 0.35, 'triangle', 0.03, 120); G.shake = Math.max(G.shake, 0.14); },
    step(dt){
      const h = playerPos(), d = Math.hypot(h.x - cx, h.z - cz);
      for (let i = out.length - 1; i >= 0; i--){
        const q = out[i], was = q.r; q.r += RING.speed * dt; const k = Math.max(0, 1 - q.r / RING.far); q.m.scale.setScalar(q.r); q.lo.scale.setScalar(q.r); q.m.material.opacity = 0.25 + 0.65 * k; q.lo.material.opacity = 0.3 + 0.7 * k;
        // (the steps hide the first of it: nobody up on them is hit)
        if (!q.done && d > FROM + 1.6 && was - RING.w < d && q.r >= d - RING.w * 0.4){ q.done = true; const up = h.y - groundAt(h.x, h.z, h.y + 0.5) > RING.over || h.y > 0.9; C.last = up ? 'over' : 'hit'; if (!up){ C.hits++; hurtMe(q.dmg, cx, cz); shoveMe(5, cx, cz, 2); } }
        if (q.r > RING.far){ drop(q); out.splice(i, 1); }
      }
    },
    clear(){ for (const q of out) drop(q); out.length = 0; },
  };
  const drop = (q) => { for (const m of [q.m, q.lo]){ scene.remove(m); dispose(m); } };
  return C;
}
