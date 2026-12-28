// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER'S PARTS, as data: the Jedi's kyber crystals, hilts, emitters and pommels, where each one is earned, and what a
// crystal's ATTUNEMENT does. Edit the words and numbers freely. game/ceremony.js is where they are fitted (the saber
// builder), player/model/hilt.js builds the parts, game/saber-bench.js attunes the run, game/profile.js hands parts out.
//
// PARTS ARE EARNED, AND KEPT. `earn` reads the hero's persistent profile (game/profile.js, not a save slot), so a part
// outlives every run and NEW GAME. One ask per part:
//   { chapter: '<id>' }  that chapter of the Jedi's campaign cleared (the trials: trial-first / -acrobat / -knight)
//   { won: 1 }           the campaign beaten
//   { duels: n }         n guarding duellists beaten, in any mode that's a real fight
//   { missions: n }      n different story missions won from the Missions page (side content)
//   { arcade: n }        n arcade contracts won
//   { waves: n }         n survival waves cleared
//   { sides: n }         n different side missions won (data/side-quests.js)
//   { holocrons: n }     n hidden holocrons found on the story maps (data/secrets.js)
//   { caves: n }         n crystal caves harvested on the story maps
//   { beskar: n }        n pieces of lost beskar brought home (the Mando's hunt, on the same spots as the Jedi's holocrons)
//   { lockboxes: n }     n lockboxes opened (the Mando's, where the Jedi's caves are)
//   { tags: n }          n fallen brothers found (the trooper's hunt, on the holocrons' spots)
//   { caches: n }        n supply caches opened (the trooper's, where the caves are)
//   { revives: n }       n squadmates got up by your own hand (the trooper's squad)
//   { squadWaves: n }    n survival waves cleared with the whole squad still standing
//   { top: '<rank>' }    the hero's TOP RANK held (Grand Master, Mand'alor, Marshal Commander): the post-game's LEGENDARY
//                        parts. The value is the rank's name, for the locked tip
//   { ng: n }            NEW GAME+ tier n beaten (data/ngplus.js): legendary parts too
//   { raids: n }         n raids won (data/raids.js): the RARE parts (`rare: true`), only a raid hands them out
//   { built: 1 }         the lightsaber built by hand (game/ceremony.js): the plain parts that lie on the floor beside the
//                        apprentice's own when a Jedi builds the first one, all open during it and kept after
//   { rank: '<id>', nm } a rank or a step of the hero's ladder held (data/profile.js LADDERS): the looks a rank brings
//                        (data/rank-looks.js), rows of the customizer rather than a bench. `nm`: its name, for the locked tip
// No `earn`: a starter part, on the bench from the first day. A part that is earned is announced once: a card at a
// chapter's close, a corner note anywhere else.
//
// ATTUNEMENT, THE GUARDRAIL: every crystal but the form's own gives ONE small sidegrade and pays for it elsewhere, never a
// straight gain. `fx` lists the changes to player.up as [field, op, value] (op '*' multiplies, '+' adds), so the bench can
// take one crystal's attunement off and put another's on cleanly. Keep each gain at or under ATTUNE_CAP and its cost at
// least two thirds of the gain's size, so no crystal is a must-have in a duel, a boss or on Brutal. Hilts, emitters and
// pommels are looks only: what you build is how the saber reads, never how hard it hits.
//
// No imports on purpose: data/customize.js, game/wardrobe.js and the model all read this while the modules load.

export const ATTUNE_CAP = { mul: 0.12, parry: 0.02 };   // the most any one crystal's gain may be (a ×1.12, or +0.02s)

