// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WORDS ON AN APPRENTICE'S PANEL (ui/apprentice-panel.js): what they can do for you, a name and one plain line each.
// `from`: the stage it comes with (data/apprentices.js stages), shown before then as something to grow into. The Padawan's
// are your own lessons (data/tavi-lessons.js). Numbers are read from the stage, never typed twice.
const pct = (n) => Math.round(n * 100) + '%';

export const CAN = {
  mando: [
    { ic: 'target', nm: 'CALLS TARGETS', d: (s) => 'Points out the foe nearest you. Your hits on it do ' + pct(s.spot.mul - 1) + ' more' },
    { ic: 'bolts', nm: 'CARBINE', from: 1, d: () => 'Fires along with you, and still calls targets' },
    { ic: 'helm', nm: 'A REAL HELMET', from: 2, d: () => 'Hits almost twice as hard, and a called target stays marked longer' },
    { ic: 'shield', nm: 'BESKAR', from: 3, d: () => 'Takes more, hits harder, and calls targets faster' },
  ],
  trooper: [
    { ic: 'party', nm: 'TAKES THE SQUAD', d: (s) => 'When you go down, the squad fights ' + pct(s.lead.rally - 1) + ' harder' },
    { ic: 'heart', nm: 'GETS YOU UP', d: (s) => (s.lead.revive >= 2 ? 'Twice as fast' : pct(s.lead.revive - 1) + ' faster') + ' than anyone else, and you bleed out slower' },
    { ic: 'shield', nm: 'TOUGHER', d: (s) => pct(s.lead.hp - 1) + ' more health and ' + pct(s.lead.dmg - 1) + ' more damage than the rest' },
    { ic: 'cycle', nm: 'A SECOND CHANCE', from: 3, d: () => 'One more revive for you in every wave' },
  ],
};
// the icon beside each of Tavi's lessons
export const LESSON_ICON = { back: 'shield', both: 'sabers', hold: 'hook', mercy: 'heart', slip: 'dash', shadow: 'scope' };
