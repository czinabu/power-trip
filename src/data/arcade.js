// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ARCADE: random missions with no story. A contract is dealt from a seed: one to three objectives in a row, lifted out of a
// mission in data/missions.js (so it plays on that mission's map, at its spots), with its foes reshuffled, a threat level
// and sometimes a twist. The words are the arcade's own (DISPATCH), so nothing here leans on the campaigns: the
// story threads can rewrite their missions freely and the arcade follows whatever missions exist.
//
// A contract's id is 'arcade:<seed>'. The same seed always deals the same contract, so a co-op guest (and a reload)
// builds the exact mission the host is playing from its id alone. missionById resolves either kind of id.
//
// Tuning, all below: KIND (each objective kind's name and dispatch lines), FOE_TIERS (who can turn up at each threat),
// TWISTS (and the signature twists it deals from data/twist-deck.js), and the contract's shape in arcadeContract(). Threat runs 1 to 5: it sets the kit you start with (KIT_AT), how tough the
// foes are (FOE_TIER_AT, the waves-deep the foes are scaled as) and the duellists' health.

import { MISSIONS } from './missions.js';
import { recordOf } from '../state.js';
import { FRONTS } from './front.js';
import { isSideId, sideQuest } from './side-quests.js';
import { isRaidId, raidMission } from './raids.js';
import { dealTwists, deckName } from './twist-deck.js';
import { isRemixId, remixMission } from './remixes.js';
import { factionOf, factionOfLook, WAY_FACTIONS } from './factions.js';

export const ARCADE_VOICE = 'DISPATCH';
export const ARCADE_PREFIX = 'arcade:';
export const isArcadeId = (id) => typeof id === 'string' && id.startsWith(ARCADE_PREFIX);

