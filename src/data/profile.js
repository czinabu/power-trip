// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR HERO'S PROFILE, as data (game/profile.js keeps it, ui/profile-ui.js shows it). Edit the words and numbers freely.
//
// Each hero has one persistent profile on this device: it is not part of a save slot and NEW GAME leaves it, so who you
// became outlives any one run. It holds a RANK on the hero's own ladder and the RANK XP that climbs it. The rank opens
// cards on the hero's TREE for good; a run spends its Training points on them (ui/profile-ui.js treeCol).
//
// THE GUARDRAIL: a rank opens BREADTH, never raw numbers. What it unlocks is more choice on the run's own upgrade page
// (extra skill cards at the same one-point price as the rest, so a run is never stronger for having them, only
// different) and, later, looks and parts. Force Level, the cost floor and the skill-point budget still cap every number,
// so every mode stays tuned around a fresh run, and a ranked hero and a fresh one stand level in co-op.
//
//   TRACKS   each hero's ladder. A rank asks for `xp` (total rank XP) and, optionally, `trials` (all three trial chapters
//            cleared, in any run), `won` (the hero's campaign beaten) or `chapter` (that chapter cleared: the trooper's
//            promotions, which the campaign already hands out, game/wardrobe.js PROMOTIONS).
//   RANK_XP  what each thing the game already counts is worth. Only real fights pay: training and the sandbox never do.
//   JEDI_TREE the Force Tree's own nodes, by branch and tier (the run's PADAWAN / KNIGHT / MASTER tiers, data/skills.js).
//            A tier's nodes open for good with the rank of the same name, and from then on a run can train them.
//   BRANCH   where each of the run's own skill cards (data/skills.js SKILLS) sits on the Jedi's tree; TREES has every hero's.
//   RANK_SKILLS the Mando's and the trooper's rank cards: each rank opens its card on their tree.
//   `gives`  (the TOP rank) the LEGENDARY parts and looks it opens, as rows for its card and the profile page. Looks only:
//            the parts themselves are the benches' (data/saber-parts.js `earn: { top }`), and NEW GAME+ has more.
//   `steps`  the smaller ranks BETWEEN those, so a new one lands every few chapters: each stands after a rank (`after`) and
//            asks for rank XP alone. A step opens no card and no number, only a look (data/rank-looks.js). The big ranks keep
//            their places (`ranks`' own order is what a side mission, a zone or an apprentice asks for), so steps can be
//            added, moved or renamed freely; one that is taken out is simply passed over in a saved profile.
//   LADDERS  the two together, in the order they are climbed: what the player sees as their rank, everywhere.
//   CREST    past the top rank, the hero's crest: a level for every CREST.step rank XP over it, with no end. The drawing
//            (data/crest.js) grows with each of the first 20; the number goes on.

import { player } from '../state.js';

export const TRIALS = ['trial-first', 'trial-acrobat', 'trial-knight'];
export const LAST_CHAPTER = 'exegol';   // every hero's own story ends on it (data/campaign.js chapterOrder)

export const RANK_XP = {
  chapter: 100,       // a chapter cleared the first time (per hero)
  trial: 200,         // ...a trial chapter, the first time
  replay: 25,         // any chapter cleared again (a new run, a co-op run through it)
  mission: 80,        // a story mission won from the Missions page, the first time
  missionAgain: 25,
  arcade: 40,         // an arcade contract won
  raid: 150,          // a raid won (data/raids.js), the first time each day's rotation
  raidAgain: 60,
  won: 500,           // the hero's campaign beaten, the first time
  wonAgain: 150,
  form: 40,           // a form mastery rank earned (ADEPT, EXPERT, MASTER)
  power: 20,          // a power mastery rank earned
  duel: 15,           // a guarding duellist beaten
  wave: 10,           // a survival wave cleared
  side: 120,          // a side mission from the temple (data/side-quests.js) won the first time
  sideAgain: 30,
  holocron: 40,       // a hidden holocron found on a story map (data/secrets.js), once each
  cave: 30,           // a crystal cave harvested, once each
  beskar: 40, lockbox: 30,   // ...what the Mandalorian finds at those same spots (data/finds.js)
  tags: 40, cache: 30,       // ...and the trooper
  bountyAlive: 140,   // a bounty hunt's target brought in alive, the first time (data/bounties.js)...
  bountyAliveAgain: 45,
  bounty: 70,         // ...or not, the first time, and again: alive always pays more
  bountyAgain: 20,
  assignment: 150,    // an assignment finished (data/assignments.js): three missions with one ask kept, on top of what each one pays
  meditate: 50,       // a meditation spot sat at, the first time (every sitting after still restores you)
};

