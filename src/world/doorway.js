// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY ON between two chapters (game/aftermath.js): the screen's fade to black as the hero walks into the next chapter,
// and the one set of doors that opens on the way (below). Any chapter's walk on ends in goThrough's fade.
//
// THE TEMPLE DOORS: the great doors in the Jedha courtyard's temple front (world/arenas/temple.js), shut in every mode.
// The Jedi's story opens them at the end of the siege (a chapter's `doorway`: game/aftermath.js runs it): they swing in,
// a passage opens past the edge of the play space (the movement clamp lets the hero into the doorway: player/locomotion.js),
// and walking through it fades the screen to black. The fade lifts when the next arena is built (world/arena.js), so the
// archive comes up out of the dark with the hero at its south doors.
//
// Co-op: the host's calm snapshot carries the doors' state (game/aftermath.js calmSnap), so a guest's doors open with the
// host's and its screen goes dark with the host's.

import { shared } from '../state.js';
import { S } from '../audio/sfx.js';
import * as THREE from 'three';
import { wipe, stopWipe } from '../ui/wipe.js';

// state: 0 shut · 1 open (the passage is walkable) · 2 through (the fade is running)
const D = { doors: null, state: 0, open: 0, t: 0, then: null };
const SWING = 1.45, OPEN_TIME = 2.2, FADE_OUT = 1.1, FADE_IN = 1.3;

export function setTempleDoors(doors){ D.doors = doors; D.state = 0; D.open = 0; D.then = null; shared.passage = null; }
export const templeDoors = () => D.doors;
export const doorState = () => D.state;
// through the doors: the fade still running (nothing comes up over it) · the screen fully dark (the pop-ups a chapter's close
// brought can come up over the black, and the waiting card: ui/waiting.js)
export const doorFading = () => D.state >= 2 && D.t < FADE_OUT;
export const doorDark = () => D.state >= 2 && D.t >= FADE_OUT;
// where to stand before the doors (inside the play space), and the point just past them that counts as through
export const doorFront = () => D.doors && { x: D.doors.x, z: shared.arenaHalfZ - 2.4 };
export const doorThrough = () => D.doors && { x: D.doors.x, z: D.doors.z + 2.6 };

// arena.js: a new arena. The old doors are gone, and the screen comes back up if it went dark going through them
export function resetDoorway(){
  D.doors = null; D.state = 0; D.open = 0; D.then = null; shared.passage = null;
  liftFade();
}

export function openDoors(){
  if (!D.doors || D.state >= 1) return;
  D.state = 1;
  const d = D.doors;
  S.slam(new THREE.Vector3(d.x, 2, d.z));
  // the passage: the doorway's width, from the edge of the play space to the far end of the hall behind
  shared.passage = { x: d.x, hw: d.w / 2 - 0.55, z0: shared.arenaHalfZ - 1, z1: d.z + d.depth - 1.2 };
}
// through the doors: the screen goes to black, then `then` (the chapter closes: game/aftermath.js)
export function goThrough(then){
  if (D.state >= 2) return;
  if (D.doors) openDoors();
  D.state = 2; D.t = 0; D.then = then || null;
  fadeTo(1, FADE_OUT);
}

// every frame of play (main.js)
export function updateDoorway(dt){
  if (D.state === 2){
    D.t += dt;   // (on a guest too, which follows the host's fade with no `then` of its own: doorDark below)
    if (D.then && D.t >= FADE_OUT + 0.25){ const f = D.then; D.then = null; f(); }   // (through: the chapter closes)
  }
  if (!D.doors) return;
  const want = D.state >= 1 ? 1 : 0;
  if (D.open !== want){
    D.open = want ? Math.min(1, D.open + dt / OPEN_TIME) : 0;
    const k = D.open * D.open * (3 - 2 * D.open);   // (eased: heavy doors start slow and settle)
    for (const h of D.doors.hinges) h.g.rotation.y = h.sx * k * SWING;    // both leaves swing in, away from the courtyard
  }
}

/* the passage clamp (player/locomotion.js): true when the hero is in the open doorway, kept between its walls and short
   of its far end; false leaves the arena's own clamp to it */
