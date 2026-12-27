// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE YEAR LATER, ON THE VORRAN YARDS: how the ARC trooper's story ends, after the last fight (played by game/docks.js). None of it is
// told over a picture: it is the start of a shift, on the docks where eight years of hiding were spent (data/campaign-trooper.js
// siege), and you walk down them past whoever your choices have left there, to the big door. Edit freely.
//
// THE IDEA. "You feel my hand, you go" (data/midnight.js) was a thing one brother said to another ten minutes before he was
// taken. Brought home, he says it again. Buried, his helmet hangs by the door, and it is Vant's hand.
//
//   walk     from the gate of the yard to the door: who has something to say as you pass (at: m from the door's frame; r: how near),
//            and which choice says what. No words for an answer: they aren't there · must: the door waits for this one
//   scenes   what happens at the door, by what became of him (game/beats.js). `ask` is F, by the names in data/handwork.js HAND_WORDS
// The frame: the door is at -z, +x to the right of whoever faces it.

import { MISSION_WORLDS } from './worlds.js';

const CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', BRISK = 'BRISK', VORN = 'CAPTAIN VORN', KAST = 'GENERAL KAST', HAMMER = 'HAMMER', BRO = 'YOUR BROTHER', HERO = 'YOU';
const you = (say, o) => ({ who: HERO, say, ...o }), bro = (say, o) => ({ who: BRO, say, ...o }), vant = (say, o) => ({ who: VANT, say, ...o });

// the yards on a clear morning: the rain has gone over, and the deck is still wet
const Y = MISSION_WORLDS.shipyard;
export const DOCKS_WORLD = { ...Y,
  sky: { painted: true, top: 0x4c80b8, mid: 0xb4cce0, horizon: 0xffd49c, below: 0xc0a898, bands: 16,
    sun: { el: 0.12, color: 0xfff4d4, halo: 0xffc890, size: 32 }, streaks: { color: 0xfff0d8, count: 18 },
    cumulus: { count: 16, lit: 0xfff0d8, mid: 0xf0c4a8, shade: 0x9ca4c0, rim: 0x7c94bc, lo: 0.08, hi: 0.7, size: 92, seed: 23 } },
  backdrop: Y.backdrop.map(b => b.kind === 'towers' ? { ...b, color: 0x8c98a8, color2: 0xa8a098, windows: 0xffe0b0 } : b.kind === 'stacks' ? { ...b, color: 0x8c8c90, smoke: 0xc8c0b8, glow: 0xffb070 } : b),
  fog: 0xd8c4b4, fogStart: 0.9, fogEnd: 4.2, haze: undefined,
  light: { sun: 0xffdca4, sunI: 2.2, dir: [-26, 26, -30], hemiSky: 0xc4d8f4, hemiGround: 0x9c8874, fill: 1.0, rim: 0xffd8a0, rimI: 0.55 },
  floor: { ...Y.floor, base: 0x94989c }, outer: 0x9c9890, grade: { sat: 1.08, contrast: 1.03, shadow: 0xece8f4, high: 0xfff2dc },
  ground: { ...Y.ground, wear: 0x84888c, drift: 0xb4a894, foot: 0x5c6468, puddles: { n: 40, color: 0x7c9cb4, lit: 0xffdca8 } },
  ambient: null, mist: { color: 0xf0d8c0, count: 14, size: 11, opacity: 0.08 },
  warfront: { flyers: [{ kind: 'dropship', count: 2, alt: [40, 70], speed: [16, 24], every: [9, 16], color: 0xc8ccd0, color2: 0xb8643c }], epic: false },
  beats: { fog: 0xd8c4b4, fill: 1, tint: 0xffffff },
};
export const DOCKS_LEVEL = { name: 'THE VORRAN YARDS', sub: '', arena: 84, floor: 0x607078, fog: 0xd8c4b4, sky: 0x4c80b8, layout: 'shipyard', waves: [], hazards: {}, theme: DOCKS_WORLD, story: true, quiet: true };

