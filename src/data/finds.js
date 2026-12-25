// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EACH HERO FINDS: the maps hide two kinds of thing to take (data/secrets.js says where), and what stands there depends
// on who is looking. A Jedi hears a holocron and finds kyber under the rocks. The Mandalorian finds a cairn with lost beskar
// on it, and a lockbox somebody hid under the same rocks. The trooper finds a brother's grave, and the army's own supply
// caches. game/secrets.js places and runs them, world/find-props.js models them. Edit the words freely.
//
//   holocron  the first kind: a RECORD each, a page in the codex (HOLOCRONS in data/secrets.js, BESKAR and BROTHERS here),
//             read out as it's taken. `pays` is its rank XP (data/profile.js RANK_XP)
//   cave      the second kind: `inside` says what was in it, by how many this hero has opened (the first, the second …)
// A spot is saved under one id for every hero (`<layout>:holocron`), so a find made before the heroes had their own still counts.
//
// A leaf file: data only, no imports.

export const FINDS = {
  jedi: {
    holocron: { name: 'HOLOCRON', verb: 'TAKE THE HOLOCRON', found: 'HOLOCRON FOUND', pays: 'holocron', col: 0x7fd8ff, prop: 'holocron' },
    cave: { name: 'CRYSTAL CAVE', verb: 'HARVEST THE CRYSTAL', found: 'KYBER SHARD', pays: 'cave', col: 0xb88aff, prop: 'kyber', count: 'harvested' },
  },
  mando: {
    holocron: { name: 'LOST BESKAR', verb: 'TAKE THE BESKAR HOME', found: 'BESKAR RECOVERED', pays: 'beskar', col: 0xffb45e, prop: 'cairn' },
    cave: { name: 'LOCKBOX', verb: 'OPEN THE LOCKBOX', found: 'LOCKBOX', pays: 'lockbox', col: 0xff8a3a, prop: 'lockbox', count: 'opened' },
  },
  trooper: {
    holocron: { name: 'FALLEN BROTHER', verb: 'TAKE HIS TAGS', found: 'A BROTHER FOUND', pays: 'tags', col: 0x8fc4ff, prop: 'grave' },
    cave: { name: 'SUPPLY CACHE', verb: 'OPEN THE CACHE', found: 'SUPPLY CACHE', pays: 'cache', col: 0x4ab4ff, prop: 'cache', count: 'opened' },
  },
};

/* LOST BESKAR: who it belonged to, and what the Armorer says as you bring it home. Each stands at the spot the Jedi's
   holocron of the same name does (`at`: that page's id in data/secrets.js). helmet, paint, trim: the bucket on the stones
   (data/customize.js); keep: what was left beside it (world/find-props.js KEEP) */