// per objective kind: what a contract built around it is called, and what dispatch says as it begins (one line is
// picked per contract). { jedi, mando, trooper } where the heroes would say it differently
const KIND = {
  hold: { name: 'HOLD', titles: ['LAST STAND', 'HOLD THE LINE', 'NO GROUND GIVEN'],
    say: [ { jedi: 'Contract up. Hold that ground until the clock runs out. Nothing gets past you.', mando: 'Simple job. Hold the spot till the clock runs out. Nobody takes it.', trooper: 'Hold that position until the timer runs out. Nothing gets through, trooper.' },
           { jedi: 'They want this ground back. Stand in it, and keep standing in it.', mando: 'They want that ground. Make it cost them. Stay on it.', trooper: 'Dig in. The ground is ours until the clock says otherwise.' } ] },
  sabotage: { name: 'SLICE', titles: ['SILENT WIRES', 'CUT THE FEED', 'LIGHTS OUT'],
    say: [ { jedi: 'Consoles marked. Reach each one and stay on it until it is done. Getting hit slows you down.', mando: 'Marked targets. Stand on each one till it\'s done. Take a hit and you lose time.', trooper: 'Targets marked. Hold on each console until it\'s done. Incoming fire costs you progress.' },
           { jedi: 'Every console you finish is one less thing calling for help. Clear the guards first.', mando: 'Clear the guards, then work the console. Faster that way.', trooper: 'Clear the guards first, then slice. By the numbers.' } ] },
  capture: { name: 'TAKE', titles: ['BREAKTHROUGH', 'FLAG BY FLAG', 'PUSH FORWARD'],
    say: [ { jedi: 'Take the posts one at a time. A post only turns while no foe stands in it.', mando: 'Take their posts, one after another. Nobody of theirs standing in it, or it won\'t turn.', trooper: 'Take each post in turn. It won\'t turn while a hostile is inside.' },
           { jedi: 'Their line is a string of posts. Cut it one knot at a time.', mando: 'One post at a time. Clear it, hold it, move on.', trooper: 'Post by post. Clear, hold, advance.' } ] },
  duel: { name: 'DUEL', titles: ['A BLADE CALLED', 'ONE ON ONE', 'THE CHAMPION'],
    say: [ { jedi: 'Someone dangerous has asked for you by name. Read the blade, not the mask.', mando: 'One target, and it\'s good. Don\'t trade blows. Make it miss, then make it pay.', trooper: 'High-value hostile. Don\'t stand in front of it. Wear it down.' },
           { jedi: 'A duel, and nothing else. Patience wins this one.', mando: 'Big bounty, one fight. Keep moving.', trooper: 'Single target. Keep your distance and keep firing.' } ] },
  escort: { name: 'ESCORT', titles: ['SAFE PASSAGE', 'PRECIOUS CARGO', 'THE LONG WALK'],
    say: [ { jedi: 'Walk it through. It stops when anything gets close to it, so clear the way ahead.', mando: 'Package walks, you clear the road. It freezes when anyone gets near it.', trooper: 'Escort duty. It halts under fire, so keep the route clear.' },
           { jedi: 'It cannot fight. You can. Stay close and keep its path clear.', mando: 'It can\'t shoot back. You can. Stay near it.', trooper: 'Stay on the package. If it drops, we start over.' } ] },
  ride: { name: 'SPEEDERS', titles: ['FULL THROTTLE', 'NO BRAKES', 'EAT MY DUST'],
    say: [ { jedi: 'One road, and you are not walking it. Steer into them before they steer into you.', mando: 'Speeders. Ride them into the walls and you can save the ammunition.', trooper: 'Mounted pursuit. Use the terrain. The walls are on our side.' },
           { jedi: 'Watch the road first and the riders second.', mando: 'Eyes on the road. The rocks shoot better than they do.', trooper: 'Rocks first, riders second.' } ] },
  walker: { name: 'WALKER', titles: ['BRING IT DOWN', 'THE BIG ONE', 'TRIP THE GIANT'],
    say: [ { jedi: 'A walker, heading for the line. Run a cable round one leg, then the next, until three are tied together. Then set a charge on its neck.', mando: 'Walker on the field. Cable three legs together, then a charge on the neck. Watch its feet.', trooper: 'Walker inbound. One tow cable, three legs tied together, then a charge on its neck. Stay out from under it.' },
           { jedi: 'It is big, not clever. Stay off its feet and work the tow points.', mando: 'Big target. Trip it, then finish it.', trooper: 'Trip it, drop it, then the neck charge. By the numbers.' } ] },
  pursuit: { name: 'CHASE', titles: ['RUN IT DOWN', 'NO ESCAPE', 'THE HUNT'],
    say: [ { jedi: 'It is running. Keep it in sight. Over the cover, not around it.', mando: 'Runner. Don\'t lose sight of it. Go over things, not around them.', trooper: 'Target is running. Keep eyes on it at all times.' },
           { jedi: 'Stay on its heels. Look for the shortcuts.', mando: 'Chase it down. Shortcuts are marked.', trooper: 'Pursue. Take the marked shortcuts if you can.' } ] },
  infiltrate: { name: 'SNEAK', titles: ['GHOST', 'NOT A SOUND', 'IN AND OUT'],
    say: [ { jedi: 'Get in unseen. Stay out of their sight lines, and turn a guard away when you need to.', mando: 'Quiet job. Stay out of their eyes. Anyone in your way, take him from behind.', trooper: 'Recon job. Stay out of their sight. The squad holds back, and the smoke is yours.' },
           { jedi: 'They will not fail you for being seen. They will just send everyone.', mando: 'Get spotted and the whole place comes down on you. Don\'t.', trooper: 'If the alarm goes, it\'s a fight. Better it doesn\'t.' } ] },
  advance: { name: 'BREAK IN', titles: ['UP THE MIDDLE', 'BREAK THE LINE', 'THROUGH THE DOORS'],
    say: [ { jedi: 'Fight your way across, then open the way in. They will come at you in groups.', mando: 'Cross the ground, blow the door. They come in groups.', trooper: 'Advance and breach. Expect them in groups.' },
           { jedi: 'There is only one way in, and they are standing in it.', mando: 'One way in. They\'re in it. Move them.', trooper: 'One way in. Push through it.' } ] },
  flee: { name: 'ESCAPE', titles: ['OUT OF TIME', 'DO NOT LOOK BACK', 'THE LONG WAY UP'],
    say: [ { jedi: 'Take it and go. The place will not stand for long once you do.', mando: 'Grab it and run. The roof won\'t wait.', trooper: 'Secure the item and get out. The structure is failing.' },
           { jedi: 'Once it is in your hands, do not stop climbing.', mando: 'Once you\'ve got it, don\'t stop.', trooper: 'Pick up and move. No stops.' } ] },
  front: { name: 'THE FRONT', titles: ['THE LINE MOVES', 'OVER THE TOP', 'RIDGE BY RIDGE'],
    say: [ { jedi: 'Two armies, and neither can move. Break what holds their line together, stretch by stretch, and yours will take the ground.', mando: 'Big fight, going nowhere. Something holds each piece of their line up. Take it out, and ours move.', trooper: 'The line is stuck. Find what holds each stretch of theirs together and knock it out. The company does the rest.' },
           { jedi: 'An officer, a gun, a shield. Each stretch of their line leans on one. Take it away.', mando: 'Officer, gun or shield. Every stretch leans on one. Go get it.', trooper: 'Officer, gun or shield. Take out whichever holds the stretch, and listen for their horn.' } ] },
  // (a front you hold: data/front.js FRONTS.x.hold)
  frontHold: { name: 'HOLD THE LINE', titles: ['END TO END', 'THE LINE HOLDS', 'THEY COME AT DAWN'],
    say: [ { jedi: 'They will come at the trench from end to end. Your men can hold most of it. Be where they cannot.', mando: 'They\'re coming at the whole trench. Our people hold most of it. You take the part that\'s breaking.', trooper: 'Expect them all along the trench. The company holds most of it. Go where it bends.' },
           { jedi: 'Listen for the horn. If a stretch falls, take it back. Or cross the snow and end it where it starts.', mando: 'Listen for the horn. Lose a stretch, take it back. Or go out there and drop whoever\'s sending them.', trooper: 'Horn means they\'re coming. Lose a stretch, retake it. Or push out and drop whoever is sending them.' } ] },
  extract: { name: 'EXTRACT', titles: ['GRAB AND GO', 'LAST SHIP OUT', 'WHEELS UP'],
    say: [ { jedi: 'Take it, then get to the landing zone. Everyone will come. The ship will not be long.', mando: 'Grab it, get to the landing zone, stay alive till the ship\'s down.', trooper: 'Secure the package and get to the landing zone. Expect everyone. Hold for pickup.' },
           { jedi: 'Taking it is easy. Leaving with it is the contract.', mando: 'Easy to take. Hard to leave with.', trooper: 'The pickup is the easy part. Hold the landing zone until the ship is down.' } ] },
};
const wordsFor = (o) => o.kind === 'front' && FRONTS[o.map].hold ? 'frontHold' : o.kind;
export const kindName = (k) => (KIND[k] || {}).name || String(k).toUpperCase();