export const TRACKS = {
  jedi: {
    name: 'THE ORDER', unit: 'RANK XP',
    ranks: [
      { id: 'padawan', nm: 'PADAWAN', line: 'Vael\'s student. Every Jedi starts here.' },
      { id: 'knight', nm: 'KNIGHT', xp: 100, chapter: 'archive', line: 'Vael\'s Knight, made one on the terrace with the temple burning.' },
      { id: 'master', nm: 'MASTER', xp: 1500, trials: true, line: 'Pass the three masters\' trials: the Wall, the Acrobat and the Knight.' },
      { id: 'grandmaster', nm: 'GRAND MASTER', xp: 5000, won: true, line: 'Lead what is left of the Order. Beat the campaign, then keep going.',
        gives: [['LEGENDARY CRYSTAL', 'GRAND MASTER\'S'], ['LEGENDARY HILT', 'GRAND MASTER'], ['NEW LOOK', 'COUNCIL WHITE ROBES'], ['YOUR CREST', 'GROWS FROM HERE']] },
    ],
    steps: [
      { id: 'wayfarer', nm: 'WAYFARER', after: 'knight', xp: 450, line: 'A Knight who lives on the road, with nobody left to ask the way.' },
      { id: 'watchman', nm: 'WATCHMAN', after: 'knight', xp: 800, line: 'One Jedi keeping whole worlds. There used to be hundreds.' },
      { id: 'shadow', nm: 'SHADOW', after: 'knight', xp: 1150, line: 'Sent after the things the Order never speaks of.' },
      { id: 'lorekeeper', nm: 'LOREKEEPER', after: 'master', xp: 2100, line: 'The archives burned. You remember what was in them.' },
      { id: 'battlemaster', nm: 'BATTLEMASTER', after: 'master', xp: 2800, line: 'The best blade in the Order teaches everybody else\'s.' },
      { id: 'councillor', nm: 'COUNCILLOR', after: 'master', xp: 3500, line: 'Twelve chairs in a circle, and one of them is yours.' },
      { id: 'ordermaster', nm: 'MASTER OF THE ORDER', after: 'master', xp: 4250, line: 'The Council argues. Then it looks at you.' },
    ],
  },
  // SIX (data/six.js): the ranks keep the Jedi's ids, so whatever asks for a rank asks the same of both
  six: {
    name: 'THE ACADEMY', unit: 'RANK XP',
    ranks: [
      { id: 'padawan', nm: 'SITH INITIATE', line: 'The sixth child Vexis brought home. He never asked for another name.' },
      { id: 'knight', nm: 'HIS STUDENT', xp: 100, line: 'Clear your first chapter.' },
      { id: 'master', nm: 'HIS SHADOW', xp: 1500, chapter: 'seven', line: 'Sent where he can\'t be seen to go. Clear the chapter SEVEN.' },
      { id: 'grandmaster', nm: 'SITH LORD', xp: 5000, won: true, line: 'Finish the story, once there is an end to it.' },
    ],
    steps: [
      { id: 'six-lamp', nm: 'KEEPER OF THE LAMP', after: 'knight', xp: 600, line: 'Somebody has to walk through the long room last.' },
      { id: 'six-blade', nm: 'THE BLADE IN FRONT', after: 'knight', xp: 1050, line: 'The others find their way by it.' },
      { id: 'six-door', nm: 'THE OTHER DOOR', after: 'master', xp: 2600, line: 'There is always one nobody watches.' },
      { id: 'six-name', nm: 'A NAME ON NO LIST', after: 'master', xp: 3800, line: 'The Empire has heard of somebody. It has not heard enough.' },
    ],
  },
  mando: {
    name: 'THE CLAN', unit: 'CLAN STANDING',
    ranks: [
      { id: 'foundling', nm: 'FOUNDLING', line: 'Taken in by the covert. The Way starts here.' },
      { id: 'verd', nm: 'VERD', xp: 100, line: 'A warrior of the clan. Clear your first chapter.' },
      { id: 'alor', nm: 'ALOR', xp: 1500, trials: true, line: 'Beat the clan\'s three champions and lead them.' },
      { id: 'mandalor', nm: 'MAND\'ALOR', xp: 5000, won: true, line: 'The clans follow you. Beat the campaign, then keep going.',
        gives: [['LEGENDARY SIGNET', 'MAND\'ALOR\'S SIGIL'], ['NEW LOOK', 'MAND\'ALOR ARMOUR'], ['YOUR CREST', 'GROWS FROM HERE']] },
    ],
    steps: [
      { id: 'beroya', nm: 'BEROYA', after: 'verd', xp: 450, line: 'Beroya: the covert\'s hunter. What they need, you bring home.' },
      { id: 'ruusalor', nm: 'RUUS\'ALOR', after: 'verd', xp: 800, line: 'Ruus\'alor: sergeant. Where you go, a squad goes.' },
      { id: 'alorad', nm: 'ALOR\'AD', after: 'verd', xp: 1150, line: 'Alor\'ad: captain. They wait for your word before they jump.' },
      { id: 'alverde', nm: 'AL\'VERDE', after: 'alor', xp: 2100, line: 'Al\'verde: commander. Other clans have started to listen.' },
      { id: 'cabur', nm: 'CABUR', after: 'alor', xp: 2800, line: 'Cabur: guardian. What stands behind you stays standing.' },
      { id: 'rally', nm: 'RALLY MASTER', after: 'alor', xp: 3500, line: 'When your banner goes up, the clans come to it.' },
      { id: 'heir', nm: 'HEIR TO MANDALORE', after: 'alor', xp: 4250, line: 'One helmet left above yours, and it is empty.' },
    ],
  },
  trooper: {
    name: 'THE GRAND ARMY', unit: 'SERVICE XP',
    ranks: [
      { id: 'trooper', nm: 'TROOPER', line: 'Fresh off Kamino. Every clone starts here.' },
      { id: 'sergeant', nm: 'SERGEANT', chapter: 'siege', line: 'Earned holding the Vorran yards.' },
      { id: 'lieutenant', nm: 'LIEUTENANT', chapter: 'refuge', line: 'Earned getting everyone off a dead ship.' },
      { id: 'captain', nm: 'CAPTAIN', chapter: 'trial-first', line: 'The Captain\'s own commission.' },
      { id: 'commander', nm: 'COMMANDER', chapter: 'trial-knight', line: 'General Kast\'s commission, on Hoth.' },
      { id: 'arc', nm: 'ARC COMMANDER', chapter: 'chase', line: 'Asked what you wanted to be, for once, at the head of a canyon on Kesh.' },
      { id: 'marshal', nm: 'MARSHAL COMMANDER', xp: 5000, won: true, line: 'Command of what is left of the legion. Beat the campaign, then keep going.',
        gives: [['LEGENDARY PAINT', 'MARSHAL GOLD'], ['LEGENDARY MARKINGS', 'MARSHAL\'S CHEVRONS'], ['YOUR CREST', 'GROWS FROM HERE']] },
    ],
    // (his story hands him five ranks on the way, so his steps are the long climb after the last of them)
    steps: [
      { id: 'battalion', nm: 'BATTALION COMMANDER', after: 'arc', xp: 2100, line: 'Four companies. Five hundred and seventy-six brothers.' },
      { id: 'regiment', nm: 'REGIMENT COMMANDER', after: 'arc', xp: 2800, line: 'Four battalions, and you still know most of the names.' },
      { id: 'legion', nm: 'LEGION COMMANDER', after: 'arc', xp: 3500, line: 'Nine thousand brothers, with your colour on their plates.' },
      { id: 'senior', nm: 'SENIOR COMMANDER', after: 'arc', xp: 4250, line: 'Generals ask you what you would do, and then they do it.' },
    ],
  },
};
// each ladder whole, in the order it is climbed: a rank (its place in `ranks` is `at`), then the steps that stand after it
export const LADDERS = Object.fromEntries(Object.entries(TRACKS).map(([h, T]) => [h, T.ranks.flatMap((R, at) =>
  [{ ...R, at }, ...T.steps.filter(s => s.after === R.id).sort((a, b) => a.xp - b.xp).map(s => ({ ...s, at, step: true }))])]));
