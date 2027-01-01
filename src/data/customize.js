// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHARACTER CUSTOMIZER options: one list of rows per hero, shown top to bottom in the customizer panel.
// Each row offers named options; an option's `set` is a partial look for that hero (appearance.js): parts, palette
// and/or build. The player's choice is saved as { row id: option id }, so renaming a colour value here restyles every
// saved hero, and an option that is removed simply falls back to the row's first one.
//   kind 'color' draws round swatches (`sw` is the swatch colour, or the first palette colour when left out)
//   kind 'part'  draws named chips
// Add an option: append it to a row. Add an outfit piece: write the variant in jedi.js / mando.js, then name it here.
// `earn: {...}` (the saber's parts, data/saber-parts.js; a look a rank brings, data/rank-looks.js) keeps it locked
// until the hero's PROFILE has earned it: kept across every run and NEW GAME, unlike a chapter `unlock`.
// `unlock: '<chapter id>'` (data/campaign.js) keeps an option locked until that chapter of the hero's own campaign is
// cleared, and it is announced at that chapter's close; `unlock: 'won'` until the hero's campaign is beaten. An option
// with no `unlock` is open from the start (the body: skin, hair, face, eyes, build; and each row's basics). A row's
// first OPEN option is what a hero wears when nothing open is picked, so a row's first option, once earned, goes on by
// itself (the trooper's ARC kit at his promotion, the Mando's cape and pauldrons). game/wardrobe.js keeps the ledger.

import { mergeLook } from '../player/model/appearance.js';
import { optionOpen, trooperFork } from '../game/wardrobe.js';
import { BENCH } from './saber-parts.js';
import { LOCKER } from './trooper-locker.js';
import { FORGE } from './beskar-forge.js';
import { rankRow, rankOptions } from './rank-looks.js';
import { lookRowsOf } from './hero-benches.js';
import { sixRows, SIX_TABS } from './customize-six.js';
import { asSix } from '../state.js';

const pal = (palette) => ({ palette });
// the saber builder's parts as customizer rows: a crystal sets the blade colour, a part its piece of the hilt (look.jedi.hilt)
const PIECE = { hilt: 'body', emitter: 'emitter', pommel: 'pommel', offhand: 'off' };
function benchRows(){
  return BENCH.map(r => ({ id: r.id, label: r.label, kind: r.id === 'saber' ? 'color' : 'part', bench: true,
    options: r.parts.map(p => ({ id: p.id, name: p.name, ...(p.earn ? { earn: p.earn } : {}),
      ...(r.id === 'saber' ? (p.col == null ? { sw: 0x35c8ff, set: { saber: null } } : { set: { saber: p.col } }) : { set: { hilt: { [PIECE[r.id]]: p.id } } }) })) }));
}
// the trooper's ARMORY LOCKER and the Mando's BESKAR FORGE (data/trooper-locker.js, data/beskar-forge.js) as customizer
// rows: each part's `set` is what it changes on the look (a sidegrade row's parts change nothing there)
// (`onBench` false: the earned rows that sit in APPEARANCE with the clothes, data/hero-benches.js lookRowsOf)
function kitRows(bench, onBench = true){
  return bench.map(r => ({ id: r.id, label: r.label, kind: r.kind, ...(onBench ? { bench: true } : {}), ...(r.side ? { side: r.side } : {}),
    options: r.parts.map(p => ({ id: p.id, name: p.name, ...(p.earn ? { earn: p.earn } : {}), ...(p.unlock ? { unlock: p.unlock } : {}), ...(onBench || !p.line ? {} : { line: p.line }), set: r.set(p) || {} })) }));
}
const parts = (p) => ({ parts: p });
// `needs`: { row, of }: the row is only shown while that other row wears one of those options (ui/customizer.js)
const ARMOURED = { row: 'outfit', of: ['armour', 'halfplate', 'cloneplate', 'siegeplate'] };
const HIS = { row: 'body', of: ['him'] }, HERS = { row: 'body', of: ['her'] };