// the LIGHTSABER row's options (data/customize.js `saber`): ids are the saved picks', so a renamed crystal keeps its owners
export const CRYSTALS = [
  { id: 'form', name: 'Form colour', att: 'UNATTUNED', ds: 'The blade burns your form\'s own colour. No sidegrade.', fx: [] },
  // (what lay on the dojo floor: the first saber, built by hand)
  { id: 'blue', name: 'Blue', col: 0x2f6bff, earn: { built: 1 }, att: 'UNATTUNED',
    ds: 'Deep blue, and quiet. It was the first one that warmed in your hand. No sidegrade.', fx: [] },
  { id: 'green', name: 'Green', col: 0x3cff62, earn: { built: 1 }, att: 'UNATTUNED',
    ds: 'Green as new leaves. It hums a little before you touch it. No sidegrade.', fx: [] },
  { id: 'white', name: 'Purified', col: 0xf0f4ff, earn: { chapter: 'trial-first' }, att: 'STILL HAND',
    ds: '+0.02s parry window · −8% damage', fx: [['parry', '+', 0.02], ['dmg', '*', 0.92]] },
  { id: 'cyan', name: 'Teal', col: 0x2affe0, earn: { chapter: 'trial-acrobat' }, att: 'QUICKSILVER',
    ds: '−12% dash cooldown · blocks cost 8% more stamina', fx: [['dashCdMult', '*', 0.88], ['blockStam', '*', 1.08]] },
  { id: 'yellow', name: 'Yellow', col: 0xffd23a, earn: { chapter: 'trial-knight' }, att: 'SENTINEL\'S CALM',
    ds: '+10% Force regen · −7% attack speed', fx: [['forceRegen', '*', 1.1], ['atkSpeed', '*', 0.93]] },
  { id: 'orange', name: 'Orange', col: 0xff8a2a, earn: { chapter: 'spearhead' }, att: 'EMBER',
    ds: '+6% attack speed · −8% Force regen', fx: [['atkSpeed', '*', 1.06], ['forceRegen', '*', 0.92]] },
  { id: 'rose', name: 'Rose', col: 0xff4fb8, earn: { duels: 6 }, att: 'HEARTFIRE',
    ds: '+12% riposte damage · −8% Force regen', fx: [['riposte', '*', 1.12], ['forceRegen', '*', 0.92]] },
  { id: 'frost', name: 'Frost', col: 0xbfe6ff, earn: { waves: 20 }, att: 'STILLFROST',
    ds: '+10% stamina regen · −7% Force regen', fx: [['stamRegen', '*', 1.1], ['forceRegen', '*', 0.93]] },
  { id: 'amethyst', name: 'Amethyst', col: 0xa86bff, earn: { caves: 3 }, att: 'DEEP ECHO',
    ds: '+8% Force regen · −6% stamina regen', fx: [['forceRegen', '*', 1.08], ['stamRegen', '*', 0.94]] },
  { id: 'red', name: 'Bled red', col: 0xff3a30, earn: { won: 1 }, att: 'BLED',
    ds: '+7% damage · −0.02s parry window', fx: [['dmg', '*', 1.07], ['parry', '+', -0.02]] },
  // the two paths' own crystals (data/alignment.js): earned the first time you lean that far, and kept after. A mirrored pair
  // by what they do in a fight, not by the bare numbers: stamina regen weighs far more in a duel than a few points of
  // damage (tools/duel-sim plan `crystals`: at −10% stamina regen for +7% damage, HUNGER lost 17 points of win rate
  // against the story's champions while every other crystal sat within 8), so each trades 6% of stamina regen and 7% damage
  { id: 'dawn', name: 'Dawnlight', col: 0xffe6a8, earn: { light: 50 }, att: 'MERCIFUL HAND',
    ds: '+6% stamina regen · −7% damage', fx: [['stamRegen', '*', 1.06], ['dmg', '*', 0.93]] },
  { id: 'crimson', name: 'Wrath crimson', col: 0xc0001c, earn: { dark: 50 }, att: 'HUNGER',
    ds: '+7% damage · −6% stamina regen', fx: [['dmg', '*', 1.07], ['stamRegen', '*', 0.94]] },
  // THE RAID's RARE crystals (`rare: true`, data/raids.js): looks, never numbers. Only a raid hands them out
  { id: 'gateshard', name: 'Gate-shard', col: 0xb46bff, earn: { raids: 1 }, rare: true, att: 'RARE',
    ds: 'A splinter of the gate\'s own ring, cut free when the vessel broke. It burns the violet of the void past it. No sidegrade.', fx: [] },
  { id: 'unburied', name: 'Unburied', col: 0xff5a7a, earn: { raids: 5 }, rare: true, att: 'RARE',
    ds: 'Bled once, healed by your hand. It still remembers the dark it was pulled out of. No sidegrade.', fx: [] },
  // THE LONG LADDERS' crystals, one for each of the hardest: a blade that burns its own way (`burns`: fx/blade-glow.js
  // knows them by their colour, so no other blade may take one of these three)
  { id: 'cracked', name: 'Cracked', col: 0xff5b21, burns: 'cracked', earn: { arcade: 25 }, att: 'UNSTABLE',
    ds: 'Split down the middle and never set right. The blade spits, stutters and holds. No sidegrade.', fx: [] },
  { id: 'nightglass', name: 'Nightglass', col: 0x8d4dff, burns: 'night', earn: { raids: 25 }, rare: true, att: 'RARE',
    ds: 'It gives back the light round it and keeps its own. A black blade in a violet edge. No sidegrade.', fx: [] },
  { id: 'aurora', name: 'Aurora', col: 0x58ffc4, burns: 'aurora', earn: { medals: 85 }, att: 'MEDAL',
    ds: 'Green, then violet, then rose, drifting up the blade like the lights over the ice. No sidegrade.', fx: [] },
  // THE MEDALS' crystals (data/medals.js): looks, never numbers, for the mission medals a hero has gathered
  { id: 'honour', name: 'Honour', col: 0xbfe2ff, earn: { medals: 20 }, att: 'MEDAL',
    ds: 'Cut pale as starlight, for a Jedi who goes back and does it better. No sidegrade.', fx: [] },
  { id: 'victor', name: 'Victor\'s rose', col: 0xff9fb8, earn: { medals: 60 }, att: 'MEDAL',
    ds: 'A rose-gold blade few ever see. Every mission, done right. No sidegrade.', fx: [] },
  // THE POST-GAME's LEGENDARY crystal (`legend: true`): a look, never a number. It burns its own colour and asks nothing
  { id: 'heart', name: 'Grand Master\'s', col: 0xffe9a8, earn: { top: 'Grand Master' }, legend: true, att: 'LEGENDARY',
    ds: 'The crystal of the Order\'s last Grand Master: pale gold, and steady as a held breath. No sidegrade.', fx: [] },
];

