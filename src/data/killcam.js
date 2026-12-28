// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KILL CAM, as data. engine/killcam.js runs it, engine/camera.js blends the shot in.

/* THE KILL CAM — a big kill gets a short cinematic beat: the view cuts to a long-lens shot of the hero and the foe, the
   world drops into slow motion, the room dims and the blade (or the muzzle) lights the two of them (fx/mood-light.js),
   thin letterbox bars slide in, then it cuts straight back to play. It's visual only: the whole world slows together
   (the hero no faster than the foes), it never fires while anything else is still a threat, and anything that becomes one
   (a foe closing, a shot on the way, a blow landing) ends it at once. Moving, attacking, aiming or jumping cuts it short
   too. Settings · KILL CAM turns it off.

   kinds    what earns one:
            last   the last foe of a fight falls (nothing left and nothing waiting to come in)
            duel   a saber finisher kills a big foe (an elite, a heavy, a rank IV duellist, a champion, the Warbringer),
                   with nobody else close
            boss   a boss goes down (his minions and shots are already cleared by then)
            takedown  the Mandalorian's vibroblade takedown kills a big foe (player/gunner-flow.js), with nobody else close
            flank  the ARC trooper drops a big foe from its flank or while it's pinned, or anything with his squad's
                   COORDINATED FIRE (player/gunner-flow.js), with nobody else close
            deadeye  the last bolt of the Mandalorian's DEAD EYE kills (player/gunner-flow.js), with nobody else close
            turned the same, for a boss whose own last move is turned on him (boss/vexis-storm.js): it starts there, at `lead`
                   speed, and his fall follows in the same shot
            blow   THE LAST BLOW on a beaten boss (boss/last-blow.js): the world runs at `lead` while the hero's own finish winds
                   up, and the shot's time and its slow motion count from where it lands (killBeat)
            spare  the same boss let live: the weapon comes down, his head goes down, no slow motion
            volley  the end of the Marshal's last order (boss/marshal-order.js): his squad's guns on him, then his fall
            still   the last foe of a fight, dead on his feet, falling behind a hero who has turned away (game/aura.js)
            standoff the Mandalorian's: seen past the last foe, still on his feet, as the gun goes down
            lookback the trooper's: walking out of the blast he has just thrown over his shoulder
            torn    the end of Darth Kharel's (boss/kharel-gate.js): the gate drags him to its mouth, then his fall
            turn, dark, vessel (dark, for one as tall as Darth Kharel), storm, volley, sky (the Magistrate over his burning floor, boss/magistrate-sky.js), torn  not a kill: THE TURNS OF A BOSS'S FIGHT and his last set piece (boss/vexis-turns.js, vexis-storm.js),
                   while nothing can land on anyone. `staged`: the attacks you were mashing don't cut it short; a step, a jump or
                   a dash does, once `grace` s of it have shown
            (an ordinary kill never gets one: engine/killcam.js bigFoe; a co-op partner's kill never moves your lens)
            then: a second shot after the blow, at the world's full speed: a boss's fall, and the hero standing over him
            ahead: a finishing move that is going to kill is in its shot from the start of the move, not from the blow (killAhead):
            what is different about it then. `lead`: the world's speed until the blow lands
            per kind: dur (s, real time) · slow (the world's speed through the hold) · size (× how much of the pair the
            frame takes in: a boss needs more) · shots (which of SHOTS below it draws from) · always (true: `cd` never holds it back)
            · hand (true: from the side the foe's weapon is on) · look (m the frame is raised by: he is still on his feet)
            · stands (true: raised, and widened, by as much as it takes to get the top of him in, however tall he is: `stands` m
            of him, × his scale) · off (rad: no further off square to the pair than this. From further round, the blade held out
            at him looks as if it were in him)
   shots    the framings, drawn at random, never one of the last `fresh` used. Each is worked out from the frame it wants,
            not from a distance: the longest of `lenses` (degrees, top to bottom of the frame) with a clear view is used,
            standing back as far as that lens needs (a tight room gets a wider lens, closer in)
            tall (m, how much height the frame takes in) · at (0: the hero .. 1: the foe, what it's centred on) · look (m,
            the height it's centred on) · up (m, the lens's height) · ang (rad off square to the pair: + swings round behind
            the foe to look at the hero, - behind the hero to look at the foe) · far (m: not when the two are further apart)
            · fit (true: wide enough for both of them however far apart)
   open     the second shot needs this much of its picture clear (a share of it): with half of it behind a pillar or the end of a
            wall there is none, and the view goes back to play
   push     how much closer the lens creeps over a shot (share of its distance), and `arc` (rad) how far it drifts round
   safe     who counts as a threat: any hostile foe within `melee` m (`ranged` m for a shooter), an enemy shot within
            `bolt` m, a boss still fighting. `far`: a kill further than this from the hero (a partner's) gets none
   follow   how far (m) the aim may follow the foe's body as the blow flings it
   ease     seconds the bars and the dimmed room take to come and go, and the HUD to come back (the view itself cuts, and the
            HUD goes with it)
   grace    seconds before the hero's own input can cut it short (the press that landed the kill is still held)
   cd       seconds after one before another can start (a boss is never held back by it)
   coop     a shared fight: the world can't be slowed for one hero, so no slow motion, and the shot is this short (×dur; or a
            kind's own `coop`)
   bars     the letterbox, as a share of the screen height, top and bottom */
