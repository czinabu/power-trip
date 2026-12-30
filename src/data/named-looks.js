// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NAMED FOES WHO ARE SOMEBODY: what a boss or a duel foe wears when the story shows them as a character of their own, by the
// name on their bar. Edit freely. Only the look changes: they fight by their type's numbers (data/enemies.js), but for a `kit`: a
// Mandalorian's own arms and gadgets, and the moves that go with them (data/mando-foes.js). The duel, its
// entrance, a chase, the codex and a co-op partner's screen all ask here, so they can't disagree. (Lightsaber wielders have
// their own: data/saber-cast.js. A final boss's is with the rest of him: data/bosses.js `dress`.)
//
// WHOEVER A NAME STANDS FOR HAS TO LOOK LIKE THEIR CUTSCENE FIGURE (data/cast.js): the same colours, helmet, cape and build.
// Change one, change the other.
//
// A dress is laid over the type: model (enemies/mesh.js MODELS), color, eye, cloth. A Mandalorian's also takes
//   weapon   what it holds: 'disruptor', 'warspear', 'blasters', 'repeater' (enemies/mesh.js BESKAR_ARMS), else a rifle
//   color2   the second beskar colour (else a shade of the first)    suit   the flight suit under it
//   cut      { cape: 'half', odd: true (the left pauldron in the second colour), crest: true (a raised fin on the helmet), bells: false (no pauldrons), stalk: false (no
//            rangefinder), build: { chest, hips, deep, arm, leg, head } }: each as the hero's own option looks
//
// A dress with a `figure` (a name in data/cast.js) is drawn as that very cutscene figure in the fight, weapon in hand, laid over
// this body each frame (game/foe-figure.js). The rest of the dress still says what it holds, and the colour of a piece cut off it.

import { MARSHAL } from './allies.js';
import { IRON } from './factions.js';

