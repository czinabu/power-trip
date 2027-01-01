// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MUSIC: the adaptive synthesized score.

import { shared, G, player, enemies, isGunner, asSix, bossUp } from '../state.js';
import { unaware } from '../enemies/patrol.js';
import { AE, bufferOf, hush } from './engine.js';
import { write } from './writer.js';
import { S } from './sfx.js';
import { ORCH } from './orchestra.js';
import { BLADE_AUDIO } from './saber.js';
import { PALETTES, PLACES, THEMES, VILLAINS, TUNES, SNEAK, DISTRICTS, CUES, LAMENT, TENSE, FORMS, DUEL, villainOf, lamentOf } from '../data/score.js';
import { PLACE_MOODS, MOMENT_MOODS, MAP_MOODS, HERO_MOODS, SCENE_MOODS, SCENE_TUNES, CHAPTER_MOOD, FEELING_MOOD } from '../data/moods.js';
import { feelingOf } from '../data/feelings.js';
import { makeArranger, arch, SOLO } from './arranger.js';

/* ---------- procedural MUSIC engine ----------
   A film score written note by note as you play: strings, horns, woodwinds and a choir carry it, and drums are only ever
   punctuation (a timpani roll to the top of a phrase, one low hit when a boss comes on). The instruments are recordings
   (orchestra.js); each has a synthesized stand-in here that plays if the recordings haven't loaded. Each place has its own
   key, tempo and tune (data/score.js) and its own feeling and orchestra (data/moods.js); audio/arranger.js puts the two
   together. How much of the orchestra plays follows an INTENSITY the game state drives:

     menu / lull   one instrument over held strings, with silences
     combat        the strings moving underneath, the tune on a section, a second line inside the harmony
     heavy combat  the full orchestra: brass under it, runs in the violins, the crest of a phrase
     boss          all of that and a choir

   A melody runs in FORMS (data/score.js): the tune, its answer, a third tune, a phrase with no tune at all. 60 bars before a
   repeat, and nothing starts over: each fight, walk, duel or visit home goes on from where the last one got to (nextPhrase).

   SECTIONS swap the chord loop on a downbeat:
     main    the world's own progression and melody
     roam    nobody to fight: half a phrase on one instrument, then real silence (home: the same in a hub, on the hero's theme)
     stalk   foes about that haven't reached you: basses breathing, a held rub up high
     duel    one blade against one: a solo cello and held strings (DUEL), and nothing at all in the way of a lock
     hero    the hero's theme over a major progression: the title screen, the final push of a mission objective,
             a boss on its last legs
     tense   a dark loop with brass alarms and string tremolo: a mission objective going wrong, for as long as that is news (ALARM)
     villain a boss's own theme (VILLAINS) for its fight, until the hero's takes over
     film    a cutscene: the hero's theme, or music for what is being said (SCENE_MOODS: tender, loss, dread, wonder,
             resolve), changing on the bar (filmFoe: the villain's theme, while a foe speaks)
     lament  the hero's theme in a minor key, slowed, once the hero falls
     tune:   a kind of moment with music of its own, in the place's key (TUNES): a chase, a walker, a bounty target, a
             pack of beasts, survival (and every third wave of it the place's own), a fight out in space
     sneak   an infiltration nobody has noticed (SNEAK), tighter as the alarm meter fills
     trail   the clues of a bounty, before you have found them: the hunt's tune, a few notes at a time
     brink   badly hurt in a fight: everything falls away, and a cello has the hero's theme, in minor
     light   the hero's theme on a few plucked and blown instruments: the training grounds, and the title's own pages

   CUTSCENES steer it through MUSIC.scene* (called by game/cutscene.js): the bed, the dip under dialogue, a title's hit,
   a duel's riser into its first clash.

   Story missions steer the score with a CUE per objective (MUSIC.setCue, called by game/mission.js): see CUES.
   One-shot STINGS mark a boss rising, a wave starting, an area or objective cleared, an unlock, victory and death.

   THE EPIC LAYER rides on top of any boss fight (a final boss, the Herald, the Magistrate, a Warbringer; every mode,
   both sides of co-op): a low men's choir holding the root,
   trombones swelling into each new phrase, and from phase II a full choir over the strings (from phase III sopranos
   doubling the melody too). It grows with the boss's phase and SWELLS at the big moments: MUSIC.bossBeat (driven to a
   knee: the fight drops out under a rising choir), MUSIC.bossPhase (he rises: a tutti hit on a fresh downbeat) and
   MUSIC.bossFinish (the fall: the score stops dead under a held major chord, the choir ringing out).
   Tuned to sit UNDER the SFX; the whole score rides the MUSIC volume slider. */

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
// the bed is a handful of quiet voices, and with the fight held it's most of what's heard: lifted like the menu's (×3) into the compressor, so it never vanishes under the ambience (FILM_POST lifts it again after)
const FILM_LIFT = 3;
const LOUD_STATES = new Set(['victory', 'dead']);
// after a stinger (victory, death) the loop rests this long before its theme comes in from the top
const REST = { victory: 3.4, dead: 2.8 };
const FIGHTING = new Set(['lull', 'stalk', 'duel', 'combat', 'heavy', 'boss']);
// a foe this far off (metres) hasn't found you yet: a low pulse instead of the fight (state stalk), until one comes closer
const STALK = 26;
// whose fight it is: the hero's own instrument, with the start of their theme in it (FORMS part h)
const HERO_VOICE = { jedi: 'horns', mando: 'rec', trooper: 'bugle', six: 'reed' };
// ...and who answers the cello in a duel
const DUEL_VOICE = { jedi: 'horn', mando: 'rec', trooper: 'bugle', six: 'reed' };
// GOING WRONG (section tense) is news for this long (s). Some objectives are in trouble from their first second to their last, and a
// few bars of alarm for four minutes say nothing. After it the place's own tune comes back, and the alarm is only heard again once
// things have been all right for a while
const ALARM = { on: 20, off: 12 };
// A DUEL is one foe who was always alone, or has been for a while: the last of six with a few seconds to live isn't one (s)
const ALONE = { first: 1.5, left: 7 };
// what the strings do instead on a phrase played `by` the other voices (data/score.js FORMS)
const TURN = { roll: 'wave', wave: 'roll', surge: 'wave', shimmer: 'swell', drive: 'surge', none: 'swell' };
// the sections whose form always starts from its top: an ending, a fall, and somebody badly hurt
const FROM_TOP = new Set(['coda', 'lament', 'brink']);
// a phrase a section can open on: the whole of a tune (or its first half), in the key and at the pace it was written
const opens = p => 'abc'.includes(p.part) && !p.wide && !p.key && p.half !== 2;
const partOf = (T, p) => p === 'c' ? T.c || T.b || T : p === 'b' ? T.b || T : T;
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
// [intensity, gain]. It aims for about -28 LUFS exploring, -21 in a fight, -18 against a boss (any more, and a big fight's
// own sounds are quieter than its music, and the attack warnings are lost in it).
const PLAY_LIFT = [[0, 5], [0.3, 5], [0.62, 4], [0.84, 5], [1, 4.2]];
const liftAt = I => { for (let i = 1; i < PLAY_LIFT.length; i++){ const [a, x] = PLAY_LIFT[i - 1], [b, y] = PLAY_LIFT[i];
  if (I <= b) return x + (y - x) * Math.max(0, (I - a) / (b - a)); } return PLAY_LIFT[PLAY_LIFT.length - 1][1]; };