// who can turn up, by threat (each tier adds to the one before)
const FOE_TIERS = [
  ['grunt', 'blaster'],
  ['officer', 'lancer', 'flyer'],
  ['grenadier', 'duelist', 'phalanx', 'bomber'],
  ['brute', 'sniper'],
  ['acolyte'],
];
const DUELLISTS = { acolyte: 1, duelist: 1 };   // the blades among them (reroll keeps a group to one or two)
const KIT_AT = [3, 4, 5, 6, 7];             // the kit a contract hands you (data/store.js stages), by threat
const FOE_TIER_AT = [0, 1, 3, 5, 7];       // how many waves deep its foes are scaled, by threat (enemies/elites.js)
const DUEL_HP_AT = [0.75, 0.9, 1.0, 1.15, 1.3];   // a duellist's health, times its mission's
const SIDE_ODDS = 0.55;                    // how often somebody else's troops stand in for the Empire's (data/factions.js)

// a twist: a few contracts come with one (the card and the details say which)
export const TWISTS = {
  veterans: { name: 'VETERANS', line: 'Its foes are tougher and come elite more often.' },
  swarm:    { name: 'SWARM', line: 'Every group that comes for you is bigger.' },
  glass:    { name: 'GLASS CANNON', line: 'Foes hit a third harder. So do you: the kit is a step ahead.' },
};

