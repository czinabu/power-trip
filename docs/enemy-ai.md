# Enemy AI

How grounded enemies find their way to the hero, and the knobs to tune it. Combat timing (wind-ups, swings, attack
tokens) is unchanged by this and lives in `src/data/enemies.js` (`ENEMY_TYPES`, `ENGAGE`).

![Before and after: enemy paths in Jedha, Mustafar and Exegol](enemy-ai/pathing-before-after.jpg)

## Pathing

| File | Holds |
|---|---|
| `src/enemies/nav.js` | The nav grid and flow field. `buildNav()` runs after every arena build; `updateNav()` refreshes the field toward the hero; `navSteer()` gives a foe its heading. |
| `src/enemies/ai.js` | `updateEnemies()`: uses `navSteer()` in the chase, the fuse rush, the ranged flank, and the stuck check. |
| `src/enemies/director.js` | Hands melee attack tokens to the foes closest by **walking** distance. |

- The grid is 0.6 units a cell. Each cell stores its clearance to the nearest real solid; climbable steps don't count,
  so foes still walk up the Jedha dais and the catwalks.
- Two body sizes path separately: troopers need 0.62 of clearance, brutes and other big bodies (radius above 0.85)
  need 0.95. Keep cover gaps wide enough for a brute (see `world-guidelines.md`).
- A foe walks straight at the hero whenever that line is open. Only when cover or a live hazard is in the way does it
  follow the field, aiming at the farthest point down it that it can reach in a straight line.
- Hazard zones and vents cost extra from just before their warning until they stop firing, so foes walk around a lava
  surge. They are never walls: a foe still crosses when there's no other way, and Push and kicks still throw them in.
- The flow field ignores flyers (jet troopers) and mind-tricked allies; they steer as before.

## Movement

Troopers move with the hero's ground handling and legs, so they read as people rather than sliding statues.

- Momentum (`enemies/ai.js`, the chase): speed builds at the hero's `MOVE.accel`, stopping or turning back brakes at
  `MOVE.brake`, and reversing hard at speed plants the feet for a pivot. The body turns at the hero's capped turn rate
  (faster once it's in the fight). Any other state (a windup, a stagger) starts the chase again from a standstill.
- Legs (`enemies/gait.js`): each leg is three bones (hip, knee, ankle) that skin the body's own mesh (`kit.js`
  `k.bone`), so they add no draw calls. They play the hero's motion-captured stride from how far the unit actually
  moved, with planted-foot locks and leg IK, so every state that moves a trooper (the chase, a lunge, a fuse run, the
  pursuit quarry) gets real footwork. The prowl round the ring is the captured walk; the charge is a run. Standing,
  feet stay put and step when the body moves or turns off them. Each foot stands on what is under it and the hips
  sink to the lower one; the body bobs with the stride and leans with acceleration.
- **A felled foe goes limp** (`enemies/ragdoll.js`, tunables `RAG` in `data/ragdoll.js`): fifteen points held apart by its
  own bones, let go with the blow's speed and its own. Its knees give, it goes the way it was struck, and comes to rest on
  whatever is under it. `ragStep` moves the points and puts the root at the hips; anything else may go on moving
  `e.group` or `e.vel` and the points follow; `ragPose` turns the joints last of all. A cut's own beat
  (`enemies/defeat.js`: the legs left standing, the reel off a lost arm) comes first. Final bosses, beasts, riders and a
  body left sitting against a wall don't use it. A cape comes to rest on his legs or the ground, band by band (`RAG.cape`). Each joint turns only as far as a person's (`RAG.limits`): the points are
  pushed back inside, and `ragPose` clamps what is left. The joints may never add speed, or a folded body throws itself about.
- **Bodies stay** (`enemies/fallen.js`, `FALLEN`): a second and a half after it is down a foe leaves `enemies`, so nothing
  aims at it, counts it or walks round it, but its body lies there. At most 4, 8 or 12 of them by graphics quality; the
  oldest go first, out of sight if they can. A scene, the hub or a new arena clears them. In co-op the host sends where
  the hips go and each guest's copy falls round them. Tests: `npm run smoke:deaths`; films: `tools/shots/deaths.mjs`.
- Jet troopers and leaps hang their legs; knockdowns, ragdolls and get-ups let them go straight.
- Bosses (`boss/boss.js`, `BOSS_GAIT` in `data/bosses.js`) use the same legs, sized for their 1.4x body (`legScale`).
  They are heavy: slower accel and brake, a slower turn while walking up (his attacks still aim as before), a long pivot,
  less bob and lean, and a thud (dust and a little camera shake) at each footfall near the hero. They pace in the captured
  walk until phase III, then run. Blinks, jet charges, retreats and the ground-pound leave the ground; dying lets go.

## Behaviours

- **Stuck check:** a chasing foe that covers less than a third of the ground it tried to in half a second sidesteps
  toward the more open side for 0.6s, then re-routes.
- **No swings through walls:** a melee foe won't wind up on the far side of cover taller than 1.3; it keeps walking
  around. Low cover can still be struck over.
- **Committed swings:** purge troopers and brutes (`ENGAGE.commit` in `src/data/enemies.js`) turn with you through the
  wind-up at a capped rate, then lock their facing a beat before the swing and cut down that line. The blow lands only
  inside a front arc of it, so a brute's slow overhead can be read and stepped out of, even at a walk, and a
  trooper's quick cut misses a hero already running to the side (`SIDESTEPPED`). The miss leaves the foe facing where you were, a little longer in its recovery. Standing still,
  walking off a trooper's line, or moving too late still gets you hit; backing out of reach works as before. A skilled
  blade commits only to its straight cuts: overheads, thrusts and slams (`aim` in `FOE_CUTS`); its wide ones follow you.
  Lancers, sentinels, the Warbringer and bosses still track all the way.
- **A brute's two weapons:** the maul, or a great vibrosword (`BRUTE_BLADE` in `src/data/enemies.js`; `e.arm` says which,
  and it stays `type: 'brute'`). The sword comes sooner, hits lighter and sweeps wide, so a sidestep doesn't beat it:
  parry it or back out of reach. It never guards. About four brutes in ten bring one, less likely right after another.
  Named brutes and the Warbringer keep the maul. In co-op the weapon travels as a flag (`SWORD`, `src/net/foes.js`).
  Tests: `npm run smoke:brutes`.
