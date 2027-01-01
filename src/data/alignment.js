// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LIGHT AND DARK, as data (game/alignment.js keeps the meter, ui/profile-ui.js shows it). Edit the words and numbers freely.
//
// Each hero's profile (game/profile.js) holds one ALIGNMENT, from -100 (all the way to the dark) to +100 (all the way to
// the light), starting at 0. What moves it:
//   CHOICES   the story's choices (data/campaign-jedi.js JEDI_CHOICES, data/campaign-mando.js MANDO_CHOICES,
//             data/campaign-trooper.js TROOPER_CHOICES), each
//             time a run makes one, and the side missions' own choices (data/side-quests.js `choice`), the first time
//             only. In co-op each player's own pick moves their own meter; the host's pick decides the story.
//   MERCY     how you fight. A beaten duellist YIELDS (it throws its blade down and backs off), and so is any foe a
//             form has disarmed: tap F beside it to SPARE it (it leaves the fight, and counts as beaten), or strike it
//             down while it's helpless. Each visit to a fight moves the meter at most `cap` this way.
// Only real fights move it: training and the sandbox are practice (the same rule as rank XP).
//
// THE GUARDRAIL: light and dark are two STYLES, never two power levels. The two paths' cards (PATH_TREE: the Jedi's
// ALIGN_TREE, the Mando's and the trooper's below it) come in
// mirrored pairs with the same budget at every tier, and each is one more card on the run's upgrade page at the same
// one skill point (data/profile.js), so leaning either way opens breadth, never bigger numbers.

import { player } from '../state.js';

export const ALIGN = {
  max: 100,
  lean: 30,     // past this either way, you LEAN: the path's cards open, the cast notices, the eyes start to show it
  deep: 60,     // past this, you are DEEP in it: the look shows it fully
  crystal: 50,  // the path's own kyber crystal (data/saber-parts.js) is earned the first time you reach this
};

// what each story choice is worth, by choice id then answer (+ light, - dark)
export const CHOICE_WEIGHT = {
  ledger: { saved: 8, burned: -8 },       // carry out the children's only hope, or burn it so nobody can use it
  tarn: { spared: 8, struck: -25 },       // (a master who was only testing you, with nothing left in his hands)
  ilsa: { spared: 25, struck: -25 },
  vexis: { vael: 25, ended: -20 },
  chips: { stand: 6, keep: -6 },          // (the thirty-one clones who still have a chip: trust them with you, or keep them away from everybody)
  sera: { spared: 8, struck: -25 },
  general: { spared: 8, struck: -25 },   // (General Kast, at hers. `kast` is Act IV's, and another thing: data/quiet.js gate)
  hilt: { sera: 5, his: 5 },              // (a dead General's lightsaber: there is no wrong hand to put it in)
  marshal: { home: 20, ended: -15 },      // (the trooper's last)
  halcyon: { warned: 12, left: -12 },     // (the trooper's: warn the rest of the batch off the Halcyon's list, or save only your own)
  vorn: { took: 15, left: -15 },          // (the trooper's: the chipped captain at the foundry)
  daybook: { burned: 8, took: -8 },       // (CROSSED OUT: four more names with a line through them. Let go is +, hold on is -)
  tove: { run: 8, back: -8 },            // (CROSSED OUT: the student who ran)
  clerk: { left: 8, dragged: -8 },        // (CROSSED OUT: the clerk who asked to be left at his desk)
  bex: { carried: 8, taught: -8 },        // (CROSSED OUT: the child who stopped on the stone)
  chair: { broke: 15, sat: -15 },         // (CROSSED OUT, the last: the chair in the Citadel)
  blade: { white: 10, red: -10 },         // (CROSSED OUT, on the Jedi's side: the red blade)
  gate: { sealed: 20, kept: -20 },        // (Act IV's: seal the Sith gate, or keep it open)
  ossik: { trusted: 8, marked: -8 },      // (the Mando's: what you tell the broker who sold the covert)
  smiths: { freed: 20, buried: -20 },     // (the Mando's: the meltworks' chained smiths)
  magistrate: { judged: 25, ended: -20 }, // (the Mando's last: the Iron Magistrate on his knees)
};
// a side mission's choice: its `light` answer and its `dark` answer
export const SIDE_WEIGHT = 12;

