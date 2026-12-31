// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW EACH FORM DOES EVERYTHING ELSE OFF THE GROUND — keyed moves in the terms of data/acrobatics.js (its header explains
   the channels), drawn by player/anim/acro.js and, where the move has no length of its own, clocked by player/anim/stages.js.
   Shown only: speeds, timings and hits are the moves' own.

     evade  the flip out of a raised guard (guard up and SPACE): fwd / side / back, 0.72 s, down again at about 0.76
     over   Ataru's, over a foe's head to its back (jedi/overflip.js): down again at 0.73. He turns to face it on the way, which is not a key
     wall   the kick off a wall: back off one he faces, fwd off one he runs along, 0.66 s, still in the air at the end
     slam   the jump attack (X): `wind` to 0.4, the drop to 0.53, touchdown at 0.55 and up again by 1.
            `up` is the wind-up off the ground, which has nearly twice as long
     cut    the aerial cut: drawn back to 0.4, the flight in to 1 (the cut itself is one of the form's swings)
     leap   the Force leap (SPACE held): off the ground to 0.12, the climb to 0.45, over the top to 0.55, the drift down
            wandering between 0.6 and 0.8, and reaching for the floor to 1
     jump   a plain jump: only the arms and the trunk, 0 off the ground, 0.5 the top, 1 down (the legs: anim/air.js) */

const DOWN = { u: 0.94, foot: 1 };   // his boots on the floor for the end of it

export const LEAPS = {
  /* FORM I SHII-CHO: the plainest of them, and all of it at arm's length */
  shiicho: {
    evade: {
      fwd: { keys: [   // the straddle: over it with his legs thrown wide and the blade swept along underneath
        { u: 0.11, pitch: 0.12, lean: 0.35, twist: 0.4, legs: 'coil', arm: 'low' },
        { u: 0.34, pitch: 0.42, lift: 0.4, lean: 0.35, twist: 0.1, legs: [-1.5, 0.1, -1.5, 0.1, 0.85], arm: 'reap' },
        { u: 0.56, pitch: 0.2, lift: 0.36, lean: 0.4, twist: -0.4, legs: [-1.2, 0.3, -1.2, 0.3, 0.7], arm: 'across' },
        { u: 0.79, foot: 1, pitch: 0, lift: 0.04, lean: 0.2, twist: -0.1, legs: 'reach', arm: 'front' }, DOWN ] },
      side: { keys: [   // a big plain cartwheel, everything out like the spokes
        { u: 0.11, roll: 0.03, side: 0.3, legs: [-0.3, 0.3, -0.7, 1.1, 0.4, 0.1], arm: 'front' },
        { u: 0.34, roll: 0.32, lift: 0.35, side: 0.05, legs: [-0.15, 0.1, 0.15, 0.12, 0.8], arm: 'wide' },
        { u: 0.58, roll: 0.76, lift: 0.35, side: -0.05, legs: [-0.2, 0.12, 0.15, 0.15, 0.8], arm: 'wide' },
        { u: 0.79, foot: 1, roll: 1, lift: 0.04, side: 0.1, lean: 0.12, legs: 'wideL', arm: 'low' }, DOWN ] },
      back: { keys: [   // one slow turn over backward, opened out like a star at the top
        { u: 0.11, somer: -0.02, lean: 0.2, nod: -0.2, legs: 'sit', arm: 'front' },
        { u: 0.34, somer: -0.3, lift: 0.4, lean: -0.3, nod: -0.3, legs: [0.2, 0.3, 0.25, 0.35, 0.5], arm: 'wide' },
        { u: 0.58, somer: -0.78, lift: 0.4, lean: 0.1, legs: [-0.9, 0.5, -0.8, 0.6, 0.4], arm: 'wide' },
        { u: 0.77, foot: 1, somer: -1, lift: 0.05, lean: 0.3, legs: [-0.8, 1.0, -0.6, 1.0, 0.25], arm: 'across' }, DOWN ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.03, lean: 0.35, legs: [-1.6, 1.7, -1.5, 1.8, 0.2], arm: 'front' },
        { u: 0.34, somer: -0.26, lift: 0.1, lean: -0.3, nod: -0.3, legs: [0.1, 0.15, 0.2, 0.2, 0.35], arm: 'wide' },
        { u: 0.6, somer: -0.74, lean: 0.15, legs: [-1.1, 1.2, -1.0, 1.2, 0.3], arm: 'wide' },
        { u: 0.82, somer: -1, lean: 0.25, legs: 'step', arm: 'across' } ] },
      fwd: { keys: [
        { u: 0.14, lean: 0.25, twist: 0.45, legs: [-1.5, 1.6, 0.4, 0.2, 0.15], arm: 'low' },
        { u: 0.42, pitch: 0.2, spin: -0.4, lift: 0.1, lean: -0.1, legs: 'star', arm: 'wide' },
        { u: 0.7, pitch: 0.1, spin: -0.95, twist: -0.3, legs: [-0.9, 0.9, 0.2, 0.7, 0.24], arm: 'across' },
        { u: 0.88, pitch: 0, spin: -1, lean: 0.12, legs: 'reach', arm: 'front' } ] },
    },
    slam: {   // both hands and all his weight, down wide, and the floor swept clear on the way up
      wind: [ { u: 0.22, pitch: -0.12, lean: -0.2, legs: [-0.5, 0.9, 0.2, 1.1, 0.3], arm: 'high' }, { u: 0.4, pitch: -0.2, lean: -0.38, nod: -0.1, legs: [0.1, 1.2, 0.2, 1.3, 0.35], arm: 'behind' } ],
      down: [ { u: 0.53, pitch: 0.3, lean: 0.4, nod: 0, foot: 0, legs: [-0.7, 0.7, -0.5, 0.7, 0.4], arm: 'chop' }, { u: 0.6, pitch: 0.08, foot: 1, lean: 0.62, nod: -0.3, twist: 0, legs: [-1.3, 1.75, -1.15, 1.75, 0.55], arm: 'smash' },
        { u: 0.76, foot: 1, lean: 0.5, twist: 0.4, legs: [-1.15, 1.5, -1.0, 1.5, 0.52], arm: 'reap' }, { u: 0.93, lean: 0.14, twist: 0.05, nod: 0, legs: [-0.5, 0.7, -0.3, 0.6, 0.28], arm: 'front' } ],
    },
    cut: { keys: [ { u: 0.36, pitch: 0.1, twist: 0.55, lean: 0.1, legs: 'boundR', arm: 'low' }, { u: 0.7, pitch: 0.45, twist: 0.7, lean: 0.05, nod: -0.25, look: -0.4, legs: 'bound', arm: 'low' }, { u: 1, pitch: 0.35, twist: 0.45, nod: -0.2, look: -0.25, legs: 'split', arm: 'wide' } ] },
    leap: { keys: [
      { u: 0.1, lean: -0.1, legs: [0.1, 0.1, 0.35, 0.15, 0.08], arm: 'low' },
      { u: 0.32, pitch: 0.12, lean: 0.02, twist: 0.25, legs: [-1.3, 1.3, 0.45, 0.6, 0.15], arm: 'wide' },
      { u: 0.55, pitch: 0.05, lean: 0.1, twist: 0, legs: [-0.9, 0.9, -0.3, 1.0, 0.3], arm: 'wide' },
      { u: 0.7, pitch: 0.02, lean: 0.14, twist: -0.15, legs: [-0.45, 0.6, 0.05, 0.75, 0.32], arm: 'reap' },
      { u: 0.82, lean: 0.06, twist: 0.12, legs: [-0.15, 0.75, -0.5, 0.7, 0.32], arm: 'wide' },
      { u: 1, lean: 0.1, twist: 0, legs: 'reach', arm: 'front' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.1, twist: 0.25, arm: 'low' }, { u: 0.55, lean: -0.04, twist: 0.05, arm: 'wide' }, { u: 0.95, lean: 0.12, arm: 'front' } ] },
  },

  /* FORM II MAKASHI: he does not tumble. He steps through the air, and the point is always on somebody */
  makashi: {
    evade: {
      fwd: { keys: [   // THE BALESTRA: one long flat spring behind the point, down in the lunge
        { u: 0.11, pitch: 0.06, twist: -0.3, legs: [0.3, 0.3, -1.0, 1.3, 0.04], arm: 'loaded' },
        { u: 0.34, pitch: 0.2, twist: -0.6, look: 0.4, lift: 0.3, legs: [0.75, 0.2, -1.35, 0.6, 0.04], arm: 'sword' },
        { u: 0.6, pitch: 0.16, twist: -0.6, look: 0.4, lift: 0.26, legs: [0.85, 0.12, -1.3, 0.15, 0.04], arm: 'sword' },
        { u: 0.81, foot: 1, pitch: 0.12, twist: -0.5, look: 0.35, lift: 0, legs: [0.8, 0.2, -1.05, 0.95, 0.05], arm: 'sword' }, DOWN ] },
      side: { keys: [   // THE PASS: turned once on his own length, dead upright, the hilt at his lips
        { u: 0.11, spin: 0.03, bank: 0.08, legs: [-0.3, 0.5, -0.5, 0.8, 0.1, 0.2], arm: 'salute' },
        { u: 0.36, spin: 0.38, bank: 0.16, lift: 0.3, lean: -0.08, legs: [-0.5, 1.2, 0.05, 0.06, -0.04], arm: 'salute' },
        { u: 0.6, spin: 0.88, bank: 0.06, lift: 0.26, legs: [0.1, 0.2, -0.3, 0.25, 0.06], arm: 'trailS' },
        { u: 0.77, foot: 1, spin: 1, bank: 0, lift: 0.03, twist: -0.4, look: 0.3, legs: 'stepR', arm: 'sword' }, DOWN ] },
      back: { keys: [   // straight over backward like a page turned, and the point is waiting
        { u: 0.11, somer: -0.01, lean: -0.06, nod: -0.15, legs: [-0.7, 1.0, 0.1, 0.4, 0.02], arm: 'salute' },
        { u: 0.34, somer: -0.3, lift: 0.45, lean: -0.22, nod: -0.25, legs: 'line', arm: 'trailS' },
        { u: 0.58, somer: -0.8, lift: 0.42, lean: -0.04, legs: 'cross', arm: 'trailS' },
        { u: 0.75, foot: 1, somer: -1, lift: 0.06, twist: -0.4, look: 0.3, nod: 0, legs: 'backR', arm: 'sword' }, DOWN ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.12, legs: [-0.6, 0.9, -1.6, 1.6, 0.04], arm: 'salute' },
        { u: 0.36, somer: -0.28, lift: 0.1, lean: -0.24, nod: -0.25, legs: 'line', arm: 'trailS' },
        { u: 0.62, somer: -0.78, lean: -0.05, legs: 'cross', arm: 'trailS' },
        { u: 0.82, somer: -1, twist: -0.4, look: 0.3, nod: 0, legs: [0.2, 0.5, -0.5, 0.2, 0.04], arm: 'sword' } ] },
      fwd: { keys: [   // a step off it, as off a stair, turning to look at what he left
        { u: 0.14, twist: -0.2, legs: [0.3, 0.2, -1.3, 1.4, 0.04], arm: 'salute' },
        { u: 0.42, spin: 0.4, bank: 0.1, lift: 0.06, lean: -0.08, legs: [-0.5, 1.1, 0.05, 0.08, 0], arm: 'salute' },
        { u: 0.7, spin: 0.94, bank: 0, legs: 'cross', arm: 'trailS' },
        { u: 0.86, spin: 1, twist: -0.45, look: 0.3, legs: [0.45, 0.4, -0.7, 0.3, 0.04], arm: 'sword' } ] },
    },
    slam: {   // THE COUP DE GRACE: upright all the way down, one knee up, and the point put exactly there
      wind: [ { u: 0.2, lean: -0.05, legs: [-0.3, 0.5, -1.1, 1.4, 0.03], arm: 'salute' }, { u: 0.4, pitch: -0.06, lean: -0.12, twist: 0.25, legs: [0.12, 0.2, -1.45, 1.7, 0.03], arm: 'spike' } ],
      down: [ { u: 0.53, pitch: 0.08, lean: 0.12, twist: -0.3, foot: 0, legs: [0.35, 0.5, -0.9, 0.7, 0.03], arm: 'point' }, { u: 0.6, foot: 1, pitch: 0.12, lean: 0.24, twist: -0.5, look: 0.35, legs: [0.95, 0.35, -1.45, 1.55, 0.05], arm: 'point' },
        { u: 0.8, foot: 1, pitch: 0.08, lean: 0.14, twist: -0.5, look: 0.35, legs: [0.85, 0.3, -1.25, 1.25, 0.05], arm: 'point' }, { u: 0.95, pitch: 0, lean: 0, twist: -0.25, legs: 'stepR', arm: 'salute' } ],
    },
    cut: { keys: [ { u: 0.36, twist: 0.3, look: -0.25, legs: [0.4, 0.3, -1.3, 1.3, 0.03], arm: 'loaded' }, { u: 0.7, pitch: 0.4, twist: 0.35, nod: -0.3, look: -0.3, legs: [0.7, 0.2, -0.9, 0.5, 0.03], arm: 'loaded' }, { u: 1, pitch: 0.45, twist: -0.3, nod: -0.3, look: 0.2, legs: [0.6, 0.15, 0.3, 0.3, 0.02], arm: 'trailS' } ] },
    leap: { keys: [   // carried up like a man in a lift, his ankles crossed
      { u: 0.1, lean: -0.06, legs: [0.05, 0.08, 0.2, 0.1, 0.01], arm: 'trailS' },
      { u: 0.32, lean: -0.08, nod: -0.1, legs: [-0.95, 1.2, 0.12, 0.12, 0.01], arm: 'trailS' },
      { u: 0.55, lean: -0.05, legs: [-0.35, 0.6, 0.1, 0.12, 0], arm: 'salute' },
      { u: 0.7, twist: -0.3, look: 0.25, nod: 0.1, legs: [0.06, 0.12, 0.14, 0.34, -0.04], arm: 'sword' },
      { u: 0.82, twist: -0.2, look: 0.15, nod: 0.1, legs: [-0.12, 0.35, 0.18, 0.2, -0.02], arm: 'sword' },
      { u: 1, twist: -0.3, look: 0.2, legs: [0.1, 0.4, -0.4, 0.3, 0.05], arm: 'sword' } ] },
    jump: { keys: [ { u: 0.2, twist: -0.1, arm: 'salute' }, { u: 0.55, lean: -0.05, twist: -0.2, look: 0.15, arm: 'trailS' }, { u: 0.92, twist: -0.3, look: 0.2, arm: 'sword' } ] },
  },

  /* FORM III SORESU: a ball with a blade going round it */
  soresu: {
    evade: {
      fwd: { keys: [
        { u: 0.11, somer: 0.03, lean: 0.4, nod: 0.3, legs: 'coil', arm: 'shield' },
        { u: 0.32, somer: 0.34, lift: 0.3, lean: 0.6, nod: 0.4, wheel: 0.45, legs: 'tuck', arm: 'shieldR' },
        { u: 0.55, somer: 0.86, lift: 0.28, lean: 0.4, nod: 0.1, wheel: 1, legs: 'tuck', arm: 'shieldR' },
        { u: 0.7, somer: 1, lift: 0.08, wheel: 1, lean: 0.12, legs: [-1.1, 1.1, 0.1, 0.8, 0.1], arm: 'shield' },
        { u: 0.94, wheel: 1, foot: 1, legs: 'plant', arm: 'shield' } ] },
      side: { keys: [   // a shell of light: turned about behind two circles of the blade
        { u: 0.11, bank: 0.2, lean: 0.25, legs: [-0.55, 1.0, -0.85, 1.3, 0.3, 0.05], arm: 'shieldR' },
        { u: 0.34, bank: 0.35, spin: 0.3, lift: 0.3, lean: 0.35, wheel: 0.7, legs: [-1.5, 2.0, -1.2, 1.9, 0.1], arm: 'shieldR' },
        { u: 0.58, bank: 0.2, spin: 0.84, lift: 0.26, lean: 0.25, wheel: 1.6, legs: [-1.2, 1.7, -0.9, 1.6, 0.14], arm: 'shieldR' },
        { u: 0.77, foot: 1, bank: 0, spin: 1, lift: 0.02, wheel: 2, side: 0.1, lean: 0.2, legs: 'wideR', arm: 'shield' },
        { u: 0.94, foot: 1, wheel: 2 } ] },
      back: { keys: [   // a neat back tuck, two fingers at the foe before he is even down
        { u: 0.11, somer: -0.02, lean: 0.25, legs: 'sit', arm: 'shield' },
        { u: 0.32, somer: -0.34, lift: 0.34, lean: 0.4, nod: 0.1, legs: 'tuck', arm: 'shield' },
        { u: 0.55, somer: -0.86, lift: 0.32, lean: 0.3, legs: 'tuck', arm: 'shieldR' },
        { u: 0.71, somer: -1, lift: 0.08, lean: 0.06, twist: 0.45, look: -0.3, legs: 'back', arm: 'obi' },
        { u: 0.94, foot: 1, twist: 0.45, look: -0.35, legs: 'back', arm: 'obi' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.4, legs: [-1.7, 1.9, -1.6, 2.0, 0.08], arm: 'shield' },
        { u: 0.36, somer: -0.36, lean: 0.45, nod: 0.2, legs: 'tuck', arm: 'shield' },
        { u: 0.62, somer: -0.88, lean: 0.3, legs: 'tuck', arm: 'shieldR' },
        { u: 0.8, somer: -1, twist: 0.4, look: -0.3, legs: [-0.9, 0.8, 0.1, 0.9, 0.1], arm: 'obi' } ] },
      fwd: { keys: [
        { u: 0.14, lean: 0.35, legs: [-1.5, 1.7, -0.3, 1.0, 0.1], arm: 'shieldR' },
        { u: 0.42, somer: 0.45, lift: 0.08, lean: 0.55, nod: 0.3, wheel: 0.5, legs: 'tuck', arm: 'shieldR' },
        { u: 0.68, somer: 0.95, lean: 0.3, wheel: 1, legs: 'tuck', arm: 'shieldR' },
        { u: 0.82, somer: 1, wheel: 1, lean: 0.1, legs: [-0.9, 0.9, 0.1, 0.7, 0.1], arm: 'shield' } ] },
    },
    slam: {   // down behind his own guard, and the blow turned off to the side as he lands
      wind: [ { u: 0.22, lean: 0.12, legs: 'coil', arm: 'shield' }, { u: 0.4, pitch: -0.08, lean: -0.16, legs: [-1.3, 1.9, -0.9, 1.8, 0.1], arm: 'spike2' } ],
      down: [ { u: 0.53, pitch: 0.12, lean: 0.24, foot: 0, legs: [-0.9, 1.1, -0.2, 1.0, 0.1], arm: 'chop' }, { u: 0.6, pitch: 0.04, hug: 1, foot: 1, lean: 0.5, nod: -0.25, legs: [-1.3, 1.5, 0.2, 2.1, 0.16], arm: 'smash' },
        { u: 0.78, hug: 1, foot: 1, lean: 0.24, twist: 0.35, nod: -0.05, look: -0.25, legs: [-1.25, 1.45, 0.2, 2.1, 0.16], arm: 'obi' }, { u: 0.95, hug: 0, foot: 1, twist: 0.3, look: -0.2, legs: 'back', arm: 'obi' } ],
    },
    cut: { keys: [ { u: 0.36, lean: 0.15, twist: 0.3, legs: 'coil', arm: 'shieldR' }, { u: 0.7, pitch: 0.36, lean: 0.12, twist: 0.45, look: -0.3, nod: -0.25, legs: [-1.2, 1.3, 0.4, 0.7, 0.06], arm: 'obi' }, { u: 1, pitch: 0.3, twist: 0.4, look: -0.3, nod: -0.2, legs: 'bound', arm: 'obi' } ] },
    leap: { keys: [
      { u: 0.1, lean: 0, legs: [0.05, 0.1, 0.3, 0.12, 0.03], arm: 'shieldR' },
      { u: 0.32, pitch: 0.06, lean: 0.15, legs: [-1.3, 1.5, 0.1, 0.8, 0.06], arm: 'shieldR' },
      { u: 0.55, lean: 0.16, legs: [-1.1, 1.5, -0.7, 1.4, 0.1], arm: 'shieldR' },
      { u: 0.7, lean: 0.06, twist: 0.3, look: -0.2, legs: [-0.7, 0.9, -0.1, 0.9, 0.12], arm: 'obi' },
      { u: 0.82, lean: 0.1, twist: 0.2, look: -0.15, legs: [-0.4, 0.8, -0.4, 0.9, 0.12], arm: 'obi' },
      { u: 1, lean: 0.12, twist: 0.3, look: -0.2, legs: 'reach', arm: 'obi' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.14, arm: 'shield' }, { u: 0.55, lean: 0.12, twist: 0.1, arm: 'shieldR' }, { u: 0.92, lean: 0.1, arm: 'shield' } ] },
  },

  /* FORM IV ATARU: if there is air under him there is time for one more turn */
  ataru: {
    evade: {
      fwd: { keys: [   // THE FULL: over forward with a whole twist in the top of it
        { u: 0.09, somer: 0.04, lean: 0.4, twist: 0.4, legs: 'coil', arm: 'low' },
        { u: 0.3, somer: 0.36, spin: -0.12, lift: 0.5, lean: 0, legs: [-0.7, 0.2, 0.2, 0.3, 0.05], arm: 'tuck' },
        { u: 0.53, somer: 0.72, spin: -0.8, lift: 0.52, lean: -0.1, legs: 'cross', arm: 'tuck' },
        { u: 0.74, foot: 1, somer: 0.98, spin: -1, lift: 0.1, lean: 0.05, legs: 'bound', arm: 'wide' },
        { u: 0.94, somer: 1, foot: 1, lean: 0.2, legs: 'plant', arm: 'low' } ] },
      side: { keys: [   // THE WEBSTER: an aerial that turns as it goes over, both legs scything
        { u: 0.09, roll: 0.03, side: 0.35, legs: [-0.4, 0.4, -0.9, 1.3, 0.4, 0.1], arm: 'across' },
        { u: 0.32, roll: 0.36, spin: 0.08, lift: 0.5, side: 0.1, legs: [-0.7, 0.1, 0.6, 0.15, 0.7], arm: 'wide' },
        { u: 0.55, roll: 0.8, spin: 0.6, lift: 0.52, legs: [0.4, 0.3, -0.7, 0.2, 0.5], arm: 'wide' },
        { u: 0.75, foot: 1, roll: 1, spin: 0.97, lift: 0.08, lean: 0.2, legs: [-0.6, 1.0, -0.5, 1.0, 0.25], arm: 'low' },
        { u: 0.94, spin: 1, foot: 1, legs: 'wideR', arm: 'low' } ] },
      back: { keys: [   // YODA'S: twice over backward in a ball, and opened at the last moment
        { u: 0.09, somer: -0.03, lean: -0.1, nod: -0.3, legs: 'sit', arm: 'spike' },
        { u: 0.28, somer: -0.5, lift: 0.5, lean: 0.4, nod: 0.3, legs: 'tuck', arm: 'tuck' },
        { u: 0.51, somer: -1.36, lift: 0.56, lean: 0.55, legs: 'tuck', arm: 'tuck' },
        { u: 0.71, somer: -1.96, lift: 0.16, lean: 0.1, nod: 0, legs: [-1.2, 1.0, -0.6, 1.2, 0.16], arm: 'wide' },
        { u: 0.81, somer: -2 }, { u: 0.94, foot: 1, lean: 0.25, legs: 'sit', arm: 'low' } ] },
    },
    over: { keys: [   // sprung long off his toes with his arms thrown up, over it in a ball, and opened to come down low at its back
      { u: 0.05, somer: 0.01, lean: 0.3, nod: -0.2, legs: 'coil' },
      { u: 0.17, somer: 0.1, lean: -0.12, nod: -0.25, legs: [0.3, 0.2, 0.45, 0.3, 0.05], arm: 'spike' },
      { u: 0.34, somer: 0.46, lean: 0.5, nod: 0.3, legs: 'tuck', arm: 'tuck' },
      { u: 0.5, somer: 0.82, lean: 0.35, nod: 0.1, legs: [-1.7, 1.9, -1.3, 1.9, 0.12], arm: 'tuck' },
      { u: 0.68, somer: 0.99, lean: 0.05, nod: 0.1, legs: [-0.75, 0.55, -0.1, 0.45, 0.2], arm: 'wide' },
      { u: 0.76, foot: 1, somer: 1 }, { u: 0.94, foot: 1, lean: 0.3, legs: 'sit', arm: 'low' } ] },
    wall: {
      back: { keys: [   // a long arched layout off his toes, once round inside it
        { u: 0.1, somer: -0.02, lean: 0.3, legs: [-1.7, 1.9, -1.5, 1.9, 0.08], arm: 'low' },
        { u: 0.32, somer: -0.24, spin: -0.05, lift: 0.14, lean: -0.45, nod: -0.4, legs: 'arch', arm: 'wide' },
        { u: 0.58, somer: -0.7, spin: -0.75, lift: 0.1, lean: -0.05, nod: 0, legs: 'cross', arm: 'tuck' },
        { u: 0.8, somer: -1, spin: -1, lean: 0.2, legs: [-1.2, 1.3, -0.3, 1.2, 0.12], arm: 'wide' },
        { u: 0.94, legs: 'reach', arm: 'low' } ] },
      fwd: { keys: [   // a butterfly thrown off the face of it
        { u: 0.12, bank: 0.2, spin: 0.02, twist: -0.45, legs: [-1.4, 1.6, 0.2, 0.3, 0.1], arm: 'across' },
        { u: 0.36, bank: 1.0, spin: 0.3, lift: 0.1, lean: -0.15, legs: [0.5, 0.15, -0.6, 0.3, 0.7, 0.3], arm: 'wide' },
        { u: 0.62, bank: 0.95, spin: 0.76, lift: 0.1, lean: -0.25, legs: [-0.5, 0.25, 0.6, 0.2, 0.4, 0.7], arm: 'wide' },
        { u: 0.84, bank: 0.1, spin: 1, lean: 0.15, legs: [-1.0, 1.2, 0.1, 0.8, 0.1], arm: 'low' } ] },
    },
    slam: {   // up and over in a ball, the hilt turned in his hands, and down behind the point
      up: [ { u: 0.1, somer: 0.05, lean: 0.35, legs: 'tuck', arm: 'tuck' }, { u: 0.22, somer: 0.5, lift: 0.2, lean: 0.5, nod: 0.3, legs: 'tuck', arm: 'tuck' }, { u: 0.35, somer: 0.98, lift: 0.15, lean: -0.2, nod: 0, legs: 'bow', arm: 'stab' }, { u: 0.4, somer: 1, lean: -0.3, legs: 'bow', arm: 'stab' } ],
      wind: [ { u: 0.22, lean: 0.1, legs: 'tuck', arm: 'tuck' }, { u: 0.4, pitch: -0.1, lean: -0.3, legs: 'bow', arm: 'stab' } ],
      down: [ { u: 0.53, pitch: 0.12, lean: 0.2, foot: 0, legs: [-0.9, 1.6, -0.6, 1.6, 0.14], arm: 'stab' }, { u: 0.6, pitch: 0.05, hug: 1, lean: 0.55, nod: -0.2, legs: [-1.7, 2.2, 0.1, 2.2, 0.2], arm: 'stuck' },
        { u: 0.76, hug: 1, lean: 0.4, nod: -0.3, legs: [-1.6, 2.0, 0.15, 2.15, 0.2], arm: 'stuck1' }, { u: 0.93, hug: 0, foot: 1, lean: 0.15, nod: 0, twist: 0.2, legs: 'plant', arm: 'low' } ],
    },
    cut: { keys: [ { u: 0.36, lean: 0.25, twist: 0.5, legs: 'tuck', arm: 'low' }, { u: 0.7, pitch: 0.75, twist: 0.5, nod: -0.5, look: -0.3, legs: [-0.9, 1.6, 0.5, 0.6, 0.05], arm: 'low' }, { u: 1, pitch: 0.65, twist: 0.6, lean: -0.1, nod: -0.5, look: -0.35, legs: [0.4, 0.5, 0.2, 1.0, 0.08], arm: 'wide' } ] },
    leap: { keys: [
      { u: 0.1, pitch: 0.12, legs: [0.1, 0.05, 0.5, 0.1, 0.02], arm: 'swept' },
      { u: 0.32, pitch: 0.4, lean: -0.05, nod: -0.25, legs: [-1.6, 1.6, 0.6, 0.5, 0.04], arm: 'swept' },
      { u: 0.55, pitch: 0.34, lean: 0.2, nod: -0.2, legs: [-1.6, 2.1, -0.9, 1.9, 0.08], arm: 'wide' },
      { u: 0.7, pitch: 0.26, lean: 0.25, nod: -0.25, twist: 0.2, legs: [-1.5, 2.0, -0.4, 1.6, 0.14], arm: 'swept' },
      { u: 0.82, pitch: 0.3, lean: 0.2, nod: -0.25, twist: -0.15, legs: [-0.7, 1.7, -1.4, 1.9, 0.14], arm: 'wide' },
      { u: 1, pitch: 0.06, lean: 0.2, legs: [-1.0, 1.1, -0.5, 1.1, 0.14], arm: 'low' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.2, arm: 'tuck' }, { u: 0.6, lean: 0.05, arm: 'wide' }, { u: 0.95, lean: 0.14, arm: 'low' } ] },
  },

  /* FORM VI NIMAN: the open hand does half of the lifting */
  niman: {
    evade: {
      fwd: { keys: [   // THE WALKOVER: over his own palm with his legs split, as if there were a floor up there
        { u: 0.11, somer: 0.05, lean: 0.4, legs: [-0.9, 1.0, 0.4, 0.2, 0.04], arm: 'lead' },
        { u: 0.34, somer: 0.38, lift: 0.36, lean: 0.05, nod: -0.3, legs: 'splitR', arm: 'shove' },
        { u: 0.56, somer: 0.74, lift: 0.4, lean: -0.42, nod: -0.4, legs: [0.4, 0.5, -0.9, 0.12, 0.08], arm: 'wings' },
        { u: 0.75, foot: 1, somer: 0.98, lift: 0.06, lean: -0.1, nod: 0, legs: 'boundR', arm: 'press' },
        { u: 0.94, somer: 1, foot: 1, lean: 0.12, legs: 'plantR', arm: 'press' } ] },
      side: { keys: [   // floated across on a cushion of nothing, laid nearly flat, the palm holding him off the floor
        { u: 0.11, bank: 0.25, twist: 0.2, legs: [-0.4, 0.7, -0.8, 1.2, 0.35, 0.1], arm: 'press' },
        { u: 0.36, bank: 0.75, lift: 0.34, side: 0.25, lean: -0.22, legs: [0.25, 0.15, -1.1, 1.3, 0.4, 0.05], arm: 'wings' },
        { u: 0.58, bank: 1.1, spin: 0.08, lift: 0.36, side: -0.12, lean: 0.05, legs: [-0.7, 0.3, 0.2, 0.7, 0.45, 0.1], arm: 'wings' },
        { u: 0.79, foot: 1, bank: 0, lift: 0.03, side: 0.12, lean: 0.2, legs: 'wideR', arm: 'shove' }, DOWN ] },
      back: { keys: [   // pushed off the foe and over in a long open layout
        { u: 0.11, somer: -0.01, twist: 0.3, lean: 0.2, legs: 'sit', arm: 'shove' },
        { u: 0.34, somer: -0.28, lift: 0.5, twist: 0, lean: -0.4, nod: -0.35, legs: 'arch', arm: 'wings' },
        { u: 0.58, somer: -0.78, lift: 0.48, lean: 0.15, nod: 0, legs: 'pike', arm: 'wings' },
        { u: 0.75, foot: 1, somer: -1, lift: 0.08, lean: 0.2, legs: [-0.9, 0.7, -0.3, 0.9, 0.12], arm: 'press' },
        { u: 0.94, foot: 1, lean: 0.16, legs: 'back', arm: 'press' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, twist: 0.35, lean: 0.25, legs: [-1.5, 1.5, -1.6, 1.8, 0.12], arm: 'shove' },
        { u: 0.36, somer: -0.26, lift: 0.12, twist: 0, lean: -0.42, nod: -0.35, legs: 'arch', arm: 'wings' },
        { u: 0.62, somer: -0.76, lean: 0.2, nod: 0, legs: 'pike', arm: 'wings' },
        { u: 0.82, somer: -1, lean: 0.12, legs: [-0.8, 0.9, 0, 0.6, 0.1], arm: 'press' } ] },
      fwd: { keys: [
        { u: 0.14, pitch: 0.2, twist: 0.3, legs: [-1.4, 1.5, 0.3, 0.2, 0.08], arm: 'lead' },
        { u: 0.42, pitch: 0.75, spin: -0.35, lift: 0.08, lean: -0.3, nod: -0.4, legs: 'arch', arm: 'wings' },
        { u: 0.7, pitch: 0.35, spin: -0.94, lean: -0.1, nod: -0.1, legs: 'cross', arm: 'wings' },
        { u: 0.86, pitch: 0.05, spin: -1, nod: 0, legs: [-0.8, 0.9, 0.1, 0.5, 0.08], arm: 'press' } ] },
    },
    slam: {   // hung there on the Force with his arms out, then the palm goes to the floor and the floor goes with it
      wind: [ { u: 0.2, lean: -0.1, legs: 'knee', arm: 'press' }, { u: 0.4, pitch: -0.16, lean: -0.42, nod: -0.1, legs: 'arch', arm: 'wings' } ],
      down: [ { u: 0.53, pitch: 0.35, lean: 0.35, nod: -0.2, foot: 0, legs: [-1.4, 1.6, 0.1, 1.2, 0.12], arm: 'palmG' }, { u: 0.6, pitch: 0.12, hug: 1, lean: 0.85, nod: -0.5, legs: [-1.6, 1.7, 0.15, 2.2, 0.2], arm: 'palmG' },
        { u: 0.78, pitch: 0.06, hug: 1, lean: 0.7, nod: -0.6, legs: [-1.55, 1.65, 0.15, 2.2, 0.2], arm: 'palmG' }, { u: 0.94, pitch: 0, hug: 0, foot: 1, lean: 0.12, nod: 0, legs: 'step', arm: 'press' } ],
    },
    cut: { keys: [ { u: 0.36, twist: 0.35, lean: 0.05, legs: 'knee', arm: 'lead' }, { u: 0.7, pitch: 0.55, twist: 0.5, nod: -0.4, look: -0.3, legs: [0.1, 0.2, 0.4, 0.5, 0.04], arm: 'lead' }, { u: 1, pitch: 0.5, twist: 0.45, lean: -0.1, nod: -0.35, look: -0.3, legs: [-0.9, 0.9, 0.5, 0.4, 0.06], arm: 'lead' } ] },
    leap: { keys: [
      { u: 0.1, lean: -0.1, legs: [0.1, 0.05, 0.25, 0.08, 0.02], arm: 'press' },
      { u: 0.32, lean: -0.2, nod: -0.15, legs: [-0.9, 1.2, 0.25, 0.2, 0.04], arm: 'press' },
      { u: 0.55, lean: -0.2, nod: -0.05, legs: [0.1, 0.3, 0.3, 0.6, 0.06], arm: 'wings' },
      { u: 0.7, lean: -0.08, nod: 0.1, legs: [-0.35, 0.65, 0.1, 0.4, 0.08], arm: 'wings' },
      { u: 0.82, lean: -0.02, nod: 0.1, twist: 0.12, legs: [0, 0.35, -0.25, 0.65, 0.08], arm: 'press' },
      { u: 1, lean: 0.08, legs: 'reach', arm: 'press' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.06, arm: 'press' }, { u: 0.55, lean: -0.1, arm: 'wings' }, { u: 0.92, lean: 0.08, arm: 'press' } ] },
  },

  /* THE SABER STAFF: nothing he does up there stops the wheel */
  staff: {
    evade: {
      fwd: { keys: [   // up over the bar: the staff held still and level, and he goes round it
        { u: 0.11, somer: 0.05, lean: 0.35, legs: [-0.9, 1.0, 0.4, 0.2, 0.05], arm: 'bar' },
        { u: 0.34, somer: 0.4, lift: 0.4, lean: 0.35, legs: 'pike', arm: 'vault' },
        { u: 0.56, somer: 0.8, lift: 0.42, lean: -0.1, legs: [-1.3, 0.1, -1.3, 0.1, 0.6], arm: 'vault' },
        { u: 0.75, foot: 1, somer: 1, lift: 0.06, lean: 0.1, legs: [-0.8, 0.9, -0.4, 0.9, 0.3], arm: 'bar' },
        { u: 0.94, foot: 1, lean: 0.14, legs: [-0.7, 0.9, 0.1, 0.8, 0.2], arm: 'maul' } ] },
      side: { keys: [   // turned flat in the air behind the wheel, two whole rounds of it
        { u: 0.11, bank: 0.25, spin: 0.02, lean: 0.2, legs: [-0.4, 0.6, -0.9, 1.3, 0.35, 0.1], arm: 'bar', wheel: 0 },
        { u: 0.34, bank: 1.1, spin: 0.28, lift: 0.42, lean: -0.1, legs: [0.4, 0.15, -0.6, 0.25, 0.6, 0.3], arm: 'prop', wheel: -0.6 },
        { u: 0.58, bank: 1.0, spin: 0.76, lift: 0.42, lean: -0.15, legs: [-0.5, 0.2, 0.5, 0.2, 0.35, 0.6], arm: 'prop', wheel: -1.5 },
        { u: 0.79, foot: 1, bank: 0, spin: 1, lift: 0.03, lean: 0.2, legs: 'wideR', arm: 'maul', wheel: -2 },
        { u: 0.94, foot: 1, wheel: -2 } ] },
      back: { keys: [
        { u: 0.11, somer: -0.02, lean: 0.15, legs: 'sit', arm: 'bar', wheel: 0 },
        { u: 0.34, somer: -0.3, lift: 0.5, lean: -0.4, nod: -0.35, legs: 'arch', arm: 'prop', wheel: 0.7 },
        { u: 0.58, somer: -0.78, lift: 0.48, lean: 0.1, nod: 0, legs: 'splitR', arm: 'prop', wheel: 1.6 },
        { u: 0.77, foot: 1, somer: -1, lift: 0.05, lean: 0.25, legs: [-0.9, 1.0, -0.4, 1.0, 0.3], arm: 'maul', wheel: 2 },
        { u: 0.94, foot: 1, wheel: 2, legs: 'back' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.35, legs: [-1.6, 1.7, -1.5, 1.8, 0.2], arm: 'bar' },
        { u: 0.36, somer: -0.28, lift: 0.12, lean: -0.45, nod: -0.35, legs: 'arch', arm: 'vault' },
        { u: 0.62, somer: -0.76, lean: 0.1, nod: 0, legs: 'split', arm: 'vault' },
        { u: 0.82, somer: -1, lean: 0.14, legs: [-0.8, 0.9, -0.2, 0.8, 0.25], arm: 'maul' } ] },
      fwd: { keys: [
        { u: 0.14, lean: 0.2, legs: [-1.5, 1.6, 0.3, 0.2, 0.12], arm: 'prop', wheel: 0 },
        { u: 0.42, somer: 0.4, lift: 0.1, lean: 0.05, legs: 'split', arm: 'prop', wheel: -0.9 },
        { u: 0.7, somer: 0.94, lean: -0.1, legs: 'splitR', arm: 'prop', wheel: -1.8 },
        { u: 0.86, somer: 1, lean: 0.1, wheel: -2, legs: [-0.6, 0.8, -0.2, 0.7, 0.25], arm: 'maul' } ] },
    },
    slam: {   // the staff stood on end over the fall, stamped in, and swept out level round him
      up: [ { u: 0.08, legs: 'knee', arm: 'prop', wheel: 0 }, { u: 0.2, lean: -0.15, legs: [-1.2, 1.4, 0.3, 0.6, 0.2], arm: 'prop', wheel: -0.7 }, { u: 0.36, lean: -0.35, wheel: -1, legs: 'bow', arm: 'spike2' }, { u: 0.4, pitch: -0.14, lean: -0.35, wheel: -1 } ],
      wind: [ { u: 0.22, lean: -0.1, legs: 'coil', arm: 'vault' }, { u: 0.4, pitch: -0.14, lean: -0.35, legs: 'bow', arm: 'spike2' } ],
      down: [ { u: 0.53, pitch: 0.2, lean: 0.25, foot: 0, legs: [-0.8, 1.0, -0.5, 1.1, 0.3], arm: 'chop' }, { u: 0.6, foot: 1, pitch: 0.05, lean: 0.5, nod: -0.25, legs: [-1.45, 1.9, -0.8, 1.6, 0.4], arm: 'bar' },
        { u: 0.76, foot: 1, lean: 0.34, twist: 0.4, look: -0.3, nod: -0.15, legs: [-0.5, 0.3, -1.3, 1.85, 0.6, 0.28], arm: 'maul' }, { u: 0.94, lean: 0.1, twist: 0.05, nod: 0, look: 0, legs: [-0.5, 0.7, -0.4, 0.7, 0.28], arm: 'maul' } ],
    },
    cut: { keys: [ { u: 0.36, twist: 0.3, lean: 0.1, legs: 'boundR', arm: 'prop', wheel: 0 }, { u: 0.7, pitch: 0.5, twist: 0.4, nod: -0.35, look: -0.25, legs: 'bound', arm: 'prop', wheel: -0.6 }, { u: 1, pitch: 0.4, twist: 0.4, nod: -0.3, look: -0.25, legs: 'split', arm: 'prop', wheel: -1 } ] },
    leap: { keys: [
      { u: 0.1, lean: -0.1, legs: [0.1, 0.05, 0.3, 0.1, 0.08], arm: 'bar' },
      { u: 0.32, pitch: 0.1, lean: -0.1, legs: [-1.5, 1.3, 0.5, 0.4, 0.12], arm: 'vault' },
      { u: 0.55, lean: 0.02, legs: [-1.2, 0.3, 0.6, 0.4, 0.2], arm: 'vault' },
      { u: 0.7, lean: 0.1, twist: 0.15, legs: [-0.7, 0.7, 0.2, 0.7, 0.32], arm: 'vault' },
      { u: 0.82, lean: 0.1, twist: -0.15, legs: [-0.1, 0.8, -0.6, 0.8, 0.32], arm: 'bar' },
      { u: 1, lean: 0.12, legs: [-0.5, 0.6, -0.3, 0.5, 0.3], arm: 'maul' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.08, arm: 'bar' }, { u: 0.55, lean: -0.06, arm: 'vault' }, { u: 0.92, lean: 0.1, arm: 'maul' } ] },
  },

  /* FORM V DJEM SO: he goes up because he means to come down */
  djemso: {
    evade: {
      fwd: { keys: [   // a great leaping stride, the blade hauled up behind his head and dropped as he lands
        { u: 0.11, pitch: 0.08, lean: 0.25, twist: 0.3, legs: [-1.2, 1.6, 0.4, 0.2, 0.1], arm: 'drag' },
        { u: 0.36, pitch: -0.06, lift: 0.42, lean: -0.3, legs: [-1.6, 1.5, 0.35, 1.2, 0.12], arm: 'behind' },
        { u: 0.6, pitch: 0.08, lift: 0.36, lean: -0.15, legs: [-1.3, 1.2, 0.2, 1.4, 0.16], arm: 'behind' },
        { u: 0.81, foot: 1, pitch: 0.2, lift: 0, lean: 0.4, legs: [-1.2, 1.2, 0.5, 0.6, 0.14], arm: 'chop' }, DOWN ] },
      side: { keys: [   // a shoulder roll through the air, slow and heavy, both arms round the hilt
        { u: 0.11, bank: 0.3, lean: 0.35, legs: [-0.65, 1.0, -1.1, 1.6, 0.4, 0.1], arm: 'over' },
        { u: 0.36, roll: 0.36, bank: 0.1, lift: 0.3, lean: 0.4, legs: [-1.3, 1.6, -1.1, 1.7, 0.3], arm: 'over' },
        { u: 0.6, roll: 0.86, lift: 0.28, lean: 0.4, legs: [-1.3, 1.6, -1.2, 1.7, 0.3], arm: 'brace' },
        { u: 0.77, foot: 1, roll: 1, bank: 0, lift: 0.02, side: 0.15, lean: 0.4, legs: [-0.45, 0.35, -1.3, 1.85, 0.62, 0.28], arm: 'brace' },
        { u: 0.94, foot: 1, arm: 'over' } ] },
      back: { keys: [   // thrown back off a stamp of the heel, one turn, and down like a dropped anvil
        { u: 0.11, somer: -0.02, lean: 0.35, legs: 'sit', arm: 'brace' },
        { u: 0.34, somer: -0.34, lift: 0.32, lean: 0.35, nod: 0.1, legs: [-1.7, 1.9, -1.4, 1.9, 0.2], arm: 'over' },
        { u: 0.58, somer: -0.88, lift: 0.28, lean: 0.35, legs: [-1.5, 1.7, -1.2, 1.7, 0.25], arm: 'over' },
        { u: 0.75, foot: 1, somer: -1, lift: 0.02, lean: 0.5, nod: -0.25, legs: [-1.3, 1.8, -0.9, 1.8, 0.35], arm: 'over' }, DOWN ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.45, legs: [-1.6, 1.8, -1.6, 1.8, 0.2], arm: 'brace' },
        { u: 0.36, somer: -0.34, lean: 0.35, legs: [-1.4, 1.5, -0.9, 1.6, 0.2], arm: 'over' },
        { u: 0.62, somer: -0.88, lean: 0.3, legs: [-1.5, 1.7, -1.2, 1.7, 0.2], arm: 'over' },
        { u: 0.82, somer: -1, lean: -0.2, legs: [-1.1, 1.4, 0.1, 1.2, 0.18], arm: 'behind' } ] },
      fwd: { keys: [   // stamped off it, the blade already up
        { u: 0.14, pitch: 0.2, lean: 0.3, twist: 0.35, legs: [-1.6, 1.8, 0.4, 0.2, 0.1], arm: 'drag' },
        { u: 0.42, pitch: 0.05, lift: 0.1, lean: -0.25, twist: 0, legs: [-1.4, 1.5, 0.4, 1.0, 0.14], arm: 'behind' },
        { u: 0.72, pitch: -0.05, lean: -0.3, legs: [-0.9, 1.3, 0.2, 1.4, 0.18], arm: 'behind' },
        { u: 0.94, pitch: 0.05, lean: 0.1, legs: [-0.8, 1.0, -0.2, 0.9, 0.2], arm: 'high' } ] },
    },
    slam: {   // THE HAMMER: bent right back like a bow, and all of it let go into the floor
      wind: [ { u: 0.18, lean: 0.05, legs: [-1.3, 1.6, -0.9, 1.6, 0.2], arm: 'high' }, { u: 0.4, pitch: -0.26, lean: -0.55, nod: -0.15, legs: [0.4, 1.7, 0.25, 1.6, 0.25], arm: 'behind' } ],
      down: [ { u: 0.53, pitch: 0.4, lean: 0.5, nod: 0, foot: 0, legs: [-0.9, 0.9, -0.6, 0.9, 0.3], arm: 'chop' }, { u: 0.59, pitch: 0.14, foot: 1, lean: 0.95, nod: -0.4, legs: [-1.6, 2.0, -1.1, 1.95, 0.42], arm: 'smash' },
        { u: 0.8, pitch: 0.08, foot: 1, lean: 0.8, nod: -0.6, legs: [-1.5, 1.85, -1.0, 1.8, 0.42], arm: 'smash' }, { u: 0.96, pitch: 0, lean: 0.2, nod: 0, legs: [-0.5, 0.8, -0.3, 0.7, 0.25], arm: 'over' } ],
    },
    cut: { keys: [ { u: 0.36, lean: 0.1, twist: 0.5, legs: 'coil', arm: 'drag' }, { u: 0.7, pitch: 0.42, lean: 0.15, twist: 0.8, look: -0.5, nod: -0.25, legs: [-1.5, 1.4, 0.5, 0.5, 0.1], arm: 'drag' }, { u: 1, pitch: 0.35, lean: 0.15, twist: 0.75, look: -0.5, nod: -0.2, legs: [-1.2, 1.0, 0.6, 0.5, 0.12], arm: 'drag' } ] },
    leap: { keys: [
      { u: 0.1, lean: 0.05, legs: [0.05, 0.1, 0.35, 0.15, 0.08], arm: 'drag' },
      { u: 0.32, pitch: 0.08, lean: 0.05, legs: [-1.5, 1.6, 0.4, 0.5, 0.1], arm: 'over' },
      { u: 0.55, pitch: -0.08, lean: -0.24, legs: [-1.0, 1.5, 0.1, 1.4, 0.18], arm: 'behind' },
      { u: 0.7, pitch: -0.08, lean: -0.24, nod: 0.2, legs: [-0.8, 1.3, 0.1, 1.2, 0.24], arm: 'behind' },
      { u: 0.82, pitch: -0.02, lean: -0.1, nod: 0.18, legs: [-0.6, 1.2, -0.2, 1.3, 0.24], arm: 'high' },
      { u: 1, lean: 0.2, nod: 0, legs: [-0.7, 0.8, -0.3, 0.6, 0.22], arm: 'over' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.14, twist: 0.15, arm: 'over' }, { u: 0.6, lean: -0.08, arm: 'high' }, { u: 0.95, lean: 0.18, arm: 'over' } ] },
  },

  /* FORM VII JUYO: he comes off the ground the way something comes out of the dark */
  juyo: {
    evade: {
      fwd: { keys: [   // THE POUNCE: laid out flat with the free hand reaching, down on all fours over the blade
        { u: 0.11, pitch: 0.35, lean: 0.35, nod: -0.4, legs: 'sit', arm: 'claw' },
        { u: 0.34, pitch: 1.0, lift: 0.42, lean: -0.2, nod: -0.7, legs: [0.4, 0.9, 0.2, 0.4, 0.14], arm: 'claw' },
        { u: 0.58, pitch: 0.75, lift: 0.36, lean: 0.1, nod: -0.6, legs: [-1.4, 1.8, -0.9, 1.7, 0.2], arm: 'saw' },
        { u: 0.79, foot: 1, pitch: 0.25, lift: 0.02, lean: 0.5, nod: -0.45, legs: [-1.6, 1.9, 0.1, 1.0, 0.2], arm: 'smash' },
        { u: 0.94, foot: 1, nod: -0.25, legs: 'plant', arm: 'claw' } ] },
      side: { keys: [   // twice round off his axis with one leg flung out
        { u: 0.09, bank: 0.3, spin: -0.04, lean: 0.35, twist: 0.45, legs: [-0.7, 1.1, -1.0, 1.5, 0.35, 0.1], arm: 'claw' },
        { u: 0.3, bank: 0.7, spin: -0.5, lift: 0.4, lean: 0.1, legs: [-1.3, 0.2, 0.3, 1.6, 0.4], arm: 'wide' },
        { u: 0.53, bank: 0.6, spin: -1.34, lift: 0.42, lean: 0.2, legs: [-0.6, 1.8, -1.0, 0.3, 0.35], arm: 'wide' },
        { u: 0.75, foot: 1, bank: 0, spin: -1.95, lift: 0.04, lean: 0.4, twist: -0.3, legs: 'sit', arm: 'across' },
        { u: 0.83, foot: 1, spin: -2 }, { u: 0.94, foot: 1, legs: 'wideR', arm: 'claw' } ] },
      back: { keys: [   // THE GAINER: one leg kicked up through whoever is in front, and over after it
        { u: 0.11, somer: -0.01, lean: -0.1, nod: -0.2, twist: 0.2, legs: [0.4, 0.9, -0.7, 0.8, 0.06], arm: 'claw' },
        { u: 0.32, somer: -0.24, lift: 0.46, lean: -0.3, nod: -0.4, legs: [0.3, 1.1, -1.9, 0.15, 0.06], arm: 'rip' },
        { u: 0.55, somer: -0.76, lift: 0.48, lean: 0.3, nod: 0, legs: [-1.6, 2.0, -1.0, 1.4, 0.12], arm: 'tuck' },
        { u: 0.73, somer: -1, lift: 0.08, lean: 0.5, nod: -0.3, legs: 'sit', arm: 'claw' }, DOWN ] },
    },
    wall: {
      back: { keys: [
        { u: 0.1, somer: -0.03, lean: 0.5, nod: -0.2, legs: [-1.8, 2.1, -1.6, 2.1, 0.2], arm: 'claw' },
        { u: 0.32, somer: -0.34, bank: 0.3, lift: 0.1, lean: 0.1, legs: 'tuck', arm: 'rip' },
        { u: 0.56, somer: -0.86, bank: 0.25, lean: 0.3, legs: 'tuck', arm: 'tuck' },
        { u: 0.74, somer: -1, bank: 0, lean: -0.15, legs: 'bow', arm: 'high' },
        { u: 0.94, lean: 0.2, legs: [-1.0, 1.3, -0.2, 1.2, 0.16], arm: 'saw' } ] },
      fwd: { keys: [
        { u: 0.12, pitch: 0.4, lean: 0.3, nod: -0.4, legs: [-1.7, 1.9, 0.3, 0.3, 0.12], arm: 'claw' },
        { u: 0.4, pitch: 0.95, spin: -0.4, lift: 0.08, nod: -0.5, legs: [0.3, 0.8, 0.4, 0.4, 0.1], arm: 'tuck' },
        { u: 0.66, pitch: 0.7, spin: -0.97, nod: -0.4, legs: [-1.2, 1.6, 0.2, 1.0, 0.12], arm: 'claw' },
        { u: 0.88, pitch: 0.2, spin: -1, lean: 0.15, nod: -0.2, legs: [-1.0, 1.2, -0.1, 1.0, 0.14], arm: 'saw' } ] },
    },
    slam: {   // one tearing somersault on the end of the blade, and down on top of it
      up: [ { u: 0.08, somer: 0.03, lean: -0.15, legs: 'arch', arm: 'rip' }, { u: 0.22, somer: 0.48, lift: 0.2, lean: 0.45, legs: 'tuck', arm: 'saw' }, { u: 0.35, somer: 0.98, lift: 0.1, lean: -0.2, legs: 'bow', arm: 'high' }, { u: 0.4, somer: 1, lean: -0.36, legs: 'bow', arm: 'behind' } ],
      wind: [ { u: 0.2, lean: 0.1, twist: 0.3, legs: 'tuck', arm: 'rip' }, { u: 0.4, pitch: -0.12, lean: -0.36, twist: 0, legs: 'bow', arm: 'behind' } ],
      down: [ { u: 0.53, pitch: 0.55, lean: 0.4, nod: -0.4, foot: 0, legs: [-1.0, 1.7, -0.4, 1.5, 0.2], arm: 'chop' }, { u: 0.59, pitch: 0.2, hug: 1, foot: 1, lean: 0.85, nod: -0.55, legs: [-1.9, 2.2, -0.2, 1.9, 0.3], arm: 'smash' },
        { u: 0.74, pitch: 0.12, hug: 1, foot: 1, lean: 0.7, nod: -0.7, twist: 0.25, legs: [-1.8, 2.1, -0.1, 1.6, 0.3], arm: 'claw' }, { u: 0.92, pitch: 0, hug: 0, foot: 1, lean: 0.3, nod: -0.2, twist: 0.05, legs: 'plant', arm: 'claw' } ],
    },
    cut: { keys: [ { u: 0.36, pitch: 0.2, lean: 0.3, twist: 0.4, nod: -0.3, legs: 'sit', arm: 'claw' }, { u: 0.7, pitch: 0.95, lean: 0, twist: 0.4, nod: -0.75, legs: [0.3, 0.6, 0.45, 0.3, 0.08], arm: 'claw' }, { u: 1, pitch: 0.75, twist: 0.5, nod: -0.65, legs: [-1.2, 1.4, 0.4, 0.5, 0.1], arm: 'low' } ] },
    leap: { keys: [
      { u: 0.1, pitch: 0.15, legs: [0.1, 0.1, 0.5, 0.2, 0.05], arm: 'claw' },
      { u: 0.32, pitch: 0.45, lean: 0, nod: -0.35, legs: [-1.6, 1.8, 0.5, 0.7, 0.08], arm: 'claw' },
      { u: 0.55, pitch: 0.2, lean: 0.15, nod: -0.2, legs: [-1.5, 2.1, -0.9, 2.0, 0.2], arm: 'rip' },
      { u: 0.7, pitch: 0.25, lean: 0.3, nod: -0.35, legs: [-1.4, 1.9, -0.6, 1.7, 0.26], arm: 'saw' },
      { u: 0.82, pitch: 0.3, lean: 0.25, nod: -0.4, twist: 0.2, legs: [-0.9, 1.8, -1.2, 1.9, 0.26], arm: 'claw' },
      { u: 1, pitch: 0.08, lean: 0.3, nod: -0.2, legs: [-1.1, 1.3, -0.5, 1.2, 0.2], arm: 'claw' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.24, nod: -0.15, twist: 0.2, arm: 'claw' }, { u: 0.55, lean: 0.1, nod: -0.1, arm: 'rip' }, { u: 0.92, lean: 0.26, nod: -0.15, arm: 'claw' } ] },
  },

  /* FORM VII VAAPAD: one line, drawn once */
  vaapad: {
    evade: {
      fwd: { keys: [   // straight up over it with one knee raised, turned once about the upright blade
        { u: 0.11, lean: 0.14, twist: 0.3, legs: [0.4, 0.2, -1.2, 1.6, 0.05], arm: 'mace' },
        { u: 0.34, spin: -0.3, lift: 0.4, lean: -0.05, legs: [0.1, 0.1, -1.6, 1.8, 0.04], arm: 'mace' },
        { u: 0.56, spin: -0.86, lift: 0.4, legs: [0.1, 0.12, -1.2, 1.5, 0.04], arm: 'mace' },
        { u: 0.73, spin: -1, lift: 0.1, lean: 0.05, legs: [0.3, 0.3, -0.9, 0.5, 0.06], arm: 'high' },
        { u: 0.94, foot: 1, lean: 0.26, legs: 'plantR', arm: 'chop' } ] },
      side: { keys: [   // a side somersault as tight as a closed fist
        { u: 0.11, roll: 0.02, side: 0.2, lean: 0.2, legs: [-0.5, 0.8, -0.9, 1.3, 0.3, 0.1], arm: 'maceL' },
        { u: 0.34, roll: 0.36, lift: 0.36, lean: 0.35, legs: 'tuck', arm: 'mace' },
        { u: 0.56, roll: 0.88, lift: 0.34, lean: 0.3, legs: 'tuck', arm: 'mace' },
        { u: 0.75, foot: 1, roll: 1, lift: 0.05, lean: 0.16, legs: 'wideR', arm: 'mace' }, DOWN ] },
      back: { keys: [   // a back layout like a plank turned over: nothing bends, nothing trails
        { u: 0.11, somer: -0.01, lean: 0.12, legs: 'coil', arm: 'mace' },
        { u: 0.34, somer: -0.28, lift: 0.46, lean: -0.12, nod: -0.15, legs: 'line', arm: 'mace' },
        { u: 0.58, somer: -0.8, lift: 0.44, lean: -0.05, nod: 0, legs: 'line', arm: 'mace' },
        { u: 0.75, foot: 1, somer: -1, lift: 0.08, lean: 0.12, legs: 'back', arm: 'loadedM' },
        { u: 0.94, foot: 1, lean: 0.16, legs: [-0.95, 0.75, 0.3, 0.8, 0.1], arm: 'chop' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.25, legs: [-1.6, 1.7, -1.6, 1.7, 0.06], arm: 'mace' },
        { u: 0.36, somer: -0.28, lift: 0.1, lean: -0.12, nod: -0.15, legs: 'line', arm: 'mace' },
        { u: 0.62, somer: -0.8, legs: 'line', arm: 'mace' },
        { u: 0.82, somer: -1, nod: 0, legs: [-0.9, 1.0, 0.1, 0.4, 0.06], arm: 'high' } ] },
      fwd: { keys: [
        { u: 0.14, lean: 0.12, legs: [0.3, 0.2, -1.5, 1.7, 0.05], arm: 'mace' },
        { u: 0.42, somer: 0.4, lift: 0.08, lean: 0.35, legs: 'tuck', arm: 'mace' },
        { u: 0.66, somer: 0.95, lean: 0.2, legs: 'tuck', arm: 'mace' },
        { u: 0.82, somer: 1, lean: -0.05, legs: [0.1, 0.4, -1.0, 1.1, 0.06], arm: 'high' } ] },
    },
    slam: {   // a spear: straight up, straight down, and only the last inch of it hurts
      wind: [ { u: 0.2, lean: 0.05, legs: 'kneeR', arm: 'mace' }, { u: 0.4, pitch: -0.08, lean: -0.18, nod: -0.1, legs: 'line', arm: 'spike2' } ],
      down: [ { u: 0.53, pitch: 0.12, lean: 0.12, nod: 0, foot: 0, legs: [0.2, 0.35, -0.7, 0.6, 0.06], arm: 'high' }, { u: 0.59, pitch: 0.06, hug: 1, foot: 1, lean: 0.55, nod: -0.3, legs: [0.2, 2.15, -1.35, 1.5, 0.12], arm: 'smash' },
        { u: 0.82, hug: 1, foot: 1, lean: 0.4, nod: -0.4, legs: [0.2, 2.15, -1.3, 1.45, 0.12], arm: 'smash' }, { u: 0.96, hug: 0, foot: 1, lean: 0.08, nod: 0, legs: 'stepR', arm: 'mace' } ],
    },
    cut: { keys: [ { u: 0.36, twist: 0.4, lean: 0.06, legs: 'kneeR', arm: 'loadedM' }, { u: 0.7, pitch: 0.3, twist: 0.55, look: -0.4, nod: -0.2, legs: [0.6, 0.3, -1.5, 1.4, 0.04], arm: 'loadedM' }, { u: 1, pitch: 0.28, twist: 0.5, look: -0.35, nod: -0.2, legs: [0.65, 0.3, -1.2, 0.8, 0.04], arm: 'loadedM' } ] },
    leap: { keys: [
      { u: 0.1, lean: -0.05, legs: [0.1, 0.05, 0.15, 0.06, 0.01], arm: 'mace' },
      { u: 0.32, lean: -0.08, nod: -0.12, legs: [0.12, 0.1, -1.3, 1.5, 0.03], arm: 'spike2' },
      { u: 0.55, lean: -0.04, legs: [0.08, 0.15, -0.6, 0.9, 0.03], arm: 'mace' },
      { u: 0.7, lean: 0.03, nod: 0.12, legs: [0.05, 0.3, -0.25, 0.5, 0.05], arm: 'mace' },
      { u: 0.82, lean: 0.05, nod: 0.12, twist: 0.12, legs: [-0.2, 0.5, 0, 0.35, 0.05], arm: 'loadedM' },
      { u: 1, lean: 0.1, nod: 0, legs: 'reach', arm: 'mace' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.05, arm: 'mace' }, { u: 0.55, lean: -0.05, twist: 0.12, arm: 'loadedM' }, { u: 0.92, lean: 0.1, arm: 'mace' } ] },
  },

  /* FORM V SHIEN (Ahsoka, Starkiller): the blade along the arm, the arms back like wings, and down on three points */
  shien: {
    evade: {
      fwd: { keys: [   // over in a split with both arms swept back
        { u: 0.11, somer: 0.05, lean: 0.4, legs: [-0.9, 1.0, 0.5, 0.15, 0.05], arm: 'swept' },
        { u: 0.34, somer: 0.38, lift: 0.42, lean: 0.2, legs: 'split', arm: 'swept' },
        { u: 0.56, somer: 0.8, lift: 0.42, lean: -0.1, legs: 'splitR', arm: 'wide' },
        { u: 0.75, foot: 1, somer: 1, lift: 0.05, lean: 0.35, legs: [-1.4, 1.6, 0.1, 0.9, 0.16], arm: 'hand' },
        { u: 0.94, foot: 1, lean: 0.4, nod: -0.25, legs: [-1.6, 1.8, 0.4, 0.7, 0.2], arm: 'hand' } ] },
      side: { keys: [   // THE CHEAT: a cartwheel begun and a twist finished, no hands in either
        { u: 0.11, bank: 0.3, spin: -0.03, lean: 0.3, twist: 0.4, legs: [-0.5, 0.8, -0.9, 1.3, 0.35, 0.1], arm: 'low' },
        { u: 0.34, bank: 1.25, spin: -0.36, lift: 0.4, lean: 0, legs: [0.2, 0.2, 0.5, 0.8, 0.3], arm: 'tuck' },
        { u: 0.56, bank: 1.1, spin: -0.84, lift: 0.42, lean: 0.05, legs: [-0.8, 1.2, 0.3, 0.4, 0.25], arm: 'tuck' },
        { u: 0.77, foot: 1, bank: 0.05, spin: -1, lift: 0.03, lean: 0.35, legs: [-0.45, 0.2, -1.4, 2.0, 0.6, 0.25], arm: 'hand' },
        { u: 0.94, bank: 0, foot: 1, nod: -0.2 } ] },
      back: { keys: [
        { u: 0.11, somer: -0.02, lean: 0.05, nod: -0.3, legs: 'sit', arm: 'low' },
        { u: 0.34, somer: -0.32, lift: 0.46, lean: -0.35, nod: -0.35, legs: 'bow', arm: 'swept' },
        { u: 0.56, somer: -0.82, lift: 0.42, lean: 0.3, nod: 0, legs: 'tuck', arm: 'swept' },
        { u: 0.75, foot: 1, somer: -1, lift: 0.04, lean: 0.5, nod: -0.4, legs: [-1.4, 1.9, -0.5, 1.8, 0.3], arm: 'hand' },
        { u: 0.94, foot: 1, lean: 0.55, nod: -0.4, legs: [-1.5, 2.0, -0.2, 0.9, 0.3, 0.45], arm: 'hand' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.4, nod: -0.2, legs: [-1.7, 2.0, -1.4, 1.9, 0.2], arm: 'swept' },
        { u: 0.36, somer: -0.28, lift: 0.1, lean: -0.38, nod: -0.35, legs: 'bow', arm: 'swept' },
        { u: 0.62, somer: -0.8, lean: 0.3, nod: 0, legs: 'tuck', arm: 'wide' },
        { u: 0.82, somer: -1, lean: 0.25, legs: [-1.2, 1.4, -0.2, 1.2, 0.18], arm: 'low' } ] },
      fwd: { keys: [
        { u: 0.14, pitch: 0.35, lean: 0.2, twist: 0.35, legs: [-1.5, 1.7, 0.4, 0.2, 0.08], arm: 'low' },
        { u: 0.42, pitch: 1.2, spin: -0.45, lift: 0.08, nod: -0.3, legs: 'cross', arm: 'tuck' },
        { u: 0.68, pitch: 0.8, spin: -0.96, nod: -0.25, legs: [-0.6, 1.0, 0.3, 0.6, 0.08], arm: 'wide' },
        { u: 0.86, pitch: 0.15, spin: -1, lean: 0.15, nod: 0, legs: [-1.1, 1.2, -0.1, 0.9, 0.14], arm: 'swept' } ] },
    },
    slam: {   // the reversed blade was made for this: up over the fist, and straight down through the floor
      wind: [ { u: 0.13, lean: -0.05, twist: 0.3, legs: 'coil', arm: 'swept' }, { u: 0.4, pitch: -0.14, lean: -0.36, twist: 0.1, legs: 'bow', arm: 'stab' } ],
      down: [ { u: 0.53, pitch: 0.28, lean: 0.3, twist: 0, foot: 0, legs: [-1.2, 1.8, -0.5, 1.6, 0.18], arm: 'stab' }, { u: 0.6, pitch: 0.1, hug: 1, lean: 0.75, nod: -0.45, legs: [-1.7, 2.1, 0.15, 2.2, 0.24], arm: 'stuck1' },
        { u: 0.78, pitch: 0.05, hug: 1, lean: 0.6, nod: -0.6, legs: [-1.6, 2.0, 0.15, 2.2, 0.24], arm: 'stuck1' }, { u: 0.94, pitch: 0, hug: 0, foot: 1, lean: 0.24, nod: -0.1, legs: 'plant', arm: 'low' } ],
    },
    cut: { keys: [ { u: 0.36, lean: 0.25, twist: 0.35, legs: 'coil', arm: 'swept' }, { u: 0.7, pitch: 0.8, lean: 0, twist: 0.3, nod: -0.55, legs: [-0.8, 1.4, 0.4, 0.5, 0.06], arm: 'swept' }, { u: 1, pitch: 0.65, twist: 0.5, nod: -0.5, look: -0.2, legs: [0.3, 0.5, -0.5, 1.2, 0.08], arm: 'low' } ] },
    leap: { keys: [
      { u: 0.1, pitch: 0.12, legs: [0.1, 0.05, 0.45, 0.15, 0.04], arm: 'swept' },
      { u: 0.32, pitch: 0.35, lean: -0.05, nod: -0.25, legs: [-1.5, 1.7, 0.4, 0.4, 0.05], arm: 'swept' },
      { u: 0.55, pitch: 0.22, lean: 0.12, nod: -0.15, legs: [-1.2, 1.8, -0.2, 1.5, 0.1], arm: 'wide' },
      { u: 0.7, pitch: 0.2, lean: 0.18, nod: -0.2, twist: 0.15, legs: [-1.1, 1.6, -0.1, 1.2, 0.16], arm: 'swept' },
      { u: 0.82, pitch: 0.24, lean: 0.14, nod: -0.2, twist: -0.1, legs: [-0.5, 1.3, -0.8, 1.5, 0.16], arm: 'swept' },
      { u: 1, pitch: 0.05, lean: 0.24, legs: [-1.0, 1.1, -0.3, 0.9, 0.16], arm: 'hand' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.15, twist: 0.15, arm: 'low' }, { u: 0.55, lean: 0.08, arm: 'swept' }, { u: 0.92, lean: 0.2, arm: 'low' } ] },
  },

  /* JAR'KAI: two blades, so whatever one of them does the other finishes */
  jarkai: {
    evade: {
      fwd: { keys: [   // over behind the crossed blades, and thrown open on the way down
        { u: 0.11, somer: 0.04, lean: 0.4, legs: 'coil', arm: 'cross' },
        { u: 0.32, somer: 0.36, lift: 0.38, lean: 0.5, nod: 0.3, legs: 'tuck', arm: 'cross' },
        { u: 0.55, somer: 0.86, lift: 0.4, lean: 0, nod: 0, legs: [-1.0, 0.8, -0.6, 0.9, 0.3], arm: 'spread' },
        { u: 0.73, somer: 1, lift: 0.08, lean: -0.05, legs: [-1.1, 1.0, 0.2, 0.7, 0.16], arm: 'spread' },
        { u: 0.94, foot: 1, lean: 0.25, legs: 'plant', arm: 'fold' } ] },
      side: { keys: [   // THE PROPELLER: laid flat and turned with an arm out either side
        { u: 0.11, bank: 0.25, spin: 0.02, lean: 0.25, twist: -0.4, legs: [-0.5, 0.8, -0.9, 1.3, 0.35, 0.1], arm: 'cross' },
        { u: 0.34, bank: 1.15, spin: 0.28, lift: 0.42, lean: -0.1, legs: [0.4, 0.2, -0.5, 0.3, 0.6, 0.3], arm: 'spread' },
        { u: 0.56, bank: 1.15, spin: 0.76, lift: 0.44, lean: -0.15, legs: [-0.4, 0.3, 0.5, 0.2, 0.35, 0.6], arm: 'spread' },
        { u: 0.79, foot: 1, bank: 0.05, spin: 1, lift: 0.03, lean: 0.25, legs: 'wideR', arm: 'fold' },
        { u: 0.94, bank: 0, foot: 1 } ] },
      back: { keys: [   // back and once round inside it, both blades shut along his arms
        { u: 0.11, somer: -0.02, lean: 0.1, nod: -0.2, legs: 'sit', arm: 'cross' },
        { u: 0.32, somer: -0.28, spin: -0.06, lift: 0.48, lean: -0.25, nod: -0.25, legs: 'line', arm: 'fold' },
        { u: 0.55, somer: -0.74, spin: -0.8, lift: 0.48, lean: 0, nod: 0, legs: 'cross', arm: 'fold' },
        { u: 0.73, somer: -1, spin: -1, lift: 0.1, lean: 0.2, legs: [-0.9, 0.9, -0.4, 1.0, 0.12], arm: 'spread' },
        { u: 0.94, foot: 1, lean: 0.3, legs: 'sit', arm: 'spread' } ] },
    },
    wall: {
      back: { keys: [
        { u: 0.12, somer: -0.02, lean: 0.4, legs: [-1.6, 1.8, -1.5, 1.9, 0.14], arm: 'cross' },
        { u: 0.36, somer: -0.28, lift: 0.1, lean: -0.4, nod: -0.35, legs: 'arch', arm: 'spread' },
        { u: 0.62, somer: -0.8, lean: 0.3, nod: 0, legs: 'tuck', arm: 'fold' },
        { u: 0.82, somer: -1, lean: 0.1, legs: [-1.0, 1.1, 0, 0.8, 0.14], arm: 'spread' } ] },
      fwd: { keys: [
        { u: 0.14, pitch: 0.2, lean: 0.25, legs: [-1.5, 1.7, 0.3, 0.2, 0.08], arm: 'fold' },
        { u: 0.42, pitch: 0.25, spin: -0.42, lift: 0.1, lean: -0.1, legs: [-0.6, 0.7, 0.4, 0.8, 0.3], arm: 'spread' },
        { u: 0.7, pitch: 0.1, spin: -0.95, lean: 0, legs: 'pivot', arm: 'spread' },
        { u: 0.86, pitch: 0, spin: -1, lean: 0.12, legs: [-0.9, 1.0, 0, 0.7, 0.12], arm: 'fold' } ] },
    },
    slam: {   // both blades up like a beetle's wings, and both of them down at once
      up: [ { u: 0.1, somer: 0.05, lean: 0.35, legs: 'tuck', arm: 'cross' }, { u: 0.22, somer: 0.5, lift: 0.2, lean: 0.5, nod: 0.3, legs: 'tuck', arm: 'cross' }, { u: 0.35, somer: 0.98, lift: 0.1, lean: -0.15, nod: 0, legs: 'bow', arm: 'spread' }, { u: 0.4, somer: 1, lean: -0.34, legs: 'bow', arm: 'spread' } ],
      wind: [ { u: 0.2, lean: 0.12, legs: 'coil', arm: 'cross' }, { u: 0.4, pitch: -0.12, lean: -0.34, legs: 'bow', arm: 'spread' } ],
      down: [ { u: 0.53, pitch: 0.3, lean: 0.35, foot: 0, legs: [-1.0, 1.3, -0.4, 1.2, 0.2], arm: 'cross' }, { u: 0.6, pitch: 0.1, hug: 1, foot: 1, lean: 0.7, nod: -0.35, legs: [-1.5, 1.8, 0.1, 2.1, 0.22], arm: 'reap2' },
        { u: 0.78, pitch: 0.05, hug: 1, foot: 1, lean: 0.55, nod: -0.5, legs: [-1.45, 1.7, 0.1, 2.1, 0.22], arm: 'reap2' }, { u: 0.94, pitch: 0, hug: 0, foot: 1, lean: 0.15, nod: 0, legs: 'plant', arm: 'fold' } ],
    },
    cut: { keys: [ { u: 0.36, lean: 0.2, legs: 'coil', arm: 'cross' }, { u: 0.7, pitch: 0.7, lean: 0, nod: -0.5, legs: [-0.8, 1.2, 0.4, 0.4, 0.06], arm: 'fold' }, { u: 1, pitch: 0.55, twist: 0.4, nod: -0.4, legs: 'split', arm: 'fold' } ] },
    leap: { keys: [
      { u: 0.1, lean: -0.05, legs: [0.1, 0.05, 0.4, 0.12, 0.04], arm: 'fold' },
      { u: 0.32, pitch: 0.25, lean: -0.08, nod: -0.2, legs: [-1.5, 1.6, 0.5, 0.5, 0.06], arm: 'fold' },
      { u: 0.55, pitch: 0.05, lean: -0.15, nod: -0.05, legs: [-1.0, 1.2, 0, 1.0, 0.16], arm: 'spread' },
      { u: 0.7, pitch: 0.06, lean: 0.06, nod: 0.05, legs: [-0.7, 1.0, 0, 0.8, 0.18], arm: 'spread' },
      { u: 0.82, pitch: 0.12, lean: 0.12, legs: [-0.2, 0.8, -0.6, 1.0, 0.18], arm: 'fold' },
      { u: 1, lean: 0.15, legs: 'reach', arm: 'fold' } ] },
    jump: { keys: [ { u: 0.2, lean: 0.15, arm: 'cross' }, { u: 0.55, lean: -0.04, arm: 'spread' }, { u: 0.92, lean: 0.12, arm: 'fold' } ] },
  },
};
// the jump attack made whole: off the ground (slamUp) and out of the air (slam), the same drop and landing after both
for (const f in LEAPS){
  const L = LEAPS[f], S = L.slam;
  L.slamUp = { keys: [...(S.up || S.wind), ...S.down] };
  L.slam = { keys: [...S.wind, ...S.down] };
}