- **Room to swing:** a blade is fought at the blade's length, never chest to chest (`CONTACT.blade`, `src/data/movement.js`). The
  hero's own step stops there, a hit, a block or a parry drives a standing foe back to it (`bladeGives`, `foeGives`,
  `src/enemies/duel-ground.js`), and a foe who isn't striking backs off while a hero fights from closer (`src/enemies/heroroom.js`).
  Never from one who only walks up to him: a ring or a line of them has to hold.
- **What stops a lightsaber:** another saber, a powered vibro edge or electro weapon, and beskar. Nothing else. A maul only
  stops a cut on its powered head (`ARM_LINE.maul` and `meetsWeapon`, `src/player/jedi/clash.js`): the blade goes through the
  haft. A Sentinel's shield is carved through (`src/enemies/shield-cuts.js`): each cut leaves a gash and wears it down, the
  bearer stands its ground, and it falls apart after about three. A new weapon or shield has to say which side it is on.
- **What armour does to a cut** (`src/enemies/armor.js`, numbers and which model wears what in `src/data/armor-bite.js`): robes and droids
  don't slow the blade; a trooper's plates drag it for two or three frames and never save him a hit; a brute's turn a light cut on the
  chest aside until he is at half health; beskar stops it. The gaps are the legs and the back, a staggered foe, and a brute's head. A new
  armoured model needs a line there, or a dress its own `wear`. It is worked out from what every screen has, so a co-op guest judges their
  own cuts. The final bosses keep their own rules, and wooden sabers know no armour. Test: `npm run smoke:armor-bite`.
- **The firing line** (`src/enemies/firing.js`, numbers in `FIRING`, `src/data/tactics.js`): each gunner takes a place of its own to
  shoot from: open ground at its range, a clear line to the hero, a share of a fan in front of him, nobody else beside it or in its
  way. It sidesteps there, and looks for another when he moves off, comes close or puts something between them, or after a few
  seconds. One gunner a frame looks. It shoots over whatever stands lower than the chest, holds its fire for a moment while another
  foe is in the line, and never fires into a wall at its own muzzle. With no such place it hides, then flanks. The ARC trooper's
  enemies take cover first (`coverfight.js`), and a side with its own way of fighting keeps it.
- **Strafing** (`src/enemies/strafe.js`, a row per kind in `FOE_STRAFE`, `src/data/foe-strafe.js`): nobody in attack range stands
  still. Each kind sidesteps to its own rhythm and pace between attacks, and shooters go on doing it as they aim (or plant for the
  shot, as a marksman does) and after it. A blade keeps still while it winds up and while it stands open after a swing: that is your
  tell and your opening. Duellists have their form's footwork instead (`FEET`). A new kind of enemy needs a row. The legs (`HIPS`, `src/enemies/gait.js`): the
  hips turn the way it goes and the chest stays on you, so the feet pass in front of each other. Now and then (`step` in its row)
  it takes a true sidestep instead: slow, square to you, the feet never passing. The legs pick it from the speed (`SIDE`), so a co-op
  guest sees the same; look with `tools/shots/foe-strafe.mjs`. Test: `npm run smoke:foe-strafe`.
- **After anybody else** (`src/enemies/route.js`): the flow field leads to this browser's hero only. A foe after a co-op partner, a
  squadmate or a mission's goal walks a route of its own, one search a frame between them all. Ask `wayTo`, never `navSteer`, for a foe.
- **Cutting you off** (`src/enemies/intercept.js`, `ENGAGE.cutOff`): a blade after a running hero makes for where he will be, at no more speed.
- Measure all of it with `npm run sim:foes` (what each column means is at the top of `tools/foe-sim/sim.mjs`); test: `npm run smoke:foe-lines`.

## Attack turns

Melee foes take turns, the way Arkham and Fallen Order fights work (`ENGAGE` in `src/data/enemies.js`,
`src/enemies/director.js`).

- At most **two** melee foes hold an attack token at once (Padawan: one). Deeper waves and survival don't add more.
- **Online co-op:** each foe picks one hero to go after (`src/enemies/targets.js`, tuning in `TARGET` in
  `src/data/coop.js`): the nearest, plus a penalty for every other foe already on that hero, so a crowd splits. It keeps
  its pick through an attack and re-picks every second or two. Attack tokens and ranged slots are counted **per hero** (two heroes: up to four melee foes; bosses, champions and revives scale in `SCALE`, `src/data/coop.js`),
  so each hero gets the same fight as solo. The flow field leads to this browser's hero, so a foe after the partner
  walks straight in and steers round cover. Solo there is one hero and none of this changes anything.
- Everyone else stalks a ring `ringPad` beyond its reach, circling with its guard up, and never swings from there.
- When a turn ends (the holder swings, is staggered or floored, dies, or gives up after `tokenHold`), the next foe
  closest by walking distance steps in after a short `handoff` beat (0.9s Padawan, 0.55s Knight, 0.3s Master).
- **Two duellists trade turns** (`ENGAGE.trade`, `pairUp` in the director): with exactly two of them near a hero, one attacks
  at a time on every difficulty and the turn goes to the other when it ends (now and then the same one keeps it, never
  twice running). The one waiting circles a little further out, to your side, and a gold flare and a rising hum on its
  blade (`watchTurn` in `src/enemies/blade-glint.js`) say its turn has come. Three or more use the rules above.
- Ripostes and a feint's real follow-up need a turn too: with both slots taken, the foe backs off instead.
- Bombers, the Warbringer and ranged foes aren't in the queue; ranged foes have their own firing slots.

## Duelling

Sword-armed foes with a profile in `DUEL_PROFILES` (`src/data/duel.js`) fight like duellists. The code is
`src/enemies/duel.js`; `ai.js` calls into it when a foe commits to a swing, every wind-up and strike frame, and once a
frame per living duellist.

