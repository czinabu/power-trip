// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STORY MISSIONS, as data. game/mission.js runs them one objective after another; edit the words, timings and foes freely.
//
// A mission is a level (an arena to build, like data/levels.js) plus a list of objectives run in order. Dying puts you
// back at the start of the objective you fell on. `kit` is how far into a run your gear is (the stage the automatic
// unlocks in data/store.js check against), so a mission plays with a mid-run kit instead of the bare starting one.
// `start` is [x, z, yaw] where the hero stands when it begins (yaw 0 faces +z, which the HUD compass calls south; π faces north, −z). `grant` is the abilities each
// hero gets on top (G.unlocked keys; one from a fork pair, data/store.js). Foes are as tough as a run's first wave.
// `foeLook` dresses the foe types it sends in another uniform ({ type: { model, color, eye, cloth } }, enemies/look.js);
// `squadCap` is the most squadmates it has (the ARC trooper otherwise tops his squad up to his own size).
//
// Objective kinds and their fields
//   hold      stand by a spot until a timer runs out
//               at [x, z], r: the zone · time: seconds of progress needed · awayRate: progress speed while you're out of
//               the zone and no foe is in it (in it: full speed; a foe in it while you're out: it stalls)
//               pulses: reinforcement groups { type: count }, sent in turn · every: [with an officer alive, without]
//               seconds between pulses (officers call them in, so drop the officers) · cap: most foes on the field
//               from: [a0, a1] the arc of the edge they arrive from (radians, 0 = east, -π/2 = south) · aggro: a foe
//               marches on the zone and only fights you when you're this close to it
//               lanes (optional): [[a0, a1]…] arcs for its approach lanes instead of `from` (game/lanes.js): each wave is
//               called down one of two or three lanes picked in them, lit red a few seconds before it steps out. A lane
//               is never within 13 m of the evacuees' path (if the arcs have none that far, the whole ring is searched)
//               squadRate (optional): progress speed with only squadmates (allies/squad.js) in the zone
//               evacuees: { count, path: [[x, z]…] (from their shelter to the ship's hatch), spacing, speed, name } the
//               people being saved, filing aboard as the timer runs (they stop and huddle while it stalls). They walk
//               the whole path, start to end, and the zone rides on the line (game/mission.js followLine), so you
//               guard the people, not a spot. How fast they walk is the way over the hold's `time` (aim
//               for about 2 m/s); speed is only the most they can do, catching up. at is then only the middle the lanes are picked round, and the foes
//               march on the line. escort: false keeps the zone at `at` with the line queued at the end
//   sabotage  reach each console and stay on it to slice it
//               consoles: [{ at: [x, z], guards: { type: count } }] · time: seconds of slicing each · r: how close
//               hitLoss: seconds of slicing lost when you're hit · trickle: { every, cap, group } light reinforcements
//   capture   take a line of posts in turn: stand in one (or send the squad onto it with H) with no foe inside
//               posts: [{ at: [x, z], guards: { type: count } }] · r · time: seconds to take each · squadRate: speed with
//               only squadmates in it · perMate: extra speed per squadmate in it · trickle: { every, cap, group } troops
//               marching on the post being taken · from: the arc they come from · aggro (see hold)
//   duel      one opponent, one on one
//               foe: the enemy type it's built from · name · hp, dmg: multipliers on that type · scale · tint
//               duel: overrides of its duelling profile (data/duel.js) · rage: at this fraction of hp it presses harder
//               (rageDuel: the profile then) · at: [x, z] where it lands · quarry: true fights the mission's quarry
//               where it stopped running instead (its name and look come from the mission's `quarry`)
//               escape (optional): at this fraction of hp it breaks off and is gone instead of falling, with
//               escapeLine ({ jedi, mando }) under its banner
//               trickle (optional): { every, cap, group } troops for the squad to hold off during the duel · from
//   escort    walk the mission's `escort` (a droid, a courier) along a path to where it's needed (its `ward`: a colour,
//               a glowing stone it carries on its back)
//               path: [[x, z]…] its route · speed: m/s while it walks · leash: it waits for you when you're further
//               off than this · threat: a foe this close pins it down (it stops and takes fire) · dps: hp a second
//               each such foe takes off it · regen: hp a second back while nothing is on it · ambush: [{ at: [x, z]
//               (fires as it walks past here), group: { type: count }, from: the arc they come from }] foes sent at
//               it, who march on it and only turn on you when you're within `aggro` · trickle (optional) · it falls
//               and the objective restarts; its hp carries from one escort leg to the next
//   pursuit   chase the quarry along one leg of its route (the arena's spots) without losing it
//               leg: which leg · sight: how far you can see it (m; walls block the view) · lost: seconds out of
//               sight before it gets away (the objective restarts) · pace: [[gap m, speed m/s]…] how fast it runs for
//               how far ahead of you it is (it eases off when you fall behind and sprints when you close in)
//               shove: how close you have to stay to catch it · the route itself is the
//               mission's `route` (one polyline per leg) and who runs it is its `quarry`
//               ambush: [{ at: [x, z] (fires as the quarry runs past here), spots: [[x, z]…], group: { type: count } }]
//               foes stepping out of doorways (optional: the spaceport keeps its runs clear and fights only at standoffs)
//               shortcuts: [{ zone: [x0, x1, z0, z1], at: [x, z] }] parkour lanes that cut a corner: a beacon marks the
//               way in, and inside one the escape clock holds · start: [x, z, yaw] where a retry of this leg begins
//               standoff: [{ at: [x, z], spots, group, line }] it stops here to cut through a sealed way and its guard
//               (group, at spots) holds you off; it runs on once they're down (or bolts if you get ahead of it) · it is a real foe as it
//               runs: hit it and it stumbles, press it and it runs out of breath, catch it and it turns to fight, then
//               breaks away (data/chases.js, game/runner.js). The wounds carry into the quarry duel.
//               The leg starts as soon as you reach the quarry; standing in its way on its line catches it from a few
//               metres further off; running far out ahead of it (30 m, out of sight)
//               loses it like falling behind; and it only finishes a leg once you can see it or are close.
//   breach    stack up on one of the arena's doors (world/doors.js, in order), set the charge and clear the room behind it
//               door: which door · stack: [x, z] where you stand to set it · time: seconds of setting it (each squadmate
//               stacked with you speeds it up) · fuse: seconds before it blows · guards: { type: count } the room's,
//               at spots: [[x, z]…], caught reeling for `stun` seconds as the world slows for `slow` · opens: doors
//               open once the room is clear (a cell, the way back out) · joins / joinAt: squadmates freed in there
//               breachLine / breachSub: the blast's banner; lines.breach in a chapter (one entry per door) on the comms
//               alarm: { time, at: [[x, z]…], group, startLine, line } the room calls it in: clear it inside `time`
//               seconds or `group` comes in at `at` (once) · grab: { at: [x, z], time, r, status, line } something in
//               the room to stand at and pull while they fight for it (slower with foes on it); the room isn't done till it's got
//   infiltrate get in unseen (game/infiltrate.js, data/infiltrate.js has the sight and the alarm's numbers): reach and work
//               each of `marks` [{ at: [x, z] }] (any order; `time` seconds on each, `r` how close; markName / markDone
//               name them) while guards walk their beats (guards: [{ type, path: [[x, z]…], pause } | { type, at, face,
//               sweep, period }]), cameras sweep (cams: [{ at, y, yaw, sweep, period, ph }]) and searchlights rake the
//               floor (lights: the searchlight twist's beams). Being seen fills the alarm; full, every guard turns on
//               you, alarm.group comes in at alarm.at (then alarm.trickle) and the rest of the mission sends more. It
//               never fails the mission. quiet: [banner, sub] when it's done unseen. Each hero has their own way through
//               on F (the Jedi turns a guard with the Force, the Mando takes one down from behind, the trooper has smoke
//               and a squad that holds back)
//   walker    a set piece (game/walker.js, data/walker.js): a full-size walker strides along `path` toward the line,
//               shelling heroes and letting troops down. Tangle three of its legs at their tow points (anchors: [{ leg:
//               0..3 (front left, front right, hind left, hind right), style: 'seal' | 'sky' | 'line' }], styled locks
//               any hero can hook: game/locks.js, then run round the leg and on round the next: game/walker-cable.js), then set the charge on its neck once it's down. It reaching the end
//               of its path fails the objective. drop: { group } troops from its belly · crew: { type: count } who bail
//               out when it goes down · trickle, from (see sabotage) · any of data/walker.js WALKER's numbers
// Any objective can set `doors`: how many of the arena's doors are open when it begins (a retry rebuilds them
// shut), and `squad`: the squad's size by then (someone freed on the way joined it).
// Any objective can set `twist`: its one signature hook, taught then tested ({ kind: 'blackout' | 'sandstorm' | 'heat' |
// 'barrage' | 'gap' | 'stragglers' | 'list' | 'stalker' | 'standard' | 'minefield' | 'searchlight' | 'cage' | 'pulse' |
// 'vael' | 'marked' | 'decompress' | 'tide' | 'stamp' | 'gunship' | 'rockslide' | 'guns' | 'signal', … }: game/twists.js
// and the files in game/twists/ have each kind's fields). It plays wherever the objective does: Missions page, story, arcade, co-op.
// Any objective can be `hot`: left under fire. Without it, one that ends the mission or leads into a duel waits until the last foe
// is down (game/mopup.js, data/mopup.js; the chases, escapes and fronts end their own way). An `extract` is hot unless it says `clear: true`.
// Text a kind shows can be renamed per objective: sabotage `consoleName` ('UPLINK'), `doneLine` / `doneSub` (the
// banner when it's done; hold and capture take them too).
// On the big battle maps an objective after the first can have `start`: [x, z, yaw], where a retry of it begins.
// Every objective has `title` (the HUD line), and `say` / `task` per hero: the voice's line and the plain instruction.
// Any field can differ per hero: put the hero's version under `hero: { jedi: {…}, mando: {…} }`.
// `music` (optional) picks the score's cue for it (audio/music.js CUES: defend, infiltrate, duel, chase, battle…);
// by default each kind plays its own (hold: defend, sabotage: infiltrate, duel: duel).

import { wearSix } from './six-missions.js';
import { QUIET_MISSION } from './quiet-ship.js';
import { OTHER_MISSION } from './other-door.js';
import { ASH_MISSION } from './ash-road.js';
import { SEVEN_MISSION } from './seven.js';
import { CLERK_MISSION } from './wardens-clerk.js';
import { TOVE_MISSION } from './tove.js';
import { KEEPER_MISSION } from './keeper.js';
import { VNIGHT_MISSION } from './vaels-night.js';
import { STAYS_MISSION } from './whoever-stays.js';
import { knightStays, KNIGHT_STAYS } from './knight-stays.js';
import { knightShips, KNIGHT_SHIPS } from './knight-ships.js';
import { knightNights, KNIGHT_NIGHTS } from './knight-nights.js';
import { knightMiddle, KNIGHT_MIDDLE } from './knight-middle.js';
import { knightChair, KNIGHT_CHAIR } from './knight-chair.js';
import { knightEnds } from './knight-ends.js';
import { SHIPS_MISSION } from './black-ships.js';
import { NIGHTS_MISSION } from './twenty-seven.js';
import { ROAD_MISSION } from './middle-road.js';
import { CHAIR_MISSION } from './empty-chair.js';
import { LAST_MISSIONS } from './last-lamp.js';
import { jedhaSix, JEDHA_ID } from './jedha-six.js';
import { spearSix, SPEAR_ID } from './spearhead-six.js';
import { chainsSix, CHAINS_SIX } from './chains-six.js';
import { throneSix, THRONE_SIX } from './throne-six.js';
import { END_MISSIONS } from './crossed-ends.js';
import { doorSix, DOOR_ID } from './door-six.js';
import { THIRTY_MISSION } from './thirtieth-night.js';
import { COUNT_MISSION } from './empires-count.js';
import { HOUSE_MISSION } from './quiet-house.js';
import { LAMP_MISSION } from './the-lamp.js';   // the Sith story's prologue
import { REFUGE_SPOTS } from '../world/arenas/refuge.js';
import { PURSUIT_SPOTS } from '../world/arenas/pursuit.js';
import { COVERT_SPOTS } from '../world/arenas/covert.js';
import { BARGE_SPOTS } from '../world/arenas/barge.js';
import { HOLDFAST_SPOTS } from '../world/arenas/holdfast.js';
import { BATTLE_MAPS, GRASSLAND_SPOTS, ICEFRONT_SPOTS, GRAVEYARD_SPOTS } from './battlemaps.js';
import { LEVELS } from './levels.js';
import { JUNGLE_SPOTS } from '../world/arenas/jungle.js';
import { GARRISON_SPOTS } from '../world/arenas/garrison.js';
import { FRIGATE_SPOTS } from '../world/arenas/frigate.js';
import { KAMINO_SPOTS } from '../world/arenas/kamino.js';
import { CHIPWORKS_SPOTS } from '../world/arenas/chipworks.js';
import { WARCAMP_SPOTS } from '../world/arenas/warcamp.js';
import { CANYON_SPOTS } from '../world/arenas/canyon.js';
import { RELAY_SPOTS } from '../world/arenas/relay.js';
import { OUTPOST_SPOTS } from '../world/arenas/outpost.js';
import { MARSHAL, TAKEN } from './allies.js';
import { TURNED, PURGE, DRILL } from './factions.js';
import { DROIDS } from './midnight.js';
import { MARSHAL_BOSS } from './bosses.js';
import { GATE_MISSIONS } from './missions-gate.js';
import { FINDING_MISSIONS } from './missions-finding.js';
import { BOARDING_MISSIONS } from './missions-boarding.js';
import { HOTH_MISSIONS } from './missions-hoth.js';
import { LAST_FERRY } from './last-ferry.js';
import { RIDE_MISSIONS } from './missions-ride.js';
import { jediMissions } from './missions-jedi.js';

export const MISSION_VOICE = { jedi: 'MASTER VAEL', mando: 'THE ARMORER', trooper: 'THE CAPTAIN', six: 'DARTH VEXIS' };
export const MISSION_COLOR = { six: 0xff4a4a, jedi: 0x5ad2ff, mando: 0xffa040, trooper: 0x4aa8ff };
// the same words (or value) for every hero: a mission with one story whoever plays it
const sexton = (say) => ({ who: 'COMMANDER SEXTON', say });   // (the Jedi's clones, on an open channel: the broadcast)
const all = (v) => ({ jedi: v, mando: v, trooper: v });

// THE GATE WARDEN: he leads the last push in the Spearhead (the hold's `boss`), and the Iron Road ends in a duel with his Mandalorian kind
const GATE_WARDEN = { foe: 'acolyte', name: 'THE WARDEN', hp: 4.5, dmg: 1.15, scale: 1.1, tint: 0x8a2a1a,   // (BALANCE: was 5 / 1.25: a Knight's ranks now stack under it)
  line: { jedi: 'Vexis said a Knight would come. He did not say you would bring an army.', mando: 'The Magistrate sends his regards. And his beskar.' },
  duel: { block: 0.78, posture: 170, feint: 0.4, chain: 2, counter: 0.6 },
  rage: 0.5, rageDuel: { feint: 0.42, delay: 0.35, chain: 3, thrust: 0.2 },
  hero: { mando: { foe: 'duelist', name: 'THE IRON WARDEN', tint: 0x4a4a52, duel: { block: 0.7, posture: 155, feint: 0.3, chain: 2, counter: 0.5 } } } };
// where the gunships cross the field over the rise: [x, z, heading], in over your shoulder toward the gate, then across it
const RELIEF_RUNS = [[-9, -40, Math.PI], [9, -42, Math.PI], [0, -30, Math.PI * 0.5], [0, -48, -Math.PI * 0.5]];
// THE WAY OUT of the forge and the meltworks (one plan, two worlds): from the north-east corner, across the floor, to the ship at the south-west
const FORGE_RUN = { kind: 'flee', start: [2, 15, 0], take: [14, 25], pickup: { at: [-16, -32], yaw: Math.PI, look: { hull: 0x8c8e88, dark: 0x3a3e42, stripe: 0xd9a43a } }, runStatus: 'GET TO THE SHIP',
  groups: [ { spots: [[6, 11], [10, 8], [3, 9]], group: { grunt: 2, blaster: 1 } }, { spots: [[-10, 3], [-7, -5], [-12, -6]], group: { grunt: 2, lancer: 1 } }, { spots: [[-18, -13], [-13, -19], [-21, -17]], group: { grunt: 2, blaster: 2 } } ],
  // its master stands in the way. Beat it, go round it, or let the floor have it
  hunter: { foe: 'brute', name: 'THE FORGEMASTER', kicker: 'IN YOUR WAY', hp: 2.4, dmg: 1.1, scale: 1.35, tint: 0xff7a1e, at: [-9, -11],
            line: { jedi: 'You broke my forge. I will make your blade from what is left of it.', mando: 'Beskar melts like anything else. So will you.', trooper: 'You broke my forge, clone. You can burn with it.' } } };