export function passageHold(pp, r){
  const P = shared.passage;
  if (!P || pp.z < P.z0 - 0.4 || Math.abs(pp.x - P.x) > P.hw) return false;
  if (pp.z > P.z0 + 0.4) pp.x = Math.max(P.x - P.hw + r * 0.2, Math.min(P.x + P.hw - r * 0.2, pp.x));
  if (pp.z > P.z1) pp.z = P.z1;
  return true;
}

/* ---------- the way out of one place and into the next ----------
   Two ways to cover the change: the screen fades to black (a walk into the dark of a doorway, a retry's quick dip), or the
   old place's last picture stays up, still, while the next is built under it (holdPicture). When the new arena is up, either
   is wiped off it (ui/wipe.js); a dip just fades back.
   And a CUT (freezePicture): the old picture doesn't move, and stays until cutTo() takes it away, all at once */
let veil = null, still = null, plain = false, paint = null;
function veilEl(){
  if (veil) return veil;
  veil = document.createElement('div');
  veil.id = 'doorfade';
  veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;overflow:hidden;transition:opacity 1s ease';
  document.body.appendChild(veil);
  return veil;
}
// dip: over the same place (a retry), so it fades back up instead of wiping
export function fadeTo(v, secs, dip = false){
  const el = veilEl();
  if (v){ dropPicture(); lifting = false; plain = dip; el.style.zIndex = 3; }
  el.style.transition = 'opacity ' + secs + 's ease';
  el.style.opacity = String(v);
}
// main.js: draws the world's picture as it stands onto the game's canvas, and hands that canvas over
export function setPaint(fn){ paint = fn; }
function dropPicture(){ if (veil) stopWipe(veil); if (still){ still.remove(); still = null; } }
/* keep the picture on screen now, over whatever is built next (false: there's none to keep). It drifts in a hair while it
   holds, which the browser does by itself, so a long build doesn't look like a hang */
export function holdPicture(cut = false){
  if (fadedOut()) return true;
  const el = veilEl(), from = paint && paint();
  if (!from || !from.width) return false;
  dropPicture(); plain = lifting = false;
  const k = cut ? 1 : Math.min(1, 1600 / from.width), c = document.createElement('canvas');
  c.width = Math.round(from.width * k); c.height = Math.round(from.height * k);
  try { c.getContext('2d').drawImage(from, 0, 0, c.width, c.height); } catch(e){ return false; }
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;' + (cut ? '' : 'transition:transform 6s linear;will-change:transform');
  el.appendChild(c); still = c;
  el.style.zIndex = 3; el.style.transition = 'none'; el.style.opacity = '1';
  if (cut) pinned = true; else { void c.offsetWidth; c.style.transform = 'scale(1.045)'; }
  return true;
}
let pinned = false;
export const freezePicture = () => holdPicture(true);
export function cutTo(){ if (!pinned) return; pinned = false; veil.style.transition = 'none'; veil.style.opacity = '0'; dropPicture(); }
// a place built in the middle of the story (game/quiet.js): the black stays up through the build, until whoever holds it lets it
// go · and black from here on, with nothing under it to see: as it is past a doorway
export function keepDark(on){ if (on){ fadeTo(1, 0); pinned = true; } else pinned = false; }
export function stayDark(){ D.state = 2; D.t = FADE_OUT; D.then = null; fadeTo(1, 0.2); }
export function liftFade(){
  if (pinned || !veil || veil.style.opacity === '0' || lifting) return;
  if (plain || veil.style.opacity !== '1'){ fadeTo(0, FADE_IN); return; }
  // (over everything while it goes: the new place comes on whole, its card with it)
  lifting = true; veil.style.zIndex = 60;
  wipe(veil, { wait: 4, done: () => { lifting = false; veil.style.transition = 'none'; veil.style.opacity = '0'; veil.style.zIndex = 3; dropPicture(); } });
}
let lifting = false;
export const fadedOut = () => !!veil && !lifting && veil.style.opacity === '1';
export const veiled = () => !!veil && (lifting || veil.style.opacity === '1');   // (anything of the old place, or the black, still over the new one)
