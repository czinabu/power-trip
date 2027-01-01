// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ASSIGNMENTS: a run of three missions with one ask kept through all of them. The Jedi are handed a COUNCIL CHARGE, the
// Mandalorian takes a BOUNTY PUCK, the trooper gets ORDERS. A hero holds one at a time, picked from three on the MISSIONS page
// (ui/assignments-ui.js), and it waits as long as it has to: nothing here has a clock on it. The missions can be won in any
// order, from the page or inside the campaign, alone or in a party (each player counts their own). Which three they are is
// dealt from the missions open to the hero (game/assignments.js), the ones that still have that medal to win first.
//
//   ask    what each of the three has to be won with (ASKS)
//   of     which missions it deals from (left out: any). { place }: one place's (data/places.js) · { side: true }: calls for
//          aid · { has }: missions with that kind of objective in them. It is only offered while three such are open
//   from   who hands it over · title · line: what they say · done: what they say when it is finished
// Add one: a row under its hero. Leaf data but for the medals' and places' own.

import { GUARD } from './after-kast.js';
import { bonusLine, bonusOf, parTime, mmss } from './medals.js';

export const ASKS = {
  win:   { say: 'Win all three', one: () => 'Win it', met: () => true, medal: 'clear' },
  clean: { say: 'Win all three without falling', one: () => 'Win it without falling', met: (r) => !r.fell, medal: null },
  par:   { say: 'Win all three inside par time', one: (def, hero) => 'Win it in ' + mmss(parTime(def, hero)) + ' or less', met: (r) => !!r.got.par, medal: 'par' },
  bonus: { say: 'Meet all three bonus goals', one: (def, hero) => bonusLine(bonusOf(def, hero), hero), met: (r) => !!r.got.bonus, medal: 'bonus' },
};

// what each hero calls one, many, and the row of three they pick from
export const CALLED = {
  jedi:    { one: 'COUNCIL CHARGE', many: 'COUNCIL CHARGES', tag: 'CHARGE', ic: 'holo', pick: 'the Council is asking for someone', take: 'ACCEPT', drop: 'HAND IT BACK' },
  mando:   { one: 'BOUNTY PUCK', many: 'BOUNTY PUCKS', tag: 'PUCK', ic: 'target', pick: 'three on the table, take one', take: 'TAKE IT', drop: 'PUT IT BACK' },
  trooper: { one: 'ORDERS', many: 'ORDERS', tag: 'ORDERS', ic: 'list', pick: 'three sets in, sign for one', take: 'SIGN FOR IT', drop: 'STAND DOWN' },
};

