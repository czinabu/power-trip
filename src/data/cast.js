// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY'S CAST, as figures in the cutscenes (game/cast.js builds them, game/cutscene.js stages them). Edit freely.
//
// Each name is the speaker's name as the story's lines write it ('MASTER VAEL', 'THE ARMORER'…). A figure is one of
//   hero   a hero-model figure (player/model): `as` 'jedi' (robes and a face: Jedi, and anyone in plain clothes) or
//          'mando' (beskar; `bare`: the helmet off, the face from look.jedi) or 'trooper' (a commando's or an ARC's armour), dressed by `look` (a partial look: player/model/appearance.js, the customizer's options)
//   foe    a trooper-model figure (enemies/mesh.js MODELS): `t` { model, color, eye, cloth } and `variant` (4: bare-headed)
//   boss   the campaign boss's own model (boss/mesh.js): `kind` 'sith' or 'mando'
// `scale` sizes it (a child is about 0.62), `saber` hangs a hilt at its belt (a Jedi). Someone who also fights beside you
// as a squadmate (the trooper's band, the Mandalorian on Jakku) goes by the same name there: a scene keeps that squadmate
// out of sight while this figure talks in their place (game/cutscene.js hideTwins).
// `foe`: they're against you (their name in the cutscene subtitles reads red, not a friend's gold: game/cutscene.js).
// `room`: how far (m) a shield or the like reaches out from their middle: nobody else on set stands inside it, and no shot
// is taken through it. `arm`: how the weapon arm is held while they talk (at the shoulder, radians).
// `body`: 'him' or 'her': they are drawn on the players' own new body, his or hers (player/model/newman, newwoman), in scenes and in a duel. Everybody you
// cross sabers with by name has one. Each has cloth of their own working beside the game, so it is for the few, never for a crowd.
// `stays`: once the opening is over they stay on the field, hanging back behind the hero, and can be walked up to for a
// line in a lull (game/onset.js; their words: data/talk.js). Someone on set as a hologram never stays.
// WHOEVER YOU ALSO FIGHT has to match: a lightsaber wielder their look in data/saber-cast.js (Tarn is THE WALL, Kast THE
// KNIGHT), anyone else theirs in data/named-looks.js (Kael is THE CHALLENGER, Skye THE JET ACE, Brakka THE CLAN CHAMPION).
// Names the lines use that aren't here (the hero's 'YOU', a stranger) stay off screen: their lines play over comms.

import { ROOK_LOOK, RIN_LOOKS } from './foundling.js';
import { MARSHAL, BROTHER, TAKEN } from './allies.js';
import { MAGISTRATE, MARSHAL_BOSS } from './bosses.js';
import { NAMED_LOOKS } from './named-looks.js';
import { HERO_LOOKS } from './hero-allies.js';

const jedi = (look, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: look }, saber: true, ...o });
const mando = (look, o = {}) => ({ kind: 'hero', as: 'mando', look: { mando: look }, ...o });
const civ = (look, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: look }, ...o });   // plain clothes: the robe, no hilt
const clone = (cloth, o = {}, t = {}) => ({ kind: 'foe', t: { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth, ...t }, ...o });
// Harrow Squad: Katarn plate, their own teal on it, and a different place for it on each of them (data/corps.js)
const katarn = (parts, o = {}) => ({ kind: 'hero', as: 'trooper', look: { trooper: { parts: { helmet: 'commando', torso: 'commando', legs: 'commando', arms: 'commando', kama: 'none', ...parts }, palette: { plate: 0x8f9a96, mark: 0x2f8a80, ...o.paint }, wear: 0.8, ...(o.build ? { build: o.build } : {}) } }, ...(o.scale ? { scale: o.scale } : {}) });

// (the Knight Six meets wears the Jedi of this save: game/door-six.js says how)
export const KNIGHT_LOOK = { of: () => ({ jedi: {} }) };

export const SIX_LOOK = { of: () => ({ jedi: {} }) };   // (and Six, for the Knight who went to them: game/knight-road.js)