- **Guard:** a duellist covers one line (left, right or high from the hero's view) and holds its weapon there. Magnaguards
  and Sith acolytes also show a pale arc on that side. A cut on the covered line is turned at the profile's `block`
  chance, other lines at a fraction of it (`DUEL.offLine`). The line a cut comes in on is where its swing starts
  (`cutLine()`): D starts on the left, A on the right, W and finishers come down high.
- **Where you put the cut decides it** (skilled blades, `judge` in `duel.js`, `DUEL.aim`): no dice on a saber cut. The
  covered side always turns it, the open side always strains the guard, and the same aimed cut again is parried. Right
  reads in a row knock the guard wide (`DUEL.press`: 3 for a named foe, 2 for the rest). A press with no direction walks
  the form's string by itself: it earns little strain (`TIRE.bare`), never counts as a read, and is parried in a hurry.
  A named foe goes back to cover the side before last, so a left, right, left pattern can't be learnt by heart.
- **A miss is an opening** (`missedYou`, `DUEL.miss`): when the last blow of a skilled blade's attack hits nothing, because
  you backed off, walked round it or slipped it with a clean duel step, the first cut in lands. Co-op guests get it in the snapshot (`NG.miss`).
- **The duel step** (`src/player/jedi/step.js`, `MOBILITY.step`): a tap of SHIFT in a fight. `slipBlow` judges it as the blow
  lands. Clean means on the beat (the parry's window) and the right way: away from the side the blow comes from, either
  side of an overhead or a thrust, back from one at the legs. Makashi may also step back, Djem So and Juyo forward. That
  ends the foe's string and opens it. The wrong way, or a guess, is only safe while the step's own protection lasts, and
  opens nothing. Step after step wears thin (`step.tired`).
- **Strong foes read your step** (`noteStep`, `readStep`, `MOBILITY.step.read`): a Knight, a Master or a named duellist that has
  seen two steps running go the same way cuts from that side next (a thrust, if you always go back) and follows you if
  you go there again. Not on Padawan. In co-op a guest's screen judges its own step and tells the host (`net/foefire.js`).
- **Meeting your blade** (`src/enemies/meet.js`, times in `DUEL.meet`): a block is two blades crossing, for every foe with
  a guard and in every mode. A foe that means to turn a cut waits for it on that side while your blade is chambered, then
  goes for the blade itself. `meetBlades` (`src/player/jedi/clash.js`) is the only place a saber cut is blocked. A cut that
  reaches the body without crossing the weapon lands (`CUT THROUGH`: a small wound on a skilled blade, which can still
  answer). A foe that slips a cut leaves as it comes loose. Stomps, finishers and the Mandalorian's fists keep the
  older rule, decided on contact.
- **Reading you:** the same line twice in a row and the guard locks onto it (amber arc, `READ YOU`) until you change it.
- **Posture:** each turned blow adds strain (more for finishers and Djem So, a lot for a kick or a jet charge). Past the
  profile's `posture` the guard breaks: the foe staggers, wide open. Posture drains back when left alone.
- **Tiring** (`src/data/duel-tire.js`): strain is also how tired a skilled blade is. Past its form family's `from` its
  weapon sags and moves slower, its dodges, parries and answers fade, and a cut it would have turned can slip in
  (`LATE BLOCK`: a small wound, then a short rest before the next). Each cut adds its share until one is in (no dice), and
  the shares grow until the guard breaks. Varied cuts
  tire it, the same cut barely does. Your form's weight times the form counter sets the rate, kept inside `TIRE.rate`;
  its family sets what goes first (speed: footwork, guard: holds longest, power: slow answers). The strain bar turns
  orange when cuts can slip in. A cut into its wind-up is beaten aside for a little strain, if its blade gets there.
- **Your guard tires too**, more gently (`TIRE_YOURS` in the same file, `src/player/jedi/guard-tire.js`): every duellist's
  blow on a guard you hold adds to `player.guardTire`, by your form's family and the form counter. Tired, the guard sets
  off later and turns slower, so the late cuts of a string can find it on the `WRONG SIDE`, and a blow costs more breath.
  Nothing slips through by chance. A guard steered by hand feels little of it, a parry gives a lot back and its window
  never shrinks, and lowering the guard rests it fastest. The blade hangs lower and the stamina bar turns orange. The
  Mandalorian's beskar and Darksaber have no side to miss, so tired they only cost more breath.
- **The aimed block** (`GUARD_AIM` in `src/data/duel-guard.js`, `mustAim` in `src/enemies/duel.js`): your guard follows
  lesser duellists by itself, but not a Knight, a Master, a champion or a boss. Theirs wear gold brackets on the form
  badge (`e.aimAt`). Your guard stays where you last put it (overhead to start), and their cut on another side goes past it for
  `graze` of its harm (Padawan: it still holds, at a heavy cost). A parry catches every side. While one of them swings
  at you, a lesser foe's blow is held wherever your guard is. Not for the gunners, a duel between players, or the training partner.
  Settings: AIMED BLOCK, STRONG FOES or OFF. Test: `smoke:duel-aim`.
- **Offence:** each swing is planned when it starts: its line (shown by the wind-up pose), whether it is a feint (it
  switches side at `DUEL.feintAt` and comes in fast, so a reflex parry whiffs), a held strike (waits at the apex), a
  thrust (white tell; a held block can't stop it, parry or dodge), and how many cuts follow in the string.
- **Real cuts:** a duellist swings the hero's own cuts (`FOE_CUTS` in `src/data/duel.js`): flat cuts, the downward
  diagonals, the overhead, the rising cuts, a sweep at the knees (the low line, so your guard drops to meet it) and the
  thrust. Each has a wind-up pose that shows where it comes from, a follow-through, a chest turn, a lean, a hip drop and
  a step that goes the way it sweeps. `windupPose` / `strikePose` in `enemies/duel.js` play them; a string flows, each
  cut winding up from where the last one ended. `tools/enemy-lab.html?cut=all&only=acolyte,duelist` loops them all.
- **What a blow looks like:** three keys a cut, as the hero's own have (`src/data/cut-keys.js`): the weapon out on the side it will come
  from, on you as it lands, and out the far side. `enemies/cut-lay.js` draws them over the arm's plain angles for every foe that strikes
  up close (sabers, both grips, staffs, swords, mauls, pikes, a Mandalorian's vambrace blade), on a co-op guest's screen too (the cut and
  how far along it is are in the snapshot). `FOE_CUTS` still decides the line, the step, the lean and the clock, and `cut-reach.js`
  paces the stroke so that the weapon is on you, or on your blade, as the blow is judged. A scripted blow names its cut with `e.blow`
  (the Marshal's baton, Vexis's blink). A new cut needs its keys here and a line in `CUT_FROM`. To measure and film every one:
  `tools/shots/foe-swings.mjs`; test: `smoke:foe-swings`.
- **An arm goes round its own body:** a swing from the far side, the way back from one and the second hand on a hilt are all brought
  clear of the trunk by `enemies/arm-clear.js`: the elbow swings out to the front only as far as it has to, then the hand is held further
  out, and a second hand that could only get to the hilt through the chest lets go of it. The weapon keeps pointing where it did. The
  trunk it keeps out of is `src/data/foe-trunk.js`. A blade on the forearm is left alone, since there the arm is the blade. To measure
  and film it: `tools/shots/foe-arms.mjs`.
- **Strings:** the profile's `moves` picks the order it walks its cuts in (`FOE_STRINGS`): the rank and file a few plain
  cuts, the magnaguard spinning its staff through, the acolyte round the clock, each form master in its form. A string
  of two or more cuts may end in its FINISHER (`finisher` chance): a spinning cut (the body turns a full circle, the blow
  lands as it comes round) or Djem So's two-handed slam into the ground. A finisher winds up longer, lit amber, and
  leaves the foe standing open. Padawan strings run a cut shorter with no finishers; Master's duellists one longer
  (`STRING_DIFF`).
- **Footwork:** duellists with `footwork` fight at the edge of your reach (`FOOTWORK`). With an attack turn they first
  measure you from just outside it for a beat, then wind up from up to `reachIn` further out than a trooper would and
  step in through the wind-up and the cut. After a string (not a finisher) they skip back out. A share of their slips
  (`side`) are sidesteps round you instead of a backstep. The attack-turn limit is unchanged: measuring holds the turn.
  Between strikes they keep moving (`FEET` in `src/data/duel-ground.js`, `src/enemies/duel-ground.js`): every beat they
  circle, press in, give ground or hold, by their form and by who is tiring, and the feet are planted before the blade comes.
- **What it does with its turn** (`src/enemies/duel-intent.js`, numbers in `INTENT`, `src/data/duel-intent.js`): in the beat it measures
  you a duellist may do one of three things, by its form and rank. It **presses** when you give ground, sit behind your guard or
  cut at nothing: it strides in with two or three honest cuts (no feint, no held strike) and ends overreached (`DUEL.miss.spent`), so
  the first cut in lands, though it is worth less than off a plain miss, and backing away from it or sitting behind your guard
  the whole time earns nothing (`pressEnd`); parry any blow of it and it is open there and then
  (`pressed`). A guard held too long is still answered with the thrust (`DUEL.siege`). It **circles**: one short arc toward the side
  your guard isn't on, then a cut from that same side; strike first and it breaks off. Or it **waits** (Soresu) for your
  mistake. Ataru, Juyo and Djem So press, Makashi circles. Adepts do a little of it, masters and named duellists end some
  circles in a press. One foe presses a hero at a time; a crowd of three or more, final bosses, training partners and
  initiates do none of it. In co-op the host decides, and a guest's opening travels with the snapshot. Test: `smoke:duel-intent`; balance:
  `node tools/duel-sim/sim.mjs intent`.
- **Heavy blows on a guard** (`STAGGER`, `src/data/heavy-stagger.js`; `src/enemies/stagger.js` and `src/player/jedi/stagger.js`): a guard
  that turns a heavy cut is jarred for a moment (the last cut of a string longer, a kick longest): no cut and no kick until it is over,
  though the guard, a parry and a step are still there, and nothing jars it again for a second. It works both ways, and by form: Djem So
  hits hardest, Makashi and Soresu shrug it off soonest. A parry costs nothing and leaves whoever struck a heavy open longer. An honest
  turn may be one heavy cut instead of a string (Djem So and Shien most, never initiates, a crowd of three, final bosses or training
  partners): its wind-up is half as long again, lit amber, with an amber wedge on the blade, and a cut you aim into it in good time
  breaks it off. Against a guard held up for a second it is twice as likely, and if you only block it one light cut follows. In co-op the host decides; a guest's own blows and guard are judged on the guest's screen. Test: `smoke:heavy-stagger`.
  Scripted duels (`tools/duel-sim`, 72 a style, a middling player): only light cuts win 93%, mixed 96%, only heavies 90%; only hiding behind the
  guard 63% (60% before). Clips: `node tools/shots/heavy-stagger.mjs <out dir>`.
- **The Force in its hand** (`src/enemies/foe-cast.js`, numbers in `FOE_POWERS`, `src/data/foe-powers.js`): an acolyte of Adept rank or
  over, or a named one, shoves you off when you have stood on it too long; from Knight rank up it also drags you in from range and
  cuts as you arrive. Its state is `cast`: the off hand up and open, the red DODGE tell, no guard. A dash or a step out of
  the hand's way beats it, any Force shove of yours breaks it (and leaves it open, `DUEL.miss.side`), so does a cut (a `CUT THROUGH` wound, not the duel) or enough shots, and Force Barrier holds it
  off. It is spent as an attack turn, one caster a hero at a time with `gap` s between casts, never while another blade is
  swinging at you, from behind the camera or over a drop. Final bosses and a lesson's sparring partners don't; the acolytes a lesson sends for real do, and
  the practice ring's mirror has both, where they move you and score nothing. How far it moves you goes by the gap between its Force
  Level and yours. In co-op each screen judges its own hero. Test: `smoke:foe-force`; balance: `node tools/duel-sim/sim.mjs intent`.
- **Giving ground:** a blow drives whoever took or blocked it back a step (`GIVE`): less for a clean block, more for a
  wrong side or a guard knocked wide. A parry holds the hero where he stands and drives the foe back.
- **Counter:** a foe that turns a blow may answer at once, but only if it holds or can take a free attack turn.
- **Saber lock:** your cut meeting a duellist's strike mid-arc binds the blades (`LOCK`). It drives into you in waves
  (`DUEL.lock.surge`), and one LMB press as each lands turns it back; a press too soon doesn't, so clicking fast loses.
  Settings · SABER LOCK · HOLD takes a held button instead (`DUEL.lock.hold`). Or break it with a kick (stamina) or a
  Force push (Force). Win and the foe reels with your riposte ready; lose and its blade gets through.
- **The struggle:** before each wave the foe rears back, its body flares and two marks close on the bar's marker; they
  meet as the drive lands. The balance shows on the
  bodies (`press3d`): the loser is driven back and bends away, its blade forced up, and the crossing point slides
  toward it. You stay squared to the foe for the whole bind whatever the camera does (`player.lockFace`).
- **Bolts:** acolytes bat blaster fire back at the shooter from the front.
- **Bosses:** Vexis and the Magistrate swing real cuts too (`BOSS_CUTS` in `src/data/bosses.js`, `bossCut` in
  `boss/boss.js`): each blow of a chain is a different cut, never the same line twice running, and the last is always the
  overhead. The blade comes through the cut as the blow lands, and the last one follows through.

- **Breath:** duellists (staff magnaguards, Sith acolytes) have their own stamina (`stam` in the profile, `DUEL.breath`).
  Blocking, slipping a cut, swinging, stringing and countering spend it; a parried swing or a lost lock drains it. Run
  it dry and the foe is WINDED: no guard, no slip, no counter, and it gives up its attack turn to back off and recover.
  Its breath shows as a thin pale strip under the posture bar.
- **Mash reading:** cuts that follow each other within `DUEL.rhythm.gap` build a streak. From the second quick cut on, a
  duellist may PARRY (profile `parry`): your blade is thrown off, you lose stamina and flinch, and it ripostes at once.
  Pause, change line, kick, or finish the string and it can't read you. (A skilled blade goes by `DUEL.aim` for cuts.)
- **Openings:** any melee foe that swings and doesn't chain into another cut is open for most of its recovery
  (`DUEL.open`). A duellist can't guard in that window, and any blow that lands in it hits 1.3x harder (`OPENING`).
- **Parts of a named duel** (`src/data/duel-parts.js`, `src/enemies/duel-parts.js`): a mission's named duellist changes how
  it fights after its first big hit. It gives ground, twirls, then takes a new form or one of three plans (longer
  strings, more feints, strikes back); its mission's rage is the last part. The duel plate says which. No extra health.
- **One on one** (`PERFECT.solo`): a magnaguard or acolyte met alone holds its guard and breath longer (10 to 12 s for the
  duel sim's bot). One that has had company keeps the usual numbers to the end.
- **Elite ramp:** duellist skill (block, counter, parry, breath) starts at 0.8x on wave 1, is as listed by wave 9 and
  climbs to 1.25x by wave 22 (`DUEL.eliteRamp`), so the endgame is for players who read guards.

## How a fight's motion joins up

The AI sets each foe's weapon arm, staff and lean outright, state by state. `enemies/flow.js` makes one motion of it: when a
joint breaks off what it was doing (a cut ending, a guard thrown up, a parry), it carries on for a beat and settles onto the
new pose (`FLOW.time`). It also folds the sword arm at the elbow in the wind-up and straightens it through the cut.

- Set poses the way the AI does and let `flowPose` blend them; don't ease a state change by hand.
- It is looks only: a cut in flight is where the AI has it when the blow lands, and blows that stagger cut straight through.
- A foe with a planned cut (`e.plan`) winds up on `windupPose` alone, so the arm shows the line it is about to cut on.
- Through a strike the feet are placed, not cycled, and a fighting foe stands with its feet apart and its hips over them
  (`gait.js`, `FIGHTS`, `HIPS_OVER`).
- A co-op guest's foes run the same code on the poses it is sent (`net/foes.js`).
- `node tools/shots/foe-motion.mjs` watches scripted fights for joints that jump in one frame; `DIST=` checks another build.

## Grounded pace (souls-style)

Movement was slowed so a fight can't simply be outrun, while keeping distance is still possible at a price.

| What | Where | Now |
|---|---|---|
| Run speed | `CFG.player.speed` | 6.4 (was 7.2); Ataru's form multiplier 1.25 (was 1.42) |
| Sprint | `MOVE.sprintMul` | 1.3x; free, running never costs stamina |
| Duel step | `MOBILITY.step` | a tap of SHIFT in a fight: 2.4 m (Soresu 1.5, Ataru 3.2), safe for 0.22 s, 11 stamina (Ataru 1.5x, Djem So 1.2x); no step without it. Held, it becomes the Force dash |
| Troopers | `ENEMY_TYPES.grunt` | 44 hp, 6.2 speed, barely guards (block 0.06) |
| Duellists | `ENEMY_TYPES.duelist/acolyte` | 6.0 / 6.6 speed: faster than your run, slower than your sprint |
| Wave sizes | `LEVELS`, `genEndlessWave` | about 40% fewer bodies, mostly troopers; survival caps at 22 |

`window.GAME.duel` exposes the tables, `eliteRamp()` and the lock in the dev console.

## Hitboxes

Every attack that touches a foe tests the same body: `src/enemies/bodyshape.js`, with each model's shape in
`src/data/bodyshape.js` (legs, torso with the arms, head), measured off the models. The shapes live in the model's own
space, so they turn, scale (elites too) and tip over with it.

- Blaster bolts, rockets, whistling birds and detonators sweep their whole step each frame, so a fast shot can't pass
  through a body, and they hit the first body along their path. Only the head band is a headshot.
- The Mandalorian's crosshair converges on the body it's over, using the same shape.
- Blasts measure to the nearest point of the body, not the feet. Cones and rings (Force push, pull, slam, repulse,
  judgement, the flamethrower, the darksaber slash, the spear) reach any part of the body inside them.
- The saber blade tests the points it sweeps through against the same shape.

Open the game with `?hitbox` in the URL to draw every foe's hitbox as a wireframe (yellow = head).

## Fighting the hero's squad

Troopers (`FODDER` in `src/data/allies.js`) can turn on a squadmate (`src/allies/squad.js` `foeAllyTarget`) when it is
`aggroBy` metres closer than the hero, but never more than `aggroShare` of the living fodder at once. A foe on a
squadmate (`e.onAlly`) skips the hero-only behaviour (attack tokens, officer orders, pincers, stalking, ranged slots)
and walks straight at its target. Champions and bosses never pick a squadmate, and a duellist or heavy only turns on a
Jedi who has gone in on it (`drawBig`, below). While the hero is
downed, melee foes hold off them and look for the squad instead, so a revive is a race against ranged fire, not a
foregone death.

## Checking it

`window.GAME.nav` exposes the grid (`NAV`), `navSteer` and `navDist` in the dev console. `NAV.dist[0]` is the
trooper field and `NAV.dist[1]` the big-body field: walking distance to the hero per cell, row by row from −half.

### How the squad thinks

What a squadmate decides for itself is in `src/allies/minds.js`, every number in `src/data/ally-minds.js`. Orders come
first; this fills in between them. A squadmate's kind comes from who it is, wherever it joined from:

- **Jedi, the guardian:** whoever threatens the hero first, bolts sent home, detonators thrown back, a body in front of a
  badly hurt hero. With nobody near to fight for a while it goes further out for a lone gunman.
- **Mandalorian, the hunter:** a quarry each (jet troopers and marksmen first), a jetpack jump, a short burst of flame.
- **Trooper, the fire team:** all on one target, moving by turns.
- **Everyone:** runs from a blast, drops back when hurt, picks up a friend, throws a detonator into a crowd, leads a moving
  target, and with the last trooper down gives a small hand on a plain big foe (`big`), never a boss or a champion.

The host's browser decides; a co-op guest sees the result through the squad snapshot. `npm run sim:squad` (after a build)
plays the same fights over and over and prints how long they take and what the squad and the hero lose.

**Orders to one man are the trooper's alone.** `giveOrder` and the wheel answer only to a trooper (a co-op trooper partner's still reach
another hero's squad). A Jedi's or a Mandalorian's squad always fights FREE ENGAGE, and a mission with a place that wants
holding calls `squadWanted(x, z, r)` each frame: the two nearest rifles step onto it while no hero is there.

**The Jedi's calls** (`src/allies/battalion.js`, numbers and words in `src/data/battalion.js`): a Jedi leads the clones as a whole and
never one of them. H, tapped, is WITH ME: the squad goes in beside the hero (`chargeSpot` in `squad.js`), and every stretch of a
moving front that is holding gets up and goes out at the row across from it (`charge` in `game/front.js`), as far as a hero has gone. H,
held, is HOLD THE LINE: the squad takes cover, the rows lose fewer men, and a push nobody meets takes over twice as long to go through.
A charge never breaks a row (`leaves`), and leaves alone whatever holds it together. Whoever answers signs up with `answer()`. The host
keeps the clock and sends it (`bat`, `bts` in `net/squad.js`). With a trooper in the party the squad answers to them and the Jedi has only
the line. Tests: `npm run smoke:battalion`, `npm run smoke:coop-battalion`.

**The Padawan in a duel** (`src/allies/padawan-duel.js`, numbers in `src/data/padawan-duel.js`): in a boss or named duel Tavi
leaves the squad's ring for the foe's flank. `yourWork` reads what the hero is doing (press, hold, open, lock) and picks the
mode: wait, round, strike, back, clear, cover. T is the one call. Limits: `most` of its health, never the last `keep`, never
the blow that breaks its guard, and a cut from the front meets the blade. Test: `npm run smoke:padawan`. Balance:
`node tools/duel-sim/sim.mjs bosses --padawan 2` against the same run without the flag.

**The Padawan keeps out of your way** (`src/allies/padawan-way.js`, numbers `way` in `src/data/padawan-duel.js`): the ground
between you and the foe you're on, and the sweep of your blade, is yours, in every kind of fight. Every spot the Padawan is
given goes through `waySpot` (moved to the side they are on; the other side is reached round the foe's back or behind you),
and every step through `wayStep` (off that ground at once, and short of it otherwise). Badly hurt, you are helped from the
foe's side: they draw its eyes, they don't stand in front of you. Test: `npm run smoke:padawan-way`.

**The Padawan's form** (`src/allies/padawan-forms.js`, numbers in `src/data/padawan-forms.js`): Tavi knows three, the ones in
the hero's slots with Shii-Cho, Makashi and Soresu filling any empty one, and picks by the fight: a crowd, one blade, guns,
something big, being badly hurt, plus a little plain liking. Never by the form in the hero's hand. At most one change in `hold`
seconds and never mid-cut. Test: `npm run smoke:padawan`.

**Jedi the mission walks** (Vael behind the children in `chains`, General Kast in `order66`) aren't squadmates: the mission
says where they stand, and `src/allies/guardian.js` has them fight from there (cut the rank and file in reach, push a crowd,
catch bolts). To make an escort one, give it `guardian: true` and an entry in `GUARDIANS` (`src/data/hero-allies.js`). A
story guest in a mission built for the hero alone (Vael at the academy) is a squadmate marked `aide`: he fights, but gives
no second chance, doesn't hold zones, and each ambush on an escort brings two more troopers (`game/mission.js`).

## Tactics and squad roles

The data is `src/data/tactics.js`; the code is `src/enemies/tactics.js` (plus `src/enemies/grenades.js`). `ai.js` calls
into it at the same points it calls `duel.js`. `window.GAME.tactics` exposes the tables in the dev console.

![The officer, the grenadier and the purge lancer](enemy-ai/new-enemies.jpg)

- **The ramp:** every trick below scales with run depth (`RAMP`): about a third of its chance on wave 1, all of it by
  wave 9 (campaign waves add up across levels; survival uses the survival wave), times the difficulty.
- **Rank-and-file feints and held swings:** purge troopers and sentinels have `feint` and `delay` in their duel profile
  with `ramp: true`. Brutes and lancers (no duel profile) use `TROOP_MELEE`: a held swing hangs and trembles at the apex,
  a feint checks the swing, settles back, then comes again fast.
- **Blaster fire:** line troopers (blasters, jet troopers) sometimes fire a double-tap (a second bolt 0.16s behind) or
  hold their aim a beat longer (`TROOP_FIRE`).
- **Pincers:** when a second foe takes an attack token while another holder closes from the same side, it swings wide
  to come in from an angle off the first (`PINCER`). Rear wind-ups still get the longer tell.
- **Officer:** hangs back with a sidearm and calls an order every 6 to 9 seconds with you in sight (one order on the
  field at a time). The arm goes up and the call shows over its head for 0.7s; a hit in that window cuts it off.
  *Volley*: every line trooper near it and in range aims on the same beat and fires together. *Flank*: for 7 seconds
  every token holder swings wide around you. It is a volley with more guns near it, a flank with more blades. An officer's death breaks the line. (The Empire's officers: five sides have a
  way of their own instead, see "How each side fights".)
- **The line breaks:** when an officer falls, the rank and file within 17 units run for 3.6 to 5 seconds, open to a harder
  blow (30 units for the Warbringer), and out of three or more, one or two kneel and leave the fight (`enemies/rout.js`,
  numbers in `ORDERS.rout`). Heavies and duellists only falter for 1.3s; named foes and elites don't blink. In co-op the
  host decides who runs and guests see it (`ROUT` in `net/foes.js`).

  ![An officer falls and the squad runs](screenshots/squad-breaks.jpg)

- **On fire:** the Mandalorian's flamethrower sets a foe alight (`src/enemies/burning.js`). The rank and file drop what they were
  doing and run (`panicT`); duellists, heavies, flyers, elites and named foes only burn.
- **Grenadier:** lobs a thermal detonator over cover onto where you're heading (`GRENADE`). The ring at the landing spot
  appears as it leaves the hand and fills as the fuse burns. The blast can't be blocked or parried; dash through it or
  get out. A stray one flinches the squad; a Jedi's Force Push sends live ones back into them for real damage.
  Grenadiers have their own fire slots, so they don't crowd out the blaster line.
- **Purge lancer:** an electro-pike gap-closer. From 5 to 12 units away, in front of the camera and in sight, it plants
  and marks a line on the ground at you (`LUNGE`). The line tracks you, turns white and locks at 70% of the tell, then
  it dashes down it. A held block can't stop the point: step off the line, dash, or parry (it staggers). A miss
  overshoots into a long recovery. One lancer lunges at a time, and one waiting its turn in the ring doesn't.

## Group plans

What a group of the Empire's, the Iron Guard's or the Crimson Guard's does together, picked from who is there. `src/data/plans.js`
holds what each is and every number, `src/enemies/plans.js` runs it, once a frame before the foes think, for each hero's group.

| Plan | Who it takes | What they do | What beats it |
| --- | --- | --- | --- |
| **Cordon** "CUT OFF THE WAY OUT!" | A duellist on you, and troopers | They stand round the duel, across your way out, and leave one gap | Beat the duellist and they run for two seconds. Or leave through the gap |
| **Wedge** "STAY BEHIND HIM!" | A brute or a shield, and others | He leads and swings first, the rest walk close behind him | Stagger him, drop him, break the shield or get behind him, and they stand open |
| **Pin** "PIN THEM DOWN!" | Gunners and blades | Two gunners kneel and keep firing, the blades come round your side | Drop a kneeling gunner or send his bolts home, and the blades stand open |
| **Hold** "KEEP YOUR DISTANCE!" | Only gunners | Half fire while half fall back, then they swap | The ones moving can't shoot: rush them, or bring one down on the way |

- **The rules every plan keeps:** one of them calls it with his arm up for 0.7 s, and a hit in that time stops it. Nobody attacks
  who couldn't have without it: the attack tokens and firing slots stay the director's (Attack turns, above). A plan lasts 12 s
  at most, with 3 to 5 s of ordinary fighting after it, longer early in a run (`ramp`).
- **How bold they are:** each foe's weight (`FOE_COST`) against the heroes' and the squad's. Well over it, or a hero badly hurt on
  Knight and Master, and they *push*: the waiting ring is tighter, the gunners nearer, the next turn sooner. The foe a plan
  hung on beaten, or a third of a group of five or more left, and they *fall back* once, then plan again. Only a beaten key foe leaves the others open; one side worn down to a third does not.
  While a plan is on, the pause between turns is `PLANS.gap` of its length, so breaking it is worth something.
- **Who never takes part:** a side with a way of its own (below), bosses, named foes, creatures, foes with a mission's errand
  too far from you, guards who have seen nobody. An officer's own orders wait while a plan is on.
- **How a foe is moved:** `e.groupPart` says what it is doing, and it is sent about by the same fields as the sides' (`e.waySpot`,
  `e.wayBusy`, `e.wayHold`). Whatever ends a plan goes through `let_`, so nobody is left with half an order. A foe who panics,
  runs or is awed loses his part that same frame, so a plan checks that the ones it hangs on still have theirs before it reads it.
- **Co-op:** each player has a group and a plan of their own. The host decides, and a guest is sent one letter with the foe (`e.pl`),
  from which every screen makes the shout, the whistle, the tip and the kneeling itself (`drawPlans`). The officer's orders go the same way.
- **Tests:** `npm run smoke:plans`, `npm run smoke:coop-plans`. `npm run sim:groups` plays each kind of group against each hero, with a player
  who hits whoever is nearest (`near`) and one who goes for the foe the plan hangs on (`key`).

## Creatures

A beast is in the enemies' list like anyone else, so every move works on it, but it doesn't run the troops' brain: its state is
`beast`, and `beasts/brain.js` moves it (`mind(e)`: what it is doing, who it is after, its grudge). Its row has `beast: true`, and
anything that counts or picks *the enemy* (waves, objectives, attack turns, the squad, the map, the music) asks for `!e.t.beast`.
`beasts/wilds.js` holds what goes between the two sides: what a beast may go for, what a bolt or a fist does when it meets one, and
calming. `beasts/net.js` is a guest's copy. What each is for, and where they live: docs/level-design.md, "Creatures as a third side".

## How each side fights

![The Purge's paired charge, the Choir's song, the Turned's cover and the Drill's rank](enemy-ai/four-sides.jpg)

Five of the sides you meet have a way of fighting that nobody else has. `src/data/ways.js` says what each one is, how it is
beaten, and holds every number. The uniform decides it (`src/data/factions.js`, `src/enemies/look.js`): a mission, an open
zone, an arcade contract, a remix, a Survival arena or the sandbox's SIDE pick sets whose troops come (`foeLook`), and each
of the rank and file comes in with its side's way (`e.way`). The Empire's troops keep the officer's orders above. Named foes,
duellists and bosses never take part, nor does a foe a mission has given something else to do.

| Side | What they do | What beats it | When their officer falls |
| --- | --- | --- | --- |
| **The Purge** | Two of them run round to your two sides, plant, and charge through you at once, down red lines | Break either one and the other loses its nerve. Step off the line and they run into each other. With a wall beside you there is no room for one | Nobody runs. They come on faster, wide open, and hunt at once |
| **The Hollow Choir** | They walk at you and take no cover. One stands back and sings: those its light holds take half of every blow and don't fall. Beaten, they hang in the light and get up again, once | Hurt the singer, or shove it, and the ones hanging drop. Run through a thread to cut it. Drag one out of the light. Outlast its breath | Another voice takes the song up |
| **The Turned** | One goes down on a knee and covers while others run to a new place round you. A man down is picked up by a brother | Rush the one kneeling, and the runners are caught in the open. Finish the man down, or hit the brother over him | The nearest takes command. When that one falls too, the line breaks |
| **The Drill** | They step on one beat, form a rank, level together and fire down the line on a count that speeds up | Put any one of the rank down, or out of line, and the count breaks. Send the bolts back. Keep moving, and change direction as it speeds up | Every droid near the one with the antenna shuts down for three seconds |
| **The Pirates** | They stand and jeer, then all rush in at once. The one ringed in gold makes for your pack: his grab takes some of your health, and he runs with it | Parry, block or step out of the grab. Hurt him as he runs and he drops it, which mends you. Go for the captain: badly hurt, he runs | His nerve goes before he does. When he runs, everybody near him runs |
| **The Trappers** | They mean to take you alive. One swings a net round his head and throws it at the ring on the ground: whoever stands there is caught. The one in charge whistles two hounds out of the trees | Step out of the ring, or leave one of them standing in it: their nets hold their own men too. Caught, strike to cut yourself loose. Hit the one whistling and no hounds come | His hounds turn on everybody he worked with |

What each of them makes of who it has, on top of its own way (`front`, `hang` and `eyes` in `src/data/ways.js`):

| Side | Who it takes | What they do with it | What beats it |
| --- | --- | --- | --- |
| **The Purge** | A brute or a shield trooper | He holds your front and swings next while the pair takes your two sides, measured from him | Knock him out of it before the pair plants and neither will go |
| **The Hollow Choir** | Up to two of the biggest | They stand between you and the singer until you are right on them | Go round them, or finish the singer from afar |
| **The Turned** | A shield trooper | The one covering runs up behind the shield and kneels there | Get round the shield. Break the one kneeling and both stand open |
| **The Drill** | A shield trooper | He stands before the middle of the rank | He counts as one of the rank: put him down and the count breaks |
| **The Pirates** | Nobody, when they are weaker than you | They count first (`FOE_COST` against the heroes and the squad near). Weaker, they back off and jeer instead of rushing | Go at one while he jeers: his arms are up and he is wide open |
| **The Trappers** | Whoever has you busy | The net waits until another of them is on you, and comes from behind if it can | Finish the one on you, then look round for the net |

- **The one in front:** `src/enemies/ways/front.js` picks him, walks him there, and lets him go to fight once you are within `fight` metres.
  His mode is `v` on every side. Nobody gets a turn he would not have had, except the Purge's, who is put first in line for the next one (`e.wayNext`).
- **Duellists:** a side's group moves wait while a hero is in a duel, so a side with a way is never sent extra duellists for a Jedi, only
  pikes (`LEAN` in `src/data/lineups.js`, docs/level-design.md "Who comes for whom").
- **The code:** `src/enemies/ways.js` runs before the foes think, once a frame and for each hero: it gathers who can take part
  and hands them to their side (`src/enemies/ways/purge.js`, `choir.js`, `turned.js`, `drill.js`, `pirate.js`, `trapper.js`). `ai.js` asks it how a side
  carries itself between its moves (`habit`: its ring, its pace, whether it takes cover).
  One who is set alight, scared off or taken for something else is let go that same frame: his mode and his place (`e.waySpot`) are gone
  while his side may still have him on its list, so a side checks for them before it reads them. An error there stops the picture.
- **Modes:** a foe's part in it is one letter and a number (`e.wm`, `e.wa`, listed at the top of each side's file). `v` is the same on all of them. The host sets
  them, a co-op guest is sent them with the foe (`net/foes.js`), and every screen draws the pose, the lights, the shouts and
  the sound from them alone (`drawWays`). Code that decides anything never plays a sound or prints a word itself.
- **Marks:** the rings, lines and threads are `src/enemies/ways/marks.js`: a strong colour over a near-black edge, like a
  squadmate's ring, because a glow alone washes out on snow and sand. The ones on the floor lean with a hillside. Ask for
  one every frame it should be there; what nobody asked for is put away.
- **On a mission's goal:** troops marching on a hold or an escort join in when you are close enough to turn them, or when you
  stand at the goal with them close by.
- **With a squad beside you:** foes busy with a squadmate can be called into it (picked last), and the pause between one move
  and the next is longer for each squadmate standing near you (`WITH_SQUAD`).
- **How hard they are:** in scripted fights against the same ten foes, no side costs a Jedi more health than the Empire does (the Pirates and the Trappers came later). `npm run sim:groups -- --groups purge,choir,turned,drill,pirate,trapper` plays each side with who it needs for its own way.
  A trooper with a squad who answers what a side does loses about what the Empire takes from him; one who ignores the
  Turned or the Choir loses about a third more. Measure again after changing a number.
- **Trying one:** the sandbox's SIDE pick, or `GAME.sides.set('choir')` in the console before anything comes in.
- **Tests:** `npm run smoke:factions` plays each side, every answer to it and every mode that can send it;
  `npm run smoke:coop-factions` does it with a guest.

## Named duellists in the sandbox

The sandbox and the battle simulator can call in the story's Inquisitors, as steps between a Sith acolyte and Darth Vexis:
the Warden, the Inquisitor, then the Grand Inquisitor (`src/data/sandbox-duellists.js`, `src/game/sandbox-duel.js`).

- **Their numbers are the story's:** each row reads its duel entry from `src/data/missions.js`, and both the missions and the
  sandbox build the foe in `src/game/named-foe.js`. Tune the mission and the sandbox follows.
- **What differs from the story:** they never break off and run, and the panel's FORM and RANK picks count for them.
- **When they open:** once a cleared chapter has shown that foe by name (`foeOffered`, `src/game/sandbox-unlocks.js`).
- **Test:** `npm run smoke:sandbox-duel`.
