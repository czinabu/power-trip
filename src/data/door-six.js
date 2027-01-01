// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR, FOR SOMEBODY WHO WALKED AWAY: chapter 12 of CROSSED OUT for a Six who left Vexis (`wall: away`, data/campaign-six.js).
// It is the Jedi's own morning at Longwater (data/open-door.js, game/open-door.js) with two parts of its own round it (game/door-six.js)
// and other words in the middle.
//
//   THE ROAD   up out of the grass before it is light, with four hundred frightened people at the end of it. A lit blade is shot at
//   KAST       a blade at your throat, and one question only one other person alive could answer
//   ...        the dyke, the tone, the charge and the walker, as they are, with the Knight beside you
//   THE FIRE   what is left of the night after it, and what they call you
//
// Must stay true: General Kast has gone to Kesh by the morning (the trooper's story has them there); the Knight wears your own Jedi's look
// and is nobody's he or she; Ilsa is alive and with the Jedi, and has not told anybody who taught her the wait; Six says where the nine
// are, and that Six left them there. Nobody here forgives anybody.

import { SEXTON, WICK, NEEDLE, SERA } from './open-door.js';

export const DOOR_ID = 'open-door-six', KNIGHT = 'THE KNIGHT', KAST = 'GENERAL KAST';
const YOU = 'YOU', say = (who, line, o) => ({ who, say: line, ...o });

export const KNIGHT_FIGHTS = { name: KNIGHT, role: 'jedi', hero: 'jedi', cast: KNIGHT, stance: 'djemso', blade: 0x4a9bff, model: 'acolyte', color: 0xb9a888, eye: 0x4a9bff, cloth: 0x3b2a1e };

export const HUD = { road: 'WALK UP TO THE DYKE', lit: 'PUT IT OUT · THEY CAN SEE IT', fire: 'GO TO THE FIRE' };
export const ROAD = {
  start: [0, -34, 0], to: [0, 6], near: 3.2, shy: 2.2, every: 1.5,
  men: [[-15.6, 26.4], [-6.8, 25.6], [7.2, 25.6], [15.8, 26.4], [-3.2, 27.4], [3.4, 27.2]],
  begin: [say(SEXTON, 'Somebody on the road. One. Walking.'), say(WICK, 'They want us to see them, sir.')],
  lit: [say(SEXTON, 'Red! It\'s red! Put a round over it!')],
  out: [say(YOU, 'It\'s out. I\'m only walking.')],
  half: [say(SEXTON, 'That\'s far enough. Where\'s the General?'), say(WICK, 'Here a minute ago, sir.')],
};

// the hour before it is light, and the evening after (world/atmosphere.js MOOD)
export const DARK = { road: { fill: 0.62, sun: 0.16, rim: 1.0, sky: 0.34, fog: 0x2c3a56, blade: 1.6 }, fire: { fill: 0.6, sun: 0.2, rim: 1.05, sky: 0.36, fog: 0x4a3a4c, blade: 1.4 } };

