// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOME TELLS THE STORY: who has come to live in each hero's home because of what happened in their campaign, and the place left
// for whoever is gone. Edit the words and the places freely. game/home-folk.js works out who is where and lets you talk to them,
// world/arenas/home-props.js builds the things that are theirs, world/arenas/tython-folk.js stands the people among the rest.
//
// THE IDEA. Everybody has ONE PLACE, with something of theirs in it. Win them over and they are in it. Lose them and the place is
// still there, with a light left on. So the rooms remember what you did, whichever way you chose.
//
// PLACES, by hub. Each one:
//   id       its own name: never change one, and never reorder a list (a co-op card carries them by number)
//   who      the figure (data/cast.js), or `kind` with `seed` (data/temple-folk.js FOLK_LOOKS) and a `name` to talk to it by
//   wing, at [x, z], face [x, z] (a point they look at)     m from the wing's middle
//   nine     one of the nine off the quiet ship, by id (data/the-nine.js), with `mark`: 'eyes' or 'hands', what the ash road left on them
//   does     stand (if nothing is said) · sit: with `high` m of seat · kneel · hammer · write · work (hands busy, at `hand` m) · drill · knock
//   props    what is theirs, there in every stage: [kind, x, z, turn, options] (home-props.js PROPS)
//   stages   who is there and when. The LAST one that is true holds, but one with `win` beats them all. A stage can change any
//            field above, and has
//     after    the chapter (or chapters) that must be behind you, from the hero's record (game/keepsakes.js: it outlives NEW GAME)
//     until    ...and one that must not be     win: [from, to]   between the two, by the campaign you are in the middle of
//     if       { choice: answer }
//     gone     nobody is there. `look` names the place, and what is said there is the hero's own
//     with     others who come with them: entries as in data/temple-folk.js
//     say      what they have to say, one to a tap: a line, or a short exchange [[who, line], …] (YOU: the hero)
//     news     { task, say }: the step it puts on the questline (game/hub-growth.js), and the guide's word on it
//     id       a name for others to go by: data/temple-folk.js `yields` (away once it holds) and `or` (there once it holds)

import { NELL_LOOK } from './quiet.js';
import { ACADEMY_PLACES } from './home-academy.js';

export const YOU = 'YOU';
const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', TARN = 'TARN ODO', SERA = 'SERA QUILL', KAST = 'GENERAL KAST', VEXIS = 'DARTH VEXIS';
const ARMORER = 'THE ARMORER', KAEL = 'KAEL VARR', SKYE = 'SKYE', BRAKKA = 'BRAKKA', ROOK = 'ROOK', OSSIK = 'OSSIK VANE', MAG = 'THE IRON MAGISTRATE', NELL = 'NELL';
const CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', BRISK = 'BRISK', HAMMER = 'HAMMER', VORN = 'CAPTAIN VORN', BROTHER = 'YOUR BROTHER', STAVE = 'STAVE', RUNG = 'RUNG', COG = 'COG';

const RAIL = [-36.2, -9], HER = [-31.6, -9.4], CELL = [-20, -20], STAND = [13.2, -3.4];

// Brakka's five: three of them sit where the covert's own foundlings do once they are home (data/temple-folk.js), so until then they are hers alone
const FIVE = [[-4, -24, 0], [0, -23.4, 1], [4, -24, 2], [2.2, -21.6, 3], [-2.2, -21.8, 1]].map(([x, z, seed], i) => ({ kind: 'foundling', x, z, toward: [x, -30], kneel: true, seed, ...(i < 3 ? { ruin: 'home' } : {}) }));
/* the ones with no name in data/cast.js: figures as that file has them, one picked by `seed` */
const smith = (head, skin, robe, tunic, build) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { robe: 'none', ...head }, palette: { skin, hair: 0x3a332c, robe, tabard: 0x4a3426, tunic }, build } } });
const odd = (cloth, variant) => ({ kind: 'foe', t: { model: 'clone', color: 0xd8dadc, eye: 0x5ab8ff, cloth }, variant });
export const KINDS = {
  nell: [{ kind: 'hero', as: 'jedi', look: { jedi: NELL_LOOK }, scale: 0.66 }],
  smith: [smith({ hair: 'bald', beard: 'full' }, 0x8a5536, 0x3a3230, 0x7c6a58, { bulk: 1.12, shoulders: 1.08 }), smith({ hair: 'short', beard: 'stubble' }, 0xe0ac86, 0x2e3236, 0x8a7a66, { bulk: 1.04 })],
  hers: [{ kind: 'foe', t: { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f63c4 }, variant: 0 }, { kind: 'foe', t: { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2f63c4 }, variant: 1 }],   // (General Kast's company, in its blue)
  odds: [odd(0xb0552a, 4), odd(0x4c7a52, 0), odd(0x7a7c80, 2)],   // (Odds, Half and Tin: data/the-list.js)
};

