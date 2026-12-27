// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MUSIC: the adaptive synthesized score.

import { shared, G, player, enemies, isGunner, bossUp } from '../state.js';
import { AE, hush, makeIR } from './engine.js';
import { S } from './sfx.js';
import { ORCH } from './orchestra.js';
import { BLADE_AUDIO } from './saber.js';
import { PALETTES, PLACES, THEMES, VILLAINS, TUNES, SNEAK, DISTRICTS, CUES, LAMENT, TENSE, FORMS, DUEL, villainOf, lamentOf } from '../data/score.js';

/* ---------- procedural MUSIC engine ----------
   An orchestral score written note by note as you play: string sections, horns and trumpets, a choir, timpani, taiko
   and cymbals. The instruments are recordings (orchestra.js); each has a synthesized stand-in here, built from
   oscillators and noise, that plays if the recordings haven't loaded. Each world has its own PALETTE (key, tempo, chord loop,
   melody, drum kit) and each hero has a THEME. Layers fade in with an INTENSITY the game state drives:

     menu / lull   strings + sub drone, a melody played softly
     combat        + low strings, the string ostinato, timpani on the downbeats, drums
     heavy combat  + galloping low strings, snare, hats, fills, horns on the melody
     boss          + brass stabs, trumpets over horns in octaves, a cymbal at the top of each phrase

   A melody runs in FORMS (data/score.js): the tune, its answer, a phrase with no tune at all. 32 bars before a repeat.

   SECTIONS swap the chord loop on a downbeat:
     main    the world's own progression and melody
     roam    nobody to fight: half a phrase on one instrument, then real silence (home: the same in a hub, on the hero's theme)
     stalk   foes about that haven't reached you: a low pulse
     duel    one blade against one: a solo cello, a held tremolo, one drum (DUEL), and nothing at all in the way of a lock
     hero    the hero's theme over a major progression: the title screen, the final push of a mission objective,
             a boss on its last legs
     tense   a dark loop with brass alarms and string tremolo: a mission objective going wrong
     villain a boss's own theme (VILLAINS) for its fight, until the hero's takes over
     film    a cutscene's bed: the hero's theme on a solo voice, no drums (filmFoe: the villain's, while a foe speaks)
     lament  the hero's theme in a minor key, slowed, once the hero falls
     tune:   a kind of moment with music of its own, in the place's key (TUNES): a chase, a walker, a bounty target, a
             pack of beasts, survival
     sneak   an infiltration nobody has noticed (SNEAK), tighter as the alarm meter fills
     trail   the clues of a bounty, before you have found them: the hunt's tune, a few notes at a time
     brink   badly hurt in a fight: the drums and brass fall away, and a cello has the hero's theme, in minor
     light   the hero's theme on a few plucked and blown instruments: the training grounds, and the title's own pages

   CUTSCENES steer it through MUSIC.scene* (called by game/cutscene.js): the bed, the dip under dialogue, a title's hit,
   a duel's riser into its first clash.

   Story missions steer the score with a CUE per objective (MUSIC.setCue, called by game/mission.js): see CUES.
   One-shot STINGS mark a boss rising, a wave starting, an area or objective cleared, an unlock, victory and death.

   THE EPIC LAYER rides on top of any boss fight (a final boss, the Herald, the Magistrate, a Warbringer; every mode,
   both sides of co-op): a low men's choir holding the root, a chanting choir and a taiko ensemble driving the bar,
   trombones swelling into each new phrase, and from phase II a full choir over the strings (from phase III sopranos
   doubling the melody too). It grows with the boss's phase and SWELLS at the big moments: MUSIC.bossBeat (driven to a
   knee: the fight drops out under a rising choir), MUSIC.bossPhase (he rises: a tutti hit on a fresh downbeat) and
   MUSIC.bossFinish (the fall: the score stops dead under a held major chord, the choir ringing out).
   Tuned to sit UNDER the SFX; the whole score rides the MUSIC volume slider and toggles with M (persisted). */

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const GRIT = (() => { const c = new Float32Array(256); for (let i = 0; i < 256; i++) c[i] = Math.tanh(3 * (i / 127.5 - 1)); return c; })();
const R = -1;   // a rest in a pattern (data/score.js)

// the boss up now: its villain (a final boss by its id, Darth Vexis and the Magistrate by kind, a co-op guest's puppet by look)
const bossVillain = (b) => b ? (b.fin && VILLAINS[b.fin.def.id] ? b.fin.def.id : b.kind === 'sith' ? 'vexis' : b.kind === 'mando' ? 'magistrate' : b.look ? villainOf(b.look) : null) : null;

// intensity per game state, before a cue raises or caps it
// (victory: the hero's theme stated in full after the fanfare; dead: the lament, after the death sting)
const BASE = { menu: 0.16, lull: 0.3, combat: 0.62, heavy: 0.84, boss: 1.0, stalk: 0.42, duel: 0.58, victory: 0.5, dead: 0.26 };
// a CUTSCENE holds the score down to its film bed: pads, a choir and the melody on a solo voice, no drums or ostinato.
// FILM is the bed's intensity, FILM_DIP the level while a line of dialogue is up (the music steps back under the words)
const FILM = 0.26, FILM_DIP = 0.72;
// the bed is a handful of quiet voices, and with the fight held it's most of what's heard: lifted like the menu's (×4.5,
// about +13 dB) into the compressor, so it never vanishes under the ambience (FILM_POST lifts it again after)
const FILM_LIFT = 4.5;
const LOUD_STATES = new Set(['victory', 'dead']);
// after a stinger (victory, death) the loop rests this long before its theme comes in from the top
const REST = { victory: 3.4, dead: 2.8 };
const FIGHTING = new Set(['lull', 'stalk', 'duel', 'combat', 'heavy', 'boss']);
// a foe this far off (metres) hasn't found you yet: a low pulse instead of the fight (state stalk), until one comes closer
const STALK = 26;
// the hero's own colour over any place's fight: the Mando's synth sequence and struck metal, the trooper's drill snare,
// the Jedi's choir under the strings
const HERO_KIT = { jedi: { choir: 0.6 }, mando: { pulse: 0.8, metal: true }, trooper: { drill: true } };
const DRILL = [1, 0, 0, 0.5, 0.8, 0, 0.5, 0, 1, 0, 0, 0.5, 0.8, 0.4, 0.5, 0.6];   // the snare's march, by step
const LEVEL = 0.15;   // the score's level on the music bus: the orchestra is denser than the old synth score, so it sits lower
// the title screen plays the theme softly (low intensity = few, quiet voices), which at LEVEL was all but silent
// (about -55 dBFS). It gets its own lift so the menu theme is clearly heard; gameplay levels are unchanged.
// MENU_LIFT raises it into the score's compressor; MENU_POST raises it again after the compressor (the master limiter
// still guards the peaks), since pushing it all through the compressor only squashed it. MENU_POST was 3.2 (about
// -15 dBFS RMS out of the speakers with every slider at 100%), which still read as quiet for a title screen that has to
// sell the mood. With the fuller title arrangement below and its harder compressor, LIFT 3 / POST 3 lands near
// -8.7 LUFS (POST 4 was a touch too much at -7). The soft ceiling after `post` (init) rounds peaks off under -1 dBFS.
const MENU_LIFT = 3, MENU_POST = 2.4;
// ...and it still wasn't something you FEEL: at the menu's old intensity (0.16) the title theme was a soft pad, a sub
// drone and a horn, with no bass line or drums. The title screen now plays the hero's theme at TITLE_I, the full
// orchestra (bass line, kick, timpani every bar, horns doubled by trumpets on the tune), with a low shelf of TITLE_SHELF dB
// under 120 Hz for weight. Only the title's own palette gets this: a pause or a menu over a world keeps BASE.menu.
const TITLE_I = 0.62, TITLE_SHELF = 6;
// in play the score was felt more than heard: GAME_POST lifts all of it after its compressor (about +6 dB), and the
// quiet moments with the fight held (a cutscene's bed, the victory statement, the lament) get FILM_POST on top, so they
// sit up near the menu theme's level. The master limiter still guards the peaks
const GAME_POST = 2, FILM_POST = 2.2, SCENE_POST = 1.4;   // (a cutscene's bed sits lower than the statements: people are talking)
// ...and it still sat about 21 dB under the title (Dec 2026, every slider at 100%: -30 LUFS in play, -9 on the title), the
// quiet moments worst of all. PLAY_LIFT raises play by how quiet the moment is (after the compressor, so it doesn't pump):
// [intensity, gain]. It aims for about -25 LUFS exploring, -21 in a fight, -17 against a boss (a step under where the new
// score first landed: a big fight's own sounds were quieter than its music, and the attack warnings were lost in it).
const PLAY_LIFT = [[0, 3.4], [0.3, 3.4], [0.62, 1.95], [0.84, 1.95], [1, 1.65]];
const liftAt = I => { for (let i = 1; i < PLAY_LIFT.length; i++){ const [a, x] = PLAY_LIFT[i - 1], [b, y] = PLAY_LIFT[i];
  if (I <= b) return x + (y - x) * Math.max(0, (I - a) / (b - a)); } return PLAY_LIFT[PLAY_LIFT.length - 1][1]; };
const HALL = 1.1;   // the hall's level against the dry orchestra

// the soft ceiling's curve (see init): linear up to K, then a tanh knee that never passes CEIL
const SOFT_CEIL = (() => { const n = 4096, K = 0.5, CEIL = 0.89, c = new Float32Array(n);
  for (let i = 0; i < n; i++){ const x = (i / (n - 1)) * 8 - 4, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= K ? a : K + (CEIL - K) * Math.tanh((a - K) / (CEIL - K))); }
  return c; })();

// the title's pages (each opens as a class on its own panel), for the light hand (see updateState)
const PAGES = '#overlay.mpage, #overlay.customizing, ' + ['howto', 'settings', 'saves', 'roadmap', 'storylog', 'files', 'profile', 'codex', 'forms', 'coop'].map(k => '#' + k + '.open').join(', ');

const PAGE = 0.36;   // ...and how far the title steps back under one (after its compressor, which would only pull it up again)