export const MERCY = {
  spare: 3, strike: -3,   // per foe
  cap: 15,                // the most one visit to a fight moves the meter, either way
  reach: 3.2,             // m: how close to stand to spare one
  yieldAt: 0.2,           // a duellist yields when a blow leaves it under this share of its health (once)
  yieldTime: 6,           // s it stays on its knees, unarmed, before it calls its blade back and fights on
  bow: 1.3,               // s a spared foe takes to bow out of the fight
};

// how the meter reads on each hero's profile: the ends' names, and a line for where you stand
export const ALIGN_WORDS = {
  jedi: { title: 'THE FORCE', light: 'LIGHT', dark: 'DARK', line: {
    deepLight: 'The light is in everything you do. The temple feels calmer when you walk in.',
    light: 'You lean to the light. Mercy comes easily to you.',
    mid: 'Balanced on the edge. Every choice from here pulls one way or the other.',
    dark: 'You lean to the dark. It is quick, and it answers when you call.',
    deepDark: 'The dark side is in your eyes now. Everyone can see it.' } },
  // CROSSED OUT: neither end of it is good or evil, and nobody says so (state.js sixRun)
  six: { title: 'THE FORCE', light: 'LET GO', dark: 'HOLD ON', line: {
    deepLight: 'You have learned to open your hand. Some of what was in it is gone.',
    light: 'You lean to letting go.',
    mid: 'You hold on to some things, and let go of others.',
    dark: 'You lean to holding on.',
    deepDark: 'Nothing you have taken hold of has ever got away. Some of it wanted to.' } },
  mando: { title: 'THE CREED', light: 'HONOUR', dark: 'RUTHLESS', line: {
    deepLight: 'Every clan on the road tells the same story: you keep your word, and you spare those who yield.',
    light: 'You fight with honour. The covert notices.',
    mid: 'The Way says nothing about mercy. So far, neither do you.',
    dark: 'You finish what you start, and you leave nobody behind to come after you.',
    deepDark: 'Even the hunters are scared of you now.' } },
  trooper: { title: 'THE SQUAD', light: 'MERCY', dark: 'RUTHLESS', line: {
    deepLight: 'You take prisoners, you bring people home, and the squad would follow you anywhere for it.',
    light: 'You are not the soldier they made you to be. The squad is glad.',
    mid: 'Orders or conscience? You have not decided yet.',
    dark: 'Clean, fast, no prisoners. The way Kamino taught you.',
    deepDark: 'The squad has stopped asking what you will do. They already know.' } },
};

/* THE TWO PATHS — the Jedi's light and dark cards, in mirrored pairs (same tier, same budget, a different way to fight).
   A card is open while you LEAN its way and hold its tier's rank (FOUNDATION for Padawan, DISCIPLINE for Knight,
   CAPSTONE for Master, as the Force Tree's own). Swing the other way and it closes again, and the other side's opens. In a
   run it is a card on the tree's PATH branch like any other, for the usual one Training point.
   `costOf` cuts one Force power's cost (player/jedi/force.js); the cost floor still holds every power to half its base. */
