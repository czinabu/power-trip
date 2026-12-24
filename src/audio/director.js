// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AUDIO DIRECTOR: everything that sounds continuously, steered once a frame from the main loop.
//   - the lightsaber hum (pitch by form; bends up, swells and brightens with the blade's real tip speed; an electric
//     sizzle that rises with motion; the saber staff's second blade; follows a thrown saber with a spinning wobble)
//   - the Darksaber's darker, grittier hum, moved the same way
//   - the hum of every other lit blade nearby (a foe's, the boss's, a co-op partner's), placed in the world
//   - the jetpack roar and the flamethrower, by how hard they're running, and the heavy repeater's motor
//   - the charge of the marksman whose beam is on you, climbing to the shot
//   - each world's ambience bed plus its occasional distant events (Jedha gusts, Mustafar lava, Exegol thunder)
//   - the mix state: muffled under the pause menu, on death, for a beat after a hit, when badly hurt, and while the Jedi
//     channels Mend (the Force's own bus stays clear of it: audio/force.js)
//   - which reverb room and which music palette the current arena uses

import { AE, loop, play, place, setRoom, setMuffle, setAmbHP } from './engine.js';
import { MUSIC } from './music.js';
import { S } from './sfx.js';
import { updateFoley } from './foley.js';
import { shared, G, player, enemies, isGunner } from '../state.js';
import { maxHp } from '../player/helpers.js';
import { clamp, rand } from '../utils.js';
import { HUM_PITCH, BLADE_AUDIO, SABER_PITCH } from './saber.js';
import { FORM_FAMILY } from '../data/foe-forms.js';
import { updateForce, innerHz } from './force.js';

const L = { hum: null, buzz: null, riser: null, riserHiss: null, hum2: null, hiss: null, dark: null, near: [], grind: null, grindLow: null, jet: null, flame: null, motor: null, aim: null, amb: [], ambKey: '' };
let nextEvt = 0, heartT = 0, lastMuffle = 0, prevMode = 'menu';

/* how much a blade is moving, 0..1, from its tip speed against its owner (m/s): a held guard barely stirs it, a full
   cut pins it. Eased in so small sways stay a gentle waver and a real cut takes the hum all the way. */
const motionOf = sp => { const m = clamp((sp - 2) / 16, 0, 1); return m * (2 - m); };
// smoothed motion per hum (attack fast, release a little slower, so a cut's tail rings out instead of snapping off)
const MV = { hero: 0, hero2: 0, dark: 0 };
const ease = (k, target, dt) => { const r = target > MV[k] ? 28 : 9; MV[k] += (target - MV[k]) * Math.min(1, dt * r); return MV[k]; };

/* THE HUM, built on the films' recipe (Ben Burtt): an idling projector motor, a steady low tone with mechanical
   drift, under the buzz of a broken TV. The motor: two saws a third of a hertz apart (they beat slowly, like a motor
   drifting out of phase) an octave under a sine, with a round sub and a soft growl under it, through a lowpass that opens (only partway) as the blade moves.
   The TV buzz is its own loop (BUZZ) a step brighter, so it can come up with motion. Shared by the hero's blade, the
   staff's far end, and nearby blades. */
const HUM = () => ({ base: 90, layers: [{ f: 90 }, { f: 90.33, det: 6, g: 0.8 }, { type: 'sine', f: 180, g: 0.5 }, { type: 'sine', f: 45, g: 0.45 }, { type: 'square', f: 45, g: 0.1 }],
                     filt: { f: 380, q: 0.8 }, lfo: { r: 3.7, d: 30 }, verb: 0.08 });
// the broken TV's buzz: harmonics of the hum's pitch through a wide, low band (gritty, but kept down in the low mids:
// a narrow band up near 2 kHz whined like a mosquito), its band drifting slowly
const BUZZ = () => ({ base: 90, layers: [{ type: 'square', f: 90 }, { type: 'sawtooth', f: 180.4, g: 0.45 }],
                      filt: { type: 'bandpass', f: 600, q: 0.8 }, lfo: { r: 0.43, d: 90 }, drive: 0.4, verb: 0.05 });
