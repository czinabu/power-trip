// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT AN APPRENTICE CAN WEAR: the looks the Padawan, the foundling and the trooper's second earn by growing up beside you, picked
// at their post (ui/apprentice-wardrobe.js) and worn wherever they are (allies/apprentice-wear.js). Looks only, never a number.
//
// A row: id · label · kind: 'hilt' or 'blade' where a tile shows the saber by itself, not them in it ·
// ic: its icon. Its first option is `own`: what they wear by themselves, growing up a stage at a time.
// An option: id · name ·
//   earn   every one of: stage (data/apprentices.js) · lessons: ids they know (data/tavi-lessons.js) · trial: 1, theirs is won ·
//          home: 1, the family's mission is won · xp: how much they have earned in all, fighting beside you
//   look   a partial look (player/model/appearance.js) laid over the stage's · blade: a lightsaber's colour ·
//   foe    the trooper's second is a squad figure (enemies/mesh.js): its cloth is the unit's paint, its variant the kit (pickVariant)
// A foundling's rules hold here (data/foundling.js): no chest or shoulder plate before they are a warrior of the clan.

const jedi = (parts, palette = {}, more = {}) => ({ jedi: { parts, palette, ...more } });
const hilt = (body, emitter, pommel) => ({ jedi: { hilt: { body, emitter, pommel } } });
const mando = (palette, parts = {}) => ({ mando: { palette, parts } });
const OWN = { id: 'own', name: 'Usual' };

