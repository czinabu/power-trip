// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIX'S WARDROBE (data/customize.js CUSTOMIZE.six): the Jedi's own rows where the body is the same, with what Six wears as the first
// option of each, so that is how they look until somebody picks. Everything is open from the start: Six's story hands out no
// clothes yet. The blade is always red; the builder's hilts and crystals are the Jedi's.

const pal = (palette) => ({ palette }), parts = (p) => ({ parts: p });

export const SIX_TABS = [
  { id: 'head',    label: 'FACE',    close: true, rows: ['body', 'skin', 'hair', 'herhair', 'hairColor', 'beard', 'eyes', 'marks'] },
  { id: 'wear',    label: 'OUTFIT',  rows: ['outfit', 'hood', 'outerRobe', 'forearms', 'build'] },
  { id: 'colours', label: 'COLOURS', rows: ['robe', 'tunic', 'leather', 'trim'] },
  { id: 'details', label: 'DETAILS', rows: ['blade', 'wear'] },
];

export function sixRows(jedi){
  const row = (id) => jedi.find(r => r.id === id);
  // the Jedi's row, without what a chapter or a rank of the Jedi's opens · `own`: Six's, put in front · `first`: one of the row's, in front
  const of = (id, own, first) => { const R = row(id), free = R.options.filter(o => !o.unlock && !o.earn);
    return { ...R, options: own ? [...own, ...free] : [free.find(o => o.id === first), ...free.filter(o => o.id !== first)] }; };
  return [
    row('body'),
    of('skin', [{ id: 'six', name: 'Six\'s own', set: pal({ skin: 0xb98560 }) }]),
    of('hair', null, 'short'),
    row('herhair'),
    of('hairColor', [{ id: 'soot', name: 'Soot', set: pal({ hair: 0x1e1410 }) }]),
    of('beard', null, 'none'),
    of('eyes', [{ id: 'six', name: 'Grey green', set: pal({ eyes: 0x4a5a4a }) }, { id: 'gold', name: 'Gold', set: pal({ eyes: 0xd8a020 }) }]),
    of('marks', null, 'none'),
    { ...row('outfit'), options: [
      { id: 'tabards', name: 'Tabards', set: parts({ torso: 'tunic' }) },
      { id: 'plain', name: 'Plain tunic', set: parts({ torso: 'plain' }) },
      { id: 'halfplate', name: 'Black half plate', set: { ...parts({ torso: 'armour', plate: 'half' }), ...pal({ clonewar: 0x24222a, cwmark: 0x5a1a1c }) } },
    ] },
    { ...row('hood'), options: row('hood').options.map(({ unlock, ...o }) => o) },
    of('outerRobe', null, 'off'),
    of('forearms', null, 'bracers'),
    { ...row('robe'), options: [
      { id: 'burnt', name: 'Burnt black', set: pal({ robe: 0x17161b, tabard: 0x171518 }) },
      { id: 'ash', name: 'Ash grey', set: pal({ robe: 0x3a3b40, tabard: 0x54555b }) },
      { id: 'crimson', name: 'Crimson', set: pal({ robe: 0x4a1414, tabard: 0x6e2424 }) },
      { id: 'river', name: 'River orange', set: pal({ robe: 0x3a1c10, tabard: 0x8a3c16 }) },
      { id: 'farm', name: 'Farmhouse brown', set: pal({ robe: 0x3b2a1e, tabard: 0x5c5f58 }) },
    ] },
    { ...row('tunic'), options: [
      { id: 'burnt', name: 'Burnt black', set: pal({ tunic: 0x2b2729 }) },
      { id: 'grey', name: 'Grey', set: pal({ tunic: 0x5c5a5a }) },
      { id: 'oxblood', name: 'Oxblood', set: pal({ tunic: 0x451c1c }) },
      { id: 'wool', name: 'Farmhouse wool', set: pal({ tunic: 0xa39a86 }) },
    ] },
    of('leather', [{ id: 'six', name: 'Scorched', set: pal({ leather: 0x241a16, boot: 0x15110f }) }, { id: 'oxblood', name: 'Oxblood', set: pal({ leather: 0x4a1a16, boot: 0x33110f }) }]),
    of('trim', [{ id: 'six', name: 'Dark red', set: pal({ trim: 0x5a1a1c }) }]),
    { id: 'blade', label: 'BLADE', kind: 'color', options: [
      { id: 'crimson', name: 'Crimson', set: { saber: 0xff2a3c } },
      { id: 'ember', name: 'Ember', set: { saber: 0xff4a1e } },
      { id: 'rose', name: 'Pale red', set: { saber: 0xff5a6e } },
    ] },
    of('build', null, row('build').options[0].id),
    { ...row('wear'), options: [
      { id: 'road', name: 'Ash road', set: { wear: 0.55 } },
      { id: 'fresh', name: 'Fresh', set: { wear: 0 } },
      { id: 'worn', name: 'Battle-worn', set: { wear: 0.9 } },
    ] },
  ];
}
