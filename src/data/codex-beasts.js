// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CODEX'S CREATURES (data/codex.js, the same shape as every other entry): the wild ones, by their id in data/beasts.js.
   `coats` are the looks the page turns through (data/beasts.js coats; '' is as they come). */
export const CODEX_BEASTS = [
  { id: 'hound', name: 'RIDGEBACK HOUND', kicker: 'RUNS IN A PACK', threat: 2, coats: { '': 'GRASSLAND', snow: 'SNOW', sand: 'DESERT', dark: 'DARK GROUND' },
    lore: 'They hear a fight from a long way off, and they come to it. They do not mind whose side anybody is on.',
    weapons: ['A leap', 'Teeth'],
    watch: ['A howl, and then they are over the edge', 'Rings you out of reach, and comes in one or two at a time', 'Down on its haunches: a leap is coming'],
    beat: ['PARRY the leap and it goes over on its back', 'Step aside: it goes where it was aimed', 'Drop half of them and the rest go home', 'Keep the enemy between you and the pack'] },
  { id: 'greathorn', name: 'GREATHORN', kicker: 'A GRAZER, UNTIL IT ISN\'T', threat: 4, coats: { '': 'GRASSLAND', snow: 'SNOW', sand: 'DESERT', dark: 'DARK GROUND' },
    lore: 'It wants grass and quiet. Hurt it, crowd it or set something off beside it, and it wants whoever did that.',
    weapons: ['A charge', 'The horn'],
    watch: ['Paws the ground, with its line drawn in front of it', 'Nothing it runs at is safe, and nothing in between'],
    beat: ['Stand behind the enemy, hit it, and step off the line', 'Put a wall behind you: it stuns itself, and is wide open', 'Or walk round it, and leave it to its lunch'] },
  { id: 'longarm', name: 'LONGARM', kicker: 'HOLDS ITS GROUND', threat: 4, coats: { '': 'SNOW', dark: 'JUNGLE' },
    lore: 'One patch of ground is its own. It stands up and says so once. After that it uses its arms.',
    weapons: ['Both fists', 'Whoever is nearest'],
    watch: ['A long swipe a blade can turn', 'Both fists up: a ring runs out from where they land', 'Picks a trooper up by the leg and throws him'],
    beat: ['PARRY the swipe', 'Jump the ring, or be out of it', 'Bring them to it, and back off: it lets you go'] },
].map(e => ({ ...e, tab: 'beasts', kind: 'beast' }));