export const BESKAR = [
  { at: 'holo-refuge', name: 'ODRA TESHKA', helmet: 'clean', paint: 0x5f8480, trim: 0xc9a24a, keep: 'bowl',
    lore: 'Hired to guard a hidden place full of children, and paid in soup. She stayed eleven years.',
    lines: ['She sent her wages back to the covert. We thought she had grown rich.', 'Her helmet goes to a foundling. She would ask for nothing else.'] },
  { at: 'holo-covert', name: 'IVO, A FOUNDLING', helmet: 'clean', paint: 0x9aa7b5, small: true,
    lore: 'Took his first helmet outside on the night the covert was raided, to see if he could help.',
    lines: ['I made it a size too big. He was meant to grow into it.', 'This one does not go in the melt. It goes on my wall.'] },
  { at: 'holo-archive', name: 'HALDEN RUUN', helmet: 'tvisor', paint: 0x3e5f8a, trim: 0xd8dde2,
    lore: 'Took a job to steal one page of the Ledger. He read it first, and stood in the doorway instead.',
    lines: ['The client wanted his money back. I told him to come and ask.', 'One of the names on that page was a foundling of ours.'] },
  { at: 'holo-foundry', name: 'MERIN CORVANE', helmet: 'crest', paint: 0xa8763e, trim: 0x2c2f35,
    lore: 'A smith. The foundries took her to make their armour, and every plate she made them had a flaw only she could find.',
    lines: ['My teacher. I still look for her flaw in everything I buy.', 'She hid this metal from them for nine years. It is clean.'] },
  { at: 'holo-holdfast', name: 'BRAM ISHAL', helmet: 'crest', paint: 0x5f6e45, trim: 0xb84327,
    lore: 'Held the east gate on his own, the night the walls first fell.',
    lines: ['The song says forty of them. He would have said eleven, and been annoyed.', 'Set his helmet facing east.'] },
  { at: 'holo-grassland', name: 'SOLA AND FEN DRUSK', helmet: 'owl', paint: 0xb0682c, trim: 0xe0d6c0, keep: 'twin',
    lore: 'Twins. They rode at a walker together, on one speeder.',
    lines: ['They shared everything, the argument about who steers included.', 'Melt them as one bar, not two.'] },
  { at: 'holo-icefront', name: 'KESSA VHAL', helmet: 'owl', paint: 0xd6dbe0, trim: 0x2f6b8a, keep: 'pack',
    lore: 'Carried a message to the enclave on foot, after the cold took her jetpack.',
    lines: ['The message arrived. Take away the songs, and that is the whole of the Way.', 'Keep the frozen nozzle. The young ones should learn to check theirs.'] },
  { at: 'holo-graveyard', name: 'DAX MORROW', helmet: 'tvisor', paint: 0xa8865c, trim: 0x7a3a22,
    lore: 'Came to search the wrecks, and stayed a week longer than his water.',
    lines: ['No enemy. Only the sun. Write that down too, or the young ones think it is always a battle.', 'He had found four bars of ours in the sand. He died bringing somebody else home.'] },
  { at: 'holo-pens', name: 'PRISONER 3310', helmet: 'clean', paint: 0x5c636c,
    lore: 'They never got a name out of him, or the helmet off him.',
    lines: ['We know the name. He kept it for us, so we will keep it for him.', 'No, it does not go in this record either.'] },
  { at: 'holo-jedha', name: 'YSRA HALETH', helmet: 'owl', paint: 0x6c5a8a, trim: 0xd8c890,
    lore: 'Came to the Jedi\'s temple once a year to sit by the wall, and never told her clan why.',
    lines: ['A Jedi carried her out of a fire when she was four. I knew. I did not tell the others.', 'Say her name at the wall when you pass it.'] },
  { at: 'holo-exegol', name: 'THE FIRST ONE HERE', helmet: 'crest', paint: 0x5a4c3e, trim: 0x8a7a5a,
    lore: 'Armour four hundred years older than the covert, standing at the foot of the citadel, facing in.',
    lines: ['I know this pattern from a drawing of a drawing. He came here alone, and he was not running away.', 'No name survives. Stand straight when you lift it.'] },
  { at: 'holo-kamino', name: 'RAVIK SOLL', helmet: 'clean', paint: 0x46667c, trim: 0xb84327,
    lore: 'Taught ten thousand clone cadets to fight with their hands, and learned to tell them apart.',
    lines: ['He wrote home about them as his sons. His clan did not answer.', 'They are answering now.'] },
  { at: 'holo-pilgrim', name: 'JORA KELL', helmet: 'tvisor', paint: 0x8a2a26, trim: 0x4a4f58,
    lore: 'A bounty hunter. Came to collect a pilgrim, and walked him to the temple first.',
    lines: ['The pilgrim is still alive. He sent money for the metal. I sent it back.', 'Whatever those two owed each other was paid.'] },
  { at: 'holo-guildhall', name: 'GARR TORRIN', helmet: 'tvisor', paint: 0xb88a2e, trim: 0x2c2f35, keep: 'wrench',
    lore: 'Fought the whole garrison from inside its own pipes, for three weeks, with a wrench.',
    lines: ['They mended that pipe forty times. He must have been so happy.', 'Leave the wrench where it is. It has work to do.'] },
  { at: 'holo-firstlight', name: 'SIVA RESH', helmet: 'clean', paint: 0xcfd3d6, trim: 0xd9a43a, keep: 'lamp',
    lore: 'Found sitting by a lamp in the temple, her helmet beside her. Somebody still fills the lamp.',
    lines: ['She took the helmet off herself, at the end. The Way has a word for that. I will not be using it.', 'Thank whoever fills the lamp.'] },
  { at: 'holo-warden', name: 'THE ELEVENTH WARRIOR', helmet: 'crest', paint: 0x7a7048, trim: 0x8a2a26,
    lore: 'Eleven Mandalorians went through the gate to fight beside the Jedi. The songs only ever said ten.',
    lines: ['So the song is wrong, and one clan has been lied about for a thousand years.', 'I will write to them tonight.'] },
  { at: 'holo-hymnal', name: 'HARL THE LOUD', helmet: 'crest', paint: 0xb84a27, trim: 0xe0c060,
    lore: 'Sang drinking songs at the Choir until they came out to make him stop.',
    lines: ['Nineteen verses. He had practised.', 'For one night, none of them could hear their own hymn.'] },
  { at: 'holo-burial', name: 'ADA OF THE BROKEN SPEAR', helmet: 'owl', paint: 0x34373e, trim: 0xc9ced4, keep: 'spear',
    lore: 'Put a spear through Darth Kharel a thousand years ago. It did not kill him. It slowed him down.',
    lines: ['An hour. That is what she bought them, to close the lid.', 'It has been a long hour. Bring her home.'] },
].map(r => ({ ...r, id: 'beskar-' + r.at.slice(5), hero: 'mando' }));

