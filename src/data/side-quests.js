// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIDE MISSIONS, handed out at the temple on Tython (the CALLS FOR AID stone in the Grand Hall, data/hub.js) and listed on
// the Missions page. Each is built from a story mission's own objectives on that mission's own map, the way an arcade
// contract is (data/arcade.js), but written by hand: who asked, what it is for, the foe's name. Edit the words freely.
//
// A side mission's id is 'side:<slug>', and data/arcade.js missionById builds it from that id alone, so a co-op guest (and
// a reload) runs exactly the mission the host picked. game/mission.js plays it like any other mission; game/profile.js
// pays rank XP for it (more the first time), and the saber builder's Seeker emitter waits for a few of them.
//
// One entry:
//   slug, title, place (shown under the title), blurb, threat (1-5 pips)
//   rank      the hero's rank index it waits for (game/profile.js: 0 from the first day, 1 Knight / Verd / Sergeant,
//             2 Master / Alor / Lieutenant): the Council trusts you with more as you rise
//   after     the campaign chapter (its slot id, data/campaign.js: every hero's story has it) THIS hero must have cleared
//             first (game/zone-gate.js heroCleared). Nothing is handed out before the story starts, and a side mission
//             hands over only the kit the hero's story has earned (game/flow.js checkUnlocks), so this keeps each one
//             where its kit makes sense
//   from      the story mission whose map and objectives it uses (data/missions.js)
//   take      the objectives it plays, in order: { i: the source objective's index, ...anything laid over it }. A field
//             set here replaces the source's (title / say / task, a duel's name and foe, a console's name...). `say` and
//             `task` may be one string for every hero or { jedi, mando, trooper }
//   ask       the voice's line as the mission is handed out (the temple panel shows it)
//   done      the line when it is won (what it pays is worked out for the hero in hand: game/next-up.js winPays)
//             startFrom: n takes the source objective n's `start` (where a retry of it begins)
//   start · route   where it begins, and the line a chase runs, on a map of its own plan
//   (a slug in data/recuts.js RECUTS is played on its OWN PLAN of the map: the same world, laid out afresh for this call
//             alone. Every place in it is then written out below, off that file's CUT_SPOTS, and the source gives only its fight)
//   legs      (a chase) how many of the source's pursuit legs its route keeps
//   escort / quarry (optional) replace the source mission's own (who you walk, who you chase)
//   post      a VETERAN side mission (the post-game): it waits for the hero's campaign to be beaten, as NEW GAME+ does
//   also      a second chapter it waits for (Act II is played in either order)
//   needs     the slug of the side mission that has to be won first · then: the one this leads straight into (game/next-up.js offers it)
//   muts      the mutators it always runs with (data/ngplus.js NG_MUTATORS), shown on its card
//   sig       [n, twist] a signature twist from the deck (data/twist-deck.js) laid on its n-th objective, shown on its card
//   choice    (light and dark, data/alignment.js) asked on a card once it is won, the first time only: { title, lines,
//             options: [{ key, side: 'light' | 'dark', label, line }] }. It moves the hero's meter, and nothing else

import { MISSIONS } from './missions.js';
import { DECK } from './twist-deck.js';
import { TAVI_TRIAL, TRIAL_ID } from './tavi-trial.js';
import { TAVI_HOME, HOME_ID } from './tavi-home.js';
import { RECUTS, CUT_SPOTS as AT } from './recuts.js';

export const SIDE_PREFIX = 'side:';
export const SIDE_VOICE = 'THE TEMPLE KEEPER';
export const isSideId = (id) => typeof id === 'string' && id.startsWith(SIDE_PREFIX);
const all = (v) => ({ jedi: v, mando: v, trooper: v });

