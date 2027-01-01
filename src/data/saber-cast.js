// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER CAST: how each lightsaber wielder the hero meets looks (enemies/saberist.js builds them). Edit freely.
//
// Every saber NPC is built on the Sith acolyte's body and fights by its type's numbers; this file only dresses it.
//   · NAMED CHARACTERS (CAST, by the name on their duel banner): their own face, hair, build and clothes, the same in
//     the duel, its entrance and escape scenes, the chase and on a co-op partner's screen. MISSION_CAST gives a name a
//     different look in one mission (two different Wardens).
//   · THE RANK AND FILE (ACOLYTES): a Sith acolyte in a wave gets one of these faces, picked by its number (the same
//     on both co-op screens), so no two in a crowd look alike.
//
// WHOEVER IS ALSO IN THE CUTSCENES matches their figure there (data/cast.js): the same skin, hair, marks and robes, whichever
// name their duel gives them. Change one, change the other.
//
// FRIEND OR FOE AT A GLANCE (SIDES): the Jedi wear the Order's undyed cream, tan and brown, bare-faced, hoods down, and
// keep their form's blade colour. The Empire's blades wear black and charcoal with blood-red trim, gold Sith eyes,
// masks and raised hoods, and burn red.
//
// A look:
//   side     'jedi' | 'sith' | 'inq' (an Inquisitor: armour over the robes) | 'echo' (a vision from the Sith gate)
//   build    'm' | 'f' — shoulders, chest, waist and height. `w` widens or narrows the frame on top (1 = the usual)
//   height   × the figure's height on top of the build's
//   face     skin, hair (colour), style (bald, buzz, crop, part, long, ponytail, bun, topknot, braid), beard (stubble,
//            goatee, full), beardC (its colour, else the hair's), eyes (the iris), lip, marks (face tattoos: their colour), markStyle
//            ('bars' | 'diamonds' | 'lines'), scar, horns (a horn crown, its colour), void (a face of shadow), sith
//            (gold Sith eyes, lit: they flare as it winds up), eyeC (their colour)
//   mask     'half' (a rebreather over the mouth and jaw) | 'helm' (the full Inquisitor helm)
//   hood     true: the hood is up (else it lies on the shoulders, if the look has a cloak)
//   cloak    true: a long cloak from the shoulders (a hood comes with it)
//   armour   'inq' (Inquisitor plates and pauldrons) | 'warden' (the jailer's lopsided plate: one great pauldron, a
//            half-cape, a gorget and a chain) | 'general' (a Jedi general's breastplate and one pauldron)
//   mantle   true: a short shoulder cape over the robe (in the cloak's colour, trimmed)
//   colors   over the side's palette: tunic (the main layer), tabard, under (trousers, gloves), cloak, belt, trim,
//            plate (a general's armour)
//   figure   who they are in the cutscenes (data/cast.js): they are drawn as that figure, the heroes' own detailed model, all
//            through the fight as well (game/foe-figure.js). What is written here is still the body underneath: its cuts and pieces
//   blade    the blade's colour (else its form's, else the type's red)

const RED = 0xff2a36;

// each side's clothes; a look's own `colors` go on top
export const SIDES = {
  jedi: { tunic: 0xcdb791, tabard: 0x8a6440, under: 0x5a4330, cloak: 0x5a3d26, belt: 0x3a2616, trim: 0x6e4a2a, glove: 0x4a3424 },
  sith: { tunic: 0x18161b, tabard: 0x0d0c0f, under: 0x0e0d10, cloak: 0x130d10, belt: 0x18120f, trim: 0x8e1a20, glove: 0x0e0d10, blade: RED },
  inq:  { tunic: 0x141417, tabard: 0x24242a, under: 0x0d0d10, cloak: 0x100c10, belt: 0x18120f, trim: 0xa01a22, glove: 0x0c0c0f, blade: RED },
  echo: { tunic: 0x241c38, tabard: 0x161026, under: 0x0e0a18, cloak: 0x150f26, belt: 0x120c1c, trim: 0x8a5aff, glove: 0x0c0814, blade: 0xb24bff },
};