// every blade loop (the hums, the sizzle, the charge riser, the lock grind) plays on the saber bus (engine.js SABER_MIX)
const sloop = spec => loop(Object.assign({ bus: 'saber' }, spec));
function ensureLoops(){
  if (L.hum) return;
  L.hum = sloop(HUM());
  L.buzz = sloop(BUZZ());   // the hero's blade's TV buzz, over its motor hum
  L.hum2 = sloop(Object.assign(HUM(), { lfo: { r: 4.3, d: 50 } }));   // the saber staff's far blade, a hair sharp of the near one
  // the heavy cut's riser: a saw and its octave climbing as the charge builds, and a thin hiss of energy over it
  L.riser = sloop({ base: 110, layers: [{ f: 110 }, { f: 110.6, det: 9, g: 0.7 }, { type: 'sine', f: 220, g: 0.5 }], filt: { type: 'bandpass', f: 800, q: 1.4 }, verb: 0.1 });
  L.riserHiss = sloop({ base: 1, layers: [{ noise: 'white' }], filt: { type: 'bandpass', f: 3000, q: 2 }, lfo: { r: 19, d: 900 } });
  // the blade's electric sizzle: a narrow band of noise, flickering, that only really comes up as the blade moves
  L.hiss = sloop({ base: 1, layers: [{ noise: 'white' }], filt: { type: 'bandpass', f: 2600, q: 1.6 }, lfo: { r: 13, d: 700 }, verb: 0.05 });
  L.dark = sloop({ base: 62, layers: [{ type: 'square', f: 62, g: 0.6 }, { f: 62.6, g: 0.8 }, { type: 'sine', f: 124, g: 0.5 }],
                  filt: { f: 380, q: 2 }, lfo: { r: 5.3, d: 60 }, drive: 0.35, verb: 0.08 });
  // two placed hums for the nearest other lit blades (foes, the boss, a co-op partner, an ally)
  // (the same projector-motor hum as your own blade, with a little of its TV buzz mixed straight in)
  for (let i = 0; i < 2; i++) L.near.push({ h: sloop(Object.assign(HUM(), { layers: HUM().layers.concat([{ type: 'square', f: 90, g: 0.14 }]), lfo: { r: 3.3 + i, d: 35 } })), wob: rand(0, 6) });
  // LOCK_GRIND — two blades held against each other: the clash's own sound held for as long as the bind lasts (saber.js
  // clash; its blaster "pyew" is only on the moment the blades meet). The buzzing arc, driven noise chopped at a mains-like
  // rate so it buzzes rather than hisses, over the hum overdriven and thrown wide open (the surge), its TV buzz an octave
  // up. One-shot arcs and pops are thrown over it from enemies/duel.js. Silent until a bind; how hard it grinds follows
  // the struggle (BLADE_AUDIO.lock).
  L.grind = sloop({ base: 1, layers: [{ noise: 'white' }, { noise: 'pink', g: 0.6 }], filt: { type: 'bandpass', f: 2800, q: 0.8 },
                   lfo: { r: 5.3, d: 600 }, trem: { r: 68, d: 0.85 }, drive: 0.9, verb: 0.1 });
  L.grindLow = sloop({ base: 92, layers: [{ f: 92 }, { f: 92.4, det: -8, g: 0.7 }, { type: 'square', f: 184, g: 0.45 }, { type: 'square', f: 46, g: 0.3 }],
                      filt: { f: 1600, q: 0.9 }, lfo: { r: 7.1, d: 300 }, trem: { r: 34, d: 0.35 }, drive: 1, verb: 0.08 });
  L.jet = loop({ base: 50, layers: [{ noise: 'brown', g: 1.6 }, { noise: 'pink', g: 0.5 }, { f: 50, g: 0.12 }],
                 filt: { f: 500, q: 0.6 }, lfo: { r: 11, d: 90 } });
  L.flame = loop({ base: 60, layers: [{ noise: 'pink', g: 1 }, { noise: 'brown', g: 1.2 }],
                   filt: { type: 'bandpass', f: 650, q: 0.6 }, lfo: { r: 7, d: 160 } });
  // the heavy repeater's motor: barrels spinning up while the trigger is held, and down again after
  L.motor = loop({ base: 100, layers: [{ f: 100 }, { f: 203, g: 0.4 }, { type: 'square', f: 51, g: 0.35 }, { noise: 'pink', g: 0.25 }],
                   filt: { type: 'bandpass', f: 700, q: 0.7 }, lfo: { r: 23, d: 60 }, drive: 0.3 });
  // a marksman's shot charging, from where they stand (a warning: audio/warnings.js): two reeds a hair apart, climbing
  L.aim = loop({ bus: 'cue', base: 420, layers: [{ f: 420 }, { f: 423.5, g: 0.8 }, { type: 'sine', f: 840, g: 0.7 }],
                 filt: { type: 'bandpass', f: 1500, q: 1.1 }, trem: { r: 15, d: 0.55, type: 'sine' }, verb: 0.08 });
}

