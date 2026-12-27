// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE MANDALORIANS YOU FIGHT, AND WHAT THEY FIGHT WITH: the hero's own guns and gadgets (data/mando.js), in somebody else's
   hands. Each named one (data/named-looks.js `kit`) keeps its type's duel (guards, strings, posture: data/enemies.js,
   data/foe-forms.js) and has moves of its own between the exchanges, picked by how far off you are. enemies/beskar.js runs
   them in every mode, and draws them on a co-op partner's screen. (The Iron Magistrate is a final boss with a kit of his
   own: boss/magistrate.js.)

     range   m its blows reach (missing: its type's) · melee: × the damage of them
     gun     whose voice its shots have (data/gun-voices.js)
     first   s into the fight before the first of them · cd: s from one to the next
     jets    its lunge is made on the jetpack
     tip     what you are told the first time you meet it
     moves   { near, far } m it is used between · w: how often against the others
       dmg is a share of the foe's own blow (its type's dmg, as the mission scales it), a bolt or a tick at a time

   WHAT ANSWERS WHAT, in the shared tell colours (fx/tells.js): bolts can be blocked, deflected or sidestepped; the aimed
   shot shows its line and stops following you as it goes white; the cord and the fire are red (get out of the way), the
   rocket and the detonator amber (get out of the ring). Nobody holds a guard while using any of it: that is your opening. */
export const MANDO_FOES = {
  // KAEL, the clan's best hunter: the hunter's rifle, with its prongs for a spear, and the cord to fetch you back
  hunter: {
    gun: 'disruptor', first: [0.8, 1.6], cd: [4.5, 6.5], melee: 0.9,
    tip: 'A disruptor rifle: a spear up close, one hard shot from afar. Step aside as its line turns white, and off the line of the cord.',
    moves: {
      shot: { near: 5, far: 30, w: 1, wind: 0.95, lock: 0.78, speed: 58, dmg: 1.15, rest: 0.75 },
      cord: { near: 4.5, far: 11, w: 0.8, wind: 0.6, speed: 26, r: 0.75, dmg: 0.25, pull: 2.4, rest: 0.45, miss: 1.1 },
    },
  },
  // SKYE, the ace: a pistol in each hand, never still, and a dive on her jets where a lancer would lunge
  ace: {
    range: 2.7, gun: 'dual', first: [0.6, 1.2], cd: [4.2, 6], melee: 0.8, jets: true,
    tip: 'Two blasters, and a blade on the vambrace. When a line shows on the floor the jets are lit: step off it, or parry the dive.',
    moves: {
      burst: { near: 4, far: 24, w: 1, wind: 0.45, shots: 6, gap: 0.14, speed: 30, dmg: 0.13, spread: 0.035, strafe: 4.2, rest: 0.4 },
    },
  },
  // BRAKKA, the clan's champion, who gives you the repeater off their back when it is done
  champion: {
    range: 2.8, gun: 'repeater', first: [0.8, 1.6], cd: [5.2, 7.2], melee: 0.8,
    tip: 'A heavy repeater on one arm and a blade on the other. The barrels turn before they fire: keep moving across them, or get in close.',
    moves: {
      spray: { near: 4.5, far: 26, w: 1, wind: 0.8, shots: 16, gap: 0.085, speed: 32, dmg: 0.09, spread: 0.05, turn: 0.85, rest: 0.8 },
      det: { near: 6, far: 18, w: 0.5, wind: 0.55, fuse: 0.8, r: 3, dmg: 0.75, rest: 0.4 },
    },
  },
  // THE IRON WARDEN, in the Magistrate's beskar and with his arms: the spear, the fire and the rocket
  warden: {
    gun: 'cannon', first: [0.8, 1.6], cd: [4.8, 6.8], melee: 0.9,
    tip: 'A beskar spear, fire off the left wrist and a rocket off the back. Roll out of the red fan, and out of the ring.',
    moves: {
      flame: { near: 0, far: 5, w: 1, wind: 0.65, dur: 1.1, range: 5.2, arc: 0.42, tick: 0.2, dmg: 0.2, turn: 0.9, rest: 0.8 },
      rocket: { near: 7, far: 28, w: 1, wind: 0.7, fly: 0.75, r: 2.6, dmg: 1.05, lead: 0.3, rest: 0.6 },
    },
  },
};
export const kitOfFoe = (e) => (e && e.t && e.t.kit && MANDO_FOES[e.t.kit]) || null;
// a foe type in a kit's hands: what it holds, how far it reaches (both co-op screens: enemies/spawn.js, net/foes.js)
export function kitted(t, dress){
  const K = dress && dress.kit && MANDO_FOES[dress.kit];
  return K ? { ...t, kit: dress.kit, weapon: dress.weapon, range: K.range ?? t.range, dmg: t.dmg * (K.melee ?? 1) } : t;
}