export const CUSTOMIZE = {
  jedi: [
    { id: 'body', label: 'BODY', kind: 'part', who: true, options: [   // (`who`: who they are, which RANDOM and RESET leave alone. Each has hairstyles of their own, and hers go without a beard or markings)
      { id: 'him', name: 'Man', set: {} },
      { id: 'her', name: 'Woman', set: { body: 'her' } },
    ] },
    { id: 'skin', label: 'SKIN TONE', kind: 'color', options: [
      { id: 'umber',    name: 'Umber',     set: pal({ skin: 0x5c3826 }) },
      { id: 'ebony',    name: 'Ebony',     set: pal({ skin: 0x3f261a }) },
      { id: 'bronze',   name: 'Bronze',    set: pal({ skin: 0x8a5536 }) },
      { id: 'tan',      name: 'Tan',       set: pal({ skin: 0xa86b45 }) },
      { id: 'olive',    name: 'Olive',     set: pal({ skin: 0xc58c64 }) },
      { id: 'sand',     name: 'Sand',      set: pal({ skin: 0xe0ac86 }) },
      { id: 'pale',     name: 'Pale',      set: pal({ skin: 0xf1c9a5 }) },
      { id: 'mirialan', name: 'Mirialan',  set: pal({ skin: 0x8aa66a }) },
      { id: 'pantoran', name: 'Pantoran',  set: pal({ skin: 0x6f9fc8 }) },
      { id: 'zabrak',   name: 'Zabrak',    set: pal({ skin: 0xa8442e }) },
    ] },
    { id: 'herhair', label: 'HAIRSTYLE', kind: 'part', needs: HERS, options: [
      { id: 'tied',  name: 'Tied back', set: parts({ herhair: 'tied' }) },
      { id: 'bob',   name: 'Bob',       set: parts({ herhair: 'bob' }) },
      { id: 'curls', name: 'Curls',     set: parts({ herhair: 'curls' }) },
    ] },
    { id: 'hair', label: 'HAIRSTYLE', kind: 'part', needs: HIS, options: [
      { id: 'bald',    name: 'Bald',     set: parts({ hair: 'bald' }) },
      { id: 'buzz',    name: 'Buzzed',   set: parts({ hair: 'buzz' }) },
      { id: 'short',   name: 'Short',    set: parts({ hair: 'short' }) },
      { id: 'topknot', name: 'Topknot',  set: parts({ hair: 'topknot' }) },
      { id: 'long',    name: 'Long',     set: parts({ hair: 'long' }) },
      { id: 'braid',   name: 'Padawan',  set: parts({ hair: 'braid' }) },
      { id: 'waves',   name: 'Waves',    set: parts({ hair: 'waves' }) },
      { id: 'swept',   name: 'Swept back', set: parts({ hair: 'swept' }) },
      { id: 'coils',   name: 'Coils',    set: parts({ hair: 'coils' }) },
      { id: 'locs',    name: 'Locs',     set: parts({ hair: 'locs' }) },
    ] },
    { id: 'beard', label: 'FACIAL HAIR', kind: 'part', needs: HIS, options: [
      { id: 'none',      name: 'Clean',     set: parts({ beard: 'none' }) },
      { id: 'stubble',   name: 'Stubble',   set: parts({ beard: 'stubble' }) },
      { id: 'moustache', name: 'Moustache', set: parts({ beard: 'moustache' }) },
      { id: 'goatee',    name: 'Goatee',    set: parts({ beard: 'goatee' }) },
      { id: 'full',      name: 'Full beard', set: parts({ beard: 'full' }) },
    ] },
    { id: 'hairColor', label: 'HAIR COLOUR', kind: 'color', options: [
      { id: 'black',  name: 'Black',  set: pal({ hair: 0x140e0a }) },
      { id: 'brown',  name: 'Brown',  set: pal({ hair: 0x3a2414 }) },
      { id: 'auburn', name: 'Auburn', set: pal({ hair: 0x6a2c16 }) },
      { id: 'blond',  name: 'Blond',  set: pal({ hair: 0xb89656 }) },
      { id: 'grey',   name: 'Grey',   set: pal({ hair: 0x85817c }) },
      { id: 'white',  name: 'White',  set: pal({ hair: 0xd8d4cc }) },
    ] },
    { id: 'eyes', label: 'EYES', kind: 'color', options: [
      { id: 'brown', name: 'Brown', set: pal({ eyes: 0x2a1a10 }) },
      { id: 'hazel', name: 'Hazel', set: pal({ eyes: 0x5a4220 }) },
      { id: 'green', name: 'Green', set: pal({ eyes: 0x2f5a34 }) },
      { id: 'blue',  name: 'Blue',  set: pal({ eyes: 0x2c5a8a }) },
      { id: 'grey',  name: 'Grey',  set: pal({ eyes: 0x5e6670 }) },
      { id: 'sith',  name: 'Sith gold', set: pal({ eyes: 0xd8a020 }), unlock: 'won' },
    ] },
    { id: 'marks', label: 'MARKINGS', kind: 'part', needs: HIS, options: [
      { id: 'none',     name: 'None',     set: parts({ marks: 'none' }) },
      { id: 'scar',     name: 'Eye scar', set: parts({ marks: 'scar' }) },
      { id: 'scars',    name: 'Claw scars', set: parts({ marks: 'scars' }) },
      { id: 'mirialan', name: 'Mirialan', set: parts({ marks: 'mirialan' }) },
      { id: 'zabrak',   name: 'Zabrak',   set: parts({ marks: 'zabrak' }) },
    ] },
    { id: 'outfit', label: 'OUTFIT', kind: 'part', options: [
      { id: 'tabards', name: 'Tabards',      set: parts({ torso: 'tunic' }) },
      { id: 'plain',   name: 'Plain tunic',  set: parts({ torso: 'plain' }) },
      { id: 'armour',  name: 'Clone Wars armour', set: parts({ torso: 'armour' }), unlock: 'siege' },
      { id: 'halfplate', name: 'Duellist\'s half plate', set: parts({ torso: 'armour', plate: 'half' }), unlock: 'refuge' },
      { id: 'cloneplate', name: 'Clone-pattern armour', set: parts({ torso: 'armour', plate: 'clone' }), unlock: 'hoth' },
      { id: 'siegeplate', name: 'Siege armour', set: parts({ torso: 'armour', plate: 'siege' }), unlock: 'mustafar' },
    ] },
    // the plate's colour, and the legion colour painted on it: shown while one of the Clone Wars armours is on (`needs`)
    { id: 'plate', label: 'ARMOUR COLOUR', kind: 'color', needs: ARMOURED, options: [
      { id: 'bone',    name: 'Bone',           set: pal({ clonewar: 0xa9a294 }) },
      { id: 'white',   name: 'Republic white', set: pal({ clonewar: 0xdedbd2 }) },
      { id: 'slate',   name: 'Slate',          set: pal({ clonewar: 0x5a626c }) },
      { id: 'bronze',  name: 'Temple bronze',  set: pal({ clonewar: 0x8a673a }), unlock: 'refuge' },
      { id: 'jungle',  name: 'Jungle green',   set: pal({ clonewar: 0x55633f }), unlock: 'lothal' },
      { id: 'navy',    name: 'Night blue',     set: pal({ clonewar: 0x2c3f63 }), unlock: 'hoth' },
      { id: 'maroon',  name: 'Guard red',      set: pal({ clonewar: 0x7a2420 }), unlock: 'mustafar' },
      { id: 'black',   name: 'Shadow black',   set: pal({ clonewar: 0x2a2b31 }), unlock: 'chase' },
      { id: 'gold',    name: 'Gold',           set: pal({ clonewar: 0xc99a3e }), unlock: 'won' },
    ] },
    { id: 'legion', label: 'ARMOUR PAINT', kind: 'color', needs: ARMOURED, options: [
      { id: 'none',    name: 'Unpainted',      sw: 0xa9a294, set: pal({ cwmark: null }) },
      { id: 'red',     name: 'Open Circle red', set: pal({ cwmark: 0x9c2a22 }) },
      { id: 'blue',    name: '501st blue',     set: pal({ cwmark: 0x2c5fae }) },
      { id: 'orange',  name: '212th orange',   set: pal({ cwmark: 0xd07a24 }), unlock: 'refuge' },
      { id: 'yellow',  name: '327th yellow',   set: pal({ cwmark: 0xd6b23a }), unlock: 'jakku' },
      { id: 'green',   name: '41st green',     set: pal({ cwmark: 0x4a7a3a }), unlock: 'lothal' },
      { id: 'violet',  name: '187th violet',   set: pal({ cwmark: 0x6a3f9a }), unlock: 'trial-first' },
      { id: 'grey',    name: 'Wolfpack grey',  set: pal({ cwmark: 0x4b5059 }), unlock: 'hoth' },
      { id: 'white',   name: 'White',          set: pal({ cwmark: 0xe6e2d8 }), unlock: 'mustafar' },
      { id: 'black',   name: 'Black',          set: pal({ cwmark: 0x1f2126 }), unlock: 'chase' },
    ] },
    { id: 'forearms', label: 'FOREARMS', kind: 'part', options: [
      { id: 'bracers', name: 'Bracers', set: parts({ arms: 'sleeves' }) },
      { id: 'wraps',   name: 'Wraps',   set: parts({ arms: 'wraps' }) },
    ] },
    { id: 'hood', label: 'HOOD', kind: 'part', options: [
      { id: 'down', name: 'Down', set: parts({ head: 'bald' }) },
      { id: 'up',   name: 'Up',   set: parts({ head: 'hood' }), unlock: 'archive' },
    ] },
    // the long outer robe over the tunic (player/model/jedi.js outerRobe): its hood up or down follows the HOOD row
    { id: 'outerRobe', label: 'OUTER ROBE', kind: 'part', options: [
      { id: 'off', name: 'Off', set: parts({ robe: 'none' }) },
      { id: 'on',  name: 'On',  set: parts({ robe: 'outer' }) },
    ] },
    rankRow('jedi', 'neck'), rankRow('jedi', 'guard'),   // (what the ranks bring: data/rank-looks.js)
    // robe + the tabard panels over it, as one pair so they always go together
    { id: 'robe', label: 'ROBES', kind: 'color', options: [
      { id: 'earth',   name: 'Earth brown', set: pal({ robe: 0x3b2a1e, tabard: 0x6b4f37 }) },
      { id: 'umbra',   name: 'Umbra black', set: pal({ robe: 0x17161b, tabard: 0x2c2a31 }), unlock: 'jakku' },
      { id: 'ash',     name: 'Ash grey',    set: pal({ robe: 0x4a4b50, tabard: 0x6b6c72 }), unlock: 'siege' },
      { id: 'sand',    name: 'Desert sand', set: pal({ robe: 0x8c7656, tabard: 0xb39d78 }), unlock: 'refuge' },
      { id: 'temple',  name: 'Temple blue', set: pal({ robe: 0x1e2a4a, tabard: 0x34466e }), unlock: 'trial-first' },
      { id: 'forest',  name: 'Forest',      set: pal({ robe: 0x24331f, tabard: 0x3e5236 }), unlock: 'lothal' },
      { id: 'crimson', name: 'Crimson',     set: pal({ robe: 0x4a1414, tabard: 0x6e2424 }), unlock: 'mustafar' },
      { id: 'council', name: 'Council white', set: pal({ robe: 0xcfc8b8, tabard: 0xa8873e }), earn: { top: 'Grand Master' } },   // (the post-game's: the top rank's)
    ] },
    { id: 'tunic', label: 'TUNIC', kind: 'color', options: [
      // (cream first, so it is what a new Jedi wears: tan is so near a skin tone that his back read as bare from the play camera)
      { id: 'cream', name: 'Cream',    set: pal({ tunic: 0xd2c4a2 }) },
      { id: 'tan',   name: 'Tan',      set: pal({ tunic: 0x9c7d58 }) },
      { id: 'white', name: 'White',    set: pal({ tunic: 0xe6e2d8 }), unlock: 'siege' },
      { id: 'brown', name: 'Brown',    set: pal({ tunic: 0x7a5c3e }), unlock: 'refuge' },
      { id: 'grey',  name: 'Grey',     set: pal({ tunic: 0x6e6a66 }), unlock: 'hoth' },
      { id: 'black', name: 'Black',    set: pal({ tunic: 0x2e2a28 }), unlock: 'chase' },
    ] },
    rankRow('jedi', 'robetrim'),
    // the edge of the robes in the colour of the path they walk (data/jedi-paths.js), once they have one
    { id: 'paththread', label: 'PATH COLOUR', kind: 'part', options: [
      { id: 'shown',  name: 'On the hem', set: parts({ paththread: 'shown' }) },
      { id: 'hidden', name: 'Hidden',     set: parts({ paththread: 'hidden' }) },
    ] },
    // belt, bracers and boots, as one set of leathers
    { id: 'leather', label: 'LEATHERS', kind: 'color', options: [
      { id: 'dark',    name: 'Dark brown', set: pal({ leather: 0x23170f, boot: 0x1a120c }) },
      { id: 'saddle',  name: 'Saddle tan', set: pal({ leather: 0x6b4426, boot: 0x4a2f1c }) },
      { id: 'black',   name: 'Black',      set: pal({ leather: 0x121214, boot: 0x0e0e10 }) },
      { id: 'grey',    name: 'Slate',      set: pal({ leather: 0x3c3f45, boot: 0x2a2c31 }), unlock: 'siege' },
      { id: 'oxblood', name: 'Oxblood',    set: pal({ leather: 0x4a1a16, boot: 0x33110f }), unlock: 'mustafar' },
    ] },
    // the buckles, the food capsules on the belt
    { id: 'trim', label: 'METALWORK', kind: 'color', options: [
      { id: 'brass',  name: 'Brass',      set: pal({ trim: 0xb08a4a }) },
      { id: 'steel',  name: 'Steel',      set: pal({ trim: 0x9aa4b0 }) },
      { id: 'iron',   name: 'Black iron', set: pal({ trim: 0x33363c }) },
      { id: 'copper', name: 'Copper',     set: pal({ trim: 0xa85c38 }) },
      { id: 'gold',   name: 'Gold',       set: pal({ trim: 0xe0b040 }), unlock: 'won' },
    ] },
    // THE SABER BUILDER's rows (data/saber-parts.js): the kyber crystal (the blade's colour: the form's own, blue / green /
    // violet so the colour tells the stance, or a crystal in a hue no form uses), the hilt, the emitter and the pommel.
    // `bench` rows show on the customizer's SABER tab, not its LOOKS; their parts are earned (`earn`, game/wardrobe.js)
    ...benchRows(),
    { id: 'build', label: 'BUILD', kind: 'part', options: [
      { id: 'standard', name: 'Standard', set: { build: { bulk: 1, shoulders: 1 } } },
      { id: 'lean',     name: 'Lean',     set: { build: { bulk: 0.94, shoulders: 0.96 } } },
      { id: 'broad',    name: 'Broad',    set: { build: { bulk: 1.1, shoulders: 1.07 } } },
    ] },
    ...kitRows(lookRowsOf('jedi'), false),   // (what a mastered place and finished assignments bring: data/places.js, data/assignments.js)
    // how worn the hero starts each fight: dust, scuffs and chipped paint (player/model/wear.js); hits add soot as it goes
    { id: 'wear', label: 'BATTLE WEAR', kind: 'part', options: [
      { id: 'fresh',  name: 'Fresh',       set: { wear: 0 } },
      { id: 'field',  name: 'Field',       set: { wear: 0.4 }, unlock: 'archive' },
      { id: 'worn',   name: 'Battle-worn', set: { wear: 0.9 }, unlock: 'hoth' },
    ] },
  ],

  mando: [
    { id: 'helmet', label: 'HELMET', kind: 'part', options: [
      { id: 'clean',  name: 'Classic', set: parts({ helmet: 'clean' }) },
      { id: 'tvisor', name: 'Hunter',  set: parts({ helmet: 'tvisor' }), unlock: 'trial-first' },
      { id: 'crest',  name: 'Crested', set: parts({ helmet: 'crest' }), unlock: 'mustafar' },
      { id: 'owl',    name: 'Nite Owl', set: parts({ helmet: 'owl' }), unlock: 'refuge' },
    ] },
    { id: 'shoulders', label: 'SHOULDERS', kind: 'part', options: [
      { id: 'pauldrons', name: 'Pauldrons', set: parts({ arms: 'pauldrons' }), unlock: 'refuge' },
      { id: 'heavy',     name: 'Heavy',     set: parts({ arms: 'heavy' }), unlock: 'trial-knight' },
      { id: 'bare',      name: 'Scout',     set: parts({ arms: 'bare' }) },
    ] },
    { id: 'cape', label: 'CAPE', kind: 'part', options: [
      { id: 'half', name: 'Half',  set: parts({ cape: 'half' }), unlock: 'siege' },
      { id: 'full', name: 'Full',  set: parts({ cape: 'full' }), unlock: 'hoth' },
      { id: 'none', name: 'None',  set: parts({ cape: 'none' }) },
    ] },
    rankRow('mando', 'pelt'), rankRow('mando', 'banner'),   // (what the ranks bring: data/rank-looks.js)
    // main plates + the darker secondary plates, as one scheme
    { id: 'armor', label: 'ARMOUR', kind: 'color', options: [
      { id: 'beskar',  name: 'Beskar',      set: pal({ beskar: 0x9aa7b5, beskar2: 0x667381 }) },
      { id: 'gunmetal',name: 'Gunmetal',    set: pal({ beskar: 0x5c636c, beskar2: 0x3b4048 }), unlock: 'archive' },
      { id: 'fett',    name: 'Hunter green',set: pal({ beskar: 0x5f6e45, beskar2: 0x7e4428 }), unlock: 'trial-acrobat' },
      { id: 'watch',   name: 'Death Watch', set: pal({ beskar: 0x3e5f8a, beskar2: 0xaab4c0 }), unlock: 'mustafar' },
      { id: 'clan',    name: 'Clan red',    set: pal({ beskar: 0x8a2a26, beskar2: 0x4a4f58 }), unlock: 'jakku' },
      { id: 'gold',    name: 'Gold',        set: pal({ beskar: 0xc9a24a, beskar2: 0x76664a }), unlock: 'won' },
      { id: 'white',   name: 'Ivory',       set: pal({ beskar: 0xd6dbe0, beskar2: 0x8a929b }), unlock: 'hoth' },
      { id: 'shadow',  name: 'Shadow',      set: pal({ beskar: 0x2c2f35, beskar2: 0x1b1d21 }), unlock: 'chase' },
      { id: 'mandalor', name: 'Mand\'alor',  set: pal({ beskar: 0x17181b, beskar2: 0xc9a24a }), earn: { top: 'Mand\'alor' } },   // (the post-game's: the top rank's)
    ] },
    { id: 'accent', label: 'ACCENT', kind: 'color', options: [
      { id: 'rust',   name: 'Rust',   set: pal({ accent: 0xb84327 }) },
      { id: 'blue',   name: 'Blue',   set: pal({ accent: 0x2f6b8a }), unlock: 'siege' },
      { id: 'gold',   name: 'Gold',   set: pal({ accent: 0xc9a24a }), unlock: 'lothal' },
      { id: 'green',  name: 'Green',  set: pal({ accent: 0x4f7a3a }), unlock: 'lothal' },
      { id: 'violet', name: 'Violet', set: pal({ accent: 0x6a3a8a }), unlock: 'mustafar' },
      { id: 'white',  name: 'White',  set: pal({ accent: 0xd8dde2 }), unlock: 'trial-knight' },
      { id: 'black',  name: 'Black',  set: pal({ accent: 0x1f2126 }), unlock: 'chase' },
    ] },
    // painted over the plate in the accent colour (tools/blender/mando.py markings)
    { id: 'paint', label: 'MARKINGS', kind: 'part', options: [
      { id: 'none',     name: 'None',     set: parts({ paint: 'none' }) },
      { id: 'stripes',  name: 'Stripes',  set: parts({ paint: 'stripes' }) },
      { id: 'chevrons', name: 'Chevrons', set: parts({ paint: 'chevrons' }), unlock: 'archive' },
      { id: 'claws',    name: 'Claw marks', set: parts({ paint: 'claws' }), unlock: 'siege' },
    ] },
    rankRow('mando', 'helmpaint'),
    { id: 'visor', label: 'VISOR', kind: 'color', options: [
      { id: 'black',  name: 'Black',  sw: 0x16343f, set: pal({ visor: 0x07090c, visorGlow: 0x07161c }) },
      { id: 'amber',  name: 'Amber',  sw: 0xc27a1e, set: pal({ visor: 0x2a1604, visorGlow: 0x7a4206 }) },
      { id: 'blue',   name: 'Blue',   sw: 0x2f7fb8, set: pal({ visor: 0x04121f, visorGlow: 0x0c4a78 }), unlock: 'lothal' },
      { id: 'red',    name: 'Red',    sw: 0xa8201c, set: pal({ visor: 0x1c0404, visorGlow: 0x6a0c0a }), unlock: 'jakku' },
      { id: 'green',  name: 'Green',  sw: 0x3f8a3a, set: pal({ visor: 0x06160a, visorGlow: 0x1a5a20 }), unlock: 'chase' },
    ] },
    { id: 'leather', label: 'LEATHER', kind: 'color', options: [
      { id: 'brown', name: 'Brown', set: pal({ strap: 0x4d3623 }) },
      { id: 'black', name: 'Black', set: pal({ strap: 0x211f20 }) },
      { id: 'tan',   name: 'Tan',   set: pal({ strap: 0x8a6440 }), unlock: 'archive' },
      { id: 'grey',  name: 'Grey',  set: pal({ strap: 0x55565a }), unlock: 'hoth' },
      { id: 'oxblood', name: 'Oxblood', set: pal({ strap: 0x4a1c1a }), unlock: 'siege' },
    ] },
    { id: 'suit', label: 'FLIGHT SUIT', kind: 'color', options: [
      { id: 'charcoal', name: 'Charcoal', set: pal({ suit: 0x2e343d }) },
      { id: 'brown',    name: 'Brown',    set: pal({ suit: 0x4a3a2a }) },
      { id: 'olive',    name: 'Olive',    set: pal({ suit: 0x3c4230 }), unlock: 'archive' },
      { id: 'navy',     name: 'Navy',     set: pal({ suit: 0x222b40 }), unlock: 'lothal' },
      { id: 'black',    name: 'Black',    set: pal({ suit: 0x16171a }), unlock: 'jakku' },
    ] },
    { id: 'cloth', label: 'CAPE COLOUR', kind: 'color', options: [
      { id: 'sand',  name: 'Sand',     set: pal({ cloth: 0x7b6b52 }) },
      { id: 'black', name: 'Black',    set: pal({ cloth: 0x1e1d20 }), unlock: 'refuge' },
      { id: 'red',   name: 'Red',      set: pal({ cloth: 0x6a1d1a }), unlock: 'trial-acrobat' },
      { id: 'grey',  name: 'Grey',     set: pal({ cloth: 0x5a5a5e }), unlock: 'hoth' },
      { id: 'blue',  name: 'Blue',     set: pal({ cloth: 0x27385a }), unlock: 'mustafar' },
    ] },
    rankRow('mando', 'capetrim'),
    // THE BESKAR FORGE's rows (data/beskar-forge.js): the forged sidegrade, the signet, the vambraces and the chest kit.
    // `bench` rows show on the forge's own screen (ui/kitbench.js), not the customizer's LOOKS; their pieces are earned
    ...kitRows(FORGE),
    { id: 'build', label: 'BUILD', kind: 'part', options: [
      { id: 'standard', name: 'Standard', set: { build: { bulk: 1, shoulders: 1 } } },
      { id: 'lean',     name: 'Lean',     set: { build: { bulk: 0.95, shoulders: 0.97 } } },
      { id: 'heavy',    name: 'Heavy',    set: { build: { bulk: 1.12, shoulders: 1.08 } } },
    ] },
    ...kitRows(lookRowsOf('mando'), false),   // (what a mastered place and finished assignments bring: data/places.js, data/assignments.js)
    // how worn the hero starts each fight: dust, scuffs and chipped paint (player/model/wear.js); hits add soot as it goes
    { id: 'wear', label: 'BATTLE WEAR', kind: 'part', options: [
      { id: 'fresh',  name: 'Fresh',       set: { wear: 0 } },
      { id: 'field',  name: 'Field',       set: { wear: 0.4 }, unlock: 'trial-first' },
      { id: 'worn',   name: 'Battle-worn', set: { wear: 0.9 }, unlock: 'jakku' },
    ] },
  ],
  // the clone trooper (player/model/trooper.js): the gear, the legion and its colours, the kama. He starts a plain
  // trooper in Phase II plates, earns a captain's helmet and pauldron at his first promotion and the ARC kit at his second
  // (game/wardrobe.js PROMOTIONS)
  trooper: [
    // `path`: his from the moment he takes a signature path, before the chapter it is in has closed (game/corps.js). `fork`: open once the trooper has taken that signature path (game/wardrobe.js); `forkPick`: what the row wears,
    // when nothing is picked, after the latest path taken (the Commando's Katarn kit, no kama)
    { id: 'helmet', label: 'HELMET', kind: 'part', forkPick: { commando: 'commando' }, options: [
      { id: 'arc',     name: 'ARC',      set: parts({ helmet: 'arc' }), unlock: 'chase', path: true },
      { id: 'commando', name: 'Commando', set: parts({ helmet: 'commando' }), unlock: 'chase', path: true, fork: 'commando' },
      { id: 'captain', name: 'Captain',  set: parts({ helmet: 'captain' }), unlock: 'trial-first' },
      { id: 'phase2',  name: 'Trooper',  set: parts({ helmet: 'phase2' }) },
      { id: 'phase1',  name: 'Phase I',  set: parts({ helmet: 'phase1' }), unlock: 'archive' },
    ] },
    // the glass in the bucket's visor (the Commando's lit one keeps its own colour)
    { id: 'visor', label: 'VISOR', kind: 'color', options: [
      { id: 'black',  name: 'Black',  set: pal({ visor: 0x07090c }) },
      { id: 'cobalt', name: 'Cobalt', set: pal({ visor: 0x0d3a7a }), unlock: 'refuge' },
      { id: 'amber',  name: 'Amber',  set: pal({ visor: 0xa85a10 }), unlock: 'jakku' },
      { id: 'crimson', name: 'Crimson', set: pal({ visor: 0x7a1414 }), unlock: 'trial-first' },
      { id: 'jade',   name: 'Jade',   set: pal({ visor: 0x0f5a38 }), unlock: 'chase' },
    ] },
    { id: 'shoulders', label: 'SHOULDERS', kind: 'part', forkPick: { commando: 'commando' }, options: [
      { id: 'arc',     name: 'ARC pauldron', set: parts({ arms: 'arc' }), unlock: 'chase', path: true },
      { id: 'commando', name: 'Commando plates', set: parts({ arms: 'commando' }), unlock: 'chase', path: true, fork: 'commando' },
      { id: 'captain', name: 'Captain',      set: parts({ arms: 'captain' }), unlock: 'trial-first' },
      { id: 'phase2',  name: 'Bare',         set: parts({ arms: 'phase2' }) },
    ] },
    // the ARC's black collar yoke and pouches, and the legion paint on the legs: on, or plain Phase II plates
    { id: 'gear', label: 'GEAR', kind: 'part', forkPick: { commando: 'commando' }, options: [
      { id: 'arc',    name: 'ARC',     set: parts({ torso: 'arc', legs: 'arc' }), unlock: 'chase', path: true },
      { id: 'commando', name: 'Katarn plate', set: parts({ torso: 'commando', legs: 'commando' }), unlock: 'chase', path: true, fork: 'commando' },
      { id: 'phase2', name: 'Phase II', set: parts({ torso: 'phase2', legs: 'phase2' }) },
    ] },
    { id: 'kama', label: 'KAMA', kind: 'part', forkPick: { commando: 'none' }, options: [
      { id: 'long', name: 'Kama', set: parts({ kama: 'long' }), unlock: 'chase', path: true },
      { id: 'none', name: 'None', set: parts({ kama: 'none' }) },
    ] },
    // the legion's colour: the pauldron, the visor paint, the knees and the bands. A plain trooper's are grey; each rank
    // he earns brings its own (the Legends ranks: green sergeant, blue lieutenant, red captain, yellow commander), listed
    // highest first so the newest rank's colour goes on by itself unless one is picked (game/wardrobe.js PROMOTIONS)
    { id: 'legion', label: 'LEGION', kind: 'color', options: [
      { id: 'yellow', name: 'Commander yellow', set: pal({ mark: 0xd6b23a }), unlock: 'trial-knight' },
      { id: 'red',    name: 'Captain red',      set: pal({ mark: 0xb0302a }), unlock: 'trial-first' },
      { id: 'blue',   name: 'Lieutenant blue',  set: pal({ mark: 0x2f7fd6 }), unlock: 'refuge' },
      { id: 'green',  name: 'Sergeant green',   set: pal({ mark: 0x4a7a3a }), unlock: 'siege' },
      { id: 'grey',   name: 'Trooper grey',     set: pal({ mark: 0x8a949e }) },
      { id: 'orange', name: 'Gold-orange',      set: pal({ mark: 0xd8822a }), unlock: 'archive' },
      { id: 'violet', name: 'Violet',           set: pal({ mark: 0x6a4a9a }), unlock: 'jakku' },
      { id: 'black',  name: 'Black',            set: pal({ mark: 0x1f2126 }), unlock: 'chase' },
    ] },
    // how much of the armour the legion's colour covers: his rank's own marks, or painted bands over every plate
    { id: 'livery', label: 'LEGION PAINT', kind: 'part', options: [
      { id: 'none', name: 'Rank marks',  set: parts({ livery: 'none' }) },
      { id: 'full', name: 'Full legion', set: parts({ livery: 'full' }), unlock: 'hoth' },
    ] },
    { id: 'cloth', label: 'KAMA COLOUR', kind: 'color', options: [
      { id: 'black', name: 'Black', set: pal({ cloth: 0x141518 }) },
      { id: 'blue',  name: 'Blue',  set: pal({ cloth: 0x22406a }), unlock: 'chase', path: true },
      { id: 'red',   name: 'Red',   set: pal({ cloth: 0x6a1d1a }), unlock: 'spearhead' },
      { id: 'khaki', name: 'Khaki', set: pal({ cloth: 0x7b6b52 }), unlock: 'chase' },
      { id: 'grey',  name: 'Grey',  set: pal({ cloth: 0x4a4c50 }), unlock: 'won' },
    ] },
    { id: 'kamatrim', label: 'KAMA TRIM', kind: 'part', options: [
      { id: 'plain',  name: 'Plain',         set: parts({ kamatrim: 'plain' }) },
      { id: 'trim',   name: 'Legion trim',   set: parts({ kamatrim: 'trim' }), unlock: 'chase', path: true },
      { id: 'hazard', name: 'Hazard stripes', set: parts({ kamatrim: 'hazard' }), unlock: 'spearhead' },
      ...rankOptions('trooper', 'kamatrim'),
    ] },
    rankRow('trooper', 'cloak'),
    // THE ARMORY LOCKER's rows (data/trooper-locker.js): the power pack and the squad specialist (the two sidegrades),
    // the armour paint (the plates' colour: it was the PLATES row here, same id), the company markings, the helmet gear and
    // the DC-15's stock and finish. `bench` rows show on the locker's own screen (ui/kitbench.js); their parts are earned
    ...kitRows(LOCKER),
    { id: 'build', label: 'BUILD', kind: 'part', options: [
      { id: 'standard', name: 'Standard', set: { build: { bulk: 1, shoulders: 1 } } },
      { id: 'lean',     name: 'Lean',     set: { build: { bulk: 0.95, shoulders: 0.97 } } },
      { id: 'heavy',    name: 'Heavy',    set: { build: { bulk: 1.12, shoulders: 1.08 } } },
    ] },
    ...kitRows(lookRowsOf('trooper'), false),   // (what a mastered place and finished assignments bring: data/places.js, data/assignments.js)
    { id: 'wear', label: 'BATTLE WEAR', kind: 'part', options: [
      { id: 'fresh',  name: 'Fresh',       set: { wear: 0 } },
      { id: 'field',  name: 'Field',       set: { wear: 0.4 }, unlock: 'siege' },
      { id: 'worn',   name: 'Battle-worn', set: { wear: 0.9 }, unlock: 'hoth' },
    ] },
  ],
};

