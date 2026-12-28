// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A LINE FEELS LIKE, in a cutscene: the expression its speaker wears and how their head and body carry it
// (player/anim/acting.js plays it, on the heroes and on anyone built like them). Edit freely.
//
// feelingOf(who, say) picks one for a line: SAID and the quiet ones (data/feelings-quiet.js) (by its exact words) first, then the words in it (CUES), then how that
// person usually talks (MANNER), then calm. A new line needs nothing done to it; name it in SAID if it reads wrong.
import { quietFeeling } from './feelings-quiet.js';

/* FACE  brow: up (+) or down (-) · tilt: the inner ends up (+, worry) or down (-, anger) · knit: drawn together
         lid: wide (+) or narrowed (-) · low: the lower lids up (a squint, a smile's eyes)
         smile: the mouth's corners up (+) or down (-) · side: one corner more than the other · wide: corners drawn back
         press: the lips pressed shut · jaw: hanging open a little
   BODY  nod: the head down (+) or up (-) · roll: tipped to one side · chest: bowed (+) or drawn up (-) · lift: the
         shoulders up · turn: looking away from who they face · hand: how much the hands say · beat: how hard the words land
         tremor: a shake in it · slow: how fast they talk (1: as usual) */
export const FEELINGS = {
  calm:   { },
  firm:   { brow: -0.3, tilt: -0.45, knit: 0.35, lid: -0.25, press: 0.25,                          nod: 0.05, chest: -0.05, hand: 0.7, beat: 1.1 },
  angry:  { brow: -0.75, tilt: -1, knit: 1, lid: -0.35, low: 0.5, smile: -0.5, wide: 0.45, press: 0.3, nod: 0.04, chest: 0.06, lift: 0.4, hand: 1.1, beat: 1.6, slow: 1.08 },
  sad:    { brow: 0.15, tilt: 1, knit: 0.5, lid: -0.4, smile: -0.7, press: 0.1,                    nod: 0.11, roll: 0.07, chest: 0.08, lift: -0.4, turn: 0.12, hand: 0.35, beat: 0.6, slow: 0.86 },
  worried:{ brow: 0.45, tilt: 0.85, knit: 0.75, lid: 0.25, smile: -0.35, wide: 0.15,               nod: -0.02, roll: 0.05, chest: 0.05, lift: 0.35, hand: 0.8, beat: 1, slow: 1.08 },
  afraid: { brow: 0.95, tilt: 0.9, knit: 0.6, lid: 0.9, smile: -0.4, wide: 0.5, jaw: 0.25,         nod: -0.05, chest: -0.05, lift: 0.9, hand: 0.6, beat: 0.8, tremor: 1, slow: 1.12 },
  shocked:{ brow: 1, tilt: 0.25, lid: 1, jaw: 0.45,                                                nod: -0.06, chest: -0.05, lift: 0.5, hand: 0.5, beat: 0.8 },
  warm:   { brow: 0.3, tilt: 0.25, lid: -0.1, low: 0.55, smile: 0.75, wide: 0.25,                  nod: 0.03, roll: 0.08, chest: 0.01, hand: 0.9, beat: 0.8, slow: 0.95 },
  wry:    { brow: 0.35, tilt: -0.15, lid: -0.3, low: 0.35, smile: 0.4, side: 1,                    nod: -0.05, roll: 0.13, chest: -0.02, hand: 0.8, beat: 0.8 },
  asking: { brow: 0.6, tilt: 0.3, knit: 0.15, lid: 0.2,                                            nod: -0.03, roll: 0.11, chest: 0.05, hand: 0.9, beat: 0.9 },
  menace: { brow: -0.5, tilt: -0.75, knit: 0.5, lid: -0.4, low: 0.3, smile: 0.25, side: 0.8,       nod: 0.09, roll: -0.05, chest: -0.04, hand: 0.7, beat: 1.1, slow: 0.88 },
};

/* how whoever is listening takes it: [from a friend, from a foe] */
export const HEARD = {
  calm: ['calm', 'firm'], firm: ['firm', 'firm'], angry: ['worried', 'angry'], sad: ['sad', 'worried'], worried: ['worried', 'firm'],
  afraid: ['worried', 'firm'], shocked: ['worried', 'firm'], warm: ['warm', 'firm'], wry: ['wry', 'angry'], asking: ['asking', 'firm'], menace: ['firm', 'angry'],
};
export const HEARD_BY = 0.65;   // a listener shows this much of it

/* how someone talks when their words don't say */
export const MANNER = {
  'DARTH VEXIS': 'menace', 'THE IRON MAGISTRATE': 'menace', 'THE INQUISITOR': 'menace', 'THE MARSHAL': 'menace', 'THE OVERSEER': 'menace', 'VX-7': 'calm',
  'BRISK': 'wry', 'ILSA': 'firm', 'YOU': 'firm',
};

