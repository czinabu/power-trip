// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET HOUSE: chapter 7 of CROSSED OUT (data/campaign-six.js). High in the cedars of Thane there is a house of people who use the
// Force and take no side. Vexis sends Six to ask whether they would hide nine children for a while. Played by game/quiet-house.js on its
// own ground (world/arenas/recuts/quiet-house.js; the places are CUT_SPOTS.house).
//
// It is there so that "stay out of it" is not the clever answer. They are kind, and calm, and they mean it. Last winter the Empire came
// to the village under their hedge to ask where the House was. Nobody in the village told. It was burned, and the people in it came up the
// hill and knocked, and the House sat still until the knocking stopped. The Keeper gave that order and has not slept since.
//
// Six leaves the blade on their shelf, so the fight in the village starts without one. Nobody in the House does anything cruel, and nobody
// in it lies. They may never be played for fools. Six is never he or she, and nor is One. It ends at the broken gate: chapter 8 is the Keeper.

import { CUT_SPOTS } from './recuts.js';

export const HOUSE_ID = 'quiet-house';
const P = CUT_SPOTS.house, VEXIS = 'DARTH VEXIS', YOU = 'YOU', MIREN = 'MIREN', KEEPER = 'THE KEEPER', OLLA = 'OLLA', BRANT = 'BRANT', PIP = 'PIP';
const say = (who, line, o) => ({ who, say: line, ...o });

/* THE WATER: a full bowl, held in the air in front of you, and the walk from the spring to the ring. Over `calm` m/s it spills */
export const WATER = { fill: 1.6, calm: 3.4, spill: 0.2, back: 0.22, near: 3.0 };   // s to fill · m/s · of it a second, for each m/s over · less than this left and you go again · m from the seat to set it down
/* SITTING STILL: how long you do nothing for, in s. Any key you touch starts it again. After `nag` s it is let go anyway */
export const SIT = { still: 9, nag: 45 };
// the knocking: what is left of it in the place, and it is louder nearer the gallery
export const KNOCK = { every: [1.5, 2.6], far: 34, tell: 1.6 };
export const FIGHT = {
  waves: [{ grunt: 3 }, { grunt: 3, blaster: 1 }, { grunt: 2, blaster: 2, lancer: 1 }],   // the first two by hand
  call: 1, hold: 1.0, fly: 0.85,         // after which of them the blade is called for · s held · s it takes to come
  gap: 4, left: 1,                       // s at least between them · how many may still be standing
};
export const HUD = { water: 'WALK SLOWLY', fill: 'FILL A BOWL AT THE SPRING', again: 'SPILLED · FILL IT AGAIN', set: 'SET IT DOWN BY THE EMPTY SEAT', sit: 'SIT DOWN WITH THEM', still: 'DO NOTHING', moved: 'YOU MOVED', knock: 'SOMEBODY IS KNOCKING', shutter: 'OPEN THE SHUTTERS',
  look: 'LOOK AT WHAT IS LEFT', bare: 'YOUR BLADE IS ON THEIR SHELF', call: 'CALL IT', lit: 'KEEP THEM OFF THE CELLAR', up: 'TAKE THEM UP THE HILL' };

export const WORDS = {
  start: [say(VEXIS, 'Leave your hood down and walk. They have never hurt anybody. Remember that I said so.')],
  water: [say(MIREN, 'There is a bowl at the spring. Somebody in the ring is thirsty. You needn\'t use your hands.')],
  spilled: [say(MIREN, 'Again. Nobody is waiting for you to be quick.')],
  walk: [say(YOU, 'Is this a test?'), say(MIREN, 'It\'s water.')],
  set: [say(MIREN, 'There. Now sit with us. That seat is always empty. We keep it for whoever comes.')],
  // sitting, and you will not keep still
  moved: [say(MIREN, 'You moved. It\'s all right. Everybody does.')],
  hands: [say(MIREN, 'Take your hands off everything.')],
  knock: [say(YOU, 'There. Again.'), say(MIREN, 'You can sit back down, you know. It does stop.')],
  // the three signs in the village, and what Six makes of each
  signs: [
    [say(YOU, 'Somebody marked the nights, by the door. Nine of them.'), say(YOU, 'I know what that is for.')],
    [say(YOU, 'Buckets, from the well to here. They were still trying to put it out.')],
    [say(YOU, 'It says: a thousand credits to whoever tells us where the House in the trees is.'), say(YOU, 'There are strips to tear off, with the number on. Nobody has torn one off.')],
  ],
  all: [say(VEXIS, 'They were asked every day for nine days. And not one of them told, Six. Not one.')],
  hatch: [say(OLLA, 'Are you from up there?'), say(YOU, 'No.'), say(OLLA, 'Then you can come closer.'), say(BRANT, 'They\'re back for the metal. Every tenth day. Have you got anything on you?'), say(YOU, 'I left it on a shelf.'), say(PIP, 'Why?')],
  bare: [say(BRANT, 'Get down, Pip. Shut it, shut it.')],
  watch: [say(YOU, 'They are at the window. All of them.'), say(BRANT, 'They always are.')],
  call: [say(VEXIS, 'You do not have to go and fetch it, Six. It is yours. Call it.')],
  called: [say(YOU, 'Mine.')],
  won: [say(OLLA, 'We can\'t stay down there another winter.'), say(YOU, 'No. You\'re coming up the hill with me.'), say(BRANT, 'We tried the hill.'), say(YOU, 'I know. I heard you.')],
};

