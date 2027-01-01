// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TRAINING, AS VEXIS TEACHES IT. The moves are the Jedi's own (data/tutorial.js LESSONS.jedi: the same steps, keys and counts), and so are
   the forms. What Six hears about them is not. Vexis is patient, dry and never kind by accident, and everything he teaches comes down to
   holding on. A lesson here gives the lines in the order of the steps; null keeps the line that is there. The masters' lessons
   (data/teachings.js) are for the Jedi they were given to, and the powers are a lesson of their own with a Sith's half of each pair. */

const WORDS = {
  steps: ['Good. You move as if something were behind you. Keep that. Now, the lanes.',
    'You came when I called, once. Come again. To the light.',
    'The Force does not lift you. You take hold of it and climb. Jump, and at the top, jump again.',
    'Nobody is coming to pull you out of the way. Be gone before the blow is. Any way you choose.',
    'Run. Not like that. As if you meant to arrive.',
    'Now drop low and drag yourself along the Force, far past where your legs would stop. The dash is for dodging. The slide is for distance, and for whoever is standing in it.',
    'As you leave the ground, take hold of the Force and refuse to come down.',
    'They will always try to get behind you. Keep your eyes on them, and let your feet do the walking.'],
  lanes: ['Nothing in that room could hold you. Remember how that felt. Now, the blade.',
    'It is a stone. It has no opinion of you. Go over it, and do not slow down.',
    'Climb. If a ledge is all you have, it is enough. Do not let go of it.',
    'You will fall, one day, from higher than this. So learn how. Step off, and roll as you meet the ground.',
    'Run along the long wall. It only drops the ones who hesitate.',
    'All of it, without stopping. And then back to me.'],
  blade: ['The first form. They taught it to you for a year before I did. I only took out the bowing. Now, the guard.',
    'Shii-Cho. You will know it already, and wish you did not. Good. Use that. Cut them down.',
    'Your feet choose the cut. Strafe and the blade sweeps sideways, step in and it chops down, step back and it whirls behind you.',
    'Look at what you want to hit. It sounds simple. You would be amazed how few manage it. High, then low.',
    'A quick touch is a light cut. Hold it back until it hurts to, and it lands heavy enough to break a guard.',
    'Three cuts make a string, and the third goes all the way round. For when they are many and you are, as usual, alone.',
    'Walk into them. Hold W and cut in rhythm, and the blade wheels round you as you go. They will make room.'],
  guard: ['You are still standing. It is most of what I ask. Now, the Force.',
    'A held guard only slows a blow. Meet it the moment it lands, and it belongs to you.',
    'They will stand at the far end of a room and shoot at a child. Send it back.',
    'Let the strike have the place where you were. Move as it falls, not before.',
    'A step keeps you close. When close is the wrong place to be, hold on to the step and let it carry you.',
    'You are allowed to change your mind. Break the cut off, and guard.',
    'You have feet. Kick. It cracks a blade\'s guard, and it is very hard to be dignified about.'],
  force: ['There. It was never a river to float down. It is a rope. Now, a real opponent.',
    'They will have told you the Force is not a weapon. They told you a great many things. Push.',
    'What you use grows. In a real fight, use one enough and it is mastered: a note in the corner tells you what changed. Again.',
    'Now bring one here. Tap, and they come to you whether they like it or not. In time you will hold them.',
    'Take hold as you leap, and do not let go of the height until you have chosen. The ring is where you will fall.',
    'Put it away. They will take the blade from you one day, and look so relieved. With both hands free the Force comes harder.',
    'Strike with it in your palms. Jab, cross, hook, and the key you hold picks the finisher.',
    'Gather it. Hold it until your arms shake, then give them all of it. A full charge breaks a guard and turns blaster fire.',
    'Take their legs. Hold back and kick low, and nothing can guard it. Then finish it while they are down.',
    'Take the blow on the Force. Tap the ward as it lands, and strike back through the opening.',
    'Land a blow and push straight out of it. The one pays for the other.',
    'Now draw again.'],
  duel: ['You saw where it was weak and you did not look away. Remember that you can do that.',
    'A Magnaguard blocks one side at a time. The pale arc shows which. Kick through its guard, or cut where the arc is not.',
    'When the guard breaks it reels, and a hilt shows over it. That is not mercy you are feeling. It is delay. Strike.',
    'Now for real. If your blades lock, it drives into you in waves. Press LMB as the two marks meet.'],
  trial: ['Good. I have nothing else for you today. There is something hot in the kitchen, and I did not make it, so it is safe.',
    'No more lessons. Troopers first. Each wave you clear in a real fight, and each clean parry or dodge, earns training points to spend when a chapter ends.',
    'And now a blade. Read its guard, as I showed you.'],
  duelcraft: ['Now you can lie with a blade, and hear it when you are lied to. The second is rarer.', null, null,
    'Better than any block is to meet the blow as it lands.',
    'A guard that reads your blade will chase a lie. People do. Show it a cut, then take it back.',
    'Now finish the lie. Feint one side, and while its guard is still there, cut the other.',
    'All of it, against a blade that has lied before.'],
  path: ['Wherever the ground is cracked like that, there is a way over the fight. Take it.',
    'See where the ground is cracked? Tear it loose, and run. More comes up wherever you look to go. None of it will bear you for long. Nothing does.',
    'What you raise throws whoever stands on it, and what falls behind you falls on someone. You may stop apologising to them.'],
  soresu: ['It does not win quickly. It is still there at the end. I have a weakness for things like that.'],
  ataru: ['You looked almost happy. I will not mention it again.'],
  formv: ['Two roads from one form. Choose the one the fight asks for.'],
  makashi: ['Precise, and a little cruel. My favourite, if you were wondering. You were not.'],
  niman: ['A little of everything, and nobody can say what you are. There is some use in that.'],
  formvii: ['Your old masters were afraid of this one. In a real run you will walk only one of these roads. Choose it well.',
    'Juyo. Everything you were told to breathe out: keep it. Every cut that lands feeds it, and it makes the next one harder. It burns Force as it goes.'],
  staff: ['One hilt, two blades. Keep it turning, and nothing gets behind you.'],
  jarkai: ['Two blades, one rhythm. Never give them time to finish a swing.'],
};