export const KILLCAM = {
  kinds: {
    last: { dur: 1.35, slow: 0.3, ahead: { lead: 0.55, shots: ['profile', 'shoulder'] } },
    duel: { dur: 1.35, slow: 0.28, ahead: { lead: 0.75, size: 1.15, shots: ['profile', 'shoulder'] } },
    takedown: { dur: 1.2, slow: 0.28, ahead: { lead: 0.5, shots: ['profile', 'shoulder'] } },
    flank: { dur: 1.25, slow: 0.3, ahead: { lead: 0.4 } },
    deadeye: { dur: 1.35, slow: 0.26, ahead: { lead: 0.25 } },
    boss: { dur: 2.1, slow: 0.3, size: 1.45, stands: true, off: 0.5, always: true, then: { shot: 'over', dur: 2.2 } },
    turned: { dur: 2.1, slow: 0.3, lead: 0.7, size: 1.45, look: 0.7, always: true, shots: ['profile'], then: { shot: 'over', dur: 2.2 } },
    blow: { dur: 2.9, slow: 0.26, lead: 0.62, size: 1.25, always: true, shots: ['profile', 'shoulder'] },
    spare: { dur: 2.6, slow: 1, size: 1.3, always: true, shots: ['profile', 'shoulder'] },
    turn: { dur: 2, slow: 0.85, coop: 0.86, always: true, staged: true, grace: 1 },
    dark: { dur: 2.2, slow: 0.8, coop: 0.82, size: 1.35, always: true, staged: true, grace: 1, hand: true, shots: ['profile'] },
    vessel: { dur: 2.2, slow: 0.8, coop: 0.82, size: 1.35, stands: true, always: true, staged: true, grace: 1, hand: true, shots: ['profile'] },
    storm: { dur: 2, slow: 1, coop: 1, always: true, staged: true, grace: 1 },
    torn: { dur: 4.6, slow: 0.75, coop: 0.8, always: true, staged: true, grace: 0.7 },
    sky: { dur: 2.4, slow: 0.9, coop: 0.92, always: true, staged: true, grace: 1 },
    still: { dur: 1.9, slow: 0.62, coop: 0.8, always: true, staged: true, grace: 0.8 },
    standoff: { dur: 2.3, slow: 0.7, coop: 0.8, always: true, staged: true, grace: 0.8 },
    lookback: { dur: 2.9, slow: 0.62, coop: 0.8, always: true, staged: true, grace: 1 },
    volley: { dur: 4.4, slow: 0.7, coop: 0.75, always: true, staged: true, grace: 0.7 },
  },
  shots: {
    profile:  { tall: 3.7, at: 0.5,  look: 1.4, up: 0.85, ang: 0, fit: true },   // square on, low: the two of them and the blade between
    low:      { tall: 3.3, at: 0.3,  look: 1.6,  up: 0.4,  ang: 0.5, far: 3.5 },   // past the falling foe, up at the hero
    shoulder: { tall: 3.4, at: 0.65, look: 1.5,  up: 1.9,  ang: -0.85, fit: true }, // from behind the hero's shoulder, on the foe
    // (only a boss's second shot: low, off the hero's shoulder, so they stand tall over the one on his knees beyond. `past`: how
    // far (m) the lens stands off the hero, its angle of view following from that · `aim`: where between the two it looks)
    over:     { tall: 3.3, at: 0,    look: 1.45, up: 0.5,  ang: -0.45, past: 5.2, aim: 0.42, only: true },
    high:     { tall: 4.4, at: 0.5,  look: 1.1,  up: 3.6,  ang: -0.35, fit: true },   // from above: the end of it
  },
  fresh: 2, lenses: [21, 27, 34, 44, 56],
  stands: 2.9, open: 0.55,
  push: 0.06, arc: 0.07,
  safe: { melee: 14, ranged: 24, bolt: 12, far: 14 },
  follow: 2.2,
  ease: 0.14, grace: 0.35,
  cd: 9,
  coop: 0.55,
  bars: 0.075,
};
