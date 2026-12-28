// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARMORY LOCKER, as data: the clone trooper's version of the Jedi's saber builder (data/saber-parts.js). Edit the
// words and numbers freely. ui/kitbench.js shows the locker, player/model/trooper.js and model/weapons.js (dc15) build the
// parts, game/saber-bench.js fits the power pack to the run, allies/squad.js fits the specialist, game/profile.js hands
// parts out.
//
// PARTS ARE EARNED, AND KEPT, exactly as the saber builder's are: `earn` reads the trooper's persistent profile (one ask per
// part, the same asks as data/saber-parts.js, and the squad's own: revives / squadWaves), so a part outlives every run and
// NEW GAME. An option with `unlock` instead is one of the campaign's chapter looks (data/customize.js), kept here
// because it belongs in the locker. No `earn` and no `unlock`: in the locker from the first day.
//
// TWO SIDEGRADES, THE SAME GUARDRAIL AS A KYBER CRYSTAL. The POWER PACK changes the trooper's own numbers (`fx` on
// player.up as [field, op, value], put on and taken off cleanly by game/saber-bench.js): one gain at or under ATTUNE_CAP,
// paid for elsewhere by at least two thirds of its size. The SPECIALIST changes one squadmate (SGT. VANT, the first on
// the roster) into one of the squad's own specialist roles (data/allies.js SQUAD.roles): what the role is good at is the
// gain, what it gives up (a medic's light bolts, a heavy's loose bursts, a marksman's slow shots) is the cost.
// Everything else is looks only: how the trooper reads, never how hard he hits.
//
// No imports but the leaf data/saber-parts.js: data/customize.js and the model read this while the modules load.
import { ATTUNE_CAP } from './saber-parts.js';
export { ATTUNE_CAP };

// THE POWER PACK slotted into the DC-15 (and the DC-17s' cells): the sidegrade the trooper carries into every mode
export const POWER_PACKS = [
  { id: 'standard', name: 'Standard issue', att: 'STANDARD ISSUE', ds: 'The pack every clone is handed on Kamino. No sidegrade.', fx: [] },
  { id: 'cryo', name: 'Cryo-pack', earn: { chapter: 'archive' }, att: 'CRYO-PACK', col: 0x8fe8ff,
    ds: 'Guns cool 12% faster · −8% shot damage', fx: [['coolMul', '*', 1.12], ['dmg', '*', 0.92]] },
  { id: 'overcharge', name: 'Overcharged', earn: { chapter: 'hoth' }, att: 'OVERCHARGED CELL', col: 0xffb84a,
    ds: '+7% shot damage · +10% heat a shot', fx: [['dmg', '*', 1.07], ['heatMul', '*', 1.1]] },
  { id: 'cycler', name: 'Rapid cycler', earn: { waves: 10 }, att: 'RAPID CYCLER', col: 0xb8ff6a,
    ds: '+6% fire rate · +8% heat a shot', fx: [['fireRate', '*', 1.06], ['heatMul', '*', 1.08]] },
  { id: 'reserve', name: 'Reserve cell', earn: { missions: 2 }, att: 'RESERVE CELL', col: 0xd08aff,
    ds: '+10% field energy regen · guns cool 8% slower', fx: [['forceRegen', '*', 1.1], ['coolMul', '*', 0.92]] },
  // the packs that change how his kit behaves, not just how his guns run
  { id: 'charger', name: 'Frag charger', earn: { chapter: 'trial-acrobat' }, att: 'FRAG CHARGER', col: 0xff8a4a,
    ds: 'Frag grenades recharge 12% faster · −8% shot damage', fx: [['fragRate', '*', 1.12], ['dmg', '*', 0.92]] },
  { id: 'relay', name: 'Scan relay', earn: { squadWaves: 5 }, att: 'SCAN RELAY', col: 0x7fd0ff,
    ds: 'Recon scan marks last 12% longer · field energy regen 8% slower', fx: [['scanTime', '*', 1.12], ['forceRegen', '*', 0.92]] },
  { id: 'demo', name: 'Demo cell', earn: { revives: 10 }, att: 'DEMO CELL', col: 0xffd24a,
    ds: '+12% grenade, charge and launcher damage · −8% shot damage', fx: [['ordnance', '*', 1.12], ['dmg', '*', 0.92]] },
];