const cut = (ids, k) => { player.up.costOf = { ...(player.up.costOf || {}) }; for (const id of ids) player.up.costOf[id] = (player.up.costOf[id] || 1) * k; };
export const LIGHT_POWERS = ['barrier', 'mend', 'repulse'];
export const DARK_POWERS = ['pull', 'grasp', 'judge', 'dread', 'drain', 'lightning'];
export const ALIGN_TREE = [
  // ---- FOUNDATION: Force from defence, or from the kill ----
  { id: 'serene', align: 'light', branch: 'light', ico: '✧', nm: 'SERENE GUARD', tier: 1, max: 2, ds: 'Each parry gives you 5 Force · Stamina comes back 10% faster',
    fl: 'Peace is a shield. It is also a well.', apply(){ player.up.parryForce += 5; player.up.stamRegen *= 1.1; } },
  { id: 'fear', align: 'dark', branch: 'dark', ico: '✹', nm: 'FEED ON FEAR', tier: 1, max: 2, ds: 'Each kill gives you 5 Force · Stamina comes back 10% faster',
    fl: 'Their fear is power. Drink it.', apply(){ player.up.killForce = (player.up.killForce || 0) + 5; player.up.stamRegen *= 1.1; } },
  // ---- DISCIPLINE: the path's own powers come cheaper ----
  { id: 'shelter', align: 'light', branch: 'light', ico: '⛨', nm: 'SHELTER', tier: 2, max: 2, ds: 'Barrier, Mend and Repulse cost 15% less Force · You take 5% less damage',
    fl: 'Stand between them and harm. That is all a Jedi is.', apply(){ cut(LIGHT_POWERS, 0.85); player.up.dr = 1 - (1 - (player.up.dr || 0)) * 0.95; } },
  { id: 'wrath', align: 'dark', branch: 'dark', ico: '⚡', nm: 'WRATH', tier: 2, max: 2, ds: 'Pull, the Grip and Judgement cost 15% less Force · Your saber hits 5% harder',
    fl: 'Let the anger in. Then let it out, all at once.', apply(){ cut(DARK_POWERS, 0.85); player.up.dmg *= 1.05; } },
  // ---- CAPSTONE: mended by the parry, or by the kill ----
  { id: 'endures', align: 'light', branch: 'light', ico: '☀', nm: 'THE LIGHT ENDURES', tier: 3, max: 1, ds: 'Each parry heals you 4 · Force comes back 20% faster',
    fl: 'You cannot cut down what will not stop standing.', apply(){ player.up.parryHeal = (player.up.parryHeal || 0) + 4; player.up.forceRegen *= 1.2; } },
  { id: 'unlimited', align: 'dark', branch: 'dark', ico: '☄', nm: 'UNLIMITED POWER', tier: 3, max: 1, ds: 'Each kill heals you 4 · Force comes back 20% faster',
    fl: 'Every one who falls makes you more.', apply(){ player.up.killHeal = (player.up.killHeal || 0) + 4; player.up.forceRegen *= 1.2; } },
];
export const ALIGN_PATHS = [
  { id: 'light', nm: 'THE LIGHT', line: 'Defensive. Parries give you Force and healing, and your protecting powers cost less.' },
  { id: 'dark', nm: 'THE DARK', line: 'Aggressive. Kills give you Force and healing, and your attacking powers cost less.' },
];

/* THE GUNNERS' PATHS — the same guardrail for the Mandalorian (HONOUR / RUTHLESS) and the ARC trooper (MERCY /
   RUTHLESS): mirrored pairs, one budget per tier, open while you lean that way and hold the tier's rank (ALIGN_RANK).
   game/creed.js runs what a card adds that the stats don't (a blow turned aside, a kill, a pinned foe). */
