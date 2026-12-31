// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOEVER STAYS: chapter 12 of CROSSED OUT (data/campaign-six.js), for a Six who went back (`wall: back`). Played by game/whoever-stays.js
// in the rooms of data/seven.js, by day (the places are CUT_SPOTS.stays). The duel's twist is game/twists/whostays.js.
//
// One ship can make the road to Exegol, and it has nine seats. Four are taken: Vexis, One, Six, and Oren Vael in chains. So there are five
// for nine children, and Vexis has asked his oldest student to choose, because he finds that he can't.
//
// THE FIRST BLADE ("One") comes home here, behind a mask nobody has seen under. Never he or she. One is not cruel: One believes that
// everybody who was ever left was left by somebody kind, and that it is better done to their faces. One touches no child, and Six and One are asked the
// same thing by it: what do you do with the ones you can't carry? Six's answer is Vael's (put them in a house, tell them somebody is
// coming) with one thing changed: Six stays in the house. Nobody says which of them is right, and the ship leaves with six seats empty.
//
// Later chapters must agree with: Vexis, One and Vael are on Exegol; Six and all nine are alone at the academy; Vexis said three nights;
// Six would have no marks on the wall. "Two" was too slow at the river, a long time ago, and One was carried over it: that is all anybody says.

import { CUT_SPOTS } from './recuts.js';

export const STAYS_ID = 'whoever-stays';
const P = CUT_SPOTS.stays, VEXIS = 'DARTH VEXIS', YOU = 'YOU', ONE = 'THE FIRST BLADE', VAEL = 'MASTER VAEL', TOVE = 'TOVE', CLERK = 'THE CLERK';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = {
  stone: 'HELP TOMA HOLD IT UP', up: 'HOLD IT UP · ONE IS NOT LOOKING', let: 'LET GO · ONE IS LOOKING',
  see: 'STAY WHERE SEFA CAN SEE YOU', seen: 'SEFA CAN SEE YOU', lost: 'SEFA IS LOOKING FOR YOU',
  nod: 'TELL DOV WHEN', wait: 'WAIT', now: 'NOW',
  home: 'GO BACK TO THE LONG ROOM', rua: 'RUA HAS FOUND SOME CHALK', lamp: 'THE LAMP IS OUT', sit: 'SIT WITH THEM',
};
/* WHAT ONE ASKS OF THEM. stone: how long it must stay up, how fast it sinks and how fast you lift it (shares of its height a second), and how long One walks
   and looks · see: how far round Sefa sees, and how fast calm comes and goes · nod: the breath before each third swing, and how long it is not too late */
export const TRIAL = {
  stone: { secs: 11, sink: 0.17, lift: 0.42, walk: [2.6, 3.4], look: [1.5, 1.9], tell: 0.5, r: 6.5 },
  see: { secs: 13, half: 0.62, turn: 0.5, near: 2.2, far: 8.5, gain: 1.6, lose: 0.45 },
  nod: { beat: 0.75, waits: [0.9, 1.5, 0.6], open: 0.75, tries: 7 },
};
export const WORDS = {
  start: [say('BEX', 'There\'s a ship on the road. It\'s got nine seats, I counted through the window.'), say('SEFA', 'Is it for us?')],
  stone: [say(ONE, 'Toma. Hold that up until I say.'), say('TOMA', 'It\'s heavy.'), say(YOU, 'Don\'t look at it. Look at me.')],
  hands: [[say(ONE, 'Hands, Six.')], [say(ONE, 'I can feel you doing that.')], [say(ONE, 'Whose test do you think this is?')]],
  dropped: [say(ONE, 'Pick it up. Again.')],
  stoned: [say('TOMA', 'I did it. Did you see? I did it.'), say(ONE, 'I saw.')],
  see: [say(ONE, 'Sefa. Stand there. Don\'t move, whatever I do.'), say('SEFA', 'Where will Six be?'), say(YOU, 'Where you can see me.')],
  lost: [[say('SEFA', 'Six?')], [say('SEFA', 'I can\'t see you.')]],
  stood: [say(ONE, 'You didn\'t blink.'), say('SEFA', 'I wasn\'t looking at you.')],
  nod: [say(ONE, 'Dov. I swing three times. Be somewhere else for the third.'), say('DOV', 'How will I know when?'), say(YOU, 'Watch my hand.')],
  soon: [[say('DOV', 'Ow.'), say(ONE, 'Too soon. Again.')], [say(ONE, 'Again.')]], late: [[say(ONE, 'That was your shoulder. Again.')], [say(ONE, 'Again.')]],
  nodded: [say('DOV', 'It never touched me!'), say(ONE, 'No.')],
  home: [say('RUA', 'It\'s gone behind the smoke. I can\'t hear it any more.')],
  chalk: [say('RUA', 'Three nights. I can do the marks. I\'ve got the chalk.'), say(YOU, 'No marks.'), say('RUA', 'Then how will we know how long it\'s been?'), say(YOU, 'You ask me. I\'ll be here.')],
  lit: [say('SEFA', 'There.')],
};