CUSTOMIZE.six = sixRows(CUSTOMIZE.jedi);   // SIX, the fourth hero: the Jedi's body in their own clothes. Their picks dress the Jedi's figure while they are in hand (`as`, below)

// THE CUSTOMIZER'S TABS (ui/customizer.js): each hero's rows by what they dress, in the order shown. `close` tabs bring the
// camera in on the head. A row listed in none of them shows on the last tab, so a new one is never lost
export const LOOK_TABS = {
  six: SIX_TABS,
  jedi: [
    { id: 'head',    label: 'FACE',    close: true, rows: ['body', 'skin', 'hair', 'herhair', 'hairColor', 'beard', 'eyes', 'marks'] },
    { id: 'wear',    label: 'OUTFIT',  rows: ['outfit', 'hood', 'outerRobe', 'neck', 'guard', 'forearms', 'build'] },
    { id: 'colours', label: 'COLOURS', rows: ['robe', 'tunic', 'plate', 'legion', 'leather', 'trim'] },
    { id: 'details', label: 'DETAILS', rows: ['robetrim', 'paththread', 'world', 'tally', 'wear'] },
  ],
  mando: [
    { id: 'head',    label: 'HELMET',  close: true, rows: ['helmet', 'helmpaint', 'visor'] },
    { id: 'wear',    label: 'ARMOUR',  rows: ['shoulders', 'cape', 'capetrim', 'pelt', 'banner', 'build'] },
    { id: 'colours', label: 'COLOURS', rows: ['armor', 'accent', 'leather', 'suit', 'cloth'] },
    { id: 'details', label: 'DETAILS', rows: ['paint', 'world', 'tally', 'wear'] },
  ],
  trooper: [
    { id: 'head',    label: 'HELMET',  close: true, rows: ['helmet', 'visor'] },
    { id: 'wear',    label: 'ARMOUR',  rows: ['shoulders', 'gear', 'kama', 'kamatrim', 'cloak', 'build'] },
    { id: 'colours', label: 'COLOURS', rows: ['legion', 'livery', 'cloth'] },
    { id: 'details', label: 'DETAILS', rows: ['world', 'tally', 'wear'] },
  ],
};
export function tabRows(hero, tab){
  const tabs = LOOK_TABS[hero], rows = CUSTOMIZE[hero].filter(r => !r.bench), t = tabs.find(x => x.id === tab) || tabs[0];
  const out = t.rows.map(id => rows.find(r => r.id === id)).filter(Boolean);
  return t === tabs[tabs.length - 1] ? [...out, ...rows.filter(r => !tabs.some(x => x.rows.includes(r.id)))] : out;
}

