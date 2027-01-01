// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SANDBOX: each hero's room, the foes its panel can call in, and every ability it can hand out or take away.
// game/sandbox.js runs the mode and ui/sandbox-ui.js draws the panel from these lists; edit freely.

import { ENEMY_TYPES } from './enemies.js';
import { G, player } from '../state.js';
import { switchWeapon } from '../player/mando/weapons.js';
import { MANDO_WEAPONS, kitOf } from './mando.js';
import { setKit } from '../game/armory.js';
import { applyJetTier, applyCellTier } from '../game/progression.js';
import { SANDBOX_GROUNDS } from './battlemaps.js';
import { kitTier } from '../game/sandbox-unlocks.js';
import { TYTHON_DOJO } from './worlds.js';
import { ACADEMY_DOJO } from './academy-dojo.js';
import { SANDBOX_DUELLISTS } from './sandbox-duellists.js';

// each hero's room: the Jedi train in the dojo off the temple's training wing (its door leads there and back: data/hub.js `annex`), the Mandalorian in the throne room at Sundari
/* ARENAS — the panel's map row: the hero's own room, or any battle map (data/battlemaps.js) to try big fights on */
export const SANDBOX_MAPS = [{ id: 'room', nm: { six: 'THE SEALED HALL', jedi: 'TEMPLE DOJO', mando: 'THRONE ROOM', trooper: 'HANGAR' } },
  ...Object.values(SANDBOX_GROUNDS).map(m => ({ id: m.id, nm: m.short }))];

export const SANDBOX_LEVELS = {
  six:   { name: 'SANDBOX — THE PRACTICE FLOOR', sub: 'No waves, no clock. Press B to call in foes and choose your powers.',
           arena: 60, floor: 0x3a2826, fog: 0x1e1012, sky: 0x12080a, layout: 'dojo', theme: ACADEMY_DOJO, waves: [], hazards: {} },
  jedi:  { name: 'SANDBOX — THE TEMPLE DOJO', sub: 'No waves, no clock. Press B to call in foes and choose your powers.',
           arena: 60, floor: 0x6a3020, fog: 0x2a1a14, sky: 0x1a0e0a, layout: 'dojo', theme: TYTHON_DOJO, waves: [], hazards: {} },
  mando: { name: 'SANDBOX — THE THRONE ROOM', sub: 'No waves, no clock. Press B to call in foes and choose your gear.',
           arena: 60, floor: 0x3a4c46, fog: 0x1e2826, sky: 0x10161a, layout: 'throne', waves: [], hazards: {} },
  // the clone trooper: a hangar to drill in until it has a room of its own
  trooper: { name: 'SANDBOX — THE HANGAR', sub: 'No waves, no clock. Press B to call in foes and your squad.',
           arena: 60, floor: 0x3c4148, fog: 0x18202a, sky: 0x0a0e14, layout: 'hangar', waves: [], hazards: {} },
};

/* FOES — every regular enemy type (data/enemies.js) in the order the panel lists them, with the names the game
   already uses for them; a new type shows up on its own under its key. The specials close the list: the Inquisitors, the Warbringer
   mid-boss and the hero's end-boss (only one boss at a time). */
const FOE_NAMES = {
  grunt: 'TROOPER', blaster: 'BLASTER TROOPER', officer: 'OFFICER', lancer: 'PURGE LANCER', phalanx: 'SENTINEL',
  duelist: 'MAGNAGUARD', acolyte: 'SITH ACOLYTE', brute: 'BRUTE · MAUL', flyer: 'JET TROOPER', sniper: 'MARKSMAN',
  grenadier: 'GRENADIER', bomber: 'SABOTEUR',
  hound: 'RIDGEBACK HOUND', greathorn: 'GREATHORN', longarm: 'LONGARM',   // (the wild ones: data/beasts.js)
};
export const SANDBOX_FOES = [
  ...Object.keys(FOE_NAMES).filter(k => ENEMY_TYPES[k]),
  ...Object.keys(ENEMY_TYPES).filter(k => !FOE_NAMES[k]),
].flatMap(k => [{ id: k, nm: FOE_NAMES[k] || k.toUpperCase() }, ...(k === 'brute' ? [{ id: 'bruteSword', nm: 'BRUTE · VIBROSWORD' }] : [])])
 .concat(Object.entries(SANDBOX_DUELLISTS).map(([id, d]) => ({ id, nm: d.nm, special: true, tag: 'DUEL' })))   // the Inquisitors, easiest first
 .concat([{ id: 'warbringer', nm: 'WARBRINGER', special: true }, { id: 'boss', nm: { jedi: 'DARTH VEXIS', mando: 'THE IRON MAGISTRATE', trooper: 'THE MARSHAL' }, special: true },
          { id: 'raid', nm: 'DARTH KHAREL', special: true, raid: 'kharel' }]);   // the raid boss (data/raids.js), once Act IV is beaten