export const ALIGN_RANK = {
  jedi: { 1: 'padawan', 2: 'knight', 3: 'master' },
  mando: { 1: 'foundling', 2: 'verd', 3: 'alor' },
  trooper: { 1: 'trooper', 2: 'sergeant', 3: 'commander' },
};
// the tuning game/creed.js reads
export const CREED = {
  guardGap: 1,      // s: a blow turned aside pays a light card at most once in this long (a brace soaks every bolt; the cards say 'once a second')
  wounded: 0.5,     // NO QUARTER: a foe under this share of its health
  terror: 6,        // TERROR: m round a kill that every foe is pinned in
};
const dr = (k) => { player.up.dr = 1 - (1 - (player.up.dr || 0)) * k; };
export const MANDO_ALIGN_TREE = [
  // ---- FOUNDATION: power from the guard, or from the kill ----
  { id: 'oath', hero: 'mando', align: 'light', ico: '⛨', nm: 'THE OATH', tier: 1, max: 2, ds: 'Each block, deflect or catch gives you 5 gadget power (once a second at most) · Stamina comes back 10% faster',
    fl: 'A Mandalorian\'s word is armour too.', apply(){ player.up.guardForce = (player.up.guardForce || 0) + 5; player.up.stamRegen *= 1.1; } },
  { id: 'looseends', hero: 'mando', align: 'dark', ico: '✹', nm: 'NO LOOSE ENDS', tier: 1, max: 2, ds: 'Each kill gives you 5 gadget power · Stamina comes back 10% faster',
    fl: 'Nobody left to come after you.', apply(){ player.up.killForce = (player.up.killForce || 0) + 5; player.up.stamRegen *= 1.1; } },
  // ---- DISCIPLINE: the gadgets come cheaper ----
  { id: 'clanshield', hero: 'mando', align: 'light', ico: '⛊', nm: 'SHIELD OF THE CLAN', tier: 2, max: 2, ds: 'Gadgets cost 10% less · You take 6% less damage',
    fl: 'Stand in front of the foundlings. That is the whole job.', apply(){ player.up.abilityCostMul *= 0.9; dr(0.94); } },
  { id: 'noquarter', hero: 'mando', align: 'dark', ico: '⚡', nm: 'NO QUARTER', tier: 2, max: 2, ds: 'Gadgets cost 10% less · Your shots hit 12% harder on enemies below half health',
    fl: 'Wounded is not finished.', apply(){ player.up.abilityCostMul *= 0.9; player.up.woundedDmg = (player.up.woundedDmg || 1) * 1.12; } },
  // ---- CAPSTONE: mended by the guard, or by the kill ----
  { id: 'beskarholds', hero: 'mando', align: 'light', ico: '☀', nm: 'THE BESKAR HOLDS', tier: 3, max: 1, ds: 'Each block, deflect or catch heals you 4 (once a second at most) · Gadget power comes back 20% faster',
    fl: 'They broke their blades on you. You are still here.', apply(){ player.up.guardHeal = (player.up.guardHeal || 0) + 4; player.up.forceRegen *= 1.2; } },
  { id: 'trophy', hero: 'mando', align: 'dark', ico: '☄', nm: 'TROPHY HUNTER', tier: 3, max: 1, ds: 'Each kill heals you 4 · Gadget power comes back 20% faster',
    fl: 'Every helmet on the wall made you harder to kill.', apply(){ player.up.killHeal = (player.up.killHeal || 0) + 4; player.up.forceRegen *= 1.2; } },
];
export const TROOPER_ALIGN_TREE = [
  // ---- FOUNDATION: bring them back faster, or make the kills pay ----
  { id: 'leftbehind', hero: 'trooper', align: 'light', ico: '✚', nm: 'NOBODY LEFT BEHIND', tier: 1, max: 2, ds: 'You revive squadmates 25% faster · Stamina comes back 10% faster',
    fl: 'Grab his collar and drag. Talk later.', apply(){ player.up.reviveMul = (player.up.reviveMul || 1) * 0.75; player.up.stamRegen *= 1.1; } },
  { id: 'confirmed', hero: 'trooper', align: 'dark', ico: '✹', nm: 'KILL CONFIRMED', tier: 1, max: 2, ds: 'Killing a pinned enemy gives you 4 extra command points · Stamina comes back 10% faster',
    fl: 'Pin them. Then finish them.', apply(){ player.up.pinKillCp = (player.up.pinKillCp || 0) + 4; player.up.stamRegen *= 1.1; } },
  // ---- DISCIPLINE: a tougher squad, or a harder one ----
  { id: 'shieldline', hero: 'trooper', align: 'light', ico: '⛨', nm: 'SHIELD THE LINE', tier: 2, max: 2, ds: 'Your squad takes 12% less damage · You take 5% less damage',
    fl: 'Every brother on the line goes home.', apply(){ player.up.squadDr = (player.up.squadDr || 1) * 0.88; dr(0.95); } },
  { id: 'noprisoners', hero: 'trooper', align: 'dark', ico: '⚡', nm: 'NO PRISONERS', tier: 2, max: 2, ds: 'Your squad hits 10% harder · Your shots hit 10% harder on pinned enemies',
    fl: 'Heads down means heads still.', apply(){ player.up.squadDmg = (player.up.squadDmg || 1) * 1.1; player.up.pinnedDmg = (player.up.pinnedDmg || 1) * 1.1; } },
  // ---- CAPSTONE: kept up by the squad, or by fear ----
  { id: 'keeper', hero: 'trooper', align: 'light', ico: '☀', nm: 'BROTHER\'S KEEPER', tier: 3, max: 1, ds: 'Each kill your squad makes heals you 3 · Ability energy comes back 20% faster',
    fl: 'You watch their backs. They watch yours.', apply(){ player.up.squadKillHeal = (player.up.squadKillHeal || 0) + 3; player.up.forceRegen *= 1.2; } },
  { id: 'terror', hero: 'trooper', align: 'dark', ico: '☄', nm: 'TERROR', tier: 3, max: 1, ds: 'Each kill pins every enemy within 6 m of it · Ability energy comes back 20% faster',
    fl: 'They saw what happened to him. Nobody else stands up.', apply(){ player.up.terror = 1; player.up.forceRegen *= 1.2; } },
];
// every hero's path cards, and how each path reads on the profile page
export const PATH_TREE = { jedi: ALIGN_TREE, mando: MANDO_ALIGN_TREE, trooper: TROOPER_ALIGN_TREE };
export const PATH_WORDS = {
  jedi: ALIGN_PATHS,
  mando: [
    { id: 'light', nm: 'HONOUR', line: 'Defensive. Blocking gives you gadget power and healing, and you take less damage.' },
    { id: 'dark', nm: 'RUTHLESS', line: 'Aggressive. Kills give you gadget power and healing, and you finish off hurt enemies faster.' } ],
  trooper: [
    { id: 'light', nm: 'MERCY', line: 'Protect the squad. Faster revives, a tougher squad, and their kills heal you.' },
    { id: 'dark', nm: 'RUTHLESS', line: 'Pin, then finish. Killing pinned enemies gives command points, and your kills pin the ones nearby.' } ],
};

