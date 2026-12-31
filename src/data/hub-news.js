// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NEWS AT HOME: the first hour's other half. The welcome (data/hub-welcome.js) shows a new hero three stops and no more;
// everything else in the hub is taught the first time it matters. Coming home from a run with something newly yours (your
// ship can reach Jedha, a rank, a part for your bench, the sparring hall, an apprentice waiting…), it joins the questline
// top right (ui/questline.js), and a beacon walks you to the station for it. A few at a time (NEWS_TUNE.most), the most useful
// first; each stays until you've been, and the rest wait for room. game/hub-news.js decides what is new, game/hub-quests.js
// keeps the list, game/hub-welcome.js walks you there.
//
// Each piece: id (what it's remembered by, per hero, per save file), act (the station it leads to: the first station in
// the hub with one of these acts, wings in the map's order; or `out`: the hub's way out on foot), task (the step as each hub's questline lists it: short, a verb
// first), and what each hub's guide says (the same voices as the welcome's). What makes it "new" lives in game/hub-news.js
// NEW, under the same id. Edit freely.

export const NEWS = [
  { id: 'zone', act: ['shuttle', 'ship'],
    task: { temple: 'See where your ship can take you', kamino: 'See where your ship can take you', academy: 'See where the Wick can take you', covert: 'See where your ship can take you' },
    say: {
      temple: 'The old city of Jedha is open to you now. Your ship on the landing platform flies there, and its galaxy map is where your party gathers.',
      kamino: 'Jedha\'s open, brother. The Kestrel on the hangar deck will take you, and its galaxy map is where the squad gathers.',
      academy: 'Jedha is open again, to anybody who does not say where they came from. The Wick will take you.',
      covert: 'The old city of Jedha is open to you. The Cinderwake will take you there, with whoever hunts beside you.',
    } },
  { id: 'apprentice', act: ['apprentice'],
    task: { temple: 'Meet Tavi in the training wing', kamino: 'Name your second at the firing range', covert: 'Meet Rin in the sparring pit' },
    say: {
      temple: 'Tavi is in the training wing, asking for you. A Knight may take a Padawan. Take Tavi on, and they will fight beside you.',
      kamino: 'You\'ve made Sergeant, brother, so you can name a second. The squad\'s at the firing range: pick who leads when you go down.',
      covert: 'Rin, one of the ten, waits for you in the sparring pit. Take the foundling in, and they will hunt beside you.',
    } },
  { id: 'yard', act: [], out: true,
    task: { temple: 'Visit the clones at the foot of the stair' },
    say: { temple: 'The clones who came with you have made camp in the valley. Go out by the great door of the hall and down the long stair. They will not come in until they are asked.' } },
  { id: 'gate', act: ['council'],
    task: { temple: 'Ask the council about the Sith gate', kamino: 'Read the new op on the holotable', covert: 'Read the new job on the war table' },
    say: {
      temple: 'The council has word of the Sith gate. Act IV waits at the council table, for any heroes who will go together.',
      kamino: 'New op on the holotable: the Sith gate. Act IV, for any heroes who\'ll come.',
      covert: 'There is a job on the war table like no other: the Sith gate. Act IV, for any who will hunt it.',
    } },
  { id: 'sandbox', act: ['sparring'],
    task: { temple: 'Look in on the sparring hall', kamino: 'Look in on the combat sim', academy: 'Look in on the worn ring', covert: 'Look in on the sparring pit' },
    say: {
      temple: 'The sparring hall is open to you now: call in any foe you have faced and practise against it.',
      kamino: 'The combat sim on the firing range is cleared for you. Load any fight you\'ve been in and run it again.',
      academy: 'The ring is yours. Call up anything you have fought, and find out what you did wrong.',
      covert: 'The sparring pit is yours now. Call up anything you have fought and learn it.',
    } },
  { id: 'survival', act: ['proving'],
    task: { temple: 'See the proving ground', kamino: 'See the killhouse', academy: 'See the long night', covert: 'See the gauntlet' },
    say: {
      temple: 'The proving ground is open. See how long you can hold it.',
      kamino: 'The killhouse is open. Endless waves, one score. Let\'s see how long you last.',
      academy: 'There is a gate on the practice floor with nothing behind it. Stand in front of it, and see how long you can hold on.',
      covert: 'The gauntlet is open to you. Endless waves: see how long you stand.',
    } },
  { id: 'master', act: ['training'],
    task: { temple: 'Find the master in the training grounds', kamino: 'Find your squadmate at the shooting lanes', covert: 'Find your clanmate at the target range' },
    say: {
      temple: 'One of the masters is in the training grounds, asking for you. They have another way to use a power you already know.',
      kamino: 'One of the squad is down at the shooting lanes, brother. Says you\'re using your kit wrong, and wants to show you.',
      covert: 'One of the clan is at the target range, asking for you. They would show you another way to use your gear.',
    } },
  { id: 'rank', act: ['profile'],
    task: { temple: 'Read your holocron', kamino: 'Read your service record', academy: 'Look in the black glass', covert: 'Look over your signet' },
    say: {
      temple: 'You have grown. Your holocron in the archives keeps your rank, and what each new one opens for you.',
      kamino: 'Promotion came through, brother. Your service record in the cloning halls shows what the new rank gets you.',
      academy: 'You have grown. Look in the black glass in my study, and tell me who is in it.',
      covert: 'Your name grows. Your signet in the trophy vault shows what it has earned you.',
    } },
  { id: 'part', act: ['forge'],
    task: { temple: 'Take your new part to the saber forge', kamino: 'Fit your new gear at the armour stand', covert: 'Take your find to the anvil' },
    say: {
      temple: 'You have earned a new part for your blade. Build it in at the saber forge, down past the training wing.',
      kamino: 'New gear came through the quartermaster for you. Fit it at the armour stand in the armory.',
      covert: 'You have brought back something worth forging. Come to my anvil.',
    } },
];

export const NEWS_TUNE = {
  delay: 3.2,   // seconds after arriving home before the questline comes up (the wing's name banner fades first)
  most: 3,      // steps on the list at once: the rest wait until there is room
  people: 2,    // and how many of them are somebody the story has brought home, or taken (data/home-folk.js)
};