// ...and with nobody to fight it was still gone (played in the built game, not the sound lab: 10 dB and more under the wind of the
// place, with half a minute of nothing in between; Caleb, Dec 2026: "i dont hear any music when i play"). What plays between fights
// is a few notes with room around them, so it needs its own lift to be heard over the place it is in
const QUIET_LIFT = { roam: 2.2, home: 2.2, trail: 1.8, stalk: 1.6, sneak: 1.5, light: 1.6 };   // (light: training)
const HALL = 1.1;   // the hall's level against the dry orchestra

// the soft ceiling's curve (see init): linear up to K, then a tanh knee that never passes CEIL
const SOFT_CEIL = (() => { const n = 4096, K = 0.5, CEIL = 0.89, c = new Float32Array(n);
  for (let i = 0; i < n; i++){ const x = (i / (n - 1)) * 8 - 4, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= K ? a : K + (CEIL - K) * Math.tanh((a - K) / (CEIL - K))); }
  return c; })();

// the title's pages (each opens as a class on its own panel), for the light hand (see updateState)
const PAGES = '#overlay.mpage, #overlay.customizing, ' + ['howto', 'settings', 'saves', 'roadmap', 'storylog', 'files', 'profile', 'codex', 'forms', 'coop'].map(k => '#' + k + '.open').join(', ');

const ASIDE = 8;     // s: how long the fade is held when the score stands aside: longer than it is ever written ahead, and its last notes' tails
const PAGE = 0.36;   // ...and how far the title steps back under one (after its compressor, which would only pull it up again)