/* A BLADE AT YOUR THROAT. Its frame: where you stop on the road, +z on to the dyke. General Kast has come round behind you, through the grass */
export const MEET = {
  at: { x: 0, y: 0, z: ROAD.to[1], yaw: 0 }, you: [0, null, 0, 0], party: [[4.8, null, 0.4], [5.6, null, 2.4], [3.6, null, -1.6]], out: [0, 1.6, 0], gap: 0.6,
  kast: { from: [-0.86, -0.62, 0.95], front: [0.35, 2.15, Math.PI], go: [-7, -9] },
  hold: [-0.6, 1.92, 0.34], across: [1, 0.42, -0.2],   // Kast's hand, and which way the blade goes from it
  shots: {
    wide: { from: [4.4, 1.9, 4.0], to: [-0.3, 1.6, -0.2], fov: 44, push: 0.07 },
    edge: { from: [1.0, 2.05, 2.0], to: [-0.25, 2.0, -0.2], fov: 38, push: 0.05 },
    you: { from: [0.7, 2.1, 2.0], to: [-0.05, 2.08, 0], fov: 34, push: 0.05 },
    kast: { from: [-2.7, 2.1, 1.0], to: [-0.75, 2.05, -0.5], fov: 34, push: 0.05 },
    face: { from: [-0.85, 2.2, -0.5], to: [0.35, 2.06, 2.15], fov: 36, push: 0.05 },
    two: { from: [3.7, 1.9, 1.1], to: [0.1, 1.7, 1.05], fov: 44, push: 0.05 },
    dyke: { from: [-1.7, 2.3, -2.8], to: [0.5, 1.9, 9], fov: 48, push: 0.06 },
  },
  beats: [
    { shot: 'wide', act: 'edge', for: 1.5 },
    { shot: 'edge', ...say(KAST, 'Don\'t turn round.', { gap: 0.9 }) },
    { shot: 'you', ...say(YOU, 'It\'s on my belt. On the left.') },
    { shot: 'kast', ...say(KAST, 'I know where it is. I saw what colour it was.') },
    { shot: 'you', ...say(YOU, 'Then take it.') },
    { shot: 'edge', ask: 'outblade' },
    { shot: 'edge', act: 'took', for: 1.0 },
    { shot: 'kast', ...say(KAST, 'Who are you?') },
    { shot: 'you', ...say(YOU, 'Six.') },
    { shot: 'kast', ...say(KAST, 'That isn\'t a name.') },
    { shot: 'you', ...say(YOU, 'I had one. Master Vael put a line through it.', { gap: 1.2 }) },
    { shot: 'kast', ...say(KAST, 'What do you know about Oren Vael?') },
    { shot: 'you', ...say(YOU, 'That he had some water, and he slept a little. That he\'s alive. He\'s being taken to Exegol.') },
    { shot: 'kast', ...say(KAST, 'There\'s no road to Exegol.') },
    { shot: 'you', ...say(YOU, 'There\'s a gate. It\'s under your temple. I\'ve stood in front of it.', { gap: 1.3 }) },
    { shot: 'wide', ...say(KAST, 'He sends people to us with stories. The last one had been my friend\'s friend since they were eight.') },
    { shot: 'you', ...say(YOU, 'Seven. Is she alive?', { gap: 1.0 }) },
    { shot: 'kast', ...say(KAST, 'She wakes up counting. I\'ve sat with her. One. Two.', { gap: 0.8 }) },
    { shot: 'you', ...say(YOU, 'Wait.', { gap: 1.8 }) },
    { shot: 'you', ...say(YOU, 'Three.', { gap: 1.4 }) },
    { shot: 'kast', ...say(KAST, 'I asked her who taught her that. She wouldn\'t say. She said that I\'d think less of them.', { gap: 0.8 }) },
    { shot: 'wide', act: 'front', for: 1.9 },
    { shot: 'face', ...say(KAST, 'What do you want, Six?') },
    { shot: 'you', ...say(YOU, 'There are nine children in his house. He\'ll take them with him.') },
    { shot: 'face', ...say(KAST, 'And you left them there.', { gap: 1.4 }) },
    { shot: 'you', ...say(YOU, 'Yes.', { gap: 1.6 }) },
    { shot: 'face', ...say(KAST, 'I have to be a long way from here by morning, and I can\'t tell anybody why. There are four hundred people on that quay, and three ships.') },
    { shot: 'dyke', ...say(KAST, 'My Knight has the middle of that wall. Stand where the Knight can see you.') },
    { shot: 'you', ...say(YOU, 'What if I run?') },
    { shot: 'face', ...say(KAST, 'Then run. I\'ve nobody to spare for chasing you.', { gap: 0.8 }) },
    { shot: 'two', act: 'back', for: 1.2 },
    { shot: 'you', ...say(YOU, 'It\'s still red.') },
    { shot: 'face', ...say(KAST, 'Then nobody up there is going to like you. Be some use to them anyway.', { gap: 0.8 }) },
    { shot: 'dyke', act: 'go', for: 2.4 },
  ],
};

