// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* COOL WITHOUT TRYING: a small moment in an ordinary fight that the player sets off by NOT fighting (game/aura.js), in the way of
   the hero who does it: his weapon, and what he is known for.

   dread   THEY HAVE SEEN WHAT YOU DO. Drop `kills` of them within `within` s, then stop fighting and walk at the rest: the
           rank and file back away from you. Catch one up and he runs for it. An officer, a heavy or a duellist never does, nor
           anybody of a side that doesn't run. The Mandalorian: they shoot as they go, and it breaks on the beskar. The trooper:
           the gun comes up, and the nearest throw theirs down
     open      s you have to do it in after the last of those kills
     calm      s since your last swing or shot · pace: [least, most] m/s: a walk or a run at them, never a dash
     need      how many there must be in front of you to scare · ahead, wide: within so many m, and this far off your way (cosine)
               (aheadGun: the gunners', who do their killing from further off)
     sure      s of walking at them before they give
     time      s they back off for · speed: × their own · radius: m round you · close: m, and he runs · run: s he runs for
     room      [m, m]: how near you must be before he hurries, up to your own pace · most: m/s, the fastest he goes backwards
     rush      m/s: a run at him · push: s of being run at before he turns and runs too
     cd        s before you can do it again
     word      how many times ever the game says it can be done
     scorn     the Mandalorian: s the beskar turns bolts for (a shot or a blow of his own ends it) · fire: [s, s] between a man's
               shots at him as he backs off · miss: rad they go wide by
     quit      the trooper: the part of them who give up, most: at most so many, kneel: s they stay on their knees, level: s his gun is on them */
export const AURA = {
  dread: { kills: 3, within: 6, open: 7, calm: 0.7, pace: [1.2, 9.5], need: 2, ahead: 13, aheadGun: 20, wide: 0.55, sure: 0.35, time: [3, 4], speed: 0.8, radius: 14, room: [4, 8], most: 7.5, rush: 5.5, push: 0.7, close: 2.6, run: [2.5, 3.5], cd: 30, word: 3,
    scorn: { time: 4.5, fire: [0.22, 0.55], miss: 0.03 }, quit: { part: 0.5, most: 3, kneel: 4.5, level: 2.6 } },
  cries: ['STAY BACK!', 'NOT ONE STEP CLOSER!', 'DID YOU SEE THAT?', 'WHAT ARE THEY?', 'I DIDN\'T SIGN UP FOR THIS!'],
  scorned: ['IT\'S NOT STOPPING THEM!', 'IT\'S BESKAR! IT\'S ALL BESKAR!', 'WHY WON\'T YOU GO DOWN?'],
  orders: ['WEAPONS DOWN! NOW!', 'DROP IT!', 'ON YOUR KNEES!'],
  yields: ['DON\'T SHOOT!', 'I\'M DONE! I\'M DONE!'],
  hint: 'WALK AT THEM',
};