/* FALLEN BROTHERS: whose rifle it is, and the last thing on his helmet's recorder. mark: his company's paint,
   and film: where it is on a plain bucket (a piece of another helmet of the same shell: tools/blender/trooper/) */
export const BROTHERS = [
  { at: 'holo-refuge', name: 'CT-2201 "LATCH"', helmet: 'phase2', film: 'cheeksfilm', mark: 0xa8843a,
    lore: 'Worked the door on the last transport out of the refuge, from the outside.',
    lines: ['Ramp\'s jammed. Fixed it. I\'m on the wrong side of it, though.', 'Tell them to go. No. Tell them I said please.'] },
  { at: 'holo-archive', name: 'CT-6119 "INDEX"', helmet: 'phase2', film: 'visorpaintfilm', mark: 0x7a2e2e, keep: 'books',
    lore: 'Sent to burn the archive. Carried books out of it until the roof came down.',
    lines: ['Nobody told me there\'d be drawings in them.', 'That\'s eleven trips. One more.'] },
  { at: 'holo-foundry', name: 'CT-0847 "SPARKS"', helmet: 'commando', mark: 0xd9832b,
    lore: 'A welder. Sealed the lower doors with himself on the hot side.',
    lines: ['Good weld. Best one I ever did, and nobody\'s going to see it.', 'Warm down here.'] },
  { at: 'holo-grassland', name: 'CT-5512 "MARCH"', helmet: 'phase1', mark: 0x3f7d46,
    lore: 'The company\'s singer. The column could hear him coming back through the grass.',
    lines: ['I sang the whole way in, so our own side wouldn\'t shoot me. They knew all the words.', 'Put me down facing the sky, will you?'] },
  { at: 'holo-icefront', name: 'CT-3390 "KETTLE"', helmet: 'phase2', film: 'crownstripefilm', mark: 0x7c93a4, keep: 'kettle',
    lore: 'Kept one stove going in the forward trench through nine nights of shelling.',
    lines: ['Fuel\'s out. I burned the table. Then I burned the chair.', 'Somebody take second watch. I\'m only resting my eyes.'] },
  { at: 'holo-graveyard', name: 'CT-7708 "BALLAST"', helmet: 'arc', mark: 0xb5522a,
    lore: 'A gunner on the cruiser they pulled out of the sand. Stayed at his gun on the way down.',
    lines: ['Altitude: not enough.', 'We got nine of theirs. Put that in the letter.'] },
  { at: 'holo-pens', name: 'CT-4417 "KEYS"', helmet: 'phase2', film: 'cheeksfilm', mark: 0x4a4d52,
    lore: 'A guard, on paper. Eleven prisoners are alive because his counts were always wrong.',
    lines: ['Count is sixty. Count is sixty. Count is fifty-nine, sorry, sixty.', 'They\'re coming to check my numbers. That\'s all right. I\'ve finished.'] },
  { at: 'holo-jedha', name: 'CT-1180 "VESPER"', helmet: 'captain', mark: 0x5b4a8a,
    lore: 'Stood watch at the temple door for a general who had told him to get some sleep.',
    lines: ['The order came at 0214. I took my helmet radio out at 0215.', 'Nobody gets past this door tonight. That includes me.'] },
  { at: 'holo-exegol', name: 'CT-0009 "NINE"', helmet: 'phase1', mark: 0xb9b9b2,
    lore: 'One of the first off the line. Nobody knows how he got to Exegol, or what he was following.',
    lines: ['It talks. I\'ve decided I don\'t speak that language.', 'If you\'re a brother, turn round. If you\'re not, I\'ve still got the rifle.'] },
  { at: 'holo-kamino', name: 'CADET 88-04', helmet: 'phase1', mark: 0xd3d5d3, small: true,
    lore: 'A cadet who never got his armour. Somebody gave him theirs to be buried in.',
    lines: ['Instructor says I\'m too slow. He says it every day.', 'When I get a name I\'m going to pick a quick one.'] },
  { at: 'holo-jungle', name: 'CT-2626 "TWICE"', helmet: 'arc', mark: 0x2f6fc0,
    lore: 'Hit once by the droids and once by a friend, on the same night.',
    lines: ['It wasn\'t him. It was the voice. I heard it too.', 'I put mine down. I put it down and I sat on it.'] },
  { at: 'holo-holdfast', name: 'CT-9073 "MOSS"', helmet: 'commando', mark: 0x5c7a3a,
    lore: 'Left to watch a forest shrine in the first year of the war. Nobody ever came to relieve him.',
    lines: ['Day 612. The birds here do reveille better than the sergeant.', 'No contact. No orders. Swept the steps again.'] },
  { at: 'holo-pilgrim', name: 'CT-3121 "ALMS"', helmet: 'phase2', film: 'visorpaintfilm', mark: 0xb0a04a, keep: 'bowl',
    lore: 'Gave his rations away in the silent quarter, until there was nobody left to give them to.',
    lines: ['The old man won\'t leave. So I\'m not leaving.', 'He\'s asleep now. I\'ll sit here till he wakes.'] },
  { at: 'holo-guildhall', name: 'CT-6650 "RIVET"', helmet: 'captain', mark: 0x9c3f2a,
    lore: 'Built half the garrison\'s walls, and left a loose stone in every one of them.',
    lines: ['Third stone from the corner. It\'s always the third stone from the corner.', 'If you got in this way, you\'re welcome.'] },
  { at: 'holo-firstlight', name: 'CT-1944 "CANDLE"', helmet: 'phase2', film: 'crownstripefilm', mark: 0xe0b34a, keep: 'lamp',
    lore: 'The temple\'s people buried him themselves. They had never done that for a soldier.',
    lines: ['Told them I don\'t believe in any of it. They said that was fine, and gave me a broom.', 'Floor\'s clean. Good night.'] },
  { at: 'holo-warden', name: 'CT-5005 "ANCHOR"', helmet: 'captain', mark: 0x24557a, keep: 'rope',
    lore: 'First through the gate, with a rope round his waist so the rest could find the way back.',
    lines: ['Rope\'s holding. Something\'s pulling on the other end.', 'Don\'t reel me in. Cut it.'] },
  { at: 'holo-hymnal', name: 'CT-8210 "STATIC"', helmet: 'arc', mark: 0x2f8f8a, keep: 'radio',
    lore: 'A comms trooper. He found the frequency the hymn was on, and sat on it.',
    lines: ['If I hold the key down, they can\'t hear each other. So I\'m holding the key down.', 'Thumb\'s gone numb. That\'s fine. I\'ve got another one.'] },
  { at: 'holo-burial', name: 'CT-7001 "LANTERN"', helmet: 'commando', mark: 0xd0a030, keep: 'lamp',
    lore: 'Went down into the tomb ahead of everybody, to see if it was safe. He left his lamp on.',
    lines: ['It isn\'t safe. I\'m leaving the light on so you can see why.', 'Good stairs, though. Mind the fourth one.'] },
].map(r => ({ ...r, id: 'tags-' + r.at.slice(5), hero: 'trooper' }));