/* WHAT IS SAID IN THE MIDDLE, in place of what is said to a General (data/missions-jedi.js open-door) */
export const SAYS = {
  hold: 'You\'ll be the one the General sent. There is a ship behind every stretch of this dyke, and families still walking up to it. Hold a stretch until its ship is full, and those men can come to the next. The Knight has the road. Go wherever it is worst.',
  opens: [[WICK, 'Is that one with us, sir?'], [SEXTON, 'So I\'m told. Watch your front, not your side.']],
  charge: [[SEXTON, 'Whoever you are. After you.'], [SERA, 'Go on. I will be right behind you. I would like to see this.']],
  walker: 'Walker, straight up the road. The men have cable. Hook a leg, run it round, carry it to the next. Tie three together, and put a charge on its neck.',
};
/* THE TONE. Everybody who was told to shoot a Jedi will shoot at one. Nobody ever told them anything about you */
export const TONE_SIX = {
  knight: [1.55, 6.2, Math.PI],
  shots: { knight: { from: [-0.35, 1.9, 4.1], to: [1.5, 1.74, 6.2], fov: 38, push: 0.06 }, both: { from: [-2.5, 1.9, 3.4], to: [0.8, 1.6, 6.3], fov: 42, push: 0.05 } },
  beats: (cmd) => [
    { shot: 'wide', act: 'tone', for: 2 },
    { shot: 'wick', act: 'turn', for: 1.2 },
    { shot: 'wide', ...say(cmd, 'Nobody go near him. That is not Wick.') },
    { shot: 'wick', ...say(WICK, 'Good soldiers follow orders.') },
    { shot: 'knight', ...say(KNIGHT, 'He gave away his rifle every night for eight years, so that he would never do this. He\'s still in there.') },
    { shot: 'both', ...say(YOU, 'Then go and get him.') },
    { shot: 'knight', ...say(KNIGHT, 'The order\'s about Jedi. If I take one step, they fire. All thirty-one.', { gap: 0.9 }) },
    { shot: 'me', ...say(YOU, 'I\'m not a Jedi.') },
    { shot: 'knight', ...say(KNIGHT, 'No.', { gap: 1.0 }) },
    { shot: 'me', ask: 'lower' },
    { shot: 'me', act: 'down', for: 0.8 },
    { shot: 'walk', ask: 'walkon', hold: true, time: 3.6 },
    { shot: 'close', act: 'here', ...say(WICK, 'Good soldiers. Good soldiers follow...'), after: 0.4 },
    { shot: 'mine', ...say(YOU, 'I know. Somebody told you to stand here.', { gap: 0.8 }) },
    { shot: 'close', act: 'cut', for: 1.8 },
    { shot: 'close', ...say(WICK, 'Who are you? Why am I pointing this at you?') },
    { shot: 'two', ask: 'takerifle' },
    { shot: 'two', act: 'took', for: 0.9 },
    { shot: 'mine', ...say(YOU, 'You can stop now. That\'s all.') },
    { shot: 'cmd', act: 'wake', ...say(cmd, 'It stopped. All down the line, all at once. Nobody on this field did that.') },
    { shot: 'sky', act: 'lift', for: 4.4 },
    { shot: 'cmd', ...say(cmd, 'That was the last of them. There is nobody behind us now.') },
    { shot: 'two', act: 'back', ...say(WICK, 'I would like that back, if you\'re done with it.') },
    { shot: 'last', ...say(YOU, 'What happens now?') },
    { shot: 'cmd', ...say(cmd, 'They\'ll follow whoever walked up to Wick. I would, if I were you, tell them where.') },
    { shot: 'last', ask: 'thecall' },
    { shot: 'out', act: 'call', for: 1.5 },
  ],
};