// the arcade's lines when a contract is won
const DONE = [ { jedi: 'Contract complete. Another is waiting when you are.', mando: 'Job done. Payment\'s on its way. Another one\'s up.', trooper: 'Objective complete. Good work, trooper.' },
               { jedi: 'Well fought. Dispatch has more where that came from.', mando: 'Clean work. There\'s always another job.', trooper: 'Mission accomplished. Stand by for the next one.' } ];

/* ---------- seeded dice ---------- */
export function dice(seed){   // mulberry32: the same seed rolls the same numbers on every machine
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (n) => Math.floor(r() * n);
  r.pick = (list) => list[r.int(list.length)];
  return r;
}
export const newSeed = () => (Math.random() * 0x7fffffff) >>> 0 || 1;

/* ---------- dealing a contract ---------- */
// the missions the arcade deals from: every mission that stands on its own (a campaign-only copy plays the same map as
// its original, so it's left out)
const pool = () => Object.values(MISSIONS).filter(m => !m.campaignOnly && m.objectives && m.objectives.length);
// where a contract can begin: the mission's first objective, or a later one that says where a retry of it begins
// (a chase leg or an escort leg needs its own start; a hold, a slice, a take or a duel plays from the mission's start).
// The quarry's duel needs the chase before it, so it never opens a contract
// what only a story has: an objective that is a scene of its own, and the twists with somebody of the story's in them
const STORY_KINDS = new Set(['snatch', 'brothers', 'ramp', 'loose', 'corps', 'word', 'liftdoor']), STORY_TWISTS = new Set(['calls', 'plates', 'tells']);
function canOpen(m, i){
  const o = m.objectives[i];
  if (STORY_KINDS.has(o.kind)) return false;
  if (o.quarry || (o.kind === 'advance' && !o.groups)) return false;   // (nor does a quiet stretch: there's nobody in it)
  return i === 0 || !!o.start || (o.kind !== 'pursuit' && o.kind !== 'escort');
}
const place = (m) => m.level.name.replace(/^[A-Z ]+\s*—\s*/, '');
const clone = (v) => JSON.parse(JSON.stringify(v));   // missions are plain data (numbers, strings, arrays)