export const MUSIC = (function(){
  let bus=null, shelf=null, comp=null, post=null, delay=null, hall=null, timer=null, started=false;
  let nextTime=0, step=0, intensity=0, target=0.16, state='menu', prevState='';
  let pal = PALETTES.menu, want = 'menu', palName = 'menu';
  let section = 'hero', entered = false, heroKey = 'jedi', bpmMul = 1, dangerLv = 0;
  let cue = null, cueName = null;
  let phr = -1, cur = FORMS.fight[0], keyShift = 0, act = 0, coda = null;   // the phrase playing (FORMS), the survival run's key, the story's act, an ending
  let ship = 0;   // a scene's flight in on a ship lasts until then (shipIn)
  let engaged = false, fightT = 0, stungAt = -9, hitAt = -9, worn = 0;
  let tune = null, hunt = null, wild = false, hurt = 1, brink = false, brinkT = 0, desk = 0, deskWas = 0, deskT = 0, heat = 0, district = null;   // (what kind of moment it is: see barTop)
  let film = null, villain = null, restUntil = 0, dip = 1;   // film: the cutscene playing ({ foe, talk }), see scene*() below
  const drive = { urgency: 0, danger: false, focus: false };
  let enabled = (() => { try { return localStorage.getItem('sw_music') !== '0'; } catch(e){ return true; } })();
  const stepDur = () => 60 / (pal.bpm * bpmMul) / 4, barDur = () => stepDur() * 16;
  const nf = s => mtof(pal.root + keyShift + s);
  const AC = () => shared.AC;
  const liveCue = () => (cue && G.mission && FIGHTING.has(state)) ? cue : null;
  // a kind of moment with music of its own (TUNES), or none
  const tuneNow = C => C && C.tune ? C.tune : !FIGHTING.has(state) || state === 'boss' ? null : G.endless && state !== 'duel' ? 'stand'
    : G.zone && hunt === 'hunt' && state !== 'lull' ? 'hunt' : wild && (state === 'combat' || state === 'heavy') ? 'beasts' : null;

  /* ---------- instruments ---------- */
  function env(g, t, peak, a, dur){
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // attack, sustain, release: the bowed and blown voices hold their note instead of dying away
  function hold(g, t, peak, a, dur, rel){
    rel = Math.min(rel, dur * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // every note's last node goes to the bus (and the echo and the room, by `send`); once the note is over it's
  // disconnected, so finished voices drop out of the graph instead of waiting on garbage collection
  const done = [];
  function out(node, send, end){ node.connect(bus); let s = null;
    if (send){ s = AC().createGain(); s.gain.value = send; node.connect(s); s.connect(delay); s.connect(hall); }
    done.push({ node, s, end: end + 0.1 }); }
  function sweep(now){ let k = 0;
    for (const d of done){ if (d.end < now){ d.node.disconnect(); if (d.s) d.s.disconnect(); } else done[k++] = d; }
    done.length = k; }
  function osc(type, f, t, dur, det){ const o = AC().createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(t + dur + 0.05); return o; }
  function lp(f, q){ const F = AC().createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = f; if (q) F.Q.value = q; return F; }
  function vibrato(t, dur, depth, delay){ const v = osc('sine', 4.8 + Math.random() * 0.8, t, dur), vg = AC().createGain();
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + delay); vg.gain.linearRampToValueAtTime(depth, t + delay + 0.5);
    v.connect(vg); return vg; }

  // a plain voice (the flute, the sub drone, the death sting)
  function voice(t, freq, dur, o){ o = o || {};
    const s = osc(o.type || 'triangle', freq, t, dur, o.detune), g = AC().createGain();
    env(g, t, o.gain || 0.08, o.attack || 0.01, dur);
    let n = s; if (o.filter){ const F = lp(o.filter); s.connect(F); n = F; }
    if (o.vib) vibrato(t, dur, o.vib, 0.05).connect(s.detune);
    n.connect(g); out(g, o.send, t + dur);
  }
  // a string section: detuned saws swelling in and holding (thin: two saws, for a doubling). The detune spread is the
  // ensemble's shimmer; no vibrato, since modulating an oscillator's pitch costs Chrome a per-sample computation
  function strings(t, f, dur, gain, bright, thin){
    if (ORCH.ready) return ORCH.note('str', t, f, dur, gain * (thin ? 0.7 : 1), { a: Math.min(0.25, dur * 0.2), rel: 0.5, lp: 900 + bright * 1.5 });
    const F = lp(bright, 0.5), g = AC().createGain(); hold(g, t, gain * (thin ? 0.8 : 0.6), Math.min(0.7, dur * 0.3), dur, 0.6);
    for (const det of thin ? [-8, 8] : [-11, 1, 12]) osc('sawtooth', f, t, dur, det).connect(F);
    F.connect(g); out(g, 0.55, t + dur);
  }
  // spiccato: a short bowed stroke, the ostinato's voice (low = the cellos, darker and drier)
  function spic(t, f, dur, gain, low){
    if (ORCH.ready) return ORCH.note('spic', t, f, dur, gain, { det: Math.random() * 8 - 4 });
    const F = lp(low ? 1800 : 3600, 1), g = AC().createGain(); env(g, t, gain, 0.006, Math.max(0.12, dur));
    F.frequency.setValueAtTime(low ? 1800 : 3600, t); F.frequency.exponentialRampToValueAtTime(low ? 500 : 1200, t + 0.15);
    osc('sawtooth', f, t, dur, -6).connect(F); osc('sawtooth', f, t, dur, 6).connect(F);
    F.connect(g); out(g, low ? 0.2 : 0.35, t + Math.max(0.12, dur));
  }
  // a choir: saws with vibrato, mixed, through three vowel formants ("ah" unless told otherwise). atk: the swell's
  // length (a long one is a crescendo); lite: two voices and no vibrato, for the short chanted syllables
  const VOWEL = { ah: [[730, 6, 1], [1090, 7, 0.55], [2440, 8, 0.2]], oh: [[500, 6, 1], [820, 7, 0.5], [2400, 8, 0.12]],
                  oo: [[320, 6, 1], [800, 7, 0.3], [2250, 8, 0.08]], eh: [[560, 6, 1], [1700, 7, 0.45], [2500, 8, 0.18]] };
  function choir(t, f, dur, gain, vowel, atk, lite){
    if (ORCH.ready) return ORCH.note(vowel === 'oo' || vowel === 'oh' ? 'ooh' : 'aah', t, f, dur, gain, { a: atk || Math.min(0.3, dur * 0.25), rel: lite ? 0.12 : 0.5 });
    const g = AC().createGain(), mix = AC().createGain(); hold(g, t, gain * 1.7, atk || Math.min(0.6, dur * 0.35), dur, lite ? Math.min(0.15, dur * 0.4) : 0.6);
    const vg = lite ? null : vibrato(t, dur, 14, 0);
    for (const det of lite ? [-7, 7] : [-9, 0, 9]){ const o = osc('sawtooth', f, t, dur, det); if (vg) vg.connect(o.detune); o.connect(mix); }
    for (const [ff, q, k] of VOWEL[vowel || 'ah']){
      const B = AC().createBiquadFilter(); B.type = 'bandpass'; B.frequency.value = ff; B.Q.value = q;
      const kg = AC().createGain(); kg.gain.value = k; mix.connect(B); B.connect(kg); kg.connect(g); }
    out(g, 0.6, t + dur);
  }
  // a plucked string (the harp, the Jedha oud): bright attack that closes down fast
  // (kind: harp, oud or pizz; Jedha's is the oud unless told otherwise)
  function pluck(t, f, dur, gain, kind){
    if (ORCH.ready) return ORCH.note(kind || (pal.kit === 'frame' ? 'oud' : 'harp'), t, f, dur, gain);
    const F = lp(4200, 2), g = AC().createGain(); env(g, t, gain, 0.004, Math.max(0.25, dur));
    F.frequency.setValueAtTime(4200, t); F.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    osc('sawtooth', f, t, dur).connect(F); osc('triangle', f * 2, t, dur, 4).connect(F);
    F.connect(g); out(g, 0.45, t + Math.max(0.25, dur));
  }
  // a French horn section: warm, the filter blooms on the attack
  function horn(t, f, dur, gain, bright){ bright = bright || 1;
    if (ORCH.ready) return ORCH.note('horn', t, f, dur, gain, { a: 0.03, rel: 0.2, lp: bright < 1 ? 1400 : 0 });
    const F = lp(380 * bright, 0.8), g = AC().createGain(); hold(g, t, gain, 0.07, dur, 0.18);
    F.frequency.setValueAtTime(380 * bright, t); F.frequency.linearRampToValueAtTime(1500 * bright, t + 0.1); F.frequency.exponentialRampToValueAtTime(1000 * bright, t + 0.5);
    osc('sawtooth', f, t, dur, -5).connect(F); osc('sawtooth', f, t, dur, 6).connect(F); osc('triangle', f, t, dur).connect(F);
    F.connect(g); out(g, 0.5, t + dur);
  }
  // trumpets: brighter and quicker than the horns, the filter snaps open on the attack
  // (no pitch scoop: see strings; and every filter sweep ends, since a filter whose cutoff is still moving is
  // recomputed every sample)
  function trumpet(t, f, dur, gain){
    if (ORCH.ready) return ORCH.note('tpt', t, f, dur, gain, { rel: 0.14 });
    const F = lp(900, 1.2), g = AC().createGain(); hold(g, t, gain, 0.025, dur, 0.12);
    F.frequency.setValueAtTime(900, t); F.frequency.linearRampToValueAtTime(4600, t + 0.04); F.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
    osc('sawtooth', f, t, dur, -4).connect(F); osc('sawtooth', f, t, dur, 5).connect(F);
    F.connect(g); out(g, 0.4, t + dur);
  }
  // low brass: trombones and tuba, blared and driven (the stabs)
  function lowBrass(t, f, dur, gain){
    if (ORCH.ready) return ORCH.note('tbn', t, f, dur * 0.8, gain, { rel: 0.2 });
    const F = lp(250, 1.4), pre = AC().createGain(), w = AC().createWaveShaper(), g = AC().createGain();
    pre.gain.value = 0.35; w.curve = GRIT; env(g, t, gain, 0.03, dur);
    F.frequency.setValueAtTime(250, t); F.frequency.exponentialRampToValueAtTime(1800, t + 0.05); F.frequency.exponentialRampToValueAtTime(700, t + 0.35);
    osc('sawtooth', f, t, dur, -6).connect(F); osc('sawtooth', f, t, dur, 6).connect(F); osc('square', f / 2, t, dur).connect(F);
    F.connect(pre); pre.connect(w); w.connect(g); out(g, 0.35, t + dur);
  }
  // trombones swelling from nothing into the next downbeat: the filter and the level climb together, then cut off
  function brassSwell(t, f, dur, gain){
    if (ORCH.ready) return ORCH.note('tbn', t, f, dur, gain, { swell: true });
    const F = lp(200, 1.2), pre = AC().createGain(), w = AC().createWaveShaper(), g = AC().createGain();
    pre.gain.value = 0.4; w.curve = GRIT;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.96); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    F.frequency.setValueAtTime(200, t); F.frequency.exponentialRampToValueAtTime(2400, t + dur);
    osc('sawtooth', f, t, dur, -7).connect(F); osc('sawtooth', f, t, dur, 7).connect(F); osc('square', f / 2, t, dur).connect(F);
    F.connect(pre); pre.connect(w); w.connect(g); out(g, 0.4, t + dur);
  }
  function bassNote(t, f, dur, gain, grit){
    if (ORCH.ready && !grit) ORCH.note('spic', t, f, dur, gain * 0.7, { lp: 1600 + intensity * 2600 });   // the basses' bows over the synth's weight
    if (ORCH.ready) gain *= grit ? 0.6 : 0.35;
    const F = lp(260 + intensity * 600, 3), g = AC().createGain(); env(g, t, gain, 0.005, dur);
    osc('sawtooth', f, t, dur).connect(F); osc('sine', f, t, dur).connect(g);
    let n = F;
    if (grit){ const w = AC().createWaveShaper(); w.curve = GRIT; F.connect(w); n = w; }
    n.connect(g); out(g, 0, t + dur);
  }
  const INSTR = { flute: (t, f, d, g) => ORCH.ready ? ORCH.note('flute', t, f, d, g, { a: 0.04, rel: 0.2 }) : voice(t, f, d, { type: 'triangle', gain: g, attack: 0.05, filter: 2600, send: 0.6, vib: 14 }),
                  pluck, horn: (t, f, d, g) => horn(t, f / 2, d, g * 0.8), choir: (t, f, d, g) => choir(t, f, d, g * 0.9),
                  rec: (t, f, d, g) => ORCH.ready ? ORCH.note('rec', t, f / 2, d, g * 1.2, { a: 0.05, rel: 0.3 }) : INSTR.flute(t, f / 2, d, g),
                  reed: (t, f, d, g) => ORCH.ready ? ORCH.note('reed', t, f, d, g, { a: 0.04, rel: 0.25 }) : INSTR.flute(t, f, d, g),
                  bugle: (t, f, d, g) => ORCH.ready ? ORCH.note('tpt', t, f, d, g * 0.4, { a: 0.02, rel: 0.2, lp: 2600 }) : horn(t, f / 2, d, g * 0.8),
                  lowhorn: (t, f, d, g) => horn(t, f / 2, d, g * 0.9, 0.7),
                  monks: (t, f, d, g) => { choir(t, f / 2, d, g * 0.8, 'oh'); choir(t, f / 4, d, g * 0.5, 'oo'); },
                  cello: (t, f, d, g) => ORCH.ready ? ORCH.note('cello', t, f / 2, d, g, { a: 0.05, rel: 0.25 }) : strings(t, f / 2, d, g * 0.9, 1100, true) };
  // a villain's melody once the fight is loud (VILLAINS.big)
  const BIG = { crypt: (t, f, d) => { choir(t, f / 2, d, 0.03, 'oh'); choir(t, f, d, 0.016); lowBrass(t, f / 4, d * 0.9, 0.018); },
                howl: (t, f, d) => { brassSwell(t, f / 2, d, 0.034); horn(t, f / 2, d, 0.026, 1.4); },
                 sith: (t, f, d) => { choir(t, f, d, 0.026); lowBrass(t, f / 2, d * 0.9, 0.016); },
                forge: (t, f, d) => { lowBrass(t, f / 2, d * 0.9, 0.02); horn(t, f / 2, d * 0.94, 0.022); },
                drill: (t, f, d) => { horn(t, f / 2, d * 0.94, 0.024); trumpet(t, f, d * 0.85, 0.016); },
                brass: (t, f, d) => { horn(t, f / 2, d * 0.94, 0.026); spic(t, f / 2, d * 0.5, 0.02, true); } };

  /* ---------- percussion ---------- */
  function noiseHit(t, amp, type, f, q, dur){
    const s = AC().createBufferSource(); s.buffer = AE.noise.white;
    const F = AC().createBiquadFilter(); F.type = type; F.frequency.value = f; if (q) F.Q.value = q;
    const g = AC().createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(F); F.connect(g); out(g, 0.12, t + dur); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function kick(t, amp, f0, f1, dur){ const o = AC().createOscillator(), g = AC().createGain();
    o.frequency.setValueAtTime(f0 || 132, t); o.frequency.exponentialRampToValueAtTime(f1 || 45, t + 0.12);
    g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.2));
    o.connect(g); out(g, 0, t + (dur || 0.2)); o.start(t); o.stop(t + (dur || 0.2) + 0.02); }
  function taiko(t, amp){ if (ORCH.ready) return ORCH.note('taiko', t, 65.4, 1, amp); kick(t, amp, 110, 48, 0.45); noiseHit(t, amp * 0.35, 'lowpass', 420, 0, 0.22); }
  // the war drum: one enormous low hit, felt more than heard
  function boom(t, amp){ if (ORCH.ready) ORCH.note('gran', t, 65.4, 2, amp); if (ORCH.ready) amp *= 0.5; kick(t, amp, 74, 30, 1.1); noiseHit(t, amp * 0.3, 'lowpass', 260, 0, 0.35); }
  function frame(t, amp){ if (ORCH.ready) return ORCH.note('taiko', t, 146, 0.5, amp * 0.7); kick(t, amp * 0.6, 200, 95, 0.16); noiseHit(t, amp * 0.25, 'bandpass', 900, 1.2, 0.08); }
  // a tuned timpani: the pitch settles onto the note, an inharmonic overtone on top, a felt-mallet thud
  function timpani(t, f, amp){
    if (ORCH.ready) return ORCH.note('timp', t, f, 1.5, amp);
    const o = AC().createOscillator(), o2 = AC().createOscillator(), g = AC().createGain(), g2 = AC().createGain();
    o.frequency.setValueAtTime(f * 1.05, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    o2.type = 'triangle'; o2.frequency.value = f * 1.51;
    g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); o2.connect(g2); g2.connect(g); out(g, 0.3, t + 1.55);
    o.start(t); o2.start(t); o.stop(t + 1.55); o2.stop(t + 0.5);
    noiseHit(t, amp * 0.4, 'lowpass', 350, 0, 0.1);
  }
  function timpRoll(t, f, dur, amp){ const n = Math.max(4, Math.round(dur / 0.055)); for (let i = 0; i < n; i++) timpani(t + i * dur / n, f, amp * (0.25 + 0.75 * i / n)); }
  function crash(t, amp){
    if (ORCH.ready) return ORCH.note('crash', t, 138.6, 2.6, amp);
    const s = AC().createBufferSource(); s.buffer = AE.noise.white;
    const F = AC().createBiquadFilter(); F.type = 'highpass'; F.frequency.value = 3500;
    const g = AC().createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    s.connect(F); F.connect(g); out(g, 0.5, t + 2.5); s.start(t, Math.random()); s.stop(t + 2.5);
  }
  function metal(t, amp, f){ const o = AC().createOscillator(), m = AC().createOscillator(), mg = AC().createGain(), g = AC().createGain();
    o.frequency.value = f; m.frequency.value = f * 1.53; mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.8);
    m.connect(mg); mg.connect(o.frequency); env(g, t, amp, 0.002, 0.9); o.connect(g); out(g, 0.5, t + 1); o.start(t); m.start(t); o.stop(t + 1); m.stop(t + 1); }
  function swell(t, amp, dur){ // a cymbal/gong swell into a hit
    const s = AC().createBufferSource(); s.buffer = AE.noise.white;
    const F = AC().createBiquadFilter(); F.type = 'highpass'; F.frequency.value = 5000;
    const g = AC().createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    s.connect(F); F.connect(g); out(g, 0.4, t + dur + 0.7); s.start(t); s.stop(t + dur + 0.7); }
  // a rising band of noise over a bar (the slicing tension)
  function riser(t, dur, amp){
    const s = AC().createBufferSource(); s.buffer = AE.noise.white;
    const F = AC().createBiquadFilter(); F.type = 'bandpass'; F.Q.value = 4;
    F.frequency.setValueAtTime(400, t); F.frequency.exponentialRampToValueAtTime(3200, t + dur);
    const g = AC().createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + dur * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(F); F.connect(g); out(g, 0.4, t + dur); s.start(t, Math.random()); s.stop(t + dur + 0.05); }

  function drum(kind, t, I){
    const K = pal.kit;
    if (kind === 'kick'){
      if (K === 'taiko' || K === 'toll' || K === 'war') taiko(t, 0.42 + I * 0.4);
      else if (K === 'frame') frame(t, 0.5 + I * 0.4);
      else kick(t, 0.4 + I * 0.4);
    } else if (kind === 'snare'){
      if (K === 'taiko' && I > 0.85) metal(t, 0.035, 820);                 // the forge's anvil on the backbeat
      if (K === 'toll') noiseHit(t, 0.2, 'bandpass', 1400, 0.6, 0.35);      // a big, roomy half-time crack
      else if (ORCH.ready) ORCH.note('snare', t, 73.4, 0.4, K === 'war' ? 0.17 : 0.11);
      else if (K === 'war'){ noiseHit(t, 0.17, 'bandpass', 2400, 0.9, 0.12); kick(t, 0.12, 240, 160, 0.06); }   // a tight military snare
      else noiseHit(t, 0.16, 'bandpass', K === 'frame' ? 1100 : 1800, 0.7, 0.16);
    } else if (kind === 'hat'){
      if (ORCH.ready) return ORCH.note('shake', t, 466, 0.2, 0.05 + (I - 0.75) * 0.2);
      noiseHit(t, (K === 'frame' ? 0.05 : 0.08) + (I - 0.75) * 0.3, 'highpass', K === 'frame' ? 5000 : 7000, 0, K === 'frame' ? 0.07 : 0.05);
    }
  }

  /* ---------- the string ostinatos (see CUES.ost) ---------- */
  const DRIVE = [0,12,7,12, 0,12,7,12, 0,12,7,12, 0,12,10,12];
  function ostinato(kind, t, P, inBar, I, sd, under){
    if (I < 0.3) return;
    const low = nf(P.bass + 12);
    if (kind === 'arp'){
      const ai = pal.arp[inBar];
      if (I < 0.34 || ai === R) return;
      const tone = ai === 3 ? P.chord[0] + 12 : P.chord[ai];
      if (pal.arpv || pal.calm === 'pluck') pluck(t, nf(tone + 12), sd * 1.5, 0.018 + I * 0.03, pal.arpv);
      else spic(t, nf(tone + 12), sd * 1.3, 0.016 + I * 0.026);
    } else if (kind === 'gallop'){   // 3-3-2: accents on 1, the "and" of 2 and 4 of every half bar
      const acc = inBar % 8 === 0 || inBar % 8 === 3 || inBar % 8 === 6;
      if (acc) spic(t, low, sd * 1.6, 0.03 + I * 0.03, true);
      if (under) return;   // under the world's arpeggio: just the accents
      if (!acc && I > 0.7) spic(t, low, sd * 0.8, 0.01 + I * 0.01, true);
      if (acc && I > 0.6) spic(t, low * 2, sd * 1.2, 0.012 + I * 0.01);
    } else if (kind === 'drive'){
      spic(t, nf(P.bass + 12 + DRIVE[inBar]), sd * 0.9, (inBar % 4 === 0 ? 0.03 : 0.018) + I * 0.015, true);
    } else if (kind === 'march'){   // both feet of something enormous, and the ground settling after each
      if (inBar % 8 === 0){ spic(t, low, sd * 3, 0.05 + I * 0.03, true); spic(t, low / 2, sd * 3, 0.04 + I * 0.03, true); }
      else if (I > 0.55 && inBar % 8 > 4) spic(t, low, sd, 0.012 + (inBar % 8 - 4) * 0.006, true);
    } else if (kind === 'tick'){
      if (inBar % (drive.focus ? 2 : 4) === 0) pluck(t, nf(P.chord[2] + 24), sd, inBar % 4 === 0 ? 0.028 : 0.016, 'pizz');
      if (I > 0.5 && inBar % 4 === 2) spic(t, low, sd, 0.02, true);
    }
  }

  /* ---------- the epic layer (boss fights) ----------
     EP.lv eases toward the boss's tier (TIER, by phase; a Warbringer fights at phase I) plus EP.surge, which a phase
     turn or a fall kicks to 1 and which dies away over a couple of bars. Each part comes in at its own level. */
  const TIER = [0, 0.5, 0.75, 1];
  const EP = { lv: 0, surge: 0, phase: 0, who: null, warb: null, done: null };
  // the chant: a choir stamping out the bar in syllables (accented steps get the root and fifth, the rest the root),
  // and the taiko ensemble under it. Original rhythms, one per four-bar phrase position
  const CHANT = [ [[0, 'ah', 1], [3, 'oh', 0], [6, 'ah', 1], [8, 'eh', 0], [10, 'oh', 0], [12, 'ah', 1]],
                  [[0, 'oh', 1], [2, 'oh', 0], [4, 'ah', 1], [8, 'oh', 1], [11, 'eh', 0], [14, 'ah', 0]] ];
  const TAIKO = [0, 3, 6, 8, 11, 14], TAIKO_SOFT = [2, 7, 10, 13, 15];
  function epicStep(t, P, bar, inBar, ls, sd, M){
    const E = Math.min(1, EP.lv), I = intensity;
    if (E < 0.05 || I < 0.45) return;
    const root = P.chord[0];
    if (inBar === 0){
      const bd = barDur() * 1.04;
      // the low men's choir: the bar's root and its fifth, an octave and a half under the strings, on "oh"
      soon(() => { choir(t, nf(P.bass + 12), bd, 0.01 + E * 0.012, 'oh'); choir(t, nf(P.bass + 19), bd, 0.007 + E * 0.009, 'oh'); });
      // phase II on: the full choir on the chord, an octave up, "ah" (it builds over the bar)
      if (EP.phase >= 2) for (const c of P.chord) soon(() => choir(t, nf(c + 12), bd, 0.006 + E * 0.008, 'ah', bd * 0.5));
      if (bar === 0 || bar === 2) boom(t, 0.25 + E * 0.25);
    }
    // the chant, the taiko ensemble under it (from phase II the soft strokes between)
    if (E > 0.45){
      for (const [s, v, acc] of CHANT[bar & 1]){ if (s !== inBar) continue;
        soon(() => { choir(t, nf(root), sd * (acc ? 1.8 : 1.3), (acc ? 0.014 : 0.009) + E * 0.006, v, 0.02, true);
                     if (acc) choir(t, nf(root + 7), sd * 1.8, 0.009 + E * 0.005, v, 0.02, true); }); }
      if (TAIKO.includes(inBar)) taiko(t, (inBar === 0 || inBar === 8 ? 0.3 : 0.18) + E * 0.16);
      else if (EP.phase >= 2 && TAIKO_SOFT.includes(inBar)) taiko(t, 0.08 + E * 0.05);
    }
    // the last bar of each phrase: the trombones swell into the downbeat, a cymbal swell with them
    if (bar === 3 && inBar === 8 && E > 0.55){ const d = sd * 8;
      soon(() => { brassSwell(t, nf(M.prog[0].bass + 12), d, 0.026 + E * 0.016); brassSwell(t, nf(M.prog[0].bass + 19), d, 0.016 + E * 0.012); });
      swell(t, 0.04 + E * 0.03, d); }
  }
  // a tutti hit on a downbeat: the whole orchestra and choir at once (a phase turning; `minor` for the villain)
  function tutti(t, k, minor){
    boom(t, 0.5 * k); taiko(t, 0.5 * k); crash(t, 0.14 * k); timpani(t, nf(12), 0.4 * k);
    for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 1.8, 0.04 * k);
    for (const c of minor ? [12, 15, 19, 24] : [12, 16, 19, 24]) soon(() => choir(t, nf(c + 12), 2.6, 0.02 * k, 'ah', 0.06));
    voice(t, nf(-12), 2.2, { type: 'sine', gain: 0.12 * k, attack: 0.02, filter: 300 });
  }
  // the phase the boss up now is in (a final boss's own count, the Herald's; a co-op guest's puppet: the phase it was
  // adopted in, and from then on the host's word, MUSIC.bossPhase from boss/finale.js finaleNet)
  const phaseOf = (b) => b.fin ? b.fin.phase : b.finPhase || (b.warbringer ? 1 : b.phase || 1);
  // once a frame (updateState): a new boss, his phase turning, his fall (any boss, either side of co-op)
  function watchBoss(){
    const b = bossUp() || (shared.boss && shared.boss.state === 'dying' ? shared.boss : null);
    let warb = null; if (!b) for (const e of enemies){ if (e.warbringer && !e.dead && !e.converted){ warb = e; break; } }
    const who = b || warb;
    if (who && who !== EP.who){ EP.who = who; EP.phase = phaseOf(who); EP.done = null; EP.turn = 0; }
    if (EP.who && EP.done !== EP.who){
      const w = EP.who, fell = w.state === 'dying' || (w.warbringer && w.dead && !w.converted);
      if (fell) M.bossFinish(w.warbringer ? 0.75 : 1);
      else if (w === who && phaseOf(w) > EP.phase){
        // (one whose phase turns with no beat of its own to lead into it, boss/boss.js: a breath first, then he roars)
        const t = AC().currentTime;
        if (w.fin || w.finPhase || w.warbringer) M.bossPhase(phaseOf(w));
        else if (!EP.turn){ EP.turn = t + 0.45; hush(0.6, 0.07, true); }
        else if (t >= EP.turn){ EP.turn = 0; S.roar(w.group.position, false, w); M.bossPhase(phaseOf(w)); }
      }
    }
    if (!who) EP.who = null;   // fallen, or gone without a fall (a reset, a dropped boss)
  }

  /* ---------- the sequencer ---------- */
  // palette, section, tempo and hero only ever change on a downbeat
  // keyed on `want`, not the playing palette: leaving the menu drops the lift at once, so a run's first stings
  // never play at the title screen's level while the menu's last bar finishes
  // a tune's own weight in the mix (TUNES.vol; survival's grows with the wave)
  const mixOf = () => film || want === 'menu' ? 1 : section === 'light' && state === 'combat' ? 1.3
    : !tune || section === 'trail' ? 1 : tune === 'stand' ? 0.68 + Math.min(0.34, (G.endlessWave || 1) * 0.017) : TUNES[tune].vol || 1;
  const level = () => enabled ? LEVEL * mixOf() * (want === 'menu' ? MENU_LIFT : 1) * (film ? FILM_LIFT : 1) * dip : 0.0001;
  const postLevel = () => !enabled ? 0.0001 : want === 'menu' ? MENU_POST * (desk > 2 ? PAGE : 1) : GAME_POST * (film ? SCENE_POST : LOUD_STATES.has(state) ? FILM_POST : liftAt(intensity));
  const shelfDb = () => want === 'menu' ? TITLE_SHELF : 0;
  function setLevel(tc){ const t = AC().currentTime; bus.gain.setTargetAtTime(level(), t, tc); post.gain.setTargetAtTime(postLevel(), t, tc);
    shelf.gain.setTargetAtTime(shelfDb(), t, tc); compFor(t, tc); }
  // the title's full orchestra is all transients (kick, timpani, crash): it gets a harder compressor so it can sit loud
  // without its hits slamming the ceiling; in play the score keeps its gentle one
  function compFor(t, tc){ const T = want === 'menu', set = (p, v) => tc ? p.setTargetAtTime(v, t, tc) : (p.value = v);
    set(comp.threshold, T ? -28 : -15); set(comp.ratio, T ? 10 : 4); set(comp.knee, T ? 8 : 30);
    set(comp.attack, T ? 0.004 : 0.003); set(comp.release, T ? 0.3 : 0.25); }
  function barTop(){
    if (want !== 'menu' || desk !== deskWas){ setLevel(1.2); deskWas = desk; }   // the lift follows the intensity (liftAt)
    if (want !== palName){ palName = want; pal = PALETTES[want] || PALETTES.menu; step = 0; }
    const hk = G.hero === 'trooper' ? 'trooper' : isGunner() ? 'mando' : 'jedi';
    if (hk !== heroKey){ heroKey = hk; if (section === 'hero') step = 0; }   // a new hero picked: their theme from the top
    const C = liveCue(), b = bossUp();
    const tn = tuneNow(C);
    villain = state === 'boss' ? bossVillain(b) : null;
    if (step % 64 === 0) keyShift = G.mode === 'play' && G.endless ? (Math.floor((G.endlessWave || 1) / 5) * 2) % 7 : 0;   // survival climbs a tone every fifth wave
    const lift = palName === 'menu' || state === 'victory' || (state === 'duel' && worn > 0.75) || (C ? C.lift != null && drive.urgency >= C.lift
      : !!(b && b.hp > 0 && b.hp < b.maxHp * 0.35 && state === 'boss'));   // a boss on its last legs
    const tense = C && C.tune !== 'run' && palName !== 'menu' && (dangerLv > 0.5 || (section === 'tense' && dangerLv > 0.2));
    // a cutscene: the villain's theme while a foe has the floor, the hero's otherwise. Death: the lament. A boss fight
    // plays its villain's theme until the hero's takes over (lift)
    const sec = film ? (film.talk === 'foe' ? 'filmFoe' : 'film') : state === 'dead' ? 'lament'
      : coda ? 'coda' : desk > 2 && palName === 'menu' ? 'light' : tense ? 'tense' : C && cueName === 'sneak' && state !== 'boss' ? 'sneak' : lift ? 'hero' : villain ? 'villain' : brink && !G.training && (state === 'combat' || state === 'heavy') && !(C && C.tune) ? 'brink' : tn ? 'tune:' + tn : state === 'duel' ? 'duel'
      : G.training && FIGHTING.has(state) && state !== 'boss' ? 'light' : G.zone && hunt === 'trail' && (state === 'lull' || state === 'stalk') ? 'trail' : state === 'stalk' ? 'stalk'
      : state === 'lull' && (!C || cueName === 'calm') ? (pal.home ? 'home' : 'roam') : pal.home ? 'hero' : 'main';   // (a hub has no fight tune: a bout in one plays the hero's)
    // a tune lays its own rhythm, drums and voices over the place's, and keeps the place's key
    const nt = sec === 'trail' ? 'hunt' : sec.startsWith('tune:') ? sec.slice(5) : null;
    if (nt !== tune || pal.of !== palName){ tune = nt; const P = PALETTES[palName] || PALETTES.menu, T = tune && TUNES[tune]; pal = T ? { ...P, home: null, pulse: 0, arpv: undefined, ...T, root: P.root, of: palName } : { ...P, of: palName }; }
    if (sec !== section){ section = sec; step = 0; phr = -1; entered = !film && !QUIET.has(sec) && sec !== 'light' && sec !== 'brink'; }
    bpmMul = film ? 0.9 : section === 'lament' ? 0.72 : section === 'duel' ? 0.94 : section === 'brink' ? 0.86 : section === 'roam' ? 0.88 : section === 'trail' ? 0.85 : section === 'light' ? (palName === 'menu' ? 0.9 : Math.min(1, 104 / pal.bpm)) : section === 'sneak' ? 84 / pal.bpm : C ? (C.bpm || 1) * (section === 'tense' && C.dangerBpm ? C.dangerBpm : 1) : 1;
  }
  const QUIET = new Set(['roam', 'home', 'stalk', 'trail', 'sneak']);
  // the next four-bar phrase of the section's form
  function nextPhrase(){
    const F = section === 'main' ? FORMS.fight : section === 'hero' || section === 'coda' ? (palName === 'menu' ? FORMS.title : FORMS.hero)
      : FORMS[section] || (section === 'filmFoe' ? FORMS.film : section === 'brink' ? FORMS.last : tune ? FORMS.fight : FORMS.villain);
    phr++; cur = F[phr % F.length];
    // act I: the hero's theme is only ever its first line, on its own (the title and the ending have it all)
    if (grown() < 2 && (section === 'hero' || section === 'film') && palName !== 'menu') cur = FORMS.film[0];
  }
  // how much of the hero's theme the story has earned: 1 alone, 2 with its answer and the trumpets, 3 the full orchestra and
  // choir. Outside a campaign it's all there
  const grown = () => G.chapter >= 0 && G.mode === 'play' && !coda ? Math.max(1, Math.min(3, act || 1)) : 3;

  // nobody to fight: half a phrase on one instrument over a held fifth, then nothing. The rests are the point: they let the
  // place's own air be heard, and a tune you can't predict doesn't wear out
  function quietStep(t, ls, bar, inBar, sd){
    const home = section === 'home', T = home ? THEMES[pal.home] || THEMES[heroKey] : pal, S = cur.part === 'b' && T.b ? T.b : T;
    if (cur.part === 's'){ if (ls === 0 && phr % 2) strings(t, nf(-0), barDur() * 1.6, 0.011, 500); return; }
    const off = (cur.half - 1) * 32, P = S.prog[(off / 16 + bar) % 4];
    if (bar > 1){ return; }
    if (inBar === 0){
      if (home) for (const c of P.chord) strings(t, nf(c), barDur() * 1.1, 0.013, 900);
      strings(t, nf(P.bass), barDur() * 1.1, home ? 0.014 : 0.018, 600);
      if (!home) strings(t, nf(P.bass + 7), barDur() * 1.1, 0.008, 700);
      voice(t, nf(P.bass - 12), barDur() * 1.1, { type: 'sine', gain: 0.03, attack: 0.5, filter: 300 });
    }
    const ai = pal.arp[inBar];
    if (ai !== R && (home || inBar % 4 === 0) && (home || Math.random() < 0.6)) pluck(t, nf((ai === 3 ? P.chord[0] + 12 : P.chord[ai]) + 12), sd * 2, 0.022, pal.arpv || (pal.kit === 'frame' ? 'oud' : 'harp'));
    const v = (home && pal.calmv && pal.calmv[cur.v || 0]) || (G.zone && section === 'roam' && (DISTRICTS[G.zone] || {})[district]) || pal.calm;
    if (section === 'trail' && inBar % 8 === 0) spic(t, nf(12), sd * 1.5, 0.03, true);   // (somebody is out there: a slow step under it)
    for (const L of S.lead) if (L[0] - off === ls) (INSTR[v] || INSTR.flute)(t, nf(L[1]), sd * L[2] * 1.04, home ? 0.032 : 0.045);
  }
  // on the way in by ship: short low strings in eighths and a drum on the beat, on the root, so the hero's theme can ride over it
  function flight(t, inBar, sd){
    if (inBar % 2 === 0) spic(t, nf(inBar % 8 === 6 ? 19 : 12), sd * 1.4, inBar % 4 ? 0.013 : 0.02, true);
    if (inBar === 0 || inBar === 6 || inBar === 8) taiko(t, inBar ? 0.16 : 0.25);
    if (inBar === 0) for (const c of [24, 31]) horn(t, nf(c), sd * 12, 0.009);
  }
  /* SNEAKING (SNEAK). heat is the alarm meter, eased: at rest a clock and a held note; seen from the corner of an eye, a
     bowed pulse and a tremble a half step wide; nearly caught, the clock doubles, a drum like a heartbeat, a riser each bar */
  function sneakStep(t, ls, bar, inBar, sd){
    heat += (drive.urgency - heat) * 0.12;
    const h = heat, bs = SNEAK.bass[bar], ck = SNEAK.clock[bar >> 1];
    if (inBar === 0){
      strings(t, nf(bs), barDur() * 1.05, 0.02, 420); voice(t, nf(bs - 12), barDur() * 1.05, { type: 'sine', gain: 0.045, attack: 0.5, filter: 260 });
      if (bar % 2 === 0) strings(t, nf(31), barDur() * 2, 0.006 + h * 0.006, 1500, true);
      if (h > 0.12){ trem(t, nf(36), barDur(), 0.007 + h * 0.016); trem(t, nf(37), barDur(), 0.005 + h * 0.014); }
      if (h > 0.7) riser(t, barDur() * 0.96, 0.03 + h * 0.03);
    }
    const every = h > 0.5 ? 2 : 4;
    if (inBar % every === 0) pluck(t, nf(ck[(inBar / every) & 1]), sd, (inBar % 8 === 0 ? 0.04 : 0.024) + h * 0.012, 'pizz');
    if (h > 0.12 && inBar % 2 === 0) spic(t, nf(bs + 12 + (inBar === 14 ? 1 : 0)), sd * 1.1, 0.014 + h * 0.03, true);
    if (h > 0.45 && (inBar === 0 || inBar === 3)) taiko(t, (inBar ? 0.2 : 0.34) * (0.6 + h * 0.6));
    if (h < 0.5) for (const L of SNEAK.leads[phr % SNEAK.leads.length]) if (L[0] === ls) INSTR.reed(t, nf(L[1]), sd * L[2] * 1.05, 0.036);
  }
  /* THE LIGHT HAND: the hero's theme on a harp or plucked strings and one woodwind, a phrase of tune and a phrase without.
     The training grounds (a brushed snare and a walking bass come in with somebody to practise on), and the title's pages,
     where you read and dress a hero rather than set out */
  const LIGHT_ARP = [0, R, 1, R, 2, R, 3, R, 2, R, 1, R, 2, R, 1, R];
  function lightStep(t, ls, bar, inBar, sd){
    const T = THEMES[heroKey], S = cur.part === 'b' && T.b ? T.b : T, P = S.prog[bar], menu = palName === 'menu', busy = !menu && (state === 'combat' || state === 'heavy');
    if (inBar === 0){
      for (const c of P.chord) strings(t, nf(c), barDur() * 1.05, menu ? 0.016 : 0.01, 1100);
      strings(t, nf(P.bass), barDur() * 1.05, 0.014, 600);
      if (menu) voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.03, attack: 0.4, filter: 300 });
    }
    const ai = LIGHT_ARP[inBar];
    if (ai !== R && (menu || busy || inBar % 4 === 0)) pluck(t, nf((ai === 3 ? P.chord[0] + 12 : P.chord[ai]) + 12), sd * 2, (menu ? 0.022 : 0.026) + (inBar % 8 ? 0 : 0.008), menu ? 'harp' : 'pizz');
    if (!menu && (busy ? inBar % 4 === 0 : inBar === 0)) pluck(t, nf(P.bass + (inBar === 8 ? 19 : 12)), sd * 2, 0.045, 'pizz');
    if (busy && ORCH.ready && DRILL[inBar]) ORCH.note('snare', t, 73.4, 0.3, 0.035 * DRILL[inBar]);
    if (busy && inBar === 0) frame(t, 0.3);
    if (cur.part !== 'r') for (const L of S.lead) if (L[0] === ls) INSTR[menu ? T.calm : phr % 4 ? 'reed' : 'flute'](t, nf(L[1]), sd * L[2] * 1.02, menu ? 0.036 : 0.032);
  }
  // badly hurt: what's left when everything loud has gone. A pedal, a tremble, one drum, and the hero's own tune still there
  function brinkStep(t, ls, bar, inBar, sd){
    const P = LAMENT[bar];
    if (inBar === 0){
      strings(t, nf(P.bass), barDur() * 1.05, 0.026, 600); voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.07, attack: 0.2, filter: 300 });
      trem(t, nf(P.chord[0] + 24), barDur(), 0.016); trem(t, nf(P.chord[1] + 12), barDur(), 0.012);
      taiko(t, 0.5); if (bar % 2 === 0) timpani(t, nf(P.bass + 12), 0.16);
    }
    if (inBar % 2 === 0) spic(t, nf(12 + (inBar % 8 === 6 ? 7 : 0)), sd * 1.3, inBar % 8 ? 0.024 : 0.04, true);
    const off = (cur.half - 1) * 32, slow = ls >> 1;   // (half speed: half the tune to a phrase)
    if (ls % 2 === 0) for (const L of lamentOf(heroKey)) if (L[0] - off === slow) INSTR.cello(t, nf(L[1] + 12), sd * L[2] * 2.05, 0.085);
  }
  // foes about, none on you yet: a low bowed pulse, a held rub in the high strings, a drum every other bar
  function stalkStep(t, ls, bar, inBar, sd){
    if (inBar % 2 === 0) spic(t, nf(12 + (inBar === 14 ? 1 : 0)), sd * 1.5, 0.04 + (ls / 64) * 0.022, true);
    if (inBar === 0){ trem(t, nf(24 + 7), barDur(), 0.01 + bar * 0.003); if (bar > 1) trem(t, nf(24 + 8), barDur(), 0.007);
      strings(t, nf(0), barDur() * 1.05, 0.016, 500); }
    if (inBar === 0 && bar % 2 === 0) taiko(t, 0.42);
  }
  function trem(t, f, dur, gain){ if (ORCH.ready) ORCH.note('trem', t, f, dur, gain, { a: dur * 0.3, rel: 0.3 }); else strings(t, f, dur, gain, 1400, true); }
  // a synth sequence in sixteenths, its filter opening with the fight: machinery, and the Mando's own colour
  const SEQ = [0, 2, 1, 3, 0, 2, 4, 2, 0, 2, 1, 3, 5, 3, 2, 1];
  function pulse(t, P, inBar, sd, amt, I){
    const k = SEQ[inBar], f = nf(P.chord[k % 3] + 12 * ((k / 3) | 0)), F = lp(300 + I * I * 2400, 4), g = AC().createGain();
    env(g, t, (inBar % 4 ? 0.016 : 0.026) * amt * (0.5 + I * 0.7), 0.004, sd * 1.4);
    F.frequency.setValueAtTime(500 + I * I * 3200, t); F.frequency.exponentialRampToValueAtTime(240 + I * 500, t + sd);
    osc('sawtooth', f, t, sd * 1.4, -5).connect(F); osc('square', f / 2, t, sd * 1.4, 5).connect(F); F.connect(g); out(g, 0.18, t + sd * 1.4);
  }
  /* THE DUEL (DUEL): room to hear two blades. A lock stops the drum and leaves the strings trembling; the more the foe is
     worn down the more comes in under it */
  function duelStep(t, ls, bar, inBar, sd){
    const P = DUEL.prog[bar], lock = BLADE_AUDIO.lock && G.gt - (BLADE_AUDIO.lock.at || 0) < 0.4, late = worn > 0.45;
    if (inBar === 0){
      strings(t, nf(P.bass), barDur() * 1.05, 0.026, 700); voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.06, attack: 0.3, filter: 320 });
      trem(t, nf(P.chord[2] + 12), barDur(), lock ? 0.034 : 0.016 + worn * 0.01); trem(t, nf(P.chord[0] + 12), barDur(), lock ? 0.028 : 0.012);
      if (late) choir(t, nf(P.chord[1] + 12), barDur() * 1.04, 0.012, 'oo');
    }
    if (lock) return;
    if ((late ? DUEL.drumLate : DUEL.drum).includes(inBar)) taiko(t, inBar === 0 ? 0.55 : 0.32);
    if (inBar === 0 && bar === 0) boom(t, 0.3);
    if (late && inBar % 2 === 0) spic(t, nf(P.bass + 12), sd * 1.2, inBar % 8 === 0 ? 0.03 : 0.018, true);
    for (const L of DUEL.leads[phr % DUEL.leads.length]) if (L[0] === ls) INSTR.cello(t, nf(L[1] + (late ? 12 : 0)), sd * L[2] * 1.05, 0.105);
  }

  const soon = f => setTimeout(f, 0);
  function scheduleStep(t){
    // music off (M, or the setting): schedule nothing. Turning the bus down wasn't enough, because every note's reverb
    // send goes straight to the world's room (out), so muted music still played as a wash of echo
    if (!enabled) return;
    if (intensity < 0.04) return;   // faded out (death): let the reverb ring, schedule nothing
    if (step % 64 === 0 || phr < 0) nextPhrase();
    const I = Math.min(1, intensity * (cur.k || 1));
    const ls = step % 64, bar = (ls / 16) | 0, inBar = ls % 16, sd = stepDur();
    if (film && t < ship) flight(t, inBar, sd);
    if (section === 'light') return lightStep(t, ls, bar, inBar, sd);
    if (section === 'sneak') return sneakStep(t, ls, bar, inBar, sd);
    if (section === 'brink') return brinkStep(t, ls, bar, inBar, sd);
    if (section === 'roam' || section === 'home' || section === 'trail') return quietStep(t, ls, bar, inBar, sd);
    if (section === 'stalk') return stalkStep(t, ls, bar, inBar, sd);
    if (section === 'duel') return duelStep(t, ls, bar, inBar, sd);
    const theme = THEMES[heroKey], heroic = section === 'hero' || section === 'coda', full = grown(), HK = HERO_KIT[heroKey], tense = section === 'tense', C = liveCue();
    // whose music this section plays: the world's, the hero's, a villain's, the lament
    const V = section === 'filmFoe' ? VILLAINS[film && film.foe || 'rival'] : section === 'villain' ? VILLAINS[villain] : null;
    const M0 = V || (heroic || section === 'film' ? theme : section === 'lament' ? { prog: LAMENT, lead: lamentOf(heroKey), calm: theme.calm }
            : tense ? { prog: TENSE, lead: [] } : pal);
    // a hard ending opens on the theme in minor and finds its way back to the major
    const dark = section === 'coda' && coda === 'dark' && phr < 1;
    const M = dark ? { prog: LAMENT, lead: lamentOf(heroKey), calm: theme.calm } : cur.part === 'b' && M0.b ? { ...M0, ...M0.b, calm: M0.calm } : cur.part === 'r' ? { ...M0, lead: [] } : M0;
    const P = M.prog[bar];
    if (inBar === 0){
      const bd = barDur() * 1.04;
      const withChoir = pal.pad === 'choir' || (C && C.choir) || (heroic && I > 0.7 && full > 2) || (V && V.choir) || (HK.choir && !V && !film && I > HK.choir && full > 1) || (section === 'film' && full > 2);
      const bare = section === 'film' && full < 2;   // act I's scenes: the tune over an open fifth
      // the chord's pads are the heaviest thing the score builds (a dozen voices, filters and vibratos at the top of a
      // big fight's bar): one task per note, so a frame can be drawn between them instead of waiting on all of them
      // (the step is scheduled ~0.1s ahead, so they're all built long before t)
      for (const c of bare ? [P.chord[0], P.chord[0] + 7] : P.chord) soon(() => {
        strings(t, nf(c), bd, 0.014 + I * 0.024, 800 + I * 2200);
        if (I > 0.7 || heroic) strings(t, nf(c + 12), bd, 0.004 + I * 0.012, 1600 + I * 2600, true);   // the violins an octave up
        if (withChoir) choir(t, nf(c), bd, 0.008 + I * 0.016);
      });
      voice(t, nf(P.bass - 12), bd, { type: 'sine', gain: 0.05 + I * 0.05, attack: 0.3, filter: 380 });   // sub drone
      if (I > 0.4 || (heroic && I > 0.12) || (film && bar === 0)) timpani(t, nf(P.bass + 12), 0.06 + I * 0.2);
      if ((ls === 0 && I > 0.68) || (entered && I > 0.4)) crash(t, 0.04 + I * 0.05);   // the top of each phrase, and a new section
      entered = false;
      if (V && V.bell && !film){ metal(t, 0.045, nf(12)); if (bar % 2 === 0) boom(t, 0.2); }   // the bell over Kharel's tomb
      if (pal.kit === 'toll' && I > 0.2) metal(t, 0.03 + I * 0.03, nf(P.bass + 12));   // Exegol's bell tolls each bar
      if (pal.kit === 'taiko' && I > 0.5 && bar === 0) metal(t, 0.02, nf(24));
      if (C && C.riser && drive.focus) riser(t, bd * 0.96, 0.03 + I * 0.03);
    }
    // bass line
    const b = pal.bass[inBar];
    if (I > 0.3 && b){ const s = b === 2 ? 12 : b === 5 ? 7 : 0;
      bassNote(t, nf(P.bass + s), sd * (pal.kit === 'toll' ? 6 : 1.7), 0.06 + I * 0.06, pal.kit === 'taiko'); }
    // ostinato: the cue's, or the world's own arpeggio with galloping cellos under it once the fight is heavy
    const ost = (C && C.ost) || pal.ost || 'arp';
    ostinato(ost, t, P, inBar, I, sd);
    if (ost === 'arp' && I > 0.8) ostinato('gallop', t, P, inBar, I, sd, true);
    // drums
    if (I > 0.36 && pal.kick.includes(inBar) && (I > 0.8 || inBar === 0 || inBar === 8 || pal.kit !== 'rock')) drum('kick', t, I);
    if (I > 0.6 && pal.snare.includes(inBar)) drum('snare', t, I);
    if (I > 0.75 && pal.hat.includes(inBar)) drum('hat', t, I);
    // the hero's own colour, and the place's machinery
    const seq = film || section === 'coda' ? 0 : Math.max(pal.pulse || 0, HK.pulse || 0);
    if (seq && I > 0.45 && palName !== 'menu') pulse(t, P, inBar, sd, seq, I);
    if (HK.metal && I > 0.6 && !film && (inBar === 4 || inBar === 12) && bar % 2) metal(t, 0.02, nf(36));
    if (HK.drill && I > 0.5 && !film && ORCH.ready && DRILL[inBar]) ORCH.note('snare', t, 73.4, 0.3, 0.09 * DRILL[inBar] * (0.6 + I * 0.5));
    // a fill into the top of the loop: the kit, with a timpani roll building under it
    if (I > 0.6 && bar === 3 && inBar >= 12){ const k = pal.kit === 'frame' ? frame : taiko; k(t, 0.25 + (inBar - 12) * 0.08);
      if (inBar === 12) timpRoll(t, nf(P.bass + 12), sd * 4, 0.05 + I * 0.08); }
    // where a tune leans (TUNES.acc)
    if (tune && I > 0.5 && pal.acc.includes(inBar)){ for (const c of [0, 7]) lowBrass(t, nf(P.bass + c + 12), sd * 1.6, 0.012 + I * 0.012); if (I > 0.7) taiko(t, 0.12 + I * 0.14); }
    // boss: low brass stabs on the chord
    if (I > 0.9 && (bar === 0 || bar === 2) && (inBar === 0 || inBar === 6 || inBar === 12))
      for (const c of P.chord) soon(() => lowBrass(t, nf(c), sd * (inBar === 12 ? 3 : 2), 0.02));
    // going wrong: a minor-second brass alarm on the half bars, and the high strings trembling
    if (tense && I > 0.35){
      if (inBar === 0 || inBar === 8){ horn(t, nf(P.chord[0]), sd * 3, 0.026, 1.5); horn(t, nf(P.chord[0] + 1), sd * 3, 0.02, 1.5); }
      spic(t, nf(P.chord[2] + 12), sd * 0.9, 0.006 + I * 0.01);
    }
    // the epic layer over a boss fight (not under a cutscene, the lament or the victory statement)
    if (state === 'boss' && !film) epicStep(t, P, bar, inBar, ls, sd, M);
    // melody: soft in the lull, horns as the fight builds, trumpets over horns at its peak (the hero's theme sooner)
    for (const L of M.lead){ if (ls !== L[0]) continue;
      const f = nf(L[1]), d = sd * L[2];
      if (state === 'boss' && !film && EP.phase >= 3 && I > 0.55) soon(() => choir(t, f, d * 0.95, 0.01 + EP.lv * 0.005, 'ah', 0.05));   // phase III: sopranos on the tune
      if (cur.up && I > 0.5 && !(heroic && full < 2)) soon(() => strings(t, f * 2, d, 0.016 + I * 0.012, 3200, true));   // the violins take it up
      if (I < 0.32) INSTR[M.calm || pal.calm](t, f, d, 0.05);
      else if ((V || tune && pal.big) && I > 0.55) BIG[V ? V.big : pal.big](t, f, d);
      else if (I > 0.82 || (heroic && I > 0.5 && full > 1)){ horn(t, f / 2, d * 0.94, 0.03); trumpet(t, f, d * 0.88, 0.02); }
      else if (I > 0.55 || heroic) horn(t, f / 2, d * 0.94, 0.026);
    }
  }
  function loop(){ if (!AC() || !started) return;
    sweep(AC().currentTime);
    if (ORCH.pending && AC().currentTime < 4){ nextTime = AC().currentTime + 0.05; return; }   // the recordings are a moment from ready: wait for them
    if (nextTime < AC().currentTime) nextTime = AC().currentTime + 0.05;   // fell behind (tab throttled): resync, no catch-up burst
    // look 0.25 s ahead: a heavy frame (the title screen's temple on a slower machine) can hold the main thread past a
    // shorter window, and every step missed that way was a note dropped, the theme turning thin and quiet.
    // The title screen looks a full second ahead: nothing there needs the score to answer within a beat, and its own
    // long tasks (a customizer pick rebuilding the figure, a page of the menu built, a model prewarmed) held the thread
    // past a quarter second often enough that the theme kept stopping and restarting from wherever the clock had got to
    while (nextTime < AC().currentTime + (want === 'menu' ? 1 : 0.25)){
      if (restUntil && nextTime >= restUntil){ restUntil = 0; step = 0; phr = -1; }   // the rest after a stinger is over: from the top
      if (step % 16 === 0) barTop();
      if (!restUntil) scheduleStep(nextTime);
      nextTime += stepDur(); step++;
      intensity += (target - intensity) * 0.03;   // smooth swell between states
      dangerLv += ((liveCue() && drive.danger ? 1 : 0) - dangerLv) * 0.1;
      EP.surge *= 0.975;   // a swell dies away over a couple of bars
      const et = state === 'boss' && !film ? Math.min(1, TIER[Math.min(3, EP.phase || 1)] + EP.surge * 0.35) : 0;
      EP.lv += (et - EP.lv) * (et > EP.lv ? 0.06 : 0.02);
    }
  }

  const M = {
    init(){ if (started || !AC() || !AE.ready) return;
      bus = AC().createGain(); bus.gain.value = 0.0001;
      comp = AC().createDynamicsCompressor(); compFor(0, 0);
      post = AC().createGain(); post.gain.value = postLevel();
      // a soft ceiling after the post lift: clean below -6 dBFS, rounding anything louder smoothly into -1 dBFS, so the
      // lifted title theme's rare spikes (a timpani hit, a brass stab) never reach the master limiter hot enough to clip
      // (a shaper reads its input over -1..1, so the signal goes in at a quarter and the curve spans -4..4)
      const into = AC().createGain(), ceil = AC().createWaveShaper(); into.gain.value = 0.25; ceil.curve = SOFT_CEIL; ceil.oversample = '2x';
      shelf = AC().createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 120; shelf.gain.value = shelfDb();
      bus.connect(shelf); shelf.connect(comp); comp.connect(post); post.connect(into); into.connect(ceil); ceil.connect(AE.bus.music);
      // the score's own concert hall: it used to borrow the world's reverb room, which sits past the MUSIC slider, so
      // music turned down kept ringing at full. This one feeds the score's bus and goes wherever its level goes
      hall = AC().createConvolver(); hall.buffer = makeIR(2.6, 0.6, 0.02);
      const back = AC().createGain(); back.gain.value = HALL; hall.connect(back); back.connect(bus);
      ORCH.init(AC(), bus, hall);
      delay = AC().createDelay(); delay.delayTime.value = 0.27; const fb = AC().createGain(); fb.gain.value = 0.33; const wet = AC().createGain(); wet.gain.value = 0.25;
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(comp);
      started = true; nextTime = AC().currentTime + 0.08; step = 0;
      // start AT the state's intensity, not from silence: the swell from 0 took the menu's soft theme ~2.5 s to play
      // its first note (nothing is scheduled under 0.04, and the pads only enter on a downbeat) and ~20 s to reach
      // its level. A quick fade in, so the first bar is heard right away.
      this.updateState(); intensity = target;
      bus.gain.setTargetAtTime(level(), AC().currentTime, 0.12);
      timer = setInterval(loop, 25);
    },
    // a level's layout and the sound it borrows (world/arena.js): its own place's score, else its world's
    setPlace(layout, sound){ this.setPalette(PLACES[layout] || PLACES[sound] || sound); },
    setPalette(name){ const w = PALETTES[name] ? name : 'refuge'; if (w === want) return;
      const lifted = want === 'menu'; want = w;
      if (bus && lifted !== (w === 'menu')) setLevel(lifted ? 0.12 : 0.6); },   // a world with no palette of its own marches to the refuge's
    // a story-mission objective steering the score (see CUES); null when the mission ends
    setCue(name, d){
      const was = cueName;
      cueName = name ? (CUES[name] ? name : 'battle') : null; cue = cueName && CUES[cueName];
      drive.urgency = (d && d.urgency) || 0; drive.danger = !!(d && d.danger); drive.focus = !!(d && d.focus);
      if (was === 'sneak' && drive.danger) this.alarmSting(); },
    // (the wire for it: a co-op guest's score follows the host's objective, game/mission.js missionSnap)
    cueSnap(){ return cueName ? [cueName, Math.round(drive.urgency * 100) / 100, (drive.danger ? 1 : 0) + (drive.focus ? 2 : 0)] : 0; },
    cueSync(m){ if (m) this.setCue(m[0], { urgency: m[1], danger: m[2] & 1, focus: m[2] & 2 }); else if (m === 0) this.setCue(null); },
    // once a frame, from whoever knows: the bounty in hand ('trail' its clues, 'hunt' the target found, null), the district
    // of the open zone, how much of the hero's health is left (0..1)
    setHunt(k){ hunt = k || null; }, setDistrict(id){ district = id; }, setHurt(k){ hurt = k; },
    setState(s){ if (s === state) return; prevState = state; state = s;
      if (s !== 'lull' && section !== 'sneak' && QUIET.has(section) && !REST[s]) step = Math.ceil(step / 16) * 16;   // out of the quiet on the next bar, whatever phrase it was in
      if (s === 'boss' && prevState !== 'boss') this.bossSting();
      else if (s === 'victory') this.victorySting();
      else if (s === 'dead') this.deathSting();
      // the fight's loop stops under the stinger; its own theme (the full statement, the lament) comes in after it
      if (bus) setLevel(0.6);
      if (REST[s] && AC()){ restUntil = AC().currentTime + REST[s]; intensity = Math.min(intensity, 0.3); }
      else restUntil = 0;
    },

    /* ---------- cutscenes (game/cutscene.js) ----------
       sceneStart: the fight's drums and ostinato cut away on the next downbeat, the film bed comes in under the letterbox.
       sceneLine(tone, who): a line comes up ('foe': that villain's theme takes the bed on the next downbeat; 'hero' or
       'ally': the hero's) and the score steps back under it; null: no line up. sceneTitle: a title card's hit.
       sceneDraw(dur): a duel's last beat, a riser and a timpani roll into the first clash. sceneEnd(fight): the scene is
       over; a duel's or a boss's lands the fight on a downbeat with a hit, any other eases back into the score. */
    sceneStart(){ film = { foe: null, talk: null };
      if (bus) setLevel(0.4);
      if (!this.ok()) return;
      intensity = Math.min(intensity, FILM + 0.06); step = Math.ceil(step / 16) * 16; restUntil = 0;
      swell(AC().currentTime, 0.035, 0.5); },
    sceneLine(tone, who){ if (!film) return;
      if (tone === 'foe'){ film.talk = 'foe'; film.foe = villainOf(who); }
      else if (tone) film.talk = 'hero';
      const d = tone ? FILM_DIP : 1;
      if (d !== dip){ dip = d; if (bus) setLevel(0.25); } },
    sceneTitle(foe, name){ if (!this.ok()) return; const t = AC().currentTime, who = foe && villainOf(name);
      if (film && who && who !== 'rival') return this.bossArrives(who);
      timpani(t, nf(12), 0.22); crash(t, 0.05);
      if (foe){ for (const c of [0, 7]) lowBrass(t, nf(c + 12), 1.8, 0.03); choir(t, nf(24), 2.2, 0.02); }
      else { [12, 19, 24, 28, 31].forEach((n, i) => pluck(t + i * 0.06, nf(n + 12), 1.2, 0.03, 'harp')); for (const n of [12, 19, 24]) strings(t, nf(n), 2.6, 0.05, 2000); } },
    sceneDraw(dur){ if (!this.ok()) return; const t = AC().currentTime; dur = Math.max(0.8, dur || 1.5);
      riser(t, dur, 0.06); swell(t, 0.07, dur); timpRoll(t + dur * 0.45, nf(12), dur * 0.55, 0.16); },
    sceneEnd(fight){ if (!film) return; film = null; ship = 0;
      dip = 1; if (bus) setLevel(0.2);
      if (!fight || !this.ok() || G.mode !== 'play') return;
      intensity = Math.max(intensity, 0.7); step = Math.ceil(step / 16) * 16;
      if (bossUp() && state !== 'boss') return;   // a boss steps in: its own sting lands the fight (setState)
      const t = AC().currentTime;
      crash(t, 0.12); timpani(t, nf(12), 0.4); taiko(t, 0.4);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 1.2, 0.03); },
    sceneOn(){ return !!film; },
    setEnabled(on){ enabled = on; try { localStorage.setItem('sw_music', on ? '1' : '0'); } catch(e){}
      if (bus) setLevel(0.3); },
    toggle(){ this.setEnabled(!enabled); return enabled; },
    isOn(){ return enabled; },
    ok(){ return !!(AC() && bus && enabled); },

    /* ---------- the moments ----------
       hit(k): a finisher, a killing blow on camera: a short brass and drum accent in key, put on the next half beat so it
       belongs to the bar it lands in. endFight: the last foe is down after a real fight: one closing chord on the next
       beat, then the quiet. setAct: how far the story has got (see grown). ending: a story's last page ('light' | 'dark'). */
    hit(k){ if (!this.ok()) return; const now = AC().currentTime; if (now - hitAt < 1.2) return; hitAt = now; k = k || 1;
      const sd = stepDur(); let t = nextTime; while (t - sd * 2 > now + 0.02) t -= sd * 2;
      boom(t, 0.4 * k); timpani(t, nf(12), 0.4 * k);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 0.45, 0.034 * k); strings(t, nf(36), 0.9, 0.03 * k, 3000, true); },
    endFight(){ if (!this.ok()) return; const now = AC().currentTime; if (now - stungAt < 1.5) return; stungAt = now;
      const t = Math.max(now + 0.02, nextTime);
      restUntil = t + 2.6; intensity = Math.min(intensity, 0.35);
      if (now - hitAt > 1){ boom(t, 0.22); timpani(t, nf(12), 0.24); }   // (a finisher's own hit may have just landed)
      crash(t, 0.035);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 0.9, 0.018);
      for (const c of [12, 19, 24]) strings(t, nf(c), 2.6, 0.024, 1800); horn(t, nf(24), 1.6, 0.015); },
    // a boss comes on (its title card, over the standoff): everything stops for one low hit, then the head of their theme,
    // alone, in the low brass and the choir. The scene's bed carries on from it
    bossArrives(who){ const V = VILLAINS[who], t = AC().currentTime + 0.02, sd = 0.15, head = V.lead.filter(n => n[0] < 16), end = 0.55 + 16 * sd;
      film.talk = 'foe'; film.foe = who; restUntil = t + end + 0.3;
      boom(t, 0.4); timpani(t, nf(12), 0.32); crash(t, 0.04); voice(t, nf(-12), end, { type: 'sine', gain: 0.1, attack: 0.05, filter: 260 });
      for (const c of [0, 7]) strings(t + 0.1, nf(c + 12), end, 0.022, 700);
      for (const [s, n, l] of head){ const at = t + 0.55 + s * sd; lowBrass(at, nf(n - 12), l * sd * 1.05, 0.032); horn(at, nf(n), l * sd * 1.05, 0.02); choir(at, nf(n), l * sd * 1.1, 0.012, 'oo'); }
      timpRoll(t + end - 0.7, nf(12), 0.7, 0.08); },
    // the second look at a boss, down: the last chord is still ringing, and the hero's theme answers it, one horn
    bossDown(){ if (!this.ok()) return; const t = AC().currentTime + 0.15, sd = 0.13;
      if (restUntil) restUntil = Math.max(restUntil, t + 2.4);
      for (const [s, n, l] of THEMES[heroKey].lead) if (s < 16) horn(t + s * sd, nf(n), l * sd * 1.1, 0.026);
      strings(t, nf(12), 2.4, 0.02, 900); strings(t, nf(19), 2.4, 0.016, 900); },
    // the screen wipes onto a new place over `dur` seconds: a run up the harp and a cymbal that swells with the edge and
    // lands as it clears
    wipe(dur){ if (!this.ok() || G.mode === 'menu') return; const t = AC().currentTime, d = Math.max(0.4, dur || 0.85), run = [0, 7, 12, 19, 24, 31, 36];
      swell(t, 0.05, d); run.forEach((n, i) => pluck(t + d * i / run.length, nf(n + 12), 0.9, 0.022 + i * 0.003, 'harp'));
      timpani(t + d, nf(12), 0.2); for (const n of [12, 19, 24]) strings(t + d, nf(n), 1.8, 0.028, 2000); },
    // a chapter opens on the hero's ship: `dur` seconds of flight get a drive under the film bed (see flight), `roar`
    // seconds of them the pass that opens it, which climbs into the title
    shipIn(dur, roar){ if (!this.ok()) return; const t = AC().currentTime; ship = t + dur;
      swell(t, 0.035, roar); timpRoll(t + roar * 0.4, nf(12), roar * 0.6, 0.07); brassSwell(t, nf(12), roar, 0.016); brassSwell(t, nf(19), roar, 0.011); },
    setAct(a){ act = a; },
    // quiet: nothing under a moment of the story but the place it is in, for `secs`. Asked again and again, it holds
    quiet(secs){ if (this.ok()) restUntil = Math.max(restUntil, AC().currentTime + secs); },
    ending(kind){ coda = kind || null; if (coda){ phr = -1; step = Math.ceil(step / 16) * 16; } },

    /* ---------- stings ---------- */
    // seen: the clock stops, and the brass land a tritone on a fresh bar with the fight right behind it
    alarmSting(){ dangerLv = 1; if (!this.ok()) return;
      const t = AC().currentTime + 0.02; step = Math.ceil(step / 16) * 16; restUntil = t + 0.55; intensity = Math.max(intensity, 0.7);
      swell(t, 0.08, 0.5); boom(t, 0.4); timpRoll(t, nf(12), 0.5, 0.16);
      for (const c of [0, 6, 13]) lowBrass(t, nf(c + 12), 0.5, 0.032); trumpet(t, nf(30), 0.45, 0.02); trumpet(t, nf(31), 0.45, 0.016); },
    bossSting(){ if (!this.ok()) return; const t = AC().currentTime;
      timpRoll(t, nf(12), 0.5, 0.2); swell(t, 0.12, 0.5); crash(t + 0.5, 0.12);
      for (const c of [0, 7, 12]) lowBrass(t + 0.5, nf(c + 12), 1.6, 0.045);
      voice(t + 0.5, nf(-12), 2.0, { type: 'sine', gain: 0.14, attack: 0.02, filter: 300 });
      metal(t + 0.5, 0.05, nf(12)); },
    // a horn call at the start of a wave: root up to the fifth over a timpani hit
    waveSting(){ if (!this.ok()) return; const t = AC().currentTime;
      horn(t, nf(24), 0.3, 0.05); horn(t + 0.26, nf(31), 0.9, 0.055); trumpet(t + 0.26, nf(43), 0.7, 0.018);
      timpani(t + 0.26, nf(12), 0.3); taiko(t + 0.26, 0.35); },
    // an area cleared: a harp glissando up a major chord, the strings ring out under it
    clearSting(){ if (!this.ok()) return; const t = AC().currentTime; stungAt = t;
      [12, 16, 19, 24, 28, 31, 36].forEach((n, i) => pluck(t + i * 0.05, nf(n + 12), 1.2, 0.04, 'harp'));
      for (const n of [12, 16, 19]) strings(t, nf(n), 2.4, 0.07, 2400);
      horn(t + 0.3, nf(31), 1.6, 0.03); },
    // a mission objective done: a brass fanfare up the major chord, timpani and a cymbal
    objectiveSting(){ if (!this.ok()) return; const t = AC().currentTime; stungAt = t;
      [[24, 0, 0.18], [28, 0.16, 0.18], [31, 0.32, 0.18], [36, 0.48, 1.4]].forEach(([n, d, l]) => { trumpet(t + d, nf(n + 12), l, 0.03); horn(t + d, nf(n), l, 0.035); });
      timpRoll(t, nf(12), 0.46, 0.14); timpani(t + 0.48, nf(12), 0.35); crash(t + 0.48, 0.1);
      for (const n of [12, 16, 19, 24]) strings(t + 0.48, nf(n), 2.4, 0.06, 2600); },
    // a new power unlocked: a short bright trumpet fanfare
    unlockSting(){ if (!this.ok()) return; const t = AC().currentTime;
      [[24, 0], [28, 0.12], [31, 0.24]].forEach(([n, d]) => trumpet(t + d, nf(n + 12), d === 0.24 ? 0.9 : 0.16, 0.03));
      horn(t + 0.24, nf(24), 0.9, 0.03); swell(t, 0.05, 0.24); },
    // victory: the hero's theme opening as a fanfare, landing on a big major chord
    victorySting(){ if (!this.ok()) return; const t = AC().currentTime, head = THEMES[heroKey].lead.slice(0, 4), sd = 0.09;
      for (const [s, n, l] of head){ trumpet(t + s * sd, nf(n + 12), l * sd * 0.95, 0.03); horn(t + s * sd, nf(n), l * sd * 0.95, 0.035); }
      const end = (head[3][0] + head[3][2]) * sd;
      for (const n of [12, 16, 19, 24]){ horn(t + end, nf(n + 12), 2.2, 0.03); strings(t + end, nf(n), 3, 0.07, 2800); }
      trumpet(t + end, nf(36), 2, 0.025);
      timpRoll(t + end - 0.4, nf(12), 0.4, 0.15); timpani(t + end, nf(12), 0.4); crash(t + end, 0.14);
      voice(t + end, nf(0), 2.4, { type: 'sine', gain: 0.1, attack: 0.05, filter: 600 }); },
    deathSting(){ if (!AC() || !bus || !enabled) return; const t = AC().currentTime;
      voice(t, nf(0), 2.3, { type: 'sine', gain: 0.13, attack: 0.04, filter: 300 });
      strings(t, nf(12), 2.6, 0.08, 1200); strings(t, nf(15), 2.6, 0.06, 1200);
      strings(t + 0.6, nf(13), 2.0, 0.05, 1000);
      choir(t, nf(24), 2.6, 0.03); timpani(t, nf(12), 0.25); },

    debug(){ return { state, target, epic: { lv: +EP.lv.toFixed(2), phase: EP.phase, surge: +EP.surge.toFixed(2) }, intensity: +intensity.toFixed(3), palette: palName, section, tune, brink, heat: +heat.toFixed(2), hunt, phrase: phr, part: cur.part, key: keyShift, grown: grown(), cue: cueName, villain, film: film && { ...film }, dip, resting: !!restUntil, drive: { ...drive },
      danger: +dangerLv.toFixed(2), bpm: Math.round(pal.bpm * bpmMul), hero: heroKey, started, enabled, step,
      ctxState: AC() ? AC().state : 'none', ctxTime: AC() ? +AC().currentTime.toFixed(2) : 0 }; },
    updateState(){ if (!started) return;
      let s;
      if (G.mode === 'victory') s = 'victory';
      else if (G.mode === 'dead') s = 'dead';
      else if (G.mode !== 'play') s = 'menu';
      else if (bossUp()) s = 'boss';
      else { let warb = false, host = 0, beasts = 0, near = 1e9, foe = null; const pp = player.group && player.group.position;
        for (const e of enemies){ if (e.dead || (e.t.beast && !e.riled) || e.converted) continue; host++; foe = e; if (e.t.beast) beasts++; if (e.warbringer) warb = true;
          near = Math.min(near, e.group && pp ? Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) : 0); }
        wild = host > 0 && beasts === host;
        if (!host) engaged = false; else if (near < STALK || cue) engaged = true;
        const spar = !!(G.duel && G.duel.pvp && G.duel.phase === 'fight');   // two players crossing blades (game/duel-mode.js)
        const one = spar || (host === 1 && !!foe.dp && near < STALK * 1.6);
        worn = one && !spar && foe.maxHp ? Math.max(0, 1 - foe.hp / foe.maxHp) : 0;
        s = warb ? 'boss' : one ? 'duel' : host >= 7 ? 'heavy' : host > 0 ? (engaged ? 'combat' : 'stalk') : 'lull'; }
      if (film && s !== 'victory' && s !== 'dead'){ target = FILM; return; }   // a cutscene holds the fight's state (a boss's sting waits for the fight)
      // a real fight just ended (a few seconds of one, not a stray scout): close it on a chord
      const FT = f => f === 'combat' || f === 'heavy' || f === 'duel', now = AC().currentTime;
      if (FT(s) && !FT(state)) fightT = now;
      // (survival's few seconds between waves are no ending: the tune carries on, thinner)
      if (s === 'lull' && FT(state) && G.mode === 'play' && !G.endless && now - fightT > 5) this.endFight();
      // badly hurt: in under a quarter, out again only well clear of it, and never for less than a few seconds
      if (brink ? (hurt > 0.4 && now - brinkT > 5) || !FT(s) : hurt < 0.25 && FT(s)){ brink = !brink; brinkT = now; }
      // a page over the title (the armory, the forms, the missions, dressing a hero): the score steps back while you read
      if (s === 'menu' && want === 'menu'){ if (now - deskT > 0.4 || now < deskT){ deskT = now; const on = !!document.querySelector(PAGES); desk = on ? desk + 1 : 0; } } else desk = 0;
      if (coda && ((s !== 'victory' && state === 'victory') || s === 'menu' || s === 'dead')) coda = null;
      this.setState(s);
      let t = s === 'menu' && want === 'menu' ? (desk > 2 ? 0.34 : TITLE_I) : BASE[s];
      if (G.training && s !== 'boss') t = Math.min(t, 0.6);
      if (brink && !G.training && (s === 'combat' || s === 'heavy')) t = Math.min(t, 0.6);
      if (s === 'duel') t += worn * 0.2;
      if (coda) t = phr < 2 ? BASE.victory : 0.74;   // it opens quietly and ends on the whole orchestra and choir
      if (G.endless && !brink && (s === 'combat' || s === 'heavy')) t = Math.min(0.95, t - 0.08 + (G.endlessWave || 1) * 0.02);
      if (G.endless && s === 'lull') t = 0.42;   // survival: each wave a little fuller
      const C = liveCue();
      if (C && s !== 'duel'){   // (a story duel has the duel's own music, whatever its cue asks)
        t = Math.max(t, C.floor + drive.urgency * 0.3 + (drive.focus ? 0.05 : 0) + (drive.danger ? 0.15 : 0));
        if (C.ceil) t = Math.min(t, C.ceil);
      }
      target = Math.min(1, t);
      watchBoss();
    },

    /* ---------- the epic layer's swells (see the top) ----------
       bossBeat(dur): the boss is driven to a knee for `dur` seconds: the fight's loop stops, a choir and the brass climb
       under a riser and a timpani roll into his rise. bossPhase(p): he rises in phase p (or the Herald turns): a tutti
       hit lands a fresh downbeat and the layer surges. bossFinish(k): he falls: the score stops under a held major
       chord, the choir and the brass ringing out (k scales it; a Warbringer's is smaller). */
    bossBeat(dur){ if (!this.ok()) return; const t = AC().currentTime; dur = Math.max(1, dur || 1.8);
      restUntil = t + dur + 0.8; EP.surge = Math.max(EP.surge, 0.5);
      for (const c of [12, 19, 24]) soon(() => choir(t, nf(c), dur + 0.15, 0.02, 'oo', dur * 0.9));
      choir(t, nf(25), dur + 0.15, 0.008, 'oo', dur);   // a semitone rubbing on the top: the dread of it
      brassSwell(t, nf(12), dur, 0.032); brassSwell(t, nf(19), dur, 0.022);
      riser(t, dur, 0.05); swell(t, 0.06, dur); timpRoll(t + dur * 0.35, nf(12), dur * 0.65, 0.12);
      voice(t, nf(-12), dur + 0.3, { type: 'sine', gain: 0.08, attack: dur * 0.6, filter: 260 }); },
    bossPhase(p){ if (p && p <= EP.phase) return; if (p) EP.phase = p;
      EP.surge = 1;
      if (!this.ok()) return;
      // land it on a fresh downbeat: the phrase starts again from the top under the hit
      restUntil = 0; step = Math.ceil(step / 16) * 16;
      if (nextTime < AC().currentTime + 0.02) nextTime = AC().currentTime + 0.02;
      intensity = Math.max(intensity, 0.9); entered = true;
      tutti(nextTime, p >= 3 ? 1.15 : 1, true);
      if (p >= 3) for (const c of [31, 36]) choir(nextTime, nf(c), 2.6, 0.012, 'ah', 0.06); },
    bossFinish(k){ const w = EP.who; EP.done = w; EP.surge = 0;
      if (!this.ok()) return; k = k || 1; const t = AC().currentTime + 0.03;
      if (!REST[state]) restUntil = t + 2.6 * k + 0.6;   // the loop stops under the chord (a victory's own rest takes over)
      boom(t, 0.6 * k); taiko(t, 0.55 * k); crash(t, 0.16 * k); timpRoll(t, nf(12), 0.5, 0.14 * k); timpani(t + 0.5, nf(12), 0.45 * k);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 2.4 * k, 0.04 * k);
      for (const c of [12, 16, 19, 24, 28]) soon(() => choir(t, nf(c + 12), 3.6 * k, 0.018 * k, 'ah', 0.08));
      for (const c of [12, 19]) strings(t + 0.5, nf(c + 12), 3.4 * k, 0.05 * k, 2600);
      trumpet(t + 0.5, nf(36), 2.2 * k, 0.022 * k); horn(t + 0.5, nf(24), 2.4 * k, 0.03 * k);
      voice(t, nf(0), 3 * k, { type: 'sine', gain: 0.12 * k, attack: 0.03, filter: 320 }); },
  };
  return M;
})();