export const CAST = {
  'SIX': { kind: 'hero', as: 'jedi', yours: true, saber: true, get look(){ return SIX_LOOK.of(); } },
  'THE KNIGHT': { kind: 'hero', as: 'jedi', yours: true, saber: true, get look(){ return KNIGHT_LOOK.of(); } },
  // ---------------- the Jedi's story ----------------
  'MASTER VAEL': jedi({ parts: { hair: 'long', beard: 'full' }, palette: { skin: 0xc58c64, hair: 0xd8d4cc, robe: 0x3b2a1e, tabard: 0x6b4f37, tunic: 0xd2c4a2 }, build: { bulk: 0.95 } }, { body: 'him', stays: true }),
  // CROSSED OUT (data/the-lamp.js): a Jedi with his hood up, and somebody who saw a light. Nobody says who either of them is, so nothing else may
  'A JEDI': civ({ parts: { hair: 'short', head: 'hood', beard: 'full', robe: 'outer' }, palette: { skin: 0xc58c64, hair: 0x5a4a3c, robe: 0x2e221a, tabard: 0x54402e, tunic: 0x9a8a6c } }),
  'THE STRANGER': civ({ parts: { hair: 'bald', marks: 'scar', robe: 'outer' }, palette: { skin: 0xb9aca8, hair: 0x120e0e, eyes: 0xc8922a, robe: 0x0b0709, tabard: 0x0a090c, tunic: 0x141116, trim: 0x5a1218 }, build: { bulk: 1.04, shoulders: 1.06 } }, { scale: 1.08 }),
  // (chapter 2: data/other-door.js) whoever keeps the lamp by the last of the stacks
  'THE LAMPLIGHTER': jedi({ parts: { hair: 'bald', beard: 'full', robe: 'none' }, palette: { skin: 0x7a5238, hair: 0xd4d0c8, eyes: 0x5a4a36, robe: 0x4a4238, tabard: 0x6a6252, tunic: 0xb8ac92, trim: 0xc89a4a } , build: { bulk: 0.98 } }, { body: 'him' }),
  // (chapter 5: data/wardens-clerk.js) the clerk on Tessaril who writes down that everybody is in
  'THE CLERK': civ({ parts: { hair: 'short', robe: 'none', beard: 'none' }, palette: { skin: 0xd2a688, hair: 0x9a9690, eyes: 0x4a5a6a, tabard: 0x4a5068, tunic: 0x7c8094, trim: 0xb08a48 }, build: { bulk: 0.88, shoulders: 0.9 } }, { scale: 0.96 }),
  // (chapter 6: data/tove.js) Vexis's third student, a year after she walked out of the gate
  'TOVE': jedi({ parts: { hair: 'topknot', robe: 'none', marks: 'scar' }, palette: { skin: 0xc08e6c, hair: 0x9a7a4c, eyes: 0xc8922a, robe: 0x5a4438, tabard: 0x6a5040, tunic: 0xa88860, trim: 0x7a3a2c }, build: { bulk: 0.88, shoulders: 0.92 } }, { body: 'her' }),
  // (chapter 7: data/quiet-house.js) the house in the cedars that takes no side, all of it in cloth nobody dyed, and three from below its hedge
  'MIREN': civ({ parts: { hair: 'long', robe: 'none' }, palette: { skin: 0xb98a68, hair: 0x4a3a30, eyes: 0x5a6a5a, tabard: 0xcfc8b6, tunic: 0xe2dccc, trim: 0x9a917c }, build: { bulk: 0.9, shoulders: 0.92 } }),
  'THE KEEPER': civ({ parts: { hair: 'long', robe: 'outer' }, palette: { skin: 0xb88c6c, hair: 0xc4c0b6, eyes: 0x6a7a84, robe: 0x857c6c, tabard: 0xa89f8c, tunic: 0xcfc8b6, trim: 0x5c5446 }, build: { bulk: 0.86, shoulders: 0.94 } }, { body: 'her', scale: 1.06 }),
  'SOMEBODY OF THE HOUSE': civ({ parts: { hair: 'short', robe: 'none' }, palette: { skin: 0xc69a78, hair: 0x6a5a4a, tabard: 0xcfc8b6, tunic: 0xe2dccc, trim: 0x9a917c }, build: { bulk: 0.92 } }),
  'OLLA': civ({ parts: { hair: 'topknot', robe: 'none' }, palette: { skin: 0xa87a5a, hair: 0xb8b4ac, eyes: 0x4a3a2a, tabard: 0x5a4a44, tunic: 0x8a7a6a, trim: 0x6a3a30 }, build: { bulk: 0.96, shoulders: 0.9 } }, { scale: 0.94 }),
  'BRANT': civ({ parts: { hair: 'short', beard: 'full', robe: 'none' }, palette: { skin: 0xb07e5c, hair: 0x3a2a20, eyes: 0x4a4a3a, tabard: 0x44464a, tunic: 0x7a6a58, trim: 0x5a4a3a }, build: { bulk: 1.08, shoulders: 1.08 } }, { scale: 1.02 }),
  'PIP': civ({ parts: { robe: 'none', hair: 'buzz' }, palette: { skin: 0xb07e5c, hair: 0x5a4030, eyes: 0x4a4a3a, tabard: 0x6a5a4a, tunic: 0x9a8a78 }, build: { child: true, head: 1.06, bulk: 0.88, shoulders: 0.88 } }, { scale: 0.7 }),
  // (chapter 9: data/empires-count.js) who comes to count the academy, and the two who carry her boxes. Her Examiner also fights: data/saber-cast.js
  'THE AUDITOR': civ({ parts: { hair: 'topknot', robe: 'none' }, palette: { skin: 0xc49a80, hair: 0x5c5a5c, eyes: 0x6a7480, tabard: 0x54584e, tunic: 0x9a9c90, trim: 0xd8dcd4 }, build: { bulk: 0.86, shoulders: 0.94 } }, { scale: 1.02, foe: true }),
  // (and after the stories, with her name and her travelling coat: the war over the open worlds, data/marrow.js)
  'AUDITOR MARROW': civ({ parts: { hair: 'topknot', robe: 'outer' }, palette: { skin: 0xc49a80, hair: 0x5c5a5c, eyes: 0x6a7480, robe: 0x6a6e68, tabard: 0x3c4046, tunic: 0x9a9c90, trim: 0xd8dcd4 }, build: { bulk: 0.82, shoulders: 0.85 } }, { scale: 1.02, foe: true }),
  'A GUARD OF THE COUNT': { kind: 'foe', t: { model: 'storm', color: 0xdfe2e6, eye: 0x101216, cloth: 0x2a2d33 }, scale: 1.0, foe: true },
  'THE EXAMINER': jedi({ parts: { hair: 'buzz', robe: 'none' }, palette: { skin: 0xd6c4b4, hair: 0x2a2624, eyes: 0xc8922a, robe: 0x24262c, tabard: 0x24262c, tunic: 0x4a4d56, trim: 0xb8bcc4 }, build: { bulk: 0.92, shoulders: 0.98 } }, { body: 'him', scale: 1.04, foe: true }),
  // (chapter 12: data/whoever-stays.js) the oldest of Vexis's students. Nobody has seen the face under the mask, and nobody says he or she. Also fights: data/saber-cast.js
  'THE FIRST BLADE': jedi({ parts: { hair: 'bald', head: 'hood', robe: 'outer' }, palette: { skin: 0x9a8f8a, hair: 0x120e0e, eyes: 0x2a2624, robe: 0x2c2629, tabard: 0x4a4246, tunic: 0x6e6468, trim: 0xd8cfc0 }, build: { bulk: 1.0, shoulders: 1.04 } }, { body: 'him', scale: 1.08, foe: true, mask: 'pale' }),
  'ILSA VENN': jedi({ parts: { hair: 'braid' }, palette: { skin: 0xe0ac86, hair: 0x6a2c16, eyes: 0x2f5a34, robe: 0x17161b, tabard: 0x2c2a31, tunic: 0x6e6a66 }, build: { bulk: 0.9, shoulders: 0.94 } }, { body: 'her' }),
  'TARN ODO': jedi({ parts: { hair: 'bald', beard: 'stubble' }, palette: { skin: 0x3f261a, robe: 0x24331f, tabard: 0x3e5236, tunic: 0x9c7d58 }, build: { bulk: 1.12, shoulders: 1.08 } }, { body: 'him', scale: 1.06 }),
  'SERA QUILL': jedi({ parts: { hair: 'topknot', marks: 'mirialan' }, palette: { skin: 0x8aa66a, hair: 0x140e0a, robe: 0x8c7656, tabard: 0xb39d78, tunic: 0xe6e2d8 }, build: { bulk: 0.9, shoulders: 0.94 } }, { body: 'her' }),
  // Hoth, eight years on (data/missions-hoth.js): the children's old teacher, and the rear guard she kept alive
  'MASTER THREL': jedi({ parts: { hair: 'long', robe: 'outer' }, palette: { skin: 0xc58c64, hair: 0xd8d4cc, eyes: 0x4a6a4a, robe: 0x4c5648, tabard: 0x8a8f7a, tunic: 0xc9c4b0, trim: 0x6e6a50 }, build: { bulk: 0.92 } }, { stays: true }),
  'CORPORAL DUNN': clone(0x8a8d90, { variant: 2 }),
  'WOUNDED CLONE': { kind: 'foe', t: { model: 'clone', color: 0xc4c6c4, eye: 0x5ab8ff, cloth: 0x8a8d90, weapon: 'none' }, variant: 4 },
  // the Doorkeepers (data/after-you.js): the Commander with his helmet on and with it off, and the medic who took their chips out
  // (no earpiece: he talks about the chip they took out of his head, and a lit box by the ear reads as that)
  'COMMANDER SEXTON': { kind: 'foe', t: { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x8f9296, door: true, bare: 'clone', face: { style: 'crop', hair: 0x8d8983, beard: 'full', scar: true, radio: false } }, variant: 1 },
  'HINGE': clone(0x4f7a4a, { variant: 0 }, { door: true }),
  'WICK': clone(0xa8482e, { variant: 2 }, { door: true }),
  'DEADBOLT': clone(0x46587c, { variant: 3, scale: 1.06 }, { door: true }),
  'TRANSOM': clone(0x7c4f86, { variant: 0 }, { door: true }),
  // the men who refused to guard children, and one of General Kast's (data/battalion-grows.js)
  'TALLY': clone(0x70757c, { variant: 4 }, { door: true }),
  'LINTEL': clone(0x70757c, { variant: 0 }, { door: true }),
  'SGT. HOLLIS': clone(0x2f6fd0, { variant: 1 }, { door: true }),
  'NEEDLE': civ({ parts: { hair: 'topknot', robe: 'none' }, palette: { skin: 0x7a4a32, hair: 0x2a2220, robe: 0x4a5a58, tabard: 0xc8b48a, tunic: 0x8a4a3a, trim: 0xd9a43a }, build: { bulk: 0.9 } }),
  'GENERAL KAST': jedi({ parts: { hair: 'topknot', marks: 'scar', torso: 'armour' }, palette: { skin: 0x8a5536, hair: 0x85817c, robe: 0x4a4b50, tabard: 0x6b6c72, tunic: 0x2e2a28 } }, { body: 'her' }),
  'CAPTAIN DACE': jedi({ parts: { hair: 'short', beard: 'moustache' }, palette: { skin: 0xf1c9a5, hair: 0xb89656, robe: 0x1e2a4a, tabard: 0x34466e } }),
  'THE MANDALORIAN': mando({ parts: { helmet: 'clean', cape: 'full' }, palette: { beskar: 0x8c8f94, beskar2: 0x4a4f58, cloth: 0x3a3a3a, accent: 0x1f2126 } }),
  'THE INQUISITOR': { kind: 'foe', t: { model: 'acolyte', color: 0x2a1418, eye: 0xff3a2a, cloth: 0x5a0e14, weapon: 'saber' }, look: 'THE INQUISITOR', scale: 1.31, foe: true },
  'DARTH KHAREL': { kind: 'foe', t: { model: 'acolyte', color: 0x4a4e58, eye: 0xb46bff, cloth: 0x1a0e22, weapon: 'saber' }, look: 'DARTH KHAREL', scale: 1.3, foe: true },   // (the vessel's beskar and mask: data/saber-cast.js)
  'DARTH VEXIS': { kind: 'foe', t: { model: 'acolyte', color: 0x2c2a30, eye: 0xff2a36, cloth: 0x1c1416, weapon: 'saber' }, look: 'DARTH VEXIS', scale: 1.49, foe: true },   // (his own armour and mask: data/saber-cast.js)

  // ---------------- the Mandalorian's story ----------------
  'THE ARMORER': mando({ parts: { helmet: 'crest', arms: 'heavy', cape: 'full' }, palette: { beskar: 0xc9a24a, beskar2: 0x76664a, suit: 0x4a3a2a, cloth: 0x6a1d1a, accent: 0x1f2126 } }, { stays: true }),
  'KAEL VARR': mando({ parts: { helmet: 'tvisor', cape: 'half' }, palette: { beskar: 0x5f6e45, beskar2: 0x7e4428, suit: 0x3c4230, cloth: 0x7b6b52 } }),
  'SKYE': mando({ parts: { helmet: 'clean', arms: 'bare', cape: 'none' }, palette: { beskar: 0x3e5f8a, beskar2: 0xaab4c0, suit: 0x222b40, accent: 0xd8dde2 }, build: { bulk: 0.92, shoulders: 0.95 } }),
  'BRAKKA': mando({ parts: { helmet: 'crest', arms: 'heavy', cape: 'half' }, palette: { beskar: 0x8a2a26, beskar2: 0x4a4f58, suit: 0x16171a, cloth: 0x1e1d20 }, build: { bulk: 1.12, shoulders: 1.08 } }, { scale: 1.06 }),
  // (Tavi before the temple: data/tavi-meet.js, data/quiet.js. The same face as data/saber-cast.js TAVI 0, in what the refuge gave them)
  'TAVI, EIGHT': civ({ parts: { robe: 'none', hair: 'buzz' }, palette: { skin: 0x8a5536, hair: 0x140e0a, eyes: 0x5a3a20, tabard: 0x9a7f5e, tunic: 0xd8ccb0 }, build: { child: true, head: 1.06, bulk: 0.88, shoulders: 0.88 } }, { scale: 0.72 }),
  // (Tavi's family, on Thane: data/tavi-home.js. And Tavi there, a stage apiece as in the field: data/hero-allies.js)
  'SORREL WREN': civ({ parts: { robe: 'none', hair: 'topknot' }, palette: { skin: 0x7e4a30, hair: 0x3a322c, eyes: 0x5a3a20, tabard: 0x6a7a4e, tunic: 0xd8ccb0, trim: 0x8a5a3c }, build: { bulk: 0.94, shoulders: 0.92 } }, { scale: 0.96 }),
  'JOSS WREN': civ({ parts: { robe: 'none', hair: 'short' }, palette: { skin: 0x8a5536, hair: 0x140e0a, eyes: 0x5a3a20, tabard: 0x7a4a34, tunic: 0xb8ac90, trim: 0x4a3a2a }, build: { bulk: 0.9 } }, { scale: 0.93 }),
  'TAVI, 1': jedi(HERO_LOOKS['TAVI 1'].jedi, { scale: 0.87 }), 'TAVI, 2': jedi(HERO_LOOKS['TAVI 2'].jedi, { scale: 0.94 }), 'TAVI, 3': jedi(HERO_LOOKS['TAVI 3'].jedi),
  'ROOK': { kind: 'hero', as: 'mando', bare: true, look: ROOK_LOOK, scale: 0.62 },   // (a flight suit, no plate and no helmet yet: data/foundling.js)
  'RIN': { kind: 'hero', as: 'mando', bare: true, look: RIN_LOOKS[1], scale: 0.8 },   // (the codex's figure; in the field and the hub, by stage: allies/apprentice.js)
  'OSSIK VANE': civ({ parts: { hair: 'short', beard: 'goatee' }, palette: { skin: 0xc58c64, hair: 0x85817c, robe: 0x4a3a2a, tabard: 0x7a5c3e, tunic: 0x6e6a66 }, build: { bulk: 1.08 } }),
  'VX-7': { kind: 'foe', t: { model: 'magna', color: 0x4a5a6a, eye: 0xff4a2a, cloth: 0x2a2e34 }, scale: 1.12, foe: true },
  'THE IRON MAGISTRATE': { kind: 'foe', t: { ...MAGISTRATE.dress }, scale: 1.04 * MAGISTRATE.scale, foe: true, room: 1.4, arm: [-1.45, 0, -0.4] },   // his own beskar, shield and spear, held upright (enemies/mesh.js magistrate)

  // ---------------- the ARC trooper's story ----------------
  'THE CAPTAIN': clone(0x7a6a3a, { variant: 4, stays: true }),
  'SGT. VANT': clone(0x2f7fd6),
  'BRISK': clone(0x2f7fd6, { variant: 4 }),
  'HAMMER': clone(0x2f7fd6, { scale: 1.06 }),
  'THE MARSHAL': { kind: 'foe', t: { ...MARSHAL }, scale: 1.12, foe: true },
  'YOUR BROTHER': { kind: 'foe', t: { ...BROTHER }, scale: 1.12 },   // (the same man, before the order: data/midnight.js. And after it, if he came home: data/docks.js)
  'THE MARSHAL THAT NIGHT': { kind: 'foe', t: { ...TAKEN }, scale: 1.12, foe: true },
  'THE MARSHAL AT THE SPIRE': { kind: 'foe', t: { ...MARSHAL_BOSS.dress }, scale: 1.04 * MARSHAL_BOSS.scale, foe: true },   // the final boss: helmet off, two pistols, the baton (enemies/mesh.js commander)   // his own black-and-gold commander's armour (enemies/mesh.js marshal)
  'TALLY': clone(0xb8842e, { variant: 2 }),   // (the first of the volunteers: data/the-word.js)
  'STAVE': katarn({ livery: 'full' }),
  'RUNG': katarn({}, { scale: 1.04, build: { bulk: 1.08, shoulders: 1.05 } }),
  'COG': katarn({}, { scale: 0.98 }),
  'CAPTAIN VORN': { kind: 'foe', t: { ...NAMED_LOOKS['CAPTAIN VORN'] }, foe: true },
};