// THE CREST, past the top rank: rank XP to a level (data/crest.js draws it)
export const CREST = { step: 500 };
// THE PRIZE LIST, counted: one more each time parts are added to a bench that a hero may already have earned. A profile on an
// older number is handed those quietly the next time it loads (game/profile.js profileOf), not on its next win's results
export const PRIZE_SET = 3;

/* ---- THE FORCE TREE: three branches over the run's three tiers ---- */
export const BRANCHES = [
  { id: 'control', nm: 'CONTROL', line: 'Force' },
  { id: 'sense', nm: 'SENSE', line: 'Defense' },
  { id: 'combat', nm: 'COMBAT', line: 'Blade' },
];
// the run's own skill cards (data/skills.js SKILLS), on the branch they belong to
export const BRANCH = {
  flow: 'control', rip: 'control', ascend: 'control',
  swift: 'sense', focus: 'sense', bulw: 'sense',
  vit: 'combat', edge: 'combat', endure: 'combat', jugg: 'combat', vamp: 'combat', storm: 'combat', unstop: 'combat',
};
// EVERY HERO'S TREE (ui/profile-ui.js treeCol): each card the run can train, on a branch, by tier. The same tree is the
// Profile's between runs (what's open, what's locked and why) and the upgrade page at a chapter's close (spend Training
// points on it). The light and dark cards (data/alignment.js) are their own branch, THE PATH, at the tree's far side.
// At most three cards share a branch's tier, so the tree reads on a phone.
export const TREES = {
  jedi: { nm: 'FORCE TREE', branches: BRANCHES, of: BRANCH },
  mando: { nm: 'CLAN TREE', branches: [
    { id: 'armor', nm: 'ARMOR', line: 'Defense' },
    { id: 'arsenal', nm: 'ARSENAL', line: 'Weapons' },
    { id: 'jet', nm: 'JETPACK', before: 'MOBILITY', line: 'Speed & gadgets' },   // (before: its name until he has one, game/not-yet.js)
  ], of: {
    plating: 'armor', grit: 'armor', gam: 'armor', creed: 'armor', super: 'armor', theway: 'armor',
    trigger: 'arsenal', optics: 'arsenal', rangefinder: 'arsenal', ord: 'arsenal', incend: 'arsenal', arsenal: 'arsenal',
    thrust: 'jet', fleet: 'jet', tribe: 'jet', marshal: 'jet',
  } },
  trooper: { nm: 'GAR TREE', branches: [
    { id: 'armor', nm: 'ARMOR', line: 'Defense' },
    { id: 'fire', nm: 'FIREPOWER', line: 'Weapons' },
    { id: 'squad', nm: 'SQUAD', line: 'Your squad' },
  ], of: {
    tplate: 'armor', cardio: 'armor', drill: 'armor', cool: 'armor', arcvet: 'armor',
    marks: 'fire', demo: 'fire', discipline: 'fire', vent: 'fire', firepower: 'fire', doctrine: 'fire',
    lead: 'squad', tactics: 'squad', brothers: 'squad',
  } },
};
// a card's branch on its hero's tree ('path' for a light or dark card)
export const branchOf = (hero, s) => s.align ? 'path' : s.branch || (TREES[hero] || TREES.jedi).of[s.id] || null;
// each one is a card in the run's own shape (data/skills.js), with `prof` (its tree id) and `branch`. Budgets match the
// run's cards of the same tier (one point each): a sidegrade that leans another way, never a bigger number.
export const JEDI_TREE = [
  // ---- CONTROL ----
  { id: 'still', prof: 'still', branch: 'control', ico: '✦', nm: 'STILL WATERS', tier: 1, max: 3, ds: '+12% Force regen · +10% stamina regen',
    fl: 'A calm pool holds the deepest reflection.', apply(){ player.up.forceRegen *= 1.12; player.up.stamRegen *= 1.1; } },
  { id: 'reach', prof: 'reach', branch: 'control', ico: '⟳', nm: 'FORCE REACH', tier: 2, max: 2, ds: 'Force powers cost 8% less',
    fl: 'Ask less of the Force, and it gives more.', apply(){ player.up.abilityCostMul *= 0.92; } },
  { id: 'oneness', prof: 'oneness', branch: 'control', ico: '✺', nm: 'ONE WITH THE FORCE', tier: 3, max: 1, ds: '+40% Force regen · Force powers cost 15% less',
    fl: 'There is no you and the Force. There is only the Force.', apply(){ player.up.forceRegen *= 1.4; player.up.abilityCostMul *= 0.85; } },
  // ---- SENSE ----
  { id: 'foresight', prof: 'foresight', branch: 'sense', ico: '◈', nm: 'FORESIGHT', tier: 1, max: 2, ds: '+0.03s parry window · −10% dash cooldown',
    fl: 'See the blow before the arm that throws it.', apply(){ player.up.parry += 0.03; player.up.dashCdMult *= 0.9; } },
  { id: 'prescience', prof: 'prescience', branch: 'sense', ico: '❂', nm: 'PRESCIENCE', tier: 3, max: 1, ds: '+0.06s parry window · +25% stamina regen · −20% dash cooldown',
    fl: 'The fight has already happened. You are only remembering it.', apply(){ player.up.parry += 0.06; player.up.stamRegen *= 1.25; player.up.dashCdMult *= 0.8; } },
  // ---- COMBAT ----
  { id: 'flurry', prof: 'flurry', branch: 'combat', ico: '⚔', nm: 'FLURRY', tier: 2, max: 2, ds: '+10% attack speed',
    // (tempo where JUGGERNAUT, its tier's other blade card, has weight: +10% a rank each. It also gave +5% damage, which
    // made it the tier's best damage card outright, a ranked hero's run stronger than a fresh one's)
    fl: 'Three cuts where they braced for one.', apply(){ player.up.atkSpeed *= 1.1; } },
];

