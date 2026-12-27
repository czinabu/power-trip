// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HALCYON'S LIST, COME BACK (the ARC trooper's story, THE LAST ASSAULT, played by game/the-list.js). Edit freely.
//
// Aboard the Halcyon you had every number in your batch in front of you, and a console to warn them from (data/campaign-trooper.js
// TROOPER_CHOICES halcyon). Partway through the stand at the lift door, whoever was on that list turns up.
//
//   warned   on your side: a ship nobody was expecting, and three of them out of it, who stay to the end
//   left     on the other. The purge companies read the same list, and got there first: `numbers` of them, with the batch's
//            numbers still on their shoulders
//   from     the share of the stand it comes at (an objective with `list`: data/missions.js)
const CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', BRISK = 'BRISK', YOU = 'YOU', ODDS = 'ODDS';
const plate = 0xc9c2b0, eye = 0x5ab8ff, rifle = { role: 'rifle', model: 'clone', color: plate, eye };

export const LIST = {
  from: 0.28,
  warned: {
    call: [{ who: VANT, say: 'Ship behind us! It is squawking our batch code!' }, { who: CAPT, say: 'Hold your fire. Who else has that code?' }, { who: YOU, say: 'Everyone we warned.' }],
    said: [{ who: ODDS, say: 'Somebody sent us a warning. We came to say thank you.' }, { who: YOU, say: 'You just did. Get on the door.' }],
    men: [{ ...rifle, name: ODDS, cloth: 0xb0552a, variant: 4 }, { ...rifle, name: 'HALF', cloth: 0x4c7a52 }, { ...rifle, name: 'TIN', cloth: 0x7a7c80, variant: 2 }],
    stay: 3.4, gap: 0.55, walk: 4.6, out: 7,   // s the ship is down · s between one man and the next · m/s, and how far they come before they are yours
  },
  left: {
    call: [{ who: VANT, say: 'Captain, look at their shoulders. Those are batch numbers. Ours.' }, { who: BRISK, say: 'They read the same list we did.' }, { who: CAPT, say: 'And they got there first. I am sorry, brothers. Hold the door.' }],
    said: [{ who: BRISK, say: 'Forty-four seventy-one. Forty-four eighty. Forty-four ninety-two. Forty-four seventeen.' }, { who: VANT, say: 'Brisk. Stop.' }, { who: BRISK, say: 'Somebody should say them.' }],
    numbers: ['CT-4471', 'CT-4480', 'CT-4492', 'CT-4417'], as: ['blaster', 'grunt', 'blaster', 'grunt'], fell: 'OUR BATCH',
  },
};
