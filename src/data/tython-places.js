// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE VALLEY'S LAST THREE PLACES: what is written, said and asked there (game/valley-names.js, valley-library.js, valley-seeing.js
// run them, data/zone-tython.js has the library's quest and the ground). All of it answers to the story this hero has played, read
// off their profile's record of it (game/keepsakes.js taleOf). Edit the words freely.
//
// `when` (on a stone or a sitting), any of:  did: a chapter this hero has finished · till: only until this one is · pick: [a choice, the answer, or a list of them]
// Whoever is beside you (Tavi, Rin, the trooper's second) speaks under their own name: [HER, …]. Alone, `alone` is said instead.

export const HER = 'WITH YOU';   // (stands for whoever is along)

/* ---------------- THE FIELD OF NAMES ----------------
   A stone for each person your story lost, and only those: a story played another way cuts other stones. You say something to each,
   once, and it is cut under the name.
     name, line    what is on the stone before you come
     say           [key, the button, what is cut]…  (a hand on the stone and nothing said is always there too)
     ask, tell     what your companion asks after, and what you answer · alone: said when nobody is with you */
export const NAMES = {
  at: [126, 106], r: 8.4,        // the clearing at the end of the path, and how far out the stones stand
  quiet: { key: 'quiet', label: 'SAY NOTHING', line: 'Put a hand on the stone, and stay a while.', cut: null },
  kicker: 'THE FIELD OF NAMES', title: 'WHAT DO YOU SAY?', hint: 'It will be cut into the stone. It stays.',
  cutter: { name: 'THE STONECUTTER', at: [116.5, 112.5], face: 1.9, seed: 1,
    first: 'I cut them as people come home and tell me. There are more names than hill. Yours are at the end of the path.',
    wait: 'Take your time. Stone does.',
    done: 'That is all of yours. Stay till the lights come up. They always do, when somebody has been heard.' },
  lit: ['EVERY NAME IS SAID', 'All over the hill, one stone at a time, the lights come up.'],
  jedi: [
    { id: 'temple', name: 'THE TEMPLE', line: 'CORUSCANT · EIGHT YEARS AGO',
      say: [['late', 'I SHOULD HAVE BEEN THERE', 'I SHOULD HAVE BEEN THERE'], ['home', 'WE HAVE A HOME AGAIN', 'WE HAVE A HOME AGAIN'], ['teach', 'I STILL TEACH WHAT YOU TAUGHT ME', 'STILL TAUGHT']],
      ask: 'Which one of them was it?', tell: 'All of them. I could not carry that many stones up here, so they share.', alone: 'You taught me to sit still. I am still bad at it.' },
    { id: 'latch', when: { did: 'after-you' }, name: 'CT-2201 "LATCH"', line: 'WORKED THE DOOR FROM THE OUTSIDE',
      say: [['please', 'YOU SAID PLEASE', 'HE SAID PLEASE'], ['got', 'THEY GOT WHERE YOU SENT THEM', 'THEY GOT THERE'], ['thanks', 'THANK YOU', 'THANK YOU']],
      ask: 'He was a clone. Did he not have to shoot you?', tell: 'Somebody told him to. He fixed a door instead.', alone: 'The ramp shut. They all got away. I wanted you to know that it worked.' },
    { id: 'book', when: { pick: ['ledger', 'burned'] }, name: 'THE ONES IN THE BOOK', line: 'TWENTY YEARS OF NAMES',
      say: [['sorry', 'I BURNED THE ONLY MAP TO YOU', 'I BURNED THE MAP'], ['safe', 'NOBODY CAN FIND YOU NOW', 'NOBODY CAN FIND YOU NOW'], ['look', 'WE ARE STILL LOOKING', 'STILL LOOKING']],
      ask: 'They might be fine, though. Somewhere.', tell: 'They might. This is here in case one of them ever walks up the path and wants to be angry with me.', alone: 'If you are reading this, it is not a grave. Come down to the temple.' },
    { id: 'longwater', when: { pick: ['roll', ['few', 'many']] }, name: 'THE ONES AT LONGWATER', line: 'THREE SHIPS GOT AWAY',
      say: [['door', 'YOU HELD THE DOOR', 'THEY HELD THE DOOR'], ['asked', 'I ASKED, AND YOU STAYED', 'ASKED, AND THEY STAYED'], ['open', 'IT IS STILL OPEN', 'IT IS STILL OPEN']],
      ask: 'They have a door already. Down in the yard.', tell: 'That one is for the men who knew them. This one is so everybody else asks.', alone: 'Four hundred and six people had breakfast this morning. I thought you would like to know what it was. It was terrible.' },
    { id: 'guards', when: { did: 'return' }, name: 'THE GUARDS OF JEDHA', line: 'THEY NEVER LEFT THE DAIS',
      say: [['staff', 'I CARRIED YOUR STAFF THROUGH', 'THE STAFF WENT THROUGH'], ['held', 'YOU HELD LONG ENOUGH', 'LONG ENOUGH'], ['masks', 'NOBODY KNEW YOUR FACES', 'NO FACES, ONLY THIS']],
      ask: 'Why did they wear masks?', tell: 'So it was never about them. I think that is why somebody should put up a stone.', alone: 'They wore masks so that nobody would thank them. Thank you.' },
    { id: 'ilsa', when: { pick: ['ilsa', 'struck'] }, name: 'ILSA VENN', line: 'SHE OPENED THE GATE',
      say: [['third', 'I DID NOT WAIT FOR THE THIRD', 'I DID NOT WAIT'], ['chance', 'YOU HAD YOUR CHANCE', 'SHE HAD HER CHANCE'], ['student', 'YOU WERE A GOOD STUDENT', 'A GOOD STUDENT']],
      ask: 'You knew her.', tell: 'I taught her to count to three before she struck. She was on two.', alone: 'One. Two. I still do not say the last one.' },
    { id: 'vexis', when: { pick: ['vexis', 'ended'] }, name: 'VAEL\'S FIRST STUDENT', line: 'HE HAD A NAME BEFORE VEXIS',
      say: [['name', 'VAEL REMEMBERS IT', 'VAEL REMEMBERS'], ['no', 'YOU CHOSE ALL OF IT', 'HE CHOSE'], ['boy', 'I AM SORRY ABOUT THE BOY', 'FOR THE BOY HE WAS']],
      ask: 'Why does he get one?', tell: 'Vael asked. He comes up here when he thinks nobody is looking.', alone: 'Vael came up here before me. There is tea on the step, and it is still warm.' },
  ],
  mando: [
    { id: 'ysra', name: 'YSRA HALETH', line: 'CAME ONCE A YEAR AND SAT BY THE WALL',
      say: [['wall', 'I WENT TO THE WALL FOR YOU', 'SOMEBODY CAME'], ['why', 'NOW WE KNOW WHY', 'WE KNOW WHY'], ['fire', 'SOMEBODY CARRIED YOU OUT', 'CARRIED OUT OF A FIRE']],
      ask: 'What is a Mandalorian doing in a Jedi graveyard?', tell: 'One of them carried her out of a fire when she was four. She said thank you every year. She never told us.', alone: 'You could have told us. We would have come along and complained about the climb.' },
    { id: 'freighter', when: { did: 'finding' }, name: 'THE ONES ON THE FREIGHTER', line: 'ORVANE · SIX YEARS AGO',
      say: [['boy', 'HE IS SAFE', 'THE BOY IS SAFE'], ['names', 'I NEVER LEARNED YOUR NAMES', 'I DO NOT KNOW THE NAMES'], ['door', 'I GOT ONE DOOR OPEN', 'ONE DOOR OPEN']],
      ask: 'Rook\'s people?', tell: 'Whoever put him behind the last door that would shut. I was only passing.', alone: 'He eats too much, and he does not sleep enough. He is doing well.' },
    { id: 'yard', when: { did: 'refuge' }, name: 'THOSE WHO HELD THE YARD', line: 'SO THE CHILDREN COULD WALK OUT',
      say: [['way', 'THIS IS THE WAY', 'THIS IS THE WAY'], ['ship', 'THE SHIP GOT AWAY', 'THE SHIP GOT AWAY'], ['songs', 'THE SONG IS TOO KIND TO ALL OF US', 'THERE IS A SONG']],
      ask: 'I was in the hangar. I could hear them.', tell: 'Then you know how long they held it. I lost count.', alone: 'You held it long enough. I should have stopped somewhere and said so.' },
    { id: 'ash', when: { did: 'hoth' }, name: 'ASH HOLLOW', line: 'A COVERT · FIVE GOT OUT',
      say: [['five', 'THE FIVE ARE GROWN NOW', 'FIVE GREW UP'], ['met', 'WE GOT YOUR ARMOUR BACK', 'THE BESKAR CAME HOME'], ['hound', 'THE HOUNDMASTER IS DEAD', 'IT IS DONE']],
      ask: 'All that, and one stone?', tell: 'Brakka said one was plenty. Then she stood here for an hour.', alone: 'Five of you got out. I have met them. You would be proud, and you would hide it badly.' },
    { id: 'smiths', when: { pick: ['smiths', 'buried'] }, name: 'THE SMITHS OF CALDUS', line: 'UNDER THE ICE',
      say: [['ice', 'I LEFT YOU THERE', 'I LEFT THEM THERE'], ['armour', 'NOBODY WEARS HIS ARMOUR NOW', 'THE MOULDS ARE COLD'], ['know', 'I DID NOT ASK YOUR NAMES', 'NOBODY ASKED THEIR NAMES']],
      ask: 'You climbed.', tell: 'I climbed. You should know that about me before you decide who you want to be.', alone: 'There was time to set down. I have worked it out since. There was time.' },
  ],
  trooper: [
    { id: 'jedi', name: 'THE JEDI WE WALKED BEHIND', line: 'THEY NEVER LOOKED BACK. THEY TRUSTED US.',
      say: [['not', 'IT WAS NOT US. IT WAS OUR HANDS.', 'OUR HANDS. NOT US.'], ['sorry', 'WE ARE SORRY', 'WE ARE SORRY'], ['order', 'GOOD SOLDIERS SHOULD HAVE ASKED', 'WE SHOULD HAVE ASKED']],
      ask: 'You did not shoot any of them, Captain.', tell: 'No. I was told to, though, and so were you. Somebody ought to stand here.', alone: 'We were good at walking behind you. We should have been better at asking why.' },
    { id: 'company', when: { did: 'order' }, name: 'THE COMPANY AT THE FIREBASE', line: 'IT WAS NOT THEM THAT NIGHT',
      say: [['names', 'I REMEMBER EVERY NUMBER', 'EVERY NUMBER, STILL'], ['had', 'WE HAD TO GET HER OUT', 'WE HAD TO'], ['bro', 'YOU WERE STILL MY BROTHERS', 'STILL BROTHERS']],
      ask: 'We ate with them that morning.', tell: 'Bad eggs. I know. I would give a lot for bad eggs.', alone: 'Somebody burned the eggs that morning. We all complained. I would eat them now.' },
    { id: 'batch', when: { pick: ['halcyon', 'left'] }, name: 'TWO HUNDRED OF OUR BATCH', line: 'NOBODY WARNED THEM',
      say: [['me', 'I WIPED THE CONSOLE', 'THE CONSOLE WAS WIPED'], ['squad', 'I CHOSE THE ONES BESIDE ME', 'I CHOSE MY SQUAD'], ['read', 'BRISK STILL READS THE LISTS', 'SOMEBODY STILL READS THE LISTS']],
      ask: 'Could we have done it? Warned them?', tell: 'Yes. It would have cost us. I do not get to say more than that.', alone: 'One button. I had my hand over it. I would like to tell you there was not time.' },
    { id: 'vorn', when: { pick: ['vorn', 'left'] }, name: 'CAPTAIN VORN', line: 'HE ASKED FOR A SEAT',
      say: [['seat', 'THERE WAS A SEAT', 'THERE WAS A SEAT'], ['chip', 'IT WAS THE CHIP TALKING', 'IT WAS THE CHIP'], ['list', 'THE LIST WAS GOOD', 'HIS LIST WAS GOOD']],
      ask: 'He would have turned on us.', tell: 'He might. We flew home with an empty seat, all the same.', alone: 'The seat was empty the whole way back. Nobody sat in it. Nobody said why.' },
    { id: 'marshal', when: { pick: ['marshal', 'ended'] }, name: 'MY BROTHER', line: 'THEY CALLED HIM THE MARSHAL',
      say: [['sleep', 'SLEEP FOR A WEEK, BROTHER', 'SLEEP FOR A WEEK'], ['go', 'YOU LET ME GO ONCE', 'HE LET ME GO, ONCE'], ['order', 'NOBODY IS GIVING THAT ORDER AGAIN', 'NO MORE ORDERS']],
      ask: 'What was he like? Before.', tell: 'Same face as me. Better jokes.', alone: 'Same tube, same bunk, same face. You were funnier. I never told you.' },
  ],
  finds: { jedi: null, mando: 'LOST BESKAR, BROUGHT HOME', trooper: 'A BROTHER, FOUND' },   // (a smaller row behind: whoever this hero has already carried home: data/finds.js)
};