export const ASSIGNMENTS = {
  jedi: [
    { id: 'seen', from: 'THE COUNCIL', title: 'LET THEM SEE A ROBE', ask: 'win', line: 'Three places have stopped believing anyone is coming. Go and be seen.', done: 'They are telling it in the markets already. Somebody came.' },
    { id: 'healers', from: 'THE HEALERS', title: 'NO NEW PATIENTS', ask: 'clean', line: 'Every bed is full. Come home from all three on your own feet.', done: 'Three out, three back, and not a bandage gone. Thank you.' },
    { id: 'dusk', from: 'THE ARCHIVES', title: 'BEFORE DUSK', ask: 'par', line: 'The Council sits at dusk and wants to hear about all three. Do not make it wait.', done: 'It is written down, and the lamps are not even lit yet.' },
    { id: 'whole', from: 'THE YOUNGLINGS', title: 'THE WHOLE STORY', ask: 'bonus', line: 'We want to hear it done properly this time. With nothing left out.', done: 'Tell the second part again. The part where it all works.' },
    { id: 'blades', from: 'THE TEMPLE GUARD', title: 'THREE WHO CARRY BLADES', ask: 'win', of: { has: 'duel' }, line: 'Three of them, and none ever earned the right. Go and tell them so.', done: 'Three fewer. The gate will be quieter tonight.' },
    { id: 'slow', from: 'THE HEALERS', title: 'AT THEIR PACE', ask: 'clean', of: { has: 'escort' }, line: 'Frightened people walk slowly. Walk beside them, and do not fall down.', done: 'They asked your name. We told them.' },
    { id: 'lothal', from: 'THE COUNCIL', title: 'LOTHAL HAS ASKED TWICE', ask: 'win', of: { place: 'lothal' }, line: 'Twice they called, and twice we had nobody to send. Now we have you.', done: 'The Grass Sea is quiet. We should have gone the first time.' },
    { id: 'house', from: 'THE ARCHIVES', title: 'OUR OWN HOUSE', ask: 'bonus', of: { place: 'jedha' }, line: 'It is the temple. Leave it the way you would want to find it.', done: 'The dust is back where it belongs. So are we.' },
    { id: 'aid', from: 'THE COUNCIL', title: 'CALLS FOR AID', ask: 'win', of: { side: true }, line: 'Nobody important sent these. That is why they matter.', done: 'Three letters answered. There is a fourth. There is always a fourth.' },
    { id: 'wind', from: 'MASTER VAEL\'S OLD NOTES', title: 'LIKE THE WIND', ask: 'par', line: '"Haste is a mistake made quickly. Speed is the same thing, done right."', done: 'In the margin, in the same hand: "Better."' },
  ],
  mando: [
    { id: 'table', from: 'THE GUILD', title: 'THREE FOR ONE BUYER', ask: 'win', line: 'One buyer, three jobs. He pays when the last one lands.', done: 'Paid in full. He counted it twice, so you should too.' },
    { id: 'plate', from: 'THE ARMORER', title: 'MIND THE PLATE', ask: 'clean', line: 'I mended that plate yesterday. I would like it to still be mended tomorrow.', done: 'Not a dent. You were listening.' },
    { id: 'hour', from: 'A HUTT\'S CLERK', title: 'PAID BY THE HOUR', ask: 'par', line: 'My employer pays by the hour, and would prefer that it were a short one.', done: 'He is delighted. That was the noise.' },
    { id: 'half', from: 'A WIDOW IN SALT HOLLOW', title: 'NO HALF JOBS', ask: 'bonus', line: 'My husband never paid for half a job, and neither will I. Do all of it.', done: 'That is a whole job. Here. He would have liked you.' },
    { id: 'steel', from: 'THE GUILD', title: 'THEY FIGHT BACK', ask: 'win', of: { has: 'duel' }, line: 'Three pucks nobody else will pick up. They all come with a duel.', done: 'Nobody bet on you. Next time we will.' },
    { id: 'grass', from: 'THE FARMERS OF LOTHAL', title: 'ELEVEN CREDITS', ask: 'win', of: { place: 'lothal' }, line: 'We have eleven credits and a good bantha. They are on our grass again.', done: 'Keep the credits. The bantha has a name now, so we are keeping her.' },
    { id: 'fires', from: 'THE ARMORER', title: 'LET THE FIRES OUT', ask: 'win', of: { place: 'mustafar' }, line: 'What they take from us, they melt on Mustafar. Go and let the fires out.', done: 'Cold ash. Good. Beskar remembers who it belongs to.' },
    { id: 'alive', from: 'THE GUILD', title: 'WARM, NOT COLD', ask: 'clean', of: { has: 'escort' }, line: 'All three are deliveries. They are worth nothing if they stop breathing, and so are you.', done: 'All breathing. One of them left you a good review.' },
    { id: 'desk', from: 'THE GUILD', title: 'BOTTOM OF THE PILE', ask: 'win', of: { side: true }, line: 'These have been under a cup for a month. Somebody is still waiting on every one.', done: 'The pile is shorter, and the cup needs a new home.' },
    { id: 'foundlings', from: 'THE FOUNDLINGS', title: 'TELL IT RIGHT', ask: 'bonus', line: 'You always say "it went fine." This time make it go better than fine.', done: 'We are telling it to everybody. We made you taller.' },
  ],
  trooper: [
    { id: 'fronts', from: 'SECTOR COMMAND', title: 'THREE FRONTS', ask: 'win', line: 'Three fronts want a trooper who finishes things. We told them you were free.', done: 'All three holding. Command says well done, which it does not say.' },
    { id: 'bacta', from: 'THE MEDICS', title: 'WE ARE OUT OF BACTA', ask: 'clean', line: 'That is not a joke. That is the supply report. Stay on your feet.', done: 'Nothing used, nothing owed. You are our favourite.' },
    { id: 'gunship', from: 'THE FLIGHT DECK', title: 'THE GUNSHIP LEAVES', ask: 'par', line: 'It waits for nobody. It has already waited for you twice.', done: 'You were on the ramp before the engines were warm. We noticed.' },
    { id: 'form', from: 'THE QUARTERMASTER', title: 'EVERY BOX ON THE FORM', ask: 'bonus', line: 'There is a form. Every box on it gets a tick, trooper. Every one.', done: 'I have framed it.' },
    { id: 'line', from: 'SECTOR COMMAND', title: 'HOLD, THEN HOLD', ask: 'win', of: { has: 'hold' }, line: 'Three lines that must not move. You are good at standing where you are told.', done: 'Not a step back. The map is the same shape it was this morning.' },
    { id: 'ice', from: GUARD, title: 'COLD BOOTS', ask: 'win', of: { place: 'hoth' }, line: 'The ice front is moving again. You know the ground. So do they.', done: 'Hoth is ours, for whatever Hoth is worth.' },
    { id: 'shinies', from: 'THE NEW BATCH', title: 'WATCH AND LEARN', ask: 'clean', of: { has: 'duel' }, line: 'We have been told to watch how you do it. No pressure.', done: 'We took notes. Some of us took a lot of notes.' },
    { id: 'home', from: 'THE CAPTAIN', title: 'BRING THEM ALL HOME', ask: 'bonus', line: 'Anyone can win. I want it won the way I would have done it.', done: 'That is how I would have done it. Slower, but that is how.' },
    { id: 'early', from: 'THE FLIGHT DECK', title: 'TWO MINUTES EARLY', ask: 'par', line: 'On time is late. Early is on time. Nobody told the Separatists.', done: 'Early, three times over. They have started setting clocks by you.' },
    { id: 'books', from: 'NOBODY IN PARTICULAR', title: 'OFF THE BOOKS', ask: 'win', of: { side: true }, line: 'These orders do not exist, and neither does the thank you at the end of them.', done: '(There is a note under your bunk. It says thank you.)' },
  ],
};