/* ---------- ambience ----------
   One bed per arena layout (the 'worlds' direction names: Jedha / Mustafar / Exegol, and a warship's hall). Beds are loops on the amb
   bus; `events` are sparse one-shots scattered around the listener. */
const AMB = {
  temple: {   // JEDHA — dry desert wind across the holy city, a gust sweeping the streets now and then
    beds: [{ base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 520, q: 0.6 }, lfo: { r: 0.07, d: 260 }, lvl: 0.06 },
           { base: 1, layers: [{ noise: 'brown' }], filt: { f: 160 }, lvl: 0.05 }],
    every: [8, 15],
    // now and then a gust sweeps through the streets (no bell: Caleb took it out)
    event(){ gust('dust'); },
    tick(){},
  },
  foundry: {  // MUSTAFAR — a lava river's rumble, the hiss of heat, machinery somewhere in the forge
    beds: [{ base: 1, layers: [{ noise: 'brown' }], filt: { f: 150 }, lfo: { r: 0.13, d: 50 }, lvl: 0.16 },
           { base: 1, layers: [{ noise: 'pink' }], filt: { type: 'highpass', f: 3500 }, lfo: { r: 0.2, d: 900 }, lvl: 0.012 }],
    every: [4, 9],
    event(){ play({ bus: 'amb', type: 'sine', f: rand(300, 520), fm: { r: 1.53, i: 3, i2: 0.05 }, g: 0.02, d: 0.9, pan: rand(-0.9, 0.9), verb: 0.6 }); },
    // lava bubbles pop constantly, low and soft
    tick(dt){ if (Math.random() < dt * 2.2){ const f = rand(70, 190);
      play({ bus: 'amb', type: 'sine', f, f2: f * 0.45, g: 0.035, a: 0.01, d: 0.09, pan: rand(-0.9, 0.9), pri: 0 }); } },
  },
  plains: {   // EXEGOL — storm wind over a dead plain, a sub-bass drone underneath, far-off rumbles
    beds: [{ base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 380, q: 0.8 }, lfo: { r: 0.05, d: 240 }, lvl: 0.085 },
           { base: 41, layers: [{ type: 'sine', f: 41 }, { type: 'sine', f: 61.7, g: 0.5 }], filt: { f: 220 }, lfo: { r: 0.09, d: 40 }, lvl: 0.06 }],
    every: [10, 18],
    event(){ play({ bus: 'amb', src: 'noise', color: 'brown', g: 0.09, a: 0.6, d: 2.6, filt: { type: 'lowpass', f: 240, f2: 90 }, pan: rand(-0.6, 0.6), verb: 0.5 }); },
    tick(){},
  },
  hall: {     // A WARSHIP (the Star Destroyer): the drive humming up through the deck, air in the vents, and the
              // ship working around you: a console answering, a blast door, a patrol crossing a deck away
    beds: [{ base: 55, layers: [{ type: 'sine', f: 55 }, { f: 55.4, g: 0.35 }, { type: 'sine', f: 110.6, g: 0.5 }, { type: 'triangle', f: 165, g: 0.22 }], filt: { f: 420 }, lfo: { r: 0.09, d: 90 }, lvl: 0.021 },
           { base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 950, q: 0.5 }, lfo: { r: 0.13, d: 180 }, lvl: 0.085 },
           { base: 1, layers: [{ noise: 'brown' }], filt: { f: 260 }, lfo: { r: 0.21, d: 60 }, lvl: 0.05 }],
    every: [3.5, 8],
    event(){
      const A = o => play({ bus: 'amb', ...o }), r = Math.random(), pan = rand(-0.85, 0.85);
      if (r < 0.45){ const f = rand(900, 1500); for (const [i, k] of [1, 1.26, 0.84].entries()) if (i < 2 || Math.random() < 0.6) A({ at: i * 0.1, type: 'sine', f: f * k, g: 0.03, a: 0.003, d: 0.05, pan, verb: 0.5 }); }
      else if (r < 0.72){   // a blast door: air, then its weight
        A({ src: 'noise', g: 0.13, a: 0.02, d: 0.38, filt: { type: 'bandpass', f: 3400, f2: 900, q: 0.8 }, pan, verb: 0.5 });
        A({ at: 0.34, type: 'sine', f: 90, f2: 45, g: 0.2, d: 0.22, pan, verb: 0.4 });
        A({ at: 0.34, src: 'noise', g: 0.05, d: 0.06, filt: { type: 'bandpass', f: 1500, q: 1.2 }, pan, verb: 0.5 });
      } else for (let i = 0, n = 5 + (Math.random() * 4 | 0); i < n; i++){   // boots crossing, left to right or back
        const p = (pan < 0 ? -1 : 1) * (-0.8 + 1.6 * i / n);
        A({ at: i * 0.43, src: 'noise', color: 'brown', g: 0.09, a: 0.002, d: 0.07, filt: { type: 'lowpass', f: 900 }, pan: p, verb: 0.4, pri: 0 });
        A({ at: i * 0.43, src: 'noise', g: 0.02, a: 0.001, d: 0.02, filt: { type: 'bandpass', f: 2400, q: 1 }, pan: p, verb: 0.4, pri: 0 });
      }
    },
    tick(){},
  },
  derelict: {   // THE DEAD FRIGATE: no drive, no crew. A draught through open decks, and the hull easing as it cools
    beds: [{ base: 1, layers: [{ noise: 'brown' }], filt: { f: 150 }, lfo: { r: 0.06, d: 50 }, lvl: 0.1 },
           { base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 520, q: 1.4 }, lfo: { r: 0.08, d: 210 }, lvl: 0.07 }],
    every: [4, 10],
    event(){
      const A = o => play({ bus: 'amb', ...o }), r = Math.random(), pan = rand(-0.8, 0.8);
      if (r < 0.5){   // a long groan down the spine of the ship
        const f = rand(52, 74);
        A({ type: 'sawtooth', f, f2: f * rand(0.78, 1.15), g: 0.075, a: 0.7, hold: 0.3, d: 1.7, fm: { r: 1.52, i: 0.7, i2: 0.2 }, vib: { r: 3.1, d: 40 }, filt: { type: 'lowpass', f: 520, f2: 260 }, pan, verb: 0.7 });
        A({ src: 'noise', color: 'brown', g: 0.06, a: 0.6, d: 1.6, filt: { type: 'bandpass', f: 240, q: 1.2 }, pan, verb: 0.6 });
      } else if (r < 0.8) for (let i = 0, t = 0; i < 4; i++, t += rand(0.12, 0.5))   // plates ticking as they cool
        A({ at: t, src: 'noise', g: rand(0.05, 0.1), a: 0.001, d: 0.022, filt: { type: 'bandpass', f: rand(1300, 2100), q: 2 }, pan, verb: 0.6, pri: 0 });
      else {   // a cut cable spitting
        A({ src: 'noise', g: 0.05, a: 0.004, d: 0.3, filt: { type: 'highpass', f: 2600 }, trem: { r: rand(24, 40), d: 1, type: 'square' }, pan, verb: 0.4 });
        A({ type: 'square', f: 100, g: 0.02, a: 0.004, d: 0.26, filt: { type: 'bandpass', f: 1500, q: 0.8 }, trem: { r: 31, d: 1, type: 'square' }, pan, verb: 0.4 });
      }
    },
    tick(){},
  },
  menu: {
    beds: [{ base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 420, q: 0.7 }, lfo: { r: 0.06, d: 200 }, lvl: 0.03 }],
    every: [999, 999], event(){}, tick(){},
  },
};

