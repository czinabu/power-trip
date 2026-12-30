// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A CHAPTER HANDS OVER, in a few plain words, for its briefing (game/chapter-pays.js, game/campaign.js pays): the name alone
// (Jar'Kai, Makashi) says nothing to somebody who hasn't met it. Keyed by the auto-unlock's key or the store node's id
// (data/store.js, data/trooper-progression.js) · [icon (ui/icons.js), the words]. Start with a capital, no full stop, one short line:
// half of a pair to choose from is joined to the other with "or". `npm run smoke:payoff` fails on one that is missing.

export const REWARD_WORDS = {
  // the Jedi's forms
  makashi: ['sabers', 'Fighting style for duels'],
  soresu: ['shield2', 'Fighting style for blocking blaster fire'],
  ataru: ['sabers', 'Fast, leaping fighting style'],
  djemso: ['sabers', 'Heavy fighting style that breaks guards'],
  shien: ['sabers', 'Fighting style that sends bolts back'],
  niman: ['sabers', 'Balanced fighting style, blade and Force'],
  juyo: ['sabers', 'Grow stronger with every hit'],
  vaapad: ['sabers', 'Grow stronger with every block'],
  staff: ['sabers', 'A double-bladed lightsaber'],
  jarkai: ['sabers', 'Fight with two lightsabers'],
  // and powers
  pull: ['pull', 'Drag enemies toward you'],
  fj1: ['thrust', 'Leap high and glide'],
  fj2: ['thrust', 'Leap higher, for less Force'],
  path: ['push', 'Raise stones to run on'],
  throw: ['cycle', 'Throw your blade and catch it'],
  barrier: ['shield', 'Stop blaster bolts in the air'],
  jslam: ['slam', 'Leap and slam the ground'],
  mend: ['cross', 'Heal yourself'],
  judge: ['bolt', 'Lightning that jumps between enemies'],
  repulse: ['nova', 'Blast away everyone around you'],
  graspMulti: ['pull', 'Lift three enemies at once'],
  judgeUp: ['bolt', 'Your lightning hits more enemies, harder'],
  repulseUp: ['nova', 'Your blast reaches further and hits harder'],
  // a Sith's half of each pair (data/campaign-six.js)
  dread: ['skull', 'Soldiers near you lose their nerve and run'],
  drain: ['heart', 'Take an enemy\'s life for your own'],
  lightning: ['bolt', 'Lightning you hold, at a price'],
  choke: ['pull', 'Hold one enemy by the throat'],
  lightningUp: ['bolt', 'Your lightning hits more enemies, harder'],
  // the Mandalorian
  carbine: ['bolts', 'A rapid-fire rifle'],
  dual: ['bolts', 'A pistol in each hand'],
  repeater: ['bolts', 'A heavy gun for big groups'],
  flame: ['flame', 'Burn everyone in front of you'],
  jet1: ['thrust', 'Hold jump to fly'],
  jet2: ['thrust', 'Fly longer and stronger'],
  jet3: ['thrust', 'The strongest lift and biggest tank'],
  grapple: ['hook', 'Pull yourself to cover, or an enemy to you'],
  mslam: ['slam', 'Dive and slam the ground'],
  bacta: ['cross', 'Heal yourself'],
  birds: ['burst', 'Homing darts for every marked enemy'],
  deto: ['deto', 'A bomb that sticks where it lands'],
  disruptor: ['scope', 'A sniper rifle'],
  darksaber: ['blade', 'A heavy black blade'],
  jetmissile: ['comet', 'A huge missile from your jetpack'],
  // both gunners
  cells1: ['bolts', 'Fire longer before your guns overheat'],
  cells2: ['bolts', 'Fire longer before your guns overheat'],
  cells3: ['bolts', 'Fire longer before your guns overheat'],
  // the ARC trooper
  scan: ['nova', 'Marks nearby enemies so they take more damage'],
  frag3: ['deto', 'Carry a third grenade'],
  modAuto: ['bolts', 'Turns your rifle fully automatic'],
  modScope: ['scope', 'A scope for long shots'],
  squad3: ['party', 'A third clone in your squad'],
  bshield: ['shield', 'A dome that stops enemy bolts'],
  medic: ['cross', 'A medic joins your squad'],
  ion: ['bolt', 'Stun everyone in the blast'],
  breach: ['burst', 'A trap that blasts through armour'],
  commander: ['party', 'Lead a bigger squad and call artillery'],
  commando: ['shield2', 'Heavy armour and a rocket launcher'],
  strafe: ['rocket', 'Call a gunship to clear a line'],
};
// ...and what the briefing says instead of the two the Mandalorian's story keeps for itself, until it has handed them over
// (game/not-yet.js): [the name, icon, the words]
export const NOT_YET_WORDS = {
  jet1: ['A gift from the Armorer', 'forge', 'She will not say what it is until it is done'],
  mslam: ['Ground Slam', 'slam', 'Dive and slam the ground'],
  darksaber: ['Another Weapon', 'blade', 'One you have not seen yet'],
};
// the half of a pair that comes second reads on from the first
export const orWords = (a, b) => 'Choose one: ' + a.charAt(0).toLowerCase() + a.slice(1) + ', or ' + b.charAt(0).toLowerCase() + b.slice(1);
// and what isn't a power, by hero
export const REWARD_KIT = {
  jedi: { part: 'lightsaber part', looks: 'New clothes or colours for your Jedi' },
  mando: { part: 'gear part', looks: 'New armour or colours for your Mandalorian' },
  trooper: { part: 'kit part', looks: 'New armour or colours for your trooper' },
};