export const NAMED_LOOKS = {
  // KAEL VARR, the Mandalorian's first challenge (trial-first)
  'THE CHALLENGER': { figure: 'KAEL VARR', model: 'mandalorian', color: 0x5f6e45, color2: 0x7e4428, suit: 0x3c4230, cloth: 0x7b6b52, eye: 0xffb04a, weapon: 'disruptor', kit: 'hunter', cut: { cape: 'half', odd: true } },
  // SKYE, the clan's ace (trial-acrobat): light on her feet, bare at the shoulders
  'THE JET ACE': { figure: 'SKYE', model: 'mandalorian', color: 0x3e5f8a, color2: 0xaab4c0, suit: 0x222b40, cloth: 0xd8dde2, eye: 0x8fd0ff, weapon: 'blasters', kit: 'ace', person: { v: 0, fem: true },
                   cut: { bells: false, stalk: false, build: { chest: 0.95, hips: 0.97, deep: 0.94, arm: 0.92, leg: 0.94, head: 0.97 } } },
  // BRAKKA, who held the fort on Thane (trial-knight)
  'THE CLAN CHAMPION': { figure: 'BRAKKA', model: 'mandalorian', color: 0x8a2a26, color2: 0x4a4f58, suit: 0x16171a, cloth: 0x1e1d20, eye: 0xff7a4a, weapon: 'repeater', kit: 'champion',
                         cut: { cape: 'half', crest: true, stalk: false, build: { chest: 1.1, hips: 1.06, deep: 1.08, arm: 1.12, leg: 1.08, head: 1.03 } } },
  // the Magistrate's gate warden: a Mandalorian who took his beskar and his orders
  'THE IRON WARDEN': { model: 'mandalorian', color: 0x4a4a52, color2: 0x2a2a30, suit: 0x141417, cloth: 0x3a1a16, eye: 0xff5a2a, weapon: 'warspear', kit: 'warden',
                       cut: { cape: 'half', crest: true, stalk: false, build: { chest: 1.12, hips: 1.08, deep: 1.1, arm: 1.12, leg: 1.1, head: 1.04 } } },
  // the hunters of Khel Dar (data/kheldar-quests.js), in armour that belonged to other people
  'SILL THE PATIENT': { model: 'mandalorian', color: 0x4c5a52, color2: 0x8a6a3a, suit: 0x2a2c26, cloth: 0x54503e, eye: 0xffc86a, weapon: 'disruptor', kit: 'hunter', cut: { cape: 'half', odd: true, bells: false } },
  'NIX VARO': { model: 'mandalorian', color: 0x7a4a6c, color2: 0xc8b48a, suit: 0x241c28, cloth: 0xb8543c, eye: 0x7af0d8, weapon: 'blasters', kit: 'ace', person: { v: 0, fem: true }, cut: { bells: false, stalk: false, build: { chest: 0.95, hips: 0.97, deep: 0.94, arm: 0.92, leg: 0.94, head: 0.97 } } },
  'BIG OTTOMAR': { model: 'mandalorian', color: 0x8c6f34, color2: 0x4c4440, suit: 0x2c2620, cloth: 0x3c4a44, eye: 0xff8a3a, weapon: 'repeater', kit: 'champion', cut: { stalk: false, odd: true, build: { chest: 1.16, hips: 1.12, deep: 1.16, arm: 1.14, leg: 1.08, head: 1.04 } } },
  'THE STITCHER': { model: 'mandalorian', color: 0x5c6a78, color2: 0x7a2c2c, suit: 0x1c2026, cloth: 0x6a2420, eye: 0xf0f0ff, weapon: 'warspear', kit: 'warden', cut: { cape: 'half', odd: true, stalk: false } },
  'THE MARSHAL': MARSHAL,
  // the Marshal's purge captain, helmet off, as he is when he talks
  'CAPTAIN VORN': { model: 'clone', color: 0x2c2e34, eye: 0xff2a2a, cloth: 0x8a1a1a, bare: 'clone', person: { v: 0 } },
  // ...what is left of him if you left him under the foundry's roof, and the last of the Magistrate's guard, sold on (data/returns.js)
  'VORN, BURNED': { model: 'clone', color: 0x17171a, eye: 0xff7a2a, cloth: 0x3a1210, bare: 'clone', person: { v: 0 } },
  'THE LAST OF THE IRON GUARD': { ...IRON.blaster, garb: null },   // (whoever else the place is full of)
  // who has held the base over the enclave on Hoth for eight years (data/missions-hoth.js): a garrison governor's cold plate
  'COMMANDER HADRAK': { model: 'magistrate', wear: 'plate', weapon: 'spear', color: 0x8e9cb0, eye: 0x8fd0ff, cloth: 0x222c40, trim: 0xb08a50, rag: 0x3a2a24 },
  // whoever bought the armour in Act IV: a husk in a warlord's beskar
  'THE BUYER': { model: 'magistrate', weapon: 'spear', color: 0x7e828c, eye: 0xb46bff, cloth: 0x1a1420, trim: 0x6a4a9a, rag: 0x2a1a30 },
};
export const namedDress = (name) => (name && Object.hasOwn(NAMED_LOOKS, name) && NAMED_LOOKS[name]) || null;

/* THE NAME ON THE SCREEN. A trial's foe goes by a title in the data (its look, voice, form, taunts and codex entry are all
   filed under it), but the story has told you who they are before you draw on them, so the bar, the banners, the scene's
   title and the codex say so. Someone the story still hides keeps the title: THE INQUISITOR is not in this list */
const REAL_NAMES = {
  'THE CHALLENGER': 'KAEL VARR', 'THE JET ACE': 'SKYE', 'THE CLAN CHAMPION': 'BRAKKA',
  'THE WALL': 'TARN ODO', 'THE ACROBAT': 'SERA QUILL', 'THE KNIGHT': 'GENERAL KAST',
  'VORN, BURNED': 'CAPTAIN VORN',
};
export const shownName = (name) => (name && Object.hasOwn(REAL_NAMES, name) && REAL_NAMES[name]) || name;