export const SANDBOX_COUNTS = [1, 3, 5];

/* KIT — what each hero can switch on or off. The starting kit (saber, block, Push and dash; single blaster, brace)
   is always on. Rows that share a key (`slot`) can't both be on: picking one switches its partner off, the same
   pairs the XP store makes you choose between. `needs` hides a row until another one is on.
   Before the campaign is beaten a row shows only once the story has reached it (game/sandbox-unlocks.js): `from` names
   the auto-unlock key or XP-store id that hands it out in the campaign (the row's own id when left out), and `tiers`
   the auto-unlock keys of a tiered power, lowest first, so the row gives the highest tier reached. */
const ROMAN = ['', 'I', 'II', 'III'];
// a tiered row's name carries the tier it gives, e.g. JETPACK BOOSTER II
const tiered = (base) => function(){ return base + ' ' + ROMAN[kitTier(this)]; };
const flag = (k) => ({ has: () => !!G.unlocked[k], set: (on) => { G.unlocked[k] = on; } });
const weapon = (id, k) => ({ has: () => id === 'darksaber' ? !!player.up.darksaber : !!G.unlocked[k],
  set: (on) => {
    if (id === 'darksaber'){ player.up.darksaber = on; G.unlocked.dark = on; } else G.unlocked[k] = on;
    if (on) switchWeapon(id); else if (player.weapon === id) switchWeapon('single');
  } });

// a loadout gun: on = owned and carried in its slot (it comes out to try); off = back to the pistol / no primary
const gun = (id) => ({ has: () => kitOf()[MANDO_WEAPONS[id].slot] === id,
  set: (on) => {
    const slot = MANDO_WEAPONS[id].slot, kit = { ...kitOf() };
    G.unlocked[id] = on;
    if (on) kit[slot] = id; else if (kit[slot] === id) kit[slot] = null;
    setKit(kit);
    if (on && G.mode === 'play') switchWeapon(id);
  } });