// ILSA VENN: the hero's oldest friend; under the Inquisitor's mask from the night the temple falls
const ILSA_FACE = { skin: 0xe0ac86, hair: 0x6a2c16, style: 'braid', lip: 0xa8645a, eyes: 0x2f5a34 };
// TAVI, the Padawan (data/apprentices.js): the same face at every stage, the hair growing up with them
const TAVI_FACE = (style) => ({ skin: 0x8a5536, hair: 0x140e0a, style, lip: 0x7a4a3c, eyes: 0x5a3a20 });

export const CAST = {
  // ---- the Jedi ----
  'THE LAMPLIGHTER': { figure: 'THE LAMPLIGHTER', side: 'jedi', build: 'm', w: 0.98, blade: 0xffd86a, face: { skin: 0x7a5238, hair: 0xd4d0c8, style: 'bald', beard: 'full', eyes: 0x5a4a36 }, colors: { tunic: 0xb8ac92, tabard: 0x6a6252, trim: 0xc89a4a } },   // (CROSSED OUT: data/other-door.js)
  'TOVE':        { figure: 'TOVE', side: 'sith', build: 'f', w: 0.94, blade: 0xff3a2a, face: { skin: 0xc08e6c, hair: 0x9a7a4c, style: 'topknot', scar: true, lip: 0x8a5a48, eyes: 0xc8922a }, colors: { tunic: 0xa88860, tabard: 0x6a5040, under: 0x4a3a30, cloak: 0x5a4438, belt: 0x3a2a22, trim: 0x7a3a2c } },   // (CROSSED OUT: data/tove.js)
  'THE KEEPER':  { figure: 'THE KEEPER', side: 'jedi', build: 'f', w: 0.94, blade: 0x8fe8b0, face: { skin: 0xb88c6c, hair: 0xc4c0b6, style: 'long', lip: 0x8a5e4c, eyes: 0x6a7a84 }, colors: { tunic: 0xcfc8b6, tabard: 0xa89f8c, under: 0x857c6c, cloak: 0x857c6c, belt: 0x5c5446, trim: 0x5c5446 } },   // (CROSSED OUT: data/keeper.js)
  'ILSA VENN':   { figure: 'ILSA VENN', side: 'jedi', build: 'f', w: 0.96, face: ILSA_FACE, colors: { tunic: 0x6e6a66, tabard: 0x1e1d23, under: 0x1c1b20, cloak: 0x17161b, belt: 0x18141a, trim: 0x3a5a8a } },
  'THE WALL':    { figure: 'TARN ODO', side: 'jedi', build: 'm', w: 1.1, face: { skin: 0x3f261a, hair: 0x140e0a, style: 'bald', beard: 'stubble', lip: 0x5a3428 },
                   cloak: true, colors: { tunic: 0x9c7d58, tabard: 0x3e5236, under: 0x2e2a1e, cloak: 0x24331f, trim: 0x55683e } },                      // Tarn Odo
  'SERA QUILL':  { figure: 'SERA QUILL', side: 'jedi', build: 'f', w: 0.95, face: { skin: 0x8aa66a, hair: 0x140e0a, style: 'topknot', marks: 0x24365e, markStyle: 'diamonds', lip: 0x5e6e44 },
                   colors: { tunic: 0xe6e2d8, tabard: 0xb39d78, under: 0x5e4e38, cloak: 0x8c7656, trim: 0x8c7656 } },      // straight out of a prison cell
  'THE KNIGHT':  { figure: 'GENERAL KAST', side: 'jedi', build: 'f', w: 1.02, height: 1.02, face: { skin: 0x8a5536, hair: 0x85817c, style: 'topknot', scar: true, lip: 0x7a4a3c, eyes: 0x4a3020 },
                   armour: 'general', cloak: true, colors: { tunic: 0x2e2a28, tabard: 0x6b6c72, under: 0x24221f, cloak: 0x4a4b50, trim: 0xb8962e, plate: 0xcfc8bc } },        // General Rhenna Kast, in Hoth gear
  // the Jedi's master, fighting beside you on the temple steps (the siege chapter's guest: data/campaign-jedi.js). The
  // same white hair, full beard and brown robe as his cutscene figure (data/cast.js)
  'MASTER VAEL': { figure: 'MASTER VAEL', side: 'jedi', build: 'm', w: 0.98, face: { skin: 0xc58c64, hair: 0xd8d4cc, style: 'long', beard: 'full', eyes: 0x4a3a2a },
                   cloak: true, colors: { tunic: 0xd2c4a2, tabard: 0x6b4f37, cloak: 0x3b2a1e, trim: 0x8a6a44 } },
  // the ARC trooper's Hoth chapter: a Jedi fighting beside the squad (a squadmate whose def names this look: data/allies.js)
  'MASTER IRO':  { side: 'jedi', build: 'm', w: 1.02, face: { skin: 0xb07a56, hair: 0x2a2018, style: 'topknot', beard: 'goatee', eyes: 0x5a3a20 },
                   cloak: true, colors: { cloak: 0x5a4632, trim: 0x2e8a52 }, blade: 0x3aff8c },
  // TAVI, the Jedi's Padawan (data/apprentices.js), one look a stage: a youngling's tunic, then the braid, then a mantle
  // over the robe, then a Knight's cloak. The blade is the squadmate's own colour (the stage and your lean)
  'TAVI 0': { side: 'jedi', build: 'f', w: 0.9, face: TAVI_FACE('buzz'), colors: { tunic: 0xe6e2d8, tabard: 0xb39d78, trim: 0x8c7656 } },
  'TAVI 1': { side: 'jedi', build: 'f', w: 0.92, face: TAVI_FACE('braid'), colors: { tunic: 0xd8ccb0, tabard: 0x8c7656, trim: 0x6e4a2a } },
  'TAVI 2': { side: 'jedi', build: 'f', w: 0.95, face: TAVI_FACE('braid'), mantle: true, colors: { tunic: 0xcdb791, cloak: 0x5a3d26, trim: 0x3a5a8a } },
  'TAVI 3': { side: 'jedi', build: 'f', w: 0.98, face: TAVI_FACE('topknot'), cloak: true, colors: { cloak: 0x4a3422, trim: 0x3a5a8a } },
  // ---- the Empire's blades ----
  'THE INQUISITOR':   { side: 'inq', build: 'f', face: { ...ILSA_FACE, sith: true }, mask: 'half', armour: 'inq', cloak: true },   // Ilsa, masked
  'THE SEVENTH BLADE': { side: 'inq', build: 'f', face: ILSA_FACE, armour: 'inq', cloak: true },     // Ilsa again, the mask gone
  'THE WARDEN':  { side: 'inq', build: 'm', w: 1.12, height: 1.04, face: { skin: 0xb88a6a, hair: 0x6a6660, style: 'buzz', beard: 'stubble', scar: true, sith: true },
                   armour: 'warden', colors: { cloak: 0x2e2824 } },                                     // the pens' jailer: one great pauldron, a half-cape, a chain
  'THE COLLECTOR': { side: 'inq', build: 'm', w: 0.96, height: 1.05, face: { skin: 0xd8c0a8, hair: 0x8a8680, style: 'short', beard: 'goatee', sith: true },
                   armour: 'inq', cloak: true, colors: { cloak: 0x3a2c3e, trim: 0x9a7ab0 } },            // who came for Tavi: thin, neat and grey, no mask (data/tavi-home.js)
  'THE EXAMINER': { figure: 'THE EXAMINER', side: 'jedi', build: 'm', w: 0.94, blade: 0xff3a2a, face: { skin: 0xd6c4b4, hair: 0x2a2624, style: 'buzz', eyes: 0xc8922a }, colors: { tunic: 0x4a4d56, tabard: 0x24262c, under: 0x3a3c44, cloak: 0x24262c, belt: 0x16171b, trim: 0xb8bcc4 } },   // who checks the Empire's own blades against their files (data/empires-count.js)
  'THE FIRST BLADE': { figure: 'THE FIRST BLADE', side: 'jedi', build: 'm', w: 1.0, height: 1.04, blade: 0xff3a2a, cloak: true, hood: true, face: { skin: 0xd8cfc0, hair: 0x120e0e, style: 'bald', void: true }, colors: { tunic: 0x6e6468, tabard: 0x4a4246, under: 0x2c2629, cloak: 0x2c2629, belt: 0x16171b, trim: 0xd8cfc0 } },   // One, the oldest of Vexis's students (data/whoever-stays.js)
  'THE GRAND INQUISITOR': { side: 'inq', build: 'm', w: 1.04, height: 1.04, face: { skin: 0xa8a49e, hair: 0x101010, style: 'bald', sith: true },
                   mask: 'helm', armour: 'inq', cloak: true, colors: { trim: 0xc01c24 } },
  // DARTH VEXIS, the Jedi's final boss (data/bosses.js VEXIS): a Sith lord, taller and broader than any blade he sends.
  // Vael's old apprentice: a pale, scarred face under the hood, half of it behind the cracked mask the temple left him
  'DARTH VEXIS': { side: 'sith', build: 'm', w: 1.16, height: 1.08, face: { skin: 0xb9aca8, hair: 0x120e0e, style: 'bald', scar: true, marks: 0x4a0c12, markStyle: 'lines', sith: true },
                   mask: 'lord', armour: 'lord', cloak: true, hood: true, colors: { tunic: 0x141116, tabard: 0x0a090c, cloak: 0x0b0709, trim: 0xb3121e, belt: 0x120d0d } },
  // what the stone under his throne kept of him (data/returns.js): his shape, and nothing in it
  'AN ECHO OF VEXIS': { side: 'sith', build: 'm', w: 1.16, height: 1.08, face: { skin: 0x3a2c58, hair: 0x120e0e, style: 'bald', void: true, sith: true, eyeC: 0xd8b0ff }, blade: 0xb46bff,
                   mask: 'lord', armour: 'lord', cloak: true, hood: true, colors: { tunic: 0x3a2c58, tabard: 0x2a2044, cloak: 0x241a3c, trim: 0xb46bff, belt: 0x2a2044 } },
  // DARTH KHAREL, Act IV's gate guardian (data/boss-kharel.js): a thousand years dead, in a VESSEL of the clans' beskar.
  // No face under the lord's mask, only the void and violet eyes; the armour is beskar grey with the old violet trim
  'DARTH KHAREL': { side: 'sith', build: 'm', w: 1.2, height: 1.1, face: { skin: 0x0c0a12, hair: 0x0c0a12, style: 'bald', void: true, sith: true, eyeC: 0xb46bff },
                   mask: 'lord', armour: 'lord', cloak: true, hood: true, colors: { tunic: 0x2a2c34, tabard: 0x3c404a, cloak: 0x120a18, trim: 0x8a4ad2, belt: 0x5a5e68 } },
  // THE CANTOR, the Hollow Choir's voice (Act IV: data/missions-gate.js): the same figure at the gate, on Kamino's pad and
  // in the scene where it breaks off. A gaunt grey face with the Choir's violet eyes and marks, hooded, in the cult's
  // black-and-violet robes over old armour
  'THE CANTOR':  { side: 'sith', build: 'm', w: 0.96, height: 1.03, face: { skin: 0x8e8a92, hair: 0x18141c, style: 'bald', marks: 0x6a3a8a, markStyle: 'lines', sith: true, eyeC: 0xb46bff },
                   armour: 'inq', cloak: true, hood: true, colors: { tunic: 0x26222c, tabard: 0x3a1a3a, under: 0x141018, cloak: 0x1a1420, trim: 0x8a4ad2, belt: 0x1a1218 } },
  'THE ECHO':    { side: 'echo', build: 'm', face: { skin: 0x0c0a12, hair: 0x0c0a12, style: 'bald', void: true, sith: true, eyeC: 0xc49aff }, cloak: true, hood: true },
};
// the Jedi's sparring blade, and the masters' (Ataru's acrobat), share the names other stories give them
CAST['THE ACROBAT'] = CAST['SERA QUILL'];

