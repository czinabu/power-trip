// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THRONE OF EXEGOL, FOR SOMEBODY WHO WALKED AWAY: the last chapter of CROSSED OUT on the Jedi's side (data/campaign-six.js). The Sith
// amphitheatre, the last of his guard, and Darth Vexis with everything he has (data/bosses.js VEXIS):
//
//   HIS GUARD        the floor in front of the throne, held
//   WHO GOES FIRST   Vael, the Knight and you at the foot of the steps (game/crossed.js)
//   DARTH VEXIS      the whole of that fight, and what becomes of him is asked over him, on his knees (`vexis`: game/campaign.js fateChoice)
//
// Must stay true: Vexis came for Six, and he stood outside for twenty-seven nights first; everything he says about Vael is right, and Vael says
// so. Six counted nineteen nights from outside (chapter 15). Neither answer is the good one. What is under the throne is not spoken of here.

export const THRONE_SIX = 'throne-six';
const YOU = 'YOU', KNIGHT = 'THE KNIGHT', VAEL = 'MASTER VAEL', say = (who, line, o) => ({ who, say: line, ...o });

export const FOOT = {
  hud: 'GO TO MASTER VAEL',
  at: { x: 0, y: 0, z: -4, yaw: Math.PI }, near: 4, you: [0, null, 0, 0], party: [[-2.4, null, -2.8], [4, null, 0], [4.4, null, -2]], out: [0, 0.8, 0], gap: 0.6,
  who: { vael: [VAEL, 0.75, 1.75, Math.PI, false], knight: [KNIGHT, -1.45, 1.35, 2.4] },
  shots: {
    wide: { from: [3.6, 2.1, -3.2], to: [-0.2, 1.8, 1.2], fov: 50, push: 0.07 },
    vael: { from: [-0.5, 2.1, 0.15], to: [0.75, 2.0, 1.75], fov: 36, push: 0.05 },
    you: { from: [-0.3, 2.12, 1.75], to: [0, 2.06, 0], fov: 36, push: 0.05 },
    knight: { from: [0.3, 2.12, 0.1], to: [-1.45, 2.05, 1.35], fov: 36, push: 0.05 },
    chair: { from: [0.5, 2.4, -3.4], to: [0, 4.2, 16], fov: 46, push: 0.08 },
  },
  beats: [
    { shot: 'wide', for: 1.4 },
    { shot: 'knight', ...say(KNIGHT, 'That\'s the last of them. There\'s only him.') },
    { shot: 'vael', ...say(VAEL, 'He won\'t come down for me. He\'ll come down for you.') },
    { shot: 'you', ...say(YOU, 'What do you want done with him?') },
    { shot: 'vael', ...say(VAEL, 'I had him before I had any of you. I\'m the wrong person to ask.') },
    { shot: 'you', ...say(YOU, 'You keep saying that.') },
    { shot: 'vael', ...say(VAEL, 'I keep being asked.', { gap: 1.2 }) },
    { shot: 'vael', ...say(VAEL, 'If he\'s alive at the end of it, I\'ll sit with him. Every evening. I won\'t be late for that.') },
    { shot: 'you', ...say(YOU, 'And if he isn\'t?', { gap: 0.8 }) },
    { shot: 'vael', ...say(VAEL, 'Then I\'ll have been late for that too.', { gap: 1.4 }) },
    { shot: 'knight', ...say(KNIGHT, 'We\'ll be behind you.') },
    { shot: 'chair', ...say(YOU, 'He\'s standing up.', { gap: 1.4 }) },
  ],
};

/* what is said in the fight itself (data/campaign-six.js: this chapter's lines) */
export const FIGHT = {
  duel: [say(KNIGHT, 'Don\'t let him make you angry.'), say(YOU, 'He never has. That\'s what was wrong with it.')],
  phase2: [{ who: 'DARTH VEXIS', rival: true, say: 'I came for you! Who else ever came?' }, say(YOU, 'Nobody.')],
  storm: [{ who: 'DARTH VEXIS', rival: true, say: 'Let go, Six!' }, say(VAEL, 'Hold your blade to it, and walk.')],
  phase3: [{ who: 'DARTH VEXIS', rival: true, say: 'He writes their names down, and then he loses them! You were one!' }, say(VAEL, 'He\'s right. I did.')],
};
// ...and before it (data/cutscenes.js)
export const MEET = [[null, 'I stood outside your wall for twenty-seven nights. You have stood outside mine for nineteen.'], [null, 'Did you find something better to do out there than I did?'], [YOU, 'No.']];

export function throneSix(MISSIONS){
  const C = MISSIONS.chains;
  return { ...C, id: THRONE_SIX, title: 'THRONE OF EXEGOL', story: 'crossed', order: 16, rank: 3, squadFrom: 0, grant: {}, kit: 8,
    blurb: 'his last guard, and then the only one who ever came for you',
    level: { ...C.level, name: 'CROSSED OUT — THRONE OF EXEGOL', sub: 'The stands are empty. There is only him, and whoever would not leave him.', layout: 'sith', arena: 64, breaks: true },
    start: [0, 16, Math.PI],
    objectives: [
      { kind: 'hold', title: 'HIS GUARD', music: 'defend', at: [0, -4], r: 8, time: 48, awayRate: 0.35, squadRate: 0.5,
        say: 'These are the ones who wouldn\'t go. They\'re standing between him and the children, and they think that we\'re what\'s coming for them.', task: 'Hold the floor in front of the throne',
        overrun: 'CLEAR THE FLOOR', unguarded: 'FLOOR UNGUARDED', doneLine: 'THE FLOOR IS EMPTY', doneSub: 'Nobody else is coming down those steps for him.',
        pulses: [{ grunt: 3, lancer: 1 }, { grunt: 2, duelist: 1, blaster: 1 }, { grunt: 2, phalanx: 1, blaster: 2 }, { grunt: 2, lancer: 1, duelist: 1 }], every: [6, 10], cap: 10, from: [-Math.PI + 0.5, -0.5], aggro: 8 },
      { kind: 'thronefoot', start: [0, 3, Math.PI], title: 'WHO GOES FIRST', music: 'calm', task: 'Go to Master Vael' },
      { kind: 'duel', title: 'DARTH VEXIS', music: 'duel', start: [0, -2, Math.PI], finale: 'vexis', foe: 'acolyte', name: 'DARTH VEXIS', kicker: 'WHO CAME FOR YOU', scale: 1.24, tint: 0x8a1a22, at: [0, -18],
        say: 'We\'ll keep everybody else off you. He\'s yours to talk to.', task: 'Beat Darth Vexis', enter: 'He gets up out of the chair, and comes down to you.', line: 'I stood outside your wall for twenty-seven nights.' },
    ],
    done: 'The throne is empty, and nobody goes near it.' };
}
