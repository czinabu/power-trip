// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* GUARD RINGS — the crescent beside a duellist on the line its guard covers (enemies/duel.js). The guard itself is
   read off the blade (data/foe-stances.js: every form's guard holds the blade on the line it covers, as you see it:
   L on your left, R on your right, H level over the head, Lo point down across the legs), so the ring is a helper
   that steps back as you learn to read the blade. Settings: GUARD RINGS (ui/menus.js).
   DUEL CUES (Settings; G.guardRings) — how much is drawn over a duel:
     fading   (GUIDED, the default) everything training teaches with (the ring beside a duellist, the crescent and strike
              mark on your own guard, the dial on the crosshair, the words, the full meters) for your first duels, going
              as you win them (learn: whole until `after` wins, gone by `by`), until it is MINIMAL. It comes back for a
              while when your guard is beaten on the wrong side `slips` times running (help). Padawan keeps it all; a
              Master has none of it
     minimal  the blades and nothing else: no ring, no crescent or strike mark, no guard dial, and the words for routine
              blade work (BLOCKED, FEINT, RE-PARRIED…: data/callouts.js DUEL_QUIET) are left to the sparks and the sound.
              A duellist's guard strain is one thin line over its head, only while it is under strain. The words that end
              a duel still show (GUARD BROKEN, WINDED, PERFECT STRIKE)
     always   (FULL) everything, every difficulty
   Training always shows everything it teaches with, and a duel between players always shows the strike mark. The glint on a foe's blade (GLINT) and the plate for a named duellist
   (DUEL_PLATE) are on whatever the setting. How much shows right now: game/cue-level.js. */
export const GUARD_RINGS = {
  modes: ['fading', 'minimal', 'always'],
  names: { minimal: 'MINIMAL', fading: 'GUIDED', always: 'FULL' },
  learn: { after: 2, by: 8 },                // duels won (a guarding duellist down) before it starts to go, and when it is gone
  help: { slips: 3, for: 20, fade: 4 },      // blows on the wrong side in a row that bring it back, for how long (s), fading over its last `fade` s
};
/* THE GLINT ON A FOE'S BLADE (enemies/blade-glint.js): a flash on the weapon for a feint, a thrust and an unblockable */
export const GLINT = {
  colour: { feint: 0x3fb4ff, parry: 0xffffff, dodge: 0xff2a2a, turn: 0xffc861 },
  size: 0.62, life: 0.42,      // m across, s it lasts
  near: 0.9, range: 12, max: 6, // a tell this close to a foe is its own (m) · how far a feint shows (m) · how many at once
};
/* THE DUEL PLATE (ui/duel-plate.js): how near a named duellist must be (m), how much it favours the one it is on (m), and
   how long it lingers once it is out of reach (s) */
export const DUEL_PLATE = { range: 16, stick: 4, linger: 1.5 };
/* THE BLADE TELLS what the ring used to: when the guard has READ your cut (the same line too often) the blade's glow
   swells and flickers hot, and a turned blow flares it. Scales on the glow's thickness and brightness. */
export const BLADE_CUE = { read: { swell: 1.4, bright: 0.45, rate: 16 }, block: { swell: 0.8, bright: 0.4 }, decay: 4 };
