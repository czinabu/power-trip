// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHOSE TROOPS: the sides you fight, how each one dresses, and which way of fighting it brings. A mission names its side
   (`foeLook`), a remix, an arcade contract and a Survival arena draw one from FACTIONS, and the sandbox picks one.
   Every number an enemy type has stays its own (data/enemies.js). A side changes what its rank and file DO with them:

     THE EMPIRE   its officers call volleys and flanks, and its line breaks and runs when the officer falls (data/tactics.js)
     THE PURGE    hunts in pairs: two of them run round to your two sides and charge through you at once
     THE CHOIR    walks at you and never takes cover; one of them sings, and while it does the rest won't fall
     THE TURNED   fight the way your own squad does: one covers, the others move, and a man down is picked up
     THE DRILL    fires by numbers: a rank, on the beat, one bolt after another down the line
     THE PIRATES  rush in as a crowd while one of them robs you and runs with it, and they all run when their captain does
     THE TRAPPERS throw nets to take you alive, and whistle up hounds that turn on them when their leader falls

   How each is fought, and every number of it, is data/ways.js; enemies/ways.js and enemies/ways/ run it.

   A LOOK: { way, any, <enemy type>: { model, color, eye, cloth, garb } }, worn by enemies/look.js.
     way    how the side fights (a key of data/ways.js WAYS). None: the way the Empire does
     any    the paint of every type of the rank and file it doesn't name (the duellists, the acolytes and the
            saboteurs keep their own)
     garb   laid over whatever look a unit picks from its pool (data/foe-looks.js), so a whole side shares an outline */

// THE TURNED COMPANY: the clones who took the order, in the ARC trooper's prologue (data/missions.js order66). The same
// armour as the squad, in the Marshal's ochre, their visors lit red
const OCHRE = { color: 0xdcdcd6, eye: 0xff3a2a, cloth: 0xb08a2a }, TURNED_CLONE = { model: 'clone', ...OCHRE };
export const TURNED = { way: 'turned', any: OCHRE, grunt: TURNED_CLONE, lancer: TURNED_CLONE, blaster: TURNED_CLONE, grenadier: TURNED_CLONE, sniper: TURNED_CLONE,
                        officer: { ...TURNED_CLONE, cloth: 0x8a5a1a } };

// THE PURGE COMPANIES: the Empire's clone hunters in the ARC trooper's own story. Clone armour painted black, visors lit
// red; the baton troopers are the purge model already, in the same black
const BLACK = { color: 0x2c2e34, eye: 0xff2a2a, cloth: 0x5a1a1a }, PURGE_CLONE = { model: 'clone', ...BLACK };
export const PURGE = { way: 'purge', any: BLACK, blaster: PURGE_CLONE, grenadier: PURGE_CLONE, sniper: PURGE_CLONE, officer: { ...PURGE_CLONE, cloth: 0x8a1a1a } };

// THE CAPTAIN'S DRILL (BROTHERS IN ARMS): the band's old training droids, on stun settings. Each kind has one kit (data/
// foe-looks.js dv: 0 plain, 1 the commander's antenna, 3 a dark head, 4 painted bands), so the one calling the count shows
const TAN = { color: 0x9a9284, eye: 0x7ad8ff }, droid = (dv, o = {}) => ({ model: 'b1', ...TAN, garb: { dv }, ...o });
export const DRILL = { way: 'drill', any: TAN, blaster: droid(0), grunt: droid(4), grenadier: droid(4), sniper: droid(3), lancer: droid(3), officer: droid(1, { color: 0xb0a070 }) };

// THE HOLLOW CHOIR: the cult that hears Kharel (Act IV). Black robes over old armour, hoods up, violet eyes. The helm's
// pattern under the hood (hv) is the one of each bucket with nothing standing up through the cloth
const ROBES = { color: 0x26222c, eye: 0xb46bff, cloth: 0x3a1a3a };
const robed = (hv, o = {}) => ({ ...ROBES, garb: { kit: 4, hv, v: 0, bare: false, face: null, hat: null }, ...o });
const SINGER = robed(0, { model: 'storm' });
export const CHOIR = { way: 'choir', any: ROBES, grunt: robed(2), lancer: robed(2), phalanx: robed(1), flyer: robed(0), brute: robed(0),
                       blaster: SINGER, grenadier: SINGER, sniper: SINGER, officer: { ...ROBES, model: 'officer', cloth: 0x6a3a8a, garb: { kit: 4, cap: false } } };