// the Mando's and the trooper's lighter track: each rank opens one more card on the run's upgrade page
export const RANK_SKILLS = {
  mando: [
    { id: 'rangefinder', rank: 'verd', ico: '⌖', nm: 'RANGEFINDER', tier: 1, max: 2, ds: '+8% blaster damage · +6% move speed',
      fl: 'Know the distance before you close it.', apply(){ player.up.dmg *= 1.08; player.up.move *= 1.06; } },
    { id: 'tribe', rank: 'alor', ico: '⛊', nm: 'THE TRIBE PROVIDES', tier: 2, max: 2, ds: 'Gadgets cost 10% less · jetpack burns 10% less fuel',
      fl: 'What the clan forges, the clan shares.', apply(){ player.up.abilityCostMul *= 0.9; player.up.fuelEff = (player.up.fuelEff || 1) * 0.9; } },
    { id: 'theway', rank: 'mandalor', ico: '❂', nm: 'THIS IS THE WAY', tier: 3, max: 1, ds: 'Take 10% less damage · +15% weapon damage · +6% move speed',
      fl: 'This is the Way.', apply(){ player.up.dr = 1 - (1 - (player.up.dr || 0)) * 0.9; player.up.dmg *= 1.15; player.up.move *= 1.06; } },
  ],
  trooper: [
    { id: 'discipline', rank: 'captain', ico: '⁌', nm: 'FIRE DISCIPLINE', tier: 1, max: 2, ds: '−15% heat per shot · +5% blaster damage',
      fl: 'Three-round bursts. Every round counts.', apply(){ player.up.heatMul = (player.up.heatMul || 1) * 0.85; player.up.dmg *= 1.05; } },
    { id: 'tactics', rank: 'commander', ico: '⛨', nm: 'SQUAD TACTICS', tier: 2, max: 2, ds: 'Your squad hits 15% harder · you take 5% less',
      fl: 'Flank, suppress, push. They know the drill.', apply(){ player.up.squadDmg = (player.up.squadDmg || 1) * 1.15; player.up.dr = 1 - (1 - (player.up.dr || 0)) * 0.95; } },
    { id: 'doctrine', rank: 'arc', ico: '✸', nm: 'ARC DOCTRINE', tier: 3, max: 1, ds: '+20% ability energy regen · +25% grenade and charge damage · take 8% less',
      fl: 'Advanced Recon Commando. Every word of it.', apply(){ player.up.forceRegen *= 1.2; player.up.ordnance = (player.up.ordnance || 1) * 1.25; player.up.dr = 1 - (1 - (player.up.dr || 0)) * 0.92; } },
  ],
};

