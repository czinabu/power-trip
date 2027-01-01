// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR: the Empire finds Longwater, the last port the Hidden Path has, with three ships of families still loading, and the
// Doorkeepers (data/after-you.js) stand in front of it (the mission: data/missions-jedi.js open-door; played by game/open-door.js;
// the place: world/arenas/longwater.js; its two battles: data/front.js longwaterHold, longwaterCharge).
//
//   HOLD     a stretch of the dyke for each ship. One that is held long enough lets its ship go, and its men go to the next
//   THE TONE every clone who still has a chip stops. Wick turns round and raises his rifle at you. Lower the blade, and keep walking
//   CHARGE   the last ship is up, and there is nothing behind you to hold. You give the call and the whole line goes; then the walker
//   THE ROLL whoever is not there to answer it is read out, and you say who should have a dead General's lightsaber
//
// WHO LIVES is how it is fought (LOSS): a stretch that falls back costs men with names; one left lost, with nobody coming, costs
// whoever was leading it. The names go on a door at home (game/clone-yard.js), and into the ending (data/campaign-jedi.js, by `roll`).
// THE CHIPS: 31 of them still have one. What you said the night before (JEDI_CHOICES chips) is where they are when the tone comes.
//
// The trooper's Broadcast (data/campaign-trooper.js) is the same minute, seen from the spire that sends the tone. Nothing here needs it.
// Every place in a scene is in its own frame: x to the right of it, y up, z out in front. Edit freely.

import { LONGWATER_SPOTS } from '../world/arenas/longwater.js';

export const SEXTON = 'COMMANDER SEXTON', WICK = 'WICK', NEEDLE = 'NEEDLE', HINGE = 'HINGE', HOLLIS = 'SGT. HOLLIS', SERA = 'SERA QUILL', HERO = 'YOU';
const by = (who) => (say, o) => ({ who, say, ...o });
const you = by(HERO), wick = by(WICK), needle = by(NEEDLE), hinge = by(HINGE), sera = by(SERA);

/* ---------- who is lost ---------- */
export const LOSS = {
  // whoever goes first on each stretch, left to right
  names: [['SILL', 'JAMB', 'KEEPER', 'PEG', 'MORTAR'], ['HASP', 'THRESH', 'CLEAT', 'STILE', 'GABLE'], ['PINTLE', 'WARD', 'TENON', 'RAFTER', 'MULLION']],
  falls: [3, 2],                 // of them each time a stretch falls back: holding, charging
  // who leads each: [holding], [charging]. key: what the story remembers of them (G.story[key] = 'lost')
  leads: [[{ who: NEEDLE, key: 'needle' }, { who: SEXTON, key: 'sexton' }, { who: HOLLIS, key: 'hollis' }],
          [{ who: NEEDLE, key: 'needle' }, { who: SEXTON, key: 'sexton' }, { who: WICK, key: 'wick' }]],
  time: 42, warn: 16, near: 30,  // s a stretch can stay lost with no hero within `near` m of it before its leader goes · s left when you are told
  many: 6,                       // names, or anybody who led: the roll is `many`. None at all: `whole`. Else `few`
  first: ['LATCH', 'INDEX'],     // on the door at home from the day it was hung (data/finds.js)
};
export const LOSS_WORDS = {
  men: (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]) + (L.length > 1 ? ' are down.' : ' is down.'),
  warn: (who, where) => [who + ' IS CUT OFF', 'Get to ' + where + ' now.'],
  gone: (who) => [who + ' IS GONE', 'Nobody got there in time.'],
};
export const rollOfNames = (names, leaders) => !names && !leaders ? 'whole' : leaders || names >= LOSS.many ? 'many' : 'few';

