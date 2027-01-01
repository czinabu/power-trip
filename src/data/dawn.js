// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE YEAR LATER, ON THE TEMPLE STEPS: how the Jedi's story ends, after the last fight (played by game/dawn.js). None of it is told
// over a picture: you walk in through the gate that was opened that night, past whoever your choices have left there, to a
// class of younglings; and then you do Ilsa's run (data/ilsa.js) with her own practice blade in your hand. Edit freely.
//
// THE IDEA. She taught it to you, she fought you with it, she left you the end of it. Spared, she is the one teaching it now, and
// this time the third one is really yours. Struck down, there is only her blade, and a child asks whose it was. What you teach
// them then is what the wait is for: to see if you need the third one.
//
//   walk     from the gate to the class: who has something to say as you pass (at: m from the class's middle, in its frame, or
//            from the gate's when `gate`; r: how near), and which choice says what
//   class    the younglings' places in their rows, and in a ring round the two of you. early: the one who never waits
//   scenes   what happens then, by whether she lives (game/beats.js). `ask` is F, by the names in data/handwork.js HAND_WORDS
// The frame: she stands at the middle of it with the temple behind her, +z toward the gate, +x to the right of whoever faces her.

import { WORLD_DIRECTIONS } from './worlds.js';
import { LEVELS } from './levels.js';

const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', KAST = 'GENERAL KAST', TARN = 'TARN ODO', SERA = 'SERA QUILL', HERO = 'YOU', PELL = 'PELL', JOSS = 'JOSS';
const ilsa = (say, o) => ({ who: ILSA, say, ...o }), you = (say, o) => ({ who: HERO, say, ...o }), pell = (say, o) => ({ who: PELL, say, ...o }), joss = (say, o) => ({ who: JOSS, say, ...o });

// the holy city a year on, in the first light: the same stone, the Order's own colours on it, and nothing hanging over the roofs
const J = WORLD_DIRECTIONS.worlds.temple;
export const DAWN_WORLD = { ...J,
  sky: { painted: true, top: 0x4a7cc4, mid: 0xc0cce0, horizon: 0xffdca8, below: 0xe0bca4, bands: 16,
    sun: { el: 0.1, color: 0xfff4d4, halo: 0xffcf98, size: 30 }, streaks: { color: 0xfff0d8, count: 20 },
    cumulus: { count: 18, lit: 0xfff0d8, mid: 0xf8c8b0, shade: 0xb8a0c0, rim: 0x90a0d0, lo: 0.08, hi: 0.8, size: 88, seed: 31 } },
  fog: 0xe8ccb8, fogStart: 1.0, fogEnd: 4.6,
  light: { sun: 0xffdca4, sunI: 2.1, dir: [-17, 24, -34], hemiSky: 0xc8d8fc, hemiGround: 0xb08c74, fill: 0.98, rim: 0xffe0b0, rimI: 0.5 },
  pal: { ...J.pal, banner: 0x2c5f98, hall: 0xd8a060, cloth: [0x2c5f98, 0xe0a840, 0xf0dcbc, 0x2c7c8c] },
  backdrop: J.backdrop.filter(b => b.kind !== 'destroyer'),
  warfront: { flyers: [{ kind: 'dropship', count: 1, alt: [110, 160], speed: [30, 45], every: [18, 30], color: 0xd8d4cc, color2: 0xa83a2a }], epic: false },
  beats: { fog: 0xe8ccb8, fill: 1, tint: 0xffffff },
};
export const DAWN_LEVEL = { ...LEVELS[0], name: 'THE HOLY CITY OF JEDHA', sub: '', waves: [], hazards: {}, pilgrimGate: true, theme: DAWN_WORLD, story: true, quiet: true };

