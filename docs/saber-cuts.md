# How a saber cut is put together

Hands, arms and feet of every cut the Jedi (and the Mandalorian's Darksaber) makes. The look each form should have is in
`docs/animation-guidelines.md`; the timing of a swing is `SWING_STYLE` in `src/data/poses.js`.

## The keys: one set per hold

A cut is three holds of the hilt, `[chamber, strike, follow-through]`, each a hand and a blade direction in chest space
(+x the weapon side, +y up, +z ahead). `cutKeys` in `src/player/anim/saber.js` picks the set by how the hilt is held:

| Hold | Keys | Used by |
|---|---|---|
| Both hands, forward grip | `src/data/two-hands.js` | every `two` form, the Darksaber, Shien's heavy |
| One hand, forward grip | `src/data/one-hand.js` | Makashi, Jar'Kai, and the spins, leaps, lunges and finishers a form lets a hand go for |
| Reverse grip | `SABER_SWINGS.reverse` in `src/data/poses.js` | Shien, reversed Niman, Jar'Kai's reversed blades. Always one-handed |
| Saber staff | `SABER_SWINGS.staff` | the staff; the second hand goes `STAFF.off` down the hilt |

- A cut that needs two hands is not the one-handed cut with a second hand added. With both fists on it the hilt stays in the
  space in front of the chest, and the hips and chest carry it round.
- Two hands have no comfortable hold with the blade straight out to the side or trailing low behind a hip, so nothing starts or ends there. A
  two-handed cut swings through and up, and finishes with the blade rising back over the far shoulder.
- One hand, low on the weapon side: the blade stays out beside him, palm up. Trailed behind, the forearm would have to turn right over to get it there.
- A reversed blade on the off side can only hang: it is loaded and finished with the fist high by the off shoulder and the blade down behind it. On the
  weapon side it can point nearly anywhere.
- The saber staff has both thumbs toward the blade that strikes. It is loaded and finished with the hands up by a shoulder and that blade laid back over it, the
  far one slanting down in front of him: any flatter and it is in him, any steeper and it is in the floor.
- Jar'Kai's off hand has a cut of its own, the mirror of the sword arm's, a beat later (`dualSwing`).
  Its whole stroke can fall between two frames: where the blade went meanwhile is laid out from the cut itself (`layWay`), for the hit test and for
  the blade you see. In the finisher's spin it strikes as he comes round again (`OFF_SPUN`), not with his back to the foe.
- Each form bends the keys toward its own chamber and stops short or carries past (`SWING_SHAPE`), and loads behind the head
  as far as `src/data/windups.js` says, per hold (`BEHIND`).

## The wrist: what a hand can hold

`src/player/anim/wrist.js` gives every hold a cost: the forearm's roll, the lean toward the little finger or the thumb, and the
bend. About 1 is as far as goes with ease, past 3 no wrist does it. The blade lies easily at 40 to 100 degrees to the forearm, on the thumb's side of it, and
a forearm only turns over so far: held forward the blade can't come round to the side the elbow points to, held in reverse it can't leave that side by much.
The second hand holds the end of the hilt loosely, up to 35 degrees aslant (`LOOSE_WRIST`).
Give a new key to a wrist that costs under 3 at the strike, and look at it from the side and from above.

## The arms: planned once, as the cut starts

Solved a frame at a time, elbows arrive late, flare and drop, and the forearm turns over in mid stroke. So `src/player/anim/arm-plan.js`
goes over the whole cut on its first frame (`planArm`): at a couple of dozen moments it tries every elbow that reaches the hilt, and takes the
one way through that costs a body least (`PLAN`: elbows hanging, clear of the chest and neck, wrists at ease, little swinging about). An elbow has
weight: what changes its speed is counted, and the way is evened out over the frames about it (`even`), so it never pops across while the hand
hardly moves. It starts from the arm as it is and ends in the guard's own hold, elbow and turn of the forearm both (`TURNED`), so the hilt needn't turn round in
the fist once he stands there. The frame-by-frame solver follows the plan.

- The plan needs to know where the cut is aimed, so `steerCut` works that out from the first frame on, with whatever is left of a turn the body
  spins into the cut. Anything new that moves the hilt during a cut has to be known then too, or the elbows are planned for another cut.
- It costs a millisecond or two an arm, on the frame the cut starts. Fewer moments (`MOST`, `PLAN_STEP`) before anything else if that must come down.
- A wind-up goes only as far as there is time for (`WIND_REACH` in `anim/saber.js`): from a saber trailing on the run the hilt comes up by the ear, not right over the crown.
- The second hand closes on the hilt last (`secondHand`), after the blade has been turned clear of him and the blend from the last move is in. When the guard is a
  one-handed one it lets go on the way home (`LET_GO`), unless the next cut is already asked for.
- A hand still on its way onto the hilt is not a hand that can't reach it (`offShort`). Only the second kind brings the hilt to it, or the hilt runs away after it.
- **A held cut waits in its chamber.** Its clock stands a little way into the stroke (`drawAt`), but the blade only sets off when it is let go: at `A.go`, not `A.wind`.
  Anything that runs with the stroke goes by `A.go`.

- `src/player/anim/cut-hold.js` keeps the hilt where both hands on it reach it with bent elbows. A hold taken for a cut is kept for all of it.
  While the second hand is still on its way onto it, the hilt is only as far on its way to that hold (`two` in `holdIn`).
- Between a cut and a guard a hand goes round its own shoulder, never straight past it (`roundShoulder`): an arm folded shut throws its elbow from one side to the other.
- `src/player/anim/way-round.js` picks the way the blade goes between two cuts and home to the guard: the shortest one that stays off him, off the floor and in
  his hands (`HAND` there is a rough version of the wrist). The staff's flourish is a wheel in front of him (`wheelBy`).
- `offFloor` in `src/player/anim/saber.js` brings the hilt up and lays the blade flatter where a deep lunge would put a blade in the ground.
- The free hand of a one-handed cut (`SWING_OFF`): out at the foe on the wind-up, back behind the hip before the blade comes past.

## The feet

`src/data/cut-feet.js` has the numbers, `src/player/anim/cut-feet.js` decides once per cut which foot goes where, `jedi-feet.js` moves them.

- **One step a cut.** The foot on the side the blade comes from passes and lands as the blade lands. A cut that hardly carries him, and all of
  Makashi, is a lunge: the front foot goes in and the back one is drawn up after it.
- **A foot on the floor never slides.** It turns on its ball and rolls its heel up, then the hips come down to it, then it steps.
- **The hips** settle into the blow over the whole step, no lower than keeps the knees off the floor (`LOW`), and a step is no longer than the leg (`pullIn`).
- **A cut he turns right round in** has a post, the foot he turns on; the other is carried round. **A leap** has both feet off the floor.
- **On the run** (`cut-stride.js`) he runs on under the cut, the stride's clock fitted so that a foot comes down with the blade.
- The travel of a cut (`driveSpan`) is laid around the strike, so the weight is on the front foot as it lands.
- After a cut on the run the arms go into the stride over a few steps, not in one frame (`_runK`).
- The legs are solved last (`plantFeet`), once the cut has turned and tipped the body, and again if anything eases the body over (`replant`).

## A saber lock with two blades in it
Whoever fights with two sabers uses both in a lock, hero or foe. `data/binds.js` has the holds, in metres from the fighter's own feet; `enemies/bind.js` picks them and works out, every frame of the struggle, the point where the blades meet.
- **Two on one:** the pair closes on the one blade like scissors, the lead from above and the other from below. A staff or a pike binds its own way, and the hero's two close on it there.
- **Two on two:** weapon hand against weapon hand high, off hand against off hand low, each pair on a point of its own.
- **A hold says where the fists and elbows are, never where the blades point.** Each blade runs from its fist through the meeting point, so it stays crossed wherever the arms can get to.
- The foe's arms are laid in `foestance.js` (`toBind`), the hero's in `player/anim/bind.js`. One blade on one is `lockKinds` (`data/duel.js`) as before.
- Co-op: the player in the lock says which hold it is and who is winning (`e.bindSaid`), and every other screen lays the foe from that (`seenBind`). A puppet's stance runs before its upper body, as on the host, or its sword arm is never laid.
- `smoke:kicks` checks that every blade in each kind of lock is on its point, on both screens in co-op.

## Two blades on guard
What a second blade is for while you guard. Numbers in `data/two-blades.js`; the rules in `player/jedi/two-blades.js`; which blow each one takes in `player/damage.js` (`behind`, `split`).
- **The staff guards your back** (`BACK_GUARD`). RMB held, a blow due from behind sends the staff over the shoulder on that side: `COVERS.staff` `BR`, `BL` and `BLo` in `data/blocks.js`, a held catch with `rear` set.
  One hand holds it, the other goes out open, the head looks round (`lookBehind`), and in the last moment the far blade leans onto the weapon (`leanTo`). Bolts, thrusts and blasts from behind land. It never parries.
- **Jar'Kai's split guard** (`SPLIT_GUARD`). With two or more in reach, LMB while RMB is held cuts with one saber (`swing.split`) and the other is held out against whoever strikes next, the one on their side.
  The cut opens away from it, so the arms never cross. It is an ordinary cut whose other hand has its keys replaced (`anim/split-guard.js`), so that arm goes by a guard's elbow and wrist, not the cut's plan (`armsByPlan`).
  No second beat (it cuts harder and costs less to make up for some of that: `dmg`, `cost`), no heavy, no finisher, a shorter step. A blow from the one you cut at still clashes. With fewer than two about, RMB + LMB is the saber throw.
- **Coming home**: both leave the guard slowly (`saberPose.homeT`) or the hand crosses 30 cm in a frame.
- `guardBlade` says which blade a foe's weapon is brought onto (`contactPoint`, `crossBlades`, `reachBlade`).
- Film and measure: `node tools/shots/two-blades.mjs <out> splitR:diagL,backL` (`+g` turns the grip, `TRACE=1` prints every frame). Test: `smoke:two-blades`.

## Checking a change

- `npm run smoke:blade-meets` (with `ONLY=sides`, then `ONLY=stances`), `smoke:block-dirs`, `smoke:animation-contract`.
- **One code poses many people**: you, whoever you change into (1, 2, 3 in the sandbox) and every hero the game plays beside you (`src/player/stand-in.js`).
  What a pose remembers from one frame to the next goes on `player`, which is swapped with the figure, never in a variable of the file. The Jedi's feet and the
  gunners' keep different things under `player._footing`, so each starts afresh from the other's. `smoke:allies` (`ONLY=body`) and `smoke:speeder` catch both.
- Watch it at full and at half speed, from the front, the side and behind: every form, the first three cuts of the string, A, D and W cuts, a heavy, and a cut on the run.
- Things that looked fine in stills and wrong in motion: a hand that jumps in one frame, a foot that skates while the hips turn, a cut that starts by going the wrong way.
- The clock is cut up so that one frame ends exactly on the strike (`strikeFrame` in `jedi/weight.js`), every step before it a little shorter. One short step alone reads as the blade stopping.