/* AT THE GATE. Its frame: the middle of the gateway, +z out onto the path */
const A = { x: P.gate[0], y: P.top, z: P.gate[1], yaw: 0 };
export const ARRIVE = {
  at: A, you: [0.7, null, 3.5, Math.PI], party: [[2.6, null, 3.8], [-2.2, null, 4.2], [0.4, null, 5.4]], out: [0, 3.6, Math.PI], gap: 0.5, miren: [-0.35, 1.25, 0.3], inside: [-1.1, -3.4], shelfyou: [-3.0, null, 2.0, Math.PI + 0.15],
  shots: {
    wide: { from: [6.4, 2.3, 7.6], to: [-0.4, 1.9, 0.6], fov: 48, push: 0.07 },
    her: { from: [1.35, 2.2, 3.0], to: [-0.35, 1.98, 1.2], fov: 36, push: 0.05 },
    you: { from: [-1.35, 2.15, 1.5], to: [0.7, 1.95, 3.5], fov: 38, push: 0.05 },
    shelf: { from: [-1.7, 2.1, 2.5], to: [-4.5, 1.75, 0.6], fov: 42, push: 0.08 },
    hand: { from: [-1.3, 2.25, 1.9], to: [-3.3, 1.75, 0.8], fov: 40, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'her', who: MIREN, say: 'You walked. Most people land.' },
    { shot: 'you', who: YOU, say: 'I was told that it was quiet up here.' },
    { shot: 'her', who: MIREN, say: 'It is. I\'m Miren. I do the gate. What did you come to ask?', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'There are nine children. Somebody may be coming to count them. He wants to know if they could be here that day.' },
    { shot: 'her', who: MIREN, say: 'That\'s for the Keeper. Come in and be quiet with us first. It helps, with the asking.', gap: 0.9 },
    { shot: 'shelf', who: MIREN, say: 'But that stays out here. Whatever it is, and whoever you are.' },
    { shot: 'shelf', who: YOU, say: 'There are eleven on there.' },
    { shot: 'her', who: MIREN, say: 'Nobody ever came out and wanted theirs back.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'I don\'t put it down.' },
    { shot: 'her', who: MIREN, say: 'I know. You can always tell. It will be here. Nobody touches anything.', gap: 0.5 },
    { shot: 'hand', act: 'shelf', ask: 'leaveblade' },
    { shot: 'hand', act: 'put', for: 1.7 },
    { shot: 'her', who: MIREN, say: 'Is your hand cold?' },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 0.8 },
    { shot: 'her', who: MIREN, say: 'It goes away.', act: 'in', gap: 1.0 },
  ],
};
/* IN THE RING. Its frame: the empty seat, +z away from the ring */
export const RING = {
  at: { x: P.seat[0], y: P.top, z: P.seat[1], yaw: 0 }, you: [0, null, 0, Math.PI], party: [[2.4, null, 1], [-2.4, null, 1], [0, null, 2.6]], out: [1.6, 1.4, 0], gap: 0.6, high: 0.5, miren: [1.9, -1.1],
  shots: {
    wide: { from: [6.6, 2.9, 4.6], to: [-0.4, 1.0, -2.6], fov: 50, push: 0.05 },
    you: { from: [1.05, 1.75, -2.1], to: [0, 1.45, 0], fov: 38, push: 0.16 },
    her: { from: [0.15, 1.7, 0.9], to: [1.9, 1.35, -1.1], fov: 40, push: 0.05 },
  },
  beats: [
    { shot: 'wide', act: 'sit', for: 1.8 },
    { shot: 'her', who: MIREN, say: 'You don\'t reach for it here. You let it go by. Don\'t do anything at all.', gap: 0.4 },
    { shot: 'you', act: 'still', wait: 'still', for: 0.5 },
    { shot: 'you', act: 'heard', for: 2.2 },
    { shot: 'you', who: YOU, say: 'Somebody is knocking.' },
    { shot: 'her', who: MIREN, say: 'No. It\'s only what\'s left of it.' },
    { shot: 'you', who: YOU, say: 'What is left of what?', gap: 0.7 },
    { shot: 'her', who: MIREN, say: 'It takes most people a year to hear that.', gap: 1.4 },
  ],
};
/* AT THE SHUTTERS. Its frame: where you stand on the gallery, −z back into the garden, +z out over the hedge */
export const VIEW = {
  at: { x: P.gallery.at[0], y: P.top + P.gallery.up, z: P.gallery.at[1], yaw: 0 }, you: [0, null, 0.1, 0], party: [[1.6, null, -0.6], [-2.4, null, -0.6], [2.6, null, -0.8]], out: [0, -0.4, Math.PI], gap: 0.7, miren: [-2.1, -0.5],
  shots: {
    back: { from: [0.95, 2.75, -2.9], to: [0.1, 1.5, 6], fov: 56, push: 0.05 },
    out: { from: [0, 2.5, 1.7], to: [-6, -6.6, 32], fov: 56, push: 0.1 },
    far: { from: [-0.4, 2.6, 1.7], to: [-12, -6.8, 34], fov: 34, push: 0.06 },
    you: { from: [-1.0, 2.15, 1.15], to: [0, 1.98, 0.1], fov: 46, push: 0.05 },
    her: { from: [-0.55, 2.2, 0.75], to: [-2.1, 1.92, -0.5], fov: 42, push: 0.05 },
  },
  beats: [
    { shot: 'back', act: 'open', for: 2.2 },
    { shot: 'out', for: 1.8 },
    { shot: 'you', who: YOU, say: 'There is a village.' },
    { shot: 'her', who: MIREN, say: 'There was.', gap: 0.8 },
    { shot: 'far', who: YOU, say: 'When?' },
    { shot: 'far', who: MIREN, say: 'In the winter. It was one night. You could have read by it.' },
    { shot: 'you', who: YOU, say: 'You heard them.' },
    { shot: 'her', who: MIREN, say: 'They came up the hill. They knocked, and we sat. The Keeper said to sit.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'You can lift a bowl of water without your hands. All of you can.' },
    { shot: 'her', who: MIREN, say: 'And if we lift one thing for one side, then we have a side. And they come up here, and nobody is left who hasn\'t one.' },
    { shot: 'you', who: YOU, say: 'Did it work?', gap: 0.9 },
    { shot: 'her', who: MIREN, say: 'We\'re all still here.', gap: 1.6 },
    { shot: 'out', who: YOU, say: 'I want to go down there.' },
    { shot: 'her', who: MIREN, say: 'It isn\'t locked. It\'s only that nobody has asked.', gap: 1.4 },
  ],
};
/* AND BACK AT THE GATE, shut, with three people behind you */
export const KNOCKING = {
  at: A, you: [0.35, null, 1.25, Math.PI], party: [[2.4, null, 4.2], [-2.6, null, 4.6], [0.4, null, 6]], out: [0.35, 2.6, Math.PI], gap: 0.6,
  three: [[-1.7, 3.5], [1.9, 3.7], [0.95, 3.2]], miren: [-1.5, -2.6], keeper: [0, -4.6], folk: [[-3.6, -4.8], [-2.4, -5.8], [2.5, -5.4], [3.9, -4.6], [1.3, -6.6]], first: [-5.3, 1.75],
  shots: {
    wide: { from: [6.2, 2.4, 8.2], to: [-0.1, 1.9, 0.8], fov: 48, push: 0.06 },
    you: { from: [-1.5, 2.1, 0.42], to: [0.35, 1.95, 1.3], fov: 42, push: 0.05 },
    door: { from: [1.7, 2.2, 2.9], to: [-0.2, 1.95, 0], fov: 40, push: 0.05 },
    three: { from: [-0.6, 2.1, 0.75], to: [-0.05, 1.5, 3.7], fov: 54, push: 0.05 },
    tear: { from: [-1.75, 1.5, 2.75], to: [0.2, 1.95, 0.2], fov: 50, push: 0.12 },
    in: { from: [1.5, 2.5, 4.0], to: [-0.1, 1.7, -4.4], fov: 46, push: 0.07 },
    keeper: { from: [0.55, 2.2, -1.9], to: [0, 2.05, -4.6], fov: 36, push: 0.06 },
    back: { from: [-0.85, 2.35, -3.4], to: [0.3, 1.85, 1.25], fov: 44, push: 0.05 },
    out: { from: [-2.2, 2.2, 3.7], to: [-4.7, 1.85, 1.0], fov: 44, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.4 },
    { shot: 'you', act: 'reach', ask: 'knockhouse' },
    { shot: 'door', act: 'knock', for: 2.4 },
    { shot: 'door', who: YOU, say: 'There are three of them. One is a child.' },
    { shot: 'door', who: MIREN, say: 'I know. We saw.' },
    { shot: 'you', who: YOU, say: 'Then open it.', gap: 1.0 },
    { shot: 'door', who: MIREN, say: 'I\'m sorry. I really am.', gap: 0.9 },
    { shot: 'three', who: OLLA, say: 'That\'s what they said the last time. It\'s a good thick door.', gap: 0.7 },
    { shot: 'you', who: VEXIS, say: 'I stood there once, with One by the hand. It was raining. They were very kind about it.' },
    { shot: 'you', who: YOU, say: 'What did you do?' },
    { shot: 'you', who: VEXIS, say: 'I was polite, and I went home. I have been sorry ever since. Do not be polite, Six.', gap: 0.8 },
    { shot: 'tear', act: 'grip', ask: 'teargate', hold: true, time: 2.2 },
    { shot: 'tear', act: 'burst', for: 1.9 },
    { shot: 'in', act: 'in', for: 2.2 },
    { shot: 'keeper', who: KEEPER, say: 'You have let the cold in.' },
    { shot: 'back', who: YOU, say: 'There are three. There were more.' },
    { shot: 'keeper', who: KEEPER, say: 'Forty-three. I counted the hands. I count them every night.', gap: 0.8 },
    { shot: 'back', who: YOU, say: 'Then you could hear them.' },
    { shot: 'keeper', who: KEEPER, say: 'I am the only one here who still can. That is what I am for.', gap: 0.9 },
    { shot: 'in', act: 'three', who: KEEPER, say: 'Take them in to the fire, Miren.', for: 3.2 },
    { shot: 'keeper', who: KEEPER, say: 'They will be followed. Everybody is. And then somebody has to stand in that gate, now that it does not shut.', gap: 0.6 },
    { shot: 'back', who: YOU, say: 'Good.' },
    { shot: 'keeper', who: KEEPER, say: 'You think that it should be me.', gap: 1.0 },
    { shot: 'out', act: 'first', for: 2.4 },
    { shot: 'out', who: KEEPER, say: 'The first one on the shelf is mine. I have not touched it for eight years.', gap: 1.8 },
  ],
};

export const HOUSE_MISSION = {
  id: HOUSE_ID, title: 'THE QUIET HOUSE', heroes: ['jedi'], story: 'crossed', order: 7, rank: 2, campaignOnly: true, routes: false,
  blurb: 'a house where nobody takes a side, and what you can see from its shutters',
  level: { name: 'CROSSED OUT — THE QUIET HOUSE', sub: 'The high cedars, Thane. The end of a cold spring.', arena: 96, floor: 0x7a7c62, fog: 0xbccac6, sky: 0x7ea0b8, layout: 'holdfast', cut: HOUSE_ID, waves: [], hazards: {} },
  start: P.start, kit: 6,
  objectives: [
    { kind: 'housegate', title: 'FIND THE HOUSE', music: 'calm', task: 'Follow the path to the gate' },
    { kind: 'houseday', start: [0, -14, Math.PI], title: 'BE QUIET WITH THEM', music: 'calm', task: 'Do what they do' },
    { kind: 'housevalley', start: [0, -1, 0], title: 'GO DOWN THE HILL', music: 'calm', task: 'Go through the hedge and look at the village' },
    { kind: 'housestand', start: [3, 25, 0], title: 'STAND IN FRONT OF THEM', music: 'battle', task: 'Keep the Empire off the cellar' },
    { kind: 'houseknock', start: [3, 25, Math.PI], title: 'KNOCK', music: 'infiltrate', task: 'Take them up to the House' },
  ],
  done: 'They never did anything wrong. They never did anything.',
};