// a group of foes ({ type: count }) reshuffled for the threat: about half its troops swapped for others from the tiers
// open at that threat, the count kept (one more each with SWARM)
function reroll(g, r, threat, swarm){
  const open = FOE_TIERS.slice(0, threat).flat(), out = {};
  let n = 0;
  for (const t in g) for (let k = 0; k < g[t]; k++){ const pick = r() < 0.5 ? r.pick(open) : t; out[pick] = (out[pick] || 0) + 1; n++; }
  if (swarm){ const add = Math.max(1, Math.round(n * 0.3)); for (let k = 0; k < add; k++){ const t = r.pick(open); out[t] = (out[t] || 0) + 1; } }
  // at most one acolyte and two duellists in all to a group (a pack of blades is the fight that overwhelms: data/enemies.js
  // ENGAGE.duelSlots); the rest become other troops open at this threat, the count kept
  const troops = open.filter(t => !DUELLISTS[t]);
  for (const [t, most] of [['acolyte', 1], ['duelist', 2 - Math.min(1, out.acolyte || 0)]])
    while ((out[t] || 0) > most){ out[t]--; const o = r.pick(troops); out[o] = (out[o] || 0) + 1; }
  for (const t in out) if (!out[t]) delete out[t];
  return out;
}
function rerollObjective(o, r, threat, swarm){
  const G2 = (g) => g ? reroll(g, r, threat, swarm) : g;
  if (o.guards && !Array.isArray(o.guards)) o.guards = G2(o.guards);   // (an extract's, round the prize)
  for (const list of [o.consoles, o.posts]) if (list) for (const p of list) p.guards = G2(p.guards);
  if (o.groups) for (const p of o.groups) p.group = G2(p.group);
  if (o.pulses) o.pulses = o.pulses.map(G2);
  if (o.trickle) o.trickle.group = G2(o.trickle.group);
  if (o.drop) o.drop.group = G2(o.drop.group);
  if (o.crew) o.crew = G2(o.crew);
  for (const list of [o.ambush, o.standoff]) if (list) for (const a of list) a.group = G2(a.group);
  if (o.alarm){ o.alarm.group = G2(o.alarm.group); if (o.alarm.trickle) o.alarm.trickle.group = G2(o.alarm.trickle.group); }
  if (o.guards && Array.isArray(o.guards)){   // an infiltrate's guards on their beats: about half swapped, for troops that walk a beat
    const walkers = FOE_TIERS.slice(0, threat).flat().filter(t => !DUELLISTS[t] && t !== 'flyer' && t !== 'bomber');
    for (const gd of o.guards) if (r() < 0.5) gd.type = r.pick(walkers);
  }
  if (o.kind === 'duel'){
    o.hp = (o.hp || 1) * DUEL_HP_AT[threat - 1];
    delete o.escape; delete o.escapeLine;   // an arcade duel is fought to the end
    if (o.hero) for (const h in o.hero){ if (o.hero[h].hp) o.hero[h].hp *= DUEL_HP_AT[threat - 1]; delete o.hero[h].escape; }
  }
}

