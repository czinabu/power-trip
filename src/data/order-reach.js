// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ORDER REACHES YOU (the ARC trooper's story, at the end of the Marshal's last order), as data. boss/order-reach.js runs it.
//
// The squad is free, so he turns what is left of it on you. The game tells you to fire on your squad, the way it has told you
// to do everything else, and your own aim goes round to them. The way through is what the Captain told you at the lift door
// (data/lift-door.js): do nothing. Each word of it goes out by itself while your hands are still, and a shot brings one back.
const CAPT = 'THE CAPTAIN', YOU = 'YOU';
export const REACH = {
  words: ['GOOD', 'SOLDIERS', 'FOLLOW', 'ORDERS'], no: 'NO',
  kicker: 'NEW ORDER', title: 'FIRE ON YOUR SQUAD', press: 'FIRE',
  first: 3.4, per: 1.35,        // s before the first word can go, and s of still hands for each
  quiet: 0.7,                   // s after a shot before still counts again
  back: 1,                      // words a shot brings back (and the one that was going)
  deaf: 1.7,                    // s a press left over from the fight is let go by
  with: 1.6, near: 2.8,         // how much faster it goes with another hero of the party standing by you, m
  drag: 2.6, walk: 0.24,        // how hard it turns you to them (a second) · what is left of your own walk
  most: 24,                     // s, however many times you fire: the Captain takes the gun down himself
  after: 2.1,                   // s from NO to their guns
  wide: 0.16,                   // rad a shot you do fire goes wide
  hand: 2,                      // words gone when his hand is on your shoulder
  hint: [{ who: CAPT, say: 'Hands still, brother! It wants you to do something!' }],
  again: [{ who: CAPT, say: 'Do nothing. Let it talk.' }],
  mark: ['Brother! It\'s me!', 'That was close, trooper.', 'He won\'t. He won\'t.', 'We\'re right here.'],   // whoever you fired past
  end: [{ who: YOU, say: 'No.' }, { who: CAPT, say: 'There it is.' }],
  partner: 'IT HAS THE TROOPER · STAND WITH THEM',
};
