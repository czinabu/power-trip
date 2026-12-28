// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PADAWAN'S BLADE LOOKS AFTER ITSELF, as yours does (player/holster.js): out, with the hilt on the belt (both of them, in
// Jar'Kai), until there is a fight. It lights as foes close in on either of you, or at once with a cut, a guard, a catch or a
// power, and once it has been calm for a moment it goes out and back to the belt. Never lit through a scene. Off at the post in
// the hub too. A lesson or a day on the mat takes it in hand (drawn) and says for itself what it does.
//
// Every state is the stand-in's own copy of what the hero has (unlit, stowed, reach: player/stand-in.js), so the walk, the
// stand at ease and the belt are the hero's too.

import { G } from '../state.js';
import { S as SFX } from '../audio/sfx.js';
import { asStandIn } from '../player/stand-in.js';
import { syncHolster, REACH, BLADE_AUTO } from '../player/holster.js';
import { inCombat } from '../player/mobility.js';
import { fitBlade, extShown } from '../fx/trail.js';
import { syncOffSaber } from '../player/model/weapons.js';
import { STANCES } from '../data/stances.js';

const UP = 0.2, DOWN = 0.26, NEAR = 14;   // (s it takes to run out and back in, as yours: fx/trail.js EXT · m from them to a foe that lights it)
const hang = (S) => asStandIn(S, () => { syncHolster(); syncOffSaber(S.state, true); });
const long = (S, e, dir) => fitBlade(S.state, dir ? extShown(e, dir) : 1, false, (STANCES[S.g.stance] || {}).bladeLen || 1);

// on the belt, or in the hand and lit, there and then with no sound
export function sheathed(S){ Object.assign(S.state, { unlit: true, stowed: true, reach: null }); S.ext = { e: 0, dir: 0, calm: 0 }; hang(S); }
export function drawn(S){ Object.assign(S.state, { unlit: false, stowed: false, reach: null }); S.ext = null; hang(S); long(S, 1, 0); }

const acting = (P) => P.atkT > 0 || P.blockHeld || !!P.deflectAnim || P.castT > 0 || !!P.swing;
// every frame of a squadmate whose blade does this (S.ext). a: the squadmate, foe: who they are on
export function stepBlade(a, S, dt, foe){
  const B = S.ext, P = S.state; if (!B) return;
  const p = a.group.position, close = foe && !foe.dead && Math.hypot(foe.group.position.x - p.x, foe.group.position.z - p.z) < NEAR;
  const hot = !(G.cutscene && !G.sceneLit) && !a.group.userData.talk && (acting(P) || close || inCombat());
  B.calm = hot ? 0 : B.calm + dt;
  if (hot && P.unlit){
    Object.assign(P, { unlit: false, stowed: false, reach: null }); hang(S);
    if (B.dir >= 0) B.e = 0;   // (on its way in: it turns round where it is)
    B.dir = 1; SFX.ignite(S.g.stance, p);
  } else if (!hot && !P.unlit && (B.calm > BLADE_AUTO.calm || G.cutscene)){ P.unlit = true; B.e = 1; B.dir = -1; SFX.retract(S.g.stance, p); }
  if (B.dir){
    B.e = Math.min(1, Math.max(0, B.e + B.dir * dt / (B.dir > 0 ? UP : DOWN))); long(S, B.e, B.dir);
    if (B.dir > 0 ? B.e >= 1 : B.e <= 0){ if (B.dir < 0){ hang(S); P.reach = { dir: -1, t: 0 }; } B.dir = 0; long(S, 1, 0); }
  }
  // out: the hand takes the hilt across to the belt
  const R = P.reach; if (!R) return;
  R.t += dt;
  if (!P.stowed && R.t >= REACH.dur * REACH.swap){ P.stowed = true; hang(S); }
  if (R.t >= REACH.dur) P.reach = null;
}
