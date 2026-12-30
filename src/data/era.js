// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHEN THE GAME TAKES PLACE: eight years after Order 66 (about 11 BBY, a couple of years before Jedi: Survivor and the
   Obi-Wan Kenobi series). All three stories happen in that same year, and Act IV follows them. Edit the words freely, and
   hold new lines to it:
     · the Empire rules, and nobody has beaten it yet: no New Republic, no Imperial remnant, no Rebel Alliance (small bands
       of rebels are fine)
     · the Purge and the order are the same night, eight years back; a clone is about twenty-one, in a body near forty
     · places best known from later films need a reason to look as they do: Hoth is a hidden Jedi enclave (the rebels' base
       there comes years later), Jakku's wrecks are the Clone Wars', Tipoca City was shelled by the Empire, and Exegol is on
       no chart
   The players see the words, never "BBY".

   LINE shows under the title as each story reaches the present, on the chapter's card and in its opening scene: the Jedi's
   prologue is the night before, the other two open years earlier, so theirs waits for chapter 1. */
export const ERA = {
  line: 'EIGHT YEARS AFTER ORDER 66',
  opens: { jedi: 'last-lesson', mando: 'siege', trooper: 'siege', six: 'quiet-ship' },
};
export const eraLine = (story, chapter) => (ERA.opens[story] === chapter ? ERA.line : '');

/* THE CODEX PAGE (data/codex.js, tab TIMELINE): open from the start, so it gives nothing of the stories away. `stands`: the
   helmet that turns beside it, as data/finds.js BROTHERS has them */
export const ERA_PAGE = {
  id: 'era', name: 'EIGHT YEARS AFTER ORDER 66', kicker: 'WHEN YOUR STORY TAKES PLACE',
  stands: { name: 'A CLONE\'S GRAVE', helmet: 'phase2', mark: 0x2c5fae },
  lore: 'The Clone Wars are over. The Republic became the Empire, and one order turned the clones on the Jedi they served. That was eight years ago.',
  sections: [
    ['WHAT CAME BEFORE', ['The Clone Wars: Jedi generals and clone soldiers fought side by side for three years',
      'Order 66: in one night the clones were made to turn on the Jedi. The survivors call what followed the Purge',
      'The Empire: it stopped buying clones, and hunts the Jedi who got away']],
    ['WHERE THINGS STAND', ['THE JEDI are few, and hide. Inquisitors look for them, and for any child with the Force',
      'THE MANDALORIANS live in hidden coverts, and raise the foundlings they take in',
      'THE CLONES age twice as fast as other men. Some still serve. Some ran',
      'THE REBELS are a few small bands, a long way apart']],
  ],
};