export const WARDROBE = {
  jedi: [
    { id: 'clothes', ic: 'user', label: 'Clothes', options: [OWN,
      { id: 'traveller', name: 'Traveller', earn: { stage: 1 }, look: jedi({ robe: 'none', neck: 'scarf' }, { tunic: 0x9c7d58, tabard: 0x4a3a2c, robe: 0x7a4428, trim: 0x8a6a44 }) },
      { id: 'guardian', name: 'Guardian blue', earn: { lessons: ['back', 'both'] }, look: jedi({ robe: 'outer' }, { robe: 0x1e2a4a, tabard: 0x34466e, tunic: 0xd2c4a2, trim: 0x9aa4b0 }) },
      { id: 'consular', name: 'Consular green', earn: { lessons: ['hold', 'mercy'] }, look: jedi({ robe: 'outer' }, { robe: 0x24331f, tabard: 0x3e5236, tunic: 0xd8ccb0, trim: 0xb08a4a }) },
      { id: 'sentinel', name: 'Sentinel gold', earn: { lessons: ['slip', 'shadow'] }, look: jedi({ robe: 'outer' }, { robe: 0x6e5220, tabard: 0x3a2f22, tunic: 0xc9b48f, trim: 0xe0b040 }) },
      { id: 'homespun', name: 'Homespun', earn: { home: 1 }, look: jedi({ robe: 'none', neck: 'scarf' }, { tunic: 0xcbb79a, tabard: 0x8a4a2e, robe: 0x2e5a5a, trim: 0xb08a4a }) },
      { id: 'white', name: 'Knight\'s white', earn: { trial: 1 }, look: jedi({ robe: 'outer', robetrim: 'band' }, { robe: 0xcfc8b8, tabard: 0x8c7656, tunic: 0xe6e2d8, trim: 0xc99a3e }) },
      { id: 'armour', name: 'Battle plate', earn: { stage: 3, xp: 900 }, look: jedi({ torso: 'armour', plate: 'half', robe: 'none' }, { clonewar: 0xa9a294, tunic: 0x6e6a66, tabard: 0x3a2c22, trim: 0x3a5a8a }) },
    ] },
    { id: 'hair', ic: 'user', label: 'Hair', options: [OWN,
      { id: 'short', name: 'Short', earn: { stage: 1 }, look: jedi({ hair: 'short' }) },
      { id: 'coils', name: 'Coils', earn: { stage: 1 }, look: jedi({ hair: 'coils' }) },
      { id: 'locs', name: 'Locs', earn: { stage: 2 }, look: jedi({ hair: 'locs' }) },
      { id: 'long', name: 'Long', earn: { stage: 3 }, look: jedi({ hair: 'long' }) },
    ] },
    { id: 'hilt', ic: 'blade', label: 'Lightsaber', kind: 'hilt', options: [{ ...OWN, look: hilt('apprentice', 'plain', 'cap') },
      { id: 'corded', name: 'Corded', earn: { stage: 2 }, look: hilt('cord', 'stepped', 'knot') },
      { id: 'guard', name: 'Guardian', earn: { stage: 2, lessons: ['back'] }, look: hilt('guardian', 'shroud', 'weighted') },
      { id: 'carved', name: 'Carved', earn: { stage: 2, lessons: ['mercy'] }, look: hilt('willow', 'lotus', 'disc') },
      { id: 'quick', name: 'Sentinel', earn: { stage: 2, lessons: ['slip'] }, look: hilt('sentinel', 'swept', 'ring') },
      { id: 'lantern', name: 'Lantern', earn: { stage: 2, home: 1 }, look: hilt('pilgrim', 'seeker', 'lantern') },
      { id: 'knight', name: 'Temple', earn: { stage: 2, trial: 1 }, look: hilt('temple', 'crown', 'disc') },
    ] },
    { id: 'blade', ic: 'gem', label: 'Blade', kind: 'blade', options: [OWN,
      { id: 'blue', name: 'Blue', earn: { stage: 2 }, blade: 0x2f6bff },
      { id: 'green', name: 'Green', earn: { stage: 2 }, blade: 0x3cff62 },
      { id: 'yellow', name: 'Yellow', earn: { stage: 2, lessons: ['shadow'] }, blade: 0xffd23a },
      { id: 'teal', name: 'Teal', earn: { stage: 2, lessons: ['hold'] }, blade: 0x2affe0 },
      { id: 'amethyst', name: 'Amethyst', earn: { stage: 2, home: 1 }, blade: 0xa86bff },
      { id: 'silver', name: 'White', earn: { stage: 2, trial: 1 }, blade: 0xf0f4ff },
      { id: 'orange', name: 'Orange', earn: { stage: 3, xp: 900 }, blade: 0xffa030 },
    ] },
  ],
  mando: [
    { id: 'suit', ic: 'user', label: 'Flight suit', options: [OWN,
      { id: 'rust', name: 'Rust', earn: { stage: 1 }, look: mando({ suit: 0x5a3324, cloth: 0x8a4a2e }) },
      { id: 'forest', name: 'Forest', earn: { stage: 1 }, look: mando({ suit: 0x33432c, cloth: 0x5f6e45 }) },
      { id: 'sand', name: 'Sand', earn: { stage: 2 }, look: mando({ suit: 0x7d6a4c, cloth: 0x4d3623 }) },
      { id: 'night', name: 'Night', earn: { stage: 3 }, look: mando({ suit: 0x17181f, cloth: 0x2c2f35 }) },
    ] },
    { id: 'plate', ic: 'shield2', label: 'Plate', options: [OWN,
      { id: 'gunmetal', name: 'Gunmetal', earn: { stage: 1 }, look: mando({ beskar: 0x5c636c, beskar2: 0x3b4048 }) },
      { id: 'green', name: 'Hunter green', earn: { stage: 2 }, look: mando({ beskar: 0x5f6e45, beskar2: 0x7e4428 }) },
      { id: 'blue', name: 'Night Owl blue', earn: { stage: 2 }, look: mando({ beskar: 0x3e5f8a, beskar2: 0xaab4c0 }) },
      { id: 'red', name: 'Clan red', earn: { stage: 3 }, look: mando({ beskar: 0x8a2a26, beskar2: 0x4a4f58 }) },
      { id: 'gold', name: 'Gold', earn: { stage: 3, xp: 900 }, look: mando({ beskar: 0xc9a24a, beskar2: 0x76664a }) },
    ] },
    { id: 'helmet', ic: 'helm', label: 'Helmet', options: [OWN,
      { id: 'hunter', name: 'Hunter', earn: { stage: 2 }, look: mando({}, { helmet: 'tvisor' }) },
      { id: 'owl', name: 'Night Owl', earn: { stage: 3 }, look: mando({}, { helmet: 'owl' }) },
      { id: 'crest', name: 'Crested', earn: { stage: 3, xp: 900 }, look: mando({}, { helmet: 'crest' }) },
    ] },
  ],
  trooper: [
    { id: 'paint', ic: 'helm', label: 'Paint', options: [OWN,
      { id: 'gold', name: 'Gold', earn: { stage: 1 }, foe: { cloth: 0xc98a2e } },
      { id: 'red', name: 'Red', earn: { stage: 1 }, foe: { cloth: 0x9a2a24 } },
      { id: 'green', name: 'Green', earn: { stage: 2 }, foe: { cloth: 0x4a6a3a } },
      { id: 'grey', name: 'Grey', earn: { stage: 2 }, foe: { cloth: 0x5a626c } },
      { id: 'violet', name: 'Violet', earn: { stage: 3 }, foe: { cloth: 0x6a3a8a } },
      { id: 'black', name: 'Black', earn: { stage: 3, xp: 900 }, foe: { cloth: 0x22242a } },
    ] },
    { id: 'kit', ic: 'shield2', label: 'Kit', options: [OWN,
      { id: 'bare', name: 'Helmet off', earn: { stage: 0 }, foe: { variant: 4 } },
      { id: 'shoulder', name: 'Painted shoulder', earn: { stage: 1 }, foe: { variant: 1 } },
      { id: 'stripes', name: 'Stripes', earn: { stage: 2 }, foe: { variant: 2 } },
      { id: 'comms', name: 'Antenna', earn: { stage: 3 }, foe: { variant: 3 } },
    ] },
  ],
};

// what the panel and the corner note say
export const WEAR_WORDS = { open: 'CHANGE LOOK', say: 'Clothes and colours earned so far. Looks only', back: 'BACK', head: 'NEW LOOKS FOR ', line: 'Pick them at the post at home.' };