// a place whose air isn't its world's (data/worlds.js `sound`): by its layout
const AIR = { frigate: 'derelict' };
/* extra beds by what drifts through the air (the world's ambient kind), on top of the arena's own: a frozen front gets
   a thin whistling wind, dusty ground a faint gritty hiss, falling ash a hollow low breath. Quiet by design. */
const KIND_BEDS = {
  snow: [{ base: 1, layers: [{ noise: 'pink' }], filt: { type: 'bandpass', f: 900, q: 2.2 }, lfo: { r: 0.11, d: 380 }, lvl: 0.035 },
         { base: 1, layers: [{ noise: 'brown' }], filt: { f: 220 }, lfo: { r: 0.08, d: 80 }, lvl: 0.05 }],
  dust: [{ base: 1, layers: [{ noise: 'white' }], filt: { type: 'highpass', f: 4200 }, lfo: { r: 0.15, d: 1200 }, lvl: 0.006 }],
  ash:  [{ base: 1, layers: [{ noise: 'brown' }], filt: { f: 300 }, lfo: { r: 0.07, d: 100 }, lvl: 0.04 }],
  rain: [{ base: 1, layers: [{ noise: 'white' }], filt: { type: 'bandpass', f: 2600, q: 0.5 }, lfo: { r: 0.09, d: 500 }, lvl: 0.03 },   // the hiss of rain on rock
         { base: 1, layers: [{ noise: 'pink' }], filt: { f: 700 }, lvl: 0.035 }],
};
function setAmbience(layout, kind){
  const key = layout + ':' + (kind || '');
  if (key === L.ambKey) return;
  L.ambKey = key;
  for (const b of L.amb) b.h.stop();
  L.amb = [];
  const A = AMB[layout]; if (!A) return;
  for (const spec of A.beds.concat(KIND_BEDS[kind] || [])){ const h = loop(Object.assign({ bus: 'amb' }, spec)); if (h){ h.set(spec.lvl, 0, 0, 1.5); L.amb.push({ h, lvl: spec.lvl }); } }
  nextEvt = rand(A.every[0], A.every[1]) * 0.5;
}