// HILTS: the grip, the part the hand closes on (player/model/hilt.js BODIES draws each)
export const HILTS = [
  { id: 'apprentice', name: 'Apprentice', line: 'Built in the Refuge from salvage: plain steel, a leather wrap.' },
  { id: 'cord', name: 'Corded', earn: { built: 1 }, line: 'Black steel under a pale cord, wound both ways. Your own knots.' },
  { id: 'willow', name: 'Carved', earn: { built: 1 }, line: 'Dark wood between two steel ends, with one long groove for the fingers.' },
  { id: 'guardian', name: 'Guardian', earn: { chapter: 'trial-first' }, line: 'Black and ribbed, heavy in the hand. The Wall\'s own pattern.' },
  { id: 'sentinel', name: 'Sentinel', earn: { chapter: 'trial-acrobat' }, line: 'Slim, with long brass inlays. Made to turn in the fingers.' },
  { id: 'duelist', name: 'Duellist', earn: { duels: 3 }, line: 'A waisted grip in bronze, scored for a sure hold.' },
  { id: 'temple', name: 'Temple', earn: { missions: 2 }, line: 'Ivory and gold, as the Temple\'s Guards carried them.' },
  { id: 'exile', name: 'Exile', earn: { won: 1 }, line: 'Dark bronze bound in cloth. Carried a long way from home.' },
  { id: 'pilgrim', name: 'Pilgrim', earn: { sides: 6 }, line: 'Pale wood bound in cord, with one bead for the road. Six strangers were glad to see it.' },
  { id: 'frame', name: 'Open frame', earn: { arcade: 10 }, line: 'Two ends and three rails. The crystal burns where anyone can see it.' },
  { id: 'warden', name: 'Warden', earn: { missions: 12 }, line: 'Six sides of blue enamel, bound and studded in brass. For a Jedi with whole worlds to keep.' },
  { id: 'ancient', name: 'Ancient', earn: { holocrons: 14 }, line: 'Worn stone held in old gold, its script still lit. It is older than the Order.' },
  { id: 'serpent', name: 'Serpent', earn: { duels: 25 }, line: 'Two snakes up a black grip, jade and gold, both of them watching the blade.' },
  { id: 'grandmaster', name: 'Grand Master', earn: { top: 'Grand Master' }, legend: true, line: 'White steel wound with gold. The hilt the Order hands its Grand Master.' },
];
// EMITTERS: the head the blade leaves from
export const EMITTERS = [
  { id: 'plain', name: 'Collar', line: 'A plain flared collar.' },
  { id: 'stepped', name: 'Stepped', earn: { built: 1 }, line: 'Three plain rings, each narrower than the last.' },
  { id: 'notched', name: 'Notched', earn: { built: 1 }, line: 'A straight collar with three deep notches in its lip.' },
  { id: 'shroud', name: 'Shroud', earn: { duels: 1 }, line: 'A half-shroud on the blade side, to catch a bind.' },
  { id: 'crown', name: 'Crown', earn: { chapter: 'trial-knight' }, line: 'Four prongs round the blade. A Knight\'s emitter.' },
  { id: 'bell', name: 'Bell', earn: { arcade: 2 }, line: 'A wide bell mouth: the blade blooms out of it.' },
  { id: 'vented', name: 'Vented', earn: { waves: 10 }, line: 'Slotted for heat, from long nights on the line.' },
  { id: 'seeker', name: 'Seeker', earn: { sides: 3 }, line: 'A ringed head with a window to the crystal. Built for the long errand.' },
  { id: 'swept', name: 'Swept', earn: { missions: 5 }, line: 'A tall tube cut on one long slant, like a pen.' },
  { id: 'fang', name: 'Fang', earn: { arcade: 5 }, line: 'Two long fangs that close on the blade.' },
  { id: 'lotus', name: 'Lotus', earn: { sides: 9 }, line: 'Twelve petals, open round the blade. For the one who answered every call.' },
  { id: 'crossguard', name: 'Crossguard', earn: { duels: 50 }, line: 'Two vents set crosswise, from a time when more people tried to take your hand off.' },
  { id: 'halo', name: 'Halo', earn: { waves: 80 }, line: 'A ring of light, held off the hilt on fine arms. Eighty waves saw it coming.' },
  { id: 'ascendant', name: 'Ascendant', earn: { ng: 1 }, legend: true, line: 'A halo of six fine prongs round the blade, lit from within. Forged on the second road.' },
];
// POMMELS: the end below the hand
export const POMMELS = [
  { id: 'cap', name: 'Cap', line: 'A rounded end cap.' },
  { id: 'disc', name: 'Disc', earn: { built: 1 }, line: 'A steel coin set on edge, eight points cut into both faces.' },
  { id: 'knot', name: 'Knotted', earn: { built: 1 }, line: 'A loop of red cord, for hanging it on a hook of its own.' },
  { id: 'ring', name: 'Ring', earn: { missions: 1 }, line: 'A loop for a belt clip.' },
  { id: 'flanged', name: 'Flanged', earn: { arcade: 1 }, line: 'Four fins, to stop a hand sliding off.' },
  { id: 'weighted', name: 'Weighted', earn: { chapter: 'hoth' }, line: 'A heavy ball to balance the blade.' },
  { id: 'spike', name: 'Spike', earn: { duels: 10 }, line: 'A tapered point. A duellist\'s threat.' },
  { id: 'holocron', name: 'Holocron', earn: { holocrons: 4 }, line: 'A faceted cube that glows faintly. Cut to match the ones you found.' },
  { id: 'talon', name: 'Talon', earn: { caves: 7 }, line: 'Three claws, shut on a splinter of kyber.' },
  { id: 'codex', name: 'Codex', earn: { holocrons: 8 }, line: 'A true holocron in a gold cage, its keeper\'s seal on every face.' },
  { id: 'coronet', name: 'Coronet', earn: { raids: 10 }, rare: true, line: 'A crown worn upside down, a lit stone on every point. Its last owner will not be asking for it.' },
  { id: 'tassel', name: 'Tassel', earn: { missions: 20 }, line: 'Red silk, tied by hand. It draws a line of its own behind every cut.' },
  { id: 'lantern', name: 'Lantern', earn: { waves: 40 }, line: 'A small lamp below the hand. It stayed lit on the longest nights.' },
  { id: 'starfall', name: 'Starfall', earn: { ng: 3 }, legend: true, line: 'A four-pointed star of kyber below the hand. Only the third road gives it up.' },
];
// THE SECOND SABER: what Jar'Kai carries in the off hand (data/forms.js jarkai). `len`: its blade, as a share of the blade in
// the other hand, for the eye and for what it cuts alike (player/model/weapons.js offLen). A shoto falls short of some cuts a
// full blade would land, so what it does land bites harder (`dmg`, on the form's offDmg): the pair is worth about the same either way (tools/duel-sim).
// The body carries a shoto's cuts in (data/poses.js SWING_STYLE.jarkai.dual.shoto): without that it lands a third fewer
export const OFF_SABERS = [
  { id: 'shoto', name: 'Shoto', len: 0.66, dmg: 1.15, line: 'A short blade, two thirds of the first. It reaches less and bites deeper.' },
  { id: 'full', name: 'Full length', len: 1, dmg: 1, line: 'The twin of the one in your right hand. It reaches as far.' },
];
export const offSaberOf = (id) => OFF_SABERS.find(o => o.id === id) || OFF_SABERS[0];
// the bench's rows, in order (each a row of data/customize.js's jedi list, with `bench: true`)
export const BENCH = [
  { id: 'saber', label: 'KYBER CRYSTAL', parts: CRYSTALS },
  { id: 'hilt', label: 'HILT', parts: HILTS },
  { id: 'emitter', label: 'EMITTER', parts: EMITTERS },
  { id: 'pommel', label: 'POMMEL', parts: POMMELS },
  { id: 'offhand', label: 'SECOND SABER', parts: OFF_SABERS },
];
export const crystalOf = (id) => CRYSTALS.find(c => c.id === id) || CRYSTALS[0];
// what each hero hunts for on the maps (data/secrets.js), as the last word of a find's saved id: the spots are shared
const HUNTS = { holocrons: 'holocron', beskar: 'holocron', tags: 'holocron', caves: 'cave', lockboxes: 'cave', caches: 'cave' };
const huntOf = (earn) => Object.keys(HUNTS).find(k => earn[k]);

