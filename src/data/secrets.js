// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SECRETS ON THE STORY MAPS: hidden holocrons, crystal caves and meditation spots, tucked into the quiet corners of the maps
// the stories, missions, arcade and side missions play on. game/secrets.js places and runs them, ui/codex-ui.js shows the
// pages they open. The kinds are named for what the Jedi finds; the other two find something of their own at the same spots
// (data/finds.js). Edit the words freely.
//
// WHAT EACH ONE GIVES (once per hero: your profile keeps what you found, game/profile.js, so a find outlives every run)
//   holocron   a page in the codex and rank XP: a holocron, or lost beskar (the Mando), or a fallen brother's tags (the trooper)
//   cave       rank XP and what was inside: kyber, or a lockbox, or a supply cache
//              Both count toward prizes on each hero's benches (`earn` in data/saber-parts.js, beskar-forge.js and
//              trooper-locker.js). Once taken, the place stays on the map emptied: the bare stand, the cairn, the open box
//   meditate   sit still in the circle for a few seconds with no foe near: rank XP the first time, and every time after it
//              restores your health and Force (once per visit to the map)
//
// WHERE: each map (a level's `layout`) lists the kinds hidden on it. A spot is not set by hand: as the map loads,
// game/secrets.js walks it out from where you start and picks reachable, out-of-the-way corners well apart (next to a
// wall or a rock, far from the start), so the secrets stay hidden on every map, and a map's layout can change without
// stranding one inside a wall. `holocron` names the page it opens (HOLOCRONS below).
// An open zone is too big for that: its map lists `spots` set by hand instead (data/zone-jedha.js), each its own find,
// with its own page.

import { JEDHA_LIFE } from './zone-jedha.js';
import { RUINS_LIFE } from './zone-ruins.js';
import { TYTHON_LIFE } from './zone-tython.js';
import { ORVANE_LIFE } from './zone-orvane.js';
import { KESH_LIFE } from './zone-kesh.js';
import { KHELDAR_LIFE } from './zone-kheldar.js';
import { THANE_LIFE } from './zone-thane.js';
import { TESSARIL_LIFE } from './zone-tessaril.js';
import { VELL_LIFE } from './zone-vell.js';
import { VORRAN_LIFE } from './zone-vorran.js';
import { JAKKU_LIFE } from './zone-jakku.js';

export const SECRET_KINDS = {
  holocron: { name: 'HOLOCRON', verb: 'TAKE THE HOLOCRON', col: 0x7fd8ff, found: 'HOLOCRON FOUND' },
  cave: { name: 'CRYSTAL CAVE', verb: 'HARVEST THE CRYSTAL', col: 0xb88aff, found: 'KYBER SHARD' },
  meditate: { name: 'MEDITATION SPOT', verb: 'MEDITATE', col: 0xffe2a0, found: 'AT PEACE' },
};
export const SECRET_TUNE = {
  reach: 2.4,        // m: close enough to use it
  sense: 16,         // m: close enough to hear it hum (a soft chime the first time you come this close)
  sit: 3.2,          // s: a meditation's length
  calm: 12,          // m: no foe this close to sit
  spread: 0.42,      // two secrets on a map stand at least this share of the map's width apart
  fromStart: 0.45,   // ...and this share of it from where you start
};

