// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO ROUTES: each hero's own way through a map (docs/level-design.md, "A route for each hero"). Edit the numbers freely.
//
//   THE HIGH LINE     the Mandalorian: masts with a small deck, and a cable from one to the next, over the fight
//   THE FORCE PATH    the Jedi: it starts where the ground is cracked, and each piece of it after that tears out of the ground wherever he heads
//   SQUAD POSITIONS   the ARC trooper: marked spots round each place that matters, a squadmate sent to each
//
// They're placed by rule when a map is built (world/routes.js) round its STOPS: the places a mission sends you to, in
// order, or a ring of them where there's no mission. The masts and stones are part of the map, whoever you play; each is
// used by its own hero only (game/routes.js and one file a hero in game/routes/).

import { FRONTS } from './front.js';

/* no routes here: the long chase (it's a route already), the speeders' road (a level with `ride`), the Jedi's dojo (an open floor to spar on), Six's farmhouse (one room and nobody to fight), the hubs and the hero ships, the open zones */
export const NO_ROUTES = { layouts: ['pursuit', 'dojo', 'farmhouse'], names: /^(ty|km|mf|ac|sh|zo)[A-Z]/ };

export const STOPS = {
  merge: 9,            // two places nearer than this are one stop (m)
  max: 5,              // stops a map builds round
  ring: 0.46, count: 4,   // no mission: this many, this share of the half size out from the middle…
  far: 37,                // …but on ground wider than that allows, this far (m): a cable couldn't reach from one to the next
};

/* THE HIGH LINE (world/routes.js masts, game/routes/highline.js). deck: the deck's top · low: the same under a roof, by
   layout · half: the deck's half width · cable: the cable's height over the deck · hang: hands to feet · sag: share of the
   length · near: how far a mast stands from its stop (past the stop's own radius) · view: how far one looks out for a place
   · span: shortest and longest cable · gap: floor kept clear round the foot (a brute's width) · max: masts on a map under
   this many metres to its edge */
export const LINE = {
  deck: 8.2, low: { hangar: 5.8, underice: 5.8, throne: 6, frigate: 5.8, destroyer: 6, hall: 5.4, forge: 5.4, archiveRoute: 6.4 },
  half: 1.25, cable: 3.25, hang: 3.02, sag: 0.03, near: [4.5, 11], view: 15, span: [10, 34], apart: 10, gap: 1.9, keep: 2.6, max: [[31, 3], [38, 4], [60, 5], [1e9, 6]],
  // using it
  reach: 2.6,          // F this near the foot (m)
  winch: 1.15,         // s from the floor to the deck
  speed: 17, accel: 26,   // m/s along the cable, and how fast it gets there
  letGo: 0.75,         // share of the ride's speed kept by letting go
  fuel: 22,            // jet fuel a ride pays back
  roost: { fresh: 7, again: 14 },       // high ground: s of it on a deck you've just come to · s away before that deck is fresh again
  ranged: { after: 8, every: 6, fuse: 1.5, blastR: 2.4, dmg: 22 },   // sat on one deck this long with foes about: they lob a detonator up
};

/* THE FORCE PATH (world/routes.js paths, game/routes/forcepath.js). step: m between stones · half: a stone's half width
   · near: how far from its two stops it starts and ends · count: fewest and most stones · gap: floor kept clear round one
   · rise: their tops, from the end you raise it at (the last value holds) · thick: a stone's depth · over: the tallest thing
   a path may leap over · head: air a runner needs over the highest stone · low: under a roof, the lowest a path's top may be.
   The two ends of a line are where a run can start (cracked ground); the spots between are used again where he passes over one, and nothing shows there; the rest he raises himself, one
   ahead of his feet at a time, the way he's heading */