export const MISSIONS = {
  refuge: {
    id: 'refuge',
    title: 'THE LAST EVACUATION',
    blurb: 'hold the ramp, slice the uplinks, duel the Inquisitor',   // the line under its card on the menu's MISSIONS list
    level: { name: 'MISSION — THE HIDDEN REFUGE', sub: 'The Empire has found the refuge. The last transport is still loading.',
             arena: 64, floor: 0x8a8478, fog: 0xa89098, sky: 0x2c3c66, layout: 'refuge', waves: [], hazards: {} },
    start: [0, 2, 0],   // south of the ramp, looking at the transport and the line filing aboard
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'hold', title: 'HOLD THE RAMP',
        say: { jedi: 'The younglings are coming out for the transport. Walk them to the ramp, and nothing reaches them until they are aboard.',
               mando: 'The foundlings are coming out for the transport. Walk them to the ramp and keep them covered till it lifts. This is the Way.' },
        task: { jedi: 'Guard the younglings to the ramp', mando: 'Guard the foundlings to the ramp' },
        tavi: 'ramp',   // (the last one in the line: data/tavi-meet.js, the Jedi's story only)
        at: [0, 9], r: 6, time: 26, awayRate: 0.5,
        evacuees: { count: 16, spacing: 1.2, speed: 2.8, name: { jedi: 'YOUNGLINGS', mando: 'FOUNDLINGS' },
                    path: [...REFUGE_SPOTS.path, ...REFUGE_SPOTS.ramp] },
        pulses: [ { grunt: 2, blaster: 1 }, { grunt: 2, officer: 1 }, { grunt: 2, blaster: 1, grenadier: 1 },
                  { grunt: 2, lancer: 1 }, { grunt: 1, duelist: 1, blaster: 1 } ],
        every: [7, 11], cap: 6, from: [-Math.PI + 0.35, -0.35], aggro: 8 },

      { kind: 'sabotage', title: 'SLICE THE UPLINKS',
        say: { jedi: 'They are calling down a bombardment on the refuge. Silence their uplinks before it falls.',
               mando: 'Their uplinks are calling in the bombardment. Slice them. Quickly.' },
        task: { jedi: 'Stand at each uplink console to slice it', mando: 'Stand at each uplink console to slice it' },
        twist: { kind: 'barrage', first: 5, every: 6, fuse: 2.2, r: 3.4, dmg: 20, foeDmg: 60,
                 line: { jedi: 'A shell lands where a ring fills. Cut uplinks to slow them.', mando: 'Rings mark the shells. Cut uplinks to slow them.' } },
        consoles: [ { at: REFUGE_SPOTS.uplinks[0], guards: { grunt: 2, blaster: 1 } },
                    { at: REFUGE_SPOTS.uplinks[1], guards: { lancer: 1, grunt: 2 } },
                    { at: REFUGE_SPOTS.uplinks[2], guards: { grenadier: 1, blaster: 1, officer: 1 } } ],
        time: 4, r: 2.2, hitLoss: 1.2,
        trickle: { every: 16, cap: 5, group: { grunt: 2, blaster: 1 } } },

      { kind: 'duel', title: 'DEFEAT THE INQUISITOR',
        say: { jedi: 'The Inquisitor has come for you, not the refuge. Read the blade, not the mask.',
               mando: 'A hunter of Jedi. It turns a blaster bolt with ease. Close the distance and break it.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        // the first story duel, so a step gentler than the act III blades (the Long Chase's rematch is the hard one)
        foe: 'acolyte', name: 'THE INQUISITOR', hp: 4, dmg: 1.1, scale: 1.09, tint: 0xa01a22, at: [0, -6],
        duel: { block: 0.72, posture: 160, feint: 0.3, chain: 2, counter: 0.5 },
        rage: 0.55, rageDuel: { feint: 0.45, delay: 0.45, chain: 3, thrust: 0.2 },
        run: { marks: [0.8, 0.5] },   // (her string again: data/ilsa.js)
        // it breaks off at this much health instead of falling: the Long Chase is where you finish it
        escape: 0.3, escapeLine: { jedi: 'It is wounded, and it saw which way the transports went.', mando: 'Wounded, and gone. It saw which way the transports went.' } },
    ],
    done: { jedi: 'The younglings are safe and the refuge still stands. But the Inquisitor lives, and it will be back.',
            mando: 'The foundlings are safe. The hunter got away. We will see it again.' },
  },

  // THE MANDALORIAN'S STORY, chapter 1 (data/campaign-mando.js: A JOB IN SALT HOLLOW): the bounty is an ambush. Out of the
  // cantina door into the street, cut the clamps they put on the Cinderwake, then hold the pad while it warms up. The
  // arena is the salt town's (world/arenas/outpost.js): the cantina south, the pad north, the guild hall east, stalls west.
  salthollow: {
    id: 'salthollow',
    title: 'A JOB IN SALT HOLLOW',
    campaignOnly: true,
    heroes: ['mando'],
    blurb: 'clear the street, cut the clamps, hold the pad',
    level: { name: 'MISSION — SALT HOLLOW', sub: 'The mark left an hour ago. The men who came in after him did not.',
             arena: 60, floor: 0xcdbb98, fog: 0xd8c8a8, sky: 0x6a8ab0, layout: 'outpost', waves: [], hazards: {} },
    start: [-5.5, -9.5, 0.3],   // out on the street by the cantina, clear of its awning and tables (there is no room for the camera under it), looking up at the square and the pad
    kit: 4,
    objectives: [
      { kind: 'capture', title: 'CLEAR THE CANTINA STREET', postName: 'STREET', doneLine: 'THE STREET IS CLEAR', doneSub: 'Now get to the ship.', aggro: 8,
        say: all('They were waiting outside the door. Clear the street in front of the cantina, then we can think.'),
        task: all('Clear the street in front of the cantina'),
        posts: [ { at: [0, -6], guards: { grunt: 2, blaster: 2 } } ],
        r: 4.5, time: 5,
        trickle: { every: 12, cap: 5, group: { grunt: 1, blaster: 1 } }, from: [0.35, Math.PI - 0.35],
        // they sent a gunman, and he wants it done the old way (game/twists/draw.js)
        twist: { kind: 'draw', name: 'THE QUICK HAND', kicker: 'HE WANTS TO DRAW', spot: [4.6, -0.8], near: 23, window: 0.75, dmg: 22,
                 line: 'Face him and wait. When he draws, shoot first.' } },

      { kind: 'sabotage', title: 'CUT THE DOCKING CLAMPS', consoleName: 'CLAMP RELAY', consoleDone: 'CUT', doneLine: 'THE CINDERWAKE IS FREE', doneSub: 'Get to the pad.',
        say: all('They have clamped the Cinderwake to the pad. The clamp relays are round the square. Cut all three.'),
        task: all('Stand at each clamp relay to cut it'),
        consoles: [ { at: [13.5, -5], guards: { grunt: 1, blaster: 1, officer: 1 } },                    // the guild hall's door
                    { at: [-13.5, -14], guards: { grunt: 2, sniper: 1 } },                              // under the water-tower gantry
                    { at: [-12, 6], guards: { grunt: 2, blaster: 1, grenadier: 1 } } ],               // by the market stalls
        time: 3.5, r: 2.2, hitLoss: 1.2,
        trickle: { every: 15, cap: 6, group: { grunt: 2, blaster: 1 } } },

      { kind: 'hold', title: 'HOLD THE PAD', holding: 'ENGINES WARMING', hot: true, doneLine: 'THE CINDERWAKE LIFTS', doneSub: 'Home. Now.',
        say: all('The engines take time from cold. Hold the pad until she is ready to lift.'),
        task: all('Hold the pad while the ship warms up'),
        at: [OUTPOST_SPOTS.pad[0], OUTPOST_SPOTS.pad[1] - 7], r: 6, time: 35, awayRate: 0.5,
        pulses: [ { grunt: 2, blaster: 1 }, { grunt: 2, officer: 1 }, { grunt: 2, blaster: 1, grenadier: 1 }, { grunt: 2, lancer: 1 } ],
        every: [8, 11], cap: 7, from: [-Math.PI + 0.35, -0.35], aggro: 8 },
    ],
    done: all('The street is quiet and the Cinderwake is up. Somebody wanted you away from home for an hour.'),
  },

  // THE MANDALORIAN'S STORY (data/campaign-mando.js): the covert's last ship, on the clan's own canyon (world/arenas/covert.js)
  covert: {
    id: 'covert',
    title: 'THE LAST SHIP',
    heroes: ['mando'],   // (the Mandalorian's own story: the covert, its foundlings, VX-7)
    blurb: 'hold the ramp, rig the jammers unseen, duel VX-7',
    level: { name: 'MISSION — THE COVERT', sub: 'The Magistrate has found the covert. One ship is left to carry the foundlings out.',
             arena: 60, floor: 0x8a5a44, fog: 0x6a3428, sky: 0x1a1830, layout: 'covert', waves: [], hazards: {} },
    start: [0, 3, 0],   // in the yard south of the blast wall, looking up at the ship and the line filing aboard
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'hold', title: 'HOLD THE RAMP',
        say: { jedi: 'The clan\'s foundlings are coming up from the tunnels for their last ship. Walk them to the ramp, and keep everything off them.',
               mando: 'The foundlings are coming up from the tunnels. Walk them to the ramp and keep them covered until every one of them is aboard.' },
        task: { jedi: 'Guard the foundlings to the ramp', mando: 'Guard the foundlings to the ramp' },
        twist: { kind: 'gap', at: 0.4, hit: [0, 14.6], piles: [[-3, 12.5], [3.5, 13]], clear: 2.5, r: 2.2,
                 line: { jedi: 'The foundlings cannot get past. Clear the rubble.', mando: 'The kids can\'t get past. Dig it out.' } },
        at: COVERT_SPOTS.hold, r: 6, time: 28, awayRate: 0.5,
        evacuees: { kind: 'foundling', count: 10, spacing: 1.3, speed: 2.8, name: { jedi: 'FOUNDLINGS', mando: 'FOUNDLINGS' },
                    path: [...COVERT_SPOTS.path, ...COVERT_SPOTS.ramp] },
        pulses: [ { grunt: 2, blaster: 1 }, { grunt: 2, officer: 1 }, { grunt: 2, blaster: 1, grenadier: 1 },
                  { grunt: 2, lancer: 1 }, { grunt: 2, blaster: 1, officer: 1 }, { grunt: 1, duelist: 1, blaster: 1 } ],
        every: [6, 9], cap: 7, from: [-Math.PI + 0.35, -0.35], aggro: 8 },

      // INFILTRATE (game/infiltrate.js): the yard's patrols think the fight is at the ramp. Rig the jammers before they look round
      { kind: 'infiltrate', title: 'RIG THE JAMMERS', markName: 'JAMMER', markDone: 'RIGGED', doneLine: 'THE JAMMERS ARE DOWN', doneSub: 'The ship can call the clan.', start: [0, 3, Math.PI],
        quiet: ['THE JAMMERS ARE DOWN', 'Not one of them looked round.'],
        say: { jedi: 'Three jammers on the canyon floor are keeping the ship from calling for help. Their patrols think the fight is still at the ramp. Rig the jammers before they look round.',
               mando: 'Three jammers on the canyon floor. Their patrols think the fight\'s still at the ramp. Get down there quiet and rig every one before they look round.' },
        task: { jedi: 'Rig each jammer without being seen', mando: 'Rig each jammer without being seen' },
        marks: [ { at: COVERT_SPOTS.jammers[0] }, { at: COVERT_SPOTS.jammers[1] }, { at: COVERT_SPOTS.jammers[2] } ], time: 3, r: 2.2,
        guards: [ { type: 'blaster', path: [[-9, -3], [-21, -3]] },
                  { type: 'grunt', path: [[8, -5], [21, -5]], pause: 2.0 },
                  { type: 'blaster', path: [[-5, -12], [12, -14]] },
                  { type: 'officer', at: [4, -19.5], face: 0, sweep: 1.0, period: 8 } ],
        cams: [ { at: [-22, 0], y: 3.2, yaw: Math.PI / 2, sweep: 0.7, period: 7 },
                { at: [22, -3], y: 3.2, yaw: -Math.PI / 2, sweep: 0.7, period: 9, ph: 1.4 } ],
        lights: [ { from: [0, 16, -34], c: [0, -9], a: [12, 5], period: 16, r: 3.2 } ],
        alarm: { group: { grunt: 2, blaster: 2, grenadier: 1 }, at: [[-20, -24], [20, -24]],
                 line: { jedi: 'They have seen you. Rig the jammers anyway.', mando: 'Spotted. Rig them anyway.' },
                 trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } } } },

      { kind: 'duel', title: 'DEFEAT VX-7', start: [0, 3, Math.PI],
        say: { jedi: 'The Magistrate\'s hunter droid. It is fast, and it reads a blade. Make it commit.',
               mando: 'VX-7. It turns blaster fire and it doesn\'t tire. Get inside its guard and break it.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        foe: 'duelist', name: 'VX-7', kicker: 'BOUNTY · ASSASSIN DROID', hp: 5, dmg: 1.2, scale: 1.06, tint: 0x4a5a6a, at: [0, -6],
        duel: { block: 0.72, posture: 160, feint: 0.3, chain: 2, counter: 0.55 },
        rage: 0.5, rageDuel: { feint: 0.45, delay: 0.4, chain: 3, thrust: 0.25 },
        // Rook, up on the blast wall, can see it wind up (game/twists/tells.js)
        twist: { kind: 'tells', from: 0.72, every: 5.5, open: 2.6, dmg: 17,
                 line: 'Three knocks, and it jumps. Let it go past you, then hit it.' },
        // it breaks off at this much health instead of falling: it has heard what it came for (the Long Chase finishes it)
        escape: 0.22 },

      // ROOK IS TAKEN (game/snatch.js, data/rook-taken.js): up the wall, across the yard, and onto its ship with you on the other end of a line
      { kind: 'snatch', title: 'GET ROOK BACK', music: 'chase', tellAt: 2.6,   // (it is in the air with him until then)
        say: 'It has seen him.',
        task: { jedi: 'Stay on it. It cannot fight and carry him', mando: 'Stay on it. It can\'t fight and carry him' } },
    ],
    done: { jedi: 'The ship is away with ten foundlings aboard. The droid got away with the eleventh.',
            mando: 'Ten of them are away. There were eleven.' },
  },

  // THE BURNING ARCHIVE (the Jedi's story, chapter 2): the archive under the temple on fire, played as a journey through
  // five places (world/arenas/archive-route.js, data/journey.js, game/journey.js). Fight up the court to the burning doors,
  // squeeze through the fallen stacks, get the archivists out of the great hall, cut the seals and go down with the floor,
  // meet the Inquisitor who got to the vault first, then run with the Ledger before the roof comes in.
  // The great hall is world/arenas/archive.js, at its own spots (the dais at 0, 0, the south doors at z 32).
  vault: {
    id: 'vault',
    title: 'THE BURNING ARCHIVE',
    blurb: 'through the fire to the great hall, down into the vault, and out before it falls',
    story: 'campaign', act: 0, order: 1.5,   // (the Missions page: with the Burning Archive, the Jedi's chapter 2)
    level: { name: 'MISSION — THE BURNING ARCHIVE', sub: 'The archive is burning. The Ledger of Names is in the vault below it.',
             arena: 60, arenaZ: 276, floor: 0x4a4234, fog: 0x2a1a14, sky: 0x1a1010, skyTop: 0x060304, sun: 0xffc890, ember: 0xff8a3a,
             fill: 0.9, sunI: 1.6, fogStart: 0.62, layout: 'archiveRoute', hall: 'archive', jetCeiling: 14, waves: [], hazards: {} },
    start: [0, 107, Math.PI],   // the south end of the court, the archive's front ahead with fire in its windows
    kit: 1,
    grant: { jedi: ['throw'], mando: ['grapple'] },
    objectives: [
      // ---- THE BURNING DOORS: a fight up the open court, then the doors, each hero's own way ----
      { kind: 'advance', title: 'REACH THE BURNING DOORS', status: 'FIGHT UP THE COURT', dist: 38, doors: 0,
        say: { jedi: 'They are burning the shelves in the court, and they have shut the doors on the people inside. Go through them.',
               mando: 'Troopers in the yard, burning books. Doors shut behind them, people inside. Go through.',
               trooper: 'They have shut the doors on the archivists and set a line in front of them. Break the line, then the doors.' },
        task: { jedi: 'Fight up the court and open the doors', mando: 'Fight up the yard and blow the doors', trooper: 'Break their line and breach the doors' },
        groups: [ { group: { grunt: 2, blaster: 1 }, spots: [[-4, 95], [4, 96], [0, 87]] },
                  { group: { grunt: 2, blaster: 2 }, spots: [[-7, 80], [7, 79.5], [-9, 86], [9, 85]], z: 93 },
                  { group: { officer: 1, grunt: 2 }, spots: [[0, 77], [-3.5, 78], [3.5, 78]], z: 82, line: 'AN OFFICER AT THE DOORS' } ],
        clearLine: 'THE COURT IS CLEAR · OPEN THE DOORS',
        door: 0, stack: [0, 73.2], time: 3, guards: {}, spots: [[0, 64]], doneLine: 'THE DOORS ARE OPEN', doneSub: 'Keep low. The smoke is worse inside.' },

      // ---- THE FALLEN STACKS: nobody in here but you ----
      { kind: 'advance', title: 'THROUGH THE FALLEN STACKS', status: 'FIND THE WAY THROUGH', start: [0, 65, Math.PI], doors: 1, dist: 75, music: 'regroup',
        say: { jedi: 'The stacks have come down across the way. There is a gap at one end of each. The archivists are on the other side.',
               mando: 'Shelves down all over. Gaps at the ends. There are voices past them.',
               trooper: 'No line of sight in here. Work the gaps, one shelf at a time.' },
        task: { jedi: 'Find a way through to the great hall', mando: 'Find a way through to the great hall', trooper: 'Find a way through to the great hall' },
        lines: [ { z: 55, say: { jedi: 'Four thousand years of names in this room. Do not look at it. Walk.', mando: 'Somebody spent a long time writing all this down.', trooper: 'Watch the shelves. They are not all finished falling.' } },
                 { z: 44, say: { jedi: 'Voices. The great hall is just ahead.', mando: 'Voices. Close now.', trooper: 'Voices ahead. Friendly, by the sound of it.' } } ],
        to: [0, 36.5], r: 2.4 },

      // ---- THE GREAT HALL: it opens up, and it is full of people ----
      { kind: 'hold', title: 'GET THE ARCHIVISTS OUT', start: [0, 27, Math.PI], doors: 1,
        say: { jedi: 'The archivists are coming out of the north stacks with whatever they can carry. Meet them there and walk them out. Stay between them and the troops until every one of them is through the doors.',
               mando: 'Robed folk with their arms full of scrolls, coming out of the north stacks. Get to them, and walk them out through the fire.',
               trooper: 'Ten archivists, north end of the hall. Get to them and walk them out the way we came in.' },
        task: { jedi: 'Guard the archivists to the doors', mando: 'Guard the archivists to the doors', trooper: 'Guard the archivists to the doors' },
        // the archivists walk the whole way, from the north stacks down the east side of the hall, past the dais to the
        // south doors, and the zone rides on the line (game/mission.js followLine); the troops come in from the
        // west (behind the west stacks) and march on the line, so you stand between them and it. at: the hall's middle,
        // which the lanes are picked round. Away from the line, it creeps on at a fifth of the pace
        at: [1, 3], r: 7, time: 36, awayRate: 0.2,
        evacuees: { kind: 'archivist', count: 10, spacing: 1.6, speed: 3.2, ramp: false, verb: 'OUT', name: { jedi: 'ARCHIVISTS', mando: 'ARCHIVISTS', trooper: 'ARCHIVISTS' },
                    path: [[3, -26], [3, -16], [5.5, -7.5], [5.5, 4.5], [2, 12], [0, 20], [0, 29]] },
        pulses: [ { grunt: 3 }, { grunt: 2, blaster: 1 }, { grunt: 1, blaster: 1, officer: 1 }, { grunt: 2, blaster: 2 } ],
        every: [7, 11], cap: 6, from: [Math.PI - 1.05, Math.PI + 1.05], aggro: 8 },

      // ---- THE SEALS, and then the floor ----
      { kind: 'sabotage', title: 'BREAK INTO THE VAULT', consoleName: 'VAULT SEAL', consoleDone: 'OPEN', doneLine: 'THE SEALS ARE CUT', doneSub: 'Something under the dais gives.',
        start: [0, 12, Math.PI], doors: 1, after: 'fall',
        say: { jedi: 'The vault is under the reading dais. Its seals are on the north and south steps. Cut through both before the fire reaches it.',
               mando: 'There is a vault under that dais. Cut the seals.',
               trooper: 'Vault is under the dais, two seals on it. Cut them both.' },
        task: { jedi: 'Stand at each seal to cut through it', mando: 'Stand at each seal to cut through it', trooper: 'Stand at each seal to cut through it' },
        consoles: [ { at: [0, 4.2], guards: { grunt: 2, blaster: 1 } },
                    { at: [0, -4.2], guards: { grunt: 1, blaster: 1, officer: 1 } } ],
        time: 4.5, r: 2.2, hitLoss: 1.2,
        trickle: { every: 15, cap: 4, group: { grunt: 2, blaster: 1 } } },

      // ---- THE DARK VAULT ----
      { kind: 'duel', title: 'FACE THE INQUISITOR', start: [0, -50, Math.PI], doors: 1, below: true,
        enter: 'Someone is standing by the Ledger.',
        say: { jedi: 'It was in the vault before you. Do not let it out with the Ledger.',
               mando: 'A Jedi hunter, waiting in the vault. Close the distance and break it.',
               trooper: 'Hostile in the vault, red blade. Do not let it leave with the Ledger.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel', trooper: 'Win the duel' },
        foe: 'acolyte', name: 'THE INQUISITOR', hp: 3.5, dmg: 1.1, scale: 1.09, tint: 0xa01a22, at: [0, -66],
        duel: { block: 0.72, posture: 150, feint: 0.3, chain: 2, counter: 0.5 },
        rage: 0.55, rageDuel: { feint: 0.45, delay: 0.4, chain: 3, thrust: 0.2 },
        // it opens with the string Ilsa taught you last night, and that is all there is to say who it is (data/ilsa.js)
        run: { marks: [1, 0.66, 0.46], know: 'vault' },
        // the twist (game/twists.js): the last lamps die once it's in, and the duel is fought by the blades' light
        twist: { kind: 'blackout', dim: 0.5, line: { jedi: 'Watch its blade, not its body.',
                                           mando: 'Its blade gives it away.',
                                           trooper: 'Lamps on, and watch its blade.' } },
        // it breaks off: the refuge is where it comes back, and the chase where it ends
        escape: 0.3, escapeLine: { jedi: 'The mask is off, and she runs. The Ledger is still on its stand.', mando: 'Wounded, and gone into the dark. The Ledger is still here.', trooper: 'Gone. The Ledger is still on its stand.' } },

      // ---- OUT BEFORE IT FALLS ----
      { kind: 'flee', title: 'GET OUT WITH THE LEDGER', start: [0, -67, Math.PI], doors: 1, opens: 2, below: true, take: [0, -73.4], exit: [0, -80], to: [0, -132, 4.05], r: 3.4,
        say: { jedi: 'The Ledger is still on its stand. Take it. There is an old way out behind it, up to the terrace.',
               mando: 'That is what they came for. Take it, and get out the back.',
               trooper: 'Grab the Ledger. There is a passage behind it. Move.' },
        task: { jedi: 'Take the Ledger and climb out', mando: 'Take the Ledger and climb out', trooper: 'Take the Ledger and climb out' },
        takeStatus: 'TAKE THE LEDGER', runStatus: 'CLIMB', doneLine: 'DAYLIGHT', doneSub: 'The archive is gone. The Ledger is not.',
        twist: { kind: 'collapse', end: [-126], line: { jedi: 'Do not look back. Climb.', mando: 'Up. Now.', trooper: 'Double time. Do not stop.' } } },
    ],
    done: { jedi: 'The archivists are out, and the Ledger is in your hands. But somebody got there first.',
            mando: 'The archivists are out, and so is their Ledger. The hunter got away.',
            trooper: 'Archivists out, Ledger secured. The one with the red blade got away.' },
  },

  // THE EMBER ACADEMY (the Jedi's story, Mustafar): the forge is where Vexis trains the children he has taken. Open their
  // cells, walk them out to the ships up the north lane, and face the academy's overseer, while Vael goes after Vexis
  // himself somewhere in the smoke. It's a trap for Vael (the chapter's words: data/campaign-jedi.js mustafar).
  academy: {
    id: 'academy',
    title: 'THE EMBER ACADEMY',
    blurb: 'open the children\'s cells, walk the stragglers out, and face the overseer',
    story: 'campaign', act: 1, order: 9.5,   // (the Missions page: with the Mustafar chapter)
    level: { ...LEVELS[1], name: 'MISSION — THE EMBER ACADEMY', sub: 'He teaches the children he has taken in the fire. Get them out.', waves: [], hazards: {} },
    start: [0, 17, Math.PI],   // the north lane, looking down the forge floor
    kit: 6,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    // the three who froze (built from the evacuees' own figures: game/mission.js buildKids)
    escort: all({ kids: 3, name: 'THE STRAGGLERS', kicker: 'THREE WHO DIDN\'T RUN', hp: 260 }),
    objectives: [
      { kind: 'sabotage', title: 'OPEN THE CELLS', consoleName: 'CELL', consoleDone: 'OPEN', doneLine: 'THE CELLS ARE OPEN', doneSub: 'The children are coming out.',
        say: { jedi: 'Three cell blocks off the forge floor: by the smelter and under the two catwalks. Cut every lock. Mind the channels: the lava rises on a cycle.',
               mando: 'Three cell blocks. Kids inside. Cut every lock, and keep off the channels when they glow.' },
        task: { jedi: 'Stand at each cell block to cut its lock', mando: 'Stand at each cell block to cut its lock' },
        consoles: [ { at: [-13.8, 4.2], guards: { grunt: 2, blaster: 1, acolyte: 1 } },
                    { at: [13.8, -4.2], guards: { grunt: 2, lancer: 1, grenadier: 1 } },
                    { at: [0, -5], guards: { phalanx: 1, grunt: 2, officer: 1 } } ],
        time: 4.5, r: 2.4, hitLoss: 1.2,
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1, flyer: 1 } } },

      // the stragglers: most of them ran for the ships when the locks went. Three didn't, and they're down by the
      // smelter where the troops come in. Walk them out, round the smelter and up the north lane
      { kind: 'escort', title: 'GET THE STRAGGLERS OUT', music: 'battle', start: [2, -14, Math.PI],
        say: { jedi: 'Most of them ran for the ships when the locks went. Three did not: they are hiding by the smelter, too frightened to move. Stay with them and they will follow you. Keep the troops off them.',
               mando: 'Most of the kids ran when the locks went. Three froze by the smelter. Stay close and they\'ll follow you. Keep the troops off them.' },
        task: { jedi: 'Stay with the children and keep foes off them', mando: 'Stay with the kids and keep foes off them' },
        path: [[0, -16], [0, -5.4], [-3.7, -3.7], [-5.4, 0]],
        speed: 2.2, leash: 12, threat: 5, dps: 4, regen: 2.5, aggro: 7,
        ambush: [ { at: [0, -10], group: { grunt: 2, acolyte: 1 }, from: [-Math.PI + 0.3, -0.3] },
                  { at: [-3.7, -3.7], group: { grunt: 2, blaster: 1, flyer: 1 }, from: [Math.PI / 2 + 0.3, Math.PI - 0.3] } ],
        trickle: { every: 15, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.3, -0.3] },
      { kind: 'escort', title: 'GET THE STRAGGLERS OUT', music: 'battle', start: [-6, 2, 0],
        say: { jedi: 'Round the smelter and up the north lane to the ships. The overseers know they are getting away. They will throw everything at the lane.',
               mando: 'Round the smelter, up the lane to the ships. They know the kids are getting away. Everything\'s coming at the lane.' },
        task: { jedi: 'Get the children up the lane to the ships', mando: 'Get the kids up the lane to the ships' },
        path: [[-5.4, 0], [-3.7, 3.7], [0, 5.4], [0, 13], [0, 22]],
        speed: 2.2, leash: 12, threat: 5, dps: 4.5, regen: 2.5, aggro: 7,
        ambush: [ { at: [0, 5.4], group: { grunt: 2, lancer: 1, blaster: 1 }, from: [-0.6, 0.6] },
                  { at: [0, 15], group: { grunt: 2, sniper: 1, bomber: 1 }, from: [-Math.PI + 0.3, -0.3] } ],
        trickle: { every: 14, cap: 7, group: { grunt: 1, acolyte: 1 } }, from: [-Math.PI + 0.3, -0.3],
        // the crane comes down across the lane, and the children lift it (game/twists/lift.js)
        twist: { kind: 'lift', place: [0, 16], long: 11, time: 22, waves: [ { w: 0.12, group: { grunt: 2 }, from: [-Math.PI + 0.3, -0.3] },
                                                                            { w: 0.52, group: { grunt: 1, blaster: 1, acolyte: 1 }, from: [-Math.PI + 0.3, -0.3] } ],
                 name: 'THE CRANE COMES DOWN', kicker: 'THE CHILDREN PUT THEIR HANDS UP', come: 'THEY HAVE SEEN IT MOVE',
                 line: { jedi: 'Lift with them (F), and let nobody near them.',
                         mando: 'Take some of the weight (F). Let nobody near them.' },
                 upName: 'THEY HAVE IT', up: 'Go under while they hold it.' } },

      // the overseer: beaten, but it breaks off into the smoke (it isn't finished: the story needs it to have got away)
      { kind: 'duel', title: 'DEFEAT THE OVERSEER', start: [0, 12, Math.PI],
        say: { jedi: 'The overseer who trained them comes out of the smoke. Read the swing, then punish it. I am going after Vexis.',
               mando: 'The one who ran this place. Make it miss, then hit it.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        foe: 'brute', name: 'THE OVERSEER', hp: 3.6, dmg: 1.2, scale: 1.35, tint: 0xff7a1e, at: [0, -12],
        escape: 0.3, escapeScene: 'overseer-escape',
        escapeLine: { jedi: 'It throws a channel open between you and is gone into the smoke.', mando: 'It floods a channel between you and runs.' },
        rage: 0.45, trickle: { every: 14, cap: 3, group: { grunt: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: { jedi: 'The children are aboard and the academy is burning. The overseer got away, and Vael has gone quiet.',
            mando: 'The kids are out and the academy burns. Its overseer got away.' },
  },

  // THE MANDALORIAN'S STORY, ACT II: Skye's prison barge on the storm sea of Vell (world/arenas/barge.js)
  gallows: {
    id: 'gallows',
    title: 'THE GALLOWS',
    heroes: ['mando'],
    blurb: 'breach the cell blocks, get Skye out, put down the warden',
    // the barge's cell blocks are hollow on this level, a blast door on each (world/arenas/barge.js cells)
    level: { name: 'MISSION — THE GALLOWS', sub: 'The Magistrate\'s prison barge, riding out a storm. Skye is in one of its cells.',
             arena: 60, floor: 0x4a545e, fog: 0x22303c, sky: 0x060a10, layout: 'barge', cells: true, waves: [], hazards: {} },
    start: [0, 10, Math.PI],   // in front of the impounded gunship, looking down the deck at the warden's tower
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'breach', title: 'BREACH BLOCK A', start: [-8, 2, -Math.PI / 2], doors: 0,
        say: { jedi: 'The cell blocks are sealed from inside, a blast door on each. Block A first, on the west side. Set the charge and go in fast.',
               mando: 'Two cell blocks, a blast door on each. Block A first, west side. Set the charge and go in hard.' },
        task: { jedi: 'Stand at the door to set the charge, then clear the block', mando: 'Stand at the door to set the charge, then clear the block' },
        door: 0, stack: BARGE_SPOTS.cells.stack[0], time: 2.6, fuse: 1.1, stun: 1.5,
        guards: { grunt: 2, blaster: 2, lancer: 1 }, spots: BARGE_SPOTS.cells.rooms[0].spots,
        breachLine: 'BREACH', breachSub: 'Into the block.', doneLine: 'BLOCK A CLEAR', doneSub: 'The prisoners are running for the ship. Skye isn\'t with them.' },
      // Block B: they heard Block A go. The alarm's up the moment the door blows, and Skye is at the back
      { kind: 'breach', title: 'BREACH BLOCK B', start: [8, 2, Math.PI / 2], doors: 1,
        say: { jedi: 'Skye is in Block B, across the deck. They heard the first door, so the moment this one goes they will call it in. Get her cell open and clear the block before more come.',
               mando: 'Skye\'s in Block B, across the deck. They heard the first door. When this one blows they\'ll call it in. Get her cell open and clear the block before more come.' },
        task: { jedi: 'Breach Block B, open Skye\'s cell, and clear the block', mando: 'Breach Block B, open Skye\'s cell, and clear the block' },
        door: 1, stack: BARGE_SPOTS.cells.stack[1], time: 2.4, fuse: 1.0, stun: 1.2,
        guards: { grunt: 2, blaster: 1, grenadier: 1, officer: 1 }, spots: BARGE_SPOTS.cells.rooms[1].spots,
        alarm: { time: 15, at: [[22.5, 6.5], [18, -10.5]], group: { grunt: 2, blaster: 1, lancer: 1 }, startLine: 'THE ALARM\'S UP · CLEAR THE BLOCK FAST', line: 'More of the guard, in from the deck hatches.' },
        grab: { at: BARGE_SPOTS.cells.skye, time: 3.5, r: 1.3, status: 'OPEN SKYE\'S CELL', line: 'SKYE IS OUT · CLEAR THE BLOCK' },
        breachLine: 'BREACH', breachSub: 'Find Skye.', doneLine: 'BLOCK B CLEAR', doneSub: 'Skye is running for her ship. The warden is coming down from its tower.' },

      { kind: 'duel', title: 'DEFEAT THE WARDEN', start: [0, 8, Math.PI], doors: 2,   // (both blocks stand open by now, a retry of this one too: there is something to find in Block B afterwards, data/trail.js)
        say: { jedi: 'The warden comes down from its tower with a shock maul, and the storm has the barge rolling. Let it swing. Then punish it.',
               mando: 'The warden. Big, slow, and it hits like a cargo lift, and the deck\'s rolling. Make it miss, then hit it.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        twist: { kind: 'list', at: 8, period: 9, roll: 0.06, slide: 2.2, crates: 4, width: 9,
                 line: { jedi: 'Keep your feet, and watch for loose cargo.', mando: 'Watch the cargo. It\'s coming loose.' } },
        foe: 'brute', name: 'THE WARDEN', kicker: 'THE GALLOWS', hp: 3.2, dmg: 1.15, scale: 1.3, tint: 0x5a6a7a, at: [0, -8],
        rage: 0.45, trickle: { every: 15, cap: 3, group: { grunt: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: { jedi: 'The cells are empty and the warden is down.',
            mando: 'The cells are empty, the warden is down, and Skye is flying again.' },
  },

  // THE MANDALORIAN'S STORY, ACT II: Brakka's last stand at the old holdfast on Thane (world/arenas/holdfast.js)
  holdfast: {
    id: 'holdfast',
    title: 'THE HOLDFAST',
    heroes: ['mando'],
    blurb: 'hold the gate, light the signal cairns, face the houndmaster',
    level: { name: 'MISSION — THE OLD HOLDFAST', sub: 'Brakka is holding a ruined fort in the forest, and the Magistrate\'s hunters have found it.',
             arena: 60, floor: 0x5a7040, fog: 0xa8b49a, sky: 0x5a86b0, layout: 'holdfast', waves: [], hazards: {} },
    start: [0, 2, Math.PI],   // in the courtyard, looking out through the gate at the hunters' camp
    kit: 5,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'hold', title: 'HOLD THE GATE', music: 'battle',
        say: { jedi: 'The hunters are coming up the lane to the gate. Brakka has the wall. The gate is yours.',
               mando: 'Hunters up the lane. Brakka has the wall, you have the gate. Nothing gets into that courtyard.' },
        task: { jedi: 'Hold the gate', mando: 'Hold the gate' },
        at: HOLDFAST_SPOTS.hold, r: 6, time: 60, awayRate: 0.4, overrun: 'RETAKE THE GATE', unguarded: 'GATE UNGUARDED',
        doneLine: 'THE GATE HOLDS', doneSub: 'Now call the ship.',
        pulses: [ { grunt: 3, blaster: 1 }, { grunt: 2, lancer: 1 }, { grunt: 2, blaster: 1, officer: 1 },
                  { grunt: 2, sniper: 1, blaster: 1 }, { grunt: 2, brute: 1 }, { grunt: 2, lancer: 1, grenadier: 1 } ],
        every: [8, 12], cap: 8, from: [-Math.PI + 0.45, -0.45], aggro: 8 },

      { kind: 'capture', title: 'LIGHT THE CAIRNS', start: [0, -6, Math.PI],
        say: { jedi: 'Two signal cairns stand out in the clearing. Take them and light them, and the ship can find you.',
               mando: 'The old signal cairns. Take both and light them, and the Cinderwake can find us through the trees.' },
        task: { jedi: 'Take and light both cairns', mando: 'Take and light both cairns' },
        r: 3.6, time: 7, postName: 'CAIRN', doneLine: 'THE CAIRNS ARE LIT', aggro: 8,
        posts: [ { at: HOLDFAST_SPOTS.cairns[0], guards: { grunt: 2, blaster: 1, lancer: 1 } },
                 { at: HOLDFAST_SPOTS.cairns[1], guards: { grunt: 2, blaster: 1, officer: 1 } } ],
        trickle: { every: 13, cap: 7, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.35, -0.35] },

      { kind: 'duel', title: 'DEFEAT THE HOUNDMASTER', start: [0, -6, Math.PI],
        say: { jedi: 'The hunters\' master comes out of the trees. It tracks by scent and strikes from the side. Turn with it.',
               mando: 'The Houndmaster. It runs the Magistrate\'s trackers. It\'s fast and it flanks. Keep it in front of you.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        twist: { kind: 'stalker', first: 9, every: 14, rageEvery: 10, hide: 2.5, tell: [1.6, 1.0], back: 4,
                 line: { jedi: 'Listen for the growl. It comes from behind you.', mando: 'Listen for the growl, then turn round.' } },
        foe: 'lancer', name: 'THE HOUNDMASTER', kicker: 'THE MAGISTRATE\'S HUNTER', hp: 4, dmg: 1.15, scale: 1.12, tint: 0x6a5a3a, at: [0, -16],
        duel: { feint: 0.4, chain: 3, counter: 0.45 },
        rage: 0.5, rageDuel: { chain: 4, delay: 0.3 },
        trickle: { every: 15, cap: 3, group: { grunt: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: { jedi: 'The hunters are broken and the holdfast stands.',
            mando: 'The hunters are broken. The holdfast stands, and so does Brakka.' },
  },

  // A STRIKE TEAM mission: `squad` squadmates form up beside the hero (allies/squad.js, data/allies.js), and `battle`
  // runs the wider war past the walls (fx/battle.js). The squad shoots the troopers; the duellists are yours.
  strike: {
    id: 'strike',
    title: 'SPEARHEAD',
    blurb: 'lead a strike team through the battle lines, and hold until the gunships come',
    // the Grass Sea of Lothal (data/battlemaps.js): up from the landing field, across the ridges, to the outpost's gate
    level: { ...BATTLE_MAPS.grassland.level, name: 'MISSION — THE BATTLE OF THE GRASS SEA',
             sub: 'The Empire holds the grass before its outpost. Break its line and take the gate.' },
    start: GRASSLAND_SPOTS.allyStart,   // the landing field in the north, looking south across the grass
    kit: 8,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 4, battle: true,
    objectives: [
      // THE FRONT MOVES (game/front.js, data/front.js): two rows of soldiers across the whole field, and whoever breaks what holds
      // theirs together sees his own get up and take the ground
      { kind: 'front', map: 'grassland', title: 'BREAK THEIR LINE',
        say: { jedi: 'The army is with you, General, and it has gone as far as it can. Something holds each stretch of their line together: an officer, a gun, a shield. Take it away and your men will do the rest.',
               mando: 'The whole clan\'s out here, and nobody\'s moving. Something\'s holding each piece of their line up: an officer, a gun, a shield. Take it out and we\'ll do the rest.',
               trooper: 'The whole legion is dug in, sir, and nobody can move. Something holds each stretch of their line together: an officer, a gun, a shield. Knock it out and we take the ground.' },
        task: { jedi: 'Break what holds their line together, stretch by stretch', mando: 'Break what holds their line together, stretch by stretch', trooper: 'Break what holds their line together, stretch by stretch' },
        doneLine: 'THEIR LINE BREAKS', doneSub: 'Their gate is standing open.' },

      { kind: 'hold', title: 'HOLD THE GATE', music: 'battle',
        say: { jedi: 'Their gate is open and the whole outpost is coming out of it. Hold it. The gunships are on their way. If a blade comes for you, meet it. The squad will hold the gate.',
               mando: 'The gate\'s ours if we can keep it. Gunships are on the way. Your clan will hold it when you have to go hunting.' },
        task: { jedi: 'Take the gate and hold it', mando: 'Take the gate and hold it' },
        twist: { kind: 'standard', first: 14, every: 16, at: [0, -15], r: 7, ward: 0.5, guards: { phalanx: 1, grunt: 1 },
                 line: { jedi: 'Troopers near it fight twice as hard. Cut the bearer down.', mando: 'The ones near it won\'t go down easy. Take it out.' } },
        at: GRASSLAND_SPOTS.points.gate, r: 7, time: 45, awayRate: 0.25, squadRate: 0.6, overrun: 'RETAKE THE GATE', unguarded: 'GATE UNGUARDED',
        pulses: [ { grunt: 3, blaster: 2 }, { grunt: 2, blaster: 2, officer: 1 }, { grunt: 3, blaster: 1, phalanx: 1 },
                  { grunt: 2, blaster: 2, grenadier: 1 }, { grunt: 2, blaster: 1, acolyte: 1 }, { grunt: 3, blaster: 2, flyer: 1 } ],
        every: [8, 11], cap: 11, from: [-Math.PI + 0.35, -0.35], aggro: 9,
        doneLine: 'THE GATE IS OURS', doneSub: 'Now they are all coming at once.' },

      // LAST STAND (game/endings.js `after: 'relief'`): everything he has left, at once, until the gunships come over
      { kind: 'hold', title: 'LAST STAND', music: 'battle', start: [0, -38, 0],
        say: { jedi: 'Their commander is throwing in everything he has left, and he is coming with it. The gunships are close. Stand on the rise with your men, and do not give it up.',
               mando: 'He\'s sending everything he\'s got left, and he\'s coming with it. Gunships are close. Get up on the rise. Don\'t move off it.' },
        task: { jedi: 'Hold the rise until the gunships arrive', mando: 'Hold the rise until the gunships arrive' },
        at: [-2, -30], r: 7.5, time: 55, awayRate: 0.25, squadRate: 0.6, holding: 'GUNSHIPS IN', overrun: 'RETAKE THE RISE', unguarded: 'RISE UNGUARDED',
        climb: 0.5, pulses: [ { grunt: 4, blaster: 2 }, { grunt: 3, blaster: 2, lancer: 1 }, { grunt: 3, blaster: 2, officer: 1, flyer: 1 },
                  { grunt: 3, phalanx: 1, grenadier: 1, blaster: 1 }, { grunt: 4, blaster: 2, flyer: 2 }, { grunt: 4, blaster: 2, officer: 1 } ],
        every: [6, 9], cap: 14, from: [-Math.PI + 0.35, -0.35], aggro: 9,
        boss: { ...GATE_WARDEN, frac: 0.45, from: [0, -46], kicker: 'HIS LAST THROW', hp: 3, passing: true },   // (you needn't finish the warden: the gunships will)
        after: 'relief', relief: { runs: RELIEF_RUNS },
        doneLine: 'THE GUNSHIPS ARE HERE', doneSub: 'Get your heads down.' },
    ],
    done: { jedi: 'The line is broken and the Grass Sea is ours. Your men fought well, General. So did you.',
            mando: 'The ground is ours. The clan stands. This is the Way.' },
  },

  pursuit: {
    id: 'pursuit',
    title: 'THE LONG CHASE',
    blurb: 'run the quarry down before it reaches its ship',
    level: { name: 'MISSION — THE SPACEPORT AT KHEL DAR', sub: 'It knows where the refuge went. Do not let it reach its ship.',
             arena: 56, arenaZ: 320, floor: 0xb49470, fog: 0xd8a878, sky: 0x3a5c92, layout: 'pursuit', waves: [], hazards: {} },
    start: PURSUIT_SPOTS.start,   // the south end of the town, the quarry already running up the market street
    route: PURSUIT_SPOTS.legs,     // the quarry's line through the town, one polyline per pursuit leg
    kit: 8,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    // who you are chasing (built from an enemy type, like the refuge's duel)
    quarry: { jedi: { foe: 'acolyte', name: 'THE SEVENTH BLADE', kicker: 'INQUISITOR', tint: 0xa01a22, scale: 1.08 },
              mando: { foe: 'duelist', name: 'VX-7', kicker: 'BOUNTY · ASSASSIN DROID', tint: 0x4a5a6a, scale: 1.06 } },
    objectives: [
      { kind: 'pursuit', leg: 0,
        title: { jedi: 'CHASE THE INQUISITOR', mando: 'CHASE THE BOUNTY' },
        say: { jedi: 'The Inquisitor carries the refuge\'s new coordinates. Keep it in sight. Over the stalls, not around them, and take the roofline lane off the cross if you can climb it.',
               mando: 'The droid has the foundlings\' trail in its memory core. Run it down. Use the jetpack, use the walls. The roofline lane off the cross cuts its corner.' },
        task: { jedi: 'Keep the Inquisitor in sight', mando: 'Keep the bounty in sight' },
        sight: 42, lost: 6, shove: 3.0,
        pace: [[-6, 12.6], [5, 12.2], [10, 11.4], [16, 10], [24, 8.6], [36, 6.8]],
        shortcuts: PURSUIT_SPOTS.shortcuts[0],
        standoff: [ { at: [0, -100], spots: [[-10, -104], [10, -104], [-9, -96], [9, -96]], group: { grunt: 2, lancer: 1, blaster: 1 } },
                    { at: [6, 6], spots: [[-6, 0], [14, 14], [-10, 14], [2, 22]], group: { grunt: 2, officer: 1, blaster: 1 } } ],
        // it throws the street back at you (game/twists/throws.js)
        twist: { kind: 'throws', name: { jedi: 'IT THROWS THE STREET AT YOU', mando: 'ITS CRATES ARE RIGGED' }, charge: { jedi: false, mando: true, trooper: true }, dmg: 15, speed: 17,
                 line: { jedi: 'Dodge what it throws, or cut it late to send it back.',
                         mando: 'Dodge them, or shoot them early to blow them up on it.' } } },

      { kind: 'pursuit', leg: 1, start: PURSUIT_SPOTS.checkpoint,
        title: { jedi: 'CHASE THE INQUISITOR', mando: 'CHASE THE BOUNTY' },
        say: { jedi: 'It is making for the docks. The causeway is faster, if you can clear the gaps, and the stacks west of the hangars cut straight to the bay.',
               mando: 'It\'s heading for the docking bay. Take the causeway. Don\'t lose it in the hangars.' },
        task: { jedi: 'Keep the Inquisitor in sight', mando: 'Keep the bounty in sight' },
        sight: 42, lost: 6, shove: 3.0,
        pace: [[-6, 12.6], [5, 12.2], [10, 11.4], [16, 10], [24, 8.6], [36, 6.8]],
        shortcuts: PURSUIT_SPOTS.shortcuts[1],
        standoff: [ { at: [4, 83], spots: [[-8, 92], [0, 92], [8, 75], [-2, 75]], group: { grunt: 2, lancer: 1, grenadier: 1, blaster: 1 } } ],
        twist: { kind: 'throws', name: { jedi: 'IT THROWS THE STREET AT YOU', mando: 'ITS CRATES ARE RIGGED' }, charge: { jedi: false, mando: true, trooper: true }, dmg: 15, speed: 17,
                 line: { jedi: 'Dodge what it throws, or cut it late to send it back.',
                         mando: 'Dodge them, or shoot them early to blow them up on it.' } } },

      { kind: 'duel', quarry: true, title: { jedi: 'DEFEAT THE INQUISITOR', mando: 'BRING IN THE BOUNTY' },
        say: { jedi: 'Its ship is clamped down. Nowhere left to run. Read the blade, not the mask.',
               mando: 'Docking clamps are locked. It has to come through you. Watch the staff, and break its guard.' },
        task: { jedi: 'Win the duel', mando: 'Win the duel' },
        // the act III rematch: tougher than the refuge's, but every clash on the run carries into it (and it can't
        // come in with less than 60% of this, game/mission.js)
        hp: 5.3, dmg: 1.25,   // (BALANCE: was 5.5 / 1.3, feint 0.45, rage feint 0.55: a step up from the Warden, not a wall)
        duel: { block: 0.78, posture: 170, feint: 0.42, chain: 3, counter: 0.6 },
        rage: 0.5, rageDuel: { feint: 0.52, delay: 0.35, chain: 3, thrust: 0.3 },
        hero: { mando: { hp: 6.5, dmg: 1.3, duel: { block: 0.72, posture: 160, feint: 0.35, chain: 2, counter: 0.55 },
                         rageDuel: { feint: 0.55, delay: 0.35, chain: 3, thrust: 0.3 } } } },
    ],
    done: { jedi: 'The coordinates die with it. The younglings stay hidden. Well run, and well fought.',
            mando: 'The trail is wiped and the bounty is claimed. The foundlings stay hidden. This is the Way.' },
  },

  // ---- on the battle maps (data/battlemaps.js): a map's level, renamed for the mission, and its SPOTS ----

  // HOTH: a trench defence with the full strike team. Hold the forward line, blow the walker that's shelling it,
  // fall back to the rear trench while the transports launch, then meet what comes over the berm.
  icefront: {
    id: 'icefront',
    title: 'THE TRENCH LINE',
    blurb: 'hold two trench lines and bring down a walker',
    level: { ...BATTLE_MAPS.icefront.level, name: 'MISSION — THE ICE FRONT ON HOTH',
             sub: { jedi: 'The shield generator must stand until the last transport is away.',
                    mando: 'The clan\'s ships are still in the ice hangar. Buy them the time to launch.',
                    trooper: 'The transports carry the enclave\'s children off the ice. Hold until the last one is away.' } },
    start: ICEFRONT_SPOTS.allyStart,
    kit: 5,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 4, battle: true,
    objectives: [
      // A FRONT THAT MOVES (game/front.js, data/front.js FRONTS.icefront): the trench is manned from end to end, and they come at it
      { kind: 'front', map: 'icefront', title: 'HOLD THE FORWARD TRENCH', music: 'battle',
        say: { jedi: 'Here they come, General, all along the trench. Your men will hold, but not everywhere at once. Go where they push.',
               mando: 'They\'re coming over the snow, all along the trench. The clan holds the line. You go where it bends.',
               trooper: 'Here they come, brother, all along the trench. The company holds the line. We go where it bends.' },
        task: { jedi: 'Hold the trench: be where they push, or bring down who sends them', mando: 'Hold the trench: be where they push, or drop who sends them', trooper: 'Hold the trench: be where they push, or drop who sends them' },
        doneLine: 'THE FIRST WAVE BREAKS', doneSub: 'But the walker is still firing.' },

      // THE WALKER TAKEDOWN (game/walker.js): a real one, striding in from the Imperial line to shell the trench
      { kind: 'walker', title: 'BRING DOWN THE WALKER', start: [0, 18, Math.PI], music: 'battle', doneLine: 'THE WALKER FALLS', doneSub: 'Its guns go quiet.',
        say: { jedi: 'That walker is coming for the trench. Hook a cable on one leg, run it round, and carry it to the next. Tie three of them together. When it goes down, set a charge on its neck.',
               mando: 'That walker will level the trench. Hook a cable on one leg, fly it round, and take it on to the next. Tie three of them together. When it drops, put a charge on its neck. This is the Way.',
               trooper: 'Walker inbound, brother. Hook a tow cable on one leg, run it round, and carry it to the next. Tie three together, brothers on the winch line. Trip it, then a charge on its neck.' },
        task: all('Tie three of its legs together with the cable, then set the charge on its neck'),
        path: [[-25, -64], [-22, -42], [-14, -22], [-6, -2]],
        anchors: [{ leg: 0, style: 'seal' }, { leg: 1, style: 'sky' }, { leg: 3, style: 'line' }],
        drop: { group: { grunt: 2, blaster: 1 } },
        crew: { officer: 1, blaster: 2, grunt: 1 },
        trickle: { every: 15, cap: 8, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      { kind: 'hold', title: 'FALL BACK TO THE REAR TRENCH', music: 'battle', start: [0, 40, Math.PI], men: 1,   // (men: the front's own go back with you, whatever came between)
        say: { jedi: 'The transports are launching. Fall back to the rear trench and hold it until the last one clears the shield.',
               mando: 'The ships are lifting. Back to the rear trench. Nothing reaches the hangar till they\'re gone.',
               trooper: 'The transports are lifting. Fall back to the rear trench and hold it until the last one clears the shield.' },
        task: { jedi: 'Hold the rear trench until the transports are away', mando: 'Hold the rear trench until the ships are away' },
        at: [0, 36], r: 7, time: 45, awayRate: 0.25, squadRate: 0.6, holding: 'TRANSPORTS LAUNCHING',
        overrun: 'CLEAR THE TRENCH', unguarded: 'TRENCH UNGUARDED', doneLine: 'THE LAST TRANSPORT IS AWAY', doneSub: 'Something big is coming through the snow.',
        // the ships you're holding for go out over your head, the ion cannon ahead of each (game/twists/transports.js)
        twist: { kind: 'transports', marks: [0.1, 0.46, 0.82], teams: [[-15, 19], [16, 18]], clean: 4,
                 first: { jedi: 'THE FIRST TRANSPORT IS AWAY', mando: 'THE FIRST SHIP IS AWAY', trooper: 'THE FIRST TRANSPORT IS AWAY' },
                 line: { jedi: 'The ion shock holds them for a moment. Use it.',
                         mando: 'The ion shock locks them up for a breath. Use it.',
                         trooper: 'The ion shock locks them up. That is our moment, brother.' },
                 ship: { jedi: [0xb8bec8, 0xc8402a], mando: [0x8a8f86, 0xd9a43a], trooper: [0xc8ccd0, 0x2f7fd6] } },
        pulses: [ { grunt: 3, blaster: 2, flyer: 1 }, { grunt: 2, lancer: 1, blaster: 1 }, { grunt: 2, blaster: 2, officer: 1 },
                  { grunt: 2, bomber: 2 }, { grunt: 2, blaster: 1, phalanx: 1, grenadier: 1 }, { grunt: 3, blaster: 1, sniper: 1 } ],
        every: [7, 10], cap: 10, from: [-Math.PI + 0.4, -0.4], aggro: 9 },

      { kind: 'duel', title: 'STOP THE AVALANCHE', start: [0, 34, Math.PI],
        say: { jedi: 'Their siege trooper walks through blaster fire like snow. Your men will hold off the rest. Don\'t trade blows with it: read the swing, then punish it.',
               mando: 'A siege trooper, built like a walker. Rifles won\'t stop it. Keep moving, hit it when it overcommits.' },
        task: { jedi: 'Win the duel while the squad holds', mando: 'Win the duel while the clan holds', trooper: 'Win the duel while the band holds' },
        foe: 'brute', name: 'THE AVALANCHE', hp: 3.2, dmg: 1.1, scale: 1.3, tint: 0xc8d4e0, at: [0, 22],
        rage: 0.45, trickle: { every: 13, cap: 4, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: { jedi: 'The transports are clear and the line held. The generator can fall now. It bought what it had to.',
            mando: 'The ships are away and the clan stands. This is the Way.',
            trooper: 'The transports are clear and the line held. Every child is off the ice.' },
  },

  // JAKKU: a raid with no squad. Pull the cores out of the wrecks before the salvage crews do, walk the crawler with
  // them aboard back across the yard (the storm comes in halfway), and settle it with the hunter who tracked you there.
  graveyard: {
    id: 'graveyard',
    title: 'SALVAGE RIGHTS',
    blurb: 'raid the wrecks for their cores, walk the crawler home through the storm, and get off the sand',
    level: { ...BATTLE_MAPS.graveyard.level, name: 'MISSION — THE STARSHIP GRAVEYARD OF JAKKU',
             sub: { jedi: 'The cores in these wrecks remember where his ships have been.',
                    mando: 'The cores in these wrecks remember where the beskar went. The Empire wants them first.' } },
    start: GRAVEYARD_SPOTS.allyStart,
    clear: [[-12.5, 16.6, 9.5, 16.6, 9.5]],   // (the scrap laid out there is only to be read from the air: data/trail.js jakku. world/routes.js)
    kit: 6,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    // the salvage crawler the cores ride home on (game/mission.js buildCrawler)
    escort: all({ vehicle: 'crawler', name: 'THE CRAWLER', kicker: 'HAULING THE CORES', color: 0x9a7a4e, eye: 0xffa040, scale: 1.05, hp: 380 }),
    objectives: [
      { kind: 'sabotage', title: 'SALVAGE THE CORES', consoleName: 'CORE', doneLine: 'EVERY CORE RECOVERED', doneSub: 'They know you have them.',
        say: { jedi: 'Four wrecks still hold their navigation cores, and they remember where Vexis\'s ships go. Pull each one before the salvage crews burn them. Mind the snipers on the hulls.',
               mando: 'Four cores, four wrecks, and every one remembers where the Magistrate\'s beskar goes. Pull them before his crews do. Snipers on the high plates: take the high ground or stay low.' },
        task: { jedi: 'Stand at each wreck to pull its core', mando: 'Stand at each wreck to pull its core' },
        consoles: [ { at: GRAVEYARD_SPOTS.points.engine, guards: { grunt: 2, blaster: 2 } },   // (the first core: no sniper yet)
                    { at: [42, 20], guards: { grunt: 2, lancer: 1, blaster: 1 } },
                    { at: [-10, -31], guards: { grunt: 1, grenadier: 1, blaster: 1, officer: 1 },
                      found: { jedi: ['THE CAPTAIN\'S HOLOCRON', 'The Republic cruiser kept more than its route.'], mando: null } },
                    { at: [26, -54], guards: { phalanx: 1, grunt: 2, sniper: 1 } } ],
        time: 4, r: 2.4, hitLoss: 0.6,
        trickle: { every: 18, cap: 5, group: { grunt: 1, blaster: 1, flyer: 1 } } },

      // the crawler: the cores are loaded on it, and it has to cross the yard to the freighter. Halfway, the storm comes in
      { kind: 'escort', title: 'GET THE CRAWLER HOME', start: [3, -40, 0],
        say: { jedi: 'The cores are loaded on the crawler. It is slow, and it will not drive into fire. Walk it back across the yard to the freighter, and keep the salvage crews off it.',
               mando: 'Cores are on the crawler. Slow, and it won\'t drive into fire. Walk it back to the freighter and keep the crews off it.' },
        task: { jedi: 'Stay with the crawler and keep foes off it', mando: 'Stay with the crawler and keep foes off it' },
        path: [[0, -46], [1.5, -42], [1.5, -37], [1.2, -28], [1.2, -11], [-10, 2]],   // (a crawler's width clear of the scrap either side)
        speed: 2.4, leash: 15, threat: 6, dps: 4, regen: 2, aggro: 7,
        ambush: [ { at: [0, -34], group: { grunt: 2, blaster: 2 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [0, -16], group: { grunt: 2, sniper: 1, grenadier: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] },
                  { at: [-6, -3], group: { grunt: 2, lancer: 1, blaster: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 16, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },
      { kind: 'escort', title: 'GET THE CRAWLER HOME', start: [-6, 4, 0],
        say: { jedi: 'A storm off the dunes. You will not see them until they are close, and neither will it. Stay right by the crawler.',
               mando: 'Storm\'s coming in. You won\'t see them till they\'re on it. Stay right on the crawler.' },
        task: { jedi: 'Get the crawler to the freighter through the storm', mando: 'Get the crawler to the freighter through the storm' },
        twist: { kind: 'sandstorm', at: 3, ramp: 8, near: 3, far: 22,
                 line: { jedi: 'Stay by the crawler. They will come out of it close.',
                         mando: 'Stay on the crawler. They\'ll come out of it close.' } },
        path: [[-10, 2], [-6.2, 5], [-4.5, 9], [-3, 13], [-1.7, 20], [-1.7, 28], [0, 36], [4, 44]],
        speed: 2.3, leash: 12, threat: 6, dps: 4.5, regen: 2, aggro: 7,
        ambush: [ { at: [-4, 12], group: { grunt: 2, bomber: 1, blaster: 1 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [0, 26], group: { grunt: 2, officer: 1, flyer: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] },
                  { at: [1, 38], group: { grunt: 1, duelist: 1, blaster: 2 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 13, cap: 8, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      // EXTRACT (game/endings.js): they cut the last core off the crawler in the storm. Out for it, and back to the ship
      { kind: 'extract', title: 'TAKE THE LAST CORE BACK', start: [0, 34, Math.PI],
        say: { jedi: 'We are a core short. They cut it off the crawler in the storm, and they have it out by the scrap wall. Take it back. The freighter will lift, and come down for you at the camp.',
               mando: 'One core short. They cut it loose in the storm. It\'s out by the scrap wall. Take it back. The freighter comes down for you at the camp.' },
        task: { jedi: 'Take the core back, then get to the landing zone', mando: 'Take the core back, then get to the landing zone' },
        prize: { kind: 'core', at: [2, -18] }, guards: { grunt: 2, blaster: 2, officer: 1 }, takeStatus: 'TAKE THE CORE',
        takenLine: 'YOU HAVE THE CORE', takenSub: { jedi: 'Every crew in the yard saw you take it. Back to the camp.', mando: 'Every crew in the yard saw that. Back to the camp.' },
        pickup: { at: [0, 42], yaw: 0, hang: [6, 27, 56], look: { hull: 0xa88a5a, dark: 0x4a4038, stripe: 0xc0522a } }, time: 42,
        trickle: { every: 13, cap: 6, group: { grunt: 1, blaster: 1 } },
        pulses: [ { grunt: 3, blaster: 1 }, { grunt: 2, blaster: 1, bomber: 1 }, { grunt: 2, lancer: 1, blaster: 1 }, { grunt: 2, officer: 1, flyer: 2 }, { grunt: 3, grenadier: 1, blaster: 1 }, { grunt: 3, sniper: 1, blaster: 1 } ],
        cap: [7, 13], from: [-Math.PI + 0.3, -0.3],
        hunter: { when: 13, foe: 'duelist', name: 'THE SALVAGE MASTER', kicker: 'IT WANTS THE CORE BACK', hp: 2.8, dmg: 1.1, scale: 1.09, tint: 0x9a6a3a, at: [2, -6],
                  line: { jedi: 'Everything on Jakku belongs to someone. Today it belongs to Vexis.', mando: 'Fine plates. I\'ll strip them off you myself.' },
                  duel: { block: 0.6, posture: 130, feint: 0.35, chain: 2, counter: 0.45 } },
        doneLine: 'EVERY CORE ABOARD', doneSub: 'Let them have the sand.' },
    ],
    done: { jedi: 'The cores are aboard, and a holocron with them. Every route they remember ends on Mustafar.',
            mando: 'The cores are aboard. Every route ends at the Magistrate\'s forge on Mustafar. This is the Way.' },
  },

  // LOTHAL: an escort, on the far side of the Grass Sea from SPEARHEAD's push. The slicer droid has what it came for
  // inside the outpost; walk it out up the east flank to the landing field, hold the pad until the shuttle is down,
  // then face the shield captain who followed you out.
  grassland: {
    id: 'grassland',
    title: 'THE EXTRACTION',
    blurb: 'walk a slicer droid out under fire, hold the landing pad, and bring down the walker they send at it',
    level: { ...BATTLE_MAPS.grassland.level, name: 'MISSION — THE EAST FLANK OF LOTHAL',
             sub: { jedi: 'The droid carries the outpost\'s prison codes. Get it to the shuttle.',
                    mando: 'The droid carries the outpost\'s cell codes. Get it to the ship.' } },
    start: [52, -42, 0],   // outside the outpost's east wall, just behind the droid, looking north up the flank
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2,
    // who you walk across the field (built like a squadmate: allies/squad.js looks, enemies/mesh.js MODELS)
    escort: { jedi: { model: 'b1', name: 'RX-4', kicker: 'SLICER DROID', color: 0x7f93ae, eye: 0x5ad2ff, scale: 0.9, hp: 320 },
              mando: { model: 'b1', name: 'SCRAP', kicker: 'SLICER DROID', color: 0x9a7a4e, eye: 0xffa040, scale: 0.9, hp: 320 } },
    objectives: [
      { kind: 'escort', title: { jedi: 'ESCORT RX-4', mando: 'ESCORT SCRAP' },
        say: { jedi: 'RX-4 carries the outpost\'s cell codes: no droid, no breakout. It will not walk into blaster fire on its own. Stay close and keep the troops off it. Clear them and it walks on.',
               mando: 'Scrap has the cell codes. No droid, no breakout. It won\'t move if you\'re not with it, and it won\'t move under fire. Keep them off it.' },
        task: { jedi: 'Stay near the droid and keep foes off it', mando: 'Stay near the droid and keep foes off it' },
        twist: { kind: 'minefield', mines: [[54, -31], [46, -28], [53.2, -22], [45.5, -17], [52.8, -13], [44.5, -11], [53.5, -6], [46, -3], [51.8, 1.5]], see: 7, trip: 1.4, r: 3, dmg: 22, foeDmg: 80,
                 line: { jedi: 'Stay on RX-4\'s track, and lure them over the marks.', mando: 'Stay on Scrap\'s track. Let them charge over the marks.' } },
        path: [[51, -36], [49, -24], [49, -10], [49, 4]],
        speed: 2.6, leash: 15, threat: 6, dps: 4, regen: 3, aggro: 7,
        ambush: [ { at: [49, -30], group: { grunt: 2, blaster: 2 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [49, -16], group: { grunt: 2, lancer: 1, grenadier: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] },
                  { at: [49, -2], group: { grunt: 2, blaster: 1, officer: 1, flyer: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 16, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      { kind: 'escort', title: { jedi: 'ESCORT RX-4', mando: 'ESCORT SCRAP' }, start: [52, 0, 0],
        say: { jedi: 'Up the flank to the landing field. They will throw shields in front of it: break them, or go around.',
               mando: 'Last stretch to the landing field. Shield troopers ahead. Break them or flank them.' },
        task: { jedi: 'Get the droid to the landing field', mando: 'Get the droid to the landing field' },
        path: [[49, 4], [49, 20], [48, 31], [34, 36], [34, 44], [14, 50]],
        speed: 2.4, leash: 15, threat: 6, dps: 4.5, regen: 3, aggro: 7,
        ambush: [ { at: [49, 12], group: { grunt: 2, phalanx: 1, blaster: 1 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [48, 30], group: { grunt: 2, sniper: 1, grenadier: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] },
                  { at: [34, 42], group: { grunt: 2, bomber: 1, blaster: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 15, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      { kind: 'hold', title: 'HOLD THE LANDING PAD', music: 'defend', start: [10, 46, Math.PI],
        say: { jedi: 'The shuttle is inbound to fly the codes to the breakout team. Hold the pad until it is down. They will come over the sandbags.',
               mando: 'Ship\'s inbound for the codes. Hold the pad till it lands. They\'re coming over the sandbags.' },
        task: { jedi: 'Hold the landing pad until the shuttle lands', mando: 'Hold the landing pad until the ship lands' },
        at: [8, 52], r: 7, time: 45, awayRate: 0.35, squadRate: 0.55, holding: 'SHUTTLE INBOUND',
        overrun: 'CLEAR THE PAD', unguarded: 'PAD UNGUARDED', doneLine: 'THE SHUTTLE IS DOWN', doneSub: 'The ground is shaking.',
        // the outpost's rider comes for the pad in person, partway through
        boss: { frac: 0.6, foe: 'lancer', name: 'THE OUTRIDER', kicker: 'IT WANTS THE DROID', hp: 2.6, dmg: 1.1, scale: 1.15, tint: 0x6a7a3a, from: [6, 34],
                line: { jedi: 'This pad is closed, Jedi.', mando: 'Nothing lands on my pad.' }, duel: { feint: 0.35, chain: 2, counter: 0.45 } },
        pulses: [ { grunt: 2, blaster: 2 }, { grunt: 2, officer: 1, blaster: 1 }, { grunt: 2, lancer: 1, grenadier: 1 },
                  { grunt: 2, flyer: 1, blaster: 1 }, { grunt: 2, phalanx: 1, sniper: 1 } ],
        every: [8, 12], cap: 9, from: [-Math.PI + 0.3, -0.3], aggro: 8 },

      // BRING IT DOWN (game/walker.js): they send a walker at the shuttle, and it can't lift with those guns on it
      { kind: 'walker', title: 'BRING DOWN THE WALKER', start: [8, 46, Math.PI], music: 'battle', doneLine: 'THE WALKER FALLS', doneSub: 'The shuttle is clear to lift.',
        say: { jedi: 'A walker, marching on the pad. The shuttle cannot lift with those guns on it. Hook a cable on one leg, run it round, and carry it to the next. Tie three of them together. When it goes down, set a charge on its neck.',
               mando: 'Walker, coming for the pad. The ship can\'t lift under those guns. Cable one leg, take it on to the next, and tie three together. When it drops, put a charge on its neck.',
               trooper: 'Walker inbound on the pad. The shuttle can\'t lift under those guns. Cable one leg, brother, carry it to the next, and tie three together. Then a charge on its neck.' },
        task: all('Tie three of its legs together with the cable, then set the charge on its neck'),
        path: [[30, -30], [26, -8], [18, 12], [12, 32]],
        anchors: [{ leg: 0, style: 'seal' }, { leg: 1, style: 'sky' }, { leg: 3, style: 'line' }],
        fail: ['THE WALKER REACHED THE PAD', 'Back to where it came in.'],
        van: { group: { grunt: 3, blaster: 2 }, spots: [[5, 26], [11, 24], [8, 21], [2, 20], [15, 20]] },
        drop: { group: { grunt: 2, blaster: 1 } }, crew: { officer: 1, blaster: 2, grunt: 1 },
        trickle: { every: 15, cap: 7, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: { jedi: 'The droid is aboard and the codes with it. The prisoners will walk free. Well done.',
            mando: 'The droid is aboard and the codes with it. The cells open tonight. This is the Way.' },
  },
  // THE LOTHAL BREAKOUT: the same field and droid as the Extraction, the other way round. Walk the slicer droid in to
  // the outpost, open its cell blocks, hold the gate while the prisoners run, and meet the captain who held the keys.
  breakout: {
    id: 'breakout',
    title: 'THE LOTHAL BREAKOUT',
    blurb: 'walk a slicer droid into the outpost, open the cells, and get away with the captain\'s list',
    level: { ...BATTLE_MAPS.grassland.level, name: 'MISSION — THE OUTPOST ON LOTHAL',
             sub: { jedi: 'The Acrobat is in a cell behind that wall. The droid has the codes.',
                    mando: 'The ace is in a cell behind that wall. The droid has the codes.' } },
    start: [49, 14, Math.PI],   // up the east flank, behind the droid, looking south at the outpost
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2,
    escort: { jedi: { model: 'b1', name: 'RX-4', kicker: 'SLICER DROID', color: 0x7f93ae, eye: 0x5ad2ff, scale: 0.9, hp: 320 },
              mando: { model: 'b1', name: 'SCRAP', kicker: 'SLICER DROID', color: 0x9a7a4e, eye: 0xffa040, scale: 0.9, hp: 320 } },
    objectives: [
      { kind: 'escort', title: { jedi: 'GET RX-4 TO THE GATE', mando: 'GET SCRAP TO THE GATE' },
        say: { jedi: 'RX-4 carries the outpost\'s cell codes. It will not walk into blaster fire on its own: stay close, clear the troops, and it walks on. The east gate first.',
               mando: 'Scrap has the cell codes. It won\'t move under fire, so keep them off it. East gate.' },
        task: { jedi: 'Stay near the droid and keep foes off it', mando: 'Stay near the droid and keep foes off it' },
        path: [[49, 10], [49, -6], [48, -20], [47, -36], [22, -38], [20, -46]],
        speed: 2.6, leash: 15, threat: 6, dps: 4, regen: 3, aggro: 7,
        ambush: [ { at: [49, -4], group: { grunt: 2, blaster: 2 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [48, -22], group: { grunt: 2, lancer: 1, grenadier: 1, phalanx: 1 }, from: [-Math.PI + 0.4, -0.4] },
                  { at: [30, -37], group: { grunt: 2, blaster: 1, officer: 1, flyer: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 16, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      { kind: 'sabotage', title: 'OPEN THE CELL BLOCKS', consoleName: 'CELL BLOCK', consoleDone: 'OPEN', doneLine: 'THE CELLS ARE OPEN', doneSub: 'The prisoners are running for the gate.', start: [20, -44, Math.PI],
        say: { jedi: 'We are in. Three cell blocks, three door panels. Stand at each while RX-4 feeds it the codes.',
               mando: 'Three cell blocks. Stand at each panel while Scrap feeds it the codes. Don\'t let them pull you off it.' },
        task: { jedi: 'Stand at each cell block\'s panel to open it', mando: 'Stand at each cell block\'s panel to open it' },
        twist: { kind: 'searchlight', beams: [ { from: [-44, 14, -70], c: [-14, -52], a: [18, 7], period: 13, ph: 0 }, { from: [44, 14, -70], c: [16, -56], a: [18, 8], period: 11, ph: 2 } ],
                 r: 3.2, cool: 6, group: { grunt: 2, blaster: 1 },
                 line: { jedi: 'A beam sets the panel back and brings the guard. Stay dark.', mando: 'The beam sets you back and brings the guard. Let it pass.' } },
        consoles: [ { at: [30, -58], guards: { grunt: 2, blaster: 1 } },
                    { at: [-32, -52], guards: { grunt: 2, lancer: 1, blaster: 1 } },
                    { at: [0, -64], guards: { phalanx: 1, grunt: 2, officer: 1 } } ],
        time: 4.5, r: 2.4, hitLoss: 1.2,
        trickle: { every: 15, cap: 6, group: { grunt: 1, blaster: 1 } } },

      { kind: 'hold', title: 'HOLD THE GATE', music: 'defend', start: [0, -42, 0],
        say: { jedi: 'The prisoners are running for the middle gate. Stay with them, between them and the guards, until the last of them is out. The Acrobat is among them.',
               mando: 'They\'re running for the middle gate. Stay on them and keep the guards off till the last one\'s out. The ace is in there somewhere.' },
        task: { jedi: 'Guard the prisoners out through the gate', mando: 'Guard the prisoners out through the gate' },
        at: [0, -40], r: 7, time: 30, awayRate: 0.35, squadRate: 0.55,
        evacuees: { kind: 'prisoner', count: 14, spacing: 1.5, speed: 3.4, ramp: false, verb: 'OUT', name: { jedi: 'PRISONERS', mando: 'PRISONERS' },
                    path: [[6, -51], [5, -45], [1, -40], [0, -30], [-2, -16]] },
        overrun: 'CLEAR THE GATE', unguarded: 'GATE UNGUARDED', doneLine: 'EVERY CELL IS EMPTY', doneSub: 'One thing left to take.',
        pulses: [ { grunt: 2, blaster: 2 }, { grunt: 2, officer: 1, blaster: 1 }, { grunt: 2, lancer: 1, grenadier: 1 },
                  { grunt: 2, flyer: 1, blaster: 1 }, { grunt: 2, phalanx: 1, sniper: 1 } ],
        every: [6, 9], cap: 9, from: [-Math.PI + 0.3, -0.3], aggro: 8 },

      // EXTRACT (game/endings.js): the captain's list of every camp like this one, then out across the grass to the ship
      { kind: 'extract', title: { jedi: 'TAKE THE CAPTAIN\'S LIST', mando: 'TAKE THE CAPTAIN\'S LIST' }, start: [0, -44, Math.PI],
        say: { jedi: 'The captain kept a list: every camp like this one, and who is in it. It is in the west yard. Take it, and get out to the grass. The ship is on its way.',
               mando: 'The captain keeps a list. Every camp, every name. West yard. Grab it and get out on the grass. The ship\'s coming.' },
        task: { jedi: 'Take the list, then get to the landing zone', mando: 'Take the list, then get to the landing zone' },
        prize: { kind: 'list', at: [-33, -57] }, guards: { grunt: 2, blaster: 2, phalanx: 1 }, takeStatus: 'TAKE THE LIST',
        takenLine: 'YOU HAVE THE LIST', takenSub: { jedi: 'Now every soldier in the outpost is looking for you. Out through the gate.', mando: 'Now they\'re all coming. Out through the gate.' },
        pickup: { at: [13, -4], yaw: 0, look: { hull: 0xb8b4a8, dark: 0x4a4e52, stripe: 0xa04a2a } }, time: 46,
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } },
        pulses: [ { grunt: 3, blaster: 1 }, { grunt: 2, blaster: 2 }, { grunt: 2, lancer: 1, grenadier: 1 }, { grunt: 3, officer: 1, blaster: 1 }, { grunt: 2, flyer: 2, blaster: 1 }, { grunt: 3, phalanx: 1, sniper: 1 } ],
        from: [-Math.PI + 0.3, -0.3],
        hunter: { when: 14, foe: 'phalanx', name: 'THE SHIELD CAPTAIN', kicker: 'IT WANTS ITS LIST BACK', hp: 2.6, dmg: 1.1, scale: 1.22, tint: 0x5a6472, at: [2, -44],
                  line: { jedi: 'Those were my prisoners, Jedi. I will have every one of them back.', mando: 'You emptied my cells. I\'ll fill one with you.' },
                  duel: { posture: 120, feint: 0.3, chain: 2, counter: 0.4 } },
        doneLine: 'AWAY WITH THE LIST', doneSub: 'Every camp on it is next.' },
    ],
    done: { jedi: 'The cells are empty and the Acrobat is free. It has not said thank you. It will want to test you instead.',
            mando: 'The cells are empty and the ace is out. It wants a word with whoever came for it. This is the Way.' },
  },
  // THE PENS ON TESSARIL (the Jedi's Act II): the Inquisitors' prison moon, where the children taken off the Ledger's
  // list are held until the ships come. Walk the slicer droid in from the pad, open the three cell blocks, hold the gate
  // while the children run for the ship, then the Warden who keeps them. The breakout's plan on a world of its own.
  pens: {
    id: 'pens',
    title: 'THE PENS ON TESSARIL',
    blurb: 'walk a slicer droid into the prison moon, open the cells, and go back for the last child',
    story: 'campaign', act: 1, order: 4.5,   // (the Missions page: with the Lothal chapter, which the Jedi plays here)
    level: { name: 'MISSION — THE PENS ON TESSARIL', sub: { jedi: 'An Inquisitor prison moon. The children are behind that wall.', mando: 'A prison moon. The kids are behind that wall.' },
             arena: 84, floor: 0x3a3c44, fog: 0x2a3042, sky: 0x05070e, layout: 'pens', waves: [], hazards: {} },
    start: [3, 31, Math.PI],   // on the pad, behind the droid, looking north at the prison
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2,
    escort: { jedi: { model: 'b1', name: 'RX-4', kicker: 'SLICER DROID', color: 0x7f93ae, eye: 0x5ad2ff, scale: 0.9, hp: 320 },
              mando: { model: 'b1', name: 'SCRAP', kicker: 'SLICER DROID', color: 0x9a7a4e, eye: 0xffa040, scale: 0.9, hp: 320 } },
    objectives: [
      { kind: 'escort', title: { jedi: 'GET RX-4 TO THE GATE', mando: 'GET SCRAP TO THE GATE' },
        say: { jedi: 'RX-4 carries the prison\'s cell codes. It will not walk into blaster fire on its own: stay close, clear the guards, and it walks on. Round the rocks to the gate.',
               mando: 'Scrap has the cell codes. It won\'t move under fire, so keep them off it. Round the rocks, then the gate.' },
        task: { jedi: 'Stay near the droid and keep foes off it', mando: 'Stay near the droid and keep foes off it' },
        path: [[0, 27], [-14, 20], [-24, 7], [-18, -4], [0, -6], [0, -16]],
        speed: 2.8, leash: 17, threat: 6, dps: 4, regen: 3, aggro: 7,
        ambush: [ { at: [-14, 19], group: { grunt: 2, blaster: 2 }, from: [Math.PI - 0.5, Math.PI + 0.4] },
                  { at: [-24, 4], group: { grunt: 2, lancer: 1, grenadier: 1, phalanx: 1 }, from: [Math.PI - 0.3, Math.PI + 0.6] },
                  { at: [-9, -6], group: { grunt: 2, blaster: 1, officer: 1, flyer: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 16, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [Math.PI - 0.4, Math.PI + 0.5] },   // (one fewer since the scale pass, so the canyon doesn't clog)

      { kind: 'sabotage', title: 'OPEN THE CELL BLOCKS', consoleName: 'CELL BLOCK', consoleDone: 'OPEN', doneLine: 'THE CELLS ARE OPEN', doneSub: 'The children are coming out.', start: [0, -16, Math.PI],
        say: { jedi: 'We are through the wall. Three cell blocks, three door panels. Stand at each while RX-4 feeds it the codes.',
               mando: 'Three cell blocks. Stand at each panel while Scrap feeds it the codes. Don\'t let them pull you off it.' },
        task: { jedi: 'Stand at each cell block\'s panel to open it', mando: 'Stand at each cell block\'s panel to open it' },
        consoles: [ { at: [-26, -27.2], guards: { grunt: 2, blaster: 1 } },
                    { at: [26, -27.2], guards: { grunt: 2, lancer: 1, blaster: 1 } },
                    { at: [0, -33.2], guards: { phalanx: 1, grunt: 2, officer: 1 } } ],
        time: 4.5, r: 2.4, hitLoss: 1.2,
        trickle: { every: 15, cap: 5, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.3, -0.3] },

      { kind: 'hold', title: 'HOLD THE GATE', music: 'defend', start: [0, -4, 0],
        say: { jedi: 'The children are running for the ship. Stay with them, and keep everything off them until the last one is through the gate.',
               mando: 'The kids are running for the ship. Stay with them and keep them covered till the last one\'s through the gate.' },
        task: { jedi: 'Guard the children out through the gate', mando: 'Guard the children out through the gate' },
        at: [0, -5], r: 8, time: 33, awayRate: 0.35, squadRate: 0.55,
        evacuees: { kind: 'youngling', count: 14, spacing: 1.5, speed: 3.2, ramp: false, verb: 'OUT', name: { jedi: 'CHILDREN', mando: 'CHILDREN' },
                    path: [[0, -32], [0, -20], [0, -6], [-6, 2], [-12, 9]] },   // (out through the gate, toward the ship on the pad)
        overrun: 'CLEAR THE GATE', unguarded: 'GATE UNGUARDED', doneLine: 'THE SHIP IS AWAY WITH THEM', doneSub: 'They are counting heads on board.',
        pulses: [ { grunt: 2, blaster: 2 }, { grunt: 2, officer: 1, blaster: 1 }, { grunt: 2, lancer: 1, grenadier: 1 },
                  { grunt: 2, flyer: 1, blaster: 1 }, { grunt: 2, phalanx: 1, sniper: 1 } ],
        every: [6, 9], cap: 9, from: [Math.PI * 0.75, Math.PI * 1.15], aggro: 8 },

      // EXTRACT (game/endings.js): one of them never came out. Back in for her, and out to the ship with the prison behind you
      { kind: 'extract', clear: true, title: { jedi: 'BRING THE LAST CHILD OUT', mando: 'BRING THE LAST CHILD OUT' }, start: [0, -4, Math.PI],   // (clear: the trial after it is on this same ground)
        say: { jedi: 'We are one short. A little girl, still hiding at the back of the last block. The ship had to lift with the others and is coming round again. Bring her out to it.',
               mando: 'We\'re one short. A girl, still in the back block. The ship\'s up with the rest and coming round. Go back for her.' },
        task: { jedi: 'Find the last child, and get her to the ship', mando: 'Find the last kid, and get her to the ship' },
        prize: { kind: 'child', at: [0, -30.5], seed: 2, name: 'pell' }, guards: { grunt: 2, blaster: 1 }, takeStatus: 'REACH THE CHILD',
        takenLine: 'SHE\'S WITH YOU', takenSub: { jedi: 'She will not let go of your robe. Get her to the pad.', mando: 'She\'s got hold of your cape. Get her to the pad.' },
        pickup: { at: [0, 34], yaw: 0, look: { hull: 0xb8bcc4, dark: 0x3a404c, stripe: 0x5ad2ff } }, time: 38,
        trickle: { every: 14, cap: 5, group: { grunt: 1, blaster: 1 } },
        pulses: [ { grunt: 3, blaster: 1 }, { grunt: 2, blaster: 2 }, { grunt: 2, lancer: 1, blaster: 1 }, { grunt: 3, officer: 1, blaster: 1 }, { grunt: 2, flyer: 2 }, { grunt: 3, phalanx: 1, blaster: 1 } ],
        from: [Math.PI * 0.75, Math.PI * 1.15],
        // the jailer comes after its list in person. It doesn't have to fall: it has to be left behind
        hunter: { when: 13, foe: 'acolyte', form: 'djemso', name: 'THE WARDEN', kicker: 'IT WANTS HER BACK', hp: 2.6, dmg: 1.0, scale: 1.06, tint: 0x8a2a30, at: [0, -16],
                  line: { jedi: 'Every one of them is on my list. I will have them back.', mando: 'Those are mine.' },
                  duel: { posture: 130, feint: 0.3, chain: 2, counter: 0.4 } },
        doneLine: 'EVERY LAST ONE', doneSub: 'Nobody is left in the pens.' },
    ],
    done: { jedi: 'The cells on Tessaril are empty, and the ship is full of children. Sera Quill walked out last.',
            mando: 'The cells are empty and the ship is full. This is the Way.' },
  },
  // THE TRIAL OF SERA QUILL (the Jedi's Act II): the trial of the Acrobat, in the yard of the prison moon she was freed from
  'trial-sera': {
    id: 'trial-sera', trial: true, heroes: ['jedi'],
    title: 'TRIAL OF SERA QUILL',
    blurb: 'the master you freed wants to see what you are',
    level: { name: 'TRIAL — THE PENS ON TESSARIL', sub: 'Sera Quill is free, and restless.',
             arena: 84, floor: 0x3a3c44, fog: 0x2a3042, sky: 0x05070e, layout: 'pens', waves: [], hazards: {} },
    start: [0, 6, Math.PI],   // outside the prison wall, in the open ground before the gate
    kit: 5,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'duel', title: 'KEEP UP WITH SERA', music: 'duel',
        say: 'She strikes from the air and is gone before you answer. Catch the landing, then punish her while she breathes.',
        task: 'Win the trial',
        enter: 'Sera drops off the prison wall and lands without a sound.', kicker: 'TRIAL',
        line: 'Too slow. Again.',
        foe: 'acolyte', form: 'ataru', test: true, name: 'SERA QUILL', hp: 3.6, dmg: 1.0, scale: 1.0, tint: 0x3ad28a, at: [0, -5],
        duel: { feint: 0.4, chain: 3, counter: 0.4 },
        rage: 0.5, rageDuel: { chain: 3, delay: 0.3, feint: 0.45 },   // (BALANCE: a master's Ataru already strings long: the rage was chain 4)
        twist: { kind: 'tag', name: 'KEEP UP', line: 'Reach her before the ring closes.' } },
    ],
    done: 'Sera laughs for the first time in a year. She will come.',
  },
  // THE LAST LESSON (the Jedi's prologue): the temple dojo on Jedha, the night before the siege. A practice duel with
  // Ilsa Venn, who will open the temple gate to the Empire before morning. Short, low stakes, and it teaches the duel.
  // Then Vael's three trials.
  'last-lesson': {
    id: 'last-lesson',
    title: 'THE LAST LESSON',
    campaignOnly: true, heroes: ['jedi'], routes: false,
    blurb: 'spar with Ilsa, and three trials from Vael, the night before the siege',
    level: { name: 'PROLOGUE — THE TEMPLE DOJO', sub: 'Jedha. The night before.',
             arena: 60, floor: 0x6a3020, fog: 0x2a1a14, sky: 0x1a0e0a, layout: 'dojo', waves: [], hazards: {} },
    start: [0, 8, Math.PI],
    kit: 1,
    grant: { jedi: [], mando: [] },
    objectives: [
      { kind: 'duel', title: 'SPAR WITH ILSA', music: 'duel',
        say: 'Training blades, first to yield. Ilsa is faster than you and knows it. She likes to wait before the third cut. Turn that one aside, then answer.',
        task: 'Win the sparring match',
        enter: 'Ilsa turns the wooden blade over in her hand.', kicker: 'SPARRING',
        line: 'Guard up. You always drop it when you are tired.',
        foe: 'acolyte', spar: true, form: 'djemso', name: 'ILSA VENN', hp: 2, dmg: 0.45, scale: 1.0, tint: 0x4a7ad2, at: [0, -4],
        duel: { feint: 0.25, chain: 2, counter: 0.3 },
        run: { marks: [1, 0.42], teach: true },   // one, two, and wait for it: her own string, counted out loud (data/ilsa.js)
        // she thinks you're getting comfortable: two training remotes, and she stands back to watch (game/twists/remotes.js)
        twist: { kind: 'remotes', marks: [0.64], line: 'Wood only stops a bolt. Get close, and knock them down.' } },
      // ...and Vael keeps you on the mat: three short trials (game/knighting.js, data/knighting.js)
      { kind: 'trial', trial: 'skill', title: 'THE TRIAL OF SKILL', task: 'Turn the remotes\' bolts back at them' },
      { kind: 'trial', trial: 'weight', title: 'THE TRIAL OF THE FORCE', task: 'Raise the three stones' },
      { kind: 'trial', trial: 'still', title: 'THE TRIAL OF COURAGE', task: 'Put your blade out, and do not move' },
    ],
    done: 'Three trials passed, and one more night as a Padawan.',
  },
  // RETURN TO JEDHA (the Jedi's Act III): the burned temple at night. Under the dais is an old Sith gate, Vexis's own road
  // to Exegol. Take the courtyard from the Inquisitors' garrison, hold the dais while the gate wakes, then face what it shows you.
  'jedha-night': {
    id: 'jedha-night',
    title: 'RETURN TO JEDHA',
    campaignOnly: true, heroes: ['jedi'],
    blurb: 'open the old Sith gate under the burned temple',
    level: { name: 'MISSION — RETURN TO JEDHA', sub: 'The temple, burned and empty. Something under it is awake.',
             arena: 56, floor: 0x3a3440, fog: 0x1a1626, sky: 0x08060e, layout: 'jedhaNight', waves: [], hazards: {} },
    start: [0, 18, Math.PI],   // up the pilgrim steps, looking north at the dais
    kit: 6,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2,
    objectives: [
      // INFILTRATE (game/infiltrate.js): the garrison hasn't seen you. Break the seals before it does
      { kind: 'infiltrate', title: 'BREAK THE SEALS', markName: 'SEAL', markDone: 'BROKEN',
        doneLine: 'THE SEALS ARE BROKEN', quiet: ['THE SEALS ARE BROKEN', 'The garrison never knew you were here.'],
        say: 'The Inquisitors left a garrison walking the courtyard, and three seals on the gate. They have not seen you. Break the seals before they do. The squad waits on the steps.',
        task: 'Break each seal without being seen',
        marks: [ { at: [-15, 4] }, { at: [15, 4] }, { at: [0, -16] } ], time: 3, r: 2.2,
        guards: [ { type: 'blaster', path: [[-20, -2], [-20, 10]] },
                  { type: 'blaster', path: [[20, 10], [20, -2]], pause: 2.2 },
                  { type: 'grunt', path: [[-9, -13], [9, -13]] },
                  { type: 'lancer', at: [0, 9], face: Math.PI, sweep: 1.1, period: 7 } ],
        lights: [ { from: [0, 16, -34], c: [0, -2], a: [16, 9], period: 15, ph: 0.6, r: 3.2 } ],
        alarm: { group: { grunt: 2, blaster: 2, lancer: 1 }, at: [[-16, -22], [16, -22]], line: 'The garrison knows. Break the seals anyway.',
                 trickle: { every: 12, cap: 7, group: { grunt: 1, blaster: 1 } } } },

      { kind: 'hold', title: 'HOLD THE DAIS', music: 'defend', holding: 'THE GATE IS WAKING',
        say: 'The gate is waking. Hold the dais until it opens, and keep off the summit while it burns.',
        task: 'Stay by the dais until the gate opens',
        twist: { kind: 'pulse', at: [0, 0], r0: 4.2, every: [9, 5], spd: [7, 10.5], len: 30, w: 0.75, dmg: 14, foeDmg: 30, first: 5,
                 line: all('Jump each ring as it reaches you.') },
        at: [0, 0], r: 7, time: 40, awayRate: 0.35, squadRate: 0.55,
        overrun: 'CLEAR THE DAIS', unguarded: 'DAIS UNGUARDED', doneLine: 'THE GATE IS OPEN', doneSub: 'Something steps out of it.',
        pulses: [ { grunt: 2, blaster: 2 }, { grunt: 2, lancer: 1, grenadier: 1 }, { grunt: 2, officer: 1, flyer: 1 }, { grunt: 2, phalanx: 1, sniper: 1 } ],
        every: [8, 12], cap: 8, from: [-Math.PI, Math.PI], aggro: 8 },

      { kind: 'duel', title: 'FACE THE ECHO', music: 'duel',
        say: 'The gate shows you something with a blade. It is not real. Its strikes are.',
        task: 'Win the duel',
        enter: 'A shape of violet light steps down from the dais.', kicker: 'THE GATE',
        line: 'You came back to where it started. So did I.',
        foe: 'acolyte', form: 'djemso', name: 'THE ECHO', hp: 4, dmg: 1.15, scale: 1.05, tint: 0x6a4ad2, at: [0, -6],
        duel: { posture: 150, feint: 0.35, chain: 3, counter: 0.45 },
        rage: 0.5, rageDuel: { feint: 0.5, delay: 0.35, chain: 4 },
        trickle: { every: 14, cap: 3, group: { grunt: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: 'The echo is gone. The gate under Jedha stands open, and on the other side of it is Exegol.',
  },
  // VAEL'S CHAINS (the Jedi's Act III, before the throne): the Citadel's amphitheatre on Exegol. Break the chains holding
  // Master Vael, hold the floor while the children Vexis took from the Ember Academy run for the gate, then his Grand
  // Inquisitor. With Ilsa spared she breaks one chain herself ('chains'); without her it is all yours ('chains-alone').
  chains: {
    id: 'chains',
    title: 'VAEL\'S CHAINS',
    campaignOnly: true, heroes: ['jedi'],
    blurb: 'free Master Vael and the children before the throne',
    level: { name: 'MISSION — THE CITADEL ON EXEGOL', sub: 'Vael is chained before the throne. The children are in the stands.',
             arena: 64, floor: 0x3b2f31, fog: 0x401a22, sky: 0x1a080c, layout: 'sith', waves: [], hazards: {} },
    start: [0, 16, Math.PI],   // in at the south gate, looking north at the throne
    kit: 7,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2,
    objectives: [
      { kind: 'sabotage', title: 'BREAK VAEL\'S CHAINS', consoleName: 'CHAIN', consoleDone: 'BROKEN', doneLine: 'VAEL IS FREE', doneSub: 'He can barely stand. He stands anyway.', music: 'battle',
        say: 'Ilsa has the left chain. Break the other two. Stand at each anchor until it gives.',
        task: 'Stand at each chain anchor to break it',
        consoles: [ { at: [16, -24], guards: { grunt: 2, lancer: 1, blaster: 1 } },   // (east of the throne: the map-size pass spread the chains out)
                    { at: [0, -21], guards: { phalanx: 1, grunt: 2, officer: 1 } } ],
        time: 4.5, r: 2.4, hitLoss: 1.2,
        trickle: { every: 14, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.3, -0.3] },

      { kind: 'hold', title: 'GET THE CHILDREN OUT', music: 'defend', start: [0, -4, Math.PI],
        say: 'The children Vexis took from the academy are running for the gate. Stay with them, and keep everything off them until the last one is through.',
        task: 'Guard the children out to the gate',
        twist: { kind: 'vael', path: [[2, -18], [2, -8], [1.5, 0], [1.5, 7]], who: 'MASTER VAEL',
                 line: all('He has a blade again, and the children\'s backs. Stay close.') },
        at: [0, -6], r: 7, time: 29, awayRate: 0.35, squadRate: 0.55,
        evacuees: { kind: 'youngling', count: 14, spacing: 1.5, speed: 3.2, ramp: false, verb: 'OUT', name: { jedi: 'CHILDREN', mando: 'CHILDREN' },
                    path: [[0, -22], [0, -12], [0, -2], [0, 8]] },
        overrun: 'CLEAR THE FLOOR', unguarded: 'FLOOR UNGUARDED', doneLine: 'THE CHILDREN ARE OUT', doneSub: 'Kast\'s troopers have them at the gate.',
        pulses: [ { grunt: 2, blaster: 3 }, { grunt: 3, blaster: 1, lancer: 1, grenadier: 1 }, { grunt: 2, blaster: 2, officer: 1, flyer: 1 }, { grunt: 3, blaster: 1, phalanx: 1, sniper: 1 } ],   // (BALANCE: a trooper or two more in each since Vael walks out with a blade)
        // (the children run up the middle of the floor from the throne: the troops come down off the stands either side)
        every: [6, 10], cap: 11, from: [-0.8, 0.8], lanes: [[-0.8, 0.8], [Math.PI - 0.8, Math.PI + 0.8]], aggro: 8 },

      { kind: 'duel', title: 'DEFEAT THE GRAND INQUISITOR', music: 'duel', start: [0, -4, Math.PI],
        say: 'His Grand Inquisitor. Every hunter who came for the children answered to it. It answers to you now.',
        task: 'Win the duel while the squad holds',
        enter: 'The Grand Inquisitor comes down off the dais, both blades spinning.', kicker: 'THE CITADEL',
        line: 'Every name in that Ledger was mine to collect.',
        foe: 'acolyte', form: 'djemso', name: 'THE GRAND INQUISITOR', hp: 4.3, dmg: 1.12, scale: 1.11, tint: 0x8a1a22, at: [0, -18],   // (BALANCE: was 4.5 / 1.2)
        duel: { posture: 170, feint: 0.35, chain: 3, counter: 0.5 },
        rage: 0.5, rageDuel: { feint: 0.4, delay: 0.3, chain: 3 },   // (BALANCE: was feint 0.5, chain 4, then 0.42: the finale's hardest duel, not its unfairest)
        trickle: { every: 14, cap: 3, group: { grunt: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: 'Vael is free and the children are out. Only Vexis is left.',
  },
  // THE MUSTAFAR FORGE: the forge floor of the second campaign level, broken for good. Charges on its three feeds,
  // hold the lane out while they burn, then the forge's master comes for whoever lit them.
  forge: {
    id: 'forge',
    title: 'THE MUSTAFAR FORGE',
    blurb: 'charge the forge\'s feeds, hold while they burn, and get out before the floor goes',
    level: { ...LEVELS[1], name: 'MISSION — THE MUSTAFAR FORGE', sub: { jedi: 'His war machines are forged here. Break the forge.', mando: 'Our beskar, melted down for his machines. Tear it down.' },
             waves: [], hazards: {} },
    start: [0, 17, Math.PI],   // the north lane, looking down the forge floor at the smelter
    kit: 7,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'sabotage', title: 'CHARGE THE FORGE', consoleName: 'CHARGE', doneLine: 'CHARGES SET', doneSub: 'Now get clear of it.',
        say: { jedi: 'Three feeds carry the ore into the forge: the smelter\'s and the two catwalks\'. Set a charge on each. Mind the channels: the lava rises on a cycle.',
               mando: 'Three feeds into the forge. Charge every one. Keep off the channels when they glow.' },
        task: { jedi: 'Stand at each feed to set a charge', mando: 'Stand at each feed to set a charge' },
        consoles: [ { at: [-13.8, 4.2], guards: { grunt: 2, blaster: 2, duelist: 1 } },
                    { at: [13.8, -4.2], guards: { grunt: 2, lancer: 1, grenadier: 1 } },
                    { at: [0, -5], guards: { phalanx: 1, grunt: 2, officer: 1, bomber: 1 } } ],
        time: 4.5, r: 2.4, hitLoss: 1.2,
        trickle: { every: 14, cap: 7, group: { grunt: 1, blaster: 1, flyer: 1 } } },

      // the charges are on a clock (it runs whether you stand in the zone or not: only a foe in it with you away stops
      // it), and the floor floods with heat from the south as it runs: the hold falls back up the north lane ahead of it
      { kind: 'hold', title: 'HOLD THE WAY OUT', music: 'battle', start: [0, -4, Math.PI],
        say: { jedi: 'The charges are on a clock. Keep the guard off them, and fall back up the lane to the ships as the heat comes.',
               mando: 'Charges are lit. Hold the lane till they go. Nobody gets near them.' },
        task: { jedi: 'Hold each stand, and fall back ahead of the heat', mando: 'Hold each stand, and fall back ahead of the heat' },
        at: [0, 14], r: 6, time: 40, awayRate: 1, holding: 'CHARGES ON THE CLOCK',
        overrun: 'THEY\'RE AT THE CHARGES', unguarded: 'CHARGES ON THE CLOCK', doneLine: 'THE CHARGES BLOW', doneSub: 'Every mould on Mustafar is slag.',
        twist: { kind: 'heat', zones: [[0, -10], [0, 6.5], [0, 14]], steps: [0.3, 0.65], fronts: [-40, -17, -0.5, 7.5], dps: 14, foeDps: 8,
                 line: { jedi: 'Fall back with the line. It burns anything it catches.',
                         mando: 'Fall back with the line. Don\'t get caught behind it.' } },
        pulses: [ { grunt: 2, blaster: 2 }, { grunt: 2, brute: 1 }, { grunt: 2, sniper: 1, blaster: 1 },
                  { grunt: 2, lancer: 1, bomber: 1 }, { grunt: 2, duelist: 1, officer: 1 } ],
        every: [8, 12], cap: 9, from: [-Math.PI + 0.3, -0.3], aggro: 8 },

      // ESCAPE (game/endings.js): the forge goes, from the north down. Its log in hand, run for the ship at the far corner
      { ...FORGE_RUN, title: 'TAKE THE LOG AND RUN', twist: { kind: 'flood', look: 'lava', line: { jedi: 'The ship is at the south corner. Run.', mando: 'Ship\'s at the south corner. Move.', trooper: 'Ship\'s at the south corner, brother. Run.' } },
        say: { jedi: 'The forge keeps a log of every machine it made, and where it was sent. It is by the north wall. Take it and run. The charges have opened the ground, and it will not stop at the channels.',
               mando: 'There\'s a log of every plate they poured, by the north wall. Take it and run. The charges cracked the floor open.',
               trooper: 'There\'s a shipping log by the north wall, brother. Take it and run. The charges have cracked the floor open.' },
        task: all('Take the log, then get to the ship before the floor goes'), prize: { kind: 'list', at: FORGE_RUN.take }, takeStatus: 'TAKE THE LOG', doneLine: 'THE FORGE IS GONE', doneSub: 'And everything in it.' },
    ],
    done: { jedi: 'The forge is ash. But it fell too easily, and the log is empty. This was never his army.',
            mando: 'The forge is ash, and the log is blank. This was bait.' },
  },
  // THE NIGHT OF THE ORDER: the ARC trooper's prologue, eight years before the campaign. A jungle firebase at
  // night; the order has come, the company has turned, and the trooper and two brothers who refused it get their
  // wounded General out. Campaign only (the trooper's first chapter, data/campaign.js); one voice for every hero, so a
  // co-op partner of any kind hears the same story. The foes wear the turned company's armour (`foeLook`).
  order66: {
    id: 'order66',
    title: 'THE NIGHT OF THE ORDER',
    campaignOnly: true,
    blurb: 'get the General out when the company turns',
    level: { name: 'MISSION — THE NIGHT OF THE ORDER', sub: all('Eight years ago. Ten minutes before midnight.'),
             also: DROIDS, arena: 84, floor: 0x34442a, fog: 0x18302a, sky: 0x070c18, layout: 'jungle', waves: [], hazards: {} },
    start: [31, 6, -2.6],   // the edge of the trees, where the two of you come off watch
    kit: 2,
    grant: all([]),
    squad: 2, squadCap: 2,       // VANT and BRISK: the two who refused it with you (and no more: the trooper's run tops up to its own size)
    foeLook: TURNED,
    escort: all({ guardian: true, name: 'GENERAL KAST', kicker: 'JEDI · WOUNDED', color: 0x8a7458, eye: 0x5ad2ff, hp: 360 }),   // General Rhenna Kast: the Knight of the Jedi's Hoth chapter, as her cutscene figure has her (data/cast.js). Hurt, but her blade is lit the whole way (allies/guardian.js)
    objectives: [
      // ten minutes with the Marshal when he was still your brother (game/midnight.js). `at` a stack's place, `nest` what is on the
      // other side of the tree; the last one is yours, and what you are looking at is the General's ruin
      { kind: 'brothers', title: 'TEN MINUTES TO MIDNIGHT', music: null,
        task: all('Clear the droid nests with your brother'),
        ruin: JUNGLE_SPOTS.walk[0],
        stacks: [ { at: [24.9, -6.7], nest: [17, -13], guards: { blaster: 3, grunt: 1 } },
                  { at: [17.7, 5.4], nest: [5, 12], guards: { blaster: 3, grunt: 1 }, more: { grunt: 2, blaster: 1 } },
                  { at: [-2.2, 10.27], nest: JUNGLE_SPOTS.walk[0] } ] },

      { kind: 'sabotage', title: 'CUT THE COMPANY\'S COMMS', start: JUNGLE_SPOTS.start, consoleName: 'RELAY', consoleDone: 'CUT',
        doneLine: 'THE RELAYS ARE DOWN', doneSub: 'No gunship will find the General tonight.', music: 'battle',
        say: all('They turned on the General mid-sentence, brother. Our own company. Their relays are calling the gunships down on that ruin. Cut both.'),
        task: all('Stand at each relay console to cut it'),
        consoles: [ { at: JUNGLE_SPOTS.relays[0], guards: { blaster: 3 } },
                    { at: JUNGLE_SPOTS.relays[1], guards: { blaster: 2, grenadier: 1 } } ],
        time: 4, r: 2.4, hitLoss: 1.0,
        trickle: { every: 15, cap: 6, group: { blaster: 2 } } },

      { kind: 'escort', title: 'GET THE GENERAL OUT', start: [-11, 4, 0],
        say: all('The General can walk, barely. Through the trees to the landing zone. It will not walk into fire, so clear the way.'),
        task: all('Stay near the General and keep the company off it'),
        twist: { kind: 'marked', nests: [ { at: [-30, 8], from: 0.05 }, { at: [0, 34], from: 0.4 }, { at: [20, 28], from: 0.7 } ], aim: [5, 3], hit: 0.2, dmg: 14,
                 line: all('Drop the sniper, or stand in the red line for her.') },
        path: JUNGLE_SPOTS.walk,
        speed: 2.2, leash: 14, threat: 6, dps: 4, regen: 3, aggro: 7,
        ambush: [ { at: [-14, 12], group: { blaster: 2, grenadier: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] },
                  { at: [-4, 19], group: { blaster: 2, sniper: 1 }, from: [-0.6, 0.6] },
                  { at: [2, 22], group: { blaster: 2, officer: 1 }, from: [-Math.PI + 0.4, -0.4] } ],
        trickle: { every: 16, cap: 6, group: { blaster: 1, grenadier: 1 } }, from: [-Math.PI + 0.4, -0.4] },

      { kind: 'hold', title: 'HOLD THE LANDING ZONE', music: 'defend', start: [6, 24, Math.PI],
        say: all('A friend with a fast ship owes me a favour, and it is coming in dark. Hold the pad until it is down. They know where we are now.'),
        task: all('Hold the landing zone until the ship is down'),
        at: [8, 26], r: 7, time: 45, awayRate: 0.35, squadRate: 0.55, holding: 'SHIP INBOUND',
        overrun: 'CLEAR THE PAD', unguarded: 'PAD UNGUARDED', doneLine: 'THE SHIP IS DOWN', doneSub: 'And someone walks out of the trees.',
        pulses: [ { blaster: 3 }, { blaster: 2, grenadier: 1 }, { blaster: 2, officer: 1 }, { blaster: 2, sniper: 1 }, { blaster: 3, grenadier: 1 } ],
        every: [8, 12], cap: 8, from: [-Math.PI + 0.2, -0.2], aggro: 8 },

      { kind: 'duel', title: 'FACE THE MARSHAL', start: [6, 24, Math.PI],
        say: all('It is him, brother. Same batch, same tank, same instructors, and there is nobody you know behind that visor tonight. Put him down, or at least make him run.'),
        task: all('Beat the Marshal while the squad holds the pad'),
        enter: all('The company falls back. One of them keeps walking.'),
        foe: 'officer', dress: TAKEN, name: 'THE MARSHAL', kicker: 'COMMANDER · YOUR BATCH', hp: 4, dmg: 1.1, scale: 1.12, tint: 0xc9a040, at: JUNGLE_SPOTS.duel,
        line: all('Good soldiers follow orders, brother. You were the best of us.'),
        rage: 0.5, rageDuel: {},
        // he breaks off instead of falling: the trooper's campaign is where it ends
        escape: 0.3, escapeLine: all('He falls back into the trees. He will be back.'), escapeScene: 'marshal-escape',
        trickle: { every: 14, cap: 3, group: { blaster: 2 } }, from: [-Math.PI + 0.4, -0.4] },
    ],
    done: all('The General is aboard, and the three of us with it. Nobody is coming to save the clones who refused. So we save each other. Starting tonight.'),
  },

  // ---------------- THE ARC TROOPER'S OWN STORY (data/campaign-trooper.js): campaign only, one voice for every hero ----------------
  // THE KILL HOUSE: the band's cover on the Vorran yards is blown and Brisk was taken in the raid. The Captain sends
  // you and Vant through the garrison block for him, door by door.
  killhouse: {
    id: 'killhouse',
    title: 'THE KILL HOUSE',
    campaignOnly: true,
    blurb: 'breach the garrison block, room by room, and bring Brisk out',
    level: { name: 'MISSION — THE KILL HOUSE', sub: all('The garrison block at the yards. Brisk is in there.'),
             arena: 80, floor: 0x4a4e52, fog: 0x1e242a, sky: 0x080a10, layout: 'garrison', waves: [], hazards: {} },
    start: GARRISON_SPOTS.start,
    kit: 3,
    grant: all([]),
    squad: 1, squadCap: 1,     // Vant goes in with you; Brisk joins when his cell is open
    foeLook: PURGE,
    objectives: [
      { kind: 'capture', title: 'TAKE THE YARD', music: 'battle', postName: 'FRONT',
        say: all('The yard first. Purge troopers on the door and a pair on the towers. Clear the front so we can stack up on it.'),
        task: all('Take the front of the block'),
        posts: [ { at: [-12, -4], guards: { grunt: 2, blaster: 2, sniper: 1 } } ],
        r: 4.5, time: 4, squadRate: 0.6, perMate: 0.3, doneLine: 'THE FRONT IS OURS', doneSub: 'Stack up on the door.',
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7] },
      { kind: 'breach', title: 'BREACH THE GUARD ROOM', start: [-14, -5, 0], doors: 0,
        say: all('Stack up on the door, Vant on your shoulder. Charge on the lock, then in fast. They will not see straight for a second. Use it.'),
        task: all('Stand at the door to set the charge, then clear the room'),
        door: 0, stack: GARRISON_SPOTS.stack[0], time: 2.4, fuse: 1.1, stun: 1.5,
        guards: { grunt: 2, blaster: 2 }, spots: GARRISON_SPOTS.rooms[0].spots, breachLine: 'BREACH', breachSub: 'Go, go, go.' },
      { kind: 'breach', title: 'BREACH THE INTERROGATION HALL', start: [-13, 7, Math.PI / 2], doors: 1,
        say: all('Next door, east wall. Same drill. Short bursts in there, brother; Brisk could be behind any of them.'),
        task: all('Stack up on the next door and clear the hall'),
        door: 1, stack: GARRISON_SPOTS.stack[1], time: 2.2, fuse: 1.0, stun: 1.4,
        guards: { blaster: 2, grunt: 2, officer: 1 }, spots: GARRISON_SPOTS.rooms[1].spots },
      { kind: 'breach', title: 'BREACH THE CELLS', start: [1, 7, Math.PI / 2], doors: 2,
        say: all('The cells are through there. They will have heard us coming, so they will be ready. So are we.'),
        task: all('Breach the cells and get Brisk out'),
        door: 2, stack: GARRISON_SPOTS.stack[2], time: 2.2, fuse: 1.0, stun: 1.1,
        guards: { grunt: 2, blaster: 2, grenadier: 1, officer: 1 }, spots: GARRISON_SPOTS.rooms[2].spots,
        opens: 5, joins: 1, joinAt: GARRISON_SPOTS.cell, doneLine: 'BRISK IS OUT', doneSub: 'He has opinions about the food.',
        // Brisk pulls the power from inside his cell (game/twists/lightsout.js)
        twist: { kind: 'lightsout', name: 'LIGHTS OUT', kicker: 'BRISK HAS CUT THE POWER', range: 8, fov: 0.4, dark: 2, notice: 0.5, lose: 2.6,
                 line: 'Shoot, move, and stay out of their torches.' } },
      { kind: 'hold', title: 'HOLD FOR THE GUNSHIP', music: 'defend', start: [-12, -10, Math.PI], doors: 5, squad: 2,
        say: all('Tally is bringing the gunship in over the yard, and the garrison is waking up behind us. Hold the pad.'),
        task: all('Hold the landing pad until the gunship is down'),
        at: GARRISON_SPOTS.pad, r: 6.5, time: 40, awayRate: 0.35, squadRate: 0.55, holding: 'GUNSHIP INBOUND',
        overrun: 'CLEAR THE PAD', unguarded: 'PAD UNGUARDED', doneLine: 'THE GUNSHIP IS DOWN', doneSub: 'Nobody boards until the yard is quiet.',
        pulses: [ { grunt: 2, blaster: 1 }, { blaster: 2, grenadier: 1 }, { grunt: 3, officer: 1 }, { blaster: 2, sniper: 1 }, { grunt: 2, blaster: 2 } ],
        every: [8, 12], cap: 8, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8], aggro: 8 },
    ],
    done: all('Brisk is aboard and the yards are behind us. They knew our faces, brother. Somebody gave them our names.'),
  },

  // WHAT THE CHIP SAYS: the HALCYON, the medical frigate that fitted the clones' chips, adrift in the Vorran system.
  // Its records core still holds every chip's file, yours and the Marshal's. The Marshal wants it wiped; so does the Empire.
  chipfiles: {
    id: 'chipfiles',
    title: 'WHAT THE CHIP SAYS',
    campaignOnly: true,
    blurb: 'take a dead frigate\'s breakers with the squad, and hold the chip files as the purge pushes harder',
    level: { name: 'MISSION — WHAT THE CHIP SAYS', sub: all('The HALCYON. Every chip it fitted, it remembers.'),
             arena: 72, floor: 0x8a8e92, fog: 0x1a1e26, sky: 0x020308, layout: 'frigate', waves: [], hazards: {} },
    start: FRIGATE_SPOTS.start,
    kit: 4,
    grant: all([]),
    squad: 2, squadCap: 2,
    foeLook: PURGE,
    objectives: [
      // the breakers: two side bays with the purge troopers already in them. Take each bay with the squad and throw it
      { kind: 'capture', title: 'RESTORE POWER', music: 'infiltrate',
        say: { ...all('The core is dead. Two breakers in the side bays bring it back, and the purge troopers got here first: there is a shuttle on the other airlock. Take each bay with the squad. Go in together, or cover them from the door.'), trooper: 'The core is dead. Two breakers in the side bays bring it back, and the purge troopers got here first: there is a shuttle on the other airlock. Take each bay with the squad. Send them in (H) and cover them, or go in together.' },
        task: all('Take both breaker bays with the squad'),
        r: 5, time: 8, squadRate: 0.6, perMate: 0.2, postName: 'BREAKER', doneLine: 'POWER RESTORED', doneSub: 'The records core is waking up.', aggro: 9,
        posts: [ { at: FRIGATE_SPOTS.breakers[0], guards: { grunt: 2, blaster: 2 } },
                 { at: FRIGATE_SPOTS.breakers[1], guards: { blaster: 2, grenadier: 1, grunt: 1 } } ],
        trickle: { every: 15, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [Math.PI / 2 - 0.6, Math.PI / 2 + 0.6] },
      // the download: the longer it runs, the harder they push, and near the end their captain comes for the core himself.
      // No duel: he is one more body on the deck, and the download won't finish while he's standing
      { kind: 'hold', title: 'PULL THE CHIP FILES', music: 'defend', start: [0, 4, 0],
        say: all('Download running. Every clone it ever fitted, every chip, every order. Stay by the core. They know what we are pulling, and they will push harder the longer it runs.'),
        task: all('Hold the records core until the download is done'),
        twist: { kind: 'decompress', spots: [[-26.5, 14], [26.5, 18], [-26.5, -2], [26.5, -6]], first: 7, every: 15, warn: 1.4, open: 5, reach: 17, pull: 5.5,
                 line: all('Hold on to something when it opens.') },
        at: FRIGATE_SPOTS.core, r: 6, time: 62, awayRate: 0.3, squadRate: 0.55, holding: 'DOWNLOADING', climb: 1,
        overrun: 'CLEAR THE CORE', unguarded: 'CORE UNGUARDED', doneLine: 'THE FILES ARE OURS', doneSub: 'Yours. Vant\'s. Brisk\'s. And his.',
        boss: { frac: 0.7, from: [0, 20], foe: 'officer', name: 'CAPTAIN VORN', kicker: 'PURGE CAPTAIN · THE MARSHAL\'S OWN', hp: 3.0, dmg: 1.05, scale: 1.1, tint: 0x8a1a1a,
                line: all('The Marshal sends his regards, deserter. He says your chip was a factory fault.'), status: 'VORN IS AT THE CORE · PUT HIM DOWN' },
        pulses: [ { grunt: 2, blaster: 1 }, { blaster: 2, grenadier: 1 }, { grunt: 2, officer: 1 }, { blaster: 2, sniper: 1 }, { grunt: 3, blaster: 1 },
                  { grunt: 2, blaster: 2, grenadier: 1 } ],
        every: [8, 12], cap: 7, from: [Math.PI / 2 - 0.9, Math.PI / 2 + 0.9], aggro: 8 },
    ],
    done: all('The files are ours. Your chip never failed, brother. Somebody switched it off, the night before the order. And the Marshal\'s was switched on.'),
  },

  // BROTHERS IN ARMS: the trooper's trial. The Captain runs a live drill on the HALCYON's empty decks, stun settings
  // on the old training droids: take the posts with the squad, then hold the last of them.
  drill: {
    id: 'drill', trial: true,
    title: 'BROTHERS IN ARMS',
    campaignOnly: true,
    blurb: 'the Captain\'s drill: take the posts with your squad',
    level: { name: 'TRIAL — BROTHERS IN ARMS', sub: all('The HALCYON\'s decks, after. The Captain has set up a drill.'),
             arena: 72, floor: 0x8a8e92, fog: 0x1a1e26, sky: 0x020308, layout: 'frigate', waves: [], hazards: {} },
    start: FRIGATE_SPOTS.start,
    kit: 4,
    grant: all([]),
    squad: 2, squadCap: 2,
    foeLook: DRILL,
    objectives: [
      { kind: 'capture', title: 'TAKE THE POSTS', music: 'battle', postName: 'POST',
        say: all('Three posts, three teams of droids. I do not want to see you take them alone. Send Vant and Brisk onto each one, and cover them while they hold it.'),
        task: all('Take each post: send the squad onto it (H) and cover them'),
        posts: [ { at: FRIGATE_SPOTS.hangar, guards: { blaster: 3 } },
                 { at: FRIGATE_SPOTS.aisle, guards: { blaster: 2, grenadier: 1 } },
                 { at: FRIGATE_SPOTS.gallery, guards: { blaster: 2, sniper: 1 } } ],
        r: 4.5, time: 6, squadRate: 0.8, perMate: 0.4, doneLine: 'EVERY POST TAKEN', doneSub: 'Not bad. Again, harder.',
        trickle: { every: 12, cap: 6, group: { blaster: 2 } }, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8], aggro: 9 },
      { kind: 'hold', title: 'HOLD THE GALLERY', music: 'defend', start: [0, 14, 0],
        say: all('Now hold it. Put the squad on the gallery and work the flanks yourself. A line holds because everyone in it trusts the next man.'),
        task: all('Hold the gallery with the squad until the drill ends'),
        at: FRIGATE_SPOTS.gallery, r: 6, time: 35, awayRate: 0.3, squadRate: 0.7, holding: 'DRILL CLOCK',
        overrun: 'RETAKE THE GALLERY', unguarded: 'GALLERY UNGUARDED', doneLine: 'DRILL COMPLETE', doneSub: 'The Captain is almost smiling.',
        // the Captain watches from the open, and lies down in it (game/twists/mandown.js)
        twist: { kind: 'mandown', marks: [0.28, 0.66], spots: [[11.5, 5], [-11.5, -3]], home: [FRIGATE_SPOTS.gallery[0], FRIGATE_SPOTS.gallery[1], 5], time: 2.2, pace: 3.6, bonus: 4,
                 line: all('"I am hit, brother. Show me what you do about it."'),
                 more: all('"Hit again. It never waits for a good moment."'), back: all('NOBODY GETS LEFT OUT THERE') },
        pulses: [ { blaster: 3 }, { blaster: 2, grenadier: 1 }, { blaster: 2, officer: 1 }, { blaster: 3, sniper: 1 } ],
        every: [7, 10], cap: 8, from: [-Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9], aggro: 8 },
    ],
    done: all('That is a squad. Now we go and find out who switched your chip off, and why.'),
  },

  // THE DROWNED CITY (Act II, Kamino): Tipoca's lower levels, abandoned and flooding. The archive stacks still hold every
  // batch's file, and the Marshal's batch is yours. Pull it, then get back to the pad before the sea takes the hall.
  drowned: {
    id: 'drowned',
    title: 'THE DROWNED CITY',
    campaignOnly: true,
    blurb: 'pull the Marshal\'s batch file from Kamino\'s flooded archive, then get out before the storm takes the hall',
    level: { name: 'MISSION — THE DROWNED CITY', sub: all('Tipoca City, the lower levels. Where we were made.'),
             arena: 80, floor: 0x9aa4ae, fog: 0x3a4a56, sky: 0x1a2632, layout: 'kamino', waves: [], hazards: {} },
    start: KAMINO_SPOTS.start,
    kit: 5,
    grant: all([]),
    squad: 2, squadCap: 2,
    foeLook: PURGE,
    objectives: [
      { kind: 'capture', title: 'TAKE THE HALL DOOR', music: 'battle', postName: 'DOOR',
        say: all('Purge troopers on the hall door. The Marshal sent them for the same file we came for. Take the door and do not let them seal it.'),
        task: all('Take the hall door'),
        posts: [ { at: [0, -7], guards: { grunt: 2, blaster: 2, sniper: 1 } } ],
        r: 4.5, time: 4, squadRate: 0.6, perMate: 0.3, doneLine: 'THE DOOR IS OURS', doneSub: 'The archive is through the pods.',
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [Math.PI / 2 - 0.8, Math.PI / 2 + 0.8] },
      { kind: 'sabotage', title: 'PULL THE BATCH FILE', consoleName: 'ARCHIVE', consoleDone: 'PULLED', music: 'infiltrate', start: [0, -6, 0],
        doneLine: 'THE BATCH FILE IS OURS', doneSub: 'Yours. His. Every brother in your batch.',
        say: all('Three stacks, and the file is split across all of them. Slice each one. Water is rising on the lower decks, brother. Do not take your time.'),
        task: all('Stand at each archive stack to pull its part of the file'),
        twist: { kind: 'tide', first: 8, every: 16, level: 0.6, slow: 0.6,
                 line: all('Water shorts the stacks. Slice in the dry spells.') },
        consoles: [ { at: KAMINO_SPOTS.archives[0], guards: { grunt: 2, blaster: 1 } },
                    { at: KAMINO_SPOTS.archives[1], guards: { blaster: 2, grenadier: 1 } },
                    { at: KAMINO_SPOTS.archives[2], guards: { grunt: 2, blaster: 1, officer: 1 } } ],
        time: 4, r: 2.6, hitLoss: 1.0,
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8] },
      { kind: 'hold', title: 'HOLD THE PAD', music: 'defend', start: [0, -16, Math.PI],
        say: all('The sea is in the hall. Back to the pad. Tally is bringing the gunship down through the storm, and the purge company is coming with the water.'),
        task: all('Hold the landing pad until the gunship is down'),
        at: KAMINO_SPOTS.pad, r: 6.5, time: 45, awayRate: 0.35, squadRate: 0.55, holding: 'GUNSHIP INBOUND',
        overrun: 'CLEAR THE PAD', unguarded: 'PAD UNGUARDED', doneLine: 'THE GUNSHIP IS DOWN', doneSub: 'Clear the pad, and everyone aboard.',
        pulses: [ { grunt: 2, blaster: 2 }, { blaster: 2, grenadier: 1 }, { grunt: 2, officer: 1, sniper: 1 }, { grunt: 2, blaster: 1, brute: 1 }, { grunt: 3, blaster: 2 } ],
        every: [8, 11], cap: 9, from: [Math.PI / 2 - 0.9, Math.PI / 2 + 0.9], aggro: 8 },
    ],
    done: all('The file was not a batch record. It was an order list. His chip was switched on by hand, brother, eight years ago, by someone with the code. The Marshal does not know who. He wants to.'),
  },

  // THE OLD KILL HOUSE (Act II's trial, Kamino): the training level you and the Marshal grew up on. The Captain loads
  // the Marshal's old drill records into the training droids: run his course, then beat the droid running his file.
  oldkillhouse: {
    id: 'oldkillhouse', trial: true,
    title: 'THE OLD KILL HOUSE',
    campaignOnly: true,
    blurb: 'run the Marshal\'s old training course, then beat a droid that fights the way he does',
    level: { name: 'TRIAL — THE OLD KILL HOUSE', sub: all('The training level. Every score on the wall is his or yours.'),
             arena: 80, floor: 0x9aa4ae, fog: 0x3a4a56, sky: 0x1a2632, layout: 'kamino', waves: [], hazards: {} },
    start: KAMINO_SPOTS.start,
    kit: 5,
    grant: all([]),
    squad: 2, squadCap: 2,
    foeLook: DRILL,
    objectives: [
      { kind: 'capture', title: 'RUN HIS COURSE', music: 'battle', postName: 'POST',
        say: all('The droids are running his old drill records. Three posts. He always took them alone. You take them with your squad.'),
        task: all('Take each post with the squad (H sends them onto it)'),
        posts: [ { at: KAMINO_SPOTS.posts[0], guards: { blaster: 3 } },
                 { at: KAMINO_SPOTS.posts[1], guards: { blaster: 2, grenadier: 1 } },
                 { at: KAMINO_SPOTS.posts[2], guards: { blaster: 2, sniper: 1 } } ],
        r: 4.5, time: 5, squadRate: 0.8, perMate: 0.4, doneLine: 'COURSE CLEAR', doneSub: 'Two seconds under his record.',
        trickle: { every: 12, cap: 6, group: { blaster: 2 } }, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8], aggro: 9,
        // the level plays his best run back while you run it (game/twists/ghost.js): beat him, and the duel after starts with an edge
        twist: { kind: 'ghost', who: 'THE MARSHAL', name: 'HIS RECORD', kicker: 'THE COURSE REMEMBERS HIM', speed: 5.4, work: 14,
                 line: 'Send your brothers ahead (H) and you can beat his time.',
                 won: '{n} under his record.', stands: 'His record stands, for now.', lost: 'He was first. Finish the course.' } },
      { kind: 'duel', title: 'BEAT HIS RECORD', start: [0, 4, 0],
        say: all('Last droid. It is running his whole file: every fight he ever had on this level. He never wasted a shot, and he never let anyone close.'),
        task: all('Beat the droid running the Marshal\'s file'),
        enter: all('The last droid steps out of the instructor\'s box, moving the way he moves.'),
        foe: 'officer', name: 'THE MARSHAL\'S RECORD', kicker: 'A TRAINING DROID · RUNNING HIS FILE', hp: 3.2, dmg: 0.9, scale: 1.08, tint: 0xb0a070, at: KAMINO_SPOTS.duel,
        line: all('RECORD CT-0451. DRILL SCORE: FIRST IN BATCH. BEGIN.'),
        edge: { hp: 0.85, line: 'RECORD CT-0451. DRILL SCORE: SECOND IN BATCH. ERROR. BEGIN.' },   // (you beat his time on the course)
        rage: 0.5, rageDuel: {},
        trickle: { every: 15, cap: 3, group: { blaster: 2 } }, from: [-Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6] },
    ],
    done: all('First in batch, brother. You were always second, and you were always behind him in line. Remember how he fights. You will need it.'),
  },

  // THE CHIP FOUNDRY (Act II, Jakku's slot): the order list names a foundry in a dead volcano's shadow. The chips were
  // never retired: the Empire is making new ones. Take the dock, wreck the presses, and hold for the shuttle.
  chipworks: {
    id: 'chipworks',
    title: 'THE CHIP FOUNDRY',
    campaignOnly: true,
    blurb: 'wreck the presses making new inhibitor chips, then hold the dock for the shuttle',
    level: { name: 'MISSION — THE CHIP FOUNDRY', sub: all('A foundry under a dead volcano. They are making them again.'),
             arena: 80, floor: 0x3a3634, fog: 0x3a2a26, sky: 0x1a1414, layout: 'chipworks', waves: [], hazards: {} },
    start: CHIPWORKS_SPOTS.start,
    kit: 6,
    grant: all([]),
    squad: 3, squadCap: 3,
    foeLook: PURGE,
    objectives: [
      { kind: 'capture', title: 'TAKE THE DOCK', music: 'battle', postName: 'DOCK',
        say: all('Their guard post covers the dock. Take it and the shuttle can come and go as it likes. Hammer, earn your keep.'),
        task: all('Take the dock\'s guard post'),
        posts: [ { at: CHIPWORKS_SPOTS.dock, guards: { grunt: 2, blaster: 2, grenadier: 1 } } ],
        r: 4.5, time: 4, squadRate: 0.6, perMate: 0.3, doneLine: 'THE DOCK IS OURS', doneSub: 'Now the presses.',
        trickle: { every: 14, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [Math.PI / 2 - 0.8, Math.PI / 2 + 0.8] },
      { kind: 'sabotage', title: 'WRECK THE CHIP PRESSES', consoleName: 'PRESS', consoleDone: 'WRECKED', music: 'infiltrate', start: [-6, -12, 0],
        doneLine: 'THE PRESSES ARE RIGGED', doneSub: 'Thirty seconds on the fuses.',
        say: all('Three presses, and every one of them is stamping out chips for clones who have not been grown yet. Charges on the consoles. Vant has your back.'),
        task: all('Stand at each press to set a charge'),
        twist: { kind: 'stamp', period: [4.6, 3.4], slow: 0, warn: 1.0, r: 2.9, dmg: 20, foeDmg: 80,
                 line: all('When the head glows, step off the console.') },
        consoles: [ { at: CHIPWORKS_SPOTS.presses[0], guards: { grunt: 2, blaster: 1, sniper: 1 } },
                    { at: CHIPWORKS_SPOTS.presses[1], guards: { blaster: 2, grenadier: 1, phalanx: 1 } },
                    { at: CHIPWORKS_SPOTS.presses[2], guards: { grunt: 2, blaster: 1, officer: 1 } } ],
        time: 4, r: 2.6, hitLoss: 1.0,
        trickle: { every: 13, cap: 7, group: { grunt: 1, blaster: 1 } }, from: [Math.PI / 2 - 0.9, Math.PI / 2 + 0.9] },
      { kind: 'hold', title: 'HOLD THE DOCK', music: 'defend', start: [0, -14, Math.PI],
        say: all('Back to the dock and hold it. The foundry guard is waking up, and the shuttle needs the pad clear to land.'),
        task: all('Hold the dock until the shuttle is down'),
        at: CHIPWORKS_SPOTS.exfil, r: 6.5, time: 45, awayRate: 0.35, squadRate: 0.55, holding: 'SHUTTLE INBOUND',
        overrun: 'CLEAR THE DOCK', unguarded: 'DOCK UNGUARDED', hot: true, doneLine: 'THE FOUNDRY BURNS', doneSub: 'Every chip in it.',
        pulses: [ { grunt: 2, blaster: 2 }, { blaster: 2, grenadier: 1, lancer: 1 }, { grunt: 2, officer: 1, sniper: 1 }, { grunt: 2, brute: 1 }, { grunt: 3, blaster: 2 } ],
        every: [8, 11], cap: 10, from: [Math.PI / 2 - 1.0, Math.PI / 2 + 1.0], aggro: 8 },
    ],
    done: all('The foundry is ash. Its last shipment went out a week ago, to one place: the Marshal\'s camp. He is not hunting us, brother. He is building something.'),
  },

  // THE MARSHAL'S GARRISON (Act II's end, Mustafar's slot): his war camp on a cold plateau. The band takes the gate,
  // holds it against his counterattack, and pushes to his command post. He comes down to meet you, and he does not lose.
  warcamp: {
    id: 'warcamp',
    title: 'THE MARSHAL\'S GARRISON',
    campaignOnly: true,
    blurb: 'take the Marshal\'s gate, hold it, and push to his command post',
    level: { name: 'MISSION — THE MARSHAL\'S GARRISON', sub: all('His war camp. His company. His brothers, once ours.'),
             arena: 84, floor: 0x5a5a5e, fog: 0x4a4a54, sky: 0x1a2030, layout: 'warcamp', waves: [], hazards: {} },
    start: WARCAMP_SPOTS.start,
    kit: 6,
    grant: all([]),
    squad: 4, squadCap: 4,
    foeLook: PURGE,
    objectives: [
      { kind: 'capture', title: 'TAKE THE GATE', music: 'battle', postName: 'GATE',
        say: all('The gate is blown and his sentries are scrambling. Take it before the company forms up behind it.'),
        task: all('Take the gate'),
        posts: [ { at: WARCAMP_SPOTS.gate, guards: { grunt: 3, blaster: 2, sniper: 1 } } ],
        r: 5, time: 5, squadRate: 0.6, perMate: 0.3, doneLine: 'THE GATE IS OURS', doneSub: 'Here comes the company.',
        trickle: { every: 13, cap: 7, group: { grunt: 2, blaster: 1 } }, from: [Math.PI / 2 - 0.9, Math.PI / 2 + 0.9] },
      { kind: 'hold', title: 'HOLD THE GATE', music: 'battle',
        say: all('Here they come, his whole company. Hold the gate. Hammer on the left, Tally up the tower. Nobody falls back.'),
        task: all('Hold the gate against the counterattack (H puts the squad on it)'),
        at: WARCAMP_SPOTS.gate, r: 7, time: 55, awayRate: 0.3, squadRate: 0.6, holding: 'GATE HELD',
        overrun: 'CLEAR THE GATE', unguarded: 'GATE UNGUARDED', doneLine: 'THE COUNTERATTACK BREAKS', doneSub: 'Push for the command post.',
        pulses: [ { grunt: 3, blaster: 2 }, { grunt: 2, blaster: 1, phalanx: 1 }, { blaster: 2, grenadier: 2 }, { grunt: 3, officer: 1, sniper: 1 },
                  { grunt: 2, blaster: 1, brute: 1 }, { grunt: 2, blaster: 2, lancer: 1 } ],
        every: [7, 10], cap: 11, from: [Math.PI / 2 - 1.0, Math.PI / 2 + 1.0], aggro: 9 },
      { kind: 'hold', title: 'TAKE THE COMMAND POST', music: 'battle', start: [0, 2, 0],
        say: all('Up onto his deck. Vant is slicing his orders while we hold it. Whatever he is sending, we need to see it first.'),
        task: all('Hold the command post while Vant slices the Marshal\'s orders'),
        at: WARCAMP_SPOTS.command, r: 7, time: 50, awayRate: 0.3, squadRate: 0.6, holding: 'SLICING HIS ORDERS',
        overrun: 'CLEAR THE DECK', unguarded: 'DECK UNGUARDED', doneLine: 'HIS ORDERS ARE OURS', doneSub: 'And there he is.',
        pulses: [ { grunt: 3, blaster: 2 }, { blaster: 2, grenadier: 1, phalanx: 1 }, { grunt: 2, officer: 1, sniper: 1 }, { grunt: 2, brute: 1, blaster: 1 },
                  { grunt: 3, blaster: 1, bomber: 1 } ],
        every: [7, 10], cap: 11, from: [-Math.PI / 2 - 1.2, -Math.PI / 2 + 1.2], aggro: 9 },
      { kind: 'duel', title: 'FACE THE MARSHAL', start: [0, 4, 0], music: 'duel',
        say: all('He came down himself. Brother, he is not here to win. Watch the gunship.'),
        task: all('Face the Marshal while the squad holds the yard'),
        twist: { kind: 'gunship', first: 6, every: 11, rageEvery: 8, shots: 7, gap: 4.6, r: 2.5, dmg: 16, foeDmg: 45,
                 line: all('Stay off the line of rings, and put him on it.') },
        enter: all('The Marshal walks down off his deck, rifle low.'),
        foe: 'officer', dress: MARSHAL, name: 'THE MARSHAL', kicker: 'COMMANDER · YOUR BATCH', hp: 4.5, dmg: 1.15, scale: 1.12, tint: 0xc9a040, at: WARCAMP_SPOTS.duel,
        line: all('You came all this way to read my orders, brother. You could have asked.'),
        rage: 0.5, rageDuel: {},
        escape: 0.3, escapeLine: all('He breaks off, and his gunship lifts from behind the barracks. The Captain is aboard it.'), escapeScene: 'marshal-camp',
        trickle: { every: 13, cap: 4, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8] },
      // HIS ANSWER, AND THE RUN FOR THE CAPTAIN (game/ramp.js, data/ramp.js). at: where his gunship puts down, tail to the gate · held:
      // where they have the Captain · mark: where the two of you talk, if he goes down somewhere there is no room for it · clear: its
      // landing and the way to it, which the map keeps free of cover and lookouts (world/coverfill.js, world/perches.js)
      { kind: 'ramp', title: 'GET TO THE CAPTAIN', music: 'chase', tellAt: Infinity,   // (it is said on the field, once he has had his say)
        start: [0, 13, Math.PI], at: [0, -24], held: [-4.4, -17.6], mark: [0, 12.6], r: 3,
        clear: [[0, -28], [-3, -24], [3, -24], [0, -20], [0, -17], [-3, -17], [0, -13]],
        task: all('Get to the Captain before his gunship leaves') },
    ],
    done: all('He has the Captain. His orders name one place: a relay spire, out past the Rim. He is going to give the order again, brother, to every clone with a chip in his head. And he wants us to watch.'),
  },

  // THE HUNT (Act III, the chase slot): the Marshal's trail up a wind-blasted canyon. Three of his camps, each fresher
  // than the last; at the top, he turns to fight, then runs again, and leaves the Captain behind, alive, as a message.
  hunt: {
    id: 'hunt',
    title: 'THE HUNT',
    campaignOnly: true,
    blurb: 'tag his supplies unseen, take his camps one by one, and catch him at the top',
    level: { name: 'MISSION — THE HUNT', sub: all('His trail runs up the canyon. So do we.'),
             arena: 84, floor: 0xb08058, fog: 0xd8a878, sky: 0x4a7ab0, layout: 'canyon', waves: [], hazards: {} },
    start: CANYON_SPOTS.start,
    kit: 7,
    grant: all([]),
    squad: 4, squadCap: 4,
    foeLook: PURGE,
    objectives: [
      // INFILTRATE (game/infiltrate.js): before the camps, trackers on his supply sleds, with his sentries none the wiser
      { kind: 'infiltrate', title: 'TAG HIS SUPPLIES', markName: 'SLED', markDone: 'TAGGED',
        doneLine: 'TRACKERS ON', doneSub: 'Now we know which way he runs.', quiet: ['TRACKERS ON', 'His sentries never saw you.'],
        say: all('Before we hit the camps, brother: trackers on his supply sleds, so we know where he runs. His sentries have not seen us. The squad holds at the mouth. Smoke if you need it.'),
        task: all('Tag each sled without being seen'),
        marks: [ { at: [-20, -9] }, { at: [7, -13.5] }, { at: [-4, -2] } ], time: 3, r: 2.2,
        guards: [ { type: 'blaster', path: [[-18, -16], [-18, -6]] },
                  { type: 'sniper', at: [6, -16], face: -Math.PI / 2, sweep: 0.8, period: 8 },
                  { type: 'grunt', path: [[4, -10], [16, -10]], pause: 2.0 },
                  { type: 'blaster', path: [[-10, -2], [-10, 6]] } ],
        cams: [ { at: [-3, -11], y: 3, yaw: Math.PI, sweep: 0.9, period: 8 } ],
        alarm: { group: { grunt: 2, blaster: 2, sniper: 1 }, at: [[-20, 10], [20, 10]], line: all('They have seen us. Tag the sleds anyway, then we take the camps the hard way.'),
                 trickle: { every: 13, cap: 6, group: { grunt: 1, blaster: 1 } } } },
      { kind: 'capture', title: 'FOLLOW HIS TRAIL', music: 'battle', postName: 'CAMP', report: true,   // (report: F at each camp taken, and nobody answers: game/no-answer.js)
        say: all('Three camps up the canyon, brother, and he has left a rear guard at every one. Take each camp. Tally, eyes on the ridges.'),
        task: all('Take each of his camps, one after another'),
        twist: { kind: 'rockslide', first: 6, every: 8, ahead: 9, r: 1.4, spd: 13, fuse: 1.8, dmg: 22, foeDmg: 90,
                 line: all('Watch for the dust, and get out of its lane.') },
        posts: [ { at: CANYON_SPOTS.camps[0], guards: { grunt: 2, blaster: 2, sniper: 1 } },
                 { at: CANYON_SPOTS.camps[1], guards: { blaster: 2, grenadier: 1, sniper: 1 } },
                 { at: CANYON_SPOTS.camps[2], guards: { grunt: 2, blaster: 2, officer: 1 } } ],
        r: 4.5, time: 5, squadRate: 0.6, perMate: 0.3, doneLine: 'HIS LAST CAMP', doneSub: 'The fire is still warm.',
        trickle: { every: 13, cap: 7, group: { grunt: 1, blaster: 1, sniper: 1 } }, from: [Math.PI / 2 - 0.9, Math.PI / 2 + 0.9], aggro: 9 },
      { kind: 'duel', title: 'CATCH THE MARSHAL', start: [-4, 4, 0], music: 'duel',
        say: all('He is right there, brother. He waited for you. Squad, keep his men off the trooper.'),
        task: all('Face the Marshal while the squad holds his rear guard'),
        enter: all('The Marshal steps out from behind the rocks. He has the Captain\'s helmet on his belt.'),
        foe: 'officer', dress: MARSHAL, name: 'THE MARSHAL', kicker: 'COMMANDER · YOUR BATCH', hp: 5, dmg: 1.2, scale: 1.12, tint: 0xc9a040, at: CANYON_SPOTS.duel,
        line: all('You were always good at following, brother. Keep up.'),
        rage: 0.5, rageDuel: {},
        escape: 0.3, escapeLine: all('He breaks for his ship at the canyon\'s head.'), escapeScene: 'marshal-canyon',
        trickle: { every: 13, cap: 4, group: { grunt: 2, blaster: 1 } }, from: [Math.PI / 2 - 0.8, Math.PI / 2 + 0.8] },
      // where his ship was (game/no-answer.js, data/no-answer.js)
      { kind: 'loose', title: 'CUT THE CAPTAIN LOOSE', music: 'calm', start: [2, 18, 0], at: CANYON_SPOTS.ship, r: 3,
        task: all('Get up to the head of the canyon') },
      // ARC TROOPER OR CLONE COMMANDO: he asks (game/corps.js, data/corps.js)
      { kind: 'corps', title: 'WHO DO YOU WANT TO BE?', music: 'calm', start: [2, 20, 0], at: CANYON_SPOTS.ship,
        task: all('Hear the Captain out') },
    ],
    done: all('He left the Captain alive, so we would know he could have done otherwise. The Captain heard him talk, brother. The spire is not his idea. Something under it asked him to come.'),
  },

  // THE LAST ASSAULT (Act III, the spearhead slot): every brother the band has freed comes to the relay spire. Take the
  // three gun emplacements in the outer defences, then hold the lift door while the company comes up.
  lastassault: {
    id: 'lastassault',
    title: 'THE LAST ASSAULT',
    campaignOnly: true,
    blurb: 'take the relay spire\'s gun emplacements with every brother you freed, then hold the lift door',
    level: { name: 'MISSION — THE LAST ASSAULT', sub: all('The relay spire. Everyone we freed is here.'),
             arena: 84, floor: 0x3a3a40, fog: 0x22222e, sky: 0x0a0c14, layout: 'relay', waves: [], hazards: {} },
    start: RELAY_SPOTS.start,
    kit: 8,
    grant: all([]),
    squad: 4, squadCap: 4, battle: true,
    foeLook: PURGE,
    objectives: [
      // THE WORD: how it opens, by what he took at the end of THE HUNT (game/the-word.js, data/the-word.js)
      { kind: 'word', title: 'GIVE THE WORD', music: 'battle', tellAt: Infinity, start: RELAY_SPOTS.start, task: all('Say when') },
      // A FRONT THAT MOVES (game/front.js, data/front.js FRONTS.relay): the company against the outer defences, each stretch held by a gun
      { kind: 'front', map: 'relay', word: true, title: 'TAKE THE GUNS', music: 'battle',
        say: all('Three guns cover the approach. The company is pinned on the beach until they go quiet. One at a time, brother, the squad in with you.'),
        task: all('Take each gun, and the company moves up. Watch for them coming to take it back'),
        twist: { kind: 'guns', first: 5, every: 7, ours: 4.5, r: 3, fuse: 1.8, dmg: 18, foeDmg: 60,
                 line: all('Keep moving. Take one and we turn it on the rest.'), ourLine: all('It is shelling the next one for you.') },
        doneLine: 'THE GUNS ARE QUIET', doneSub: 'The company is at the foot of the spire.' },
      { kind: 'hold', title: 'HOLD THE LIFT DOOR', music: 'battle', start: [0, 0, 0],
        say: all('Vant is on the lift door. Hold it while he cuts it open and the company comes up behind us. Nobody goes through it but us.'),
        task: all('Hold the lift door until Vant has it open'),
        list: [-10, -8], clear: [[-10, -14], [-10, -8], [-10, -3], [-10, 0], [-13, -8], [-7, -8], [-6, 3]],   // (list: who was on the Halcyon's list, and where a ship can put down: game/the-list.js)
        at: RELAY_SPOTS.door, r: 6.5, time: 50, awayRate: 0.3, squadRate: 0.6, holding: 'CUTTING THE DOOR',
        overrun: 'CLEAR THE DOOR', unguarded: 'DOOR UNGUARDED', doneLine: 'THE DOOR IS OPEN', doneSub: 'Up the spire.',
        pulses: [ { grunt: 3, blaster: 2 }, { blaster: 2, grenadier: 1, lancer: 1 }, { grunt: 2, officer: 1, sniper: 1 }, { grunt: 2, brute: 1, blaster: 1 },
                  { grunt: 2, blaster: 2, bomber: 1 }, { grunt: 3, phalanx: 1 } ],
        every: [7, 10], cap: 11, from: [-Math.PI + 0.3, Math.PI - 0.3], aggro: 9 },
    ],
    done: all('The door is open, and the company is on the plinth. Whatever he is sending, it starts soon. Go up, brother. We hold the bottom.'),
  },

  // THE BROADCAST (the trooper's finale, Exegol's slot): hold the spire's foot while the order counts down, cut its three
  // uplinks, then the Marshal. Whatever becomes of him is asked after (data/campaign-trooper.js TROOPER_CHOICES).
  broadcast: {
    id: 'broadcast',
    title: 'THE BROADCAST',
    campaignOnly: true,
    blurb: 'hold the spire, cut the uplinks before the order goes out, and face the Marshal',
    level: { name: 'MISSION — THE BROADCAST', sub: all('The order goes out in minutes. Unless we stop it.'),
             arena: 84, floor: 0x3a3a40, fog: 0x22222e, sky: 0x0a0c14, layout: 'relay', waves: [], hazards: {} },
    start: [0, 4, Math.PI],
    kit: 9,
    grant: all([]),
    squad: 4, squadCap: 4, battle: true,
    foeLook: PURGE,
    objectives: [
      { kind: 'hold', title: 'HOLD THE SPIRE', music: 'battle',
        say: all('The broadcast is warming up. Every purge trooper he has is coming back down to stop us. Hold the foot of the spire.'),
        task: all('Hold the spire\'s door while the squad digs in'),
        twist: { kind: 'signal', first: 6, every: [16, 9], spd: 11, len: 34, daze: 6, reach: 2.6,
                 line: all('It freezes the squad. Get to them and shake them out of it.') },
        at: RELAY_SPOTS.door, r: 7, time: 55, awayRate: 0.3, squadRate: 0.6, holding: 'THE ORDER IS COUNTING DOWN',
        overrun: 'CLEAR THE DOOR', unguarded: 'DOOR UNGUARDED', doneLine: 'THEY BREAK', doneSub: 'Now the uplinks.',
        // THE OPEN CHANNEL: the Jedi's The Open Door is this same minute, from the other end (data/open-door.js). Nobody here knows who he is
        chat: [ { when: 16, lines: [sexton('Open channel. Whoever is up there. I have thirty-one men who can hear it. Hurry.')] },
                { when: 30, lines: [{ who: 'YOU', say: 'Who is this?' }, sexton('Nobody you would find on a list. There are four hundred people behind me. Hurry.')] } ],
        pulses: [ { grunt: 3, blaster: 2 }, { blaster: 2, grenadier: 2 }, { grunt: 2, officer: 1, sniper: 1, phalanx: 1 }, { grunt: 2, brute: 1, blaster: 2 },
                  { grunt: 3, lancer: 1, blaster: 1 }, { grunt: 2, bomber: 2, blaster: 1 } ],
        every: [6, 9], cap: 12, from: [-Math.PI / 2 - 1.2, -Math.PI / 2 + 1.2], aggro: 9 },
      { kind: 'sabotage', title: 'CUT THE UPLINKS', consoleName: 'UPLINK', consoleDone: 'CUT', music: 'infiltrate', start: [0, 8, 0],
        doneLine: 'THE SPIRE GOES DARK', doneSub: 'The order never leaves it.',
        chat: [{ when: 9, lines: [sexton('They have stopped where they stand. All of them. One has his rifle up.'), { who: 'YOU', say: 'Do not shoot him. We are nearly there.' }, sexton('Nobody here is shooting anybody.')] }],
        say: all('Three uplinks round the spire. Cut every one and the order has nowhere to go. Quick, brother. You can hear it starting.'),
        task: all('Stand at each uplink pylon to cut it'),
        consoles: [ { at: RELAY_SPOTS.pylons[0], guards: { grunt: 2, blaster: 1, sniper: 1 } },
                    { at: RELAY_SPOTS.pylons[1], guards: { blaster: 2, grenadier: 1, phalanx: 1 } },
                    { at: RELAY_SPOTS.pylons[2], guards: { grunt: 2, blaster: 2, officer: 1 } } ],
        time: 4, r: 2.6, hitLoss: 1.0,
        trickle: { every: 12, cap: 8, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI / 2 - 1.0, -Math.PI / 2 + 1.0] },
      // (game/lift-door.js, data/lift-door.js: the place is the spire's own door, so it says none)
      { kind: 'liftdoor', title: 'STACK UP AT THE LIFT DOOR', music: 'calm', tellAt: Infinity, start: [0, 0, 0], task: all('Stack up on the lift door with the squad') },
      { kind: 'duel', title: 'THE MARSHAL', start: [0, -4, 0], music: 'duel', captain: true,   // (captain: he is at your back in it)
        say: all('No more running, for either of you. Remember how he fights.'),
        task: all('Face the Marshal'),
        enter: all('The Marshal walks out of the lift. His helmet is off.'),
        // the trooper's final boss (boss/marshal.js): his own phases and moves on the final boss layer
        finale: 'marshal', foe: 'officer', dress: MARSHAL_BOSS.dress, name: 'THE MARSHAL', kicker: 'YOUR BATCH-BROTHER · THE LAST ORDER', scale: MARSHAL_BOSS.scale, tint: 0xc9a040, at: RELAY_SPOTS.duel,
        line: all('It is not the Empire\'s order, brother. It never was. It is older than all of us. I only wanted to hear the end of it.'),
        trickle: { every: 16, cap: 3, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8] },
    ],
    done: all('The Marshal is down, and the spire is quiet. But under it, something is still listening.'),
  },

  // TRIALS: the campaign's quiet one-on-ones between the battles (data/campaign.js). A master tests the hero before
  // teaching its form; for the Mando, a rival of the old clans. Stand-ins for now: built from today's duellists until the
  // seven forms' gatekeepers land, on the arenas their chapters borrow. `trial` keeps them off the Missions list until
  // the campaign has reached them.
  'trial-wall': {
    id: 'trial-wall', trial: true,
    title: { jedi: 'TRIAL OF THE WALL', mando: 'THE CHALLENGE' },
    blurb: 'a master tests you before it lets the younglings go',
    level: { name: 'TRIAL — THE HIDDEN REFUGE', sub: { jedi: 'The refuge\'s keeper has a question, and it asks with a blade.',
                                                     mando: 'A hunter of the old clans waits at the covert door.' },
             arena: 64, floor: 0x8a8478, fog: 0xa89098, sky: 0x2c3c66, layout: 'refuge', waves: [], hazards: {} },
    start: [0, 2, Math.PI],
    kit: 4,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'duel', title: { jedi: 'PASS THE WALL', mando: 'ANSWER THE CHALLENGE' }, music: 'duel',
        say: { jedi: 'The Wall barely strikes. It waits for you to tire. Push its guard open, and do not swing yourself empty.',
               mando: 'Kael hunts with a disruptor and a cord. Step off the line of either, and make them come to you.' },
        task: { jedi: 'Win the trial', mando: 'Win the challenge' },
        enter: { jedi: 'The keeper of the refuge steps into the light.', mando: 'The challenger draws.' }, kicker: 'TRIAL',
        line: { jedi: 'Show me you can hold a door.', mando: 'By the old custom.' },
        foe: 'acolyte', form: 'soresu', test: true, name: 'THE WALL', hp: 4, dmg: 0.9, scale: 1.06, tint: 0x3a7ad2, at: [0, -6],   // a Soresu master (data/foe-forms.js)
        duel: { block: 0.9, posture: 200, feint: 0.15, chain: 1, counter: 0.35 },
        rage: 0.4, rageDuel: { chain: 2, counter: 0.5 },
        // the door is drawn on the floor under it: take it, or draw it off it (game/twists/doorstep.js)
        twist: { kind: 'doorstep', name: { jedi: 'ITS DOOR', mando: 'THE OLD CUSTOM' }, kicker: { jedi: 'TRIAL', mando: 'THE CHALLENGE' },
                 line: { jedi: 'Drive it out and hold the door, or draw it away.',
                         mando: 'Drive it out and hold the ring, or draw it away.' },
                 words: { mine: { jedi: 'HOLD THE DOOR', mando: 'HOLD THE RING' }, both: { jedi: 'DRIVE IT OUT OF THE DOOR', mando: 'DRIVE IT OUT OF THE RING' }, his: { jedi: 'TAKE ITS DOOR', mando: 'TAKE THE RING' } },
                 took: 'IT GIVES GROUND', wonName: { jedi: 'THE DOOR IS YOURS', mando: 'THE RING IS YOURS' }, won: { jedi: 'It asked you to show it. You showed it.', mando: 'By the old custom, that is enough.' } },
        hero: { mando: { foe: 'duelist', form: null, name: 'THE CHALLENGER', scale: 1, tint: 0x7a5a3a, line: 'By the old custom.' } } },
    ],
    done: { jedi: 'The Wall steps aside. The younglings are yours to keep now.',
            mando: 'The challenge is answered. The foundlings follow you now. This is the Way.' },
  },

  'trial-acrobat': {
    id: 'trial-acrobat', trial: true,
    title: { jedi: 'TRIAL OF THE ACROBAT', mando: 'THE JET ACE' },
    blurb: 'the master you freed wants to see what you are',
    level: { name: 'TRIAL — THE PRISON YARD ON LOTHAL', sub: { jedi: 'The Acrobat is free, and restless.', mando: 'The ace is free, and wants a word.' },
             arena: 60, floor: 0x6a6e72, fog: 0xc8c4a0, sky: 0x3e6aa8, layout: 'prison', waves: [], hazards: {} },
    start: [0, 16, Math.PI],
    kit: 5,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'duel', title: { jedi: 'KEEP UP WITH THE ACROBAT', mando: 'GROUND THE ACE' }, music: 'duel',
        say: { jedi: 'It strikes from the air and is gone before you answer. Catch the landing, then punish it while it breathes.',
               mando: 'Two blasters and a jetpack, and never still. Let her come in, then don\'t let her leave.' },
        task: { jedi: 'Win the trial', mando: 'Win the fight' },
        enter: { jedi: 'Something drops off the guard tower and lands without a sound.', mando: 'The ace drops in from the guard walk.' }, kicker: 'TRIAL',
        line: { jedi: 'Too slow. Again.', mando: 'Let\'s see the armour move.' },
        foe: 'acolyte', form: 'ataru', test: true, name: 'THE ACROBAT', hp: 3.6, dmg: 1.0, scale: 1.0, tint: 0x3ad28a, at: [0, -6],   // an Ataru master
        duel: { feint: 0.4, chain: 3, counter: 0.4 },
        rage: 0.5, rageDuel: { chain: 3, delay: 0.3, feint: 0.45 },   // (BALANCE: as Sera's)
        twist: { kind: 'tag', name: 'KEEP UP', tag: 'CATCH IT', line: 'Reach it before the ring closes.' },
        hero: { mando: { foe: 'lancer', form: null, name: 'THE JET ACE', scale: 1.15, tint: 0xd2a03a,
                         twist: { kind: 'tag', air: 4.4, col: 0xffb050, marks: [0.78, 0.45], name: 'THE JETS', kicker: 'SKYE',
                                  line: 'Fly up after it, or shoot it down before it dives.' } } } },
    ],
    done: { jedi: 'The Acrobat laughs for the first time in a year. It will come.',
            mando: 'The ace is with us. This is the Way.' },
  },

  'trial-knight': {
    id: 'trial-knight', trial: true,
    title: { jedi: 'TRIAL OF THE KNIGHT', mando: 'THE CLAN CHAMPION', trooper: 'TRIAL OF THE KNIGHT' },
    blurb: 'a general tests you blade to blade',
    level: { name: 'TRIAL — THE LAST HANGAR ON HOTH', sub: { jedi: 'The line held. The Knight is waiting.', mando: 'The champion is waiting.', trooper: 'The line held. The General is waiting.' },
             arena: 60, floor: 0x8a98aa, fog: 0x3a4658, sky: 0x0e1218, layout: 'hangar', waves: [], hazards: {} },
    start: [0, 14, Math.PI],
    kit: 6,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    objectives: [
      { kind: 'duel', title: { jedi: 'MATCH GENERAL KAST', mando: 'BEST THE CHAMPION', trooper: 'MATCH GENERAL KAST' }, music: 'duel',
        say: { jedi: 'It meets every careless block with a riposte. Parry, don\'t block, and answer it in kind.',
               mando: 'Beskar like yours, and a repeater on one arm. Keep moving while the barrels turn, and get in when they stop.',
               trooper: 'She turns bolts, brother, and she taught you half of what you know. Block late, step in when her guard opens, and do not let her set the pace.' },
        task: { jedi: 'Win the trial', mando: 'Win the fight', trooper: 'Win the trial' },
        enter: { jedi: 'The Knight walks out past the last transport.', mando: 'The champion steps out past the last transport.', trooper: 'The General walks out past the last transport.' }, kicker: 'TRIAL',
        line: { jedi: 'Show me what you learned out there.', mando: 'Beskar to beskar.', trooper: 'Show me you still ask questions, trooper.' },
        foe: 'acolyte', form: 'djemso', test: true, name: 'THE KNIGHT', hp: 4, dmg: 1, scale: 1.08, tint: 0xd2b23a, at: [0, -8],   // a Djem So master
        duel: { block: 0.72, posture: 160, feint: 0.3, chain: 2, counter: 0.55 },
        rage: 0.45, rageDuel: { chain: 3, counter: 0.6 },   // (BALANCE: was hp 4.5, dmg 1.1, block 0.75, counter 0.7 / 0.72: a trial, not the hardest duel of the act)
        twist: { kind: 'threecuts', kicker: { jedi: 'KAST SALUTES', mando: 'BRAKKA SALUTES', trooper: 'KAST SALUTES' },
                 line: { jedi: 'Each one is called first. Parry them or slip them.', mando: 'Each one is called first. Block them or get clear.' },
                 well: { jedi: 'Three cuts, and not one of them touched you.', mando: 'Three blows, and not one of them landed.' } },
        hero: { trooper: {}, mando: { foe: 'duelist', form: null, name: 'THE CLAN CHAMPION', tint: 0x6a7a8a, hp: 4.5, dmg: 1.1,
                         duel: { block: 0.75, posture: 160, feint: 0.3, chain: 2, counter: 0.7 }, rageDuel: { chain: 3, counter: 0.72 } } } },
    ],
    done: { jedi: 'The Knight sheathes its blade. Where you go now, it goes too.',
            trooper: 'Kast lowers her blade. Her line is your line now.',
            mando: 'The champion stands with you. The clan is whole again. This is the Way.' },
  },
};

// THE MANDALORIAN'S PROLOGUE: the night Rook was found, and one finding day five years on (data/missions-finding.js)
Object.assign(MISSIONS, FINDING_MISSIONS);

// ACT IV · THE SITH GATE: its missions (data/missions-gate.js), on their own shelf (data/mission-groups.js)
Object.assign(MISSIONS, GATE_MISSIONS);
// ...and boarding the Buyer's warship over Jedha (data/missions-boarding.js), on the same shelf
Object.assign(MISSIONS, BOARDING_MISSIONS);
// UNDER THE ICE, and the battle over it: only ever played as side missions (data/side-quests.js)
Object.assign(MISSIONS, HOTH_MISSIONS);
Object.assign(MISSIONS, LAST_FERRY);
// ...and the chase on speeders (data/missions-ride.js)
Object.assign(MISSIONS, RIDE_MISSIONS);

// SPEARHEAD ON THE ROAD TO THE CITADEL (the campaign's chapter 12): the Grass Sea battle's plan and fight, laid on
// Exegol's ash (BATTLE_WORLDS.approach) and told in the last act's words. Campaign only: the Missions list keeps the
// Grass Sea one.
{
  const S = MISSIONS.strike, sayAt = (i, say) => ({ ...S.objectives[i], say });
  MISSIONS['strike-exegol'] = { ...S, id: 'strike-exegol', campaignOnly: true,
    level: { ...S.level, layout: 'approach', name: 'MISSION — THE ROAD TO THE CITADEL',
             sub: 'His last army holds the road to the Citadel. Break its line and take the gate.' },
    objectives: [
      sayAt(0, { jedi: 'Every master you found is with you, and the troopers who held Hoth. Their line will not move while something holds it together: an officer, a gun, a shield. Take that away, and the army goes forward with you.',
                 mando: 'The whole clan rides with you. Something\'s holding their line up: an officer, a gun, a shield. Take it out, and the clan takes the ground.' }),
      sayAt(1, { jedi: 'The Citadel\'s gate is open and his army is pouring out of it. Hold it. The gunships are on their way. If a blade comes for you, meet it. The squad will hold the gate.',
                 mando: 'The Citadel gate\'s ours if we can keep it. Gunships are on the way. Your clan will hold it when you have to go hunting.' }),
      { ...sayAt(2, { jedi: 'Vexis is emptying the Citadel at you, and the gate\'s warden is leading them out. The gunships are close. Get up on the rise with everyone you found, and hold it.',
                 mando: 'He\'s emptying the Citadel at us, and his warden\'s out in front. Gunships are close. Get up on the rise, and hold it.' }),
        // THE RISE, in the story (game/twists/getup.js): the crowd, his knees, and the strength he takes into the Citadel. The warden comes after it
        twist: { kind: 'getup', crowd: 0.2, group: { grunt: 6, blaster: 2 }, near: 9, count: 5, wait: 12, yaw: Math.PI, words: 'citadel',
                 line: 'They leave the road and the gate, and come for you.' } },
    ],
    done: { jedi: 'The road is open and the gate is ours. Vexis is waiting inside.',
            mando: 'The gate is down. The Magistrate is inside. This is the Way.' } };
}

// VAEL'S CHAINS without Ilsa (the Jedi struck her down at Khel Dar): nobody takes the third chain, and with no one
// reading the Citadel's guard rota the hold runs longer under heavier pulses.
{
  const C = MISSIONS.chains, [chain, hold, duel] = C.objectives;
  MISSIONS['chains-alone'] = { ...C, id: 'chains-alone',
    objectives: [
      { ...chain, say: 'Three chains, and nobody left who knows them. Stand at each anchor until it gives.',
        consoles: [ { at: [-16, -24], guards: { grunt: 2, blaster: 1, grenadier: 1 } }, ...chain.consoles ] },
      { ...hold, time: 55, cap: 12,
        pulses: [ ...hold.pulses, { grunt: 2, lancer: 1, phalanx: 1 } ] },
      duel,
    ] };
}

// THE MANDALORIAN'S STORY, re-staged on its own worlds (data/campaign-mando.js): the forge's plan and fight cut into the
// ice of Caldus (the meltworks), and the spearhead's on the iron plain before the Magistrate's citadel on Duren.
// Campaign only: the Missions list keeps the originals.
{
  const F = MISSIONS.forge;
  // THE MELTWORKS: the ice moon's own shape. The coolant valves first (its channels run on Caldus's meltwater: open
  // them all and the moulds crack as they cool), then the charges on the feeds, then out with the beskar before the ice comes in
  MISSIONS.meltworks = { ...F, id: 'meltworks', title: 'THE MELTWORKS', campaignOnly: true,
    blurb: 'open the coolant valves, charge the feeds, and run before the ice comes in',
    level: { ...F.level, layout: 'meltworks', name: 'MISSION — THE MELTWORKS ON CALDUS',
             sub: 'The covert\'s beskar, poured into moulds cut for children. Tear it down.' },
    objectives: [
      { kind: 'capture', title: 'OPEN THE COOLANT VALVES', music: 'battle', start: [0, 14, Math.PI],
        say: all('The meltworks runs on the moon\'s own ice. Three coolant valves round the floor. Open them all and the meltwater floods the moulds. Hot beskar and ice water: they crack. Each valve is guarded.'),
        task: all('Take and open each coolant valve'),
        r: 4.5, time: 6, postName: 'VALVE', doneLine: 'THE MOULDS ARE FLOODING', doneSub: 'Now charge the feeds.', aggro: 9,
        posts: [ { at: [-18, 1], guards: { grunt: 2, blaster: 1 } },
                 { at: [0, -17], guards: { grunt: 2, lancer: 1, grenadier: 1 } },
                 { at: [18, -1], guards: { grunt: 2, blaster: 1, officer: 1 } } ],
        trickle: { every: 15, cap: 6, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI + 0.3, -0.3] },
      { ...F.objectives[0], start: [14, 2, -Math.PI / 2], say: all('Three feeds into the meltworks. Charge every one, then get clear. Keep off the channels when they glow.') },
      // ESCAPE (game/endings.js): what beskar you can carry, and out before the ice comes in
      // (what is on that rack is Rook's last mark: data/trail.js mustafar. The ice only comes in once it has been read)
      { ...FORGE_RUN, title: 'BRING THE BESKAR HOME', start: [2, 20, 0], twist: { kind: 'flood', look: 'melt', line: all('The ice is in. The ship is at the south corner. Run.') },
        say: all('There is finished beskar on the north racks. Ash Hollow\'s, and ours. Bring back what you can carry.'),
        task: all('Take the beskar off the north racks, and get it to the ship'), prize: { kind: 'helms', at: FORGE_RUN.take }, takeStatus: 'TAKE THE BESKAR',
        pickup: { ...FORGE_RUN.pickup, rider: { who: 'youngling', seed: 4 }, look: { hull: 0x8c8e88, dark: 0x4a4e52, stripe: 0xd9a43a } }, doneLine: 'THE MELTWORKS IS GONE', doneSub: 'The beskar comes home.' },
    ],
    done: { ...F.done, mando: 'The meltworks are slag, and Rook was gone before you landed.' } };

  // THE IRON ROAD: the Magistrate's convoy runs for the citadel across the iron plain, the Iron Warden riding its rear.
  // Run it down (it stops twice for its rear guard to hold you off), and take the warden where it stops, at the gate.
  const S = MISSIONS['strike-exegol'], SW = GATE_WARDEN, IW = { hp: 6, ...SW.hero.mando }, TR = { every: 12, cap: 4, group: { grunt: 2, blaster: 1 } };
  // where the three trucks end up, last one first (game/twists/convoy.js): either side of the road, short of the gate
  const IRON_WRECKS = [{ x: 10, z: -34, yaw: 2.71, side: 1 }, { x: -4.8, z: -36, yaw: -2.24, side: 1 }, { x: 4.2, z: -38.6, yaw: 2.54, side: -1 }];
  MISSIONS['iron-road'] = { ...S, id: 'iron-road', title: 'THE IRON ROAD', campaignOnly: true, battle: false, squad: 2,
    blurb: 'run down the Magistrate\'s convoy across the iron plain, and take its warden at the gate',
    level: { ...S.level, layout: 'ironroad', name: 'MISSION — THE IRON ROAD',
             sub: 'His last convoy is running for the Iron Citadel. Run it down before it reaches the gate.' },
    start: [-24, 46, Math.PI],
    // the convoy's run: off the landing field's west end, through the gap in the first ridges, past the walker's hull,
    // round the crater, down past the southern ridges and in at the outpost's gate
    route: [[[-24, 38], [-16, 29.3], [-4, 26.3], [4, 22], [5, 12], [6, 3], [18, -7], [13, -24], [2, -31], [0, -44]]],
    quarry: all({ foe: 'duelist', name: 'THE IRON WARDEN', kicker: 'RIDING THE MAGISTRATE\'S CONVOY', tint: IW.tint, scale: 1.1 }),
    objectives: [
      { kind: 'pursuit', leg: 0, title: 'RUN DOWN THE CONVOY',
        say: all('The Magistrate\'s convoy is running for the citadel with the Iron Warden on its tail. Don\'t let it reach the gate. Keep it in sight. When it stops, its rear guard holds the road. Go through them.'),
        task: all('Keep the Iron Warden in sight'),
        sight: 34, lost: 6, shove: 4.6,
        twist: { kind: 'convoy', gap: 9, stop: 24, every: 3.4, shells: 4, r: 2.1, dmg: 14, out: 7, name: 'THE CONVOY', kicker: 'THE LAST TRUCK HAS A GUN',
                 line: all('It shells the road behind it. Weave, or shoot the gun out.'),
                 found: 'THE CLAN HITS THE CONVOY', foot: all('Stand clear of the trucks. The warden is on foot.'), wrecks: IRON_WRECKS },
        pace: [[-6, 12.2], [5, 11.6], [10, 10.8], [16, 9.6], [24, 8.4], [36, 6.8]],
        standoff: [ { at: [6, 3], spots: [[0, 8], [12, 8], [2, -4], [11, -2]], group: { grunt: 2, blaster: 2, lancer: 1 } },
                    { at: [13, -24], spots: [[8, -20], [18, -20], [8, -28], [18, -29]], group: { grunt: 2, phalanx: 1, grenadier: 1, blaster: 1 } } ],
        ambush: [ { at: [4, 22], spots: [[-6, 18], [12, 26], [-2, 30]], group: { grunt: 2, blaster: 1 } },
                  { at: [2, -31], spots: [[-8, -34], [10, -34], [-6, -26]], group: { grunt: 2, sniper: 1, officer: 1 } } ] },
      { kind: 'duel', quarry: true, title: 'DEFEAT THE IRON WARDEN', twist: { kind: 'convoy', after: 1, wrecks: IRON_WRECKS },
        say: all('The gate is shut in its face. It has to come through you. The clan has the convoy. The warden is yours. Mind the fire, and what is on that jetpack.'),
        task: all('Win the duel while the clan holds'),
        hp: IW.hp, dmg: SW.dmg, duel: IW.duel, rage: SW.rage, rageDuel: SW.rageDuel,
        trickle: TR, from: [-Math.PI + 0.35, -0.35] },
    ],
    done: { ...S.done, mando: 'The convoy is burning on the road, at the citadel\'s own gate. The Magistrate is behind it, and so is Rook. This is the Way.' } };
}

// CROSSED OUT, the story from the Sith side (data/the-lamp.js)
MISSIONS[LAMP_MISSION.id] = LAMP_MISSION;
MISSIONS[QUIET_MISSION.id] = QUIET_MISSION;
MISSIONS[OTHER_MISSION.id] = OTHER_MISSION;
MISSIONS[ASH_MISSION.id] = ASH_MISSION;
MISSIONS[SEVEN_MISSION.id] = SEVEN_MISSION;
MISSIONS[CLERK_MISSION.id] = CLERK_MISSION;
MISSIONS[TOVE_MISSION.id] = TOVE_MISSION;
MISSIONS[HOUSE_MISSION.id] = HOUSE_MISSION; MISSIONS[KEEPER_MISSION.id] = KEEPER_MISSION; MISSIONS[COUNT_MISSION.id] = COUNT_MISSION; MISSIONS[VNIGHT_MISSION.id] = VNIGHT_MISSION; MISSIONS[THIRTY_MISSION.id] = THIRTY_MISSION; MISSIONS[STAYS_MISSION.id] = STAYS_MISSION; MISSIONS[SHIPS_MISSION.id] = SHIPS_MISSION; MISSIONS[NIGHTS_MISSION.id] = NIGHTS_MISSION; MISSIONS[ROAD_MISSION.id] = ROAD_MISSION; MISSIONS[CHAIR_MISSION.id] = CHAIR_MISSION; for (const m of LAST_MISSIONS) MISSIONS[m.id] = m;

// THE JEDI'S STORY, where it plays a mission its own way (data/missions-jedi.js)
Object.assign(MISSIONS, jediMissions(MISSIONS));
MISSIONS[JEDHA_ID] = jedhaSix(MISSIONS);
MISSIONS[SPEAR_ID] = spearSix(MISSIONS);
MISSIONS[CHAINS_SIX] = chainsSix(MISSIONS);
MISSIONS[KNIGHT_STAYS] = knightStays(MISSIONS); MISSIONS[KNIGHT_SHIPS] = knightShips(MISSIONS); MISSIONS[KNIGHT_NIGHTS] = knightNights(MISSIONS); MISSIONS[KNIGHT_MIDDLE] = knightMiddle(MISSIONS); MISSIONS[KNIGHT_CHAIR] = knightChair(MISSIONS); for (const m of knightEnds(MISSIONS)) MISSIONS[m.id] = m;   // (and a Knight who crossed the other way: data/knight-road.js)
MISSIONS[THRONE_SIX] = throneSix(MISSIONS);
for (const m of END_MISSIONS) MISSIONS[m.id] = m;
MISSIONS[DOOR_ID] = doorSix(MISSIONS);   // (and the same morning, for a Six who walked away)

// SIX'S WORDS in the missions that are theirs too (data/six-missions.js)
wearSix(MISSIONS);