export const SANDBOX_KIT = {
  jedi: [
    { id: 'fj',        nm: tiered('FORCE JUMP'), key: 'HOLD SPACE', tiers: ['fj1', 'fj2'],
      has: () => (player.up.fjTier || 0) >= 1, set(on){ player.up.fjTier = on ? kitTier(this) : 0; } },
    { id: 'path',      nm: 'FORCE PATH',       key: 'F',        ...flag('path') },
    { id: 'pull',      nm: 'FORCE PULL',       key: 'C',        ...flag('pull') },
    { id: 'graspMulti', nm: "DARK LORD'S GRIP", key: 'HOLD C', slot: 'hold', needs: 'pull',
      has: () => !!player.up.graspMulti, set: (on) => { player.up.graspMulti = on; } },
    { id: 'throw',     nm: 'SABER THROW',      key: 'RMB+LMB',  ...flag('throw') },
    { id: 'barrier',   nm: 'FORCE BARRIER',    key: 'V', slot: 'guard', ...flag('barrier') },
    { id: 'slam',      nm: 'JUMP ATTACK',      key: 'X', slot: 'util', from: 'jslam', ...flag('slam') },
    { id: 'mend',      nm: 'FORCE MEND',       key: 'X', slot: 'util', ...flag('mend') },
    { id: 'judge',     nm: 'FORCE JUDGEMENT',  key: 'R', slot: 'ult', ...flag('judge') },
    { id: 'repulse',   nm: 'FORCE REPULSE',    key: 'R', slot: 'ult', ...flag('repulse') },
    { id: 'judgeUp',   nm: 'STORM OF JUDGEMENT', key: 'R', needs: 'judge',
      has: () => !!player.up.judgeUp, set: (on) => { player.up.judgeUp = on; } },
    { id: 'repulseUp', nm: 'FORCE NOVA',       key: 'R', needs: 'repulse',
      has: () => !!player.up.repulseUp, set: (on) => { player.up.repulseUp = on; } },
    // A SITH'S (data/force-sides.js): each on its Jedi half's key, and here once the story has shown that half. ds: how it goes, on the chip's tooltip
    { id: 'choke',     nm: 'CHOKE',            key: 'HOLD C', slot: 'hold', needs: 'pull', from: 'graspMulti', sith: true, ds: 'Hold C on one foe: held by the throat, hurt while it lasts, and the others back away. F throws them, C pulls them in',
      has: () => !!player.up.choke, set: (on) => { player.up.choke = on; } },
    { id: 'dread',     nm: 'DREAD',            key: 'V', slot: 'guard', from: 'barrier', sith: true, ds: 'For a few seconds ordinary soldiers near you run, and weaker duellists falter', ...flag('dread') },
    { id: 'drain',     nm: 'DRAIN',            key: 'X', slot: 'util', from: 'mend', sith: true, ds: 'Aim at someone close: their life becomes yours. A swing, a block or a dash lets go', ...flag('drain') },
    { id: 'lightning', nm: 'FORCE LIGHTNING',  key: 'HOLD R', slot: 'ult', from: 'judge', sith: true, ds: 'Hold R. Held past a second it burns you too', ...flag('lightning') },
    { id: 'lightningUp', nm: 'STORM OF LIGHTNING', key: 'HOLD R', needs: 'lightning', from: 'judgeUp', sith: true, ds: 'Three more foes at once, and far harder',
      has: () => !!player.up.lightningUp, set: (on) => { player.up.lightningUp = on; } },
  ],
  mando: [
    // THE LOADOUT (data/mando.js): the sidearm on 1 (the pistol unless DUAL is on), one primary on 2
    { id: 'dual',       nm: 'DUAL BLASTERS',   key: '1',        ...gun('dual') },
    { id: 'carbine',    nm: 'PULSE CARBINE',   key: '2', slot: 'prim', ...gun('carbine') },
    { id: 'repeater',   nm: 'HEAVY REPEATER',  key: '2', slot: 'prim', ...gun('repeater') },
    { id: 'disruptor',  nm: 'DISRUPTOR RIFLE', key: '3', slot: 'wpn', ...weapon('disruptor', 'disruptor') },
    { id: 'darksaber',  nm: 'THE DARKSABER',   key: '3', slot: 'wpn', ...weapon('darksaber') },
    // the pack itself, then its two boosters (off: on his feet, as before the Armorer forges it at the close of Act I)
    { id: 'jet',        nm(){ const t = kitTier(this); return t > 1 ? 'JETPACK BOOSTER ' + ROMAN[t - 1] : 'JETPACK'; }, key: 'SPACE', tiers: ['jet1', 'jet2', 'jet3'], has: () => (player.up.jetTier || 0) >= 1,
      set(on){ player.up.jetTier = on ? kitTier(this) : 0; applyJetTier(); player.jet = player.jetMax; } },
    { id: 'cells',      nm: tiered('POWER CELLS'), key: 'LMB', tiers: ['cells1', 'cells2', 'cells3'], has: () => (player.up.cellTier || 0) >= 1,
      set(on){ player.up.cellTier = on ? kitTier(this) : 0; applyCellTier(); } },
    { id: 'rocket',     nm: 'WRIST ROCKET',    key: 'Q',        ...flag('rocket') },
    { id: 'flame',      nm: 'FLAMETHROWER',    key: 'F',        ...flag('flame') },
    { id: 'grapple',    nm: 'GRAPPLING HOOK',  key: 'X', slot: 'x', ...flag('grapple') },
    { id: 'mslam',      nm: 'JETPACK SLAM',    key: 'X', slot: 'x', ...flag('slam') },
    { id: 'birds',      nm: 'WHISTLING BIRDS', key: 'V', slot: 'v', ...flag('birds') },
    { id: 'deto',       nm: 'THERMAL DETONATOR', key: 'V', slot: 'v', ...flag('deto') },
    { id: 'bacta',      nm: 'BACTA STIM',      key: 'G',        ...flag('bacta') },
    { id: 'jetmissile', nm: 'JETPACK MISSILE', key: 'Z',        ...flag('jetmissile') },
  ],
  // the ARC trooper: its powers (data/trooper-progression.js); the guns and frags are always in hand
  trooper: [
    { id: 'modAuto',   nm: 'DC-15 AUTO BARREL', key: '1',       ...flag('modAuto') },
    { id: 'modScope',  nm: 'DC-15 MARKSMAN SCOPE', key: '1',    ...flag('modScope') },
    { id: 'scan',      nm: 'RECON SCAN',       key: 'Q',        ...flag('scan') },
    { id: 'bshield',   nm: 'BUBBLE SHIELD',    key: 'V',        ...flag('bshield') },
    { id: 'medic',     nm: 'FIELD MEDIC',      key: '',         ...flag('medic') },
    { id: 'ion',       nm: 'ION GRENADE',      key: 'F', slot: 'tf', ...flag('ion') },
    { id: 'breach',    nm: 'BREACH CHARGE',    key: 'F', slot: 'tf', ...flag('breach') },
    { id: 'artillery', nm: 'ARTILLERY BARRAGE', key: 'Z',      ...flag('artillery') },
    { id: 'launcher',  nm: 'AT LAUNCHER',      key: '3',        ...flag('launcher') },
    { id: 'strafe',    nm: 'GUNSHIP STRAFE',   key: 'X',        ...flag('strafe') },
  ],
};
// SIX has only a Sith's half of each pair (data/force-sides.js), and it comes first
const HIS = ['barrier', 'mend', 'judge', 'judgeUp', 'graspMulti'], rows = SANDBOX_KIT.jedi;
SANDBOX_KIT.six = [...rows.filter(r => r.sith), ...rows.filter(r => !r.sith && !HIS.includes(r.id))];