// THE SPECIALIST: SGT. VANT's kit. `role` is a data/allies.js SQUAD.roles key, `pins` makes his bolts pin (as HAMMER's
// rotary does), `tag` is his mark in the squad panel
export const SPECIALISTS = [
  { id: 'rifle', name: 'Rifleman', att: 'RIFLEMAN', ds: 'Sgt. Vant carries his DC-15 like the rest of the squad. No sidegrade.' },
  { id: 'medic', name: 'Medic', earn: { revives: 3 }, role: 'medic', tag: '✚', att: 'FIELD MEDIC',
    ds: 'Vant patches you and the squad near him · his bolts hit a third lighter' },
  { id: 'heavy', name: 'Heavy', earn: { chapter: 'lothal' }, role: 'heavy', pins: true, tag: '▮', att: 'HEAVY GUNNER',
    ds: 'Vant carries a rotary that pins what it hits · loose bursts, each bolt lighter' },
  { id: 'marksman', name: 'Marksman', earn: { squadWaves: 8 }, role: 'scout', tag: '⌖', att: 'MARKSMAN',
    ds: 'Vant picks off the far line with a long rifle · slow shots, and he takes hits worse' },
];
export const specialistOf = (id) => SPECIALISTS.find(s => s.id === id) || SPECIALISTS[0];

