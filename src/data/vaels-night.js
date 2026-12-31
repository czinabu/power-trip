// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NIGHT VAEL CAME: chapter 10 of CROSSED OUT (data/campaign-six.js). The Jedi's Ember Academy (data/missions-jedi.js academy-vael) from
// the other side of the door. Played by game/vaels-night.js on the same forge floor, a few minutes ahead of the Jedi; the duel's twist is
// game/twists/thedoor.js. The ground is the forge's own, so a place here is a place there.
//
// What the Jedi's story believes: the Knight cut the locks, three children lifted a crane, and the overseer got away in the smoke. What it
// doesn't know is that somebody went before them and made it easy. Vexis let them come: he wanted one old man more than thirty children, and
// he isn't proud of it. Nobody excuses the cells.
//
// Must agree with the Jedi's: the crane comes down across the north lane and the children put their hands up (game/twists/lift.js); all
// thirty get out; the door only shuts from Vael's side; he is taken alive (data/last-ship.js). And with Six's own: nobody says he or she of
// Six or of a child, Vael doesn't know who this is until the end, and he doesn't say what he did: that is chapter 11.

import { LEVELS } from './levels.js';
import { DOOR } from './last-ship.js';

export const VNIGHT_ID = 'night-vael-came';
const VEXIS = 'DARTH VEXIS', YOU = 'YOU', VAEL = 'MASTER VAEL', KNIGHT = 'BEHIND THE DOOR', KID = 'A VOICE IN THE CELL';
const say = (who, line, o) => ({ who, say: line, ...o });

/* THE CELLS: a block, where its door is, which way it looks, who guards it and who is in it (seed: which of the crowd's children) */
export const CELLS = [
  { id: 'west', at: [-21, -11.4], yaw: 0.9, seeds: [11, 14, 17], guards: { grunt: 2 },
    talk: [say(KID, 'Are you the one who\'s coming?'), say(YOU, 'No.'), say(KID, 'Is somebody coming?'), say(YOU, 'Tonight. When this door falls down, run for the cold light.')] },
  { id: 'south', at: [0, -11.6], yaw: 0, seeds: [12, 15, 18], guards: { grunt: 1, blaster: 2 },
    talk: [say(YOU, 'What\'s your name?'), say(KID, 'Four-eleven.'), say(YOU, 'Before that.'), say(KID, 'Nobody\'s asked. Kit.'), say(YOU, 'Say it when they open the door, Kit. They\'ll write it down.')] },
  { id: 'east', at: [20, -11], yaw: -0.9, seeds: [13, 16, 19], guards: { grunt: 2, lancer: 1 },
    talk: [say(KID, 'You\'ve got a red one. The man who took us had a red one.'), say(YOU, 'I know.'), say(KID, 'Then why are you breaking the lock?'), say(YOU, 'I\'m not breaking it. I\'m only making it easy.')] },
];
export const HUD = {
  clear: 'NOBODY RINGS THE BELL', talk: 'SPEAK THROUGH THE BARS', lock: 'WEAKEN THE LOCK',
  crane: 'HOLD THE CRANE UP', cover: 'THEY HAVE SEEN YOU', under: 'THEY ARE UNDER IT', hide: 'GET INTO THE SMOKE',
  door: 'GO TO THE LAST DOOR',
};
export const WORDS = {
  start: [say(VEXIS, 'Two Jedi on the ridge, Six. One of them is Oren.'), say(VEXIS, 'He is to get as far as the last door, and nobody is to stop him on the way. I have not told the overseers. They would only write it down.'),
    say(YOU, 'And the thirty?'), say(VEXIS, 'I can have thirty children, or I can have one old man. Go and see to the locks.')],
  one: [say(VEXIS, 'Not so that it shows. A Knight likes to think that the lock was hard.')],
  come: [say(YOU, 'They\'re here.'), say(VEXIS, 'Then be nobody.')],
  crane: [say(VEXIS, 'The crane has come down across the lane. That was not me.'), say(YOU, 'There are children in front of it.')],
  hands: [say('ONE OF THE THIRTY', 'It moved! Did you see? It moved!')],
  through: [say('ONE OF THE THIRTY', 'We did it. We lifted it!'), say(YOU, 'Yes. You did.')],
  vael: [say(VAEL, 'Is somebody there?')],
  door: [say(VEXIS, 'Come to the hangar, Six. I should like you to see how he does this.')],
};

