// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME: a story mission that ends a stretch of the story takes you home, and the next one starts from there.
// game/go-home.js runs it (docs/state-machines.md "Home between missions"). Edit the words freely.
//
// By whose story it is:
//   hub, wing   where you land
//   at          [x, z, turn] where you stand as you arrive, m from the wing's middle
//   spot        [x, z] the marked spot you set off again from, a few steps away · sign: what hangs over it
//   after       the chapters that end at home, each with what you are greeted with. A chapter that isn't here runs straight
//               into the next one: a mission into its trial, a cliffhanger, whatever comes before there is a home to go to
//               ({ by: a choice, its answers, else }: by what was chosen, data/campaign-jedi.js JEDI_CHOICES, one inside another for two of them)
//   never       a chapter of those that doesn't after all, by an answer (a Knight on the way to Vexis doesn't stop at home first)
//   mission     what the one who greets you says at the spot, if the chapter has nothing of its own in `off`
//
// The greeting is said by the hub's guide (data/hub-welcome.js): Vael, and Kast while Vexis has him (Commander Sexton, or Hinge, if you killed her). Every one of these
// trips should have one thing at home that wasn't there last time: data/home-folk.js has the people, data/hub-news.js the rest.

export const WAY_HOME = {
  jedi: {
    hub: 'temple', wing: 'landing', at: [0, -9, Math.PI], spot: [4.6, -13.4], sign: 'NEXT MISSION',
    task: 'Set off for ', anywhere: 'Set off again',
    mission: 'When you are ready, set off from the mark beside the ship. There is no hurry in this house.',
    missionLate: 'The mark beside the ship, when you are ready. I will not tell you to rest twice.',
    late: ['mustafar', 'chase', 'open-door'],
    never: { chase: { cross: 'went' } },
    after: {
      'trial-first': { by: 'tarn', struck: 'This is the hidden temple. Nobody here knows yet what happened at the refuge. I do. Go in, Knight.',
        else: 'This is the hidden temple, Knight. Few in the galaxy know it is here. Sit down before something else needs you.' },
      'after-you': 'Sixteen out, sixteen home. They are asleep already, all in one heap. Walk a little. It helps.',
      'trial-acrobat': { by: 'sera', struck: 'The children from the pens are in the Grand Hall. They have asked me twice where she is. Go in, Knight.',
        else: 'You brought Sera home. Listen. That is what this place is meant to sound like.' },
      // (the three of them in any mix, and hers can be the first of the Act's pair or the second)
      'trial-knight': { by: 'general',
        struck: 'Her men came in ahead of you, Knight. They carried her past me, and not one of them would say how it happened. I did not have to ask.',
        else: { by: 'tarn',
          struck: { by: 'sera', struck: 'General Kast is the only one you brought back. I have laid four places. I do not know why.', else: 'Two masters under one roof. I have laid a third place. I do not know why.' },
          else: { by: 'sera', struck: 'Two masters under one roof. I have laid a third place. I do not know why.', else: 'Three masters under one roof. I did not think I would live to count to three.' } } },
      jakku: 'So that is where he takes them. I have packed a bag, Knight. I am coming with you.',
      mustafar: { by: 'general', struck: 'Thirty children, General. They are in the beds your masters should have had. Eat something, and then we go and get him.',
        else: 'He told me to look after you all if it came to this. He did not ask. Sit down, and then we go and get him.' },
      chase: 'It is done, then. Go in and get warm. Nobody will ask you about Ilsa tonight.',
      'open-door': 'I have read the count from Longwater. Go in. Somebody has kept food for you.',
    },
  },
};