export const MUSIC = (function(){
  let bus=null, shelf=null, comp=null, post=null, delay=null, hall=null, timer=null, started=false;
  let nextTime=0, step=0, intensity=0, target=0.16, state='menu', prevState='';
  let pal = PALETTES.menu, want = 'menu', palName = 'menu';
  let section = 'hero', entered = false, heroKey = 'jedi', bpmMul = 1, dangerLv = 0;
  let cue = null, cueName = null;
  let phr = -1, at = -1, cur = FORMS.fight[0], keyShift = 0, act = 0, coda = null;   // phrases since this section began, where in its form it is, the phrase playing (FORMS), the survival run's key, the story's act, an ending
  let ship = 0;   // a scene's flight in on a ship lasts until then (shipIn)
  const got = {};   // how far each section has got in its form, by whose music it was (nextPhrase)
  let lone = 0, more = false, trouble = false, calmAt = -99, alarmTo = 0;   // (a lone foe: since when, and were there others. Trouble: is there any, when it last ended, and when its alarm is old news)
  let engaged = false, fightT = 0, stungAt = -9, hitAt = -9, worn = 0;
  let tune = null, hunt = null, wild = false, hurt = 1, brink = false, brinkT = 0, desk = 0, deskWas = 0, deskT = 0, heat = 0, district = null;   // (what kind of moment it is: see barTop)
  let scene = 'noble', sceneWant = 'noble', sceneAt = 0, chapter = null, map = null, lift3 = 0;   // the scene's mood, the one it turns to on the next bar; the story's chapter; the map; a phrase's own key
  let film = null, villain = null, restUntil = 0, dip = 1, aside = false, asideT = 0;   // aside: something with notes of its own is on (aside() below) · film: the cutscene playing ({ foe, talk }), see scene*() below
  const drive = { urgency: 0, danger: false, focus: false };
  // The MUSIC slider is the only thing that silences the score. M used to switch it off as well, wherever M wasn't the map, and
  // that was kept for good with nothing in Settings to show it: a save left muted that way (sw_music) gets its music back
  const enabled = () => AE.vol.music > 0;
  try { localStorage.removeItem('sw_music'); } catch(e){}
  const stepDur = () => 60 / (pal.bpm * bpmMul) / 4, barDur = () => stepDur() * 16;
  const nf = s => mtof(pal.root + keyShift + lift3 + s);
  const AC = () => shared.AC;
  const liveCue = () => (cue && G.mission && FIGHTING.has(state)) ? cue : null;
  // a kind of moment with music of its own (TUNES), or none
  const tuneNow = C => C && C.tune ? C.tune : !FIGHTING.has(state) || state === 'boss' ? null : G.flying && G.dogfight && state !== 'stalk' ? 'sky'
    : G.endless && state !== 'duel' ? ((G.endlessWave || 1) % 3 ? 'stand' : null)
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
    if (ORCH.ready) return ORCH.note(kind || pal.arpv || 'harp', t, f, dur, gain);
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
  // one note on any of the recorded instruments, shaped by the caller (orchestra.js note); its nearest stand-in until they load
  function play(k, t, f, dur, gain, o){
    if (ORCH.ready) return ORCH.note(k, t, f, dur, gain, o);
    if (o && o.swell) return brassSwell(t, f, dur, gain);
    return k === 'horn' ? horn(t, f, dur, gain) : k === 'tpt' ? trumpet(t, f, dur, gain) : k === 'tbn' ? lowBrass(t, f, dur, gain) : k === 'aah' ? choir(t, f, dur, gain) : k === 'ooh' ? choir(t, f, dur, gain, 'oo')
      : k === 'flute' ? INSTR.flute(t, f, dur, gain) : k === 'spic' ? spic(t, f, dur, gain, f < 200) : strings(t, f, dur, gain, (o && o.lp) || 1600, dur < 1);
  }
  const INSTR = { flute: (t, f, d, g) => ORCH.ready ? ORCH.note('flute', t, f, d, g, { a: 0.04, rel: 0.2 }) : voice(t, f, d, { type: 'triangle', gain: g, attack: 0.05, filter: 2600, send: 0.6, vib: 14 }),
                  pluck, horn: (t, f, d, g) => horn(t, f / 2, d, g * 0.8), choir: (t, f, d, g) => choir(t, f, d, g * 0.9),
                  rec: (t, f, d, g) => ORCH.ready ? ORCH.note('rec', t, f / 2, d, g * 1.2, { a: 0.05, rel: 0.3 }) : INSTR.flute(t, f / 2, d, g),
                  reed: (t, f, d, g) => ORCH.ready ? ORCH.note('reed', t, f, d, g, { a: 0.04, rel: 0.25 }) : INSTR.flute(t, f, d, g),
                  bugle: (t, f, d, g) => ORCH.ready ? ORCH.note('tpt', t, f, d, g * 0.4, { a: 0.02, rel: 0.2, lp: 2600 }) : horn(t, f / 2, d, g * 0.8),
                  lowhorn: (t, f, d, g) => horn(t, f / 2, d, g * 0.9, 0.7),
                  monks: (t, f, d, g) => { choir(t, f / 2, d, g * 0.8, 'oh'); choir(t, f / 4, d, g * 0.5, 'oo'); },
                  cello: (t, f, d, g) => ORCH.ready ? ORCH.note('cello', t, f / 2, d, g, { a: 0.05, rel: 0.25 }) : strings(t, f / 2, d, g * 0.9, 1100, true) };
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
  // the war drum: one enormous low hit, felt more than heard
  function boom(t, amp){ if (ORCH.ready) ORCH.note('gran', t, 65.4, 2, amp); if (ORCH.ready) amp *= 0.5; kick(t, amp, 74, 30, 1.1); noiseHit(t, amp * 0.3, 'lowpass', 260, 0, 0.35); }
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

  /* ---------- the epic layer (boss fights) ----------
     EP.lv eases toward the boss's tier (TIER, by phase; a Warbringer fights at phase I) plus EP.surge, which a phase
     turn or a fall kicks to 1 and which dies away over a couple of bars. Each part comes in at its own level. */
  const TIER = [0, 0.5, 0.75, 1];
  const EP = { lv: 0, surge: 0, phase: 0, who: null, warb: null, done: null };
  function epicStep(t, P, bar, inBar, ls, sd, M){
    const E = Math.min(1, EP.lv), I = intensity;
    if (E < 0.05 || I < 0.45) return;
    if (inBar === 0){
      const bd = barDur() * 1.04;
      // the low men's choir: the bar's root and its fifth, on "oh"
      soon(() => { choir(t, nf(P.bass + 12), bd, 0.012 + E * 0.014, 'oh'); choir(t, nf(P.bass + 19), bd, 0.008 + E * 0.01, 'oh'); });
      // phase II on: the full choir on the chord, an octave up, "ah" (it builds over the bar)
      if (EP.phase >= 2) for (const c of P.chord) soon(() => choir(t, nf(c + 12), bd, 0.007 + E * 0.01, 'ah', bd * 0.5));
      if (bar === 0 && phr % 2 === 0) boom(t, 0.14 + E * 0.12);
    }
    // the last bar of each phrase: the trombones swell into the downbeat, a cymbal swell with them
    if (bar === 3 && inBar === 8 && E > 0.55){ const d = sd * 8;
      soon(() => { brassSwell(t, nf(M.prog[0].bass + 12), d, 0.024 + E * 0.014); brassSwell(t, nf(M.prog[0].bass + 19), d, 0.014 + E * 0.01); });
      if (phr % 2) swell(t, 0.03 + E * 0.02, d); }
  }
  // a tutti hit on a downbeat: the whole orchestra and choir at once (a phase turning; `minor` for the villain)
  function tutti(t, k, minor){
    boom(t, 0.4 * k); crash(t, 0.09 * k); timpani(t, nf(12), 0.3 * k);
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

  const ARR = makeArranger({ play, soon: f => setTimeout(f, 0), voice: (...a) => voice(...a), pluck: (...a) => pluck(...a), timpani: (...a) => timpani(...a), timpRoll: (...a) => timpRoll(...a), swell: (...a) => swell(...a), INSTR });
  // the feeling of what is playing now, and its orchestra (data/moods.js)
  const moodNow = () => section === 'film' ? SCENE_MOODS[scene] : section === 'filmFoe' ? MOMENT_MOODS[(film && film.foe) || 'rival'] : section === 'villain' ? MOMENT_MOODS[villain]
    : section === 'coda' || (section === 'hero' && palName !== 'menu') ? MOMENT_MOODS.hero : section === 'lament' || section === 'tense' ? MOMENT_MOODS[section] : tune && section !== 'trail' ? MOMENT_MOODS[tune]
    : { ...(PLACE_MOODS[palName] || PLACE_MOODS.refuge), ...(palName !== 'menu' && MAP_MOODS[map] && PLACES[map] === palName ? MAP_MOODS[map] : null) };
  // ...with what the hero's own theme changes wherever it plays, and the other voices on a phrase that is theirs
  const themed = () => section === 'hero' || section === 'coda' || section === 'light' || section === 'film' && !SCENE_MOODS[scene].own;
  const mood = () => { let S = moodNow(); if (HERO_MOODS[heroKey] && themed()) S = { ...S, ...HERO_MOODS[heroKey] };
    return cur.by && S.also ? { ...S, tune: S.also, moves: S.moves.map(m => TURN[m] || m) } : S; };

  /* ---------- the sequencer ---------- */
  // palette, section, tempo and hero only ever change on a downbeat
  // keyed on `want`, not the playing palette: leaving the menu drops the lift at once, so a run's first stings
  // never play at the title screen's level while the menu's last bar finishes
  // a tune's own weight in the mix (survival's grows with the wave)
  const MIX = { sneak: 0.62 };
  const mixOf = () => film || want === 'menu' ? 1 : section === 'light' && state === 'combat' ? 1.3
    : section === 'sneak' ? MIX.sneak : !tune || section === 'trail' ? 1 : tune === 'stand' ? 0.85 + Math.min(0.3, (G.endlessWave || 1) * 0.015) : MIX[tune] || 1;
  const level = () => aside && AC().currentTime - asideT < ASIDE ? 0.0001 : LEVEL * mixOf() * (want === 'menu' ? MENU_LIFT : 1) * (film ? FILM_LIFT : 1) * dip;
  const postLevel = () => want === 'menu' ? MENU_POST * (desk > 2 ? PAGE : 1) : GAME_POST * (film ? SCENE_POST : LOUD_STATES.has(state) ? FILM_POST : liftAt(intensity) * (QUIET_LIFT[section] || 1));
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
    if (want !== palName){ palName = want; pal = PALETTES[want] || PALETTES.menu; step = 0; phr = -1; }
    const hk = G.hero === 'trooper' ? 'trooper' : isGunner() ? 'mando' : asSix() ? 'six' : 'jedi';
    if (hk !== heroKey){ heroKey = hk; if (section === 'hero'){ step = 0; phr = -1; delete got[seat()]; } }   // a new hero picked: their theme from the top
    const C = liveCue(), b = bossUp();
    const tn = tuneNow(C);
    villain = state === 'boss' ? bossVillain(b) : null;
    if (step % 64 === 0 || tn !== tune) keyShift = G.mode === 'play' && tn === 'stand' ? (Math.floor((G.endlessWave || 1) / 5) * 2) % 7 : 0;   // survival climbs a tone every fifth wave
    const lift = palName === 'menu' || state === 'victory' || (state === 'duel' && worn > 0.75) || (C ? C.lift != null && drive.urgency >= C.lift
      : !!(b && b.hp > 0 && b.hp < b.maxHp * 0.35 && state === 'boss'));   // a boss on its last legs
    const tense = C && C.tune !== 'run' && palName !== 'menu' && AC().currentTime < alarmTo && (dangerLv > 0.5 || (section === 'tense' && dangerLv > 0.2));
    // a cutscene: the villain's theme while a foe has the floor, the hero's otherwise. Death: the lament. A boss fight
    // plays its villain's theme until the hero's takes over (lift)
    const sec = film ? (film.talk === 'foe' ? 'filmFoe' : 'film') : state === 'dead' ? 'lament'
      : coda ? 'coda' : desk > 2 && palName === 'menu' ? 'light' : tense ? 'tense' : C && cueName === 'sneak' && state !== 'boss' ? 'sneak' : lift ? 'hero' : villain ? 'villain' : brink && !G.training && (state === 'combat' || state === 'heavy') && !(C && C.tune) ? 'brink' : tn ? 'tune:' + tn : state === 'duel' ? 'duel'
      : G.training && FIGHTING.has(state) && state !== 'boss' ? 'light' : G.zone && hunt === 'trail' && (state === 'lull' || state === 'stalk') ? 'trail' : state === 'stalk' ? 'stalk'
      : state === 'lull' && (!C || cueName === 'calm') ? (pal.home ? 'home' : 'roam') : pal.home ? 'hero' : 'main';   // (a hub has no fight tune: a bout in one plays the hero's)
    if (film && sceneWant !== scene){ scene = sceneWant; if (sec === 'film' && section === 'film'){ step = 0; phr = -1; } }
    // a tune brings its own chords and voices, and keeps the place's key
    const nt = sec === 'trail' ? 'hunt' : sec.startsWith('tune:') ? sec.slice(5) : null;
    if (nt !== tune || pal.of !== palName){ tune = nt; const P = PALETTES[palName] || PALETTES.menu, T = tune && TUNES[tune]; pal = T ? { ...P, home: null, ...T, root: P.root, of: palName } : { ...P, of: palName }; }
    if (sec !== section){ section = sec; step = 0; phr = -1; entered = !film && !QUIET.has(sec) && sec !== 'light' && sec !== 'brink'; }
    bpmMul = film ? (sec === 'filmFoe' ? 72 : SCENE_MOODS[scene].bpm) / pal.bpm : section === 'lament' ? 0.72 : section === 'duel' ? 0.94 : section === 'brink' ? 0.86 : section === 'roam' ? 0.88 : section === 'trail' ? 0.85 : section === 'light' ? (palName === 'menu' ? 0.9 : Math.min(1, 104 / pal.bpm)) : section === 'sneak' ? 84 / pal.bpm : C ? (C.bpm || 1) * (section === 'tense' && C.dangerBpm ? C.dangerBpm : 1) : 1;
  }
  const QUIET = new Set(['roam', 'home', 'stalk', 'trail', 'sneak']);
  const DUELS = DUEL.phrases.map(() => ({ part: 'a' })), SNEAKS = Array.from({ length: SNEAK.leads.length * SNEAK.harp.length }, () => ({ part: 'a' }));
  // (act I: the hero's theme is only ever its first line, on its own. The title and the ending have it all)
  const formNow = () => grown() < 2 && (section === 'hero' || section === 'film' && !SCENE_MOODS[scene].own) && palName !== 'menu' ? FORMS.first
      : section === 'main' ? FORMS.fight : section === 'hero' || section === 'coda' ? (palName === 'menu' ? FORMS.title : FORMS.hero)
      : section === 'duel' ? DUELS : section === 'sneak' ? SNEAKS
      : FORMS[section] || (section === 'filmFoe' ? FORMS.film : section === 'brink' ? FORMS.last : tune ? FORMS.fight : FORMS.villain);
  // whose place in a form is kept: this section's, for the tune it is playing
  const seat = () => section + '|' + (section === 'villain' ? villain : section === 'filmFoe' ? film && film.foe : section === 'film' ? heroKey + scene : section === 'hero' || section === 'light' ? heroKey + (palName === 'menu') : section === 'duel' || tune ? '' : palName);
  // the next four-bar phrase of the section's form. One that has only just begun goes on from where it was left the last time, at the
  // first phrase from there that a section can open on
  function nextPhrase(){
    const F = formNow(), k = seat();
    if (phr < 0){ at = FROM_TOP.has(section) || state === 'victory' ? 0 : (got[k] || 0) % F.length; for (let i = 0; i < F.length && !opens(F[at]); i++) at = (at + 1) % F.length; }
    else at = (at + 1) % F.length;
    phr++; got[k] = at + 1; cur = F[at]; lift3 = cur.key && !tuneHigh() ? cur.key : 0;
  }
  // the chord the next phrase opens on, as this phrase's key would write it: what the horns and the violins climb to
  function nextTop(M0){
    const F = formNow(), N = F[(at + 1) % F.length], c = (N.part === 'h' ? LAMENT : partOf(M0, N.part).prog)[N.wide === 2 ? 2 : 0], d = (tuneHigh() ? 0 : N.key || 0) - lift3;
    return d ? { bass: c.bass + d, chord: c.chord.map(n => n + d) } : c; }
  // (survival already climbs a key of its own)
  const tuneHigh = () => keyShift > 2;
  // how much of the hero's theme the story has earned: 1 alone, 2 with its answer and the trumpets, 3 the full orchestra and
  // choir. Outside a campaign it's all there
  const grown = () => G.chapter >= 0 && G.mode === 'play' && !coda ? Math.max(1, Math.min(3, act || 1)) : 3;

  // nobody to fight: half a phrase on one instrument over a held fifth, then the tune rests on far-off chords, which lets the
  // place's own air be heard, and a tune you can't predict doesn't wear out
  function quietStep(t, ls, bar, inBar, sd){
    const home = section === 'home', T = home ? THEMES[pal.home] || THEMES[heroKey] : pal, S = partOf(T, cur.part);
    if (cur.part === 's'){   // (the tune is resting: two long chords far off)
      if (ls % 32 === 0){ const Q = S.prog[ls ? 3 : 0], o = { a: 2, rel: 2.5, arc: [0.5, 0.5, 0.4], lp: 1300 };
        for (const [n, w] of [[Q.bass, 1], [Q.chord[0], 0.7], [Q.chord[2], 0.7]]) play('str', t, nf(n), barDur() * 1.9, 0.02 * w, o); }
      return; }
    const off = (cur.half - 1) * 32, P = S.prog[(off / 16 + bar) % 4];
    if (inBar === 0 && bar < 3){   // (the last bar is empty: the hall rings on)
      const g = bar === 2 ? 0.6 : 1, bd = barDur() * (bar === 2 ? 1.6 : 1.1);
      if (home) for (const c of P.chord) strings(t, nf(c), bd, 0.013 * g, 900);
      else if (section === 'trail') breath(t, P.bass, sd, 0.03 * g);
      strings(t, nf(P.bass), bd, (home ? 0.014 : 0.018) * g, 600);
      if (!home){ strings(t, nf(P.bass + 7), bd, 0.009 * g, 700); strings(t, nf(P.chord[bar === 1 ? 1 : 2] + 12), bd, 0.007 * g, 1500, true); }
      voice(t, nf(P.bass - 12), bd, { type: 'sine', gain: 0.03 * g, attack: 0.5, filter: 300 });
    }
    if (bar > 1) return;
    const ai = pal.arp[inBar];
    if (ai !== R && (home || inBar % 4 === 0) && (home || Math.random() < 0.5)) pluck(t, nf((ai === 3 ? P.chord[0] + 12 : P.chord[ai]) + 12), sd * 2, 0.02, pal.arpv || 'harp');
    const here = G.zone && section !== 'trail' && !cur.by && !cur.v && (DISTRICTS[G.zone] || {})[district];   // (the district's own voice, and the place's other ones between)
    const v = here || (home && pal.calmv && pal.calmv[cur.v || 0]) || mood().tune[0] || pal.calm;
    for (const L of S.lead) if (L[0] - off === ls) (INSTR[v] || INSTR.flute)(t, nf(L[1]), sd * L[2] * 1.12, (home ? 0.032 : 0.045) * (SOLO[v] || (v === 'rec' ? 0.6 : 1)) * 1.15);   // (a recorder on its own cuts through everything)
  }
  // the basses breathing in and out over half a bar: what a drum would do, if it could mean it
  function breath(t, n, sd, g){ for (const [o, w] of [[0, 1], [12, 0.5]]) play('str', t, nf(n + o), sd * 7.6, g * w, { a: 0.3, rel: 0.5, arc: [0.2, 0.45, 0.2], lp: 650 }); }
  // on the way in by ship: low strings that swell toward the landing, with the horns open above, so the theme can ride over it
  function flight(t, inBar, sd){
    if (inBar % 2 === 0) play('str', t, nf(inBar % 8 === 6 ? 19 : 12), sd * 1.9, 0.012 + inBar * 0.0008, { a: 0.03, rel: 0.16, lp: 1300 });
    if (inBar === 0) for (const c of [24, 31]) horn(t, nf(c), sd * 15, 0.009);
  }
  /* SNEAKING (SNEAK). heat is the alarm meter, eased: at rest a held breath, a few notes of harp; seen from the corner of an
     eye, a tremble a half step wide and the basses start to breathe; nearly caught, they breathe twice as fast, the violins
     climb a half step a bar, and there is nothing under you */
  function sneakStep(t, ls, bar, inBar, sd){
    heat += (drive.urgency - heat) * 0.12;
    const h = heat, bs = SNEAK.bass[bar], bd = barDur();
    if (inBar === 0){
      strings(t, nf(bs), bd * 1.05, 0.024, 420); voice(t, nf(bs - 12), bd * 1.05, { type: 'sine', gain: 0.045, attack: 0.6, filter: 260 });
      if (bar % 2 === 0){ const o = { a: 1.6, rel: 1.4, arc: [0.4, 0.5, 0.3], lp: 2600 }; play('str', t, nf(43), bd * 2, 0.007 + h * 0.004, o); play('str', t, nf(bar ? 45 : 42), bd * 2, 0.005 + h * 0.004, o); }
      if (h > 0.12){ trem(t, nf(36), bd, 0.008 + h * 0.016); trem(t, nf(37), bd, 0.005 + h * 0.014); }
      if (h > 0.5){ const n = 40 + bar; play('str', t, nf(n), bd, 0.012 * h, { a: 0.6, rel: 0.4, arc: [0.3, 0.9, 0.9], lp: 4200 }); play('str', t, nf(n - 1), bd, 0.01 * h, { a: 0.6, rel: 0.4, arc: [0.3, 0.9, 0.9], lp: 4200 }); }
      if (h > 0.7) for (const c of [0, 6]) play('tbn', t, nf(bs + 12 + c), bd, 0.012 * h, { swell: true, lp: 900 });
    }
    if (h > 0.12 && inBar % (h > 0.5 ? 4 : 8) === 0) play('str', t, nf(bs + 12 - (h > 0.5 ? 0 : 12)), sd * (h > 0.5 ? 3.8 : 7.6), 0.018 + h * 0.028, { a: 0.12, rel: 0.3, arc: [0.3, 0.4, 0.2], lp: 600 + h * 900 });
    if (h < 0.5 && bar % 2 === 0) for (const [s, n] of SNEAK.harp[(at + (bar >> 1)) % SNEAK.harp.length]) if (s === inBar) pluck(t, nf(n), sd * 6, 0.02, 'harp');
    if (h < 0.5) for (const L of SNEAK.leads[at % SNEAK.leads.length]) if (L[0] === ls) INSTR.reed(t, nf(L[1]), sd * L[2] * 1.12, 0.036);
  }
  /* THE LIGHT HAND: the hero's theme on a harp or plucked strings and one woodwind, a phrase of tune and a phrase without.
     The training grounds (the strings start to roll once there is somebody to practise on), and the title's pages,
     where you read and dress a hero rather than set out */
  const LIGHT_ARP = [0, R, 1, R, 2, R, 3, R, 2, R, 1, R, 2, R, 1, R];
  function lightStep(t, ls, bar, inBar, sd){
    const T = THEMES[heroKey], S = partOf(T, cur.part), P = S.prog[bar], menu = palName === 'menu', busy = !menu && (state === 'combat' || state === 'heavy');
    if (inBar === 0){
      for (const c of P.chord) strings(t, nf(c), barDur() * 1.05, menu ? 0.016 : 0.01, 1100);
      strings(t, nf(P.bass), barDur() * 1.05, 0.014, 600);
      if (menu) voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.03, attack: 0.4, filter: 300 });
    }
    const ai = LIGHT_ARP[inBar];
    if (ai !== R && (menu || busy || inBar % 4 === 0)) pluck(t, nf((ai === 3 ? P.chord[0] + 12 : P.chord[ai]) + 12), sd * 2, (menu ? 0.022 : 0.024) + (inBar % 8 ? 0 : 0.006), 'harp');
    if (busy && inBar % 2 === 0) play('str', t, nf([P.bass + 12, P.bass + 19, P.chord[0] + 12, P.bass + 19][(inBar >> 1) % 4]), sd * 2.1, 0.017 * arch(ls), { a: 0.04, rel: 0.2, lp: 1700 });
    if (busy && inBar === 0) horn(t, nf(P.chord[1]), barDur() * 0.95, 0.009);
    if (cur.part !== 'r') for (const L of S.lead) if (L[0] === ls) INSTR[menu ? T.calm : at % 4 ? 'reed' : 'flute'](t, nf(L[1]), sd * L[2] * 1.02, menu ? 0.036 : 0.032);
  }
  // badly hurt: what's left when everything loud has gone. A pedal, a tremble, a breath, and the hero's own tune still there
  function brinkStep(t, ls, bar, inBar, sd){
    const P = LAMENT[bar];
    if (inBar === 0){
      strings(t, nf(P.bass), barDur() * 1.05, 0.026, 600); voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.07, attack: 0.2, filter: 300 });
      trem(t, nf(P.chord[0] + 24), barDur(), 0.016); trem(t, nf(P.chord[1] + 12), barDur(), 0.012);
    }
    if (inBar === 0 || inBar === 3) play('str', t, nf(P.bass), sd * (inBar ? 5 : 2.6), inBar ? 0.05 : 0.034, { a: 0.06, rel: 0.4, arc: [0.8, 0.2, 0.1], lp: 480 });   // (two short breaths: a heart, in the basses)
    const off = (cur.half - 1) * 32, slow = ls >> 1;   // (half speed: half the tune to a phrase)
    if (ls % 2 === 0) for (const L of lamentOf(heroKey)) if (L[0] - off === slow) INSTR.cello(t, nf(L[1] + 12), sd * L[2] * 2.05, 0.085);
  }
  // foes about, none on you yet: the basses breathe, and two high notes rub against each other a little harder every bar
  function stalkStep(t, ls, bar, inBar, sd){
    if (inBar % 8 === 0) breath(t, inBar && bar === 3 ? 1 : 0, sd, 0.045 + (ls / 64) * 0.02);
    if (inBar === 0){ trem(t, nf(24 + 7), barDur(), 0.011 + bar * 0.003); if (bar > 1) trem(t, nf(24 + 8), barDur(), 0.008);
      strings(t, nf(0), barDur() * 1.05, 0.018, 500); }
    if (ls === 32) INSTR.reed(t, nf(at % 2 ? 27 : 24), sd * 6, 0.03); if (ls === 38) INSTR.reed(t, nf(25), sd * 12, 0.03);
  }
  function trem(t, f, dur, gain){ if (ORCH.ready) ORCH.note('trem', t, f, dur, gain, { a: dur * 0.3, rel: 0.3 }); else strings(t, f, dur, gain, 1400, true); }
  /* THE DUEL (DUEL): room to hear two blades. The cello speaks, and now and then the hero's own instrument answers it. A lock leaves only the strings, trembling; the more the foe is
     worn down the more comes in under it */
  function duelStep(t, ls, bar, inBar, sd){
    const [hers, lead] = DUEL.phrases[at % DUEL.phrases.length], P = (hers ? DUEL.turn : DUEL.prog)[bar], lock = BLADE_AUDIO.lock && G.gt - (BLADE_AUDIO.lock.at || 0) < 0.4, late = worn > 0.45;
    if (inBar === 0){
      strings(t, nf(P.bass), barDur() * 1.05, 0.026, 700); voice(t, nf(P.bass - 12), barDur(), { type: 'sine', gain: 0.06, attack: 0.3, filter: 320 });
      trem(t, nf(P.chord[2] + 12), barDur(), lock ? 0.034 : 0.016 + worn * 0.01); trem(t, nf(P.chord[0] + 12), barDur(), lock ? 0.028 : 0.012);
      if (late) choir(t, nf(P.chord[1] + 12), barDur() * 1.04, 0.012, 'oo');
    }
    if (lock) return;
    if (!late && inBar % 8 === 0) breath(t, P.bass, sd, 0.034);
    if (late && inBar % 2 === 0) play('str', t, nf(P.bass + (inBar === 14 ? 19 : 12)), sd * 1.9, (0.02 + worn * 0.02) * (0.5 + 0.6 * ((bar & 1) * 16 + inBar) / 32), { a: 0.03, rel: 0.16, lp: 1500 + worn * 1500 });
    if (late && inBar === 0) horn(t, nf(P.chord[1]), barDur() * 0.95, 0.012);
    const v = hers ? DUEL_VOICE[heroKey] : 'cello';
    for (const L of lead) if (L[0] === ls) INSTR[v](t, nf(L[1] + (late && !hers ? 12 : 0)), sd * L[2] * 1.05, hers ? 0.07 * (SOLO[v] || 1) : 0.105);
  }

  const soon = f => setTimeout(f, 0);
  function scheduleStep(t){
    // music off (its slider at 0): schedule nothing. Turning the bus down wasn't enough, because every note's reverb
    // send goes straight to the world's room (out), so muted music still played as a wash of echo
    if (!enabled()) return;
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
    const theme = THEMES[heroKey], heroic = section === 'hero' || section === 'coda', full = grown(), tense = section === 'tense', C = liveCue();
    // whose music this section plays: the place's, the hero's, a villain's, a scene's own, the lament
    const V = section === 'filmFoe' ? VILLAINS[film && film.foe || 'rival'] : section === 'villain' ? VILLAINS[villain] : null;
    const own = section === 'film' && SCENE_TUNES[SCENE_MOODS[scene].own];
    const M0 = V || own || (heroic || section === 'film' ? theme : section === 'lament' ? { prog: LAMENT, lead: lamentOf(heroKey) } : tense ? TENSE : pal);
    // a hard ending opens on the theme in minor and finds its way back to the major
    const dark = section === 'coda' && coda === 'dark' && phr < 1;
    const M = dark ? { prog: LAMENT, lead: lamentOf(heroKey) } : cur.part === 'h' ? { prog: LAMENT, lead: lamentOf(heroKey).filter(L => L[0] < 32) }
      : cur.part === 'r' ? { ...M0, lead: [] } : partOf(M0, cur.part);
    let S = mood();
    if (cur.part === 'h'){ const v = HERO_VOICE[heroKey]; S = { ...S, tune: [v, v, v] }; }
    if (heroic || section === 'film' && !own) S = { ...S, choir: full > 2 ? S.choir : 2, runs: S.runs && full > 1, crest: full > 1 ? S.crest : 2 };   // (what the story has earned: grown)
    if (C && C.choir) S = { ...S, choir: 0.4 };
    ARR.step({ t, ls, sd, I, S, M, nf, up: cur.up, wide: cur.wide, top: phr > 0 && phr % 2 === 0, crest: phr % 2 === 1, moves: !film && !V && !heroic && C ? C.moves : null,
      next: nextTop(M0), last: film && phr === 0 });
    const P = M.prog[cur.wide ? (cur.wide - 1) * 2 + (bar >> 1) : bar];
    if (inBar === 0){
      if (entered && I > 0.6 && !film){ timpani(t, nf(P.bass + 12), 0.2); crash(t, 0.035); }   // a new section lands
      entered = false;
      if (section === 'villain' && villain === 'kharel' && bar === 0) metal(t, 0.04, nf(12));   // the bell over Kharel's tomb
      if (C && C.riser && drive.focus) for (const c of [24, 31]) play('trem', t, nf(P.chord[0] + c - 12), barDur(), 0.012, { swell: true, lp: 3400 });
      // going wrong: two horns a half step apart, leaning in from nothing on every bar
      if (tense && I > 0.35) for (const c of [0, 1]) soon(() => play('horn', t, nf(P.chord[0] + c), sd * 12, 0.022, { a: 0.3, rel: 0.4, arc: [0.3, 0.7, 1], lp: 2600 }));
    }
    // the epic layer over a boss fight (not under a cutscene, the lament or the victory statement)
    if (state === 'boss' && !film){ epicStep(t, P, bar, inBar, ls, sd, M);
      if (EP.phase >= 3 && I > 0.55 && !cur.wide) for (const L of M.lead) if (ls === L[0]) soon(() => choir(t, nf(L[1]), sd * L[2] * 1.05, 0.01 + EP.lv * 0.005, 'ah', 0.08)); }   // phase III: sopranos on the tune
  }
  // nobody plays like a clock: a phrase takes a breath before the next one (a scene and a quiet place a longer one)
  const lean = () => { const x = (step % 64) - 56; return x < 0 ? 1 : 1 + x * (film || QUIET.has(section) || section === 'light' ? 0.02 : tune === 'run' ? 0 : 0.007); };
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
      if (!restUntil && !aside) scheduleStep(nextTime);
      nextTime += stepDur() * lean(); step++;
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
      hall = AC().createConvolver(); write('room', [AC().sampleRate, 2.6, 0.6, 0.02], ch => { hall.buffer = bufferOf(ch, AC().sampleRate); }, true);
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
    setPlace(layout, sound){ map = layout; this.setPalette(PLACES[layout] || PLACES[sound] || sound); },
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
      if (s === 'boss' && prevState !== 'boss'){ this.bossSting(); for (const k in got) if (k.startsWith('villain')) delete got[k]; }   // (a boss's fight opens on his theme)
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
    sceneStart(key, lines){ film = { foe: null, talk: null };
      // what the scene is about: its own mood, or its chapter's; failing both, whatever feeling most of its lines share
      const sum = {}; for (const l of new Set(lines || [])) if (l && l[1]){ const m = FEELING_MOOD[feelingOf(l[0], l[1])]; if (m) sum[m] = (sum[m] || 0) + 1; }
      const most = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0], fight = /^(duel|boss):/.test(key || '');
      const ch = G.chapter >= 0 ? CHAPTER_MOOD[chapter] : null, id = String(key || '').replace(/^open:/, '');
      scene = sceneWant = SCENE_MOODS[id] ? id : CHAPTER_MOOD[id] || (fight ? 'resolve' : id !== key && ch) || (most && sum[most] > 1 ? most : ch || 'noble');
      sceneAt = AC() ? AC().currentTime : 0;
      if (bus) setLevel(0.4);
      if (!this.ok()) return;
      intensity = Math.min(intensity, FILM + 0.06); step = Math.ceil(step / 16) * 16; restUntil = 0;
      swell(AC().currentTime, 0.035, 0.5); },
    sceneLine(tone, who, say){ if (!film) return;
      // the score follows how the line feels, on the next bar; never twice in a few seconds, or it would only fidget
      const m = tone && tone !== 'foe' && say && FEELING_MOOD[feelingOf(who, say)];
      if (m && m !== sceneWant && AC() && AC().currentTime - sceneAt > 7){ sceneWant = m; sceneAt = AC().currentTime; }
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
      for (const c of [24, 25, 31]) trem(t, nf(c + 12), dur, 0.02); brassSwell(t, nf(12), dur, 0.02); swell(t, 0.04, dur); timpRoll(t + dur * 0.6, nf(12), dur * 0.4, 0.08); },
    sceneEnd(fight){ if (!film) return; film = null; ship = 0;
      dip = 1; if (bus) setLevel(0.2);
      if (!fight || !this.ok() || G.mode !== 'play') return;
      intensity = Math.max(intensity, 0.7); step = Math.ceil(step / 16) * 16;
      if (bossUp() && state !== 'boss') return;   // a boss steps in: its own sting lands the fight (setState)
      const t = AC().currentTime;
      crash(t, 0.06); timpani(t, nf(12), 0.28);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 1.2, 0.03); },
    sceneOn(){ return !!film; },
    ok(){ return !!(AC() && bus && enabled()); },

    /* ---------- the moments ----------
       hit(k): a finisher, a killing blow on camera: a short brass and drum accent in key, put on the next half beat so it
       belongs to the bar it lands in. endFight: the last foe is down after a real fight: one closing chord on the next
       beat, then the quiet. setAct: how far the story has got (see grown). ending: a story's last page ('light' | 'dark'). */
    hit(k){ if (!this.ok()) return; const now = AC().currentTime; if (now - hitAt < 1.2) return; hitAt = now; k = k || 1;
      const sd = stepDur(); let t = nextTime; while (t - sd * 2 > now + 0.02) t -= sd * 2;
      timpani(t, nf(12), 0.3 * k);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 0.45, 0.034 * k); strings(t, nf(36), 0.9, 0.03 * k, 3000, true); },
    endFight(){ if (!this.ok()) return; const now = AC().currentTime; if (now - stungAt < 1.5) return; stungAt = now;
      const t = Math.max(now + 0.02, nextTime);
      restUntil = t + 2.6; intensity = Math.min(intensity, 0.35);
      if (now - hitAt > 1)timpani(t, nf(12), 0.16);   // (a finisher's own hit may have just landed)
      crash(t, 0.035);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 0.9, 0.018);
      for (const c of [12, 19, 24]) strings(t, nf(c), 2.6, 0.024, 1800); horn(t, nf(24), 1.6, 0.015); },
    // THE RISE (game/rise.js): somebody who was beaten gets up. One wide chord with the choir on it, no drum anywhere, and then the
    // hero's own theme over the top of it in the horns, held back until the lens has come round him
    rise(){ if (!this.ok()) return; const t = AC().currentTime + 0.02, sd = 0.12; restUntil = t + 4.2;
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 2.6, 0.04);
      for (const c of [12, 19, 24, 31, 36]) strings(t, nf(c), 3.8, 0.026, 2600);
      for (const c of [12, 19, 24]) choir(t + 0.05, nf(c + 12), 3.2, 0.022);
      voice(t, nf(-12), 3, { type: 'sine', gain: 0.12, attack: 0.03, filter: 260 });
      for (const [s, n, l] of THEMES[heroKey].lead) if (s < 16){ horn(t + 1.1 + s * sd, nf(n + 12), l * sd * 1.1, 0.034); trumpet(t + 1.1 + s * sd, nf(n + 24), l * sd * 1.05, 0.012); }
      intensity = 1; },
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
    setAct(a, id){ act = a; chapter = id || null; },
    // aside: the score fades out and stays out, for as long as it is on (the saber builder plays its own notes). What was
    // already written ahead goes with the fade; after that its level is back, for a sting. Off: from the top, a breath later
    aside(on){ if (aside === on) return; aside = on; if (!this.ok()) return; const t = asideT = AC().currentTime;
      setLevel(0.2); if (on) setTimeout(() => setLevel(0.2), ASIDE * 1000 + 50); else restUntil = Math.max(restUntil, t + 0.5); },
    // quiet: nothing under a moment of the story but the place it is in, for `secs`. Asked again and again, it holds
    quiet(secs){ if (this.ok()) restUntil = Math.max(restUntil, AC().currentTime + secs); },
    ending(kind){ coda = kind || null; if (coda){ phr = -1; step = Math.ceil(step / 16) * 16; } },

    /* ---------- stings ---------- */
    // seen: the clock stops, and the brass land a tritone on a fresh bar with the fight right behind it
    alarmSting(){ dangerLv = 1; if (AC()) alarmTo = AC().currentTime + ALARM.on; if (!this.ok()) return;
      const t = AC().currentTime + 0.02; step = Math.ceil(step / 16) * 16; restUntil = t + 0.55; intensity = Math.max(intensity, 0.7);
      swell(t, 0.08, 0.5); timpRoll(t, nf(12), 0.5, 0.1); for (const c of [36, 37, 43]) trem(t, nf(c), 1.4, 0.024);
      for (const c of [0, 6, 13]) lowBrass(t, nf(c + 12), 0.5, 0.032); trumpet(t, nf(30), 0.45, 0.02); trumpet(t, nf(31), 0.45, 0.016); },
    bossSting(){ if (!this.ok()) return; const t = AC().currentTime;
      timpRoll(t, nf(12), 0.5, 0.13); swell(t, 0.08, 0.5); crash(t + 0.5, 0.07);
      for (const c of [0, 7, 12]) lowBrass(t + 0.5, nf(c + 12), 1.6, 0.045);
      voice(t + 0.5, nf(-12), 2.0, { type: 'sine', gain: 0.14, attack: 0.02, filter: 300 });
      metal(t + 0.5, 0.05, nf(12)); },
    // a horn call at the start of a wave: root up to the fifth over a timpani hit
    waveSting(){ if (!this.ok()) return; const t = AC().currentTime;
      horn(t, nf(24), 0.3, 0.05); horn(t + 0.26, nf(31), 0.9, 0.055); trumpet(t + 0.26, nf(43), 0.7, 0.018);
      timpani(t + 0.26, nf(12), 0.16); for (const c of [12, 19, 24]) strings(t + 0.26, nf(c), 1.8, 0.03, 1800); },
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
    unlockSting(){ if (!this.ok()) return; const t = AC().currentTime; if (aside){ asideT = -ASIDE; setLevel(0.01); }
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
    deathSting(){ if (!AC() || !bus || !enabled()) return; const t = AC().currentTime;
      voice(t, nf(0), 2.3, { type: 'sine', gain: 0.13, attack: 0.04, filter: 300 });
      strings(t, nf(12), 2.6, 0.08, 1200); strings(t, nf(15), 2.6, 0.06, 1200);
      strings(t + 0.6, nf(13), 2.0, 0.05, 1000);
      choir(t, nf(24), 2.6, 0.03); timpani(t, nf(12), 0.25); },

    debug(){ return { state, target, epic: { lv: +EP.lv.toFixed(2), phase: EP.phase, surge: +EP.surge.toFixed(2) }, intensity: +intensity.toFixed(3), palette: palName, section, scene, map, tune, brink, heat: +heat.toFixed(2), hunt, phrase: phr, at, part: cur.part, form: { ...cur }, key: keyShift, grown: grown(), cue: cueName, villain, film: film && { ...film }, dip, aside, resting: !!restUntil, drive: { ...drive },
      danger: +dangerLv.toFixed(2), bpm: Math.round(pal.bpm * bpmMul), hero: heroKey, started, enabled: enabled(), step,
      ctxState: AC() ? AC().state : 'none', ctxTime: AC() ? +AC().currentTime.toFixed(2) : 0 }; },
    updateState(){ if (!started) return;
      let s;
      if (G.mode === 'victory') s = 'victory';
      else if (G.mode === 'dead') s = 'dead';
      else if (G.mode !== 'play') s = 'menu';
      else if (G.flying && G.dogfight) s = G.dogfight;   // (a fight out in space: flight/fight.js)
      else if (bossUp()) s = 'boss';
      else { let warb = false, host = 0, beasts = 0, near = 1e9, foe = null; const pp = player.group && player.group.position;
        for (const e of enemies){ if (e.dead || (e.t.beast && !e.riled) || e.converted || (G.zone && unaware(e))) continue; host++; foe = e; if (e.t.beast) beasts++; if (e.warbringer) warb = true;
          near = Math.min(near, e.group && pp ? Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) : 0); }
        wild = host > 0 && beasts === host;
        if (!host) engaged = false; else if (near < STALK || cue) engaged = true;
        const spar = !!(G.duel && G.duel.pvp && G.duel.phase === 'fight');   // two players crossing blades (game/duel-mode.js)
        const clock = AC().currentTime; if (host > 1) more = true; else if (!host) more = false; if (host !== 1) lone = clock;
        const facing = host === 1 && !!foe.dp && near < STALK * 1.6, sure = state === 'duel' || cueName === 'duel' || clock - lone > (more ? ALONE.left : ALONE.first);
        const one = spar || (facing && sure);
        worn = one && !spar && foe.maxHp ? Math.max(0, 1 - foe.hp / foe.maxHp) : 0;
        s = warb ? 'boss' : one ? 'duel' : facing && !more && (state === 'lull' || state === 'stalk') ? state : host >= 7 ? 'heavy' : host > 0 ? (engaged ? 'combat' : 'stalk') : 'lull'; }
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
      // trouble is news, and then it is how things are (ALARM)
      const bad = !!(C && drive.danger);
      if (bad && !trouble && now - calmAt > ALARM.off) alarmTo = now + ALARM.on; else if (!bad && trouble) calmAt = now;
      trouble = bad;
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
      for (const c of [31, 36]) trem(t, nf(c), dur, 0.016); swell(t, 0.045, dur); timpRoll(t + dur * 0.55, nf(12), dur * 0.45, 0.08);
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
      boom(t, 0.45 * k); crash(t, 0.1 * k); timpRoll(t, nf(12), 0.5, 0.1 * k); timpani(t + 0.5, nf(12), 0.32 * k);
      for (const c of [0, 7, 12]) lowBrass(t, nf(c + 12), 2.4 * k, 0.04 * k);
      for (const c of [12, 16, 19, 24, 28]) soon(() => choir(t, nf(c + 12), 3.6 * k, 0.018 * k, 'ah', 0.08));
      for (const c of [12, 19]) strings(t + 0.5, nf(c + 12), 3.4 * k, 0.05 * k, 2600);
      trumpet(t + 0.5, nf(36), 2.2 * k, 0.022 * k); horn(t + 0.5, nf(24), 2.4 * k, 0.03 * k);
      voice(t, nf(0), 3 * k, { type: 'sine', gain: 0.12 * k, attack: 0.03, filter: 320 }); },
  };
  return M;
})();
