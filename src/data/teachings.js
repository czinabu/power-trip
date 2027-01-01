// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TEACHINGS: the masters of each hero's story, and what each of them makes of a power you already have.
   A master waits in the training grounds once the story has reached them (`at`). Their lesson is a few steps on the lesson
   board (game/tutorial.js, group 'masters'): try the new way, put it to use, then the challenge against live foes. Pass it
   and the power works their way, until you change it back on PROFILE > MASTERS (ui/teachings-ui.js), any time.

   THE RULE (Caleb, 2026-12-28): what a master teaches is either something the hero has nothing like, or a direct upgrade of
   the power: it still does all it did (`keep`), it does more (`more`), and it is stronger. Either way it has a move of its
   own that nothing else in the game uses. tools/smoke/teachings.mjs holds the numbers to it.

   WHEN (Caleb, 2026-12-28: later in the story, because of how good they are): each hero's three come one at a time from the
   close of Act II on, the strongest last, with the last battle still to fight. They stand here in that order.

   Each row:
     id · hero · power (its id in data/mastery.js) · by (who teaches it: data/cast.js) · at (the chapter that opens it)
     name · std (what the ordinary way is called on the page) · ds (what it does) · more / keep (what it adds, and what stays)
     mul · add · set   the tuning it lays over the power's own numbers, after its mastery ranks. Read by abil() like the
                       rest (data/mastery.js), which also marks the numbers with `taught: id`, for the code that behaves
                       differently: player/teachings/ and the powers' own files
     heirs             who teaches it if the story has killed the master: the first of them still alive, and after them Vael, who has to be
                       brought home for it first (KILLED and LAST below, game/masters.js). A step's `heir` is their word for it
     lesson            the lesson board's row (fields: data/tutorial.js). `have`: the power handed over for it
   Never in a duel between players: there every power is the ordinary one (game/teachings.js). */

const spread = (spots, o = {}) => spots.map(at => ({ type: 'grunt', at, dummy: true, ...o }));
const shooters = (spots) => spots.map(at => ({ type: 'blaster', at, sparring: true, rooted: true }));
const KNOT = [[-1.2, -3], [1.2, -3], [-0.6, -4.4], [0.6, -4.4]];
const ROUND = [[0, 3.4], [2.6, 5.4], [-2.6, 5.4], [0, 9.6]];   // round the spot the lesson starts on
const BASE = ['shiicho', null, null];

// the Jedi's masters you can kill, and the story's choice that says so (data/campaign-jedi.js JEDI_CHOICES: 'struck') · with every one of them dead
export const KILLED = { 'TARN ODO': 'tarn', 'SERA QUILL': 'sera', 'GENERAL KAST': 'general' };
export const LAST = { by: 'MASTER VAEL', at: 'chains' };

