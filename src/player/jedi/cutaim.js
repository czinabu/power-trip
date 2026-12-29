// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Cut aim, Jedi Academy style: each cut is an angle on the clock plus a height (data/stances.js CUT_ANGLE). A mouse
// flick, the movement keys or the form's string pick the angle; where you aim picks the height.

import * as THREE from 'three';
import { CUT_AIM, CUT_ANGLE, SWING_PATTERNS } from '../../data/stances.js';
import { G, keys, player, isGunner } from '../../state.js';
import { aimBand, aimPoint, besideAim, lastAim } from '../aim.js';
import { bodyHeight, bodyRadius } from '../../enemies/bodyshape.js';

const D2R = Math.PI / 180;

/* 'high' | 'mid' | 'low' — where the crosshair sits on the foe you're cutting at: head and shoulders, chest, legs
   (player/aim.js aimBand). With nobody under it or near the line, or locked on, how far the view is tipped up or down
   from where it sits in a fight. During a mouse flick: the height you were aiming at before it began. */
const pitchBand = pitch => pitch < CUT_AIM.pitchHigh ? 'high' : pitch > CUT_AIM.pitchLow ? 'low' : 'mid';
export function cutHeight(){
  if (flickAngle() != null) return FL.calmH || pitchBand(FL.calm);
  return aimBand() || pitchBand(G.pitch);
}

/* ---------------- the mouse flick (engine/input.js feeds it every mouse move) ---------------- */
const FL = { x: 0, y: 0, at: 0, calm: 0.2, calmH: null };
const now = () => performance.now() / 1000;
function decayed(){
  const k = Math.exp(-(now() - FL.at) / CUT_ANGLE.flick.tau);
  return { x: FL.x * k, y: FL.y * k };
}
export function noteFlick(dx, dy){
  const d = decayed();
  // the view's tilt from before this flick began: that's the height you were aiming at
  if (Math.hypot(d.x, d.y) < CUT_ANGLE.flick.min * 0.5){ FL.calm = G.pitch; FL.calmH = G.cutMouse && G.mode === 'play' ? aimBand() : null; }
  FL.x = d.x + dx; FL.y = d.y + dy; FL.at = now();
}
// the angle a flick right now would cut from, or null (no flick worth reading)
export function flickAngle(){
  if (!G.cutMouse) return null;
  const d = decayed();
  if (Math.hypot(d.x, d.y) < CUT_ANGLE.flick.min) return null;
  // the blade travels the way the mouse went (screen y runs down); the cut comes from the opposite side
  return ((Math.atan2(d.y, -d.x) / D2R) + 360) % 360;
}

/* a cut from `ang` degrees at height h, as a swing pattern: the side it comes in on (yF / yT: the body's turn, and the
   line a guard has to cover: enemies/duel.js patLine), and the hips' drop into a low flat cut */
export function anglePattern(ang, h){
  ang = ((ang % 360) + 360) % 360;
  const c = Math.cos(ang * D2R), s = Math.sin(ang * D2R), side = Math.abs(c) > 0.38;
  const line = h === 'low' && Math.abs(c) > 0.6 && Math.abs(s) < 0.45 ? 'Lo' : side ? (c > 0 ? 'R' : 'L') : 'H';
  return { id: 'ang', ang, h, line, yF: side ? c * 1.6 : 0.35, yT: side ? -c * 1.5 : -0.25,
    drop: h === 'low' ? 0.04 + 0.12 * Math.abs(c) : s < -0.5 ? 0.08 : 0, reach: 0.4 };
}
// the key family the rest of the swing code reads (the arc's width, strafe spins, the training's cut lesson)
function dirOf(ang){
  const c = Math.cos(ang * D2R), s = Math.sin(ang * D2R);
  return Math.abs(c) > 0.7 ? (c > 0 ? 'left' : 'right') : s > 0 ? 'forward' : 'neutral';
}
// the form's string: the next angle in it, picked up where it left off unless you stopped cutting a while
function stringAngle(advance){
  const S = CUT_ANGLE.strings[isGunner() ? 'djemso' : G.stance] || CUT_ANGLE.strings.niman;
  const st = player.cutStr || (player.cutStr = { i: 0, at: -9 });
  if (G.gt - st.at > CUT_ANGLE.reset) st.i = 0;
  const ang = S[st.i % S.length];
  if (advance){ st.i++; st.at = G.gt; }
  return ang;
}
const mirror = (ang, flip) => (flip ? (540 - ang) % 360 : ang);   // SWING preference: flip which way the side cuts sweep

/* the cut for this press: { pat, dir, h, flick } — dir is the key family (neutral / left / right / forward / back);
   pat the cut (an angle cut, or a keyed one: the thrust, the back strike, the finisher's). `advance` false only
   previews it (the HUD dial). */