// the maps, by layout: the kinds hidden on each. A holocron's value is the page it opens. `keepOff` [x, z, radius]: scenery drawn
// wider than what stops you, where a find could be taken but never seen
export const SECRET_MAPS = {
  refuge:     { holocron: 'holo-refuge', meditate: true },
  outpost:    { cave: true, meditate: true },
  covert:     { holocron: 'holo-covert', cave: true },
  saltflats:  { meditate: true },
  archive:    { holocron: 'holo-archive', meditate: true },
  // the Burning Archive's mission is a run of places with doors between them, so its spots are set by hand: the holocron at a
  // dead end in the fallen stacks, the meditation spot in a corner of the court
  archiveRoute: { spots: [{ id: 'stacks', kind: 'holocron', page: 'holo-archive', at: [13, 48.5] }, { id: 'court', kind: 'meditate', at: [-17, 107] }] },
  temple:     { cave: true, meditate: true },
  foundry:    { holocron: 'holo-foundry', cave: true },
  barge:      { meditate: true },
  holdfast:   { holocron: 'holo-holdfast', cave: true, meditate: true },
  grassland:  { holocron: 'holo-grassland', cave: true, meditate: true, keepOff: [[-64, 47, 12], [63, -47, 11], [67, 9, 8]] },   // (its three giant rocks)
  pursuit:    { cave: true, meditate: true },
  icefront:   { holocron: 'holo-icefront', cave: true },
  graveyard:  { holocron: 'holo-graveyard', cave: true, meditate: true },
  pens:       { holocron: 'holo-pens', meditate: true },
  dojo:       { meditate: true },
  jedhaNight: { holocron: 'holo-jedha', cave: true, meditate: true },
  sith:       { holocron: 'holo-exegol' },
  jungle:     { holocron: 'holo-jungle', cave: true, meditate: true },
  garrison:   { meditate: true },
  frigate:    { cave: true },
  kamino:     { holocron: 'holo-kamino', meditate: true },
  chipworks:  { cave: true },
  warcamp:    { meditate: true },
  canyon:     { cave: true, meditate: true },
  relay:      { meditate: true },
  prison:     { cave: true },
  hangar:     { meditate: true },
  approach:   { cave: true },
  meltworks:  { cave: true, meditate: true },
  ironroad:   { meditate: true },
  zoJedha:    { spots: JEDHA_LIFE.secrets },   // the open zones (data/zones.js): three of each, set by hand
  zoRuins:    { spots: RUINS_LIFE.secrets },
  zoKesh:     { spots: KESH_LIFE.secrets },
  zoTessaril: { spots: TESSARIL_LIFE.secrets },
  zoVell: { spots: VELL_LIFE.secrets },
  zoVorran: { spots: VORRAN_LIFE.secrets },
  zoJakku: { spots: JAKKU_LIFE.secrets },
  zoThane:    { spots: THANE_LIFE.secrets },
  zoKheldar:  { spots: KHELDAR_LIFE.secrets },
  zoOrvane:   { spots: ORVANE_LIFE.secrets },   // (none yet)
  zoTython:   { spots: TYTHON_LIFE.secrets },   // (none: what there is to find in the valley is its places)
};