/* THE CRANE, across the lane where the Jedi's comes down (data/missions.js academy) */
export const CRANE = {
  at: [0, 16], long: 11, low: 0.8, up: 3.5, spot: [-9.4, 13.2], r: 3.2,   // · where you stand in the smoke, and how near it you must be
  lift: 11, sink: 0.035,   // s of holding it takes · how fast it settles while you don't (three children are holding on)
  waves: [{ w: 0.16, group: { grunt: 2 } }, { w: 0.55, group: { grunt: 2, blaster: 1 } }], from: [[-15, 1], [-6.5, 5], [-19, 6]],
  kids: [[-1.5, 12.7], [0, 12.4], [1.5, 12.7]], walk: 3.0, to: 28, after: [1.1, 2.4],   // · how fast they go · how far · s behind them the Knight comes, and then Vael
  stop: [0.8, 21.5],                                                                    // where he turns round and looks into the smoke
};
export const GO = { at: [2.2, 27.6], r: 4.6 };

/* THE LAST DOOR, from his side of it. The hangar's own frame (data/last-ship.js): the middle of the sill, and -z out to the forge */
const D = { x: DOOR.at[0], y: 0, z: DOOR.at[1], yaw: 0 };
export const SLIT = DOOR.hold.slit;
export const FELL = {
  at: D, you: [-3.4, null, -5.2, 0.9], party: [[-5, null, -6], [-6, null, -5], [-5, null, -7]], out: [-1.4, -7.4, 0], gap: 0.5,
  vael: [0, -2.2, Math.PI], vexis: [0.9, -4.9, 0.1], away: [7, -13],
  shots: {
    wide: { from: [-4.6, 2.4, -8.4], to: [0.3, 1.5, -2.6], fov: 48, push: 0.06 },
    vael: { from: [0.75, 1.7, -4.0], to: [0, 1.35, -2.2], fov: 36, push: 0.07 },
    vexis: { from: [-0.9, 2.1, -2.6], to: [0.9, 2.75, -4.9], fov: 40, push: 0.05 },
    you: { from: [-1.7, 2.05, -4.2], to: [-3.4, 2.02, -5.2], fov: 34, push: 0.05 },
    slit: { from: [-2.6, 0.9, -3.0], to: [0.2, 0.7, 0], fov: 40, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'vexis', who: VEXIS, say: 'Thirty, Oren.' },
    { shot: 'vael', who: VAEL, say: 'All thirty.', gap: 0.7 },
    { shot: 'slit', act: 'knock', who: KNIGHT, say: 'Vael!' },
    { shot: 'vael', who: VAEL, say: 'Go! Take them and go!', gap: 1.0 },
    { shot: 'slit', act: 'shut', for: 2.0 },
    { shot: 'vael', who: VAEL, say: 'The locks were half cut. And three children did not hold that crane.' },
    { shot: 'vexis', who: VEXIS, say: 'No.', gap: 0.7 },
    { shot: 'vael', who: VAEL, say: 'Who is that?' },
    { shot: 'you', for: 1.5 },
    { shot: 'vexis', who: VEXIS, say: 'Somebody who will sit with you, while I tell the Empire how you got in.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'Give him his blade back, Six. He is only polite without it.' },
    { shot: 'wide', act: 'go', for: 2.4 },
    { shot: 'vael', act: 'rise', who: VAEL, say: 'I don\'t want to hurt you. I want that door.', gap: 0.5 },
  ],
};
export const KNEES = {
  at: D, you: [-0.4, null, -5.4, 0.05], party: FELL.party, out: [-0.4, -6.4, 0], gap: 0.7,
  vael: [0, -2.7, Math.PI], vexis: { from: [-3.6, -13], to: [-3.2, -6.8] },
  shots: {
    wide: { from: [-4.4, 2.3, -7.8], to: [0, 1.4, -3.4], fov: 46, push: 0.05 },
    vael: { from: [0.7, 1.75, -4.4], to: [0, 1.35, -2.7], fov: 34, push: 0.09 },
    feet: { from: [-1.7, 0.7, -4.2], to: [-0.4, 0.35, -5.4], fov: 38, push: 0.04 },
    you: { from: [0.75, 2.0, -3.9], to: [-0.4, 2.12, -5.4], fov: 34, push: 0.07 },
    vexis: { from: [-1.1, 2.1, -3.5], to: [-3.2, 2.7, -6.8], fov: 40, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.6 },
    { shot: 'vael', who: VAEL, say: 'You had my back in front of you. More than once.' },
    { shot: 'you', who: YOU, say: 'I know.', gap: 0.8 },
    { shot: 'feet', for: 1.4 },
    { shot: 'vael', who: VAEL, say: 'Heel first, and then you wait. I used to teach that to the small ones, so that they could get past a door at night.', gap: 0.6 },
    { shot: 'vael', who: VAEL, say: 'He never taught you that.' },
    { shot: 'you', who: YOU, say: 'No.', gap: 0.7 },
    { shot: 'vael', who: VAEL, say: 'What is your name?', gap: 1.2 },
  ],
  took: [{ shot: 'you', who: YOU, say: 'I\'ve got the page. You wrote it down, and then you crossed it out.', gap: 1.4 }],
  burned: [{ shot: 'you', who: YOU, say: 'I burned the page. You\'d crossed it out already.', gap: 1.4 }],
  close: [
    { shot: 'vael', for: 1.6 },
    { shot: 'vael', who: VAEL, say: 'The farmhouse.', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'Thirty nights.', gap: 1.6 },
    { shot: 'vexis', act: 'come', for: 1.6 },
    { shot: 'vexis', who: VEXIS, say: 'Ah. You have met.', gap: 1.0 },
    { shot: 'vexis', who: VEXIS, say: 'Bring him up, Six. The stairs are steep, and he will want an arm.', gap: 0.9 },
    { shot: 'wide', for: 2.4 },
  ],
};

const HOME = LEVELS[1];
export const VNIGHT_MISSION = {
  id: VNIGHT_ID, title: 'THE NIGHT VAEL CAME', heroes: ['jedi'], story: 'crossed', order: 10, rank: 2, campaignOnly: true, routes: false,
  blurb: 'the Jedi come for the thirty children, and you go ahead of them and make it easy',
  level: { ...HOME, name: 'CROSSED OUT — THE NIGHT VAEL CAME', sub: 'The forge under the academy. Two Jedi on the ridge.', lastShip: true, finds: false, waves: [], hazards: {} },
  start: [-6, -21.5, 0], kit: 6,
  objectives: [
    { kind: 'nightcells', title: 'SEE TO THE LOCKS', music: 'battle', task: 'Three cells, and nobody rings the bell' },
    { kind: 'nightcrane', start: [-12, 6, 0.4], title: 'BE NOBODY', music: 'battle', task: 'Hold up the crane from the smoke' },
    { kind: 'nightdoor', start: [-3, 21, 0.2], title: 'THE LAST DOOR', music: 'calm', task: 'Go to the hangar' },
    { kind: 'duel', start: [DOOR.at[0] - 1.4, DOOR.at[1] - 9.4, 0], title: 'KEEP HIM HERE', music: 'duel', task: 'He only wants the door',
      foe: 'acolyte', name: VAEL, form: 'soresu', kicker: 'WHO WAS COMING', line: 'Let me by. Please.', hp: 3.0, dmg: 0.7, scale: 1.04, tint: 0xd2c4a2, at: [DOOR.at[0], DOOR.at[1] - 5.2],
      duel: { block: 0.86, posture: 170, feint: 0, chain: 2, counter: 0.4 }, rage: 0.35, rageDuel: { chain: 2, counter: 0.5 }, yields: 'vaelknees',
      twist: { kind: 'thedoor', wheel: [DOOR.at[0] - 4.1, DOOR.at[1] - 1.5], fight: [6.5, 4.5], ward: 0.2, back: 1, turn: 60, open: 2.8, speed: 2.3, raise: 5, mend: 0.1,
        named: 'HE ONLY WANTS THE DOOR', kicker: 'HE WILL TURN HIS BACK ON YOU', line: { jedi: 'He turns every cut. Stop him when he goes for the wheel.' } } },
  ],
  done: 'Thirty children are away. There is an old man on the stairs, and he keeps looking at your feet.',
};
