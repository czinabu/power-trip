// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOKS A RANK BRINGS: one for nearly every rank and step of a hero's ladder (data/profile.js TRACKS), so climbing it
// shows on the hero and not only on the profile. They are rows of the customizer (data/customize.js), open for good once the
// rank is held (`rank`: its id; the option's own ask is `earn: { rank }`, read by data/saber-parts.js). Looks only, never a
// number. A row's first option is the plain one, so nothing goes on by itself: the player picks what they wear.
//
//   ROBE TRIM, CAPE TRIM   a pattern along the hem in the METALWORK or the ACCENT colour (player/model/trim.js draws them)
//   KAMA TRIM              the trooper's row was there before: these options join it
//   the rest               pieces of their own (player/model/jedi.js, mando.js, trooper.js)
//
// Leaf data but for the ladders' names: data/customize.js reads this while the modules load.

import { LADDERS } from './profile.js';
import { recordOf } from '../state.js';

export const RANK_LOOKS = {
  jedi: [
    { id: 'robetrim', label: 'ROBE TRIM', options: [
      { id: 'plain',  name: 'Plain' },
      { id: 'band',   name: 'Knight\'s band',    rank: 'knight',      line: 'One clean band over the hem.' },
      { id: 'key',    name: 'Watchman\'s key',   rank: 'watchman',    line: 'The stepped pattern of the Jedi who each kept a whole sector.' },
      { id: 'braid',  name: 'Master\'s braid',   rank: 'master',      line: 'Two cords, over and under, and never cut.' },
      { id: 'script', name: 'Old script',        rank: 'lorekeeper',  line: 'A line out of the burned archives, in the old letters.' },
      { id: 'weave',  name: 'Council weave',     rank: 'councillor',  line: 'The pattern off the Council chamber\'s floor.' },
      { id: 'dawn',   name: 'Wings of the Order', rank: 'ordermaster', line: 'Two wings round the hem, and between them a blade in your own colour.' },
    ] },
    { id: 'neck', label: 'SCARF', options: [
      { id: 'none',   name: 'None' },
      { id: 'scarf',  name: 'Traveller\'s scarf', rank: 'wayfarer',   line: 'Wound twice round the neck, both ends loose behind you.' },
      { id: 'veil',   name: 'Shadow\'s veil',     rank: 'shadow',     line: 'Cloth in the robe\'s colour, over the nose and the mouth.' },
    ] },
    { id: 'guard', label: 'SHOULDER GUARD', options: [
      { id: 'none',   name: 'None' },
      { id: 'battle', name: 'Battlemaster\'s guard', rank: 'battlemaster', line: 'One armoured shoulder, off the wall of the training hall.' },
    ] },
  ],
  mando: [
    { id: 'helmpaint', label: 'HELMET PAINT', options: [
      { id: 'plain',  name: 'Bare beskar' },
      { id: 'stripe', name: 'Warrior\'s stripe', rank: 'verd',        line: 'A stripe from brow to nape, in your accent colour.' },
    ] },
    { id: 'capetrim', label: 'CAPE TRIM', options: [
      { id: 'plain',    name: 'Plain' },
      { id: 'edge',     name: 'Sergeant\'s edge',   rank: 'ruusalor', line: 'A stripe down each side of the cape.' },
      { id: 'chevrons', name: 'Captain\'s chevrons', rank: 'alorad',  line: 'Three chevrons where the squad behind you can see them.' },
      { id: 'knot',     name: 'Clan knot',          rank: 'alor',     line: 'One line with no end, tied over the hem.' },
      { id: 'scales',   name: 'Guardian\'s scales', rank: 'cabur',    line: 'Rows of painted scale, like the old plate.' },
      { id: 'skull',    name: 'Great mythosaur',    rank: 'heir',     line: 'The great skull, as wide as the cape.' },
    ] },
    { id: 'pelt', label: 'PELT', options: [
      { id: 'none',   name: 'None' },
      { id: 'hunter', name: 'Hunter\'s pelt',   rank: 'beroya',       line: 'The hide of something that hunted you first, over one shoulder.' },
      { id: 'ruff',   name: 'Commander\'s fur', rank: 'alverde',      line: 'A fur collar over both shoulders.' },
    ] },
    { id: 'banner', label: 'WAR BANNER', options: [
      { id: 'none',   name: 'None' },
      { id: 'war',    name: 'Rally banner',     rank: 'rally',        line: 'The skull on a pole behind your shoulder. The clans come to it.' },
    ] },
  ],
  trooper: [
    { id: 'kamatrim', label: 'KAMA TRIM', options: [
      { id: 'bars',   name: 'Battalion bars', rank: 'battalion',      line: 'Four bars, one for each company.' },
      { id: 'laurel', name: 'Legion laurel',  rank: 'legion',         line: 'Two branches in the legion colour.' },
      { id: 'braid',  name: 'Gold braid',     rank: 'senior',         line: 'Dress braid. The generals wear less of it than you do.' },
    ] },
    { id: 'cloak', label: 'CLOAK', options: [
      { id: 'none',    name: 'None' },
      { id: 'command', name: 'Command cloak', rank: 'regiment',       line: 'A half cloak off the left shoulder, in the kama colour.' },
    ] },
  ],
};
// the looks of the TOP rank are older than these and sit in rows of their own (their `earn: { top }`: data/customize.js)
const TOP_LOOKS = { grandmaster: ['robe', 'ROBES', 'council', 'Council white', 'White robes and a gold tabard, as the old Council wore them.'],
  mandalor: ['armor', 'ARMOUR', 'mandalor', 'Mand\'alor', 'Black beskar edged in gold. Every clan knows whose it is.'] };

const nameOf = (hero, rank) => (LADDERS[hero].find(r => r.id === rank) || { nm: '' }).nm;
// a row's options as the customizer lists them, and a row that holds nothing else
export const rankOptions = (hero, row) => RANK_LOOKS[hero].find(r => r.id === row).options.map(o => ({ id: o.id, name: o.name,
  ...(o.rank ? { earn: { rank: o.rank, nm: nameOf(hero, o.rank) }, line: o.line } : {}), set: { parts: { [row]: o.id } } }));
export const rankRow = (hero, row) => ({ id: row, label: RANK_LOOKS[hero].find(r => r.id === row).label, kind: 'part', options: rankOptions(hero, row) });
// the look a rank or a step brings: { row, label, id, name, line }, or null (the first ranks, and the trooper's story ones)
export function lookOfRank(hero, rank){
  if (recordOf(hero) === 'six') return null;   // (Six climbs a ladder of their own, with no looks on it yet)
  for (const r of RANK_LOOKS[hero] || []) for (const o of r.options) if (o.rank === rank) return { row: r.id, label: r.label, id: o.id, name: o.name, line: o.line };
  const t = TOP_LOOKS[rank];
  return t ? { row: t[0], label: t[1], id: t[2], name: t[3], line: t[4] } : null;
}