export const TEACHINGS = [
  /* ---------------- THE JEDI ---------------- */
  { id: 'spear', hero: 'jedi', power: 'push', by: 'GENERAL KAST', heirs: ['TARN ODO', 'SERA QUILL'], at: 'mustafar', name: 'THE SPEAR', std: 'FORCE PUSH',
    ds: 'Your push, with one long thrust driven through the middle of it.',
    more: 'Everyone in line ahead is hit harder, much further away, and floored', keep: 'The push still throws back everyone in front of you, as often as ever',
    // the thrust: half its width (rad), its reach and its throw against the push's own, and its damage
    set: { lance: { angle: 0.13, range: 1.7, knock: 1.2, dmg: 20 } },
    lesson: { have: {}, loadout: BASE, sub: 'A Force Push with a lance through the middle',
      done: 'One line, one thrust. You will not need to do it twice.',
      steps: [
        { sec: 'THE SPEAR', say: 'You push like you are clearing a table. Pick one of them. Push through them, not at them.',
          keys: 'F', do: 'Hit the far target with the Spear', ev: 'speared', need: 1, respawn: true, spawn: spread([[0, -12]]) },
        { say: 'A line of soldiers is one target, if you stand in the right place.',
          keys: 'F', do: 'Drive the Spear through 3 targets at once', ev: 'speared', min: { n: 3 }, need: 1, respawn: true, spawn: spread([[-3, -2], [-1.5, -5], [0, -8], [4, -6]]) },
        { sec: 'KAST\'S CHALLENGE', say: 'They will not line up for you. Make them.', heir: 'This is how Rhenna Kast finished every lesson. They will not line up for you. Make them.', heal: true,
          keys: 'F', do: 'Drive the Spear through 2 foes at once, 3 times', ev: 'speared', min: { n: 2 }, need: 3, spawn: 'wave', wave: { grunt: 7 }, again: true },
      ] } },
  { id: 'circle', hero: 'jedi', power: 'throw', by: 'SERA QUILL', heirs: ['GENERAL KAST', 'TARN ODO'], at: 'chase', name: 'CIRCLING BLADE', std: 'SABER THROW',
    ds: 'Tap to throw your saber as ever. Keep the button held and it circles you, cutting whoever is close.',
    more: 'Cuts on every side while you move, over and over. Let go to call it back', keep: 'A tap is the ordinary throw, as far and as hard',
    set: { hold: 0.22, cut: 0.65, shove: 4, near: 0.9, ring: 3.1, reach: 4.6, turn: 5.6, stay: 4.2, again: 1.05 },
    lesson: { have: { throw: true, barrier: false }, loadout: BASE, sub: 'A thrown saber that circles you',
      done: 'You kept moving. Most people stop to watch it.',
      steps: [
        { sec: 'CIRCLING BLADE', say: 'You throw it like a stone, and then you wait for it. Throw it, and do not let it go. Keep hold, and it will come round you.',
          keys: 'HOLD RMB + HOLD LMB', do: 'Throw your saber and keep LMB held: it circles you. Cut a target with it', ev: 'circled', need: 1, respawn: true, spawn: spread(ROUND) },
        { say: 'It goes where you go, and it finds whoever is near. Walk it through them.',
          keys: 'HOLD RMB + HOLD LMB', do: 'Cut 3 targets with one throw', ev: 'circled', min: { n: 3 }, uniq: 'id', need: 1, respawn: true, spawn: spread([[0, 2], [2, -1], [-2, -1], [0, -4]]) },
        { sec: 'SERA\'S CHALLENGE', say: 'Six of them, and no blade in your hand. This is the fun part.', heir: 'Six of them, and no blade in your hand. Sera Quill would have called this the fun part.', heal: true,
          keys: 'HOLD RMB + HOLD LMB', do: 'Cut 3 foes with one throw, twice', ev: 'circled', min: { n: 3 }, uniq: 'id', need: 2, spawn: 'wave', wave: { grunt: 7 }, again: true },
      ] } },
  { id: 'breath', hero: 'jedi', power: 'barrier', by: 'TARN ODO', heirs: ['GENERAL KAST', 'SERA QUILL'], at: 'spearhead', name: 'HELD BREATH', std: 'FORCE BARRIER',
    ds: 'Everyone near you stops where they stand, mid-step or mid-swing, until you let go.',
    more: 'Held foes cannot move, strike or guard, and take half as much damage again. V again lets them all go, reeling', keep: 'It still soaks blows, stops bolts and throws them back',
    // r: m it reaches · strong: s a named foe or a duellist stays held · struck: s a foe stays held once a blow lands on it · open: s they reel when let go
    set: { still: { r: 6, strong: 1.1, struck: 0.6, open: 1.2 } },
    lesson: { have: { barrier: true, throw: false }, loadout: BASE, sub: 'A barrier that stops the foes round you too',
      done: 'You stood, and you did not answer until it was time. That is the whole of it.',
      steps: [
        { sec: 'HELD BREATH', say: 'You stop their fire, and you leave the men who fired it walking about. Breathe in. Stop them as well.',
          keys: 'V · V', do: 'Hold a target still, then let go', ev: 'breath', min: { n: 1 }, need: 1, respawn: true, spawn: spread([[0, -3]]) },
        { say: 'Now choose the moment. Wait until they are all round you.',
          keys: 'V · V', do: 'Hold 3 targets still at once, then let go', ev: 'breath', min: { n: 3 }, need: 1, respawn: true, spawn: spread(KNOT) },
        { sec: 'TARN\'S CHALLENGE', say: 'I held a door for a day and a night. Hold this floor for a minute.', heir: 'Tarn Odo held a door with this for a day and a night. Somebody has to know how. Hold this floor for a minute.', heal: true,
          keys: 'V · V', do: 'Hold 3 foes still in one breath and let go, twice', ev: 'breath', min: { n: 3 }, need: 2, spawn: 'wave', wave: { grunt: 6, blaster: 2 }, again: true },
      ] } },

  /* ---------------- THE MANDALORIAN ---------------- */
  { id: 'boots', hero: 'mando', power: 'grapple', by: 'SKYE', at: 'mustafar', name: 'BOOTS FIRST', std: 'GRAPPLING HOOK',
    ds: 'Keep X held and the hook takes you to them, and you land with both boots.',
    more: 'Crosses the field to anyone, and the kick floors them. A foe too big to pull always gets it', keep: 'A tap still pulls a foe to you',
    set: { kick: { hold: 0.2, dmg: 44, knock: 21, reel: 1.1, boss: 0.7, lift: 5.5, up: 9 } },
    lesson: { have: { grapple: true, slam: false }, sub: 'A grapple that carries you in, feet first', done: 'Ha! See? Faster than walking.',
      steps: [
        { sec: 'BOOTS FIRST', say: 'You stand still and drag them over to you. Why? You are the one with the good boots.',
          keys: 'HOLD X', do: 'Fire the hook and keep X held: it takes you in. Kick the target', ev: 'bootsFirst', need: 1, respawn: true, spawn: spread([[0, -9]]) },
        { say: 'Do not stop when you land. Look for the next one while you are in the air.',
          keys: 'HOLD X', do: 'Kick 3 different targets', ev: 'bootsFirst', uniq: 'foe', need: 3, spawn: spread([[-7, -8], [0, -12], [7, -8], [6, 6], [-6, 6]]) },
        { sec: 'SKYE\'S CHALLENGE', say: 'Now they shoot back. Do not let your feet touch the floor for long.', heal: true,
          keys: 'HOLD X', do: 'Kick 6 foes', ev: 'bootsFirst', need: 6, spawn: 'wave', wave: { grunt: 4, blaster: 4 }, again: true },
      ] } },
  { id: 'scorch', hero: 'mando', power: 'flame', by: 'KAEL VARR', at: 'chase', name: 'SCORCHED GROUND', std: 'FLAMETHROWER',
    ds: 'You sweep the fire low, and it sticks to the ground and burns whoever crosses it.',
    more: 'Lay a burning line and fight from behind it', keep: 'The stream burns as hard and reaches as far as ever',
    // swing · wide: how fast he sweeps it from side to side, and how far (m)
    set: { ground: { r: 1.25, time: 4.5, dps: 10, gap: 0.09, most: 22, swing: 5.5, wide: 1.3 } },
    lesson: { have: { flame: true }, sub: 'Fire that stays on the ground', done: 'Twenty years on my own taught me that one. Now it is the clan\'s.',
      steps: [
        { sec: 'SCORCHED GROUND', say: 'You aim at the man. Aim at the floor in front of him, and let him do the rest.',
          keys: 'HOLD F', do: 'Set the ground alight under a target', ev: 'groundFire', need: 1, respawn: true, spawn: spread([[-1.5, 1], [1.5, 1]]) },
        { sec: 'KAEL\'S CHALLENGE', say: 'I was one against many for a long time. You do not chase them. You choose where they walk.', heal: true,
          keys: 'HOLD F', do: 'Catch 6 foes on burning ground', ev: 'groundFire', uniq: 'foe', need: 6, spawn: 'wave', wave: { grunt: 8 }, again: true },
      ] } },
  { id: 'watch', hero: 'mando', power: 'birds', by: 'BRAKKA', at: 'spearhead', name: 'THE WATCH', std: 'WHISTLING BIRDS',
    ds: 'Keep V held and the birds circle you, and strike whoever gets close.',
    more: 'Needs no marks, guards you from every side, and each bird hits half as hard again', keep: 'A tap still sends them after the foes you have marked',
    set: { watch: { hit: 1.5, r: 1.9, see: 6.2, time: 11, turn: 2.6, gap: 0.35 } },
    lesson: { have: { birds: true, deto: false }, sub: 'Whistling Birds that stand guard', done: 'Good. Five little ones slept behind those birds for two years.',
      steps: [
        { sec: 'THE WATCH', say: 'You send them hunting. I had children in a tower. I taught mine to stay home.',
          keys: 'HOLD V', do: 'Keep V held until the birds circle you, then walk to the targets', ev: 'birdWatch', need: 3, respawn: true, spawn: spread(KNOT) },
        { sec: 'BRAKKA\'S CHALLENGE', say: 'They come up the lane every hour. Let them come.', heal: true,
          keys: 'HOLD V', do: 'Let the birds strike 8 foes that come close', ev: 'birdWatch', need: 8, spawn: 'wave', wave: { grunt: 9 }, again: true },
      ] } },

  /* ---------------- THE ARC TROOPER ---------------- */
  { id: 'march', hero: 'trooper', power: 'bshield', by: 'BRISK', at: 'mustafar', name: 'WALKING SHIELD', std: 'BUBBLE SHIELD',
    ds: 'The bubble goes where you go.',
    more: 'Cross open ground under fire, and keep shooting', keep: 'As wide as ever, and it lasts as long',
    set: { walk: true },
    lesson: { have: { bshield: true }, sub: 'A bubble shield you carry with you', done: 'And you didn\'t even spill your ration bar.',
      steps: [
        { sec: 'WALKING SHIELD', say: 'A shield that stays put is a very nice tent. I pulled the anchor out of mine. Go for a walk.',
          keys: 'V', do: 'Raise the shield and walk into their fire: stop 4 bolts on the move', ev: 'walkStop', need: 4, heal: true, spawn: shooters([[-4, -9], [4, -9], [0, -11]]) },
        { sec: 'BRISK\'S CHALLENGE', say: 'All right, all of them at once. Stay moving. Standing still is how you get a nickname.', heal: true,
          keys: 'V', do: 'Stop 15 bolts on the move', ev: 'walkStop', need: 15, spawn: 'wave', wave: { blaster: 7 }, again: true },
      ] } },
  { id: 'order', hero: 'trooper', power: 'scan', by: 'SGT. VANT', at: 'chase', name: 'KILL ORDER', std: 'RECON SCAN',
    ds: 'The scan marks them all, and you name the one you aim at. When it falls, the order jumps to the next.',
    more: 'The named foe takes far more damage from everyone, one after another', keep: 'Everyone else nearby is still marked',
    set: { chain: { mark: 0.45, near: 15, time: 6, most: 6 } },
    lesson: { have: { scan: true }, sub: 'A scan that names one target at a time', done: 'One name at a time, brother. That\'s how you get to the end of a list.',
      steps: [
        { sec: 'KILL ORDER', say: 'You light up the whole room and then nobody knows who to shoot. Call one. Say who.',
          keys: 'Q', do: 'Name one target, then drop it', ev: 'orderNext', need: 1, respawn: true, spawn: spread([[-3, -8], [0, -9], [3, -8]]) },
        { sec: 'VANT\'S CHALLENGE', say: 'One goes down, the next one\'s already called. Keep the list moving.', heal: true,
          keys: 'Q', do: 'Pass one order along 3 times before it runs out, twice', ev: 'orderNext', min: { n: 3 }, uniq: 'id', need: 2, spawn: 'wave', wave: { grunt: 6, blaster: 3 }, again: true },
      ] } },
  { id: 'hammer', hero: 'trooper', power: 'artillery', by: 'HAMMER', at: 'spearhead', name: 'HAMMERFALL', std: 'ARTILLERY BARRAGE',
    ds: 'One huge shell lands first and throws them up, and the barrage comes down on top of them.',
    more: 'A huge blast that floors everyone under it before the rest arrives', keep: 'The whole barrage still falls',
    // after: s from the huge one to the first of the rest
    set: { one: { radius: 5.6, dmg: 110, knock: 8, lift: 9, after: 0.55 } },
    lesson: { have: { artillery: true }, sub: 'A huge shell ahead of the barrage', done: 'BOOM. Yeah. That\'s the one.',
      steps: [
        { sec: 'HAMMERFALL', say: 'Lots of little shells. Pop, pop, pop. No. Big one FIRST. Then pop, pop, pop.',
          keys: 'Z', do: 'Land the huge shell on 3 targets at once', ev: 'hammerfall', min: { n: 3 }, need: 1, respawn: true, spawn: spread([[-1.2, -10], [1.2, -10], [0, -12], [0, -8.5]]) },
        { sec: 'HAMMER\'S CHALLENGE', say: 'They run when they hear it. So put it where they\'re going.', heal: true,
          keys: 'Z', do: 'Catch 6 foes under the huge shell', ev: 'hammerfall', count: 'n', need: 6, spawn: 'wave', wave: { grunt: 8, blaster: 2 }, again: true },
      ] } },
];

export const TEACHING = Object.fromEntries(TEACHINGS.map(t => [t.id, t]));
export const teachingsOf = (hero) => TEACHINGS.filter(t => t.hero === hero);

// the page's words, and the ones the training shows (ui/teachings-ui.js, game/tutorial.js)
export const TEACH_WORDS = {
  page: 'MASTERS', group: 'THE MASTERS',
  lead: 'A master can make a power you have stronger, or turn it into something new. Switch back any time.',
  waits: 'NOT MET YET', waitsLine: 'The story will bring you to them.',
  ask: 'Waits for you in the training grounds.', train: 'TAKE THE LESSON', again: 'TRAIN IT AGAIN', notNow: 'Take the lesson between runs, in the training grounds.',
  gain: 'New', keep: 'You keep', use: 'IN USE', yours: 'Now yours, and in use. Switch it on PROFILE, under MASTERS.',
};