// A SITH'S HALVES (data/force-sides.js), each when the story has shown it (`needs` names a pair by the Jedi's half, as the campaign's gates do)
const powers = (jedi, dummies, crowd) => {
  const was = (need) => jedi.steps.find(s => s.needs === need);
  return { ...jedi, done: 'Each pair is a choice in a real run. And mind the cost: short of the Force, a power takes the rest out of you.', steps: [
    { needs: 'barrier', sec: 'THE POWERS', give: { unlocked: { dread: true, throw: false } }, say: 'You need not touch them. Let them look at you, and see what I see when you are angry.',
      keys: 'V', do: 'Dread: make them run', use: ['cd', 'dread'], need: 1, respawn: true, spawn: dummies(crowd) },
    { ...was('throw'), give: { unlocked: { throw: true, dread: false } }, say: 'Throw it. It comes back. You will find that is not true of most things.' },
    { ...was('jslam'), give: { unlocked: { slam: true, drain: false } } },
    { needs: 'mend', give: { unlocked: { drain: true, slam: false } }, hurt: 0.45, say: 'You are hurt, and they are not. There is an obvious remedy. Hold on until it is yours.',
      keys: 'X', do: 'Drain: aim at someone close and take their life', use: ['cd', 'drain'], need: 1, respawn: true, spawn: dummies([[0, -3], [-2, -4], [2, -4]]) },
    { needs: 'judge', give: { unlocked: { lightning: true, repulse: false } }, say: 'Lightning. A second of it is free. After that it burns the hand that holds it. Decide what they are worth.',
      keys: 'HOLD R', do: 'Burn the targets with Force Lightning', use: ['cd', 'lightning'], need: 1, respawn: true, spawn: dummies(crowd) },
    { ...was('repulse'), give: { unlocked: { repulse: true, lightning: false } }, say: 'Hold all of it in. More. Now stop holding.' },
    { say: 'One thing more. Empty your hands of the Force, and push anyway. It will come. It will simply send you the bill.',
      keys: 'F', do: 'Push with no Force left: what is missing is paid in health, and the more hurt you are the harder your powers hit', use: ['cd', 'push'], need: 1, spend: true, respawn: true, spawn: dummies(crowd) },
  ] };
};

export function sixLessons(jedi, dummies, crowd){
  return jedi.filter(L => !L.teach).map(L => {
    const w = WORDS[L.id];
    if (L.id === 'powers') return powers(L, dummies, crowd);
    return !w ? L : { ...L, done: w[0], steps: L.steps.map((s, i) => w[i + 1] ? { ...s, say: w[i + 1] } : s) };
  });
}

// the first time a new power is in hand, mid-run (data/tutorial.js DRILLS, by the pair's place in the climb)
const DRILL = {
  pull: 'Bring one here. Hold it, and you hold them.', ataru: 'Ataru. Be everywhere at once. It will annoy them.', djemso: 'Djem So. When they push, push harder.',
  fj1: 'Hold the jump. Take the Force with you, and do not come down until you choose to.', fj2: 'Higher still. Do not look for the ground.', path: 'The ground is broken there. Good. Tear it up and use it.',
  throw: 'Throw it. It comes back.', slam: 'Leap high, and bring it down as if you meant it.', repulse: 'Hold all of it in. Then stop holding.',
};
export const sixDrills = (jedi) => ({
  ...Object.fromEntries(Object.entries(jedi).filter(([k]) => !['barrier', 'mend', 'judge'].includes(k)).map(([k, d]) => [k, DRILL[k] ? { ...d, say: DRILL[k] } : d])),
  dread: { say: 'Let them look at you. Then watch them run.', key: 'V', use: ['cd', 'dread'] },
  drain: { say: 'You are hurt, and they are not. Take it.', key: 'X', use: ['cd', 'drain'] },
  lightning: { say: 'Lightning. A second is free. After that it burns you too.', key: 'HOLD R', use: ['cd', 'lightning'] },
});