/* thunder from the storm overhead (atmosphere.js fires this with each lightning flash) — the crack arrives first,
   then the rumble rolls in after a delay that depends on how far off the strike was */
export function thunder(){
  if (!AE.ready) return;
  const far = Math.random(), lag = 0.15 + far * 0.9, pan = rand(-0.7, 0.7);
  play({ bus: 'amb', src: 'noise', g: 0.12 * (1 - far * 0.6), d: 0.3, filt: { type: 'highpass', f: 1400 }, drive: 0.6, pan, verb: 0.4 });
  play({ bus: 'amb', src: 'noise', color: 'brown', at: lag, g: 0.3 - far * 0.12, a: 0.05, hold: 0.3, d: 2.6, filt: { type: 'lowpass', f: 600, f2: 70 }, drive: 0.3, pan, verb: 0.6, pri: 2 });
}

/* a gust of wind sweeping through (fx/ambient.js): a soft swell of filtered air that rises and falls over a couple of seconds */
export function gust(kind){
  if (!AE.ready) return;
  const hi = kind === 'snow' ? 1100 : 700, pan = rand(-0.5, 0.5);
  play({ bus: 'amb', src: 'noise', color: 'pink', g: 0.05, a: 0.9, hold: 0.3, d: 1.4, filt: { type: 'bandpass', f: hi * 0.6, f2: hi, q: 0.9 }, pan, verb: 0.3, pri: 0 });
}

/* a blast in the battle beyond the walls (world/warfront.js): a low thud that arrives after the flash, by distance,
   quieter and duller the further off it was */
export function distantBoom(dist, loud = 1){
  if (!AE.ready) return;
  // loud: a big one (world/skywar.js: a wreck hitting the ground, a fuel dump going up) is heavier and rolls on longer
  const far = Math.min(1, dist / (600 * Math.sqrt(loud))), pan = rand(-0.6, 0.6), big = Math.max(0, loud - 1);
  play({ bus: 'amb', src: 'noise', color: 'brown', at: Math.min(2.5, dist / 343), g: Math.min(0.3, 0.16 * (1 - far * 0.7) * (1 + big * 0.35)), a: 0.02, hold: 0.08 + big * 0.12, d: 1.4 + big * 0.9,
         filt: { type: 'lowpass', f: 420 - far * 250, f2: 60 }, drive: 0.4 + big * 0.1, pan, verb: 0.5 + Math.min(0.3, big * 0.15), pri: 1 });
}

/* a ship roaring past overhead (world/skywar.js): a swell of engine noise that rises as it closes and falls away,
   louder and brighter the nearer it came. pan: -1 left .. 1 right, where it passed */
export function flyby(dist, pan = 0, heavy = false){
  if (!AE.ready) return;
  const near = Math.max(0, 1 - dist / 220);
  if (near <= 0) return;
  const f = heavy ? 380 : 900;
  play({ bus: 'amb', src: 'noise', color: 'pink', g: 0.035 + near * 0.07, a: 0.7, hold: 0.25, d: 1.6,
         filt: { type: 'bandpass', f: f * 1.4, f2: f * 0.6, q: 1.1 }, drive: 0.3, pan: Math.max(-0.8, Math.min(0.8, pan)), verb: 0.35, pri: 0 });
  if (heavy) play({ bus: 'amb', src: 'noise', color: 'brown', g: 0.05 + near * 0.08, a: 0.6, hold: 0.3, d: 1.8,
         filt: { type: 'lowpass', f: 260, f2: 120 }, drive: 0.3, pan: pan * 0.5, verb: 0.3, pri: 0 });
}