/* ---------------- THE DROWNED LIBRARY ----------------  (its steps are the quest `library` in data/zone-tython.js) */
export const LIBRARY = {
  dry: [35, 21.5], wide: 3.6, high: 9.5,   // the dry floor's half-lengths once the lake is up, the way in through the wall of water (half), and how high it stands
  rise: 9,                                  // s it takes
  ring: [114, 69.6],                        // the bronze ring on the shore
  slab: [109.6, 36], gap: [125.6, 35], stand: [114.5, 47.5], far: [95, 43], top: 9.2,   // the two lenses, the lamp stand on its mosaic, the column the third is on
  up: ['THE LAKE STANDS UP', 'The first Jedi let this water in to hide something. Go and see what.'],
  slabSay: { [HER]: 'That one looks heavy. I will let you have that one.', YOU: 'One lens. Somebody wrapped it before they drowned it.' },
  fit: { TAVI: 'I can fit. Do not say anything about how small I am.', RIN: 'I can get in there. If I get stuck, you are not allowed to tell the clan.' },
  out: { TAVI: 'Got it! There was a fish. We looked at each other for a while.', RIN: 'Got it. There is writing in there, too. It is just somebody\'s height, every year.' },
  alone: { jedi: 'Too narrow for a hand. Not for the Force.', mando: 'Too narrow for the armour. Not for the line.', trooper: 'Nothing a spade and some patience will not fix.' },
  lit: 'Two lenses, and the light goes straight to the third. They left it pointing the way.',
  third: 'That is all three.',
  lamp: ['THE LAMP IS LIT', 'It has not burned for longer than the temple has stood. Look up.'],
  seen: ['SOMEBODY SAW THE LAMP', 'There is a stranger on the road, looking up at the light.'],
};
/* who comes in to the lamp: one straight away, another each time you come back. say: what they tell you, and on a second asking */
export const LOST = [
  { id: 'pilot', name: 'A WOMAN IN A PILOT\'S JACKET', folk: 'lost', seed: 0, at: [9.5, 127], say: ['Eight years ago the beacon told us all to stay away. This one does not say anything. I came anyway.', 'I was a Knight. I have been flying salt since. I still do not know if I am allowed to say the first part out loud.'] },
  { id: 'old', name: 'AN OLD MAN WITH A STICK', folk: 'lost', seed: 1, at: [14, 124.4], say: ['I was in the Archives the day I retired. I missed everything by four months. You carry a thing like that.', 'Is that a grove? They have planted a grove. Well. Give me a minute.'] },
  { id: 'father', name: 'A FATHER', folk: 'lost', seed: 2, at: [-17, 124.6], say: ['She lifts things when she dreams. I did not know who to ask. Then there was a light.', 'She slept last night. The spoons stayed in the drawer. First time in a year.'] },
  { id: 'girl', name: 'HIS DAUGHTER', folk: 'youngling', seed: 1, at: [-16, 125.4], say: ['Are you going to tell me not to do it? Everybody tells me not to do it.', 'I made the lamp blink. Do not tell the old man.'] },
];

