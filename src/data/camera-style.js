// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CAMERA STYLE (Settings · CAMERA): how much the camera moves on its own. Every hero, every mode: it's read by the follow
// rig (engine/camera.js), the lock-on (player/lockon.js) and the objective glance (game/glance.js).
//   COMFORT   the steadiest view: no banking, the smallest FOV swings, a slow, rare zoom, and a lock that never hops
//   STANDARD  the default: no banking, FOV swings held to a few degrees, the zoom eases and only reacts to a real crowd
//   CINEMATIC the camera as it was before the comfort pass: strafe banking, full FOV kicks, the objective glance, the saber lock's side shot
// The player's own zoom (aiming down the sights, a scope), shake (the SHAKE slider), the kill cam and the finisher's
// slow-mo keep their own settings.
//   fovSwing  the most (degrees) the automatic FOV changes may move the view off its rest, all of them together:
//             dash and speed kicks, the trooper's sprint, a form's kick, an impact or finisher push-in, a story punch-in,
//             the lock-on squeeze
//   fovRate   how fast (per second) those kicks ease in and out
//   roll      share of the bank into a strafe (and of a listing deck's tilt: `list`)
//   shakeRoll share of the screen shake that tilts the horizon (the rest of the shake still moves the lens)
//   zoomRate  share of the follow distance's easing speed: lower is a slower, gentler push in and out
//   speedPull share of the gunners' pull back at speed (a fast boost or a sprint backs the lens off for room)
//   crowdFrom how many foes close in before the lens backs off for the crowd (0: from the first one)
//   calm      with nobody to fight, the lens settles lower and closer behind the hero (engine/calm-view.js)
//   punch     share of a story beat's punch-in (the lens tucking in and leaning toward a foe's rage)
//   glance    on an objective handoff, swing the view to where the next one is
//   relock    a locked foe falls: 'any' hands the lock to the next foe in view; 'near' only to one already near the
//             crosshair (no swing across the screen); 'none' lets go and waits for the lock button
//   lead      share of the look-ahead into your motion (the gunners' aim point runs ahead of you as you move: a drift)
//   idleSway  the faint handheld drift while standing still (engine/camera.js; 0 holds the view still)
//   focusLook share of a mouse or stick look that still turns the view while locked on
//   leap      share of the way a held Force jump is filmed: the lens left low on the climb, over him at the top (data/leap.js)
//   open      a new place opens on a picture of it, and the lens comes in from there to the play view (game/first-picture.js)
//   bind      while blades are locked, swing the lens out to a side shot of the bind. Off, the view stays where you had it: it only comes
//             round as far as it takes to keep the foe in the picture (enemies/duel.js)
import { G } from '../state.js';

export const CAMERA_STYLES = ['comfort', 'standard', 'cinematic'];
export const CAMERA_STYLE = {
  comfort:   { fovSwing: 2,   fovRate: 3, roll: 0, list: 0.35, shakeRoll: 0,   zoomRate: 0.45, speedPull: 0.5,  crowdFrom: 3, calm: false, punch: 0.3, glance: false, relock: 'none', focusLook: 0.55, lead: 0.3, idleSway: 0, leap: 0.25, open: false, bind: false },
  standard:  { fovSwing: 4,   fovRate: 4, roll: 0, list: 0.7,  shakeRoll: 0.5, zoomRate: 0.6,  speedPull: 0.75, crowdFrom: 2, calm: true,  punch: 0.6, glance: false, relock: 'near', focusLook: 0.45, lead: 0.5, idleSway: 0, leap: 0.8, open: true, bind: false },
  cinematic: { fovSwing: 1e9, fovRate: 7, roll: 1, list: 1,    shakeRoll: 1,   zoomRate: 1,    speedPull: 1,    crowdFrom: 0, calm: true,  punch: 1,   glance: true,  relock: 'any',  focusLook: 0.15, lead: 1,   idleSway: 1, leap: 1, open: true, bind: true },
};
export const DEFAULT_CAMERA_STYLE = 'standard';
// 'near' re-lock: the next foe must sit within this cone of the view's centre (cosine of the angle off it: ~22°)
export const RELOCK_CONE = 0.93;
// the player's current style's numbers
export const camStyle = () => CAMERA_STYLE[G.camStyle] || CAMERA_STYLE[DEFAULT_CAMERA_STYLE];
// the two the camera does all by itself, `calm` and `open`: not for whoever has told their whole system to move less, either
const LESS = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export const camItself = (what) => camStyle()[what] && !(LESS && LESS.matches);
// CAMERA SWAY's default (Settings): how much of the Jedi rig's follow lag shows. 1 is Jedi Academy's; 0.8 was the old
// default, and the hero and crosshair drifted well off centre on every run and strafe (Caleb, Dec 2026: "too strong")
export const CAM_SWAY = 0.3;