// whose words they are, on the codex page
export const SAYS = { mando: 'THE ARMORER', trooper: 'LAST ENTRY', jedi: 'THE RECORDING' };

/* what was in it, by how many this hero has opened. The forge's and the locker's own prizes come out of the ones that
   name them (the third lockbox: the dart rack; the seventh: the cargo pack; the third cache: the ammo rack; the seventh:
   the scavenged finish: data/beskar-forge.js, data/trooper-locker.js), so keep those four in their places */
export const INSIDE = {
  mando: [
    'Forty credits, and a map to a cantina that burned down.',
    'A smuggler\'s good boots. Wrong size.',
    'A full rack of darts. Somebody was expecting trouble.',
    'Nine bounty pucks, all for the same man, all different names.',
    'A child\'s drawing of a ship. You put that one back.',
    'A bottle with the seal still on. Older than you are.',
    'A canister, a strongbox and a bedroll, packed to leave in a hurry.',
    'Love letters, in a language nobody at the covert can read. Brakka wants them anyway.',
    'Two hundred Imperial credits. Good for lighting fires.',
    'Somebody\'s false papers. Somebody\'s real papers. The same face.',
    'A beskar ring, very small.',
    'Dice. Loaded.',
    'The other half of the map from the first box.',
    'A spare key for a lockbox. Not this one.',
    'A droid\'s head. It asks what year it is.',
    'Dried fruit. Still good. The Way provides.',
    'An empty box, and a note: TOO SLOW.',
    'A helmet liner, stitched by hand, with a name in it you know.',
  ],
  trooper: [
    'Ration cubes, field dressings and a deck of cards with no sixes.',
    'Six power cells, and somebody\'s lucky sock.',
    'Cells and grenades, racked and dry. Whoever packed this knew the job.',
    'Caf. Real caf. You stand there for a moment.',
    'A crate of left gloves.',
    'Bacta patches, and a drawing of the quartermaster as a bantha.',
    'Hazard tape, a side plate and half a rifle. Half is plenty.',
    'Winter socks, sent to a desert world.',
    'A holo of a whole squad pulling faces. You leave it in the light.',
    'Blue milk powder. Somebody has written HELP on the tin.',
    'Legion paint, one good brush, and a stencil cut by hand.',
    'Two hundred pairs of laces. Clone boots have no laces.',
    'The sixes.',
    'A manual for a speeder nobody has seen since.',
    'Sweets for the locals\' children. Most of them still there. Most.',
    'Spare visor glass, wrapped in a love poem. Not a good one.',
    'A medal in its box, never handed over.',
    'Your own handwriting on the label. You packed this one.',
  ],
};
export const insideOf = (hero, n) => { const L = INSIDE[hero]; return L ? L[Math.max(0, n - 1) % L.length] : ''; };

// a hero's own record at a spot, by the id of the holocron page there (null: this hero has none, or is the Jedi)
const LISTS = { mando: BESKAR, trooper: BROTHERS };
export const recordAt = (hero, page) => (LISTS[hero] && page && LISTS[hero].find(r => r.at === page)) || null;