/* ---------- the per-frame update ---------- */
export function updateAudio(dt){
  if (!AE.ready || !shared.AC || shared.AC.state !== 'running') return;
  ensureLoops();
  updateFoley(dt);
  updateForce(dt);   // the held lightning channels, the Force bus's level
  const t = shared.AC.currentTime;
  const playing = G.mode === 'play' && !G.paused && !G.skillSelect;
  const inWorld = G.mode === 'play' || G.mode === 'dead' || G.mode === 'victory';
  const layout = shared.arenaLayout || 'temple';
  if (G.mode !== prevMode){ if (G.mode === 'play') S.uiStart(); prevMode = G.mode; }   // launching a run

  // room, ambience, music palette follow the arena
  setRoom(inWorld ? layout : 'menu');
  setAmbience(inWorld ? AIR[shared.placeLayout] || layout : 'menu', inWorld ? shared.ambientKind : '');
  if (inWorld) MUSIC.setPlace(shared.placeLayout, layout); else MUSIC.setPalette('menu');

  // ── saber hums ── each follows its blade's real tip speed (fx/trail.js BLADE_AUDIO): it bends up in pitch, swells,
  // brightens and fizzes through a cut, and settles back to a low idle hum when the blade is held still
  const BA = BLADE_AUDIO;
  const jedi = G.hero === 'jedi' && ((!player.holstered && !player.unlit) || shared.saberProj), darkOn = isGunner() && player.weapon === 'darksaber' && !player.unlit;   // (unlit: the blade put out with 5)
  const swinging = player.atkT > 0 || player.darkT > 0;
  const walk = clamp(Math.hypot(player.moveVel.x, player.moveVel.z) / 12, 0, 1);
  const thrown = jedi && shared.saberProj;
  const staff = jedi && !thrown && (G.stance === 'staff' || G.stance === 'jarkai');   // (the staff's far blade, or Jar'Kai's off-hand saber: a second hum)
  const fam = FORM_FAMILY[G.stance] || 'niman';   // (the form's group: colours the heavy cut's riser below)
  const mH = ease('hero', Math.max(motionOf(BA.hero), swinging ? 0.3 : 0), dt), mH2 = ease('hero2', motionOf(BA.hero2), dt);
  const mD = ease('dark', Math.max(motionOf(BA.dark), swinging && darkOn ? 0.3 : 0), dt);
  // a deflect just landed (saber.js deflect): the hero's hum dips ~3 dB for an instant so the deflect punches out of it
  const hd = t - BA.hduck < 0.12, hk0 = hd ? 0.7 : 1, htc = tc => hd ? 0.012 : tc;
  // a blade just lit (saber.js ignite): the hum leads out of the boot-up clash loud and open, easing down to its idle
  // level over about a second
  const ig = t >= BA.igniteAt ? BA.igniteK * Math.exp(-(t - BA.igniteAt) / 0.5) : 0, hk = hk0 * (1 + ig * 2.2);
  if (L.hum){
    const p = HUM_PITCH[G.stance] || SABER_PITCH;
    // a thrown blade: loud, open and wobbling as it spins (each turn sweeps the blade toward you and away)
    const spin = thrown ? Math.sin(t * 2 * Math.PI * 6.5) : 0;
    const m = thrown ? 0.7 : mH;
    const P = thrown ? place(shared.saberProj.mesh.position) : null;
    const lvl = (playing && jedi) ? (thrown ? 0.08 + spin * 0.02 : 0.058 + m * 0.062 + (player.blockHeld ? 0.012 : 0) + walk * 0.008) : 0;
    const hz = thrown ? 1300 + spin * 450 : 380 + m * 1500 + walk * 120 + ig * 1600;
    // the mic swung past the blade (the films' swing): pitch rides up as the motion builds and dips under rest as it
    // dies away (a doppler pass), over the projector motor's slow mechanical wow
    const dop = thrown ? 0 : clamp((mH - (L.prevM ?? mH)) / Math.max(dt, 0.001) * 0.035, -0.1, 0.12);
    L.prevM = mH; L.dop = (L.dop || 0) + (dop - (L.dop || 0)) * Math.min(1, dt * 18);
    const wow = 1 + Math.sin(t * 2 * Math.PI * 0.6) * 0.003 + Math.sin(t * 2 * Math.PI * 0.23) * 0.002;
    const pitch = 90 * p * (1 + m * 0.12 + L.dop + spin * 0.045) * wow;
    L.hum.set(lvl * hk, hz, pitch, htc(m > 0.05 || thrown || ig > 0.02 ? 0.02 : 0.1));
    // the TV buzz: a thin layer at rest that comes up and brightens as the blade moves (the mic closing in)
    L.buzz.set((playing && jedi) ? (0.0105 + m * 0.025) * hk : 0, 560 + m * 700 + ig * 600, pitch, htc(m > 0.05 || ig > 0.02 ? 0.02 : 0.1));
    L.buzz.pan.pan.setTargetAtTime(P ? P.pan : 0, t, 0.05);
    L.hum.pan.pan.setTargetAtTime(P ? P.pan : 0, t, 0.05);
    // the saber staff's far blade: its own hum, a touch quieter and sharper, moving with its own end
    const m2 = Math.max(mH2, mH * 0.6);
    L.hum2.set((playing && staff) ? (0.033 + m2 * 0.042) * hk : 0, 380 + m2 * 1400, 90 * p * 1.013 * (1 + m2 * 0.22), htc(m2 > 0.05 ? 0.02 : 0.1));
  }
  if (L.hiss){
    const m = darkOn ? mD : thrown ? 0.5 : Math.max(mH, mH2 * 0.7);
    const on = playing && (jedi || darkOn);
    L.hiss.set(on ? (darkOn ? 0.004 + m * 0.03 : 0.002 + m * 0.014) : 0, darkOn ? 1500 + m * 1500 : 1800 + m * 2000, 0, 0.03);
  }
  // THE HEAVY CUT'S CHARGE (player/jedi/weight.js, audio/saber.js chargeRelease): while the button holds a cut back, a
  // riser climbs with the charge and the ambience's low end is stripped away (an acoustic vacuum before the strike).
  // Its group colours it: SPEED frantic (high, fast, quivering), POWER unstable (low, lurching, crackling with static),
  // GUARD a steady, heavy climb, NIMAN a clean rising tone.
  if (L.riser){
    const c = playing && G.gt - BA.chargeAt < 0.06 ? BA.charge : 0;
    const wob = fam === 'speed' ? Math.sin(t * 2 * Math.PI * 17) * 0.05 : fam === 'power' ? rand(-0.08, 0.08) : 0;
    const base = fam === 'speed' ? 1.8 : fam === 'power' ? 0.8 : fam === 'guard' ? 0.85 : 1.2;
    L.riser.set(c ? (0.015 + c * 0.05) * (fam === 'guard' ? 1.2 : 1) : 0, 600 + c * 3200 * (fam === 'speed' ? 1.4 : 1),
                110 * base * (1 + c * 1.6 + wob), c ? 0.012 : 0.04);
    L.riserHiss.set(c ? c * (fam === 'power' ? 0.035 : fam === 'speed' ? 0.02 : 0.01) * (fam === 'power' ? rand(0.4, 1.3) : 1) : 0, 2500 + c * 4000, 0, c ? 0.015 : 0.04);
    const hp = c ? Math.round(60 + c * 900) : 10;
    if (hp !== L.ambHP){ L.ambHP = hp; setAmbHP(hp, c ? 0.03 : 0.12); }   // (only when it moves: this runs every frame)
  }
  if (L.dark) L.dark.set((playing && darkOn) ? (0.066 + mD * 0.06) * hk : 0, 380 + mD * 2000 + ig * 1400, 62 * SABER_PITCH * (1 + mD * 0.16), htc(mD > 0.05 ? 0.02 : 0.12));

  // the saber lock's grind: louder, brighter and rawer in a surge, quivering higher as you're driven back
  if (L.grind){
    const BL = BA.lock, on = playing && BL && G.gt - (BL.at || 0) < 0.3;
    const hard = on ? (BL.surge ? 1 : BL.tell ? 0.75 : 0.55) + Math.abs(BL.bal) * 0.2 : 0;
    const P = on ? place(BL.pos) : null;
    const lp = HUM_PITCH[G.stance] || SABER_PITCH;   // the surge is your own blade's hum, sagging as you're driven back
    L.grind.set(on ? 0.04 * hard : 0, on ? 2200 + hard * 1400 + Math.sin(t * 7.3) * 300 : 0, 0, on ? 0.03 : 0.06);
    L.grindLow.set(on ? 0.029 * hard : 0, on ? 900 + hard * 1300 : 0, 92 * lp * (1 - (on ? BL.bal * 0.08 : 0)) * (1 + Math.sin(t * 17) * 0.015), on ? 0.03 : 0.06);
    if (P){ L.grind.pan.pan.setTargetAtTime(P.pan, t, 0.05); L.grindLow.pan.pan.setTargetAtTime(P.pan, t, 0.05); }
  }

  // other blades: the two nearest lit, unthrown blades within earshot get a placed hum; the rest stay silent
  if (L.near.length){
    const live = (playing || G.cutscene) && G.mode === 'play';
    const cand = [];
    if (live) for (const o of BA.others){
      if (o.thrown) continue;
      const P = place(o.tip);
      if (P && P.d < 16) cand.push({ o, P });
    }
    cand.sort((a, b) => a.P.d - b.P.d);
    for (let i = 0; i < L.near.length; i++){
      const N = L.near[i], c = cand[i];
      if (!N.h) continue;
      if (!c){ N.h.set(0, 0, 0, 0.15); continue; }
      const m = motionOf(c.o.sp), base = (c.o.dark ? 62 : 90) * SABER_PITCH;
      N.wob += dt;
      const lvl = (0.022 + m * 0.05) * c.P.gain * (1 - clamp((c.P.d - 10) / 6, 0, 1));
      N.h.set(lvl, Math.min(c.P.lp, 420 + m * 1400), base * (1 + m * 0.2 + Math.sin(N.wob * 0.7) * 0.01), 0.03);
      N.h.pan.pan.setTargetAtTime(c.P.pan, t, 0.05);
    }
  }

  // ── jetpack + flamethrower ──
  if (L.jet){
    const k = !playing || !isGunner() ? 0 : player.boosting ? 1.25 : player.jetActive ? 1 : player.hovering ? 0.45 : 0;
    L.jet.set(k * 0.16, 400 + k * 1300, 0, k > 0 ? 0.05 : 0.12);
  }
  if (L.flame){
    const on = playing && isGunner() && !!player.flaming;
    L.flame.set(on ? 0.2 : 0, on ? 900 : 500, 0, on ? 0.04 : 0.1);
  }

  if (L.motor){
    const k = playing && isGunner() && player.weapon === 'repeater' ? player.spin || 0 : 0;
    L.motor.set(k > 0.01 ? 0.005 + k * 0.014 : 0, 420 + k * 1500, 70 + k * 210, 0.04);
  }
  // ── a marksman's charge ── the beam on you that's furthest along (enemies/specials.js updateAimLine); one on somebody
  // else is left out: their own screen has it
  if (L.aim){
    let e = null;
    if (playing && player.hp > 0) for (const o of enemies) if (o.aimLine && o.aimLine.visible && o.aimMe && !o.dead && (!e || o.aimK > e.aimK)) e = o;
    const P = e ? place(e.group.position, 40) : null, k = e ? e.aimK : 0;
    L.aim.set(P ? (0.022 + k * k * 0.075) * P.gain * (P.back ? 1.3 : 1) : 0, 1100 + k * 1900, 420 * Math.pow(2, k * 1.7), P ? 0.03 : 0.02);
    if (P) L.aim.pan.pan.setTargetAtTime(P.pan, t, 0.04);
  }

  // ── ambience events ──
  const A = AMB[L.ambKey.split(':')[0]];
  if (A && !G.paused){
    A.tick(dt);
    nextEvt -= dt;
    if (nextEvt <= 0){ A.event(); nextEvt = rand(A.every[0], A.every[1]); }
  }

  // ── low-health heartbeat (separate from the Jedi's stamina heartbeat, which is quicker and lighter) ──
  const hpFrac = player.hp / Math.max(1, maxHp());
  if (playing && hpFrac < 0.28 && player.hp > 0){
    heartT -= dt;
    if (heartT <= 0){
      heartT = 0.62 + hpFrac * 1.4;
      play({ type: 'sine', f: 58, f2: 38, g: 0.16, d: 0.14, pri: 2, jit: 0 });
      play({ type: 'sine', f: 52, f2: 36, at: 0.16, g: 0.11, d: 0.14, pri: 2, jit: 0 });
    }
  } else heartT = 0;

  // ── muffle: the pause menu, death, a beat after a hit, and when badly hurt ──
  let hz = 20000;
  if (G.paused || G.skillSelect) hz = 650;
  else if (G.mode === 'dead') hz = 900;
  else if (G.mode === 'play'){
    if (hpFrac < 0.28) hz = 2800 + hpFrac * 20000;
    if (G.slowmo < 0.6) hz = Math.min(hz, 3200);
    if (AE.hurtAt && t - AE.hurtAt < 0.22) hz = Math.min(hz, 1300);
    hz = Math.min(hz, innerHz());   // an internal Force power (Mend) pulls the whole world inward; the Force itself stays clear
  }
  hz = Math.round(hz / 100) * 100;
  if (hz !== lastMuffle){ setMuffle(hz, hz < 2000 ? 0.04 : 0.18); lastMuffle = hz; }
}