// a name with a different look in one mission (mission id: name: look)
export const MISSION_CAST = {
  // the Warden at the Citadel gate on Exegol is a different hunter from the pens' jailer
  strike: { 'THE WARDEN': { side: 'sith', build: 'm', w: 1.04, face: { skin: 0xa0503c, hair: 0x140e0a, style: 'bald', horns: 0xd8c8a8, marks: 0x0e0a0a, markStyle: 'lines', sith: true },
                            armour: 'inq', cloak: true, hood: true } },
};

// the rank and file: Sith acolytes in the waves, picked by the foe's number. All of them Sith-eyed, on the Sith side.
// Their outlines differ at a distance too: cloaked, hooded, a short mantle or bare-robed, some in oxblood or with bronze or
// silver trim
export const ACOLYTES = [
  { build: 'm', face: { skin: 0x9c7a62, hair: 0x2a2018, style: 'crop', beard: 'stubble' }, cloak: false, mantle: true, colors: { tunic: 0x2a2a2f, cloak: 0x121115 } },
  { build: 'f', face: { skin: 0xc49a7c, hair: 0x140e0a, style: 'bun', lip: 0x9a5a50 }, hood: true },
  { build: 'm', w: 1.06, face: { skin: 0x4a3226, hair: 0x0e0a08, style: 'bald', beard: 'goatee' }, colors: { trim: 0x9a7228 } },
  { build: 'f', face: { skin: 0x6e4a36, hair: 0x140e0a, style: 'long', lip: 0x6a3a30 }, cloak: false, colors: { tunic: 0x2c1416, tabard: 0x140a0b } },
  { build: 'm', face: { skin: 0xb06a52, hair: 0x140e0a, style: 'bald', horns: 0xd0c0a0, marks: 0x1a0c0c, markStyle: 'lines' }, hood: true, colors: { cloak: 0x2a0e10 } },
  { build: 'f', face: { skin: 0xe0b898, hair: 0xd8d4cc, style: 'ponytail', lip: 0xa8645a, scar: true }, cloak: false, mantle: true, colors: { trim: 0x8a8c96, cloak: 0x1c1c22 } },
  { build: 'm', face: { skin: 0xb88a6a, hair: 0x5a4026, style: 'part', beard: 'full' }, hood: true },
  { build: 'f', w: 0.95, face: { skin: 0x8a5a40, hair: 0x2a2018, style: 'buzz', marks: 0x2a0e12, markStyle: 'bars' }, cloak: false, colors: { tunic: 0x2c1416, tabard: 0x140a0b, trim: 0x9a7228 } },
].map(a => ({ side: 'sith', cloak: true, ...a, face: { sith: true, ...a.face } }));