/* words that give a line away, each with its weight. The heaviest total wins if it comes to 1 or more; ties go to the first */
const CUES = [
  ['sad', 1.3, /\b(i (should|could) have|i failed|my fault|failed (him|her|them)|buried|(is|was|are|were) (dead|gone)|lost (him|her|them|every|my)|grave|mourn|i am sorry|i'?m sorry|forgive|goodbye|never (came|come) back|rather have)\b/i],
  ['sad', 0.7, /\b(burn(ed|t)|alone|ended|died|fell|remember|twenty years|miss)\b/i],
  ['afraid', 1.3, /\b(help me|please|they'?re coming|scared|afraid|i can'?t|don'?t leave)\b/i],
  ['worried', 1, /\b(something came|something walks|counting (our|foundlings|down)|smoke|is a trap|is burning|be careful|hurry|no time|they took|took (him|her|brisk|rook)|still inside|too late|did not come|on fire|hunts?|trap)\b/i],
  ['angry', 1.3, /\b(you let|on your watch|how dare|traitor|betrayed|liar|lied|murder(ed|er)?|you did this|coward|get out of my)\b/i],
  ['angry', 0.9, /\b(enough|never again|pay for|end (it|him|her|this) here|break him)\b/i],
  ['menace', 1.2, /\b(i will find you|yours will|you will not|kneel|bow|how far .* (have|has) fallen|belongs to|i'?ll fill|weak|step aside)\b/i],
  ['warm', 1.2, /\b(thank you|well done|proud|welcome (home|back)|i knew you'?d|good to see|my (friend|student|brothers)|brought (him|her|them) home|we are home|glad|come back to me|breathe|you did (it|well))\b/i],
  ['warm', 0.6, /\b(good\.|home|together|safe|brother|this is the way)\b/i],
  ['wry', 1.1, /\b(funny|never let you win|years old|not a bucket|who cannot count|do not look at me|i miss the war|packs are fine|so are you|training droids)\b/i],
  ['shocked', 1.2, /\b(what is that|it cannot be|impossible|every one of them\?|that is no|he is alive|you'?re alive)\b|\?!/i],
  ['firm', 0.8, /\b(hold (it|the|this)|fight|stand|go\.|on me|move\.|stay|do not|we (take|go|end)|the way they taught|not for long|break (it|them|the)|show me|open (it|the)|beskar)\b/i],
];
const KEEN = /!/, ASKS = /\?\s*$/;

/* lines whose words don't give them away, by their exact words: mostly the heroes' own, which are short */
export const SAID = {
  'Vexis is a story Master Vael tells to keep us in the dojo.': 'wry',
  'Because I held the steps while she did it.': 'sad',
  'Ilsa did not wait. She opened the temple gate for the Empire.': 'angry',
  'Because you were scared, not cruel. And I need someone who knows the Citadel.': 'warm',
  'It was the thing that had to happen.': 'sad',
  'Then this is the last thing they watch here.': 'angry',
  'Not for long.': 'firm',
  'You said that. I said no.': 'firm',
  'Rook?': 'worried', 'Rook.': 'warm',
  'Get on the ship, Rook.': 'worried',
  'Brakka never answers.': 'worried',
  'Then find out.': 'menace',
  'You switched our chips off, General. The night before the order.': 'shocked',
  'It is an invitation. He wants me to see something. Squad, on me.': 'firm',
  'Not mine. Ours. Nobody here is following an order.': 'warm',
  'I remember.': 'sad',
  'Every one of them?': 'shocked',
  'Together?': 'warm',
  'Nothing is chasing me.': 'wry',
  'This is the Way.': 'firm',
  'He was counting on me.': 'sad',
  'He hits hard.': 'wry', 'Packs are fine.': 'wry',
  'I would rather have him back.': 'sad',
  // Ilsa, and what is said to her and about her (the Jedi's story): short with everybody, and it is how she is fond of them
  'I am here, am I not? Guard up, this time.': 'wry', 'Three somebodies. I will take your left. You always leave it open.': 'wry', 'And Ilsa?': 'worried',
  'He sent you to the gate.': 'shocked', 'And I opened it. Do not look at me like that. Somebody had to stop hiding.': 'sad', 'Leave the book, Seven. Come home.': 'menace',
  'You left it on my hook.': 'warm', 'I was saying goodbye. You were supposed to notice.': 'sad', 'I noticed. I was late.': 'sad',
  '...Fine. That one is yours.': 'wry', 'Do not get used to it.': 'wry', 'From the top. Joss, that means you. One.': 'wry', 'Again! Do it again!': 'warm',
  'No. It was Ilsa\'s.': 'sad', 'She was faster than me. She taught me this.': 'warm', 'To see if you need the third one.': 'wry',
  'Go on. He taught me that the Order always finishes it. Prove him right.': 'angry', 'You dropped your guard.': 'worried', 'I know.': 'warm',
  'They are only children.': 'sad', 'Ilsa is the first one in it.': 'sad', 'I found her on the pilgrim steps. She was counting them.': 'sad',
  'The gate. Ilsa!': 'afraid', 'She was in there. I have to get to her.': 'worried', 'You were nothing when I found you.': 'menace',
  // Aboard the warship, and Kast before the last stair (Act IV: data/warship.js, data/quiet.js)
  'It is empty.': 'worried', 'There you are.': 'menace', 'One of yours is humming already.': 'menace', 'Not this one.': 'firm', 'I will.': 'angry', 'I stopped listening.': 'firm',
  'You shut your dark away behind a door. So did they, with me. Doors get tired.': 'menace', 'They melted your dead to make my hands. Come down and take them back.': 'menace',
  'You were built to hear a voice in the dark, and do as it said.': 'menace', 'Nothing. It is already down there with you.': 'worried', 'Then get off that ship.': 'worried',
  'What is that tune?': 'worried', 'How long have I been doing that?': 'afraid', 'Has he said anything to you?': 'worried', 'He does not have to. It only ever sounds like me, being sensible.': 'sad',
  'So take this. And do not give it back because I ask you nicely.': 'firm', 'When, then?': 'warm', 'When I stop having such good ideas.': 'wry',
  // Vael and the door, and the names out of the book
  'Still hiding them behind you, Oren.': 'menace', 'No! Get in!': 'afraid', 'Then come with me.': 'worried', 'I ran from him once. Let go.': 'warm',
  'I let go of the door.': 'sad', 'I know three of their names now.': 'warm', 'I burned the book. I kept three.': 'sad',
  'Pell? Pell Andry, from Garel?': 'warm', '...How do you know my name?': 'worried', 'Somebody wrote it down.': 'warm',
  'I am Fourteen. Fourteen stays where he is put.': 'sad', 'I was not scared!': 'wry',
  // Rook, and what is said to him and about him (the Mandalorian's story): he is a happy child until he is taken, and again after
  'It\'s right THERE. I can see it from here! Skye doesn\'t need us. Skye, do you need us?': 'warm', 'I AM holding still.': 'warm',
  'That\'s four fingers since last year.': 'warm', 'Four. I measured.': 'warm', 'When you can lift it.': 'warm', 'A Mandalorian.': 'warm',
  'Me too.': 'warm', 'You were knocking.': 'warm', 'I know. The walls are thin.': 'warm', 'Race you to the plate!': 'warm',
  'So I\'ll run MORE!': 'warm', 'I won. You have a jetpack, and I WON.': 'warm', 'Do my line! Do my line!': 'warm',
  'I can see ALL of them from up here! I\'ll tell you which!': 'warm', 'She turns over! Get in, the pair of you.': 'warm',
  'Wait. WAIT. I have to show you something first.': 'warm', 'It SPINS before it jumps! I can SEE it from up here!': 'warm',
  'It WORKED! Did you see? It WORKED!': 'warm', 'It WORKED! Again! Make him do it AGAIN!': 'warm', 'I\'ll knock! Like before!': 'warm',
  'I heard you knock.': 'warm', 'You came and got me.': 'warm', 'You said to.': 'warm', 'I saw your line.': 'warm', 'I saw all of them.': 'warm',
  'You KEPT it!': 'warm', '...Yes.': 'warm', 'I can lift it.': 'warm', 'I see that.': 'warm', '...You do it.': 'warm', 'You knocked back.': 'warm',
  'It means he\'s still there.': 'warm', 'That\'s his.': 'warm', 'He heard.': 'warm',
  'It\'s the coupling. Don\'t say it.': 'wry', 'I said it was going.': 'wry', 'You said it.': 'wry', 'I need ten minutes and nobody talking.': 'wry',
  'Fingers.': 'wry', 'It was bigger.': 'wry', 'You were smaller.': 'wry', 'Your legs are short.': 'wry', 'You cheated. You have a jetpack.': 'wry',
  'Skye says you came down here because you were lost.': 'wry', 'I was passing.': 'wry', 'Skye says nobody passes here.': 'wry',
  'Somebody might be alive.': 'worried', 'There were eleven.': 'worried', 'Was I scared?': 'worried', 'I made something. Don\'t laugh.': 'worried',
  'Rook. You\'re supposed to be on that ship.': 'worried', 'Rook. Get down from there.': 'worried', 'Get DOWN!': 'worried',
  'I can\'t shoot it. It\'s got him in front of it.': 'worried', 'Rook! Catch!': 'worried', 'Don\'t let go.': 'worried',
  'Don\'t touch it! It bites!': 'worried',
  '...Hello?': 'afraid', '...Rook.': 'afraid', 'I\'M UP HERE! GRAB MY HANDS!': 'afraid',
  'It\'s getting on the ship! It\'s getting ON THE SHIP!': 'afraid', 'I\'ve got it! I\'ve got your line!': 'afraid', 'I won\'t! I WON\'T!': 'afraid',
  'You come and get me! You COME AND GET ME!': 'afraid',
  'I still do it. When I can\'t sleep.': 'sad', 'You never said.': 'sad', 'His finding day.': 'sad', 'He cut the line himself.': 'sad',
  'One night I hit the wall to make it stop. It went on till morning.': 'sad', 'It doesn\'t come off. I tried.': 'sad',
  'You missed my finding day.': 'sad',
  'PUT ME DOWN!': 'angry', 'It\'s wearing my SHIP!': 'angry', 'I\'m not his! I told him every day! I\'m not his!': 'angry',
  '...You SAW it?': 'shocked',
};

/* ...and the rest of the cast's, by a few words out of each (enough to know the line by, so a small rewording keeps it) */
export const SAYS = {
  sad: ['thousand years ending', 'the children cry', 'trying to deserve them', 'was carrying children', 'it was burning. Now', 'my old apprentice', 'It is over.', 'Ilsa. No.', 'With the others. He tried', 'The boy asks for you', 'I know what I did', 'nothing left to sell',
    'every visor in the company', 'She never said a word', 'That was the last name', 'will hear it in time', 'a clan once', 'before we were born', 'Every name.'],
  worried: ['gate is open. Nobody', 'He knows we are here', 'has not answered since', 'This time, nobody has', 'not on the manifest', 'Black armour coming', 'pulled our chip records', 'That is an ambush', 'came down the canyon', 'opened that gate', 'on his knees', 'Just find her', 'He is making helmets', 'They are small', 'One missing. Rook', 'digging in the same wrecks', 'has been talking to all three', 'landed an hour ago'],
  angry: ['Look where it got them', 'Out of our beskar', 'took the broker', 'Rook pays for it', 'You took your time', 'melting. Take it back'],
  firm: ['get to the vault first', 'Do not listen to him', 'Then hold this', 'That ship lifts', 'Rook. The ship.', 'Then beat him', 'the barge is ours', 'Fast, loud and together', 'Clear the front first', 'rifles up', 'One squad', 'eyes up', 'you are late, and so is he', 'Pick one each', 'under all of them', 'Leave him to it', 'Later, broker', "Don't argue", 'Bring the boy home', 'we are not following it', 'So do we', 'Rally on me', 'rally on me', 'slower than me', 'remember who you chose'],
  warm: ['then bed. Both of you', 'You built this army', 'I told Ilsa you would', 'Easy, brother', 'I chose the three of you', 'you three asked questions', 'This is why', 'Every time.', '...You came', 'All of them came back', 'It is done. Bring Rook', 'It is done, brother', 'company is yours', 'loyalty for life', 'Come back to the fire', 'because you stayed', 'We will get him back', 'would know that armour', 'yours the day you held', 'Tell him old Ossik', 'put it on, brother'],
  wry: ['want to stretch', 'Let us see if you are one', 'You are on my salvage', 'Then let us knock', 'You miss being shot at', 'complain about the rain', 'twenty-one and good at it', 'a cadet could follow', 'He is better than he looks', 'Do not shoot him', 'This is next time', 'Tarn does not need to win', 'Not today. I have seen', 'keep up'],
  shocked: ['I never once wondered', 'None of them knew it', 'The ship that put the chips in'],
};

const memo = new Map();
export function feelingOf(who, say){
  const k = (who || '') + '|' + say;
  if (memo.has(k)) return memo.get(k);
  let f = SAID[say] || quietFeeling(who, say);
  if (!f && MANNER[who] !== 'menace') for (const n in SAYS) if (!f && SAYS[n].some(w => say.includes(w))) f = n;
  if (!f){
    const sum = {};
    for (const [n, w, re] of CUES) if (re.test(say)) sum[n] = (sum[n] || 0) + w;
    let best = 0.99;
    for (const n in sum) if (sum[n] > best){ best = sum[n]; f = n; }
    if (!f && ASKS.test(say)) f = MANNER[who] === 'menace' ? 'menace' : 'asking';
    if (!f && KEEN.test(say)) f = 'firm';
    f = f || MANNER[who] || 'calm';
  }
  memo.set(k, f);
  return f;
}