/* THE CIRCLE. Every scene in the hall has its frame: the middle of it, +z back toward the long room */
const R = { x: P.ring[0], y: 0, z: P.ring[1], yaw: 0 };
const KIDS = [[-3.9, -3.1], [-2.9, -3.4], [-1.9, -3.2], [-0.95, -3.5], [0.05, -3.25], [1.05, -3.5], [2.0, -3.2], [3.0, -3.45], [3.95, -3.1]];   // (in a row, in the order of data/the-nine.js)
const PARTY = [[2.6, null, 4.4], [-2.6, null, 4.4], [0, null, 5.4]];
/* ONE COMES HOME */
export const MEET = {
  at: R, you: [1.2, null, 2.7, Math.PI], party: PARTY, out: [1.2, 3.4, Math.PI], gap: 0.5, kids: KIDS,
  one: [-3.6, -1.3, Math.PI / 2], walk: [2.4, -1.3], vexis: [5.2, 0.7, -1.9], leave: [13.4, 3.6],
  shots: {
    wide: { from: [-5.2, 2.6, 6.2], to: [0.2, 1.3, -1.8], fov: 50, push: 0.06 },
    one: { from: [-1.2, 2.0, 1.5], to: [-3.3, 2.08, -1.3], fov: 38, push: 0.05 },
    near: { from: [0.75, 2.1, 1.35], to: [2.4, 2.16, -1.3], fov: 34, push: 0.06 },
    vexis: { from: [2.7, 2.1, 2.2], to: [5.2, 2.5, 0.7], fov: 42, push: 0.05 },
    you: { from: [0.2, 2.05, 0.6], to: [1.2, 1.94, 2.7], fov: 38, push: 0.05 },
    rua: { from: [0.3, 1.5, -1.5], to: [0.55, 1.1, -3.3], fov: 44, push: 0.05 },
    row: { from: [-5.9, 2.1, 0.2], to: [1.2, 1.25, -2.9], fov: 44, push: 0.05 },
    kid: { from: [-1.4, 1.5, -1.6], to: [-1.9, 1.1, -3.2], fov: 38, push: 0.05 },
    dov: { from: [3.3, 1.5, -1.7], to: [3.95, 1.05, -3.1], fov: 38, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.8 },
    { shot: 'one', who: ONE, say: 'You wrote that there were nine. I thought that you had made a mistake.' },
    { shot: 'vexis', who: VEXIS, say: 'I have made others. Not that one.', gap: 0.7 },
    { shot: 'rua', who: 'RUA', say: 'Who\'s that?' },
    { shot: 'you', who: YOU, say: 'That\'s One.' },
    { shot: 'rua', who: 'RUA', say: 'One what?', gap: 0.7 },
    { shot: 'one', act: 'walk', who: ONE, say: 'The first one. He found me before he had a house to put me in.', gap: 0.6 },
  ],
  bex: {
    taught: [ { shot: 'kid', who: ONE, say: 'Who gave you those eyes?' }, { shot: 'kid', who: 'BEX', say: 'Six did.', gap: 0.7 }, { shot: 'near', who: ONE, say: 'Good.', gap: 0.8 } ],
    carried: [ { shot: 'dov', who: ONE, say: 'What happened to those hands?' }, { shot: 'dov', who: 'DOV', say: 'I was holding the others back. From the river.' }, { shot: 'near', who: ONE, say: 'And who was holding you?', gap: 0.9 } ],
  },
  close: [
    { shot: 'vexis', who: VEXIS, say: 'There is one ship that can make the road to Exegol, Six. It has nine seats.' },
    { shot: 'rua', who: 'RUA', say: 'There\'s nine of us.' },
    { shot: 'near', who: ONE, say: 'Four of them are taken.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'By who?' },
    { shot: 'vexis', who: VEXIS, say: 'Myself. One. You.', gap: 0.8 },
    { shot: 'vexis', who: VEXIS, say: 'And Oren.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'You\'re giving him a seat.' },
    { shot: 'vexis', who: VEXIS, say: 'I am.', gap: 1.2 },
    { shot: 'near', who: ONE, say: 'I asked about that as well.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'I have asked One to choose. I find that I can\'t.', gap: 0.9 },
    { shot: 'row', act: 'leave', who: ONE, say: 'It isn\'t hard. We\'ll see who can stand up by themselves. Keep back, Six. And keep your hands to yourself.' },
  ],
};
/* AND WHO THAT LEAVES */
export const LIST = {
  at: R, you: [0.6, null, 1.7, Math.PI], party: PARTY, out: [0, 3.4, Math.PI], gap: 0.5, kids: KIDS, one: [-0.5, -1.0, 0.45], clerkAt: [-4.8, 0.9, 1.7], toveAt: [5.4, 1.9, -2.2],
  shots: {
    wide: { from: [4.6, 2.4, 5.2], to: [-0.2, 1.4, -1.6], fov: 50, push: 0.06 },
    one: { from: [1.35, 2.1, 1.35], to: [-0.5, 2.1, -1.0], fov: 38, push: 0.06 },
    near: { from: [0.95, 2.15, 1.15], to: [-0.5, 2.2, -1.0], fov: 32, push: 0.07 },
    you: { from: [-0.75, 2.05, -0.5], to: [0.6, 1.94, 1.7], fov: 38, push: 0.06 },
    rua: MEET.shots.rua, row: MEET.shots.row,
    sefa: { from: [2.3, 1.5, -1.6], to: [3.0, 1.1, -3.4], fov: 40, push: 0.05 },
    clerk: { from: [-2.9, 2.0, 2.2], to: [-4.8, 1.85, 0.9], fov: 38, push: 0.05 },
    tove: { from: [3.6, 2.0, 3.2], to: [5.4, 1.88, 1.9], fov: 38, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.4 },
    { shot: 'one', who: ONE, say: 'Toma held it for four. The rest of it was you.' },
    { shot: 'one', who: ONE, say: 'Sefa isn\'t brave. Sefa was looking at you. And Dov went when you nodded.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'They did what you asked them to.' },
    { shot: 'one', who: ONE, say: 'I asked who can do it alone.', gap: 0.8 },
    { shot: 'row', who: ONE, say: 'Harl. Ona. Bex. Ivo. Wen. There are five seats, and those are yours.' },
    { shot: 'rua', who: 'RUA', say: 'You never even asked me to do one.' },
    { shot: 'near', who: ONE, say: 'He wrote to me about you. You go off by yourself, to make the sum come out. One day somebody will go back for you.', gap: 0.9 },
  ],
  clerk: [
    { shot: 'clerk', who: ONE, say: 'Clerk. Write down who stays.' },
    { shot: 'clerk', who: CLERK, say: 'No. I don\'t believe I will. I have written that list before, and I was very neat about it.', gap: 0.9 },
  ],
  tove: [
    { shot: 'tove', who: TOVE, say: 'You never used to be like this. You used to cut the crusts off for me.' },
    { shot: 'near', who: ONE, say: 'There used to be room, Tove.', gap: 0.9 },
  ],
  close: [
    { shot: 'sefa', who: 'SEFA', say: 'Where do we stay?' },
    { shot: 'near', who: ONE, say: 'Here. The Empire will be up that road in a few days.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'And you\'ll tell them that somebody is coming.' },
    { shot: 'near', who: ONE, say: 'I won\'t tell them anything. That\'s the difference between me and the old man downstairs.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'You can\'t just leave them.' },
    { shot: 'near', who: ONE, say: 'Everybody I ever knew was left by somebody kind, Six. I\'m only doing it where they can see my face.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'You\'re wearing a mask.', gap: 1.4 },
    { shot: 'near', act: 'draw', who: ONE, say: 'Then show me. Show me how you hold on to nine.', gap: 0.6 },
  ],
};
/* AFTER THE DUEL, the same frame. The nine have got up, and stood behind you */
export const TOLD = {
  at: R, you: [0.3, null, 1.5, Math.PI], party: PARTY, out: [0.3, 5.2, 0], gap: 0.55, one: [-0.3, -1.3, 0.2], vexis: { from: [-12.6, 1.3], to: [-3.7, 0.5] }, vael: { from: [12.6, 13.2], by: [2.9, -0.9] }, go: [-15.4, 1.5],
  kids: [[1.7, 2.9], [2.6, 3.1], [-0.9, 3.0], [-1.8, 3.2], [0.9, 3.6], [-0.1, 3.7], [2.1, 4.1], [-1.1, 4.1], [1.2, 4.6]],
  shots: {
    wide: { from: [-4.4, 2.5, 6.4], to: [0.2, 1.4, 0.4], fov: 50, push: 0.05 },
    one: { from: [1.3, 2.1, 1.1], to: [-0.3, 2.16, -1.3], fov: 36, push: 0.06 },
    you: { from: [-0.95, 2.05, -0.65], to: [0.3, 1.92, 1.5], fov: 40, push: 0.05 },
    vexis: { from: [-0.6, 2.2, 1.9], to: [-3.7, 2.42, 0.5], fov: 42, push: 0.05 },
    kids: { from: [1.75, 1.8, 0.8], to: [0.45, 1.05, 3.7], fov: 50, push: 0.05 },
    harl: { from: [0.95, 1.55, 1.4], to: [1.75, 1.15, 2.95], fov: 42, push: 0.05 },
    vael: { from: [1.35, 2.0, 1.1], to: [2.95, 1.92, -0.9], fov: 38, push: 0.06 },
    tove: { from: [1.7, 2.0, 0.6], to: [4.4, 1.88, 1.6], fov: 38, push: 0.05 },
    off: { from: [3.4, 2.7, 4.6], to: [-7.0, 1.4, 0.4], fov: 50, push: 0.05 },
  },
  toveAt: [4.4, 1.6, -1.9],
  open: [
    { shot: 'one', who: ONE, say: 'I wouldn\'t have touched them. You knew that.' },
    { shot: 'you', who: YOU, say: 'They didn\'t.', gap: 1.1 },
    { shot: 'one', who: ONE, say: 'You can\'t do that for nine. Ask him what happened to Two.', gap: 0.7 },
    { shot: 'wide', act: 'come', who: VEXIS, say: 'Two was slow at the river. I had two arms, and they were both full of One.', gap: 1.5 },
    { shot: 'vexis', who: VEXIS, say: 'Is it settled?' },
    { shot: 'you', who: YOU, say: 'They can have my seat.' },
    { shot: 'one', who: ONE, say: 'Then it\'s six. Which one, Six? Go on. Say a name.', gap: 0.8 },
    { shot: 'kids', for: 2.2 },
    { shot: 'you', who: YOU, say: 'No.', gap: 0.8 },
    { shot: 'harl', who: 'HARL', say: 'I\'m the oldest. I go last.' },
    { shot: 'kids', who: 'WEN', say: 'Then I\'m after Harl.' },
    { shot: 'kids', who: 'RUA', say: 'So that\'s nine staying.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'Five of you have seats. The Empire is coming to this house. Do you understand me?' },
    { shot: 'harl', who: 'HARL', say: 'Is Six staying?', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 0.5 },
    { shot: 'harl', who: 'HARL', say: 'Then so are we.', gap: 1.3 },
    { shot: 'one', who: ONE, say: 'That\'s what he did, the old man. He put them in a house, and told them that somebody was coming.' },
    { shot: 'you', who: YOU, say: 'And then he went.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'I\'m not going.', gap: 1.4 },
  ],
  tovesays: [ { shot: 'tove', who: TOVE, say: 'Don\'t put me down for a seat either. Somebody ought to stay who knows the way out.', gap: 0.7 } ],
  close: [
    { shot: 'vexis', who: VEXIS, say: 'Then I shall have six of them empty.' },
    { shot: 'you', who: YOU, say: 'Come back and fill them.', gap: 1.0 },
    { shot: 'vexis', who: VEXIS, say: 'Three nights.' },
    { shot: 'you', who: YOU, say: 'Don\'t tell me. Tell them.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'Three nights. I will come back for you.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'We\'ll count.', gap: 1.2 },
    { shot: 'vexis', who: VEXIS, say: 'Yes. I expect that you will.', gap: 1.0 },
    { shot: 'vael', act: 'vael', for: 1.4 },
    { shot: 'vael', who: VAEL, say: 'Is there oil?' },
    { shot: 'you', who: YOU, say: 'There\'s oil.' },
    { shot: 'vael', who: VAEL, say: 'Then you only have to do the part that I didn\'t.', gap: 1.4 },
    { shot: 'one', who: ONE, say: 'I hope you\'re right. I have never seen it done.', gap: 0.9 },
    { shot: 'off', act: 'go', for: 4.0 },
  ],
};
/* BY THE LAMP, that night, all ten. Its frame: the window, +z into the room */
export const NIGHT = {
  at: { x: 0, y: 0, z: 31.2, yaw: Math.PI }, you: [0.78, null, 0, 0], party: [[2.6, null, 4.4], [-3.6, null, 3.4], [0, null, 7]], out: [0, 2.6, 0], gap: 0.6, toveAt: [-3.0, 5.6, 2.4], seat: 0.5,
  kids: [[2.7, 2.6], [3.1, 1.5], [1.9, 2.0], [-2.3, 2.4], [-1.1, 1.8], [-3.0, 1.6], [2.4, 0.9], [-0.5, 0.95], [-1.9, 0.95]],
  shots: {
    wide: { from: [3.0, 2.6, 7.2], to: [-0.1, 1.2, 0.8], fov: 50, push: 0.05 },
    you: { from: [-0.5, 1.7, 1.7], to: [0.78, 1.52, 0.05], fov: 40, push: 0.05 },
    sefa: { from: [0.6, 1.55, 2.4], to: [-0.5, 1.15, 0.95], fov: 40, push: 0.05 },
    bex: { from: [0.75, 1.55, 0.5], to: [1.9, 1.15, 2.0], fov: 40, push: 0.05 },
    harl: { from: [1.45, 1.6, 2.95], to: [2.7, 1.22, 2.6], fov: 42, push: 0.05 },
    lamp: { from: [0.3, 1.7, 1.5], to: [-0.05, 1.62, -1.0], fov: 38, push: 0.07 },
    tove: { from: [-1.4, 2.0, 3.8], to: [-3.0, 1.88, 5.6], fov: 40, push: 0.05 },
  },
  open: [
    { shot: 'wide', for: 1.8 },
    { shot: 'sefa', who: 'SEFA', say: 'Is somebody coming?' },
    { shot: 'you', who: YOU, say: 'He said so.' },
    { shot: 'sefa', who: 'SEFA', say: 'But are they?', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'I don\'t know.', gap: 1.0 },
    { shot: 'sefa', who: 'SEFA', say: 'Then what\'s it on for?', gap: 0.6 },
    { shot: 'lamp', who: YOU, say: 'So that they can see there\'s somebody in.', gap: 1.3 },
  ],
  bex: {
    taught: [ { shot: 'bex', who: 'BEX', say: 'I could have gone. That one said that I was good.' }, { shot: 'you', who: YOU, say: 'Do you wish you had?' }, { shot: 'bex', who: 'BEX', say: 'No. If they come up the road, somebody has to be angry.', gap: 1.0 } ],
    carried: [ { shot: 'bex', who: 'BEX', say: 'I could have gone. I had a seat.' }, { shot: 'you', who: YOU, say: 'Do you wish you had?' }, { shot: 'bex', who: 'BEX', say: 'Dov\'s bandages want doing in the morning.', gap: 1.0 } ],
  },
  tovesays: [ { shot: 'tove', who: TOVE, say: 'I went as far as the gate. I was going to keep walking.' }, { shot: 'you', who: YOU, say: 'It isn\'t locked.' }, { shot: 'tove', who: TOVE, say: 'I know. I left it on the latch, for when he comes back.', gap: 1.0 } ],
  close: [
    { shot: 'harl', who: 'HARL', say: 'Which bed are you having?' },
    { shot: 'you', who: YOU, say: 'The one by the door.', gap: 1.0 },
    { shot: 'lamp', for: 2.6 },
  ],
};

export const STAYS_MISSION = {
  id: STAYS_ID, title: 'WHOEVER STAYS', heroes: ['jedi'], story: 'crossed', order: 12, rank: 2, campaignOnly: true, routes: false,
  blurb: 'nine children, five seats, and the oldest of his students has come home to choose',
  level: { name: 'CROSSED OUT — WHOEVER STAYS', sub: 'The academy, Mustafar. There is a ship on the road, and it is ours.', arena: 72, floor: 0x5c5064, fog: 0x3a2a3a, sky: 0x1c1420, layout: 'foundry', cut: STAYS_ID, finds: false, waves: [], hazards: {} },
  start: P.start, kit: 5,
  objectives: [
    { kind: 'staytrials', title: 'ONE HAS COME HOME', music: 'calm', task: 'See what One asks of them, and help' },
    { kind: 'duel', start: [P.ring[0], P.ring[1] + 3.4, Math.PI], title: 'FIGHT ONE', music: 'duel', task: 'Stand in the way',
      foe: 'acolyte', name: ONE, form: 'djemso', kicker: 'THE FIRST OF HIS STUDENTS', line: 'I was here before there was a house, Six.', hp: 3.6, dmg: 1.05, scale: 1.08, tint: 0xd8cfc0, at: [P.ring[0], P.ring[1] - 2.0],
      duel: { block: 0.84, posture: 175, feint: 0.25, chain: 3, counter: 0.5 }, rage: 0.4, rageDuel: { chain: 4, counter: 0.6 }, yields: 'staytold',
      twist: { kind: 'whostays', kids: P.four, fight: [7, 5.5], speed: 3.7, raise: 1.05, near: 2.5, ward: 0.3, open: 3.4, mend: 0.05, named: 'STAND IN THE WAY', kicker: 'THE FIRST BLADE', line: { jedi: 'One goes to whoever is furthest from you. Get between them.' } } },
    { kind: 'staylamp', start: [0, 14.6, 0], title: 'WHOEVER STAYS', music: 'calm', task: 'It is getting dark, and the lamp is out' },
  ],
  done: 'The ship had nine seats in it. Six of them went to Exegol empty.',
};