// what the people around you say once you lean (game/talk.js lays these over data/talk.js, by name then `light` / `dark`)
export const ALIGN_TALK = {
  'MASTER VAEL': {
    light: ['You let that one go. I saw. Do not let anyone tell you it was weakness.', 'You fight like someone who wants to come home afterwards. Good.'],
    dark: ['You are quicker than you were. I do not like what is making you quicker.', 'I have seen that look before. On Vexis, the year before he left.'] },
  'GENERAL KAST': {
    light: ['My clones trust you. That is not something I can order them to do.'],
    dark: ['You get results. I just hope you can still tell the difference between them and us.'] },
  'TARN ODO': {
    light: ['The younglings ask about you. You are the Jedi in the stories now.'],
    dark: ['The younglings go quiet when you walk past. I tell them you are tired.'] },
  'ILSA VENN': {
    light: ['You still believe in all of it. I almost envy you.'],
    dark: ['Careful. I know where that road goes. I walked it.'] },
  'THE MANDALORIAN': {
    light: ['You Jedi are softer than the stories. I have decided I like it.'],
    dark: ['You fight like a hunter, not a Jedi. I will keep my eye on you.'] },
  youngling: {
    light: ['Master says you spare people. Can you teach me to do that?'],
    dark: ['Your eyes look funny. Are you sick?'] },
  archivist: {
    light: ['The records will say you were kind. I am writing them.'],
    dark: ['I have read about Jedi like you. The stories do not end well.'] },
  'THE ARMORER': {
    light: ['You let them yield. There is honour in that, and the clan remembers honour.'],
    dark: ['You leave nobody standing. The Way does not forbid it. It does not ask it either.'] },
  'THE CAPTAIN': {
    light: ['You bring them in alive. That is the difference between us and the ones who made us.'],
    dark: ['No prisoners again. I am not saying you are wrong. I am saying I am counting.'] },
  'SGT. VANT': {
    light: ['You could have dropped him. You didn\'t. That\'s why we follow you.'],
    dark: ['Remind me never to surrender to you.'] },
  BRISK: {
    light: ['You let that one walk! I\'d have... no, I wouldn\'t. Nice.'],
    dark: ['Okay, I\'m not saying anything. I\'m saying nothing. Very loudly.'] },
  KORA: {
    light: ['The foundlings talk about the warrior who spares the beaten. They mean you.'],
    dark: ['The foundlings are scared of you. Mostly in a good way.'] },
};
