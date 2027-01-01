// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The loading screen into a mode: the boot loader (index.html #boot, styles/boot.css) comes back over the screen whenever
// a run is built (campaign, a mission, survival, training, the sandbox, a co-op join, a retry or a restart). Building a
// level (the arena, its foes, every shader the fight will need) holds the page for a moment; without this the menu just
// froze on its last frame. The screen is painted FIRST, the build waits for that paint, and the screen lifts once the
// new level has drawn a few frames, so it never flashes the half-built world.

import { fadeTo, liftFade } from '../world/doorway.js';
import { wipe, stopWipe } from './wipe.js';
import { fullscreenSettled } from './fullscreen.js';
import { newPlace } from '../engine/send.js';
import { G } from '../state.js';
import { bladeColor } from '../player/helpers.js';

const el = () => document.getElementById('boot');
let loading = false, lift = 0, over3d = false;

// the blade's progress (0..1), how long it takes to get there (s), and the line under it, as the boot loader shows them
function stage(b, p, over, label){
  b.style.setProperty('--pt', over + 's'); b.style.setProperty('--p', p.toFixed(3));
  if (label) b.querySelector('.bt-status').textContent = label;
}
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

export const loadingNow = () => loading;
/* the screen covers the whole view and what is behind it is about to go: the main loop draws none of it (main.js). From the menu there is no
   place to draw yet, and three.js built the hero's programs over again for it, without a fog: up to a second with the menu still on the glass */
export const nothingToSee = () => over3d;
// ui/portrait.js fills this in: a hero whose look has changed since their picture was taken has a new one taken, behind the screen
export const portraitHooks = { fresh: null };
// game/cast-bodies.js fills this in: what the story's people are made of is here before a run is built
export const runHooks = { first: null };

// a mode started while something else was still loading (the hub's next room): once that is done or given up, this one goes,
// if it is still wanted (a double click's isn't: the first has it in play by then). Dropped, it left the menu shut on nothing
let waiting = null;
function goWaiting(){ const w = waiting; waiting = null; if (w && w[1]()) loadInto(...w); }

/* run `build` (the synchronous start of a mode) behind the loading screen. `stillWanted`, when given, is asked once the
   screen is up: false (the player backed out to the menu in the meantime) skips the build and lifts the screen. `quick`: no wipe on (one
   hub room to the next). */
export async function loadInto(build, stillWanted, quick = false){
  const b = el();
  if (!b){ build(); return; }   // (a page without the loader: build as before)
  if (loading){ if (stillWanted && !quick) waiting = [build, stillWanted]; return; }   // already on the way in (a second lock event, a double click): kept in case the one under way isn't it
  loading = true; clearTimeout(lift);
  // from the menu it is up at once, fully opaque, the blade a third out: no fade or slide in (the build holds the page, and
  // would freeze a transition half-way), the menu just gives way to it. From a place in play (the hub, a mission) it wipes
  // on over it first, and the build waits for that; a jump's flash (ui/hyperspace.js) has covered the screen already
  const over = G.mode === 'play' && !G.zone && !quick && !document.querySelector('.hyp');
  // the hero being played stands over it alone, lit in their own colour (a Jedi's is their blade's)
  b.dataset.who = G.hero;
  if (G.hero === 'jedi') b.style.setProperty('--own', '#' + bladeColor().toString(16).padStart(6, '0')); else b.style.removeProperty('--own');
  stage(b, 0.32, 0, 'Building the world');
  stopWipe(b); b.hidden = false; b.classList.remove('out', 'wiping', 'full'); b.classList.add('again', 'solo');
  void b.offsetWidth;   // (the jump lands before the blade sets off)
  // two frames: the first rAF runs before that frame's paint, the second after it, so the screen is on the glass
  // before the build holds the page
  if (over) await new Promise(r => wipe(b, { on: true, done: r }));
  over3d = true;
  await frame();
  await fullscreenSettled();   // (the click that starts a run also takes the game fullscreen)
  if (portraitHooks.fresh) await portraitHooks.fresh(G.hero);
  stage(b, 0.8, 3);   // (the blade goes on growing while the build holds the page: transforms and fades run without it)
  if (!quick && runHooks.first) await runHooks.first();
  await frame(); await frame();
  if (stillWanted && !stillWanted()){ finish(b); return; }
  over3d = false;   // (the new place's first frames are drawn behind it)
  try { build(); newPlace(); }
  catch (err){ finish(b); throw err; }
  stage(b, 0.86, 0.3, 'Almost there');
  // three frames of the new level (its first picture, any program still linking), then the screen goes
  for (let i = 0; i < 3; i++) await frame();
  finish(b);
}
function finish(b){
  stage(b, 1, 0.2, 'Ready'); b.classList.add('full');
  loading = over3d = false;
  lift = setTimeout(() => {
    b.classList.add('out', 'wiping');   // (out: lifted, nothing on it takes a click; wiping: still drawn while the edge crosses it)
    wipe(b, { done: () => { if (!loading){ b.hidden = true; b.classList.remove('wiping'); } } });
  }, 160);
  goWaiting();
}

/* A QUICK WAY BACK IN: a retry on the map you're already on (a death's RETRY) needs no loading screen. The screen dips to
   black, the level is rebuilt behind it (the same map: its shaders and textures are warm, so it's quick) and comes back
   up as the new arena lifts the fade (world/arena.js resetDoorway). */
const DIP = 0.22;
export async function dipInto(build, stillWanted){
  if (loading) return;
  loading = true;
  fadeTo(1, DIP, true);
  await new Promise(r => setTimeout(r, DIP * 1000 + 40));
  await fullscreenSettled(); await frame();
  if (stillWanted && !stillWanted()){ loading = false; liftFade(); goWaiting(); return; }
  try { build(); newPlace(); }
  finally { loading = false; liftFade(); goWaiting(); }
}