/* THE FIRE, behind the dyke, that evening. Its frame: the fire, you on its far side from the water */
export const FIRE = {
  at: { x: 0, y: 0, z: 33.5, yaw: 0 }, near: 5, you: [0, null, -1.75, 0], party: [[4.8, null, 0], [0, null, 4.4], [4.6, null, 2.4]], out: [0, -2.4, Math.PI], gap: 0.6,
  who: { cmd: [-1.95, 0.75], wick: [1.7, 1.2], needle: [2.6, 0.2], sera: [-2.75, -0.55], knight: [1.35, -1.75] },
  shots: {
    wide: { from: [4.3, 2.3, -5.0], to: [-0.2, 1.15, 0.2], fov: 48, push: 0.07 },
    you: { from: [-0.75, 2.02, 0.7], to: [0.05, 2.02, -1.75], fov: 36, push: 0.05 },
    cmd: { from: [-0.5, 1.95, -0.8], to: [-1.9, 1.72, 0.72], fov: 34, push: 0.05 },
    wick: { from: [0.1, 2.02, -0.9], to: [1.75, 2.02, 1.2], fov: 36, push: 0.05 },
    knight: { from: [-0.6, 2.12, 0.05], to: [1.3, 2.06, -1.75], fov: 36, push: 0.06 },
    both: { from: [0.7, 1.75, 1.6], to: [0.65, 1.55, -1.75], fov: 42, push: 0.05 },
    hand: { from: [1.7, 1.75, 0.75], to: [0.2, 1.55, -1.7], fov: 38, push: 0.07 },
    lamp: { from: [1.6, 2.5, -4.6], to: [-4.6, 1.9, 0.2], fov: 36, push: 0.08 },
  },
  // q: { names, sexton, wick, needle }: who isn't here (game/open-door.js)
  beats(q, cmd){
    const n = q.names.length, out = [{ shot: 'wide', for: 1.8 }];
    if (n) out.push({ shot: 'cmd', ...say(cmd, n > 1 ? 'We say the names. All of them, every time.' : 'We say the name. Every time.') }, { shot: 'wide', ...say(cmd, q.names.map(w => w[0] + w.slice(1).toLowerCase()).join('. ') + '.', { gap: 1.0 }) });
    else if (!q.sexton && !q.wick && !q.needle) out.push({ shot: 'cmd', ...say(cmd, 'I have counted twice. Every man who went down today got up again.', { gap: 0.8 }) });
    if (q.sexton) out.push({ shot: 'cmd', ...say(cmd, 'And the Commander. He wouldn\'t step back off the road.', { gap: 1.0 }) });
    if (q.wick) out.push({ shot: 'cmd', ...say(cmd, 'And Wick. You gave him his rifle back. I want you to know that he was glad of it.', { gap: 1.0 }) });
    out.push({ shot: 'cmd', ...say(cmd, 'What do we call you?') }, { shot: 'you', ...say(YOU, 'Six.') });
    out.push(q.wick ? { shot: 'cmd', ...say(cmd, 'That is a number. We all had one of those.', { gap: 0.8 }) } : { shot: 'wick', ...say(WICK, 'That\'s a number. We all had one of those.', { gap: 0.8 }) });
    out.push({ shot: 'you', ...say(YOU, 'What did you do about it?') });
    out.push(q.wick ? { shot: 'cmd', ...say(cmd, 'Somebody asked what we were called, and waited for the answer.', { gap: 1.2 }) } : { shot: 'wick', ...say(WICK, 'Somebody asked what I was called, and waited until I had an answer.', { gap: 1.2 }) });
    return [...out,
      { shot: 'both', ...say(KNIGHT, 'You held the door. That was you, at the academy. You worked the crane.') },
      { shot: 'you', ...say(YOU, 'He wanted you to get them out. All thirty. He only wanted Vael.', { gap: 1.0 }) },
      { shot: 'knight', ...say(KNIGHT, 'And you knew that.') },
      { shot: 'you', ...say(YOU, 'Not until you had gone.', { gap: 1.2 }) },
      { shot: 'knight', ...say(KNIGHT, 'They ran from you today. Ours did too. I watched them go quiet when you came near.') },
      { shot: 'you', ...say(YOU, 'It\'s what I know how to do.') },
      { shot: 'knight', ...say(KNIGHT, 'Hold your hand up. No, not at anybody. As if you were asking somebody to wait.') },
      { shot: 'hand', ask: 'askwait' },
      { shot: 'hand', act: 'ward', for: 2.2 },
      { shot: 'you', ...say(YOU, 'I\'ve had a lot of practice at that one.', { gap: 1.2 }) },
      { shot: 'knight', ...say(KNIGHT, 'The gate under the temple. You\'d show us?') },
      { shot: 'you', ...say(YOU, 'Is Seven there?', { gap: 0.8 }) },
      { shot: 'knight', ...say(KNIGHT, 'She\'s the one who asked me to look out for you.', { gap: 1.4 }) },
      { shot: 'cmd', ...say(cmd, 'Get some sleep. There\'s a light by our door. We leave it on.') },
      { shot: 'you', ...say(YOU, 'Who for?') },
      { shot: 'lamp', ...say(cmd, 'Whoever\'s late.', { gap: 2.0 }) },
    ];
  },
};

/* The mission: the Jedi's own (data/missions-jedi.js open-door), with a part of its own before it (`ahead`) and one in place of the roll */
export function doorSix(MISSIONS){
  const J = MISSIONS['open-door'], [hold, tone, charge, walker] = J.objectives;
  return { ...J, id: DOOR_ID, title: 'THE OPEN DOOR', story: 'crossed', order: 12, rank: 2, ahead: 1, squadFrom: 1, start: ROAD.start, routes: false,
    blurb: 'you walk up to the last port the Jedi have, with a red blade on your belt',
    level: { ...J.level, name: 'CROSSED OUT — THE OPEN DOOR' },
    objectives: [
      { kind: 'doorroad', start: ROAD.start, title: 'THE ROAD', music: 'calm', task: 'Walk up to the dyke, with your blade put away' },
      { ...hold, later: true, start: [0, 34, Math.PI], say: SAYS.hold }, tone, charge, { ...walker, say: SAYS.walker },
      { kind: 'doorfire', start: [0, 20, 0], title: 'BEHIND THE DYKE', music: 'calm', task: 'Go to the fire' },
    ],
    done: 'Three ships are away, and somebody has asked what you are called.' };
}