export const DOCKS = {
  chapter: 'exegol', story: 'trooper', choice: 'marshal', color: 0xffc070,
  where: ['THE VORRAN YARDS', 'ONE YEAR LATER'],
  /* the cut: the order comes through once more over the last picture, thinner every time, and the shift's horn goes over it */
  cut: { hits: [0.5, 1.35, 2.05], third: 3.0, frames: 5 },
  hud: { title: 'START OF SHIFT', to: { home: 'WALK DOWN TO THE BIG DOOR', ended: 'WALK DOWN TO THE BIG DOOR' } },
  door: { x: 4.8, off: 2.5, wide: 4.4, high: 3.9 },   // the freighter's hold: where along its side · m from it to the scene's own middle · the door
  walk: { from: 34, to: [0.4, 1.1], reach: 2.4, by: [150, 45], pace: 0.45, wait: 13, hear: 9,   // m out from the door it starts · where the door is reached · s before it goes on by itself, alone and in a party · how fast you go (of a run) · m past somebody they still say it from · s at the door it waits for somebody still talking
    folk: [
      { who: KAST, at: [-4.2, 28], r: 8, by: 'halcyon',
        warned: 'I had eleven more who needed a roof. Your Captain said yes before I finished.',
        left: 'I still look for the rest of your batch. I will go on looking. I owe you that much.' },
      { who: VORN, at: [4.4, 20.5], r: 8, by: 'vorn', took: 'Manifest is right to the last crate. I counted it twice.', left: null },
      // (what you took at the end of THE HUNT: data/corps.js)
      { who: 'TALLY', at: [4.9, 13.4], r: 7, by: 'corps', arc: 'They put me on your old shift, ARC. I said I would have to grow into it.' },
      { who: 'STAVE', at: [4.9, 13.4], r: 7, by: 'corps', commando: 'Four handles on this crate, and there are four of us. You do the sum, Three.' },
      { who: BRISK, at: [-4.4, 14], r: 7.5, by: 'halcyon',
        warned: 'Forty-one of them on shift today, and I know every name.',
        left: 'The purge list came in. I read it. I am all right. Go on, you will be late.' },
      { who: CAPT, at: [3.6, 7.6], r: 9, by: 'marshal', must: true,
        home: 'Patch took mine out in the spring. It is so quiet, brother. I sleep like a cadet. Go on. He is on the door already.',
        ended: 'Patch took mine out in the spring. It is so quiet, brother. I keep waking up to check.' },
    ],
    crew: [[HAMMER, [-9.5, 6.5]], [HAMMER, [9.8, 15.5]]] },   // (and somebody to be busy)
  him: { home: { model: 'clone', color: 0x9a9c98, eye: 0x5ab8ff, cloth: 0xc9a040, variant: 4 }, at: { home: [-0.55, 0.15], ended: [-3.15, -0.35] } },
  peg: [-2.45, 2.0, -1.62],   // where his helmet hangs, if that is all there is of him
  helmet: { plate: 0xe4e2da, mark: 0xc9a040, visor: 0x07090c },   // white and gold again, the way it was before the order (data/allies.js BROTHER)
  scenes: {
    home: {
      gap: 0.45, you: [0.75, null, 0.55, -1.87], party: [[-2.6, null, 1.9, 2.6], [2.8, null, 1.7, -2.7], [0.6, null, 3.1, Math.PI]], out: [0.75, 0.55, Math.PI],
      shots: {
        wide: { from: [-3.6, 1.35, 3.7], to: [0.1, 1.75, -0.5], fov: 46, push: 0.07 },
        his: { from: [0.85, 2.12, -0.7], to: [-0.52, 1.98, 0.15], fov: 34, push: 0.07 },
        you: { from: [-0.95, 2.3, -0.75], to: [0.75, 2.12, 0.55], fov: 36, push: 0.05 },
        two: { from: [0.2, 1.95, -2.0], to: [0.1, 1.9, 0.5], fov: 48, push: 0.05 },
        hand: { from: [-1.35, 2.5, -0.85], to: [0.2, 2.02, 0.35], fov: 40, push: 0.08 },
        front: { from: [-1.55, 2.15, -1.9], to: [-0.12, 2.02, 0.4], fov: 40, push: 0.06 },
        out: { from: [1.9, 1.5, 4.7], to: [0, 2.1, -2.4], fov: 50, push: 0.12 },
      },
      beats: [
        { shot: 'wide', act: 'meet', for: 1.2 },
        { shot: 'his', ...bro('I heard it again last night.') },
        { shot: 'you', ...you('What did you say?') },
        { shot: 'his', ...bro('I said no.', { gap: 0.9 }) },
        { shot: 'you', ...you('And tonight?') },
        { shot: 'his', ...bro('Ask me in the morning.') },
        { shot: 'two', act: 'horn', ...bro('Big door, brother. That is a two man job.') },
        { ask: 'frontdoor' },
        { shot: 'front', act: 'front', for: 1.5 },
        { shot: 'hand', act: 'hand', for: 1.2 },
        { shot: 'front', ...bro('Right behind you, brother.') },
        { shot: 'out', act: 'open', for: 3.4 },
      ],
    },
    ended: {
      gap: 0.45, you: [-1.75, null, -0.45, Math.PI + 0.54], party: [[2.2, null, 1.9, -2.7], [3.0, null, 0.4, -2.2], [0.8, null, 3.1, Math.PI]], out: [0, 0.35, Math.PI],
      shots: {
        wide: { from: [2.9, 1.3, 3.3], to: [-1.7, 1.7, -0.9], fov: 46, push: 0.07 },
        helm: { from: [-2.4, 2.12, -0.3], to: [-2.45, 2.0, -1.62], fov: 34, push: 0.14 },
        you: { from: [-2.95, 2.2, -1.35], to: [-1.75, 2.1, -0.45], fov: 38, push: 0.05 },
        his: { from: [-1.45, 2.15, -1.45], to: [-3.1, 2.0, -0.35], fov: 36, push: 0.06 },
        two: { from: [0.3, 1.95, -1.9], to: [-2.2, 1.9, -0.35], fov: 44, push: 0.05 },
        hand: { from: [-1.35, 2.5, -0.85], to: [0.1, 2.02, 0.35], fov: 40, push: 0.08 },
        front: { from: [-1.55, 2.15, -1.9], to: [-0.12, 2.02, 0.4], fov: 40, push: 0.06 },
        out: { from: [1.9, 1.5, 4.7], to: [0, 2.1, -2.4], fov: 50, push: 0.12 },
      },
      beats: [
        { shot: 'wide', act: 'meet', for: 1.4 },
        { shot: 'helm', for: 2.0 },
        { shot: 'his', ...vant('Brisk cleans it when he thinks nobody is looking.') },
        { shot: 'you', ...you('He would have been early for this shift.') },
        { shot: 'his', ...vant('He would have been early, and told everyone.', { gap: 0.8 }) },
        { shot: 'two', act: 'horn', ...vant('Big door, brother. That is a two man job.') },
        { ask: 'frontdoor' },
        { shot: 'front', act: 'front', for: 1.5 },
        { shot: 'hand', act: 'hand', for: 1.2 },
        { shot: 'front', ...vant('Right behind you, brother.') },
        { shot: 'out', act: 'open', for: 3.4 },
      ],
    },
  },
  lost: 6,   // s a guest waits on the host's word before finishing it alone
};