// the look for a duel foe or a cutscene figure (spec: { foe, name } and the mission's id), or null to keep its type's
export function castLook(name, mid){
  if (!name) return null;
  return (mid && MISSION_CAST[mid] && MISSION_CAST[mid][name]) || CAST[name] || null;
}
// the look's id: what a co-op guest is sent and the bake is cached by ('name' or 'mid:name')
export function castId(name, mid){
  if (!name) return '';
  if (mid && MISSION_CAST[mid] && MISSION_CAST[mid][name]) return mid + ':' + name;
  return CAST[name] ? name : '';
}
export function lookById(id){
  if (!id) return null;
  const i = id.indexOf(':');
  return i > 0 ? castLook(id.slice(i + 1), id.slice(0, i)) : CAST[id] || null;
}
// every named look's id (engine/prewarm.js bakes them all before play)
// (not the Padawan's: Tavi is built in a squadmate's colours, a bake of its own, when Tavi joins: allies/apprentice.js)
// (nor the echo's: one player in a few meets it, once)
export const CAST_IDS = [...Object.keys(CAST).filter(n => !n.startsWith('TAVI ') && !n.startsWith('AN ECHO')), ...Object.entries(MISSION_CAST).flatMap(([m, o]) => Object.keys(o).map(n => m + ':' + n))];
// the side's palette with the look's own colours over it, and its blade
export function lookColors(L){ return { ...SIDES[L.side] || SIDES.sith, ...L.colors }; }
// the blade it burns: its own, else its side's (red for the Empire), else the Order's blue
export const lookBlade = L => L.blade ?? (SIDES[L.side] || {}).blade ?? 0x4a86ff;
// a form master's blade (game/mission.js, a cutscene figure, a co-op puppet): a Jedi keeps the form's colour, an enemy
// burns its own (an enemy master's blade still reads as an enemy's), and so does anybody whose look names a colour
export const masterBlade = (L, formBlade) => L ? (L.side === 'jedi' && L.blade == null && formBlade != null ? formBlade : lookBlade(L)) : formBlade;
