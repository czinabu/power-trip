// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOLEY: footsteps and the small cloth / armour sounds of movement, which the combat sounds never covered.
//   - the hero's footfalls, timed by distance walked (so they match any gait), on whatever is underfoot: sand, deck plate,
//     a crate's lid, a puddle (world/matter.js says what, audio/takes.js how it sounds), lighter for the Jedi's soft
//     boots, with a soft armour rattle for the Mandalorian and trooper
//     (nothing on a step may ring: the first ones did, and it sounded like little bells on every footfall)
//   - the nearest few foes' footfalls, placed in the world, so you hear a squad closing in before you see it
// Everything is quiet, throttled and skipped past a short range: it should add presence, never clutter the fight.

import { play, tooSoon } from './engine.js';
import { hit, heft } from './hits.js';
import { underfoot, matterAt, matterOf, isWet } from '../world/matter.js';
import { G, player, enemies, isGunner } from '../state.js';
import { rand } from '../utils.js';

const N = o => play(Object.assign({ src: 'noise', pri: 0 }, o));
const T = o => play(Object.assign({ pri: 0 }, o));

/* one footfall at p. w = how heavy (0.4 light boots … 1.6 a brute); pos places it in the world (a foe) */
function footfall(p, w, pos){
  hit('step', underfoot(p), { pos, k: w, rate: heft(w), pri: 0 });
  if (w > 1.2) T({ pos, type: 'sine', f: 84, f2: 42, g: 0.06 * w, d: 0.1 });   // (a brute's weight, under it)
  if (!pos && isWet()) hit('step', 'water', { k: 0.4 * w, pri: 0 });          // (out in the rain)
}

/* the hero's plate or cloth, over the footfall */
function gear(w, run){
  if (isGunner()){   // beskar / armour plates knocking together at a run
    if (run) N({ g: 0.01, a: 0.001, d: 0.04, filt: { type: 'bandpass', f: rand(2600, 3200), q: 1.2 } });
    N({ color: 'pink', g: 0.012 * w, a: 0.004, d: 0.1, filt: { type: 'bandpass', f: 4200, q: 1.5 } });
  } else {           // robe and cloak: a soft fabric swish
    N({ color: 'pink', g: 0.016 * (run ? 1.3 : 0.8), a: 0.02, d: 0.14, filt: { type: 'bandpass', f: 1400, q: 0.6 } });
  }
}

let heroHalf = null, slideSnd = 0, wallSnd = 0, prevX = 0, prevZ = 0, prevInit = false;
const seen = new WeakMap();   // foe → { half } (its last stride half-cycle)

export function updateFoley(dt){
  const playing = G.mode === 'play' && !G.paused && !G.skillSelect && !G.cutscene;
  const p = player.group.position;
  if (!prevInit){ prevX = p.x; prevZ = p.z; prevInit = true; }
  const dx = p.x - prevX, dz = p.z - prevZ; prevX = p.x; prevZ = p.z;
  if (!playing || dt <= 0) return;

  // ── the hero ──
  const step = Math.hypot(dx, dz), speed = step / dt;
  const rooted = player.grounded && !player.hang && !player.mantle && !player.wallRun && !(player.slideT > 0) && !(player.dashT > 0) && !player.jetActive;
  // the footfall lands when the gait's own stride clock passes each half cycle (anim/gait.js), so it is in step with
  // the feet on screen at any speed; without a gait yet, nothing sounds
  const gt = player._gait, half = gt ? Math.floor(gt.cyc * 2) : 0;
  if (heroHalf === null || !gt) heroHalf = half;
  if (half !== heroHalf){
    heroHalf = half;
    if (rooted && speed > 1.2 && step < 3 && !tooSoon('hstep', 0.18)){
      const run = speed > 6.5, w = (isGunner() ? 0.95 : 0.7) * (run ? 1.15 : 0.8);
      footfall(p, w); gear(w, run);
    }
  }

  // ── slide: a dragging scrape with a gritty tail; wall-run: quick scuffs of boots on the wall ──
  if (player.slideT > 0 && player.grounded){
    if ((slideSnd -= dt) <= 0){ slideSnd = 0.14; hit('scrape', underfoot(p), { pri: 0, verb: 0.1 }); }
  } else slideSnd = 0;
  if (player.wallRun){
    if ((wallSnd -= dt) <= 0){ wallSnd = 0.2; hit('step', matterAt(p, 1) || matterOf(null), { k: 1.3, pri: 0 }); }
  } else wallSnd = 0;

  // ── nearby foes: on their own stride clock (enemies/gait.js), nearest few only ──
  let budget = 3;
  for (const e of enemies){
    const lg = e.legs;
    if (e.dead || !e.group || !lg || budget <= 0) continue;
    const q = e.group.position, half = Math.floor(lg.cyc * 2);
    let s = seen.get(e);
    if (!s){ seen.set(e, { half }); continue; }
    if (half === s.half) continue;
    s.half = half;
    if (Math.hypot(q.x - p.x, q.z - p.z) > 26) continue;
    const es = Math.hypot(lg.vx || 0, lg.vz || 0);
    // (at most a dozen foe footfalls a second: a packed fight's feet are a texture no ear can count)
    if (es < 1.2 || tooSoon('fstep', 0.08)) continue;
    budget--;
    const heavy = e.type === 'brute' || e.type === 'phalanx' || (e.t && e.t.scale > 1.2), w = heavy ? 1.5 : 0.8;
    footfall(q, w, q);
    if (Math.hypot(q.x - p.x, q.z - p.z) < 14 && !/jedi|sith|acolyte|duelist/.test(e.type)) N({ pos: q, color: 'pink', g: 0.012 * w, a: 0.004, d: 0.09, filt: { type: 'bandpass', f: 3800, q: 1.4 } });   // armour plates
  }
}