// A buffered click belongs to the direction/height at the click. A neutral
// click still reads the form's string when the actual next swing starts.
// A fast direction reversal often overlaps opposite held keys for one frame.
// The last genuinely pressed key owns that axis of this cut (movement keeps
// its own existing cancellation rules); keyboard repeat never changes intent.
let cutKeySerial = 0;
const cutKeyOrder = { w: 0, s: 0, a: 0, d: 0 };
export function noteCutKey(key){
  if (Object.prototype.hasOwnProperty.call(cutKeyOrder, key) && !keys[key]) cutKeyOrder[key] = ++cutKeySerial;
}
function axisKeys(a, b){
  if (keys[a] && keys[b]) return cutKeyOrder[a] > cutKeyOrder[b] ? [true,false] : [false,true];
  return [!!keys[a], !!keys[b]];
}
export function cutInput(){
  const [w,s] = axisKeys('w','s'), [a,d] = axisKeys('a','d');
  return { w,s,a,d, h: cutHeight(), fa: flickAngle(), flip: G.swingMirror,
    pitch: G.pitch, press: player.atkHeld ? player.atkInput || null : null };
}
export function pickCut(step, advance = true, input = null){
  const K = CUT_ANGLE.keys, { w, s, a, d, h, fa, flip } = input || cutInput();
  if (fa != null) return { pat: anglePattern(fa, h), dir: dirOf(fa), h, flick: true };
  const side = d ? 'right' : a ? 'left' : null;
  let ang = null, dir, id;
  if (side){ dir = side; ang = w ? (side === 'left' ? K.fwdLeft : K.fwdRight) : s ? (side === 'left' ? K.backLeft : K.backRight) : K[side]; }
  else if (w){ dir = 'forward'; if (h === 'low') id = 'thrust'; else ang = K.forward; }
  else if (s){ dir = 'back'; id = 'back'; }
  else {
    dir = 'neutral';
    if (step === 2) id = 'forward';
    else { const sa = stringAngle(advance); if (sa === 'thrust') id = 'thrust'; else ang = sa; }
  }
  if (id) return { pat: SWING_PATTERNS[id], dir, h };
  return { pat: anglePattern(mirror(ang, flip), h), dir, h };
}

/* WHERE A CUT IS MEANT TO LAND — the crosshair's own line, at the distance of whoever is on it: the blade is brought
   onto this point as it strikes (anim/saber.js steerCut), sideways as well as up and down. Out past the blade's reach
   (or on nobody at all) it is the line REACH m out in front. With the crosshair a little over or beside a foe in reach,
   or a cut turned onto one (jedi/saberassist.js), it goes for that foe, as near the crosshair as his body comes. */
const REACH = 2, NEAR = 1.1, LOW = 0.35, TALL = 2.7, _cp = new THREE.Vector3();
export function cutPoint(sw){
  const pt = aimPoint(), p = player.group.position, o = lastAim.o, d = lastAim.d, on = lastAim.target;
  if (player.lockTarget && !player.lockLoose && on === player.lockTarget) _cp.copy(pt);   // (locked on: its chest)
  else {
    const dh = Math.hypot(d.x, d.z);
    if (dh < 0.2) return null;   // straight up or down
    const as = sw.assist && !sw.assist.dead && sw.assist.group ? sw.assist : null, foe = on || besideAim() || as;
    const g = foe && foe.group && foe.group.position, far = g ? Math.hypot(g.x - p.x, g.z - p.z) : REACH;
    // along the line from over the hero's own feet
    const t0 = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / (dh * dh);
    _cp.copy(o).addScaledVector(d, t0 + THREE.MathUtils.clamp(far, NEAR, REACH) / dh);
    if (g && far < REACH + 1.5){
      // (never the very top of his head: the blade would skim over it)
      _cp.y = THREE.MathUtils.clamp(_cp.y, g.y + LOW, g.y + (foe.t ? bodyHeight(foe) : 2.4) - 0.2);
      const r = foe.t ? bodyRadius(foe) * 0.5 : 0.4;
      const k = Math.min(1, REACH / Math.max(far, 0.1)), gx = p.x + (g.x - p.x) * k, gz = p.z + (g.z - p.z) * k, dx = _cp.x - gx, dz = _cp.z - gz, off = Math.hypot(dx, dz);
      if (!on && off > r){ _cp.x = gx + dx / off * r; _cp.z = gz + dz / off * r; }
    }
  }
  _cp.y = THREE.MathUtils.clamp(_cp.y, p.y + LOW, p.y + TALL);
  return _cp;
}
