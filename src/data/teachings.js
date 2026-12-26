// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TEACHINGS: the masters of each hero's story, and the other way each of them uses a power you already have.
   A master waits in the training grounds once the story has reached them (`at`). Their lesson is a few steps on the lesson
   board (game/tutorial.js, group 'masters'): try the new way, put it to use, then the challenge against live foes. Pass it
   and the power works their way, until you change it back on PROFILE > MASTERS (ui/teachings-ui.js), any time.

   THE RULE: a teaching is a different use of the power, never a stronger one. Each gives something up (`less`), and
   tools/smoke/teachings.mjs holds the numbers to it. A rank opens looks, a master opens a choice.

   Each row:
     id · hero · power (its id in data/mastery.js) · by (who teaches it: data/cast.js) · at (the chapter that opens it)
     name · std (what the ordinary way is called on the page) · ds (what it does) · more / less (what you gain and give up)
     mul · add · set   the tuning it lays over the power's own numbers, after its mastery ranks. Read by abil() like the
                       rest (data/mastery.js), which also marks the numbers with `taught: id`, for the code that behaves
                       differently: player/teachings/ and the powers' own files
     lesson            the lesson board's row (fields: data/tutorial.js). `have`: the power handed over for it
   Never in a duel between players: there every power is the ordinary one (game/teachings.js). */

const spread = (spots, o = {}) => spots.map(at => ({ type: 'grunt', at, dummy: true, ...o }));
const shooters = (spots) => spots.map(at => ({ type: 'blaster', at, sparring: true, rooted: true }));
const KNOT = [[-1.2, -3], [1.2, -3], [-0.6, -4.4], [0.6, -4.4]];
const ROUND = [[0, 3.4], [2.6, 5.4], [-2.6, 5.4], [0, 9.6]];   // round the spot the lesson starts on
const BASE = ['shiicho', null, null];

