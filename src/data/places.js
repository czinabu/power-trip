// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PLACES, and the prize each one keeps: win every medal on every mission set there (data/medals.js: three a mission) and
// the hero takes a FINISH from it, worn over their own robes, beskar or clone armour in their own colours. A place counts the
// missions of the MISSIONS page only, never one that the campaign alone can play, and never a remix.
//
//   id        the place, and the finish's own drawing (player/model/finish.js FINISH)
//   nm        what the menus call it
//   missions  the missions set there, by id
//   heroes    only these heroes have it (left out: all three). Every mission of a place must be open to its heroes
//   name, line   the finish, and what is said of it
//   jedi: { name, line }   the Jedi's own finish from there, under the same id: what the place means to the Order, sewn or dyed
//                 into a robe (player/model/finish-jedi.js draws it). Any hero may have one; without it they take everyone's
// Add a place: a row here and a drawing of the same id in player/model/finish.js. It is then in APPEARANCE, on the PRIZES page,
// on its missions' cards and on the results screen by itself. A mission added to a place later never takes a finish back
// (game/profile.js keeps what was won).
// Leaf data only.

import { HUNT_FINISH } from './bounties.js';

export const PLACES = [
  { id: 'refuge', nm: 'THE HIDDEN REFUGE', missions: ['refuge', 'trial-wall'],
    name: 'Hidden star chart', line: 'The only map to the refuge. The Empire has looked right at it and never known.' },
  { id: 'jedha', nm: 'JEDHA', missions: ['vault', 'gate-wake', 'side:grave-knight'],
    name: 'Gold mend', line: 'Broken, and put back together with gold, the way the temple mends its bowls.',
    jedi: { name: 'The Order\'s mark', line: 'Sewn in gold, the way the temple wore it before it burned.' } },
  { id: 'mustafar', nm: 'MUSTAFAR', missions: ['academy', 'forge', 'side:forge-rekindled'],
    name: 'Lava cracks', line: 'Burned black in his forge. The cracks have not gone out.',
    jedi: { name: 'Ember hem', line: 'You walked into his forge for the children. Your robe caught, and you kept walking.' } },
  { id: 'lothal', nm: 'LOTHAL', missions: ['grassland', 'strike', 'trial-acrobat', 'breakout', 'side:temple-droid'],
    name: 'Wind on the grass', line: 'The Grass Sea on a windy day, drawn by someone who missed it.',
    jedi: { name: 'Loth-wolves', line: 'Copied off a cave wall on Lothal. The wolves knew the Jedi long before the Empire did.' } },
  { id: 'kheldar', nm: 'KHEL DAR', missions: ['pursuit', 'side:relic-thief', 'hardride'],
    name: 'Racing colours', line: 'The spaceport paints anyone who wins a chase through it.',
    jedi: { name: 'Healing kyber', line: 'A Sith makes a crystal bleed. It takes a Jedi to sit with it until it is clear again.' } },
  { id: 'tessaril', nm: 'TESSARIL', missions: ['pens', 'side:ledger-child'],
    name: 'Prison iron', line: 'Plate and rivets off the cell doors, numbers and all. They hold nobody now.',
    jedi: { name: 'The names', line: 'Every child who walked out of the pens, in the old letters, so that nobody loses them again.' } },
  { id: 'hoth', nm: 'HOTH', missions: ['icefront', 'trial-knight', 'side:long-trench'],
    name: 'Hoth frost', line: 'Ice from the long trench. It never quite melts.',
    jedi: { name: 'Enclave frost', line: 'From Kast\'s trench. The line stood in this cold until the last transport was away.' } },
  { id: 'jakku', nm: 'JAKKU', missions: ['graveyard', 'side:wreckers-toll'],
    name: 'Sand-scoured', line: 'Blasted pale by the dunes, with a stripe off a dead ship still showing.',
    jedi: { name: 'General\'s colours', line: 'The Republic\'s wheel. The Jedi wore it when they were generals, and half the wrecks here flew it.' } },
  { id: 'kamino', nm: 'KAMINO', missions: ['gate-order', 'side:drowned-holocron'],
    name: 'Running rain', line: 'It has rained on you since Tipoca City, wherever you go.',
    jedi: { name: 'Holocron', line: 'The pattern off the one you brought up out of Tipoca City. It still lights for you.' } },
  { id: 'exegol', nm: 'EXEGOL', missions: ['gate-vault', 'gate-heart'],
    name: 'Storm veins', line: 'You walked out from under that sky, and a little of it came with you.',
    jedi: { name: 'Those who came before', line: 'You were never the only Jedi in that room.' } },
  { id: 'fleet', nm: 'THE BUYER\'S FLEET', missions: ['gate-yard', 'gate-warship'],
    name: 'Hull lights', line: 'Plating off a star destroyer. Somebody is still awake in there.',
    jedi: { name: 'Shadow\'s weave', line: 'The Order\'s Shadows went where no Jedi could be seen. You walked aboard a star destroyer in this.' } },
  { id: 'holdfast', nm: 'THE CEDAR FOREST', missions: ['holdfast', 'side:forest-shrine'], heroes: ['mando'],
    name: 'Overgrown', line: 'Moss off the old fort\'s walls. The forest keeps what stands still.' },
];

// what the row is called for each hero, and its options as a bench lists parts (data/hero-benches.js). The ask carries its own
// missions: data/saber-parts.js reads it and has no imports
const LABEL = { jedi: 'ROBE FINISH', mando: 'BESKAR FINISH', trooper: 'ARMOUR FINISH' };
export const placesOf = (hero) => PLACES.filter(p => !p.heroes || p.heroes.includes(hero));
export const finishRow = (hero) => ({ id: 'world', label: LABEL[hero], kind: 'part', set: (p) => ({ world: p.id }),
  parts: [{ id: 'none', name: 'Plain' }, ...placesOf(hero).map(p => ({ id: p.id, name: p.name, line: p.line, ...p[hero], earn: { place: p.nm, of: p.missions, key: 'world:' + p.id } })), ...HUNT_FINISH.map(({ jedi, ...p }) => ({ ...p, ...(hero === 'jedi' ? jedi : null) }))] });   // (and the two that bounty hunts bring)
// the place a mission is set in, for this hero (or undefined)
export const placeOfMission = (id, hero) => placesOf(hero).find(p => p.missions.includes(id));
