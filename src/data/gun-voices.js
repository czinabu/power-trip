// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EACH GUN SOUNDS LIKE. A voice is a few layers played together (audio/guns.js gunShot), each a play() spec
// (audio/engine.js lists the fields; n: a colour of noise, otherwise a tone):
//   the CRACK at the muzzle, the BOLT's falling tone, the KNOCK under it (the gun's weight), and sometimes a TAIL.
// What tells them apart by ear alone:
//   the hero's own guns   bright and close, each with its own weight and pitch (dead centre, never placed)
//   the enemy's           nasal and sour: the bolt's tone is bent by an off-key modulator (fm r 1.41), an octave lower
//   the squad's           rounder and softer, no edge to them, so your side's fire sits behind the enemy's
// Each voice is balanced by ear and by meter: the loudest tenth of a second lands near -24 LUFS for a single heavy shot and
// -27 for a fast one (slider at full), an enemy's near -27 from ten metres, the squad's near -35. Add a gun by adding an
// entry here, then audition it in tools/sound-lab.html.

const SOUR = 1.41;   // the enemy's off-key modulator (a tritone up: nothing in it is in tune)

export const GUN_VOICES = {
  /* ---------- the Mandalorian ---------- */
  // the blaster pistol: a dry, heavy crack with a knock behind it, one shot at a time
  single: [
    { n: 'white', g: 0.16, a: 0.0006, d: 0.022, filt: { type: 'highpass', f: 2600 }, drive: 0.6, pri: 2 },
    { type: 'sawtooth', f: 1500, f2: 230, ft: 0.13, g: 0.105, d: 0.18, fm: { r: 0.5, i: 1.3, i2: 0.05 }, filt: { type: 'lowpass', f: 6500, f2: 1100 }, verb: 0.14, pri: 2 },
    { type: 'triangle', f: 210, f2: 62, g: 0.12, d: 0.12, drive: 0.3 },
    { n: 'pink', g: 0.045, at: 0.03, a: 0.01, d: 0.3, filt: { type: 'bandpass', f: 900, f2: 350, q: 0.7 }, verb: 0.4, pri: 0 },
  ],
  // the pair: light, high and quick, left hand then right
  dual: [
    { n: 'white', g: 0.11, a: 0.0006, d: 0.014, filt: { type: 'highpass', f: 4200 }, pri: 2 },
    { type: 'square', f: 2700, f2: 620, ft: 0.07, g: 0.075, d: 0.085, fm: { r: 0.5, i: 0.9, i2: 0.05 }, filt: { type: 'lowpass', f: 7500, f2: 2400 }, verb: 0.07, pri: 2 },
    { type: 'sine', f: 420, f2: 150, g: 0.11, d: 0.05 },
  ],
  // the pulse carbine: a clean electric pulse, three to a pull, each a step up on the last
  carbine: [
    { n: 'white', g: 0.09, a: 0.0006, d: 0.02, filt: { type: 'bandpass', f: 3000, q: 0.8 }, drive: 0.5 },
    { type: 'triangle', f: 1150, f2: 520, ft: 0.09, g: 0.14, d: 0.11, fm: { r: 2.01, i: 1.6, i2: 0.1 }, filt: { type: 'lowpass', f: 5200 }, verb: 0.12, pri: 2 },
    { type: 'sine', f: 260, f2: 95, g: 0.13, d: 0.07 },
  ],
  // the heavy repeater: a low chug with a clack of the action between rounds (its motor is a loop: audio/director.js)
  repeater: [
    { n: 'brown', g: 0.19, a: 0.001, d: 0.06, filt: { type: 'lowpass', f: 1500, f2: 300 }, drive: 0.7, pri: 2 },
    { type: 'sawtooth', f: 620, f2: 130, ft: 0.07, g: 0.085, d: 0.09, drive: 0.6, filt: { type: 'lowpass', f: 3200, f2: 700 }, pri: 2 },
    { type: 'sine', f: 120, f2: 48, g: 0.12, d: 0.075 },
    { n: 'white', g: 0.045, at: 0.025, a: 0.001, d: 0.012, filt: { type: 'bandpass', f: 2300, q: 4 }, pri: 0 },
  ],
  // the disruptor: a long tearing discharge, the air frying after it
  disruptor: [
    { type: 'sawtooth', f: 1400, f2: 70, ft: 0.45, g: 0.11, d: 0.5, drive: 0.6, fm: { r: 0.25, i: 2, i2: 0.1 }, filt: { type: 'lowpass', f: 7000, f2: 400 }, verb: 0.3, pri: 2 },
    { n: 'white', g: 0.11, d: 0.6, filt: { type: 'bandpass', f: 4000, f2: 600, q: 1.5 }, verb: 0.2 },
    { type: 'sine', f: 90, f2: 30, g: 0.22, d: 0.4 },
    { n: 'white', g: 0.05, at: 0.12, a: 0.02, d: 0.5, filt: { type: 'highpass', f: 5200 }, trem: { r: 47, d: 0.9, type: 'square' }, verb: 0.2, pri: 0 },
  ],

  /* ---------- the ARC trooper ---------- */
  // the DC-15 in bursts: round and full, a chest-high thump under each bolt
  burst: [
    { n: 'white', g: 0.11, a: 0.0006, d: 0.02, filt: { type: 'bandpass', f: 2200, q: 0.7 }, drive: 0.6, pri: 2 },
    { type: 'sawtooth', f: 1180, f2: 200, ft: 0.12, g: 0.1, d: 0.15, fm: { r: 1, i: 0.7, i2: 0.05 }, filt: { type: 'lowpass', f: 4800, f2: 850 }, verb: 0.16, pri: 2 },
    { type: 'sine', f: 235, f2: 68, g: 0.13, d: 0.1, drive: 0.2 },
    { n: 'pink', g: 0.035, at: 0.03, a: 0.01, d: 0.22, filt: { type: 'bandpass', f: 700, f2: 300, q: 0.7 }, verb: 0.35, pri: 0 },
  ],
  // its auto barrel: the same rifle rattling, dry and light
  auto: [
    { n: 'white', g: 0.15, a: 0.0006, d: 0.014, filt: { type: 'bandpass', f: 3400, q: 0.7 }, drive: 0.4, pri: 2 },
    { type: 'sawtooth', f: 1480, f2: 390, ft: 0.07, g: 0.135, d: 0.085, fm: { r: 1, i: 0.6, i2: 0.05 }, filt: { type: 'lowpass', f: 5600, f2: 1500 }, verb: 0.07, pri: 2 },
    { type: 'sine', f: 270, f2: 105, g: 0.16, d: 0.055 },
  ],
  // its marksman module: one deep crack that rolls away across the field
  marksman: [
    { n: 'white', g: 0.34, a: 0.0005, d: 0.035, filt: { type: 'highpass', f: 1800 }, drive: 0.9, pri: 2 },
    { type: 'sawtooth', f: 2600, f2: 160, ft: 0.2, g: 0.17, d: 0.28, fm: { r: 0.25, i: 1.5, i2: 0.05 }, filt: { type: 'lowpass', f: 8000, f2: 700 }, verb: 0.3, pri: 2 },
    { type: 'sine', f: 130, f2: 34, g: 0.2, d: 0.26, pri: 2 },
    { n: 'brown', g: 0.12, at: 0.04, a: 0.02, d: 0.9, filt: { type: 'lowpass', f: 900, f2: 160 }, verb: 0.6 },
  ],
  // the twin DC-17s: short and snappy, a pistol in each ear
  pistols: [
    { n: 'white', g: 0.13, a: 0.0006, d: 0.016, filt: { type: 'highpass', f: 3300 }, drive: 0.3, pri: 2 },
    { type: 'square', f: 1950, f2: 330, ft: 0.085, g: 0.075, d: 0.11, fm: { r: 0.5, i: 1, i2: 0.05 }, filt: { type: 'lowpass', f: 6600, f2: 1700 }, verb: 0.1, pri: 2 },
    { type: 'triangle', f: 300, f2: 92, g: 0.17, d: 0.07 },
  ],

  // the AT launcher: a hollow thump out of the tube, then the rocket lights and goes
  launcher: [
    { type: 'sine', f: 150, f2: 40, g: 0.16, d: 0.22, drive: 0.3, pri: 2 },
    { n: 'brown', g: 0.14, a: 0.002, d: 0.14, filt: { type: 'lowpass', f: 1100, f2: 260 }, drive: 0.5, pri: 2 },
    { type: 'triangle', f: 330, f2: 210, g: 0.06, d: 0.12, filt: { type: 'bandpass', f: 420, q: 3 } },
    { n: 'white', g: 0.12, at: 0.05, a: 0.03, d: 0.62, filt: { type: 'bandpass', f: 3000, f2: 650, q: 0.8 }, verb: 0.2 },
    { type: 'sawtooth', f: 210, f2: 88, g: 0.045, at: 0.05, d: 0.45, drive: 0.3, filt: { type: 'lowpass', f: 1700 } },
  ],
  // a rocket off a wrist or a back, heard by someone else (the hero's own: audio/sfx.js rocket)
  rocket: [
    { n: 'white', g: 0.16, a: 0.01, d: 0.5, filt: { type: 'bandpass', f: 3200, f2: 700, q: 0.8 } },
    { type: 'sawtooth', f: 220, f2: 90, g: 0.07, d: 0.4, drive: 0.3, filt: { type: 'lowpass', f: 1800 } },
    { type: 'sine', f: 75, f2: 40, g: 0.13, d: 0.2 },
  ],

  /* ---------- the enemy ---------- */
  trooper: [
    { n: 'white', g: 0.1, a: 0.001, d: 0.025, filt: { type: 'bandpass', f: 2000, q: 0.8 }, drive: 0.6 },
    { type: 'square', f: 820, f2: 170, ft: 0.15, g: 0.098, d: 0.19, fm: { r: SOUR, i: 1.2, i2: 0.1 }, filt: { type: 'lowpass', f: 3600, f2: 800 }, verb: 0.2 },
    { type: 'sine', f: 300, f2: 90, g: 0.1, d: 0.1 },
  ],
  // the officer's sidearm: thinner and higher
  officer: [
    { n: 'white', g: 0.13, a: 0.001, d: 0.018, filt: { type: 'bandpass', f: 2900, q: 0.8 }, drive: 0.4 },
    { type: 'square', f: 1240, f2: 270, ft: 0.1, g: 0.13, d: 0.13, fm: { r: SOUR, i: 0.9, i2: 0.1 }, filt: { type: 'lowpass', f: 4800, f2: 1200 }, verb: 0.16 },
    { type: 'sine', f: 360, f2: 120, g: 0.1, d: 0.06 },
  ],
  // a jet trooper's, from the air: quick and hollow
  jet: [
    { n: 'white', g: 0.26, a: 0.001, d: 0.02, filt: { type: 'bandpass', f: 2500, q: 1 }, drive: 0.4 },
    { type: 'sawtooth', f: 1000, f2: 310, ft: 0.09, g: 0.33, d: 0.12, fm: { r: SOUR, i: 1.5, i2: 0.1 }, filt: { type: 'bandpass', f: 1900, f2: 800, q: 0.8 }, verb: 0.26 },
  ],
  // the marksman's: heavy, long and late. If you heard the charge, this is what it was for
  sniper: [
    { n: 'white', g: 0.32, a: 0.0006, d: 0.04, filt: { type: 'highpass', f: 1500 }, drive: 0.9, pri: 2 },
    { type: 'sawtooth', f: 1700, f2: 110, ft: 0.22, g: 0.16, d: 0.32, fm: { r: SOUR, i: 1.6, i2: 0.05 }, filt: { type: 'lowpass', f: 6000, f2: 500 }, verb: 0.35, pri: 2 },
    { type: 'sine', f: 120, f2: 32, g: 0.2, d: 0.28 },
    { n: 'brown', g: 0.12, at: 0.04, a: 0.02, d: 0.8, filt: { type: 'lowpass', f: 800, f2: 150 }, verb: 0.6, pri: 0 },
  ],
  // a boss's cannon, or any bolt that hits like one
  cannon: [
    { n: 'white', g: 0.13, a: 0.001, d: 0.04, filt: { type: 'bandpass', f: 1500, q: 0.7 }, drive: 0.8 },
    { type: 'square', f: 520, f2: 90, ft: 0.2, g: 0.11, d: 0.26, drive: 0.4, fm: { r: SOUR, i: 1.4, i2: 0.1 }, filt: { type: 'lowpass', f: 2800, f2: 500 }, verb: 0.3 },
    { type: 'sine', f: 150, f2: 42, g: 0.15, d: 0.2 },
  ],
  // the Marshal's pistols: a clone's DC-17s gone sour
  marshal: [
    { n: 'white', g: 0.18, a: 0.0008, d: 0.018, filt: { type: 'highpass', f: 2800 }, drive: 0.4 },
    { type: 'square', f: 1560, f2: 230, ft: 0.09, g: 0.14, d: 0.13, fm: { r: SOUR, i: 1.1, i2: 0.1 }, filt: { type: 'lowpass', f: 5600, f2: 1100 }, verb: 0.18 },
    { type: 'triangle', f: 260, f2: 76, g: 0.18, d: 0.09 },
  ],
  // the Unburied's bolts are not a gun's: a breath let go, and something in it
  dark: [
    { n: 'pink', g: 0.16, a: 0.012, d: 0.22, filt: { type: 'bandpass', f: 1900, f2: 420, q: 1.1 }, verb: 0.5 },
    { type: 'triangle', f: 560, f2: 120, ft: 0.24, g: 0.13, a: 0.008, d: 0.28, fm: { r: SOUR, i: 0.8, i2: 0.3 }, vib: { r: 27, d: 90 }, verb: 0.45 },
    { type: 'sine', f: 96, f2: 38, g: 0.2, d: 0.22 },
  ],
  // a training remote: a pip
  remote: [
    { n: 'white', g: 0.1, a: 0.001, d: 0.01, filt: { type: 'highpass', f: 4800 } },
    { type: 'square', f: 2500, f2: 1300, ft: 0.05, g: 0.12, d: 0.06, filt: { type: 'lowpass', f: 6000 }, verb: 0.1 },
  ],

  /* ---------- the squad ---------- */
  ally: [
    { n: 'white', g: 0.035, a: 0.001, d: 0.02, filt: { type: 'bandpass', f: 1700, q: 0.8 }, pri: 0 },
    { type: 'triangle', f: 980, f2: 300, ft: 0.08, g: 0.08, d: 0.1, filt: { type: 'lowpass', f: 2600, f2: 900 }, verb: 0.12 },
    { type: 'sine', f: 220, f2: 90, g: 0.055, d: 0.06, pri: 0 },
  ],
  allyHeavy: [
    { n: 'brown', g: 0.13, a: 0.001, d: 0.05, filt: { type: 'lowpass', f: 1300, f2: 350 }, drive: 0.4 },
    { type: 'triangle', f: 620, f2: 170, ft: 0.08, g: 0.1, d: 0.09, filt: { type: 'lowpass', f: 2100, f2: 700 }, verb: 0.1 },
  ],
  allyScout: [
    { n: 'white', g: 0.045, a: 0.001, d: 0.025, filt: { type: 'highpass', f: 2000 }, drive: 0.4 },
    { type: 'triangle', f: 1500, f2: 180, ft: 0.16, g: 0.052, d: 0.2, filt: { type: 'lowpass', f: 4000, f2: 700 }, verb: 0.3 },
    { type: 'sine', f: 140, f2: 45, g: 0.055, d: 0.15 },
  ],
};