export const PLACES = {
  academy: ACADEMY_PLACES,   // the Sith's (data/home-academy.js)
  /* ================= THE HIDDEN TEMPLE: the Ledger of Names ================= */
  temple: [
    { id: 'vael', who: VAEL, wing: 'hall', at: [-6.6, 14.6], face: [0, 20], props: [['mat', -8.2, 13.2, 0.6]],
      stages: [
        { say: ['That lamp is an old habit. You leave it lit, and it says somebody is expected back.', 'If you want a fight you will lose, Ilsa is in the training wing.'] },
        { after: 'siege', say: ['Jedha burned, and it is still quiet here. I have not got used to that.', 'I keep counting who is home. It is a short count.'] },
        { after: 'trial-first', say: ['Tarn says you held. From Tarn, that is a long speech.', 'Go and sit in the archives a while. Tarn will pretend not to want company.'] },
        { after: 'trial-first', if: { tarn: 'struck' }, say: ['I have known Tarn Odo since before you were born. I keep starting to tell him things.', 'I am not going to shout at you. I shouted at Vexis.'] },
        { after: 'trial-acrobat', if: { sera: 'struck' }, say: ['A year in a cell, and it was not the Empire that killed her.', 'I told her to hide and wait. She was right to be angry with me.'] },
        { after: ['trial-acrobat', 'trial-knight'], say: ['Three masters under one roof. I had stopped hoping for one.', 'I still light it. There is one more I am waiting for.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { tarn: 'struck' }, say: ['Two masters under one roof. It should have been three.', 'I still light it. There is one more I am waiting for.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { sera: 'struck' }, say: ['Two masters under one roof. It should have been three.', 'The children from the pens ask me where she is. I say that I do not know. It is the first lie I have told them.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { tarn: 'struck', sera: 'struck' }, say: ['I sent you out to bring three of them home. I have one.', 'I still light it. I have stopped telling people who it is for.'] },
        { after: 'trial-knight', if: { general: 'struck' }, say: ['Rhenna Kast held that line for nine days, and never once asked me where I was. I keep hearing it.', 'Her men walked past me without a word. I did not know what to tell them.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { general: 'struck', tarn: 'spared', sera: 'spared' }, say: ['Two masters under one roof. It should have been three.', 'I still light it. Her men asked me who it is for. I said it is for anybody.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { general: 'struck', tarn: 'struck', sera: 'spared' }, say: ['I sent you out to bring three of them home. I have one.', 'I still light it. I have stopped telling people who it is for.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { general: 'struck', tarn: 'spared', sera: 'struck' }, say: ['I sent you out to bring three of them home. I have one.', 'I still light it. I have stopped telling people who it is for.'] },
        { after: ['trial-acrobat', 'trial-knight'], if: { general: 'struck', tarn: 'struck', sera: 'struck' }, say: ['I sent you out to bring three of them home. You came back by yourself three times.', 'I made Vexis, and I thought I had learned something from it.'] },
        { win: ['mustafar', ['chains', 'knight-chair']], gone: true, look: 'VAEL\'S LAMP', props: [['mat', -8.2, 13.2, 0.6, { robe: true }]],
          say: ['His lamp is still lit. Sera fills it every morning, and nobody asked her to.', 'He folded his robe before he went. He knew.'],
          news: { task: 'See the place Vael left', say: 'Vael\'s lamp is still burning in the Grand Hall. Go and see it before we fly.' } },
        { win: ['mustafar', ['chains', 'knight-chair']], if: { sera: 'struck' }, gone: true, look: 'VAEL\'S LAMP', props: [['mat', -8.2, 13.2, 0.6, { robe: true }]],
          say: ['His lamp is still lit. The children from the pens take turns to fill it.', 'He folded his robe before he went. He knew.'],
          news: { task: 'See the place Vael left', say: 'Vael\'s lamp is still burning in the Grand Hall. Go and see it before we fly.' } },
        { after: 'chains', say: ['I told all of you not to come for me. Thank you for not listening.', 'I watched the lamp for years. I never thought it would be lit for me.'],
          news: { task: 'Find Vael by his lamp', say: 'I am by my lamp, in the Grand Hall. Somebody kept it lit. Come and sit.' } },
        // the four ways it ended
        { after: 'exegol', if: { ilsa: 'spared', vexis: 'vael' }, wing: 'trophies', at: [-16.4, -18.2], face: CELL, does: 'sit', high: 0.5, props: [['stool', -16.4, -18.2, 0, { high: 0.5 }]],
          say: ['I sit here in the evenings and talk. Some nights he answers.', 'Tonight he asked who keeps the lamp now. I told him it is a list.'],
          news: { task: 'Find Vael in the trophy hall', say: 'I am in the trophy hall most evenings now. There is somebody there I talk to.' } },
        { after: 'exegol', if: { ilsa: 'spared', vexis: 'ended' }, at: [-6.9, 14.3], face: [-8.2, 13.2], does: 'kneel',
          say: ['He was nine when I found him. I am allowed to miss that boy.', 'Sit with me, if you like. You do not have to say anything.'],
          news: { task: 'Sit with Vael by his lamp', say: 'I am by my lamp. It is lit for somebody who is not coming. Come and sit with me.' } },
        { after: 'exegol', if: { ilsa: 'struck', vexis: 'vael' }, gone: true, look: 'VAEL\'S LAMP',
          say: ['He took Vexis away that night, and he did not say where.', 'I fill it myself now.'],
          news: { task: 'See Vael\'s lamp', say: 'There is a lamp in the Grand Hall that is still waiting for somebody.' } },
        { after: 'exegol', if: { ilsa: 'struck', vexis: 'ended' }, wing: 'training', at: [-14.6, -13.4], face: [-6, -20], props: [],
          say: [[[VAEL, '...'], [YOU, 'Say it.'], [VAEL, 'You teach them well.']], [[VAEL, 'She used to stand where you stand.'], [YOU, 'I know.']]],
          news: { task: 'Find Vael in the training wing', say: 'I have been watching the class. Come and find me in the training wing.' } },
        // the night before Mustafar: he is packed, and by the ship already (stages are only ever added at the end: what has been told is kept by number)
        { win: ['jakku', 'mustafar'], wing: 'landing', at: [-5.2, -13.2], face: [0, -9], props: [['crate', -6.9, -14.1, 0.5, { high: 0.56 }]],
          say: ['I have not packed a bag in eight years. It took me four minutes.', 'I found him, and I trained him. So I am coming, and you may argue on the way.', [[YOU, 'You could stay. They need you here.'], [VAEL, 'They need you here. I am only old.']]],
          news: { task: 'Speak to Vael by the ship', say: 'I am down by the ship already. I did not want to be talked out of it.' } },
        // and for a Knight who went to Vexis in her place (data/knight-road.js): he is home, and it isn't all right
        { after: 'knight-chair', if: { cross: 'went' }, say: ['Tarn cut me down and carried me out. I asked him to stop twice.', 'Somebody kept it lit. I have not asked who.'] },
        { after: 'knight-chair', if: { cross: 'went', tarn: 'struck' }, say: ['Kast cut me down and had me carried out. I asked them to stop twice.', 'Somebody kept it lit. I have not asked who.'] },
        { after: 'knight-chair', if: { cross: 'went', tarn: 'struck', general: 'struck' }, say: ['The clones cut me down and carried me out. I asked them to stop twice.', 'Somebody kept it lit. I have not asked who.'] },
        { after: 'knight-hall', if: { cross: 'went', chair: 'sat' }, gone: true, look: 'VAEL\'S LAMP',
          say: ['He is out on the road most nights. He fills it before he goes.', 'He nods to me. He has not said my name yet.'],
          news: { task: 'See Vael\'s lamp', say: 'There is a lamp in the Grand Hall, and somebody has filled it.' } },
        { after: 'knight-steps', if: { cross: 'went', chair: 'broke' }, say: ['I sit here, and you may sit there. That is as far as I have got.', 'Nine of them go past in the morning. Somebody is always counting.'],
          news: { task: 'Sit across from Vael', say: 'I am by my lamp in the mornings. I cannot tell you that I will have anything to say.' } },
      ] },

    { id: 'ilsa', who: ILSA, wing: 'training', at: HER, face: [-28, -9.4], props: [['rail', ...RAIL, Math.PI / 2, {}]],
      stages: [
        { does: 'drill', until: 'last-lesson', say: ['Best of three? You have never made it to three.', 'You keep dropping your left hand. I am only telling you because it is getting boring.'] },
        { after: 'last-lesson', gone: true, look: 'ILSA\'S HOOK', props: [['rail', ...RAIL, Math.PI / 2, { gave: true }]],
          say: ['She hung her blade on my hook and went out. I thought she had been careless.', 'Hers is the empty one. Nobody has the heart to take the name down.'],
          news: { task: 'See Ilsa\'s hook in the training wing', say: 'Ilsa\'s hook is empty. The younglings keep asking whose it is. Go and look, when you can bear to.' } },
        { after: 'chase', if: { ilsa: 'spared' }, at: [-32.4, -5.6], face: [-24, -5.6], does: 'sit', high: 0.5, props: [['rail', ...RAIL, Math.PI / 2, { gave: true }], ['bench', -32.4, -5.6, Math.PI / 2]],
          say: ['They go quiet when I walk past. I would too.', 'You left my name up. I do not know what to do with that.'],
          news: { task: 'See who is sitting in the training wing', say: 'Ilsa is in the training wing. Nobody is talking to her yet. Somebody should.' } },
        { after: 'exegol', if: { ilsa: 'spared' }, id: 'teach', at: [-6, -23.4], face: [-6, -18], does: 'stand', props: [['rail', ...RAIL, Math.PI / 2, { back: true }]],
          say: ['Two, and wait. Nobody likes the wait. That is why it works.', 'One of them asked if I was ever bad. I said yes, and they said all right, and went on.', 'My blade is back on its own hook. Yours can have the other one.'],
          news: { task: 'Watch Ilsa teach', say: 'There is a class on the training grounds, and Ilsa is taking it. Go and watch.' } },
        { after: 'chase', if: { ilsa: 'struck' }, gone: true, look: 'ILSA\'S HOOK', props: [['rail', ...RAIL, Math.PI / 2, { gave: true, lamp: true }]],
          say: ['Somebody has left a light under it. Vael, I think. He has not said.', 'The younglings asked whose it was. I told them, and what the wait is for.'],
          news: { task: 'See Ilsa\'s hook in the training wing', say: 'Somebody has put a light under Ilsa\'s hook. I do not think it should be taken away.' } },
        { after: 'knight-steps', if: { ilsa: 'spared', cross: 'went', chair: 'broke' }, at: [-32.4, -5.6], face: [-24, -5.6], does: 'sit', high: 0.5, props: [['rail', ...RAIL, Math.PI / 2, { gave: true }], ['bench', -32.4, -5.6, Math.PI / 2]],
          say: ['Harl asked where I had been. I said that I was late.', 'You went in my place. I do not know what to do with that either.'] },
      ] },

    { id: 'tarn', who: TARN, wing: 'archives', at: [13.82, -3.4], face: STAND, does: 'write', hand: 1.4, props: [['lectern', ...STAND, Math.PI / 2, { book: 'none' }]],
      stages: [
        { after: 'trial-first', if: { ledger: 'saved' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger' }]],
          say: ['Fourteen names on this page. I read them out loud. Somebody should.', 'I held a door for twenty years. A book is heavier.'],
          news: { task: 'See the Ledger in the archives', say: 'Tarn has set the Ledger on a stand in the archives, and has not left it since.' } },
        { after: 'trial-first', if: { ledger: 'burned' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 0 }]],
          say: ['You burned it. I might have. So I am writing down the ones I remember.', 'It is a clean book. I do not like how clean it is.'],
          news: { task: 'See what Tarn is writing', say: 'Tarn has started a new book in the archives. Go and see what is in it.' } },
        { after: 'trial-acrobat', if: { ledger: 'saved' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 3 }]],
          say: ['I put a mark by the ones who are home. I ran out of page for them today. Good.', 'Pell found the right line before I did.'] },
        { after: 'trial-acrobat', if: { ledger: 'burned' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 6 }]],
          say: ['Pell came and told me a name this morning. Then the others did. Look at it now.', 'They tell me their own names. That is a better way to fill a book.'] },
        { after: 'trial-acrobat', if: { ledger: 'saved', tarn: 'spared', sera: 'struck' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 3 }]],
          say: ['Sera Quill is on this page. I do not know what mark to put by her.', 'I put my lightsaber down in front of you once. I think about that.'] },
        { after: 'trial-acrobat', if: { ledger: 'burned', tarn: 'spared', sera: 'struck' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 6 }]],
          say: ['I wrote Sera Quill in the new book. I did not know what to write after it.', 'I put my lightsaber down in front of you once. I think about that.'] },
        { after: 'trial-knight', if: { ledger: 'saved', tarn: 'spared', general: 'struck' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 3 }]],
          say: ['Kast and I were knighted the same spring. She was the better of us. Ask anybody.', 'I put my lightsaber down in front of you once, too. I think about that.'] },
        { after: 'trial-knight', if: { ledger: 'burned', tarn: 'spared', general: 'struck' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 6 }]],
          say: ['Kast and I were knighted the same spring. I wrote her name in here this morning.', 'I put my lightsaber down in front of you once, too. I think about that.'] },
        { win: ['mustafar', 'chase'], if: { ledger: 'saved', tarn: 'spared' }, does: 'stand',
          say: ['She took it off this stand. I was ten steps away.', 'I know most of it by heart. Most is not enough. Get it back.'],
          news: { task: 'Go to Tarn in the archives', say: 'The Ledger is gone from its stand. Go and speak to Tarn.' } },
        { after: 'exegol', if: { ledger: 'saved' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 9, glow: true }]],
          say: ['Another one came home this week. I leave a space by each name, for who they turn out to be.', 'When it is full of marks, I am going to sleep for a month.'] },
        { after: 'exegol', if: { ledger: 'burned' }, props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 18 }]],
          say: ['Some nights I remember another name, and I get up and write it down.', 'There are children out there nobody is looking for. So we look at everybody.'] },
        // he died at the refuge, by your hand: the stand is there, and nobody is at it
        { after: 'trial-first', if: { tarn: 'struck', ledger: 'saved' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger' }]],
          say: ['Tarn would have read these out loud. Nobody does.', 'Vael put the Ledger here himself. He said it was always going to need a keeper.'],
          news: { task: 'See the stand in the archives', say: 'I have put the Ledger on a stand in the archives. Tarn was going to look after it. Go and see it.' } },
        { after: 'trial-first', if: { tarn: 'struck', ledger: 'burned' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 0 }]],
          say: ['A new book, and nobody to write in it. Tarn knew some of the names by heart.', 'I burned the first one. Then I killed the man who remembered it.'],
          news: { task: 'See the stand in the archives', say: 'There is a clean book on a stand in the archives. Tarn was going to fill it. Go and see it.' } },
        { win: ['mustafar', 'chase'], if: { tarn: 'struck', ledger: 'saved' }, gone: true, look: 'TARN\'S STAND',
          say: ['Ilsa took it off this stand. There was nobody here to stop her.', 'I know whose job that was. I know why he was not here.'],
          news: { task: 'See the stand in the archives', say: 'The Ledger is gone from its stand. Nobody was watching it.' } },
        { after: 'exegol', if: { tarn: 'struck', ledger: 'saved' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 9, glow: true }]],
          say: ['Pell makes the marks now, one for each of them who comes home.', 'Pell asked me who used to do this. I said nobody got the chance.'] },
        { after: 'exegol', if: { tarn: 'struck', ledger: 'burned' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 18 }]],
          say: ['The children write their own names in it. They left the first line empty.', 'I asked who the first line was for. Pell said I knew.'] },
        // what the ashes had in them, on the way to Return to Jedha
        { win: ['open-door', 'return'], if: { ledger: 'saved', tarn: 'spared' }, does: 'stand', props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 3 }]],
          say: ['I went back through what we pulled out of the archive\'s ashes. This was under the rest. Look at the floor plan.', 'He never came to Jedha for the Ledger. There is a gate under our dais. I grew up on top of it.'],
          news: { task: 'See what Tarn found in the ashes', say: 'Tarn has been through the ashes from the old archive, and has gone very quiet. You should see it.' } },
        { win: ['open-door', 'return'], if: { ledger: 'burned', tarn: 'spared' }, does: 'stand', props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 6 }]],
          say: ['I went back through what was left of the archive, for names. I found a floor plan.', 'He never came to Jedha for the Ledger. There is a gate under our dais. I grew up on top of it.'],
          news: { task: 'See what Tarn found in the ashes', say: 'Tarn has been through the ashes from the old archive, and has gone very quiet. You should see it.' } },
        { win: ['open-door', 'return'], if: { tarn: 'struck', ledger: 'saved' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'ledger', marks: 3 }]],
          say: ['Sera left a floor plan on the stand. It was in the archive\'s ashes. There is a gate drawn under the dais.', 'Tarn grew up in that temple. He would have known what he was looking at.'],
          news: { task: 'See what Sera found in the ashes', say: 'Sera has been through the ashes from the old archive. She left something on the stand. You should see it.' } },
        { win: ['open-door', 'return'], if: { tarn: 'struck', ledger: 'burned' }, gone: true, look: 'TARN\'S STAND', props: [['lectern', ...STAND, Math.PI / 2, { book: 'new', n: 6 }]],
          say: ['Sera left a floor plan on the stand. It was in the archive\'s ashes. There is a gate drawn under the dais.', 'Tarn grew up in that temple. He would have known what he was looking at.'],
          news: { task: 'See what Sera found in the ashes', say: 'Sera has been through the ashes from the old archive. She left something on the stand. You should see it.' } },
      ] },

    { id: 'sera', who: SERA, wing: 'hall', at: [26.4, -8.6], face: [24.2, -7.2], does: 'sit', high: 0.5, props: [['bench', 26.4, -8.6, -1]],
      stages: [
        { after: 'trial-acrobat', say: ['I count them twice. Every night. I will stop when I have been wrong in the good direction.', 'This one wants to know if you can fall off the big statue. I said ask.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }],
          news: { task: 'Meet Sera and the children', say: 'Sera is in the Grand Hall, with the children from the pens. She has not let them out of her sight.' } },
        { after: 'trial-acrobat', if: { tarn: 'struck' }, say: ['You told me about Tarn yourself. That is the only reason I am still talking to you.', 'The children sleep on this side of the hall. I picked the side.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }],
          news: { task: 'Meet Sera and the children', say: 'Sera is in the Grand Hall, with the children from the pens. She has not let them out of her sight.' } },
        { after: ['trial-acrobat', 'trial-knight'], if: { general: 'struck' }, say: ['Her men sleep across this doorway now. The children think it is a game. I have not told them who it is meant to keep out.', 'You have never once lied to me about it. I keep trying to make that count for something.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }] },
        { after: 'exegol', say: ['Tarn teaches them to hold. I teach them to fall and get up again. We argue about which comes first.', 'I only count them once now. Most nights.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }, { kind: 'youngling', x: 23.2, z: -6.2, toward: [26.4, -8.6], kneel: true, seed: 3 }] },
        { after: 'exegol', if: { tarn: 'struck' }, say: ['I teach them to fall and get up again. Tarn would have taught them not to fall. I do not know how to do his half.', 'I only count them once now. Most nights.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }, { kind: 'youngling', x: 23.2, z: -6.2, toward: [26.4, -8.6], kneel: true, seed: 3 }] },
        // she died in the yard of the prison, by your hand: the bench is there, and the children still come to it
        { after: 'trial-acrobat', if: { sera: 'struck' }, gone: true, look: 'THE CHILDREN FROM THE PENS',
          say: ['They were told she would be here. They wait by the bench.', 'One of them counts the others, twice, every night. She showed them how.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }],
          news: { task: 'See the children from the pens', say: 'The children from the pens are in the Grand Hall. They have picked a bench, and they will not leave it. Go and see them.' } },
        { after: 'exegol', if: { sera: 'struck' }, gone: true, look: 'THE CHILDREN FROM THE PENS',
          say: ['One of them asked me if she is coming back. I said no. Then I was asked how I knew.', 'They teach each other to fall now. They are not very good at the getting up.'],
          with: [{ kind: 'youngling', x: 24.0, z: -8.0, toward: [26.4, -8.6], kneel: true, seed: 1 }, { kind: 'youngling', x: 24.9, z: -6.6, toward: [26.4, -8.6], kneel: true, seed: 2 }, { kind: 'youngling', x: 23.2, z: -6.2, toward: [26.4, -8.6], kneel: true, seed: 3 }] },
      ] },

    { id: 'kast', who: KAST, wing: 'council', at: [-5.2, -13.8], face: [0, 0],
      stages: [
        { after: 'trial-knight', say: ['Twelve chairs, a table and a roof. On Hoth I had a trench.', 'Forty children slept through the night. My sergeant came to tell me twice.'],
          news: { task: 'Find General Kast in the council chamber', say: 'General Kast has come home with us. She is in the council chamber, looking at the chairs as if they might move.' } },
        { after: 'trial-knight', if: { tarn: 'struck' }, say: ['Tarn Odo and I were knighted the same spring. This would have been his chair.', 'I follow people who have done worse. I have never liked it.'],
          news: { task: 'Find General Kast in the council chamber', say: 'General Kast has come home with us. She is in the council chamber, standing behind a chair that was meant for Tarn.' } },
        { after: ['trial-knight', 'trial-acrobat'], if: { sera: 'struck' }, say: ['Quill lived through a year of that prison. She did not live through you.', 'I have put a guard on the children\'s door. You can guess who it is for.'],
          news: { task: 'Find General Kast in the council chamber', say: 'General Kast is in the council chamber. She has heard about Sera, and she wants to look at you.' } },
        { after: ['trial-knight', 'trial-acrobat'], if: { tarn: 'struck', sera: 'struck' }, say: ['Tarn. Quill. I am the third one on that list, am I not?', 'I sleep with my blade on my belt. I did that on Hoth, too.'],
          news: { task: 'Find General Kast in the council chamber', say: 'General Kast is in the council chamber. She is standing where she can see the door.' } },
        { win: ['mustafar', ['chains', 'knight-chair']], if: { general: 'spared' }, say: ['He should be standing here, not me. I will keep it warm, and I will hate it.', 'I have left worse places with fewer people. We are going to get him.'] },
        { after: 'exegol', say: ['They ask me when the war is over. I tell them to ask you.', 'I sat down in one of those chairs yesterday. Do not tell Tarn.'] },
        { after: 'exegol', if: { tarn: 'struck' }, say: ['They ask me when the war is over. I tell them to ask you.', 'I sat down in one of those chairs yesterday. Not his.'] },
        // she died in the hangar on Hoth, by your hand: her men stand where she would have
        { after: 'trial-knight', if: { general: 'struck' }, gone: true, look: 'GENERAL KAST\'S PLACE',
          say: ['Two of her men stand here, in turns. Nobody gave the order.', 'I asked one of them to sit down. He looked at my hands.'],
          with: [{ kind: 'hers', x: -6.1, z: -14.2, toward: [0, 0], seed: 0 }, { kind: 'hers', x: -4.3, z: -14.6, toward: [0, 0], seed: 1 }],
          news: { task: 'See who is standing guard in the council chamber', say: 'There are two troopers in the council chamber, guarding a place where nobody is. I did not ask them to. Go and see them.' } },
        { after: 'exegol', if: { general: 'struck' }, gone: true, look: 'GENERAL KAST\'S PLACE',
          say: ['They still stand here. I asked them how long. They said until the war is over.', 'Forty children got off that ice because of her. They ask me what she was like. I only knew her for a day.'],
          with: [{ kind: 'hers', x: -6.1, z: -14.2, toward: [0, 0], seed: 0 }, { kind: 'hers', x: -4.3, z: -14.6, toward: [0, 0], seed: 1 }] },
        { after: 'knight-chair', if: { cross: 'went' }, say: ['I let you by on that road. Nobody here has asked me about it, so they all know.', 'I said that I would have to ask about you. I am still asking.'] },
        { after: 'knight-chair', if: { cross: 'went', general: 'struck' }, gone: true, look: 'GENERAL KAST\'S PLACE',
          say: ['Her men let me by on that road. Nobody here has asked them about it, so they all know.', 'They still keep her place. I do not stay long.'],
          with: [{ kind: 'hers', x: -6.1, z: -14.2, toward: [0, 0], seed: 0 }, { kind: 'hers', x: -4.3, z: -14.6, toward: [0, 0], seed: 1 }] },
      ] },

    { id: 'vexis', who: VEXIS, wing: 'trophies', at: CELL, face: [-16.4, -18.2], empty: true, r: 4.4,
      stages: [
        { after: 'exegol', if: { ilsa: 'spared', vexis: 'vael' }, does: 'stand', props: [['cell', ...CELL, 0, { col: 0x8fd0ff, high: 4.1 }]], rival: true,
          say: ['He talks. I have not told him to stop.', 'You switched it off. I had my eyes shut. I heard it go out.', 'Go away, Knight. He will be here soon.'] },
      ] },

    // (Six, in Ilsa's place on the training grounds: only for a Knight who went to the Citadel and came back with all of them)
    { id: 'six', who: 'SIX', wing: 'training', at: [-6, -23.4], face: [-6, -18], empty: true,
      stages: [
        { after: 'knight-steps', if: { cross: 'went', chair: 'broke' }, does: 'stand',
          say: ['They stand as if somebody is going to shout. I am trying to stop that.', 'Harl says that the wait is too long. Harl is right.', 'Nobody locks anything here. I still go round and look.'],
          news: { task: 'See who is on the training grounds', say: 'There are nine more on the training grounds than there were, and somebody is teaching them. Go and watch.' } },
      ] },
  ],

  /* ================= THE HIDDEN COVERT: the broken covert ================= */
  covert: [
    { id: 'armorer', who: ARMORER, wing: 'forge', at: [-7.7, 19.02], face: [-7.7, 21], does: 'hammer', hand: 1.36, quiet: true, stages: [{}] },

    { id: 'rook', who: ROOK, wing: 'clan', at: [-10.4, -25.2], face: [-5, -18], props: [['slate', -12.0, -26.6, 0.5, {}]],
      stages: [
        { after: 'finding', does: 'knock', wears: 'bucket',
          say: ['Three knocks means it is ME. Four means somebody else is pretending.', 'I am on eleven days without breaking anything. The Armorer is counting too.', 'When do I get a real one? Is it today? I can wait. Is it today?'] },
        { win: ['refuge', 'exegol'], gone: true, look: 'ROOK\'S CORNER', props: [['slate', -12.0, -26.6, 0.5, { stopped: true, lamp: true }]],
          say: ['His count stops at eleven. Nobody has wiped it.', 'It is too quiet in here. He would have knocked on something by now.'],
          news: { task: 'See Rook\'s corner in the clan hall', say: 'His slate is still in the clan hall. I have told everyone to leave it as it is.' } },
        { after: 'exegol', does: 'knock', wears: 'own', props: [['slate', -12.0, -26.6, 0.5, { days: 3, own: true }]],
          say: ['It is mine. It has my arrow on it. I have slept in it. I am going to do it again.', 'You can knock on it. Go on. It does not hurt. Do it again!', 'I broke a plate, so it is only three days. But I told her myself.'],
          with: [{ kind: 'foundling', x: -8.9, z: -23.6, toward: [-10.4, -25.2], seed: 2 }],
          news: { task: 'Find Rook in the clan hall', say: 'He is in the clan hall. You will hear him before you see him.' } },
      ] },

    { id: 'kael', who: KAEL, wing: 'pit', at: [-13.6, 9.6], face: [-6, 4],
      stages: [
        { after: 'trial-first', say: ['I walked out of that door once. It is heavier coming back in.', 'You left your left side open the whole fight. I was being polite.'],
          news: { task: 'Find Kael in the sparring pit', say: 'Kael Varr has come back. He is in the sparring pit, standing by the door, in case.' } },
        { after: 'exegol', say: ['They gave me a bunk. I unpacked.', 'The small ones want to know how I left. I tell them how I came back.'] },
      ] },

    { id: 'skye', who: SKYE, wing: 'hangar', at: [12.3, -4.05], face: [11.4, -3.6], does: 'work', hand: 1.22, props: [['engine', 11.4, -3.6, 2.03]],
      stages: [
        { after: 'trial-acrobat', say: ['You fly like you walk. Heavy. I am fixing the ship. I cannot fix you.', 'A year in a cell, and what I missed was the smell of this.'],
          news: { task: 'Find Skye in the hangar', say: 'Skye went straight to the hangar. She has already taken something apart.' } },
        { after: 'exegol', say: ['I fly patrol at dawn. Nobody asked me to. I just like being the one who sees it first.', 'If you scratch her again I will know. I always know.'] },
      ] },

    { id: 'nell', kind: 'nell', name: NELL, wing: 'hangar', at: [14.6, -1.6], face: [12.4, -3.8], does: 'sit', high: 0.62, props: [['crate', 14.6, -1.6, 0.5, { high: 0.62 }]],
      stages: [
        { after: 'mustafar', say: ['Skye says I can sit in it. Not touch. Sit.', 'Rook knocked back. Every time. I told Skye that is how you know somebody is there.'],
          news: { task: 'See who is helping Skye', say: 'Ossik\'s girl is in the hangar with Skye. Skye says she is in the way. Skye has not sent her off.' } },
        { after: 'exegol', say: ['Skye said maybe. Maybe is nearly yes.', 'I know what every switch does. I am not allowed to say which ones I tried.'] },
      ] },

    { id: 'ossik', who: OSSIK, wing: 'hangar', at: [18.6, -21.4], face: [12, -16], props: [['supplies', 21, -22.6, 0.3]],
      stages: [
        { after: 'mustafar', if: { ossik: 'trusted' }, say: ['Ten years I sold you jobs. These crates are free. Do not get used to it. No. Do.', 'You told me you would bring her home, and you had no reason to. I have not worked out what to do with that.'],
          news: { task: 'Find Ossik in the hangar', say: 'Ossik Vane is in our hangar, with crates he says are paid for. I have checked. They are.' } },
        { after: 'exegol', if: { ossik: 'marked' }, at: [26.4, -26.6], face: [18, -20], props: [['supplies', 28.6, -28, 0.3], ['board', 23.4, -29.4, 0, { title: 'THE CLAN\'S LIST', rows: ['DAR KESH', 'THE HOUNDMASTER', 'VX-7', 'OSSIK VANE'], struck: [0, 1, 2] }]],
          say: ['I put the crates down and I go. That is the arrangement.', 'I look at that board every time. I would not take it down either.'],
          news: { task: 'See who has come to the hangar', say: 'Ossik Vane brings our supplies now, and will not be thanked. His name is still on the list. He knows.' } },
      ] },

    { id: 'brakka', who: BRAKKA, wing: 'clan', at: [7.5, -25.5], face: [0, -24],
      stages: [
        { after: 'trial-knight', say: ['Five of them. They come at bedtime from five sides. I have fought worse odds. I have not fought better ones.', 'There were three cuts in that horn. I am thinking about the fourth.'],
          with: FIVE,
          news: { task: 'Meet Brakka\'s foundlings', say: 'Brakka has the hearth in the clan hall, and five small foundlings have Brakka.' } },
        { after: 'exegol', say: ['Sixteen now. I have taught them to line up. It lasts about as long as it takes to say it.', 'Rook has told them all how it went. He was braver each time. I have not corrected him.'],
          with: FIVE },
      ] },

    { id: 'smiths', kind: 'smith', seed: 0, name: 'A SMITH FROM CALDUS', wing: 'forge', at: [18.6, 9.2], face: [18.6, 5], does: 'hammer',
      stages: [
        { after: 'exegol', if: { smiths: 'freed' }, props: [['plates', 18.6, 8.5, 0], ['plates', 21.4, 8.5, 0, { red: true }]],
          with: [{ kind: 'smith', x: 21.4, z: 9.2, toward: [21.4, 5], hammer: true, seed: 1 }],
          say: ['I made small helmets for two years with a chain on. This one is for a child who asked for it.', 'She does not say much, your Armorer. On the first day she gave me her second hammer. That was enough.'],
          news: { task: 'Meet the smiths from Caldus', say: 'Two of the smiths you walked off the ice have found us. They work at my forge now.' } },
        { after: 'mustafar', if: { smiths: 'buried' }, gone: true, look: 'THE COLD BENCH', props: [['plates', 20, 8.4, 0, { mould: true }]], at: [20, 8.4], face: [20, 12],
          say: ['A mould for a small head. It was aboard when we climbed.', 'The Armorer has never moved it, and she has never asked me.'],
          news: { task: 'See the cold bench at the forge', say: 'There is something from Caldus on the cold bench. I have not lit a fire under it.' } },
      ] },

    { id: 'magistrate', who: MAG, wing: 'vault', at: [21, -11], face: [14, -6], empty: true, r: 4.4,
      stages: [
        { after: 'exegol', if: { magistrate: 'judged' }, props: [['cell', 21, -11, 0, { col: 0xffb35a, iron: true }]], rival: true,
          say: ['They come down, they look, and they go. Not one of them has asked me why.', 'That boy knocks on the bars as he goes by. Three times.', 'You were right to be afraid of me. What are you now?'],
          news: { task: 'See who is in the vault', say: 'Every clan that comes up the canyon goes down to the vault to look at him once. You should too.' } },
      ] },
  ],

  /* ================= THE CLONE CITADEL: no more orders ================= */
  kamino: [
    { id: 'captain', who: CAPT, wing: 'deck', at: [7.4, 20.6], face: [2, 27], props: [['kit', 9.2, 19.6, -0.5, { mug: true }]],
      stages: [
        { say: ['You are up early, brother. So am I. I am always up early.', 'Vant says I should sleep. Vant snores.'] },
        { after: 'refuge', say: ['Yours was switched off. Vant\'s too, and Brisk\'s. Good. Sleep well tonight.', 'Me? I am fine. I have a lot of reading.'] },
        { after: 'trial-knight', say: ['The General asked me how I sleep. I told her I manage.', 'She only had time for three. I would have picked the same three.'] },
        { win: ['mustafar', 'chase'], gone: true, look: 'THE CAPTAIN\'S CUP', props: [['kit', 9.2, 19.6, -0.5, { mug: true, lamp: true }]],
          say: ['It is still half full. Vant will not let anybody wash it.', 'He was always standing here when I came in. Every time. I never asked when he slept.'],
          news: { task: 'See the Captain\'s place on the deck', say: 'His cup is where he left it, on the deck. Nobody touches it until he is back.' } },
        { after: 'chase', say: ['A whole company up a canyon for one old clone. Bad tactics. Thank you.', 'Somebody kept my cup for me. It has gone cold. I drank it anyway.'],
          news: { task: 'Find the Captain on the deck', say: 'The Captain is back in his place on the deck. He says the caf is cold. He is smiling about it.' } },
        { after: 'exegol', say: ['It still says it, most nights. I still say no.', 'Now you know why I am up. It is easier with somebody else awake.'] },
      ] },

    { id: 'vant', who: VANT, wing: 'deck', at: [-8.0, 21.6], face: [-10.4, 21.9], does: 'sit', high: 0.55, props: [['crate', -8.0, 21.6, 0.1, { high: 0.55, metal: true }], ['crate', -9.3, 23.0, 0.4, { high: 0.5, metal: true, bar: true }]],
      stages: [
        { say: ['If Brisk asks, I do not owe him anything.', 'Eight years on the docks. You would think one of us had learned to cook.'] },
        { win: ['siege', 'archive'], say: ['He is in a cell somewhere, asking for his ration bar. I know he is.', 'I put it where he sits. Do not say anything.'],
          news: { task: 'See who is missing on the deck', say: 'I left Brisk\'s place as it was. Down on the deck. Come and look, then we go and get him.' } },
        { after: 'archive', say: ['I paid him. He says it was stale. It was stale when I bought it.', 'You are holding it now. You are not neutral. Nobody is neutral.'] },
        { after: 'exegol', if: { vorn: 'left' }, say: ['I still have Vorn\'s list, folded up in here. I take it out. I put it back.', 'We have not settled the ration bar. I want that understood.'] },
        { after: 'exegol', if: { vorn: 'took' }, say: ['Vorn says sorry to Brisk every morning. Brisk says it back now. It goes on for a while.', 'We have not settled the ration bar. I want that understood.'] },
      ] },

    { id: 'brisk', who: BRISK, wing: 'deck', at: [-10.8, 21.9], face: [-8.0, 21.6], does: 'sit', high: 0.55, props: [['crate', -10.8, 21.9, -0.1, { high: 0.55, metal: true }]],
      stages: [
        { say: ['Ask Vant what he owes me. Watch his face.', 'I had a bet that you would oversleep. I lost. Vant did not even bet, he just looked at me.'] },
        { win: ['siege', 'archive'], gone: true, look: 'BRISK\'S SEAT', props: [['crate', -10.8, 21.9, -0.1, { high: 0.55, metal: true, bucket: true, lamp: true }]],
          say: ['They took him without his helmet. He hates being without his helmet.', 'Hold on, Brisk.'] },
        { after: 'archive', say: ['One night in there, and I missed this crate. This exact one.', 'It was stale. I am not dropping it.'],
          news: { task: 'Find Brisk on the deck', say: 'Brisk is back in his seat on the deck, and he has not stopped talking since.' } },
        { after: 'exegol', if: { halcyon: 'warned' }, say: ['Forty-one of them answered. I can do all the names in one breath. Want to hear it?', 'It was stale. I am never dropping it.'] },
        { after: 'exegol', if: { halcyon: 'left' }, say: ['I check the purge lists on the first of the month. I do it quietly now.', 'It was stale. Let me have that one.'] },
      ] },

    { id: 'general', who: KAST, wing: 'warroom', at: [6.0, 14.2], face: [0, 0],
      stages: [
        { after: 'trial-knight', say: ['I had time for three chips. I have thought about all the others every day since.', 'You asked why I chose you. You asked questions. Keep doing it.'],
          with: [{ who: HAMMER, x: 8.3, z: 15.0, toward: [0, 0] }],
          news: { task: 'Find the General in the war room', say: 'The General is in the war room, with Hammer. Stand up straight. Or do not. She says we do not have to.' } },
        { after: 'exegol', say: ['They still call me General. I have asked them to stop. I ordered it once, and they all laughed.', 'The relay is quiet. I listen every night to make sure.'],
          with: [{ who: HAMMER, x: 8.3, z: 15.0, toward: [0, 0] }] },
      ] },

    { id: 'vorn', who: VORN, wing: 'warroom', at: [-18.4, 16.6], face: [-12, 12], empty: true, does: 'sit', high: 0.55, props: [['crate', -18.4, 16.6, 0.8, { high: 0.55, metal: true }]],
      stages: [
        { after: 'jakku', if: { vorn: 'took' }, cuffs: true, say: ['I keep waiting for one of you to hit me. Nobody has.', 'The gate guns cycle every twelve seconds. Tell your sergeant. He will not look at me.'],
          news: { task: 'See Vorn in the war room', say: 'Vorn is in the war room, in cuffs. I put him where I can see him. You talk to him.' } },
        { after: 'mustafar', if: { vorn: 'took' }, say: ['They took the cuffs off. I still sit as if they were on.', 'Twelve seconds. He built it the way I would have built it.'] },
        { after: 'exegol', if: { vorn: 'took' }, does: 'write', hand: 1.12, at: [-18.4, 16.5], face: [-18.4, 14], props: [['desk', -18.4, 15.6, 0]],
          say: ['Two crates of plate, nine of rations, one marked stale. Do not ask me whose hand that is.', 'I tell Brisk I am sorry every morning. Somebody should have to hear it.'],
          news: { task: 'See what Vorn does now', say: 'Vorn keeps the books now. War room, west side. He is good at it, and I hate that.' } },
      ] },

    { id: 'list', wing: 'halls', at: [15, -6.4], face: [15, 0], r: 4.6,
      stages: [
        { after: 'refuge', if: { halcyon: 'warned' }, gone: true, look: 'THE HALCYON\'S LIST', props: [['numbers', 15, -6.4, 0, { lit: 3 }]],
          say: ['Two hundred numbers. When one of them answers, we light it.', 'Three so far, and those are ours.'],
          news: { task: 'See the list in the cloning halls', say: 'I have put the list up in the cloning halls. Two hundred numbers. We light each one that answers.' } },
        { after: 'refuge', if: { halcyon: 'left' }, gone: true, look: 'THE HALCYON\'S LIST', props: [['numbers', 15, -6.4, 0, { lit: 3, dark: true }]],
          say: ['Ours are the three that are lit.', 'Brisk put it up. He did not say anything about it. He just put it up.'],
          news: { task: 'See the list in the cloning halls', say: 'Brisk has put the list up in the cloning halls. The whole list. I thought you should know before you walk past it.' } },
        { after: 'spearhead', if: { halcyon: 'left' }, gone: true, look: 'THE HALCYON\'S LIST', props: [['numbers', 15, -6.4, 0, { lit: 3, dark: true, mourn: ['4471', '4480', '4492', '4417'] }]],
          say: ['Four of them have a line under them now. He knew their numbers without looking.', 'Forty-four seventy-one. Forty-four eighty. Forty-four ninety-two. Forty-four seventeen.'] },
        { after: 'spearhead', if: { halcyon: 'warned' }, kind: 'odds', seed: 0, name: 'ODDS', at: [12.0, -3.8], face: [15, -6.4], props: [['numbers', 15, -6.4, 0, { lit: 6 }]],
          with: [{ kind: 'odds', x: 10.4, z: -4.4, toward: [15, -6.4], seed: 1 }],
          say: ['That one is me. Bottom row. I was going to shut it off, and then it said my number.', 'I had never met anybody from the batch. Now I cannot get a minute alone. It is wonderful.'],
          news: { task: 'Meet the brothers who answered', say: 'Some of the ones we warned have turned up. Cloning halls, by the list. They keep touching their own numbers.' } },
        { after: 'exegol', if: { halcyon: 'warned' }, kind: 'odds', seed: 0, name: 'ODDS', at: [12.0, -3.8], face: [15, -6.4], props: [['numbers', 15, -6.4, 0, { lit: 41 }]],
          with: [{ kind: 'odds', x: 10.4, z: -4.4, toward: [15, -6.4], seed: 1 }, { kind: 'odds', x: 18.2, z: -4.2, toward: [15, -6.4], seed: 2 }],
          say: ['Forty-one. We had a party when it got to forty. Then we had to have another one.', 'Some of them only send word. That counts. We light it just the same.'] },
      ] },

    { id: 'harrow', who: STAVE, wing: 'armory', at: [-15.4, 3.2], face: [-10, 3.2], r: 3.4,
      stages: [
        { after: 'chase', if: { corps: 'commando' }, props: [['spot', -15.4, 6.2, Math.PI / 2, { moss: true }]],
          with: [{ who: RUNG, x: -15.4, z: 4.7, toward: [-10, 4.7] }, { who: COG, x: -15.4, z: 7.7, toward: [-10, 7.7] }],
          say: [[[STAVE, 'Count off. One.'], [RUNG, 'Two.'], [YOU, 'Three.'], [COG, 'Four.']], 'That is Moss\'s helmet. It is your place. It can be both.'],
          news: { task: 'Stand with Harrow Squad in the armory', say: 'Three commandos in the armory, and a gap in the line. They say it is yours.' } },
        { after: 'chase', if: { corps: 'arc' }, gone: true, look: 'THE CAPTAIN\'S OLD CRATE', at: [-14.4, 5], props: [['kit', -14.4, 5, 0.9, { open: true }]],
          say: ['He had it carried up a canyon, and then he told me I did not have to.', 'It is empty now. I am wearing it.'],
          news: { task: 'See the Captain\'s old crate', say: 'The Captain\'s old kit crate is in the armory. Empty. He looks pleased every time he walks past it.' } },
      ] },

    { id: 'marshal', wing: 'armory', at: [15.6, 5], face: [9, 5], props: [['pegs', 17.2, 5, -Math.PI / 2, { helm: true }]], r: 3.6,
      stages: [
        { after: 'order', gone: true, look: 'CT-0451', say: ['The two hooks came off the same wall. His is first. It was always first.', 'White and gold. That is how he looked before midnight.'] },
        { after: 'trial-acrobat', gone: true, look: 'CT-0451', say: ['First in the batch. I was second, until today.', 'I keep his helmet clean. I have not told anybody why.'] },
        { after: 'exegol', if: { marshal: 'home' }, who: BROTHER, empty: true, does: 'sit', high: 0.5, props: [['pegs', 17.2, 5, -Math.PI / 2, { helm: true }], ['bench', 15.6, 5, -Math.PI / 2]],
          say: ['I know this room. I do not know why everybody goes quiet when I come in.', 'Vant told me it was eight years. He would not tell me the rest. I did not ask twice.', 'You kept my hook. Of course you did.'],
          news: { task: 'Sit with your brother in the armory', say: 'Your brother is in the armory. He found his own hook. He asked for you.' } },
        { after: 'exegol', if: { marshal: 'ended' }, gone: true, look: 'CT-0451', props: [['pegs', 17.2, 5, -Math.PI / 2, { helm: true, tag: true, lamp: true }]],
          say: ['Brisk said the words. I could not. So I leave the light on.', 'First in line. Every time.'],
          news: { task: 'See the first hook in the armory', say: 'Somebody has left a light on in the armory, under the first hook. I did not ask. I know.' } },
      ] },
  ],
};
export const HOME_TUNE = {
  reach: 3.2,    // m: how near you have to be for a word with them, or a look at a place (a place's own `r` instead)
  hail: 4.6,     // m: how near before they speak first, once for each stage of their story
  notice: 7,     // m: how near before they look round at you
};