/* ---------- the looks ---------- */
// ARMOUR PAINT: the plates' colour. The first four are the campaign's (their `unlock`s as they were on the customizer's
// PLATES row: the row id stays 'plate', so saved picks carry over); the rest are earned
export const PAINTS = [
  { id: 'white',  name: 'White',   set: { palette: { plate: 0xe8e8e3 } } },
  { id: 'ivory',  name: 'Ivory',   set: { palette: { plate: 0xd8d0b8 } }, unlock: 'lothal' },
  { id: 'grey',   name: 'Grey',    set: { palette: { plate: 0xa8adb2 } }, unlock: 'jakku' },
  { id: 'shadow', name: 'Shadow',  set: { palette: { plate: 0x34373c, grey: 0x16171a } }, unlock: 'spearhead' },
  { id: 'desert', name: 'Desert',  set: { palette: { plate: 0xcbb48a } }, earn: { arcade: 1 }, line: 'Sand-washed for the dune worlds.' },
  { id: 'jungle', name: 'Jungle',  set: { palette: { plate: 0x7d8462 } }, earn: { waves: 5 }, line: 'Swamp-green, for the long nights on the line.' },
  { id: 'guard',  name: 'Guard red', set: { palette: { plate: 0x9a302b } }, earn: { won: 1 }, line: 'The capital\'s own colour. Worn by the few who came home.' },
  { id: 'memorial', name: 'Memorial grey', set: { palette: { plate: 0x5b6068, grey: 0xd9d5c6 } }, earn: { tags: 14 }, line: 'Dark grey plate with pale seams. You wear it for fourteen brothers whose tags you carry.' },
  { id: 'oldguard', name: 'Old guard', set: { palette: { plate: 0xe4d7ae, grey: 0x5a2f26 } }, earn: { missions: 18 }, line: 'Old cream plate, oxblood at the seams. Nobody has been issued this since the first year.' },
  // the RAID's RARE paint (`rare`, data/raids.js): looks only
  { id: 'vessel', name: 'Vessel black', set: { palette: { plate: 0x2c2832, grey: 0x7a5ab0 } }, earn: { raids: 1 }, rare: true, line: 'Black plate with violet seams, the colours of the thing you put back in the dark.' },
  { id: 'warded', name: 'Ward violet', set: { palette: { plate: 0x8a74b8, grey: 0x2a2232 } }, earn: { raids: 5 }, rare: true, line: 'Painted the colour of his wards. The squad knows where you have been.' },
  // the post-game's LEGENDARY pieces (`legend`): looks only, like the rest
  // the mission medals' (data/medals.js)
  { id: 'honour', name: 'Honour blue', set: { palette: { plate: 0x3a5a8c, grey: 0xd0d4da } }, earn: { medals: 20 }, line: 'Deep blue plate with white seams, for a trooper who runs it again and runs it cleaner.' },
  { id: 'victor', name: 'Victor bronze', set: { palette: { plate: 0x9a6a3e, grey: 0x2e2620 } }, earn: { medals: 60 }, line: 'Bronze plate. The company paints it on the ones with a medal for every job.' },
  { id: 'parade', name: 'Parade', set: { palette: { plate: 0xf4f4f0, grey: 0xb08a3a } }, earn: { medals: 85 }, line: 'White without a mark on it, gold at every seam. You have to be very good to stay that clean.' },
  { id: 'marshal', name: 'Marshal gold', set: { palette: { plate: 0xc29a45, grey: 0x3a3428 } }, earn: { top: 'Marshal Commander' }, legend: true, line: 'Gold plate. The legion knows who wears it.' },
];
// COMPANY MARKINGS: painted in the legion colour (the customizer's LEGION row), over whatever plates he wears (the
// mourning bands and the saber scars are black on any of them)
export const MARKINGS = [
  { id: 'none',    name: 'Plain',      line: 'Clean plates. Nothing to say who you are.' },
  { id: 'stripes', name: 'Stripes',    earn: { chapter: 'siege' }, line: 'A stripe over the bucket and down each arm.' },
  { id: 'tally',   name: 'Kill tally', earn: { squadWaves: 3 }, line: 'Hash marks on the chest plate, one for every wave the squad came through.' },
  { id: 'sigil',   name: 'Company sigil', earn: { chapter: 'trial-knight' }, line: 'The company\'s winged crest on the chest.' },
  { id: 'hand',    name: 'Relief hand', earn: { sides: 3 }, line: 'The mark the relief columns paint on: an open hand. People on the ground look for it.' },
  { id: 'memorial', name: 'Mourning bands', earn: { tags: 4 }, line: 'Black round the bucket and round both arms, for the brothers whose tags you carry.' },
  { id: 'scars',   name: 'Saber scars', earn: { duels: 5 }, line: 'Burns across the chest, the bucket and one arm, painted where a blade nearly had you.' },
  { id: 'campaign', name: 'Campaign bars', earn: { missions: 6 }, line: 'A block of bars on the chest and down the bucket, one for each front.' },
  { id: 'unbroken', name: 'Unbroken ring', earn: { squadWaves: 25 }, line: 'A star with eight dots round it, and none of them missing.' },
  { id: 'vessel',  name: 'Vessel\'s eye', earn: { raids: 10 }, rare: true, line: 'An eye, wide open. It looked at you first.' },
  { id: 'chevrons', name: 'Marshal\'s chevrons', earn: { top: 'Marshal Commander' }, legend: true, line: 'Three chevrons on the chest and a bar on each shoulder: the Marshal Commander\'s.' },
];
// HELMET GEAR: what's clipped to the bucket
export const HELMET_GEAR = [
  { id: 'none',    name: 'As issued',  line: 'Just the bucket.' },
  { id: 'macro',   name: 'Macrobinoculars', earn: { missions: 1 }, line: 'A scope visor on a hinge, swung down over the T.' },
  { id: 'visor',   name: 'Sun visor',  earn: { chapter: 'jakku' }, line: 'A wide brim over the visor, against the glare.' },
  { id: 'antenna', name: 'Comms antenna', earn: { revives: 6 }, line: 'A long whip antenna for the company net.' },
  { id: 'mohawk',  name: 'Painted fin', earn: { squadWaves: 12 }, line: 'A tall fin over the crown, in the legion colour.' },
  { id: 'lamps',   name: 'Twin lamps', earn: { arcade: 5 }, line: 'A work lamp at each temple, looking where you look.' },
  { id: 'goggles', name: 'Goggles',    earn: { sides: 6 }, line: 'Pushed up on the brow, for sand and for sparks.' },
  { id: 'tagchain', name: 'Tag chain', earn: { tags: 8 }, line: 'The tags you brought home, on a chain round the bucket.' },
  { id: 'siege',   name: 'Siege plates', earn: { waves: 80 }, line: 'Plate over the plate, bolted on for the long nights.' },
  { id: 'command', name: 'Command array', earn: { ng: 1 }, legend: true, line: 'Twin rangefinders and a lit sensor bar over the T. Fitted on the second road.' },
];
// BACKPACK: what he carries over the pack every clone wears
export const BACKPACKS = [
  { id: 'standard', name: 'Standard pack', line: 'The pack every clone is issued.' },
  { id: 'radio',    name: 'Long-range radio', earn: { chapter: 'hoth' }, line: 'A tall radio pack, its whip antenna up past the bucket.' },
  { id: 'heavy',    name: 'Heavy pack', earn: { revives: 12 }, line: 'A big supply pack with a bedroll and two canisters.' },
  { id: 'ammo',     name: 'Ammo rack', earn: { caches: 3 }, line: 'Cells and grenades racked where your hand goes, all of it out of the caches.' },
  { id: 'medic',    name: 'Medic\'s pack', earn: { revives: 25 }, line: 'Bacta, bandages and a rolled litter. You keep getting them back up.' },
  { id: 'assault',  name: 'Assault pack', earn: { missions: 12 }, line: 'Low, hard and quick, with nothing on it that can catch on a door.' },
  { id: 'expedition', name: 'Expedition pack', earn: { sides: 9 }, line: 'A month of food, a blanket, a rope and a lamp, for the long way round.' },
  { id: 'trophy',   name: 'Trophy rack', earn: { duels: 40 }, line: 'Five lightsabers, none of them yours. Their owners came for you first.' },
];
// THE DC-15's STOCK and FINISH (model/weapons.js dc15). The barrel and scope are the rifle's MODULES (data/trooper.js
// RIFLE_MODS), swapped in the fight with 1: the locker never changes those
export const STOCKS = [
  { id: 'skeletal', name: 'Butt block', line: 'The short butt block and sling the regular DC-15 ships with.' },
  { id: 'full',     name: 'Full stock', earn: { chapter: 'trial-first' }, line: 'A solid stock with a rubber butt pad.' },
  { id: 'folded',   name: 'Folding frame', earn: { arcade: 1 }, line: 'A skeletal frame folded down the side: short and quick to bring up.' },
  { id: 'cheek',    name: 'Marksman\'s stock', earn: { arcade: 10 }, line: 'A heavy stock with a rest for the cheek and three spare rounds.' },
  { id: 'carved',   name: 'Carved stock', earn: { duels: 15 }, line: 'Dark wood, with a notch for every duellist who thought a rifle would be easy.' },
];
export const FINISHES = [
  { id: 'black',  name: 'Gunmetal',  line: 'Factory black.' },
  { id: 'legion', name: 'Legion bands', earn: { missions: 3 }, line: 'Bands in the legion colour round the shroud and the stock.' },
  { id: 'desert', name: 'Desert wrap', earn: { waves: 20 }, line: 'Tan wrap over the body and the shroud.' },
  { id: 'snow',   name: 'Snow wrap',   earn: { chapter: 'hoth' }, line: 'White panels, for the ice fields.' },
  { id: 'scavenged', name: 'Scavenged', earn: { caches: 7 }, line: 'Hazard tape, field dressing and somebody else\'s side plate. It has never jammed.' },
  { id: 'shark',  name: 'Shark',       earn: { arcade: 25 }, line: 'Teeth down the barrel and one eye. Gunship crews paint them on for luck.' },
  { id: 'scorched', name: 'Scorched',  earn: { waves: 40 }, line: 'Fired until the steel turned blue, then gold, and never cleaned.' },
  { id: 'gate',   name: 'Gate-touched', earn: { raids: 25 }, rare: true, line: 'Black violet, with the ring\'s own marks lit along it. Nobody engraved them.' },
  { id: 'gilded', name: 'Gilded',      earn: { ng: 3 }, legend: true, line: 'Gold inlay over the shroud and receiver. Only the third road gives it up.' },
];