/* ---------- the ships ---------- */
export const SHIPS = {
  names: ['PATIENCE', 'THRESHOLD', 'LONG WAY ROUND'],
  more: 4,                       // men each stretch still fighting is sent when a ship goes
  up: (name, left) => ['THE ' + name + ' IS AWAY', left > 1 ? 'Its men are going to the next stretch.' : 'One ship left. Every man goes to the road.'],
  lines: [[['CMD', 'One ship up. Her men are coming across to you, General.']], [['CMD', 'That is two. Everybody to the road. Everybody.']]],
  file: { n: 5, gap: 2.3, speed: 2.1 },   // the families still going aboard each
};
export const OPENS = {
  // as the holding begins, by where the thirty-one are
  chips: { stand: [[WICK, 'Thirty-one of us with a chip in, General. We asked to stand where we could see the ships.']],
           keep: [[SEXTON, 'The thirty-one are aboard the last ship, with the hatch shut. Wick shut it himself.'], [HERO, 'Then we do this without them.']] },
  charge: [[SEXTON, 'After you, Master Quill.'], [SERA, 'Together, Commander.']],
  alone: [[SERA, 'Then I will stand where he stood.']],
  // (Sera dead at her own trial: you and the Commander, or only you)
  noSera: { charge: [[SEXTON, 'After you, General.'], [HERO, 'Together, Commander.']], alone: [[HERO, 'Then I will stand where he stood.']] },
  walker: null,
};

/* ---------- THE TONE. The frame: where Wick is, +z out of it toward you ---------- */
export const TONE = {
  first: 1.4, near: 6.5,         // s of quiet before it · m from him it is yours to do
  // on the line, in the gap where the road goes through; or at the top of the last ship's ramp
  at: { stand: { x: 0, z: 25.4, yaw: 0 }, keep: { x: LONGWATER_SPOTS.ramp[0], z: LONGWATER_SPOTS.ramp[1] + 1.2, yaw: Math.PI, up: 0.72 } },
  hud: { title: 'THE TONE', stand: 'WALK TO WICK', keep: 'GET TO THE LAST SHIP' },
  banner: { stand: ['EVERY ONE OF THEM STOPS', 'Thirty-one men, all along the dyke. Wick is on the road.'], keep: ['THE LAST SHIP', 'Thirty-one men aboard it, with the families. The hatch is opening.'] },
  line: { stand: [['CMD', 'General. That sound. They have all stopped.']], keep: [['CMD', 'General. That sound. The ship. Go to the ship!']] },
  frozen: { stand: [[-3.4, 0.5, 2.9], [-2.1, -1.5, 3.3], [2.5, -1.1, 3.0], [4.0, 0.3, -2.9], [6.2, -0.4, 3.1], [-6.0, -0.3, 3.0]], keep: [[-2.5, 0.9, 0.3], [2.5, 0.8, -0.3], [-3.9, 0.2, 0.5], [3.9, 0.1, -0.5]] },
  families: [[-0.8, -0.95], [0.75, -1.0], [0.05, -1.15]],   // behind him, on the ramp
  you: [0, null, 6.4, Math.PI], to: 1.75, party: [[-2.2, null, 7.2], [2.3, null, 7.4], [0.4, null, 8.6]], out: [0, 4.2, Math.PI], gap: 0.35,
  cmd: [[3.1, 4.6], [1.5, 2.6]],  // where the Commander is, and where he comes to
  shots: {
    wide: { from: [4.6, 2.7, 9.6], to: [-0.2, 1.35, 0.4], fov: 44, push: 0.05 },
    wick: { from: [0.75, 1.75, 3.1], to: [0.0, 1.72, 0], fov: 34, push: 0.08 },
    me: { from: [-0.95, 1.85, -1.5], to: [0.12, 1.72, 6.4], fov: 40, push: 0.05 },
    walk: { from: [3.9, 1.55, 2.6], to: [0, 1.45, 2.4], fov: 46, push: 0.06 },
    close: { from: [1.35, 1.78, 1.75], to: [0.0, 1.66, 0.05], fov: 38, push: 0.08 },
    mine: { from: [-0.75, 1.9, -0.55], to: [0.05, 1.98, 1.75], fov: 36, push: 0.06 },
    closeKeep: { from: [1.35, 2.1, 1.85], to: [0.0, 2.0, 0.05], fov: 40, push: 0.08 },
    meKeep: { from: [-1.5, 2.45, 0.5], to: [0.12, 1.45, 6.4], fov: 40, push: 0.05 },
    twoKeep: { from: [2.7, 1.95, 3.6], to: [0, 1.6, 0.8], fov: 42, push: 0.07 },
    two: { from: [3.3, 1.8, 1.7], to: [0, 1.62, 0.85], fov: 42, push: 0.07 },
    cmd: { from: [0.55, 1.85, 0.75], to: [1.5, 1.74, 2.6], fov: 38, push: 0.06 },
    sky: { from: [2.5, 1.7, 15], to: [0, 6.4, 38], fov: 48, push: 0.02 },
    skyKeep: { from: [-6.4, 1.6, 9.5], to: [0.0, 4.8, -3], fov: 50, push: 0.02 },
    out: { from: [-4.8, 2.1, 5.8], to: [0.4, 1.5, 1.2], fov: 44, push: 0.05 },
    last: { from: [-1.6, 1.65, 4.3], to: [0.15, 1.9, 1.75], fov: 40, push: 0.08 },
  },
  // cmd: whoever is left to say it (the Commander, or Hinge)
  beats: (cmd, chips) => { const me = chips === 'keep' ? 'meKeep' : 'me', two = chips === 'keep' ? 'twoKeep' : 'two', close = chips === 'keep' ? 'closeKeep' : 'close'; return [
    { shot: 'wide', act: 'tone', for: 2 },
    { shot: 'wick', act: 'turn', for: 1.2 },
    { shot: 'wide', who: cmd, say: 'General, stand away from him. That is not Wick.' },
    { shot: 'wick', ...wick('Good soldiers follow orders.') },
    { shot: me, ...you('He gave away his rifle every night for eight years, so he would never do this. He is still in there.') },
    { shot: me, ask: 'lower' },
    { shot: me, act: 'down', for: 0.8 },
    { shot: 'walk', ask: 'walkon', hold: true, time: 3.6 },
    { shot: close, act: 'here', ...wick('Good soldiers. Good soldiers follow...'), after: 0.4 },
    { shot: close, act: 'cut', for: 1.8 },
    { shot: close, ...wick('General? Why am I pointing this at you?') },
    { shot: two, ask: 'takerifle' },
    { shot: two, act: 'took', for: 0.9 },
    { shot: 'mine', ...you('It is nearly morning, Wick. My turn to mind this.') },
    { shot: 'cmd', act: 'wake', who: cmd, say: 'It stopped. All down the line, all at once. Nobody on this field did that.' },
    { shot: 'mine', ...you('Then who?') },
    { shot: chips === 'keep' ? 'skyKeep' : 'sky', act: 'lift', for: 4.4 },
    { shot: 'cmd', who: cmd, say: 'That was the last of them. There is nobody behind us now, General.' },
    { shot: 'two', act: 'back', ...wick('I would like that back, if you are done with it.') },
    { shot: 'last', ...you('They came all this way to find a door. Let us go and answer it.') },
    { shot: 'last', ask: 'thecall' },
    { shot: 'out', act: 'call', for: 1.5 },
  ]; },
};