// how each rank-up reads on its card at a chapter's close (kicker, then the lines)
export const RANK_CARD = {
  six: { kicker: 'VEXIS HAS NOTICED', lines: {
    knight: ['He has stopped correcting your feet.'],
    'six-lamp': ['The little ones wait for your step in the long room before they sleep.'],
    'six-blade': ['They walk where your blade walks. You know what that is like.'],
    master: ['There are things he cannot be seen to do. Now there is you.'],
    'six-door': ['Every wall has an older way through it, and you are getting good at finding them.'],
    'six-name': ['Somebody in the Empire has written down that you exist. They got everything else wrong.'],
  } },
  jedi: { kicker: 'RAISED IN THE ORDER', lines: {
    knight: ['Vael has stopped calling you his student. You are a Knight of the Order.'],
    wayfarer: ['Nobody plots your course for you now. The Order had a word for a Knight who lived on the road: Wayfarer.'],
    watchman: ['The Order used to post one Jedi to a cluster of worlds, alone, for years. Those worlds have a Watchman again.'],
    shadow: ['Some Jedi were sent after the things the Council would not say aloud. They were never listed. They were called Shadows.'],
    lorekeeper: ['The archives are ash. What you found on the way here is most of what is left of them, and you are its Lorekeeper.'],
    battlemaster: ['There is nobody left who can teach you the saber. The Order gives that Jedi a title, and a room full of students: Battlemaster.'],
    councillor: ['The Council sat twelve. One chair is taken again.'],
    ordermaster: ['The Council talks for hours. Then it goes quiet, and every head turns to you. Master of the Order.'],
    master: ['Three masters have tested you, and three have stepped aside. The Council would have named you Master. There is no Council, so Vael does.'],
    grandmaster: ['What is left of the Order looks to you now. Grand Master.'] } },
  mando: { kicker: 'THE CLAN STANDS WITH YOU', lines: {
    verd: ['The Armorer marks your plates. You are verd now: a warrior of the clan.'],
    beroya: ['The covert eats because somebody goes out and hunts. That is you now: beroya.'],
    ruusalor: ['Four of the young ones have started copying how you stand. The clan makes it official. Ruus\'alor: sergeant.'],
    alorad: ['Nobody jumps until you nod. Alor\'ad: captain.'],
    alverde: ['Two clans that have not spoken in a generation both sent warriors, and asked who commands. Al\'verde: you do.'],
    cabur: ['Foundlings sleep behind you, and nothing has got past yet. Cabur: guardian.'],
    rally: ['Every clan knows a banner it will come to. The Armorer has made yours. Rally Master.'],
    heir: ['The old songs name who comes next. The clans have started singing yours. Heir to Mandalore.'],
    alor: ['Kael, Skye and Brakka have each faced you, and each of them follows you now. Alor: you lead the clan.'],
    mandalor: ['Every clan on the road to Exegol knows your helmet. Mand\'alor.'] } },
  trooper: { kicker: 'SERVICE RECORD', lines: {
    battalion: ['Four companies fall in when you walk past. Five hundred and seventy-six brothers. Battalion Commander.'],
    regiment: ['Two thousand brothers, one cloak, and a chair in the briefing room you never use. Regiment Commander.'],
    legion: ['They have started painting their plates to match yours. Legion Commander.'],
    senior: ['The generals ask what you would do, and then they do it. Senior Commander.'],
    marshal: ['What is left of the legion answers to you. Marshal Commander.'] } },
};
