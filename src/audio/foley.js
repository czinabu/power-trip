// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOLEY: footsteps and the small cloth / armour sounds of movement, which the combat sounds never covered.
//   - the hero's footfalls, timed by distance walked (so they match any gait), voiced by the arena's floor
//     (stone and sand in the temple, dull metal grating in the forge, deck plate on a warship, loose ash and grit on the
//     plains), lighter for the
//     Jedi's robes and boots, with a soft armour rattle for the Mandalorian and trooper
//     (no pitched FM tones on steps: they rang like little bells on every footfall)
//   - the nearest few foes' footfalls, placed in the world, so you hear a squad closing in before you see it
// Everything is quiet, throttled and skipped past a short range: it should add presence, never clutter the fight.

import { play, tooSoon } from './engine.js';
import { G, player, enemies, isGunner, shared } from '../state.js';
import { clamp, rand } from '../utils.js';

const N = o => play(Object.assign({ src: 'noise', pri: 0 }, o));
const T = o => play(Object.assign({ pri: 0 }, o));

/* one footfall on a floor. w = how heavy (0.4 light boots … 1.6 a brute); pos places it in the world (a foe) */
const FLOORS = {
  temple(w, pos){   // dry stone with a dusting of sand
    N({ pos, color: 'brown', g: 0.07 * w, a: 0.002, d: 0.07, filt: { type: 'lowpass', f: 700 + 200 * w } });
    N({ pos, g: 0.022 * w, a: 0.002, d: 0.05, filt: { type: 'bandpass', f: rand(2400, 3600), q: 1.1 } });
    T({ pos, type: 'sine', f: 120 / Math.sqrt(w), f2: 60, g: 0.05 * w, d: 0.07 });
  },
  foundry(w, pos){  // metal grating: a dull tread and a short gritty scuff (no ring)
    N({ pos, color: 'brown', g: 0.06 * w, a: 0.002, d: 0.06, filt: { type: 'lowpass', f: 900 } });
    N({ pos, g: 0.02 * w, a: 0.002, d: 0.04, filt: { type: 'bandpass', f: rand(1600, 2200), q: 0.9 } });
    T({ pos, type: 'sine', f: 100 / Math.sqrt(w), f2: 55, g: 0.05 * w, d: 0.07 });
  },
  hall(w, pos){     // a warship's deck: a hard heel on thick plate, hollow under it (no ring)
    N({ pos, g: 0.036 * w, a: 0.001, d: 0.018, filt: { type: 'bandpass', f: rand(1900, 2600), q: 1.2 } });
    N({ pos, color: 'brown', g: 0.075 * w, a: 0.002, d: 0.055, filt: { type: 'lowpass', f: 620 } });
    T({ pos, type: 'triangle', f: 150 / Math.sqrt(w), f2: 82, g: 0.045 * w, d: 0.06 });
  },
  plains(w, pos){   // loose ash and grit that crunches under the heel
    N({ pos, color: 'pink', g: 0.06 * w, a: 0.004, d: 0.1, filt: { type: 'bandpass', f: rand(1200, 1900), q: 0.7 } });
    N({ pos, g: 0.03 * w, at: 0.025, a: 0.002, d: 0.05, filt: { type: 'highpass', f: 3000 } });
    T({ pos, type: 'sine', f: 90 / Math.sqrt(w), f2: 48, g: 0.035 * w, d: 0.08 });
  },
};
const floor = () => FLOORS[shared.arenaLayout] || FLOORS.temple;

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
      floor()(w); gear(w, run);
    }
  }

  // ── slide: a dragging scrape with a gritty tail; wall-run: quick scuffs of boots on the wall ──
  if (player.slideT > 0 && player.grounded){
    if ((slideSnd -= dt) <= 0){ slideSnd = 0.11; N({ color: 'pink', g: 0.045, a: 0.02, d: 0.16, filt: { type: 'bandpass', f: rand(900, 1500), q: 0.7 }, verb: 0.1 }); }
  } else slideSnd = 0;
  if (player.wallRun){
    if ((wallSnd -= dt) <= 0){ wallSnd = 0.2; N({ g: 0.035, a: 0.002, d: 0.06, filt: { type: 'bandpass', f: rand(1800, 2800), q: 1 } }); T({ type: 'sine', f: 110, f2: 60, g: 0.04, d: 0.07 }); }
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
    // (at most a dozen foe footfalls a second: each is three or four little voices of half a dozen audio nodes, built
    // and thrown away, and a packed fight's feet were building a hundred nodes a second for a texture no ear can count)
    if (es < 1.2 || tooSoon('fstep', 0.08)) continue;
    budget--;
    const heavy = e.type === 'brute' || e.type === 'phalanx' || (e.t && e.t.scale > 1.2), w = heavy ? 1.5 : 0.8;
    floor()(w, q);
    if (Math.hypot(q.x - p.x, q.z - p.z) < 14 && !/jedi|sith|acolyte|duelist/.test(e.type)) N({ pos: q, color: 'pink', g: 0.012 * w, a: 0.004, d: 0.09, filt: { type: 'bandpass', f: 3800, q: 1.4 } });   // armour plates
  }
}