/* ---------------- THE SEEING STONE ----------------
   One answer a sitting, the next one your story has reached. who: the name its lines are under · fig: how the light draws them
   (a data/cast.js name, or [folk, seed]) · lines · after: what is said once it is quiet again (`alone` when nobody is with you) */
const Y = 'YOU';
export const SEEING_WORDS = {
  sit: 4, kicker: 'THE SEEING STONE',
  quiet: ['Nothing tonight. Only the wind, and how far it has come.', 'It is quiet. Somebody else is using it, maybe.', 'You sit until your knees hurt. That is allowed too.'],
  first: { [HER]: 'What do I do? Do I say something?', YOU: 'Nothing. That is the hard part.' },
  jedi: [
    { id: 'first', who: 'SOMEBODY VERY OLD', fig: ['master', 0],
      lines: ['Another one. You all sit down as if the stone might bite.', 'We put out the lamp because something was following it. That was a long time ago. It has stopped looking.', 'It is under the water. Light it again, when there is somebody to come home.'],
      after: [[HER, 'Was that a person?'], [Y, 'It was, once. Go and find out what they left in the lake with me.']], alone: 'Under the water. So that is what the lake is for.' },
    { id: 'ilsa', when: { did: 'trial-first', till: 'chase' }, who: 'ILSA VENN', fig: 'ILSA VENN',
      lines: ['Who is that? Who is there?', 'No. Not you. Get out of my head. I was only trying to sleep.', 'Is it green, where you are? I can hear grass.'],
      after: [[HER, 'She sounded scared of us.'], [Y, 'She sounded tired. That is worse, and it is better.']], alone: 'She did not mean to answer. She did not hang up either.' },
    { id: 'vael', when: { did: 'mustafar', till: 'chains' }, who: 'MASTER VAEL', fig: 'MASTER VAEL',
      lines: ['I hoped it would be you, and I hoped it would not.', 'I am not going to tell you where I am. You would come. Do not come.', 'Tell the little one the breathing gets easier. I am doing it now. It gets easier.'],
      after: [[HER, 'We are going to go anyway. Are we not?'], [Y, 'Yes.']], alone: 'You taught me to listen. You never said I had to do as I was told.' },
    { id: 'after', when: { did: 'exegol' }, by: [
      { when: { pick: ['ilsa', 'struck'] }, who: 'ILSA VENN', fig: 'ILSA VENN', lines: ['It is all right. It does not hurt. It is just a long way off.', 'I was on two. You remember. I was going to stop on two.', 'I wanted somebody to know that. That is all. Go in, it is getting cold.'], after: [[HER, 'Do you want me to go away for a bit?'], [Y, 'No. Sit here. Count with me.']], alone: 'One. Two. Three. There. All of it.' },
      { when: { pick: ['vexis', 'ended'] }, who: 'A BOY', fig: ['youngling', 2], lines: ['Master Vael? Is that you? I had the dream again.', 'The one with the chair. I was sitting in it and nobody would come near me.', 'You will wake me up if it starts, will you? You said you would.'], after: [[HER, 'Who was that?'], [Y, 'Vexis. Before anybody called him that.']], alone: 'I do not think he knew what year it was.' },
      { when: { till: 'gate-heart' }, who: 'SOMETHING UNDER JEDHA', fig: 'DARTH KHAREL', lines: ['You are loud, up there on your hill. You always send the loud ones.', 'The boy on the throne only answered the door. I am what was knocking.', 'I know now where you are not. It is a beginning.'], after: [[HER, 'I did not like that one.'], [Y, 'Nor did I. It did not see where we are. Remember that part.']], alone: 'It heard me. It did not see me. That will have to do.' } ] },
    { id: 'survivor', when: { did: 'gate-heart' }, home: true, who: 'SEFA', fig: ['lost', 3],
      lines: ['Hello? I am going to feel very stupid if this is only a rock.', 'My name is Sefa. I was fourteen, that night. I have never said that to anybody.', 'I am at the top of a waterfall, and there is no path. Is somebody there? Please be there.'],
      after: [[HER, 'I know that waterfall!'], [Y, 'So do I. Come on.']], alone: 'I know that waterfall. Stay where you are.' },
  ],
  mando: [
    { id: 'first', who: 'YSRA HALETH', fig: ['clan', 3],
      lines: ['Ha. They let you sit on it. They made me stay by the wall.', 'It is only a stone. It does not care what you believe. It asks who you are thinking of.', 'I was thinking of whoever carried me. Go on, then. Who do you carry?'],
      after: [[HER, 'I thought this only worked on Jedi.'], [Y, 'Nobody told the stone.']], alone: 'Nobody told the stone it was only for Jedi.' },
    { id: 'rook', when: { did: 'trial-first' }, who: 'ROOK', fig: 'ROOK',
      lines: ['Knock. Knock. Knock.', 'I still do it before I go to sleep. On the wall. You said do it even if you think nobody is there.', 'I know you are out on a job. It is only in case. Knock. Knock. Knock.'],
      after: [[HER, 'Every night?'], [Y, 'Every night. I always knock back.']], alone: 'Knock, knock, knock. Go to sleep, kid.' },
    { id: 'merin', when: { did: 'mustafar' }, who: 'MERIN CORVANE', fig: ['clan', 0],
      lines: ['Nine years I made his armour. Want to know what I put in it?', 'Under the left arm, a finger below the seam. Every plate. I folded it wrong on purpose, and I folded it beautifully.', 'Tell my apprentice she has stopped checking her edges.'],
      after: [[HER, 'We are not telling the Armorer that. Are we?'], [Y, 'You are. I will stand behind you.']], alone: 'Left arm, a finger below the seam. The Armorer will not enjoy the rest of it.' },
    { id: 'parent', when: { did: 'exegol' }, who: 'SOMEBODY ON A FREIGHTER', fig: ['lost', 0],
      lines: ['There is a door at the back that still shuts. I have put him behind it. He thinks it is a game.', 'If anybody comes. If anybody ever comes. He likes to be told what things are called.', 'I can see the ground. It is all white. It looks like it would be soft.'],
      after: [[HER, 'Are you going to tell Rook?'], [Y, 'When he asks. He should have it from me, with the helmet off.']], alone: 'I came. I was only passing, but I came. I told him what everything was called.' },
    { id: 'survivor', when: { did: 'gate-heart' }, home: true, who: 'JORRA OF ASH HOLLOW', fig: ['clan', 2],
      lines: ['If this is a trap it is a very pretty one.', 'Jorra. Ash Hollow. They told you five got out. I went back in for a sixth, so nobody counted me.', 'I have followed a river up to where it falls off the world. I could use a clan about now.'],
      after: [[HER, 'Brakka is going to break something.'], [Y, 'Then we will stand clear. Come on.']], alone: 'You have one. Do not move.' },
  ],
  trooper: [
    { id: 'first', who: 'CT-1180 "VESPER"', fig: ['rearguard', 1],
      lines: ['Captain on deck. Sorry. Habit.', 'I had the temple door on Jedha. The order came at 0214. I had my radio out by 0215. It was the longest minute of my life, and I would like it known that I used it.', 'You are allowed to sit down, you know. That is what it is for.'],
      after: [[HER, 'He did it by himself. No warning, nobody to switch it off.'], [Y, 'One minute. Remember that, next time somebody tells you we had no choice.']], alone: 'One minute, by himself. We had somebody to switch ours off.' },
    { id: 'latch', when: { did: 'trial-first' }, who: 'CT-2201 "LATCH"', fig: ['rearguard', 0],
      lines: ['Is the ramp up? Somebody tell me the ramp is up.', 'Only I am on the wrong side of it, and I cannot see. It sounded like it shut.', 'It did? Good. That is good. I will just sit here, then.'],
      after: [[HER, 'It shut, Latch.'], [Y, 'He heard you.']], alone: 'It shut, brother. It got there. Every one of them.' },
    { id: 'brother', when: { did: 'mustafar' }, who: 'YOUR BROTHER', fig: 'YOUR BROTHER',
      lines: ['You awake? You are awake. You breathe different.', 'I keep dreaming that I am shouting at you, and it is not my voice. Funny, is it not?', 'If I ever do it for real, you have my permission to hit me. Hard. I mean it. Go to sleep.'],
      after: [[HER, 'That is from before.'], [Y, 'The bunk above mine. He did not remember saying it, in the morning.']], alone: 'You said that. You really did say that. I had forgotten.' },
    { id: 'after', when: { did: 'exegol' }, by: [
      { when: { pick: ['marshal', 'ended'] }, who: 'YOUR BROTHER', fig: 'YOUR BROTHER', lines: ['Quiet. Listen to that. Nobody is telling me anything.', 'I slept for a week. Then I slept for another one.', 'You did it right. You did not enjoy it. That is how I know that it was you.'], after: [[HER, 'Is he all right?'], [Y, 'He is off duty.']], alone: 'Rest easy. I have the watch.' },
      { when: { till: 'gate-heart' }, who: 'THE VOICE UNDER THE SPIRE', fig: 'DARTH KHAREL', lines: ['Good soldiers. You cut one voice out of your heads, and you thought it was the only one.', 'Your Marshal could hear me. He took it for his orders.', 'I am still under the stone. Come and listen.'], after: [[HER, 'I would like to go and stand somewhere else, Captain.'], [Y, 'So would I. Then I would like to go and find it.']], alone: 'You are not in my head any more. Say what you like.' } ] },
    { id: 'survivor', when: { did: 'gate-heart' }, home: true, who: 'CT-3041 "SPARE"', fig: ['rearguard', 2],
      lines: ['Testing. This is a rock. I am talking to a rock.', 'CT-3041. They called me Spare. My chip never worked, so I ran, and I have been running from every one of you since. I thought you would all still be in there.', 'I am where the river comes over the cliff. If you are the kind that shoots, get it over with. If not, I would not say no to some company.'],
      after: [[HER, 'He thinks he is the only one.'], [Y, 'He was, for eight years. Come on.']], alone: 'You are not the only one. Stay put, brother.' },
  ],
  // THE WALK HOME, once somebody has answered from the falls: they come down after you, as far behind as you let them be
  walk: {
    from: [-56, -164], to: [1.5, 129], task: 'Find whoever answered at the falls', home: 'Walk them home to the temple stair', wait: 'THEY ARE WAITING FOR YOU',
    met: 'It was not a rock. Oh, thank goodness. It was not a rock.',
    says: [[0.12, 'How long have you all been here?'], [0.32, 'There are flowers. Nobody said there would be flowers.'], [0.55, 'I kept thinking somebody would tell me it was over. Nobody ever does. You just notice.'], [0.8, 'Is that it? That is it. You could fit a city in that.']],
    done: ['SOMEBODY CAME HOME', 'They stand at the foot of the stair for a long time before they go up.'],
    end: 'I am going to go in. In a minute. I just want to look at it.',
  },
};