// THE PRIZES for finishing them, worn at the belt (player/model/tally.js): one row a hero in APPEARANCE, as a bench lists parts
const TALLY = {
  jedi: ['BELT BEADS', [
    { id: 'first', name: 'First beads', n: 1, line: 'Three beads and a tassel, tied on by the youngling who brought you the charge.' },
    { id: 'long', name: 'Long cord', n: 4, line: 'One bead for each time you said yes. One of them is a chip of kyber.' },
    { id: 'full', name: 'Two cords', n: 10, line: 'The brass ring is the Council\'s gift. The younglings did the rest.' }]],
  mando: ['TRACKING FOBS', [
    { id: 'one', name: 'One fob', n: 1, line: 'Still blinking for somebody you have already found.' },
    { id: 'three', name: 'Three fobs', n: 4, line: 'One on each hip and one in front. People step aside in cantinas.' },
    { id: 'five', name: 'Five fobs', n: 10, line: 'A belt that blinks all the way round. The Guild has stopped asking for them back.' }]],
  trooper: ['ORDER DISCS', [
    { id: 'one', name: 'One disc', n: 1, line: 'Your first signed orders, in the clip where officers will see them.' },
    { id: 'three', name: 'Three discs', n: 4, line: 'A fan of them. Nobody asks if you are busy.' },
    { id: 'command', name: 'Command cylinders', n: 10, line: 'Two code cylinders beside the discs. You write the orders now.' }]],
};
export const tallyRow = (hero) => ({ id: 'tally', label: TALLY[hero][0], kind: 'part', set: (p) => ({ parts: { tally: p.id } }),
  parts: [{ id: 'none', name: 'None' }, ...TALLY[hero][1].map(({ n, ...p }) => ({ ...p, earn: { assignments: n } }))] });