export const SIDE_QUESTS = [
  { slug: 'forest-shrine', title: 'THE FOREST SHRINE', place: 'THE OLD HOLDFAST', threat: 2, rank: 0, after: 'trial-first', from: 'holdfast',
    blurb: 'light three cold fires in the woods, then hold the shrine on its hill',
    ask: 'An old shrine stands on a hill in the forest, older than the holdfast near it. Hunters have camped below it, and its three fires have gone out. Light them again, then keep the shrine.',
    start: AT.shrine.start,
    take: [
      { i: 1, title: 'LIGHT THE THREE FIRES', postName: 'FIRE', doneLine: 'THE FIRES BURN', doneSub: 'Every hunter in the forest can see them.', time: 5,
        posts: [ { at: AT.shrine.fires[0], guards: { grunt: 2, blaster: 1 } }, { at: AT.shrine.fires[1], guards: { grunt: 2, blaster: 1 } }, { at: AT.shrine.fires[2], guards: { grunt: 1, blaster: 1, lancer: 1 } } ],
        from: [-Math.PI + 0.5, -0.5],
        say: all('Three fires, down in the trees round the hill. Stand in each with nobody of theirs inside, and it catches.'),
        task: all('Take and light the three fires') },
      { i: 0, title: 'HOLD THE SHRINE', start: [0, 0.5, Math.PI], doneLine: 'THE SHRINE HOLDS', doneSub: 'The hunters go back down the hill.',
        at: AT.shrine.hill, y: 4.05, r: 6, time: 50, cap: 9, overrun: 'RETAKE THE SHRINE', unguarded: 'SHRINE UNGUARDED',
        lanes: [[-1.85, -1.3], [2.85, 3.3], [-0.16, 0.3]],
        say: all('The fires called them, all of them. Up to the shrine. There are three stairs to it, and they will use every one.'),
        task: all('Hold the shrine at the top of the hill') },
    ],
    done: all('The fires are lit, and the hunters are gone from the forest. The shrine will keep.'),
    choice: { title: 'THE HUNTERS\' CHIEF', lines: ['Their chief is on his knees at the foot of the stairs, empty-handed, begging for his crew.', 'They will not come back to this forest. Unless you want to be sure of it.'],
      options: [ { key: 'go', side: 'light', label: 'LET THEM GO', line: 'They leave the forest with what they carry, and the shrine keeps its peace.' },
                 { key: 'example', side: 'dark', label: 'MAKE AN EXAMPLE', line: 'Nobody hunts near this shrine again. Everyone will know why.' } ] } },

  { slug: 'ledger-child', title: 'A NAME IN THE LEDGER', place: 'THE PENS ON TESSARIL', threat: 3, rank: 0, after: 'trial-knight', also: 'trial-acrobat', from: 'pens',   // (a Knight takes a Padawan: TRIAL OF GENERAL KAST knights you)
    blurb: 'slip in through three prison yards, and bring Tavi back out',
    ask: 'Tavi is still on Tessaril: eight years old, behind the second wall, where you heard them through the pipe. You said you would come back. Their ships have gone, and the guard is thin tonight. Go and get Tavi.',
    start: AT.ledger.start,
    take: [
      { kind: 'infiltrate', tavi: 'cell', title: 'REACH TAVI\'S CELL', markName: 'LOCK', markDone: 'OPEN', doneLine: 'THE CELL IS OPEN', doneSub: 'Tavi is inside.',
        quiet: ['THE CELL IS OPEN', 'Nobody on Tessaril knows you are here.'],
        marks: [{ at: AT.ledger.lock }, { at: AT.ledger.cell }], time: 3.5, r: 2.2,
        guards: [ { type: 'blaster', path: [[-18, 22.5], [3, 17.2]], pause: 2 },
                  { type: 'grunt', path: [[25, 7], [25, -1]] },
                  { type: 'blaster', path: [[12, 2.5], [-12, 2.5]], pause: 2.2 },
                  { type: 'grunt', path: [[-25, -4], [-25, -16]] },
                  { type: 'lancer', at: [-9, -24.5], face: 0, sweep: 1.1, period: 7 },
                  { type: 'blaster', path: [[14, -18], [14, -26]], pause: 2 } ],
        lights: [ { from: [0, 15, 14], c: [2, 21], a: [15, 3], period: 15, ph: 2.6, r: 3 }, { from: [0, 16, -36], c: [-4, -19], a: [18, 4], period: 17, ph: 2.2, r: 3 } ],
        alarm: { group: { grunt: 2, blaster: 2, officer: 1 }, at: [[-30, -15], [30, -28]], line: 'They know. Get to the cell anyway.',
                 trickle: { every: 13, cap: 6, group: { grunt: 1, blaster: 1 } } },
        say: all('Two walls, and the gates are at opposite ends. The lock is at the far end of the row, and the cell is at the back of the last yard. They have not seen you yet.'),
        task: all('Open the row\'s lock, then Tavi\'s cell, without being seen') },
      { i: 2, title: 'WALK TAVI OUT', start: [8, -24.5, 0], doneLine: 'TAVI IS OUT', doneSub: 'Across the pad and running for the ship.', time: 46, at: [8, -26.5],
        evacuees: { kind: 'youngling', who: 'tavi', count: 1, spacing: 1.5, speed: 3.2, ramp: false, verb: 'OUT', name: all('TAVI'), path: AT.ledger.out },
        from: [-Math.PI, Math.PI], every: [7, 10], cap: 7,
        say: all('Tavi is out of the cell, and the whole prison is awake. The way out is the way you came in. Stay with the child, every step of it.'),
        task: all('Guard Tavi out through all three yards') },
    ],
    done: all('Tavi is aboard. One more name out of that Ledger is safe.'),
    choice: { title: 'TAVI\'S JAILER', lines: ['The officer who kept Tavi locked up is cuffed at the gate. Tavi is watching you from the ramp.', 'The Inquisitors\' ship lands in an hour. They do not forgive failure.'],
      options: [ { key: 'take', side: 'light', label: 'TAKE HIM WITH YOU', line: 'He answers for it in a cell on Tython, alive. Tavi sees how it is done.' },
                 { key: 'leave', side: 'dark', label: 'LEAVE HIM IN TAVI\'S CELL', line: 'Locked in, for the Inquisitors to find. Let him learn what Tavi learned.' } ] } },

  { slug: 'temple-droid', title: 'THE KEEPER\'S DROID', place: 'THE EAST FLANK OF LOTHAL', threat: 3, rank: 1, after: 'hoth', from: 'grassland',
    blurb: 'walk the temple\'s droid down a dry riverbed with the enemy on both banks',
    ask: 'One of the temple\'s droids went looking for an old Jedi cache on Lothal and found the war instead. It is hiding in a dry riverbed. The cache\'s marker stone is on the way out, and only the droid can read it.',
    start: AT.droid.start,
    escort: all({ model: 'b1', name: 'K-1', kicker: 'TEMPLE DROID', color: 0xc8b88a, eye: 0x7bffae, scale: 0.9, hp: 320 }),
    take: [
      { i: 0, title: 'ESCORT K-1', path: AT.droid.walk[0],
        ambush: [ { at: [-26, -32], group: { grunt: 2, blaster: 2 }, from: [-0.6, 0.9] },
                  { at: [-18, -23], group: { grunt: 2, lancer: 1, grenadier: 1 }, from: [Math.PI * 0.5, Math.PI * 1.1] },
                  { at: [-4, -17], group: { grunt: 2, blaster: 1, officer: 1 }, from: [-1.2, 0.2] } ],
        from: [-Math.PI, Math.PI],
        twist: { kind: 'minefield', mines: [[-22.4, -36], [-29.4, -30.4], [-22.8, -26.4], [-19.8, -20.4], [-15, -20], [-9.6, -20.8], [-6.6, -15.4], [2.8, -12.4]], see: 7, trip: 1.4, r: 3, dmg: 22, foeDmg: 80,
                 line: all('Keep to K-1\'s track. Let them jump down onto the marks.') },
        say: all('K-1 can only walk the riverbed, and they hold the banks. They will shoot from the edge and drop in on you. Stay close, and watch where it steps.'),
        task: all('Stay near the droid and keep foes off it') },
      { i: 2, title: 'HOLD WHILE IT READS', start: [0, -9, 0], at: AT.droid.home, r: 8, time: 35, holding: 'K-1 IS READING THE STONE', boss: undefined,
        overrun: 'CLEAR THE HOMESTEAD', unguarded: 'HOMESTEAD UNGUARDED', doneLine: 'K-1 HAS THE MAP', doneSub: 'It is already walking.',
        from: [-Math.PI, Math.PI], every: [8, 11], cap: 8,
        say: all('That is the marker. K-1 needs a minute with it. They have the high ground on every side, so use the walls.'),
        task: all('Hold the homestead while the droid reads the marker stone') },
      { i: 1, title: 'ESCORT K-1', start: [6, -2, 0.8], path: AT.droid.walk[1], by: [[18, 26]],
        ambush: [ { at: [15, 11], group: { grunt: 2, phalanx: 1, blaster: 1 }, from: [0.6, 1.6] },
                  { at: [18, 24], group: { grunt: 2, sniper: 1, grenadier: 1 }, from: [-0.6, 0.7] },
                  { at: [4, 33.5], group: { grunt: 2, bomber: 1, blaster: 1 }, from: [-2.4, -1.0] } ],
        from: [-Math.PI, Math.PI],
        say: all('Under the bridge and round to the landing field. Shields ahead of it: break them, or go up the bank and round.'),
        task: all('Get the droid to the landing field') },
    ],
    done: all('K-1 is aboard with its map. The cache will keep until we are ready for it.'),
    choice: { title: 'THE CACHE', lines: ['K-1\'s map shows the cache at last: Jedi relics, and among them a Sith holocron, still humming.', 'The archivists would lock it away. Or you could listen to what it knows.'],
      options: [ { key: 'seal', side: 'light', label: 'SEAL THE HOLOCRON', line: 'It goes to the archive vault, unopened. Some things are better left unheard.' },
                 { key: 'listen', side: 'dark', label: 'KEEP IT FOR YOURSELF', line: 'Know your enemy. It whispers to you on the flight home.' } ] } },

  { slug: 'relic-thief', title: 'THE RELIC THIEF', place: 'THE SPACEPORT AT KHEL DAR', threat: 4, rank: 1, after: 'chase', from: 'pursuit',
    blurb: 'chase the droid that robbed the temple round a market town, and into its middle',
    ask: 'A droid broke into the archives last night and took a crystal off the forge\'s shelf. It is in the old market at Khel Dar, where the streets wind in to one square. Run it in there, and it has nowhere to go.',
    start: AT.thief.start, route: [AT.thief.line],
    quarry: all({ foe: 'duelist', name: 'THE MAGPIE', kicker: 'RELIC THIEF', tint: 0x6a5a3a, scale: 1.04 }),
    take: [
      { i: 0, title: 'CHASE THE MAGPIE',
        shortcuts: [{ zone: AT.thief.corners[0], at: [24, -29] }, { zone: AT.thief.corners[1], at: [29, 24] }, { zone: AT.thief.corners[2], at: [-24, 29] }],
        standoff: [ { at: [35, 14], spots: [[32.5, 19], [37.5, 21], [32.5, 9], [37.5, 11]], group: { grunt: 2, lancer: 1, blaster: 1 } },
                    { at: [-35, 8], spots: [[-37.5, 14], [-32.5, 12], [-37.5, 0], [-32.5, -1]], group: { grunt: 2, officer: 1, blaster: 1 } } ],
        say: all('There it goes, down the south street. The whole town winds in to one square. Cut the corners through the yards, and you gain on it.'),
        task: all('Keep the thief in sight') },
      { i: 2, title: 'BRING DOWN THE MAGPIE', hp: 4, quarry: true, hero: undefined, start: [6, 12, -2.4],
        say: all('It has run out of street. One way in, one way out, and you are standing in it. It fights with a staff and it fights dirty. Break its guard.'),
        task: all('Win the duel') },
    ],
    done: all('The crystal is back on the forge\'s shelf, and the Magpie is down.'),
    choice: { title: 'THE MAGPIE', lines: ['The Magpie is sparking on the street, one arm gone. It is only a droid, built to steal for whoever owned it last.', 'Its memory could be wiped. Or it could be finished, here.'],
      options: [ { key: 'wipe', side: 'light', label: 'WIPE IT AND BRING IT HOME', line: 'Clean memory, a new owner. The temple could use a droid with quick hands.' },
                 { key: 'scrap', side: 'dark', label: 'SCRAP IT', line: 'It stole from the temple. Nobody will steal with it again.' } ] } },

  { slug: 'drowned-holocron', title: 'THE DROWNED HOLOCRON', place: 'TIPOCA CITY ON KAMINO', threat: 4, rank: 2, after: 'mustafar', from: 'drowned',
    blurb: 'pull a Jedi holocron out of a drowned hall, deck by deck, then hold the pad',
    ask: 'A Jedi holocron was left in Tipoca City\'s lower hall at the start of the war, and the sea has the hall now. Its pieces are in three stacks, on the last dry decks. Get them out before the water does.',
    start: AT.holocron.start,
    take: [
      { i: 1, title: 'RECOVER THE HOLOCRON', consoleName: 'STACK', consoleDone: 'RECOVERED', doneLine: 'THE HOLOCRON IS OURS', doneSub: 'Every piece of it.',
        consoles: [ { at: AT.holocron.stacks[0], y: 0.9, guards: { grunt: 2, blaster: 1 } }, { at: AT.holocron.stacks[1], y: 0.9, guards: { blaster: 2, grenadier: 1 } }, { at: AT.holocron.stacks[2], y: 0.9, guards: { grunt: 2, blaster: 1, officer: 1 } } ],
        twist: { kind: 'tide', first: 8, every: 16, level: 0.6, slow: 0.5, decks: true, line: all('The decks stay dry. Whoever is off them wades.') },
        from: [-Math.PI, Math.PI],
        say: all('Three stacks, a piece of the holocron in each, and causeways between them. The sea comes in waves down here, and shorts the stacks. When it does, push them into it.'),
        task: all('Stand at each stack to recover its piece') },
      { i: 2, title: 'HOLD THE PAD', start: [0, -16, Math.PI], at: AT.holocron.pad, y: 0.9, r: 6.5,
        lanes: [[1.2, 1.9], [-0.75, -0.2], [2.9, 3.5]],
        say: all('Back to the pad, and hold it until the ship is down. They can come by the causeways, or they can swim.'),
        task: all('Hold the landing pad until the ship is down') },
    ],
    done: all('The holocron is dry, and on its way to the archives on Tython.'),
    choice: { title: 'THE GATEKEEPER', lines: ['The holocron\'s gatekeeper flickers in your hands: it will teach you nothing until the archive is ready for it.', 'You could push. Hard enough, and it will give up its last lesson now.'],
      options: [ { key: 'wait', side: 'light', label: 'WAIT FOR THE ARCHIVE', line: 'It goes to Tython sealed. Its lessons will keep for whoever is ready.' },
                 { key: 'force', side: 'dark', label: 'FORCE IT OPEN', line: 'It breaks, and what it knew pours into you. The archive gets an empty shell.' } ] } },

  { slug: 'grave-knight', title: 'THE GRAVE KNIGHT', place: 'THE BURNED TEMPLE ON JEDHA', threat: 5, rank: 2, after: 'spearhead', from: 'jedha-night',
    blurb: 'break three seals among the graves, then face a fallen Jedi\'s blade',
    ask: 'Something walks the graveyard behind the burned temple on Jedha: a Jedi who fell there, they say, still guarding the dead with a blade. The Inquisitors sealed three crypts to keep it in. Break the seals and see what comes for you.',
    start: AT.knight.start,
    take: [
      { kind: 'sabotage', title: 'BREAK THE SEALS', consoleName: 'SEAL', consoleDone: 'BROKEN', doneLine: 'THE SEALS ARE BROKEN', doneSub: 'Every candle in the graveyard goes out.', music: 'infiltrate',
        consoles: [ { at: AT.knight.seals[0], guards: { grunt: 2, blaster: 1 } }, { at: AT.knight.seals[1], guards: { grunt: 1, lancer: 1, blaster: 1 } }, { at: AT.knight.seals[2], guards: { grunt: 2, officer: 1, grenadier: 1 } } ],
        time: 4, r: 2.4, hitLoss: 1.0, trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI, Math.PI],
        say: all('Three crypts, a seal on each door, and a garrison between the graves that would rather be anywhere else. Follow the light in the ground. It runs from every seal to the same place.'),
        task: all('Stand at each crypt to break its seal') },
      { i: 2, title: 'FACE THE GRAVE KNIGHT', start: [0, 5, Math.PI], at: AT.knight.ring, name: 'THE GRAVE KNIGHT', form: 'makashi', kicker: 'A FALLEN JEDI', tint: 0x3a6a5a, hp: 4.5,
        enter: all('A figure in a burned robe steps out between the pillars, its blade already lit.'),
        line: all('You woke the ring. So did I, once.'),
        say: all('It fought here when the temple fell, and it never stopped. It is precise and it waits for you to overreach. Do not.'),
        task: all('Win the duel') },
    ],
    done: all('The Grave Knight is still at last. The seals are broken, and Jedha is quiet.'),
    choice: { title: 'THE GRAVE KNIGHT\'S BLADE', lines: ['The Grave Knight\'s saber lies at your feet, still lit. Its crystal is bleeding red.', 'It could be buried with its knight. Or carried, with everything it remembers.'],
      options: [ { key: 'rest', side: 'light', label: 'LAY IT TO REST', line: 'It goes into the ground with its knight, and the temple is quiet at last.' },
                 { key: 'take', side: 'dark', label: 'TAKE THE BLADE', line: 'Its anger hums in your hand. It knows the way you fight now.' } ] } },
];
// ---- THE VETERAN CALLS: the post-game's own side missions, once the hero's campaign is beaten. Each carries mutators ----
SIDE_QUESTS.push(
  { slug: 'long-trench', title: 'THE LONG TRENCH', place: 'THE ICE FRONT ON HOTH', threat: 5, rank: 0, post: true, from: 'icefront', muts: ['ironhide', 'marksmen'], sig: [1, 'standard'],
    blurb: 'hold three trenches in one gorge, and give them up one at a time',
    ask: 'The regiment that broke the Hoth line is back on the ice, and they have learned. A listening post is still down in the glacier, and there is one gorge to it. Make them pay for every line of it.',
    start: AT.trench.start,
    take: [
      { i: 2, title: 'HOLD THE FIRST LINE', start: undefined, men: undefined, doneLine: 'THEY PAID FOR IT', doneSub: 'Give them the first line. Fall back.', at: AT.trench.holds[0], r: 8, time: 32, twist: undefined, holding: undefined, from: [-1.95, -1.2],
        say: all('Veterans, all of them: hard to put down, and their bolts come fast. There is one way up this gorge, and you are standing in it. Keep your head below the lip.'),
        task: all('Hold the first trench line') },
      { i: 2, title: 'HOLD THE SECOND LINE', start: [4, -4, Math.PI], men: undefined, doneLine: 'THE SECOND LINE IS SPENT', doneSub: 'One more. Fall back.', at: AT.trench.holds[1], r: 8, time: 34, twist: undefined, holding: undefined, from: [-1.95, -1.2],
        say: all('Second line. They will bring their colours up behind the rocks. Cut the bearer down and the rest lose heart.'),
        task: all('Fall back, and hold the second line') },
      { i: 2, title: 'HOLD THE LAST LINE', start: [-3, 20, Math.PI], men: undefined, doneLine: 'THE POST IS OUT', doneSub: 'The regiment pulls back into the snow.', at: AT.trench.holds[2], r: 8, time: 42, from: [-1.95, -1.2],
        twist: { kind: 'transports', marks: [0.12, 0.5, 0.85], teams: [[-10, 15.5], [0, 20]], clean: 3, first: all('THE FIRST CREW IS AWAY'), line: all('The ion shock holds them for a moment. Use it.'),
                 ship: { jedi: [0xb8bec8, 0xc8402a], mando: [0x8a8f86, 0xd9a43a], trooper: [0xc8ccd0, 0x2f7fd6] } },
        say: all('The post is pulling out behind you. There is no fourth line. Hold this one until the last crew is off the ice.'),
        task: all('Fall back, and hold the last line until the post is away') },
    ],
    done: all('The listening post is clear of the ice. Whatever that regiment came back for, it did not get.') },

  { slug: 'forge-rekindled', title: 'THE FORGE REKINDLED', place: 'THE MUSTAFAR FORGE', threat: 5, rank: 0, post: true, from: 'forge', muts: ['frenzy', 'vanguard'], sig: [0, 'stamp'],
    blurb: 'cross the burning floor of the rebuilt forge, charge it, and get back over ahead of the flood',
    ask: 'Someone has lit the Mustafar forge again, and let it run over the floor. Its new guard are the best the Empire has left, and they hold every bridge. Charge the feeds, then get back across before it all goes.',
    start: AT.forge.start,
    take: [
      { i: 0, title: 'CHARGE THE FORGE', consoleName: 'FEED', doneLine: 'THE CHARGES ARE SET', doneSub: 'Get clear before the clock runs out.',
        consoles: [ { at: AT.forge.feeds[0], guards: { grunt: 2, blaster: 2 } }, { at: AT.forge.feeds[1], guards: { grunt: 2, lancer: 1, grenadier: 1 } }, { at: AT.forge.feeds[2], guards: { phalanx: 1, grunt: 2, officer: 1 } } ],
        say: all('Three feeds, on three banks, and fire between them. Elites hold the bridges, and they hit hard. So hit them off.'),
        task: all('Cross the bridges, and stand at each feed to set a charge') },
      { i: 1, title: 'FALL BACK OVER THE BRIDGES', start: [0, -18, Math.PI], by: [[30, 16]], at: AT.forge.stands[2], r: 6, time: 46, doneLine: 'THE FORGE GOES UP', doneSub: 'This time it stays down.', from: [-Math.PI, Math.PI],
        twist: { kind: 'heat', zones: AT.forge.stands, steps: [0.3, 0.65], fronts: [-44, -30, -8, 15.5], dps: 14, foeDps: 8, line: all('The far bank goes first. Get over the bridges ahead of it.') },
        say: all('The charges are on the clock, and the floor is going from the far end. Hold each bank, and be over the bridge before it burns.'),
        task: all('Hold each bank, and fall back over the bridges ahead of the heat') },
    ],
    done: all('The forge is slag again. Whoever lit it will have to find somewhere else to arm.') },

  { slug: 'wreckers-toll', title: 'THE WRECKERS\' TOLL', place: 'THE STARSHIP GRAVEYARD OF JAKKU', threat: 5, rank: 0, post: true, from: 'graveyard', muts: ['volatile', 'berserk'], sig: [0, 'barrage'],
    blurb: 'pull the cores out of a broken warship, then walk the crawler out down its spine',
    ask: 'A wrecking crew is stripping the biggest warship on Jakku from the inside, and they wire their own people to blow when they fall. There are four cores in there worth saving. Get to them first.',
    start: AT.toll.start,
    take: [
      { i: 0, title: 'SALVAGE THE CORES', doneLine: 'EVERY CORE RECOVERED', doneSub: 'The crew is coming for them.',
        consoles: [ { at: AT.toll.cores[0], guards: { grunt: 2, blaster: 2 } }, { at: AT.toll.cores[1], guards: { grunt: 2, lancer: 1, blaster: 1 } }, { at: AT.toll.cores[2], guards: { grunt: 1, grenadier: 1, blaster: 1, officer: 1 } }, { at: AT.toll.cores[3], guards: { phalanx: 1, grunt: 2, sniper: 1 } } ],
        say: all('Two holds either side of the spine, two cores in each, and holes in the plating to get through. They burst when they drop, so do not finish anyone at arm\'s length.'),
        task: all('Go in through the torn plating, and pull each core') },
      { i: 1, title: 'GET THE CRAWLER OUT', start: [3, -39, 0], path: AT.toll.walk[0],
        ambush: [ { at: [0, -32], group: { grunt: 2, blaster: 2 }, from: [2.6, 3.6] }, { at: [-3, -20], group: { grunt: 2, sniper: 1, grenadier: 1 }, from: [-0.8, 0.3] }, { at: [3, -6], group: { grunt: 2, lancer: 1, blaster: 1 }, from: [2.6, 3.6] } ],
        say: all('The cores are on the crawler. Walk it up the spine under the ribs. They will come through the walls either side, and they burst when they drop, so not next to it.'),
        task: all('Stay with the crawler and keep foes off it') },
      { i: 2, title: 'GET THE CRAWLER OUT', start: [5, 0, 0], path: AT.toll.walk[1], doneLine: 'THE CRAWLER IS HOME', doneSub: 'Out of the wreck, cores and all.',
        ambush: [ { at: [-3, 10], group: { grunt: 2, bomber: 1, blaster: 1 }, from: [-0.5, 0.5] }, { at: [0, 23], group: { grunt: 2, officer: 1, flyer: 1 }, from: [2.6, 3.6] }, { at: [0, 33], group: { grunt: 1, duelist: 1, blaster: 2 }, from: [-0.5, 0.9] } ],
        say: all('The storm is blowing in through the hull. They will be on the crawler before you see them. Stay right by it.'),
        task: all('Get the crawler to the mouth of the wreck through the storm') },
    ],
    done: all('The cores are aboard, and the wreckers are scattered over the dunes.') },
);
// ---- HOTH, EIGHT YEARS ON (data/missions-hoth.js): a rescue, and the battle to walk out of it. The second opens when the first is won ----
SIDE_QUESTS.push(
  { slug: 'never-up', title: 'NEVER UP', place: 'UNDER THE ICE ON HOTH', threat: 4, rank: 0, post: true, from: 'underice', then: 'white-field',
    blurb: 'follow the tapping down into the old tunnels, and find out who it is',
    ask: 'A listening post on Hoth hears tapping, under the ice, where the enclave was. Three and three, for eight years. The Empire holds the base on top of it. Go down and see who is still there.',
    take: [{ i: 0 }, { i: 1 }, { i: 2 }],
    done: all('They cannot be carried out the way you came. When General Kast lands, you go up, and through whatever is standing there.') },
  { slug: 'white-field', title: 'THE WHITE FIELD', place: 'THE WHITE FIELD OF HOTH', threat: 5, rank: 0, post: true, needs: 'never-up', from: 'whitefield',
    blurb: 'three groups of wounded, three stretches of open snow, and the base behind them',
    ask: 'General Kast has landed on Hoth with everyone she has. Three groups of wounded are under the snow, and an army is standing on it. Take the field, and get them over it.',
    take: [{ i: 0 }, { i: 1 }, { i: 2 }],
    done: all('The base is taken, and Hoth is quiet. Master Threl has asked if the temple still needs a teacher.') },
);
// ---- THE LAST FERRY (data/last-ferry.js): the Jedi's clones and the trooper's in one place, whichever story has ended ----
SIDE_QUESTS.push(
  { slug: 'last-ferry', title: 'THE LAST FERRY', place: 'MARROWMERE', threat: 4, rank: 0, post: true, from: 'marrowmere', voice: 'THE CAPTAIN',
    blurb: 'one boat, two winches, and a village to get over the water',
    ask: 'Two old clones have called for help on the same channel, from the same shore, and neither knew the other was there. A village of deserters\' families, one boat, and a purge company coming down the hill.',
    take: [{ i: 0 }, { i: 1 }, { i: 2 }, { i: 3 }, { i: 4 }],
    done: all('Everybody is over. The Commander says his door is open to us, any night. I told him ours is too.') },
);
export const SIDE_BY_ID = Object.fromEntries(SIDE_QUESTS.map(q => [SIDE_PREFIX + q.slug, q]));
SIDE_BY_ID[HOME_ID] = TAVI_HOME;   // (nor this: data/tavi-home.js)
SIDE_BY_ID[TRIAL_ID] = TAVI_TRIAL;   // (on no list: it waits at Tavi's post in the temple, allies/apprentice.js)