// THE FLATS' PIRATES (Orvane: data/zone-orvane.js). Nobody issued them anything: rust and hide over whatever armour came off the last
// ship, a red cloth on every one of them, lamps for eyes, and a captain in gold. Paid in new credits, by somebody who won't say who
const HIDE = { color: 0x8a5a3a, eye: 0xffb84a, cloth: 0xa8281e }, STEEL = { color: 0x6c6a62, eye: 0xffb84a, cloth: 0x7a2a1e }, SAND = { color: 0xb89a6c, eye: 0xffb84a, cloth: 0xa8281e };
export const PIRATES = { way: 'pirate', any: HIDE, grunt: { ...HIDE, model: 'scout', garb: { kit: 2, v: 0, hat: 'band' } }, blaster: { ...SAND, model: 'grenadier', garb: { kit: 2, v: 0, hat: 'goggles' } },
  grenadier: { ...HIDE, model: 'grenadier', garb: { v: 0, hat: 'band' } }, sniper: { ...SAND, model: 'scout', garb: { kit: 2, hat: 'goggles' } }, brute: { ...STEEL, model: 'heavy', garb: { kit: 2, v: 0 } },
  lancer: { ...STEEL, model: 'lancer', garb: { kit: 3, v: 0 } }, officer: { ...HIDE, model: 'officer', color: 0x5a2a22, cloth: 0xd09a2c, garb: { cap: false, kit: 1 } } };

// THE TRAPPERS OF THANE (data/zone-thane.js): paid by the head. Hide, fur and green cloth over old armour, and a hat against the drip
const PELT = { color: 0x7c5c3c, eye: 0xd8f07a, cloth: 0x44582c }, MOSS = { color: 0x586440, eye: 0xd8f07a, cloth: 0x6a4a2c };
export const TRAPPERS = { way: 'trapper', any: PELT, grunt: { ...PELT, model: 'scout', garb: { kit: 2, v: 0, hat: 'band' } }, blaster: { ...MOSS, model: 'grenadier', garb: { kit: 2, v: 0, hat: 'goggles' } },
  grenadier: { ...PELT, model: 'grenadier', garb: { v: 0, hat: 'band' } }, sniper: { ...MOSS, model: 'scout', garb: { kit: 2, hat: 'goggles' } }, brute: { ...PELT, model: 'heavy', garb: { kit: 2, v: 0 } },
  officer: { ...MOSS, model: 'officer', color: 0x4a3624, cloth: 0xc8b088, garb: { cap: false, kit: 1 } } };

// two companies that are only a uniform: they fight as the Empire does (the remixes deal them)
const guard = (color, eye, cloth, officer) => { const t = { model: 'storm', color, eye, cloth }; return { any: { color, eye, cloth }, blaster: t, grenadier: t, sniper: t, officer: { ...t, model: 'officer', cloth: officer } }; };
export const IRON = guard(0x4a4a52, 0xffa040, 0x2a2a30, 0x4a4a52);
// the salvage crews of Jakku (data/zone-jakku.js): whatever fitted, under one orange coat, paid by the day
export const CREWS = guard(0xb09468, 0xffd27a, 0xc86a2c, 0x7c8488);
// ...and the same guard in armour straight out of the mould, if the smiths who finished it are gone (data/returns.js throne)
export const RAW = guard(0xa39d92, 0xffa040, 0x6a625a, 0xa39d92);
export const RED = guard(0x8a1a1a, 0xffd27a, 0x2a0a0a, 0x8a1a1a);

/* every side that can stand in for a mission's own foes. `short`: its name on a button. `how`: its way of fighting in a
   line, as the cards and the sandbox print it (after the side's name) */
export const FACTIONS = [
  { key: 'empire', name: 'THE EMPIRE', short: 'EMPIRE', look: null, how: 'fight by their officer\'s orders, and run when he falls' },
  { key: 'purge', name: 'THE PURGE', short: 'PURGE', look: PURGE, how: 'hunt in pairs, and charge you from both sides at once' },
  { key: 'turned', name: 'THE TURNED', short: 'TURNED', look: TURNED, how: 'cover each other, move, and pick up their fallen' },
  { key: 'choir', name: 'THE HOLLOW CHOIR', short: 'CHOIR', look: CHOIR, how: 'never take cover, and will not fall while one of them sings' },
  { key: 'drill', name: 'THE DRILL DROIDS', short: 'DRILL', look: DRILL, how: 'form a rank and fire down the line on a count' },
  { key: 'pirate', name: 'THE PIRATES', short: 'PIRATES', look: PIRATES, how: 'rush you as a crowd, rob you and run, and lose heart when their captain does' },
  { key: 'trapper', name: 'THE TRAPPERS', short: 'TRAPPERS', look: TRAPPERS, how: 'throw nets to take you alive, and whistle up hounds that turn on them when their leader falls' },
  { key: 'iron', name: 'THE IRON GUARD', short: 'IRON GUARD', look: IRON, how: 'fight by their officer\'s orders, and run when he falls' },
  { key: 'red', name: 'THE CRIMSON GUARD', short: 'CRIMSON GUARD', look: RED, how: 'fight by their officer\'s orders, and run when he falls' },
];
export const factionOf = (key) => FACTIONS.find(f => f.key === key) || FACTIONS[0];
export const factionOfLook = (look) => FACTIONS.find(f => f.look === (look || null)) || null;
// the sides with a way of fighting of their own (the sandbox, Survival and the arcade offer these)
export const WAY_FACTIONS = FACTIONS.filter(f => f.look && f.look.way);