export const PATH = {
  step: 4.5, half: 0.95, near: 5.5, count: [4, 9], gap: 0.45, keep: 1.6, max: 4, thick: 0.75, over: 2.8, head: 2.8, low: 1.6,
  rise: [1.2, 2.3, 3.2, 3.8, 4.2],
  // using it
  reach: 2.4,          // F this near an end stone (m)
  cost: 12,            // Force to tear it up
  up: 0.5,             // s for the first to rise
  life: 5,             // s before a stone nobody has come to falls
  follow: 3.2,         // s a partner's stone bears you, waiting for them to raise the next
  hold: 1.6, drop: 0.32, fall: 0.42,   // s a stone bears you standing · s after you leave it before it lets go · s it takes to land
  hop: 11.5, arc: 0.85, wait: 0.05,    // the leap: m/s along it, m over the higher of the two stones, s of contact between leaps
  steer: 1.35,         // how far off a stone somebody else raised (rad) you may be heading and still be carried to it
  force: 3,            // Force back for each stone
  // the way he makes for himself
  most: 12,            // stones in one run (the last one's edge is amber)
  reachOut: [5, 4.2, 5.8, 6.6, 7.6],   // m to the next stone: the one it wants, then what it settles for round what's in the way
  bend: [0, 0.2, 0.4, 0.65, 0.95, 1.25],   // rad off the way he's heading it will bend to get by something, to either side
  look: 0.4,           // share of a leap gone before the next stone is raised (later: it follows him better, and comes up closer)
  turn: 0.45,          // heading this far (rad) off where the one ahead was raised for: it's let go, and another comes up
  again: 0.18,         // s between one tried and the next
  rush: 0.34,          // s for one of these to rise
  snap: 1.8,           // an old stone this near where one is wanted (m) is the one that comes up
  climb: { up: -0.12, down: 0.6, by: 0.9, most: [-2, 2.2] },   // looking up or down past these (G.pitch) takes the next stone higher or lower, by this, this far in all (m)
  wake: 1.1,           // online: s a stone left behind waits for whoever is following
  learn: 4,            // stones run that pass the lesson on it
  // fighting from them. KICK (E): the stone under him, at one foe. PUSH (F, with the Force Push itself): one bowled along the floor through all of them
  kick: { speed: 30, range: 28, bend: 7, wide: 0.75, cone: 0.72, dmg: 44, knock: 30, r: 2.4, splash: 18, every: 0.35, spring: 9, back: 0.35 },   // bend: how sharply it follows him (per s) · wide: how far off to one side it sets out (rad) · spring: up off it with nowhere to go (m/s) · back: this early in a leap it's the stone he's just left
  push: { speed: 25, far: 24, r: 2, dmg: 30, knock: 26 },
  rest: 6,             // s before it can be raised again
  throwR: 1.9, throwDmg: 14, landR: 2.2, landDmg: 34,   // foes on a stone as it's torn out of the floor · under one as it lands
};

/* SQUAD POSITIONS (world/routes.js posts, allies/stations.js the squad's side, game/routes/posts.js the trooper's). near:
   how far from the stop · apart: rad between two of one stop's, seen from it · per: at most this many a stop · max: on a
   map · low: how tall the thing one stands behind may be. Who's sent: the first free man on the kind's list */
export const POST = {
  near: [6, 13], apart: 1.1, per: 3, max: 9, cover: 1.5, low: [0.95, 1.3],
  kinds: {
    high:  { name: 'OVERWATCH', who: ['scout', 'rifle', 'heavy', 'medic'], does: 'HE SEES OVER THEIR COVER' },
    lane:  { name: 'GUN LINE',  who: ['heavy', 'rifle', 'scout', 'medic'], does: 'HIS FIRE PINS THEM' },
    flank: { name: 'FLANK',     who: ['rifle', 'scout', 'heavy', 'medic'], does: 'THE BIG ONES TURN ON HIM' },
  },
  // sending one
  show: 34,            // the positions round the nearest stop show when it's this near you (m)
  look: 0.09,          // how near your crosshair one has to be to be the one you mean (share of the screen's height)
  named: 3,            // times a kind says what it does before it's only its name
  run: 1.35, give: 15, // × his pace on the way there · s before he gives up on getting to one
  up: 1.3, down: 0.8, foot: 1.75, edge: 0.7,   // s up a mast on a line, and down again · how far off its post he hooks on, and stands once he's up (m)
  // on it
  take: 0.5, reach: 1.35,   // share of a hit he takes · × his range
  high: 1.4,           // OVERWATCH: × his damage
  pins: 0.5,           // the GUN LINE: share of his bolts that pin (a heavy's all do, wherever he is)
  draw: 6, again: 8,   // FLANK: s a big foe turns on him · s before it will again
  cross: 1.2,          // THE CROSSFIRE: what a foe two of them can both shoot takes, from anyone
  leave: 26, quiet: 1.5,    // you this far off (m), and nobody left there to shoot at for this long (s): he comes after you
};

/* what a way in is worth: coming at a stop by your own route opens the fight there, once an objective or wave */
export const ARRIVE = { r: 11, stun: 1.5, say: 'THEY DIDN\'T SEE THAT COMING', cross: 'CAUGHT IN A CROSSFIRE' };

/* the STOPS of a mission: every place it sends you to, in order (as laid out; world/routes.js moves them with the map).
   `def`: a mission (data/missions.js). A mission that is a duel and nothing else has none: the two of you are the map */
export function stopsOf(def){
  const out = [];
  if ((def.objectives || []).every(o => o.kind === 'duel')) return out;
  const put = (p, r = 4) => { if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) out.push([p[0], p[1], r]); };
  for (const o of def.objectives || []){
    for (const p of [...(o.posts || []), ...(o.consoles || []), ...(o.marks || [])]) put(p.at, o.r);
    if (Number.isFinite(o.door)) out.push({ door: o.door });   // (a door's place is the arena's own: world/doors.js)
    for (const p of o.by || []) put(p, 3);   // (a place worth a route on a long way round: a call for aid's own plan)
    if (o.kind === 'escort' && o.path) put(o.path[o.path.length - 1]);
    if (o.at) put(o.at, o.kind === 'duel' ? 4 : o.r);
    if (o.to) put(o.to, o.r);
    if (o.kind === 'front') for (const p of FRONTS[o.map].stops) put(p, 3);
  }
  return out;
}
