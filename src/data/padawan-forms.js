// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PADAWAN'S OWN FORMS (allies/padawan-forms.js): Tavi knows three, the ones in your three slots (you teach them), with
// the first three of the Order filling any slot you leave empty. Which one is out is Tavi's choice, made on the fight in
// front of them, never on the form in your hand.

export const PADAWAN_FORMS = {
  basics: ['shiicho', 'makashi', 'soresu'],
  // how well each kind of form (data/forms.js tag) suits what's going on, 0 to 1
  fit: {
    crowd: { CROWDS: 1, SWEEPS: 1, FLURRY: 0.6, FAST: 0.5, FURY: 0.4, BALANCED: 0.4 },                 // several close by
    duel:  { DUELS: 1, CONTROL: 0.8, FURY: 0.7, FAST: 0.6, STRONG: 0.5, FLURRY: 0.5, BALANCED: 0.5 },  // one blade against theirs
    shots: { DEFENCE: 1, REDIRECT: 1, CONTROL: 0.5, BALANCED: 0.4 },                                   // guns on them, nobody close
    big:   { STRONG: 1, FURY: 0.8, DUELS: 0.5, CONTROL: 0.5, BALANCED: 0.4 },                          // a brute, a machine
    hurt:  { DEFENCE: 1, CONTROL: 0.6, REDIRECT: 0.6, BALANCED: 0.3 },                                 // badly cut up
  },
  edge: 0.8,          // × the form's edge on their foe's own form (data/foe-forms.js formEdge)
  mood: 0.25,         // up to this much of plain liking per form, drawn afresh every `moodFor` seconds
  moodFor: [18, 30],
  stick: 0.2,         // the form in hand is worth this much more, so a close call never flickers
  think: 0.6,         // seconds between looks
  hold: 6,            // and never two changes closer than this
  near: 6.5, many: 3, far: 24, low: 0.4,   // close by · a crowd · a gun that counts · badly hurt (share of their health)
  say: [14, 24],      // seconds between words about it
};
export const PADAWAN_FORM_LINES = {
  crowd: ['TOO MANY! WIDE CUTS, THEN!', 'SPREAD OUT, WILL YOU?'],
  duel: ['BLADE TO BLADE, THEN.', 'I KNOW HOW TO ANSWER THAT.'],
  shots: ['GUNS! GUARD UP!', 'LET THEM SHOOT!'],
  big: ['BIG ONE! HIT IT HARDER!'],
  hurt: ['GUARD FIRST. GUARD FIRST.'],
};