/* ---------- THE ROLL. The frame: the row of helmets by the dyke, +z toward the quay ---------- */
export const ROLL = {
  at: { x: 0, z: 31, yaw: 0 }, near: 5.5,
  hud: { title: 'CALL THE ROLL', status: 'BACK TO THE DYKE' },
  choice: 'hilt', ways: { strike: 'sera', spare: 'his' },
  you: [0, null, 2.0, Math.PI], party: [[-1.9, null, 3.0], [2.1, null, 3.1], [0.3, null, 4.2]], out: [0, 3.0, 0], gap: 0.35,
  row: { gap: 0.46, most: 13, high: 0.62 },
  stand: { cmd: [0.75, -1.25], wick: [-1.75, -1.35], needle: [-2.75, -1.0], hinge: [2.0, -1.4], sera: [3.0, -0.75] },
  shots: {
    row: { from: [-2.0, 1.45, 1.75], to: [0.35, 0.86, -0.3], fov: 42, push: 0.08 },
    all: { from: [2.4, 1.9, 4.6], to: [-0.1, 1.25, -0.9], fov: 44, push: 0.05 },
    cmd: { from: [0.15, 1.9, 1.15], to: [0.75, 1.82, -1.25], fov: 36, push: 0.07 },
    mine: { from: [0.85, 1.85, -0.35], to: [0.0, 1.98, 2.0], fov: 38, push: 0.06 },
    wick: { from: [-1.05, 1.95, 2.0], to: [-2.2, 1.7, -1.2], fov: 40, push: 0.07 },
    sera: { from: [1.6, 1.9, 1.5], to: [2.95, 1.85, -0.75], fov: 36, push: 0.06 },
    hilt: { from: [1.75, 1.88, -0.55], to: [0.02, 1.6, 1.85], fov: 44, push: 0.06 },
    out: { from: [-5.4, 2.6, 6.4], to: [0.8, 1.2, -1.2], fov: 46, push: -0.06 },
  },
  /* q: { names, sexton, needle, wick, sera, chips }: who isn't here. What is said is worked out from it, the same on every screen */
  beats(q){
    const cmd = q.sexton ? HINGE : SEXTON, c = by(cmd), n = q.names.length, any = n || q.sexton || q.needle || q.wick, out = [];
    out.push({ shot: any ? 'row' : 'all', act: 'row', for: 2 });
    if (!any) out.push({ shot: 'cmd', ...c('I have been down the line twice, General.') }, { shot: 'mine', ...you('How many?') }, { shot: 'cmd', ...c('None. Every man who went down today got up again. I counted twice because I did not believe it.') });
    else {
      if (n) out.push({ shot: 'cmd', ...c(n > 1 ? 'We say the names, General. All of them, every time.' : 'We say the name, General. Every time.') }, { shot: 'row', ...c(q.names.map(w => w[0] + w.slice(1).toLowerCase()).join('. ') + '.') });
      if (q.needle) out.push(q.wick ? { shot: 'all', ...c('Needle. She had her hands on somebody else when they reached her.') } : { shot: 'wick', ...wick('Needle. She had her hands on somebody else when they reached her. She never looked up.') });
      if (q.wick) out.push(q.needle ? { shot: 'all', ...c('And Wick. He went first. He asked to.') } : { shot: 'wick', ...needle('Wick. I told him he was next on my list. I told him that for three years.') });
      if (q.sexton) out.push({ shot: 'cmd', ...hinge('And the Commander. He would not step back off the road. He said he had done it once.') });
      out.push({ shot: 'mine', ...you(q.chips === 'keep' || n < LOSS.many ? 'They held the door.' : 'I asked them to stand here.') });
      if (q.chips !== 'keep' && n >= LOSS.many) out.push({ shot: 'cmd', ...c('You asked. Nobody ever had. They would want you to know that.') });
    }
    if (!q.needle && !q.wick) out.push({ shot: 'wick', ...needle('You are next, Wick. Tonight. I mean it this time.') }, { shot: 'wick', ...wick('Yes, ma\'am. I will leave the door open.') });
    out.push({ shot: 'hilt', act: 'offer', ...(q.sexton ? hinge('You still have his General\'s lightsaber on your belt. He looked at it every day.') : by(SEXTON)('You still wear it. I can look at it now. I did not think I would.')) });
    out.push({ shot: 'hilt', act: 'ask', wait: 'answer', for: 0.4 });
    return out;
  },
  then: (q) => ({
    sera: [
      { shot: 'sera', act: 'sera', ...sera('I told you to wear it where he could see it.') },
      { shot: 'mine', ...you('He has seen it. It is yours now.') },
      { shot: 'sera', act: 'light', for: 1.6 },
      q.sexton ? { shot: 'sera', ...sera('He held a door for me this morning. I never said thank you.') } : { shot: 'cmd', ...by(SEXTON)('I had forgotten the sound of it. That is a good sound.') },
      { shot: 'out', act: 'rest', for: 2.6 },
    ],
    his: q.sexton ? [
      { shot: 'hilt', act: 'his', ...you('Lay it with him. He can give it back himself.') },
      { shot: 'cmd', ...hinge('He would like that, General. He would pretend he did not.') },
      { shot: 'out', act: 'rest', for: 2.6 },
    ] : [
      { shot: 'cmd', act: 'his', ...by(SEXTON)('I am no Jedi, General.') },
      { shot: 'mine', ...you('No. You are the man he was laughing with.') },
      { shot: 'cmd', act: 'took', ...by(SEXTON)('Yes. I was.') },
      { shot: 'out', act: 'rest', for: 2.6 },
    ],
  }),
};