export const TEACHINGS = [
  /* ---------------- THE JEDI ---------------- */
  { id: 'breath', hero: 'jedi', power: 'barrier', by: 'TARN ODO', at: 'trial-first', name: 'HELD BREATH', std: 'FORCE BARRIER',
    ds: 'The barrier keeps everything it stops, then lets it go in one blast.',
    more: 'The more you take, the harder the blast. V again lets it go early', less: 'Bolts are swallowed, not sent back, and raising it shoves nobody far',
    mul: { castKnock: 0.45 }, set: { full: 65, bolt: 9, blast: { dmg: 72, near: 5, far: 9, knock: 12, rise: 16 } },
    lesson: { have: { barrier: true, throw: false }, loadout: BASE, sub: 'A barrier that keeps what it stops, then gives it back',
      done: 'You stood, and you did not answer until it was time. That is the whole of it.',
      steps: [
        { sec: 'HELD BREATH', say: 'Your barrier throws everything back the moment it lands. That is a flinch. Take their fire in, and keep it.', heal: true,
          keys: 'V', do: 'Raise your barrier and let their bolts fill it, then let it go', ev: 'breath', min: { k: 0.35 }, need: 1, spawn: shooters([[-4, -4], [4, -4], [0, -6]]) },
        { say: 'Now choose the moment. Hold it until they are close, then press again.',
          keys: 'V · V', do: 'Let it go on 3 targets at once', ev: 'breath', min: { n: 3 }, need: 1, respawn: true, spawn: spread(KNOT) },
        { sec: 'TARN\'S CHALLENGE', say: 'I held a door for a day and a night. Hold this floor for a minute.', heal: true,
          keys: 'V · V', do: 'Catch 3 foes in one breath, twice', ev: 'breath', min: { n: 3 }, need: 2, spawn: 'wave', wave: { grunt: 6, blaster: 2 }, again: true },
      ] } },
  { id: 'circle', hero: 'jedi', power: 'throw', by: 'SERA QUILL', at: 'trial-acrobat', name: 'CIRCLING BLADE', std: 'SABER THROW',
    ds: 'Tap to throw your saber as ever. Keep the button held and it circles you, cutting whoever is close.',
    more: 'Covers every side while you move. Let go to call it back', less: 'While it circles it cuts lighter, reaches nobody far away, and your hand is empty',
    set: { hold: 0.22, cut: 0.45, shove: 4, near: 0.9, ring: 3.1, reach: 4.6, turn: 5.6, stay: 4.2, again: 1.05 },
    lesson: { have: { throw: true, barrier: false }, loadout: BASE, sub: 'A thrown saber that circles you',
      done: 'You kept moving. Most people stop to watch it.',
      steps: [
        { sec: 'CIRCLING BLADE', say: 'You throw it like a stone, and then you wait for it. Throw it, and do not let it go. Keep hold, and it will come round you.',
          keys: 'HOLD RMB + HOLD LMB', do: 'Throw your saber and keep LMB held: it circles you. Cut a target with it', ev: 'circled', need: 1, respawn: true, spawn: spread(ROUND) },
        { say: 'It goes where you go, and it finds whoever is near. Walk it through them.',
          keys: 'HOLD RMB + HOLD LMB', do: 'Cut 3 targets with one throw', ev: 'circled', min: { n: 3 }, uniq: 'id', need: 1, respawn: true, spawn: spread([[0, 2], [2, -1], [-2, -1], [0, -4]]) },
        { sec: 'SERA\'S CHALLENGE', say: 'Six of them, and no blade in your hand. This is the fun part.', heal: true,
          keys: 'HOLD RMB + HOLD LMB', do: 'Cut 3 foes with one throw, twice', ev: 'circled', min: { n: 3 }, uniq: 'id', need: 2, spawn: 'wave', wave: { grunt: 7 }, again: true },
      ] } },
  { id: 'spear', hero: 'jedi', power: 'push', by: 'GENERAL KAST', at: 'trial-knight', name: 'THE SPEAR', std: 'FORCE PUSH',
    ds: 'The push goes out as one long, narrow thrust through everyone in line.',
    more: 'Hits harder and reaches much further, and floors the whole line', less: 'It touches nobody to either side, and takes longer to come back',
    mul: { range: 1.7, knock: 1.2, cd: 1.5 }, set: { angle: 0.13, dmg: 14 },
    lesson: { have: {}, loadout: BASE, sub: 'A Force Push as narrow as a lance',
      done: 'One line, one thrust. You will not need to do it twice.',
      steps: [
        { sec: 'THE SPEAR', say: 'You push like you are clearing a table. Pick one of them. Push through them, not at them.',
          keys: 'F', do: 'Hit the far target with the Spear', ev: 'speared', need: 1, respawn: true, spawn: spread([[0, -12]]) },
        { say: 'A line of soldiers is one target, if you stand in the right place.',
          keys: 'F', do: 'Drive the Spear through 3 targets at once', ev: 'speared', min: { n: 3 }, need: 1, respawn: true, spawn: spread([[-3, -2], [-1.5, -5], [0, -8], [4, -6]]) },
        { sec: 'KAST\'S CHALLENGE', say: 'They will not line up for you. Make them.', heal: true,
          keys: 'F', do: 'Drive the Spear through 2 foes at once, 3 times', ev: 'speared', min: { n: 2 }, need: 3, spawn: 'wave', wave: { grunt: 7 }, again: true },
      ] } },

  /* ---------------- THE MANDALORIAN ---------------- */
  { id: 'scorch', hero: 'mando', power: 'flame', by: 'KAEL VARR', at: 'trial-first', name: 'SCORCHED GROUND', std: 'FLAMETHROWER',
    ds: 'The fire sticks to the ground and burns whoever crosses it.',
    more: 'Lay a burning line and fight from behind it', less: 'The stream itself hurts far less, and reaches less far',
    mul: { dmg: 0.4, range: 0.85 }, set: { ground: { r: 1.25, time: 4.5, dps: 10, gap: 0.09, most: 22 } },
    lesson: { have: { flame: true }, sub: 'Fire that stays on the ground', done: 'Twenty years on my own taught me that one. Now it is the clan\'s.',
      steps: [
        { sec: 'SCORCHED GROUND', say: 'You aim at the man. Aim at the floor in front of him, and let him do the rest.',
          keys: 'HOLD F', do: 'Set the ground alight under a target', ev: 'groundFire', need: 1, respawn: true, spawn: spread([[-1.5, 1], [1.5, 1]]) },
        { sec: 'KAEL\'S CHALLENGE', say: 'I was one against many for a long time. You do not chase them. You choose where they walk.', heal: true,
          keys: 'HOLD F', do: 'Catch 6 foes on burning ground', ev: 'groundFire', uniq: 'foe', need: 6, spawn: 'wave', wave: { grunt: 8 }, again: true },
      ] } },
  { id: 'boots', hero: 'mando', power: 'grapple', by: 'SKYE', at: 'trial-acrobat', name: 'BOOTS FIRST', std: 'GRAPPLING HOOK',
    ds: 'The hook always takes you to them, and you land with both boots.',
    more: 'Crosses the field to anyone, and the kick floors them', less: 'It never pulls a foe out of cover to you',
    set: { kick: { dmg: 34, knock: 21, reel: 1.1, boss: 0.7, lift: 5.5, up: 9 } },
    lesson: { have: { grapple: true, slam: false }, sub: 'A grapple that carries you in, feet first', done: 'Ha! See? Faster than walking.',
      steps: [
        { sec: 'BOOTS FIRST', say: 'You stand still and drag them over to you. Why? You are the one with the good boots.',
          keys: 'X', do: 'Grapple to a target and kick it', ev: 'bootsFirst', need: 1, respawn: true, spawn: spread([[0, -9]]) },
        { say: 'Do not stop when you land. Look for the next one while you are in the air.',
          keys: 'X', do: 'Kick 3 different targets', ev: 'bootsFirst', uniq: 'foe', need: 3, spawn: spread([[-7, -8], [0, -12], [7, -8], [6, 6], [-6, 6]]) },
        { sec: 'SKYE\'S CHALLENGE', say: 'Now they shoot back. Do not let your feet touch the floor for long.', heal: true,
          keys: 'X', do: 'Kick 6 foes', ev: 'bootsFirst', need: 6, spawn: 'wave', wave: { grunt: 4, blaster: 4 }, again: true },
      ] } },
  { id: 'watch', hero: 'mando', power: 'birds', by: 'BRAKKA', at: 'trial-knight', name: 'THE WATCH', std: 'WHISTLING BIRDS',
    ds: 'The birds circle you and strike whoever gets close.',
    more: 'Needs no marks, and guards you from every side while you fight', less: 'They will not go after anyone far away',
    set: { watch: { r: 1.9, see: 6.2, time: 11, turn: 2.6, gap: 0.35 } },
    lesson: { have: { birds: true, deto: false }, sub: 'Whistling Birds that stand guard', done: 'Good. Five little ones slept behind those birds for two years.',
      steps: [
        { sec: 'THE WATCH', say: 'You send them hunting. I had children in a tower. I taught mine to stay home.',
          keys: 'V', do: 'Call up the birds, then walk to the targets', ev: 'birdWatch', need: 3, respawn: true, spawn: spread(KNOT) },
        { sec: 'BRAKKA\'S CHALLENGE', say: 'They come up the lane every hour. Let them come.', heal: true,
          keys: 'V', do: 'Let the birds strike 8 foes that come close', ev: 'birdWatch', need: 8, spawn: 'wave', wave: { grunt: 9 }, again: true },
      ] } },

  /* ---------------- THE ARC TROOPER ---------------- */
  { id: 'order', hero: 'trooper', power: 'scan', by: 'SGT. VANT', at: 'siege', name: 'KILL ORDER', std: 'RECON SCAN',
    ds: 'Marks the one foe you aim at. When it falls, the mark jumps to the next.',
    more: 'The marked foe takes far more damage from everyone, one after another', less: 'Only one foe is marked at a time',
    mul: { range: 1.25 }, add: { mark: 0.45 }, set: { chain: { near: 15, time: 6, most: 6 } },
    lesson: { have: { scan: true }, sub: 'A scan for one target at a time', done: 'One name at a time, brother. That\'s how you get to the end of a list.',
      steps: [
        { sec: 'KILL ORDER', say: 'You light up the whole room and then nobody knows who to shoot. Call one. Say who.',
          keys: 'Q', do: 'Mark one target, then drop it', ev: 'orderNext', need: 1, respawn: true, spawn: spread([[-3, -8], [0, -9], [3, -8]]) },
        { sec: 'VANT\'S CHALLENGE', say: 'One goes down, the next one\'s already called. Keep the list moving.', heal: true,
          keys: 'Q', do: 'Pass one mark along 3 times before it runs out, twice', ev: 'orderNext', min: { n: 3 }, uniq: 'id', need: 2, spawn: 'wave', wave: { grunt: 6, blaster: 3 }, again: true },
      ] } },
  { id: 'march', hero: 'trooper', power: 'bshield', by: 'BRISK', at: 'trial-first', name: 'WALKING SHIELD', std: 'BUBBLE SHIELD',
    ds: 'A smaller bubble that moves with you.',
    more: 'Cross open ground under fire, and keep shooting', less: 'It covers less ground and is gone sooner',
    mul: { radius: 0.56, time: 0.72 }, set: { walk: true },
    lesson: { have: { bshield: true }, sub: 'A bubble shield you carry with you', done: 'And you didn\'t even spill your ration bar.',
      steps: [
        { sec: 'WALKING SHIELD', say: 'A shield that stays put is a very nice tent. I pulled the anchor out of mine. Go for a walk.',
          keys: 'V', do: 'Raise the shield and walk into their fire: stop 4 bolts on the move', ev: 'walkStop', need: 4, heal: true, spawn: shooters([[-4, -9], [4, -9], [0, -11]]) },
        { sec: 'BRISK\'S CHALLENGE', say: 'All right, all of them at once. Stay moving. Standing still is how you get a nickname.', heal: true,
          keys: 'V', do: 'Stop 15 bolts on the move', ev: 'walkStop', need: 15, spawn: 'wave', wave: { blaster: 7 }, again: true },
      ] } },
  { id: 'hammer', hero: 'trooper', power: 'artillery', by: 'HAMMER', at: 'mustafar', name: 'HAMMERFALL', std: 'ARTILLERY BARRAGE',
    ds: 'One huge shell in place of the barrage.',
    more: 'Everything it can do, in one blast on one spot', less: 'It falls later, and holds no ground once it has landed',
    mul: { cost: 1 }, set: { one: { shells: 13, delay: 1.7, radius: 6.6, dmg: 175, knock: 26, lift: 8 } },
    lesson: { have: { artillery: true }, sub: 'One shell, and it is a big one', done: 'BOOM. Yeah. That\'s the one.',
      steps: [
        { sec: 'HAMMERFALL', say: 'Lots of little shells. Pop, pop, pop. No. One. Big.',
          keys: 'Z', do: 'Drop the shell on 3 targets at once', ev: 'hammerfall', min: { n: 3 }, need: 1, respawn: true, spawn: spread([[-1.2, -10], [1.2, -10], [0, -12], [0, -8.5]]) },
        { sec: 'HAMMER\'S CHALLENGE', say: 'They run when they hear it. So put it where they\'re going.', heal: true,
          keys: 'Z', do: 'Catch 6 foes under the shell', ev: 'hammerfall', count: 'n', need: 6, spawn: 'wave', wave: { grunt: 8, blaster: 2 }, again: true },
      ] } },
];

export const TEACHING = Object.fromEntries(TEACHINGS.map(t => [t.id, t]));
export const teachingsOf = (hero) => TEACHINGS.filter(t => t.hero === hero);

// the page's words, and the ones the training shows (ui/teachings-ui.js, game/tutorial.js)
export const TEACH_WORDS = {
  page: 'MASTERS', group: 'THE MASTERS',
  lead: 'A master can show you another way to use a power. Neither way is stronger: pick the one you like, any time.',
  waits: 'NOT MET YET', waitsLine: 'The story will bring you to them.',
  ask: 'Waits for you in the training grounds.', train: 'TAKE THE LESSON', again: 'TRAIN IT AGAIN', notNow: 'Take the lesson between runs, in the training grounds.',
  gain: 'You gain', lose: 'You give up', use: 'IN USE', yours: 'Now yours, and in use. Switch it on PROFILE, under MASTERS.',
};