// THE HOLOCRONS' PAGES (the codex's HOLOCRONS tab): who left it, and what it says. `lines` are the recording's own words
export const HOLOCRONS = [
  { id: 'holo-refuge', name: 'THE KEEPER\'S RECORD', kicker: 'THE HIDDEN REFUGE',
    lore: 'Left by whoever kept the refuge before Vael: a list of every ship that ever slipped out of it.',
    lines: ['Forty-one ships, and none of them came back for us. That is how it should be.', 'If you are hearing this, the refuge was found. Do not try to save the stones.'] },
  { id: 'holo-covert', name: 'A FOUNDLING\'S HOLOCRON', kicker: 'THE COVERT',
    lore: 'A Jedi holocron the covert kept in its forge for thirty years, and never opened.',
    lines: ['The child you took in has the Force. Teach it the Way and it will still find us.', 'We were never so different. We both raised other people\'s children.'] },
  { id: 'holo-archive', name: 'THE ARCHIVIST\'S HOLOCRON', kicker: 'THE BURNING ARCHIVE',
    lore: 'An archivist\'s private notes, hidden away from the Ledger\'s vault.',
    lines: ['The Ledger is a list of children. Never forget that it is also a list of targets.', 'Burn it if you must. The names are written somewhere it cannot burn.'] },
  { id: 'holo-foundry', name: 'THE FORGE MASTER\'S HOLOCRON', kicker: 'THE FOUNDRIES',
    lore: 'A Jedi smith\'s record of every hilt they built for a Padawan.',
    lines: ['A hilt is not a weapon. It is a promise, made in metal, that you will be careful.', 'Build it to fit your hand, not your enemy.'] },
  { id: 'holo-holdfast', name: 'THE WARDEN\'S HOLOCRON', kicker: 'THE OLD HOLDFAST',
    lore: 'From the forest shrine the holdfast was built round, long before the Mandalorians came.',
    lines: ['The trees here remember a war older than the Republic. Listen to them.', 'A fort is only a wall. What it keeps is what matters.'] },
  { id: 'holo-grassland', name: 'A GENERAL\'S HOLOCRON', kicker: 'THE GRASS SEA OF LOTHAL',
    lore: 'A Jedi general\'s battle log, dropped in the grass and never picked up.',
    lines: ['We won the field and lost the company. I do not know how to call that a victory.', 'Every clone under me had a name. I made them tell me.'] },
  { id: 'holo-icefront', name: 'THE ENCLAVE\'S HOLOCRON', kicker: 'THE ICE FRONT ON HOTH',
    lore: 'Sealed in the trenches by the enclave under the ice, to be found by the right hands.',
    lines: ['Forty children, and the cold keeps them hidden better than any Jedi could.', 'If the line falls, take them deeper. Never up.'] },
  { id: 'holo-graveyard', name: 'THE SALVAGER\'S HOLOCRON', kicker: 'THE STARSHIP GRAVEYARD OF JAKKU',
    lore: 'Pulled from a wreck in the sand: an old Jedi cruiser\'s last log.',
    lines: ['The ship is dying. The crystals in her engines are singing. I never knew they could.', 'Someone will dig this up. Be kinder than we were.'] },
  { id: 'holo-pens', name: 'THE PRISONER\'S HOLOCRON', kicker: 'THE PENS ON TESSARIL',
    lore: 'Smuggled into a cell and hidden in the wall by a Jedi the Inquisitors never broke.',
    lines: ['They took my saber. They did not take the forms. I practise them in the dark.', 'To the children in the next cells: I can hear you. You are not alone.'] },
  { id: 'holo-jedha', name: 'THE GATEKEEPER\'S HOLOCRON', kicker: 'THE BURNED TEMPLE ON JEDHA',
    lore: 'Left beside the seals by the Jedi who set them, centuries ago.',
    lines: ['What is under this temple does not sleep. It waits.', 'If the seals break, do not go through alone. Nobody who did came back the same.'] },
  { id: 'holo-exegol', name: 'A SITH HOLOCRON', kicker: 'THE CITADEL ON EXEGOL',
    lore: 'A red, cold thing that whispers. It was never meant for you to hear.',
    lines: ['Peace is a lie. There is only the next fight, and the one after.', 'You hesitate. That is why you will lose.'] },
  { id: 'holo-jungle', name: 'THE NIGHT\'S HOLOCRON', kicker: 'THE NIGHT OF THE ORDER',
    lore: 'Recorded in the jungle on the night the order came, by a Master who saw it coming.',
    lines: ['My troopers are turning their rifles on me, and they are crying. Remember that it was not them.', 'Run, Padawan. Live. That is the last thing I will teach you.'] },
  { id: 'holo-kamino', name: 'THE DROWNED HOLOCRON', kicker: 'TIPOCA CITY ON KAMINO',
    lore: 'A Jedi\'s notes on the clone army, from the war\'s first year.',
    lines: ['They are kind, and brave, and they were grown to die. I cannot make the Council hear me.', 'There is something in their heads. I could not find out what.'] },
  // the old city of Jedha's (the open zone: data/zone-jedha.js)
  { id: 'holo-pilgrim', name: 'THE PILGRIM\'S HOLOCRON', kicker: 'THE SILENT QUARTER',
    lore: 'Tucked under a doorstep in the empty quarter, by someone who meant to come back for it.',
    lines: ['I walked here from the Outer Rim to touch the temple wall once. I touched it. That was enough.', 'If my lamp has gone out, light it for me. Then go home. Somebody is waiting for you.'] },
  { id: 'holo-guildhall', name: 'THE GUILD MASTER\'S HOLOCRON', kicker: 'THE GARRISON',
    lore: 'Walled up in the old crystal-cutters\' guild hall before the occupation built its compound over it.',
    lines: ['We cut kyber for the Jedi for nine hundred years. We never once asked what they would do with it.', 'They will ask now. Tell them no. Tell them the stones remember whose hands are on them.'] },
  { id: 'holo-firstlight', name: 'THE HOLOCRON OF THE FIRST LIGHT', kicker: 'THE TEMPLE OF THE FIRST LIGHT',
    lore: 'Older than the dome above it: the temple\'s founders, speaking in a dialect nobody uses now.',
    lines: ['We did not build this place. We found the light already here, and built walls round it to keep the wind off.', 'Whoever you are, you are not the first to stand here afraid. Sit. The light is patient.'] },
  // the ruins of the Sith gate's (the second open zone: data/zone-ruins.js)
  { id: 'holo-warden', name: 'THE LAST WARDEN\'S HOLOCRON', kicker: 'THE BARROW FIELD',
    lore: 'Left on a barrow by the last of the Jedi who buried Kharel, before they walked back through the gate and shut it.',
    lines: ['We have buried him. We could not kill him. Nobody tell the younglings the difference.', 'Build the temple over the door. Teach them to keep the temple. In a thousand years they will have forgotten why. Good.'] },
  { id: 'holo-hymnal', name: 'THE CANTOR\'S HYMNAL', kicker: 'THE CHOIR\'S CLOISTER',
    lore: 'A Choir recording, hidden in a cloister wall: a cantor teaching the hymn to new initiates, a line at a time.',
    lines: ['Do not try to understand the words. Only sing them. Understanding comes later, when he wakes.', 'He hears every one of you. Sing louder. The dead are listening, and so is he.'] },
  { id: 'holo-burial', name: 'THE BURIAL RECORD', kicker: 'THE TOMB OF KHAREL',
    lore: 'Sealed into the tomb\'s plinth by the Jedi who laid the first stone over his grave.',
    lines: ['Darth Kharel, the Unburied. Two hundred of us came through the gate. Thirty-one will go home.', 'If you are reading this, the tomb is open. Then he is walking, and you are already late.'] },
];
