// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* COOL WITHOUT TRYING: two small moments in an ordinary fight that the player sets off by NOT fighting (game/aura.js).

   still   THE LAST ONE STANDS. The last foe of a fight, cut or shot from close by, doesn't fall. He stands there with it
           done. Turn your back on him, or put the blade away, and he goes down behind you, in the parts he was cut into
     near      m: only one killed this close to you
     cd        s before it can happen again: rare, or it is a rule and not a moment
     least     s he stands at the very least · most: s before he falls by himself, with no picture of it
     back      how far you have turned from him (the cosine: 1 is looking at him, -1 is your back square to him)
     beat      s from the cut to the picture until he goes
     shot      the picture: from in front of you, low, him behind your shoulder. dist, side, up (m), look (m up you), fov

   dread   THEY HAVE SEEN WHAT YOU DO. Drop `kills` of them within `within` s, then stop swinging and walk at the rest: the
           rank and file back away from you. Catch one up and he runs for it. An officer, a heavy or a duellist never does, nor
           anybody of a side that doesn't run
     open      s you have to do it in after the last of those kills
     calm      s since your last swing or shot · pace: [least, most] m/s: a walk or a run at them, never a dash
     need      how many there must be in front of you to scare · ahead, wide: within so many m, and this far off your way (cosine)
     sure      s of walking at them before they give
     time      s they back off for · speed: × their own · radius: m round you · close: m, and he runs · run: s he runs for
     room      [m, m]: how near you must be before he hurries, up to your own pace · most: m/s, the fastest he goes backwards
     rush      m/s: a run at him · push: s of being run at before he turns and runs too
     cd        s before you can do it again
     word      how many times ever the game says it can be done */
export const AURA = {
  still: { near: 5.5, cd: 75, least: 0.45, most: 3.4, back: -0.25, beat: 0.4, shot: { dist: 3.1, side: 0.75, up: 1.2, look: 1.7, fov: 46 } },
  dread: { kills: 3, within: 6, open: 7, calm: 0.7, pace: [1.2, 9.5], need: 2, ahead: 13, wide: 0.55, sure: 0.35, time: [3, 4], speed: 0.8, radius: 14, room: [4, 8], most: 7.5, rush: 5.5, push: 0.7, close: 2.6, run: [2.5, 3.5], cd: 30, word: 3 },
  cries: ['STAY BACK!', 'NOT ONE STEP CLOSER!', 'DID YOU SEE THAT?', 'WHAT ARE THEY?', 'I DIDN\'T SIGN UP FOR THIS!'],
  hint: 'WALK AT THEM',
};