/* ---------- earning: read from a hero's profile record (game/profile.js blank()) ---------- */
const medalCount = (r) => [1, 2, 4].filter(b => ((r && r.m) || 0) & b).length;   // (data/medals.js MEDAL_BIT)
// how far the profile is along an ask: { have, need }
export function earnProgress(p, earn){
  if (!earn) return { have: 1, need: 1 };
  p = p || {};
  if (earn.chapter) return { have: p.cleared && p.cleared[earn.chapter] ? 1 : 0, need: 1 };
  if (earn.won) return { have: Math.min(1, p.won || 0), need: 1 };
  if (earn.built) return { have: p.tales && p.tales.jedi && p.tales.jedi.got && p.tales.jedi.got.saber ? 1 : 0, need: 1 };   // (game/keepsakes.js noteSaberBuilt)
  if (earn.top) return { have: p.top ? 1 : 0, need: 1 };
  if (earn.rank) return { have: p.held && p.held[earn.rank] ? 1 : 0, need: 1 };
  if (earn.ng) return { have: Math.min(earn.ng, (p.ng && p.ng.best) || 0), need: earn.ng };
  if (earn.light || earn.dark){ const k = earn.light ? 'light' : 'dark'; return { have: Math.max(0, Math.round((p.alignPeak && p.alignPeak[k]) || 0)), need: earn[k] }; }
  if (earn.missions) return { have: Object.keys(p.missions || {}).length, need: earn.missions };
  if (earn.sides) return { have: Object.keys(p.sides || {}).length, need: earn.sides };
  if (earn.bounties) return { have: p.taken || 0, need: earn.bounties };   // (data/bounties.js: brought in, either way...)
  if (earn.alive) return { have: p.takenAlive || 0, need: earn.alive };   // (...and alive)
  if (earn.medals) return { have: Object.values(p.medals || {}).reduce((n, r) => n + medalCount(r), 0), need: earn.medals };
  if (earn.place) return { have: (p.parts || []).includes(earn.key) ? earn.of.length * 3 : earn.of.reduce((n, id) => n + medalCount((p.medals || {})[id]), 0), need: earn.of.length * 3 };   // (every medal on every mission set there, and once won it stays won: data/places.js)
  if (earn.assignments) return { have: (p.charge && p.charge.n) || 0, need: earn.assignments };   // (data/assignments.js)
  const hunt = huntOf(earn);
  if (hunt) return { have: Object.keys(p.secrets || {}).filter(id => id.endsWith(':' + HUNTS[hunt])).length, need: earn[hunt] };
  for (const k of ['duels', 'arcade', 'waves', 'revives', 'squadWaves', 'raids']) if (earn[k]) return { have: p[k] || 0, need: earn[k] };
  return { have: 0, need: 1 };
}
export const partEarned = (p, earn) => { const e = earnProgress(p, earn); return e.have >= e.need; };
// where a part is earned, in words (the bench's locked tip and the profile): chapterName names a chapter id
export function earnText(earn, chapterName = (id) => id.toUpperCase()){
  if (!earn) return 'ON THE BENCH FROM THE START';
  if (earn.chapter) return 'CLEAR ' + chapterName(earn.chapter);
  if (earn.won) return 'BEAT THE CAMPAIGN';
  if (earn.built) return 'BUILD YOUR LIGHTSABER BY HAND';
  if (earn.top) return 'REACH ' + String(earn.top).toUpperCase();
  if (earn.rank) return 'REACH ' + String(earn.nm || earn.rank).toUpperCase();
  if (earn.ng) return 'BEAT NEW GAME+ ' + ['', 'I', 'II', 'III'][earn.ng];
  if (earn.light) return 'LEAN TO THE LIGHT: REACH ' + earn.light + ' LIGHT';
  if (earn.dark) return 'LEAN TO THE DARK: REACH ' + earn.dark + ' DARK';
  if (earn.place) return 'WIN EVERY MEDAL ' + (/^THE /.test(earn.place) ? 'IN ' : 'ON ') + earn.place;
  const n = Object.values(earn)[0], s = n === 1 ? '' : 'S';
  if (earn.assignments) return 'FINISH ' + n + ' ASSIGNMENT' + s;
  if (earn.medals) return 'EARN ' + earn.medals + ' MISSION MEDAL' + (earn.medals === 1 ? '' : 'S');
  if (earn.raids) return 'WIN ' + n + ' RAID' + s + ' AT THE RAID TABLE';
  if (earn.revives) return 'GET ' + n + ' SQUADMATE' + s + ' BACK UP';
  if (earn.squadWaves) return 'CLEAR ' + n + ' SURVIVAL WAVE' + s + ' WITH THE SQUAD STANDING';
  if (earn.bounties) return 'BRING IN ' + n + ' BOUNT' + (n === 1 ? 'Y' : 'IES');
  if (earn.alive) return 'BRING IN ' + n + ' BOUNT' + (n === 1 ? 'Y' : 'IES') + ' ALIVE';
  if (earn.sides) return 'WIN ' + n + ' SIDE MISSION' + s;
  if (earn.holocrons) return 'FIND ' + n + ' HIDDEN HOLOCRON' + s;
  if (earn.caves) return 'HARVEST ' + n + ' CRYSTAL CAVE' + s;
  if (earn.beskar) return 'BRING HOME ' + n + ' PIECE' + s + ' OF LOST BESKAR';
  if (earn.lockboxes) return 'OPEN ' + n + ' HIDDEN LOCKBOX' + (n === 1 ? '' : 'ES');
  if (earn.tags) return 'FIND ' + n + ' FALLEN BROTHER' + s;
  if (earn.caches) return 'OPEN ' + n + ' SUPPLY CACHE' + s;
  if (earn.duels) return 'BEAT ' + n + ' DUELLIST' + s;
  if (earn.missions) return 'WIN ' + n + ' STORY MISSION' + s;
  if (earn.arcade) return 'WIN ' + n + ' CHALLENGE' + (n === 1 ? '' : 'S');
  return 'CLEAR ' + n + ' SURVIVAL WAVE' + s;
}
// every earnable part, as [row id, part] (game/profile.js announces each once)
export const EARNABLE = BENCH.flatMap(r => r.parts.filter(p => p.earn).map(p => [r.id, p]));