// THE LOCKER's rows, in order (each becomes a row of data/customize.js's trooper list, with `bench: true`). `set(part)`
// is what the part changes on the look (appearance.js); a sidegrade row changes nothing there
export const LOCKER = [
  { id: 'pack', label: 'POWER PACK', kind: 'part', side: 'self', parts: POWER_PACKS, set: () => ({}),
    sub: 'Slots into the DC-15 and the DC-17s. Trades one small edge for another.' },
  { id: 'specialist', label: 'SQUAD SPECIALIST', kind: 'part', side: 'squad', parts: SPECIALISTS, set: () => ({}),
    sub: 'Sgt. Vant\'s kit. He fights as that specialist in every mode that brings the squad.' },
  { id: 'plate', label: 'ARMOUR PAINT', kind: 'color', parts: PAINTS, set: (p) => p.set, sub: 'The colour of the plates.' },
  { id: 'marking', label: 'COMPANY MARKINGS', kind: 'part', parts: MARKINGS, set: (p) => ({ parts: { marking: p.id } }), sub: 'Painted in your legion colour.' },
  { id: 'hgear', label: 'HELMET GEAR', kind: 'part', parts: HELMET_GEAR, set: (p) => ({ parts: { hgear: p.id } }), sub: 'Clipped to the bucket.' },
  { id: 'backpack', label: 'BACKPACK', kind: 'part', parts: BACKPACKS, set: (p) => ({ parts: { backpack: p.id } }), sub: 'Over the pack every clone wears.' },
  { id: 'stock', label: 'DC-15 STOCK', kind: 'part', parts: STOCKS, set: (p) => ({ rifle: { stock: p.id } }), sub: 'The regular rifle\'s stock. The Auto Barrel and Marksman modules, swapped in the fight, bring their own.' },
  { id: 'finish', label: 'DC-15 FINISH', kind: 'part', parts: FINISHES, set: (p) => ({ rifle: { finish: p.id } }), sub: 'How the rifle is painted.' },
];
// the locker's sidegrade row for the trooper's own numbers
export const SELF_ROW = 'pack';