// the option a row has picked (its first one when nothing, or an unknown id, was saved)
export function pickedOption(row, picks = {}){
  return row.options.find(o => o.id === picks[row.id]) || row.options[0];
}

// picks { jedi: { rowId: optionId }, mando: {...} } → a look (appearance.js) holding just what the options set
export function lookFromPicks(picks = {}){
  const look = {};
  for (const hero of ['jedi', 'mando', 'trooper']){
    let h = {}; const who = hero === 'jedi' && picks.as === 'six' ? 'six' : hero;
    for (const row of CUSTOMIZE[who]) h = mergeLook(h, pickedOption(row, picks[who]).set);
    look[hero] = h;
  }
  return look;
}

// the option a hero WEARS for a row: the one picked if it is open (game/wardrobe.js), else the row's first open one
export function wornOption(hero, row, picks = {}){
  const fp = row.forkPick && picks[row.id] == null && row.forkPick[trooperFork()];
  const pref = fp && row.options.find(x => x.id === fp);
  if (pref && optionOpen(hero, row, pref)) return pref;
  const o = pickedOption(row, picks);
  return optionOpen(hero, row, o) ? o : (row.options.find(x => optionOpen(hero, row, x)) || row.options[0]);
}
// the picks with a prize put on (ui/payoff-ui.js, ui/prizes-ui.js). A trim shows on what it trims: with no cape or kama on,
// the first one the hero owns goes on with it
const TRIMS = { capetrim: 'cape', kamatrim: 'kama' };
export function withPick(hero, picks, row, id){
  const mine = { ...(picks[hero] || {}), [row]: id }, on = CUSTOMIZE[hero].find(r => r.id === TRIMS[row]);
  if (on && wornOption(hero, on, mine).id === 'none'){ const o = on.options.find(x => x.id !== 'none' && optionOpen(hero, on, x)); if (o) mine[on.id] = o.id; }
  return { ...picks, [hero]: mine };
}
// picks → the picks actually worn: every row of every hero, a locked pick swapped for the row's first open option.
// What dresses the player, the showcase and what a co-op partner is sent (they build it as it comes). `as`: Six is in hand, so the
// Jedi's figure wears Six's
export function wornPicks(picks = {}){
  const out = asSix() ? { as: 'six' } : {};
  for (const hero in CUSTOMIZE){
    out[hero] = {};
    for (const row of CUSTOMIZE[hero]) out[hero][row.id] = wornOption(hero, row, picks[hero]).id;
  }
  return out;
}

// the swatch colour for a colour option
export const swatchOf = o => o.sw ?? o.set.saber ?? Object.values(o.set.palette || {})[0];