const cache = new Map();
// the contract dealt from this seed, as a mission definition game/mission.js can run
export function arcadeContract(seed){
  seed = seed >>> 0;
  if (cache.has(seed)) return cache.get(seed);
  const r = dice(seed), missions = pool();
  if (!missions.length) return null;
  // the kind it opens with first (every kind as likely as the others, whichever missions have it: every mission ends
  // in a duel, so picking a mission first would deal mostly duels), then a mission and a spot where that kind begins
  const opens = missions.flatMap(m => m.objectives.map((o, i) => ({ m, i, kind: o.kind })).filter(x => canOpen(x.m, x.i)));
  const leads = [...new Set(opens.map(x => x.kind))];
  const lead0 = r.pick(leads), at = r.pick(opens.filter(x => x.kind === lead0));
  const src = at.m, from = at.i;
  const roll = r(), want = roll < 0.45 ? 1 : roll < 0.8 ? 2 : 3;
  let len = Math.min(want, src.objectives.length - from);
  { const last = src.objectives[from + len - 1]; if (last.kind === 'advance' && !last.groups && from + len < src.objectives.length) len++; }   // (and it doesn't end on one)
  while (len > 1 && STORY_KINDS.has(src.objectives[from + len - 1].kind)) len--;
  const threat = 1 + r.int(5);
  const tr = r();
  const twist = tr < 0.55 ? null : tr < 0.72 ? 'veterans' : tr < 0.88 ? 'swarm' : 'glass';
  const objectives = clone(src.objectives.slice(from, from + len)).map(o => {
    rerollObjective(o, r, threat, twist === 'swarm'); if (o.twist && STORY_TWISTS.has(o.twist.kind)) delete o.twist;
    o.say = r.pick((KIND[wordsFor(o)] || KIND.hold).say);
    return o;
  });
  // a SIGNATURE twist (data/twist-deck.js) on one of its objectives, more often the higher the threat; at threat 4 and 5
  // a contract of two or more objectives can carry two, each on its own objective
  const sigN = r() < 0.3 + threat * 0.1 ? (threat >= 4 && objectives.length > 1 && r() < 0.5 ? 2 : 1) : 0;
  const sig = dealTwists(objectives, src, r, sigN, objectives.map(o => o.twist && o.twist.kind).filter(Boolean));
  const lead = objectives[0], kinds = objectives.map(o => o.kind);
  const where = place(src);
  const def = {
    ...src,
    id: ARCADE_PREFIX + seed, arcade: true, seed, source: src.id, threat, twist, kinds, sig: sig.map(deckName),
    trial: false, campaignOnly: false, story: undefined, opening: undefined,
    title: r.pick((KIND[wordsFor(lead)] || KIND.hold).titles),
    place: where,
    blurb: objectives.map(o => kindName(wordsFor(o))).join(' · ').toLowerCase(),
    level: { ...src.level, name: 'CHALLENGE — ' + where, sub: lead.task || '' },   // (per hero, like a mission's own sub)
    start: lead.start || src.start,
    kit: KIT_AT[threat - 1] + (twist === 'glass' ? 1 : 0),
    foeTier: FOE_TIER_AT[threat - 1] + (twist === 'veterans' ? 3 : 0),
    dmgMul: twist === 'glass' ? 1.33 : 1,
    voice: ARCADE_VOICE,
    objectives,
    done: r.pick(DONE),
  };
  // whose troops they are (data/factions.js): the source mission's own when it has some, else about half the contracts
  // send a side with a way of fighting of its own in the Empire's place (rolled last: a seed's other dice stay as they fell)
  const side = src.foeLook ? factionOfLook(src.foeLook) || factionOf('empire') : r() < SIDE_ODDS ? r.pick(WAY_FACTIONS) : factionOf('empire');
  def.side = side.key; def.foeLook = side.look || undefined;
  cache.set(seed, def);
  return def;
}
// a story mission, an arcade contract, a side mission (data/side-quests.js) or a raid (data/raids.js), by id
export function missionById(id){
  if (MISSIONS[id]) return MISSIONS[id];
  if (isSideId(id)) return sideQuest(id);
  if (isRaidId(id)) return raidMission(id);
  if (isRemixId(id)) return remixMission(id);
  if (isArcadeId(id)){ const s = parseInt(id.slice(ARCADE_PREFIX.length), 10); if (s > 0) return arcadeContract(s); }
  return null;
}
export const randomArcadeId = () => ARCADE_PREFIX + newSeed();

/* ---------- the board: the Missions page's ARCADE shelf ---------- */
export const BOARD_SIZE = 6;
// six contracts from one board seed, dealt so the board shows a spread of mission types (no kind leads more than twice)
// and no two contracts from the same stretch of the same mission
export function arcadeBoard(boardSeed){
  const r = dice(boardSeed), out = [], lead = {}, seen = new Set();
  for (let tries = 0; out.length < BOARD_SIZE && tries < 60; tries++){
    const s = (r() * 0x7fffffff) >>> 0 || 1, c = arcadeContract(s);
    if (!c) break;
    const k = c.kinds[0], key = c.source + ':' + c.objectives[0].title;
    if ((lead[k] || 0) >= 2 || seen.has(key)) continue;
    lead[k] = (lead[k] || 0) + 1; seen.add(key); out.push(c);
  }
  return out;
}

/* ---------- how many this hero has won (the page's tally and the menu tile) ---------- */
export function arcadeWins(hero){ try { return parseInt(localStorage.getItem('sw_arcade_won_' + recordOf(hero)) || '0', 10) || 0; } catch(e){ return 0; } }
export function noteArcadeWin(hero){ try { localStorage.setItem('sw_arcade_won_' + recordOf(hero), String(arcadeWins(hero) + 1)); } catch(e){} }