const clone = (v) => JSON.parse(JSON.stringify(v));   // missions are plain data
const cache = new Map();
// the side mission behind an id, as a mission definition game/mission.js can run (null if there is none)
export function sideQuest(id){
  if (cache.has(id)) return cache.get(id);
  const q = SIDE_BY_ID[id], src = q && MISSIONS[q.from];
  if (!src) return null;
  const objectives = q.take.map((t, n) => {
    const o = { ...(t.i == null ? {} : clone(src.objectives[t.i])), ...clone(Object.fromEntries(Object.entries(t).filter(([k, v]) => k !== 'i' && k !== 'startFrom' && v !== undefined))) };
    if (t.startFrom != null) o.start = clone(src.objectives[t.startFrom].start);
    for (const [k, v] of Object.entries(t)) if (v === undefined) delete o[k];   // (a field set to undefined is taken off)
    if (n === 0) delete o.start;   // (the first one plays from the mission's start)
    if (q.sig && q.sig[0] === n && DECK[q.sig[1]]){ const D = DECK[q.sig[1]]; o.twist = { kind: q.sig[1], ...D.make(o, src), line: D.line }; }
    return o;
  });
  const first = q.take[0].i, st = first == null ? null : src.objectives[first].start, cut = RECUTS[q.slug];
  const def = {
    ...src,
    id, side: true, slug: q.slug, source: src.id, threat: q.threat, rank: q.threat,
    trial: false, campaignOnly: false, heroes: undefined, story: undefined, opening: undefined,
    title: q.title, place: q.place, blurb: q.blurb,
    level: { ...src.level, ...(cut && { cut: q.slug, arena: cut.arena, arenaZ: undefined }), name: 'SIDE MISSION — ' + q.place, sub: q.blurb.charAt(0).toUpperCase() + q.blurb.slice(1) + '.', as: q.as },   // (as: who you play it as, game/tavi-trial.js)
    start: q.start || st || src.start,
    ...(q.tavi || q.family ? { squad: 0 } : null),   // (Tavi's trial is walked alone)
    clear: cut ? undefined : src.clear,   // (what's laid out on the big map isn't on its own plan)
    // who you walk and who you chase, only when one of its objectives needs them (the pens' droid stays home)
    escort: objectives.some(o => o.kind === 'escort') ? q.escort || src.escort : undefined,
    quarry: objectives.some(o => o.kind === 'pursuit' || o.quarry) ? q.quarry || src.quarry : undefined,
    route: q.route ? clone(q.route) : q.legs && src.route ? src.route.slice(0, q.legs) : src.route,
    voice: q.voice || SIDE_VOICE,
    muts: q.muts ? [...q.muts] : [], veteran: !!q.post, sig: q.sig && DECK[q.sig[1]] ? [DECK[q.sig[1]].name] : [],   // (data/ngplus.js: game/mission.js puts them on as it starts)
    objectives,
    done: q.done,
  };
  cache.set(id, def);
  return def;
}

/* the level built on one of the plans in RECUTS: a call for aid's, or a story mission's own (Six's chapters: a `cut` on their level) */
export const cutLevel = slug => (sideQuest(SIDE_PREFIX + slug) || Object.values(MISSIONS).find(m => m.level && m.level.cut === slug)).level;