// what comes after the third one, in both
const ROWS = [[-0.9, 4.5], [0.9, 4.5], [-2.7, 4.8], [2.7, 4.8], [0, 6.0], [-1.9, 6.2], [1.9, 6.2]];
export const DAWN = {
  chapter: 'exegol', story: 'jedi', choice: 'ilsa', color: 0x8fd0ff, gap: 0.4,
  at: [0, 13], where: ['THE HOLY CITY OF JEDHA', 'ONE YEAR LATER'],
  /* the cut: her run, on wood, over the last picture of Exegol, and the third one is the morning. s after it */
  cut: { hits: [0.7, 1.25], third: 2.75, frames: 5 },
  hud: { title: 'HOME', to: { spared: 'WALK UP TO ILSA', struck: 'WALK UP TO THE YOUNGLINGS' } },
  walk: { from: 3.4, to: [0, 2.5], reach: 2.7, by: [150, 45],
    folk: [
      { who: { by: 'general', struck: { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' }, else: KAST }, gate: true,   // (her gate is the Doorkeepers' if you killed her)
         at: [3.1, 7.5], r: 7, by: 'ilsa',
        spared: 'Ilsa wants this gate left open all day. I post two guards, and she pretends not to see them.',
        struck: 'I had the bar taken off this gate. Nobody will ever have to lift it from the inside again.' },
      { who: VAEL, at: [-7.4, 7.6], r: 8, by: 'vexis', and: 'ilsa',
        'vael-spared': 'He said good morning to me today. It is the first time.',
        'ended-spared': 'I still put out two cups in the morning. Come and drink his, when you are done here.',
        'ended-struck': '' },   // (he is there, and he says nothing. He said nothing once before, too. Not there at all: 'vael-struck')
      { who: TARN, at: [6.6, 5.6], r: 7.5, by: 'tarn', and: 'ledger',   // (nobody is there if you killed him)
        'spared-saved': 'Four more came home last night. The book had every one of their names right.',
        'spared-burned': 'I keep a lamp lit on the pilgrim road all night. One of them may remember the way.' },
      { teacher: true, at: [0, 3], r: 10, by: 'ilsa', spared: 'Early, Joss. You always go early.', struck: 'One, two, three! Faster! Again!', alone: 'One, two, three! Again! Nobody is saying stop, so again!' },
    ] },
  teacher: { spared: ILSA, struck: SERA }, gone: { struck: 'sera' },   // (gone: nobody, if that is who you killed. Then Pell shouts the count, and the class goes round on its own)
  aside: [-2.1, -1.3, 0.75],   // where Sera stands while the class is yours: x, z, and which way she looks
  class: { seeds: [1, 0, 2, 3, 5, 4, 7], pell: 0, early: 1, rows: ROWS, more: 5,   // (more: from this one on, left out on the low graphics tier)
    ring: [[-2.8, 1.8], [-3.0, 0.4], [-2.7, -0.9], [-1.7, -2.1], [-4.1, 1.2], [-2.3, 3.3], [1.9, -2.5]] },
  /* her run, as they do it: s of each count from the start of it, and of the whole. fast: Sera's, who has never had the patience */
  run: { one: 0, two: 0.95, up: 1.75, three: 3.2, end: 5.6 }, fast: { one: 0, two: 0.6, up: 1.1, three: 1.3, end: 3.6 },
  hers: [0.28, 1.36, 1.25], point: [0.4, 1.72, 0.62], near: 1.42, apart: [0.35, null, 2.5, Math.PI],   // where you hold it out to her · where your hand is as the third one stops, and how near you are · where you are when it is over
  scenes: {
    spared: {
      you: [0, null, 2.3, Math.PI], party: [[2.0, null, 3.5], [-1.3, null, 4.1], [1.0, null, 4.7]], gap: 0.4,
      shots: {
        meet: { from: [3.7, 1.75, 3.5], to: [-0.1, 1.5, 0.9], fov: 40, push: 0.08 },
        her: { from: [0.8, 2.42, 1.75], to: [0, 2.36, 0], fov: 33, push: 0.05 },
        you: { from: [-0.8, 2.42, 0.5], to: [0.04, 2.38, 2.3], fov: 33, push: 0.05 },
        bout: { from: [4.0, 1.5, 1.7], to: [0, 1.42, 1.15], fov: 42, push: 0.04 },
        wait: { from: [-1.5, 1.05, 0.15], to: [0.05, 1.95, 2.2], fov: 46, push: 0.12 },
        third: { from: [2.2, 1.95, 1.9], to: [0, 1.78, 0.35], fov: 38, push: 0.08 },
        near: { from: [1.35, 2.4, 1.15], to: [0, 2.32, 0.05], fov: 34, push: 0.05 },   // (the two of them, with the tip of her own blade at her collar; and again with the class cheering behind her)
        kids: { from: [0.9, 1.42, 1.15], to: [-2.9, 1.12, 0.75], fov: 40, push: 0.05 },
        class: { from: [2.9, 2.0, 8.4], to: [0, 1.7, 0.5], fov: 42, push: 0.06 },
        wide: { from: [6.0, 6.2, 13.5], to: [0, 3.6, -3], fov: 50, push: -0.12 },
      },
      beats: [
        { shot: 'meet', act: 'meet', for: 1.7 },
        ilsa('That is mine.', { shot: 'her' }),
        you('You left it on my hook.', { shot: 'you' }),
        ilsa('I was saying goodbye. You were supposed to notice.', { shot: 'her' }),
        you('I noticed. I was late.', { shot: 'you', gap: 0.9 }),
        ilsa('Guard up. You always drop it when you are tired.', { shot: 'bout', act: 'guard', gap: 0.2 }),
        { ask: 'one' }, { act: 'one', for: 0.75 },
        { ask: 'two' }, { act: 'two', for: 0.85 },
        { shot: 'wait', act: 'wait', for: 2.3 },
        { ask: 'three' },
        { shot: 'third', act: 'three', for: 1.9 },
        ilsa('...Fine. That one is yours.', { shot: 'near', gap: 0.7 }),
        pell('Again! Do it again!', { shot: 'kids', act: 'cheer', gap: 0.3 }),
        ilsa('Do not get used to it.', { shot: 'near', gap: 0.6 }),
        ilsa('From the top. Joss, that means you. One.', { shot: 'class', act: 'class', gap: 0.1 }),
        { act: 'all', for: 1.2 },
        { shot: 'wide', for: 5.2 },
      ],
    },
    struck: {
      you: [0, null, 0, 0], party: [[1.9, null, -0.9], [-3.4, null, 1.2], [3.4, null, 1.2]], gap: 0.4,
      shots: {
        meet: { from: [3.4, 1.85, -2.3], to: [-0.3, 1.25, 2.8], fov: 46, push: 0.06 },
        kids: { from: [0.15, 1.5, 2.1], to: [-0.45, 1.12, 4.7], fov: 36, push: 0.05 },
        you: { from: [1.5, 1.95, 1.5], to: [0, 2.22, 0], fov: 34, push: 0.05 },   // (from the side the blade isn't on)
        front: { from: [2.9, 1.7, 7.6], to: [0, 1.6, 0.6], fov: 40, push: 0.05 },
        wait: { from: [-1.3, 1.0, 2.1], to: [0.1, 2.0, 0], fov: 46, push: 0.1 },
        wide: { from: [6.0, 6.2, 13.5], to: [0, 3.6, -3], fov: 50, push: -0.12 },
      },
      beats: [
        { shot: 'meet', act: 'meet', for: 2.0 },
        pell('That is not your saber.', { shot: 'kids', gap: 0.6 }),
        you('No. It was Ilsa\'s.', { shot: 'you', gap: 0.7 }),
        pell('Was she good?', { shot: 'kids', gap: 0.5 }),
        you('She was faster than me. She taught me this.', { shot: 'you', act: 'guard', gap: 0.5 }),
        { shot: 'front', ask: 'one' }, you('One.', { act: 'one', for: 0.9, gap: 0 }),
        { ask: 'two' }, you('Two.', { act: 'two', for: 0.9, gap: 0 }),
        you('And wait for it.', { shot: 'wait', act: 'wait', gap: 0.8 }),
        pell('What are we waiting for?', { shot: 'kids', gap: 0.9 }),
        you('To see if you need the third one.', { shot: 'wait', gap: 1.0 }),
        { ask: 'lower' },
        { shot: 'front', act: 'lower', for: 2.6 },
        { shot: 'wide', for: 4.6 },
      ],
    },
  },
  high: { spared: { at: [0.24, 2.84, 2.42], left: [0.1, 2.74, 2.4] }, struck: { at: [-0.24, 2.84, -0.1], left: [-0.1, 2.74, -0.08] } },   // where his hands are, waiting for the third
  early: { spared: 'Early.', struck: '' },   // (F, while she is waiting for it)
  lost: 15,             // s a co-op partner waits on a host who has gone quiet, before it goes on without them
};
