# Animation guidelines

Rules for the hero animation pass (and anything after it). The goal: every stance, swing and pose should read as the
Star Wars technique it's named after, not as a generic "fast / balanced / strong" preset.

## Lightsaber forms

Each form in `src/data/stances.js` should look like its on-screen and lore counterpart. Gameplay roles can stay, but
the body language comes from the form.

| Form | Who uses it | What it should look like |
|---|---|---|
| I · Shii-Cho | Kit Fisto, Kenobi when teaching | Wide, sweeping, fundamental strokes; open stance; big horizontal arcs that clear space; disarming cuts. Good for crowds. Not especially fast or acrobatic. |
| II · Makashi | Dooku | Upright fencer's stance, one hand, tip forward, small precise wrist cuts and lunges. |
| III · Soresu | Kenobi | Compact, defensive: blade close to the body, tight deflecting loops, little wasted motion. |
| IV · Ataru | Yoda, Qui-Gon | Acrobatic: flips, leaps, spinning strikes, Force-boosted jumps. This is the "fast" form in the films. |
| V · Djem So / Shien | Anakin, Vader, Luke | Djem So: powerful two-handed strikes, block then hammer back. Shien: the same aggression, often with the reverse grip. |
| VI · Niman | Many Clone Wars Jedi | Balanced and moderate; blends saber work with Force pushes. Fits the Force-heavy kit. |
| VII · Juyo / Vaapad | Mace Windu, Maul | Ferocious, unpredictable, aggressive chains. Mace's signature form and a natural future stance. |

Film references for each form's ready guard (`SABER_GUARDS` in `src/data/poses.js`):

- **I · Shii-Cho:** the plain two-handed middle guard (younglings' training in *Attack of the Clones*, Luke on the sail barge): square, hilt on the centre line, tip at the foe's throat.
- **IV · Ataru:** Qui-Gon against Maul (*The Phantom Menace*): low and bladed, two hands at the weapon side of the belly, blade angled up across the body.
- **V · Djem So:** Anakin against Dooku (*Revenge of the Sith*), Luke on Bespin: two hands up by the weapon shoulder, blade cocked up and back.
- **VI · Niman:** the Jedi in the Geonosis arena: saber one-handed mid-guard, the off palm open and forward for the Force.
- **VII · Juyo:** Maul's prowl in the Naboo hangar: pitched low, saber out low at the weapon hip, blade slanting down at the foe's legs, off hand clawed up.
- **VII · Vaapad:** Mace Windu facing Palpatine: two hands at the weapon side of the chest, blade dead upright.

Two-handed poses must keep the pommel within the off arm's reach (shoulders at x ±0.27, y 0.32; arm 0.64 m): a hilt held low or far out to the weapon side leaves the off hand short of it.

**The lore grip (hands on the hilt).** Each form's ready guard keeps its signature look; its cuts and blocks hold the hilt the way the form does in the lore (`SWING_STYLE` `two` / `hands`, the block guard's `two`):
- **One-handed:** Makashi throughout; Jar'Kai, one hand to each blade; Shien's light cuts and catches (its heavy turns the hilt over into a forward, two-handed counter-smash and back: `SWING_WEIGHT.forms.shien`).
- **Jar'Kai stands two ways:** `ready` while a fight is on, `calm` out of one (stood tall on `FOOTWORK.jarkaiCalm`, both arms
  hanging), each for every pair of grips. Fighting, both forward: the off blade on the line, the lead one cocked high beside
  the head; mixed: the off forearm and its reversed blade a level shield, the sword cocked high behind it; both reversed: a
  boxer's guard, blades folded down past the elbows. Blocks alternate two covers: the X and two bars; a gate of two uprights
  and shield-and-sword; the hanging wall and two bars. Hilts stay a forearm clear of the body, elbows hanging, the face
  clear of both hilts. `drift` keeps the two hands and tips slowly moving against each other. Any form can have a `calm`: give it the pose
  and widen `stepCalm` in `animation.js`. Film: `SOFT=1 VIEW=front FORM=jarkai GRIP=0..2 [CALM=1] stride-film.mjs <out> jedi idle`.
- **A shoto has its own:** with the short second saber, Jar'Kai's fighting stance and blocks come from `SHOTO_GUARDS`, and the body
  carries its follow-up cuts in (`SWING_STYLE.jarkai.dual.shoto`). A pair of full length sabers never reads either.
- **Two-handed:** Djem So and the saber staff (its idle and run keep Maul's one-handed carry); Soresu's cuts and blocks.
- **Alternating:** Shii-Cho sweeps two-handed and drops a hand for its finisher and strafing spins; Ataru strikes and blocks two-handed on the ground and lets go in the air and on its leaps and swoops; Niman cuts and blocks two-handed and frees the Force hand on its flourishes; Juyo hacks two-handed and snaps to one-handed spins, lunges and ripostes; Vaapad, two-handed with one-handed lunges and ripostes.
- A Force cast always frees the off hand, and a two-handed catch turned into a twirl lets go while the blade wheels.

The game's three switchable stances, and how they move now:

| Key | Stance | Gameplay role (unchanged) | How it moves |
|---|---|---|---|
| 1 | **IV · Ataru** | fast, crowd-clearing, mobile | Qui-Gon's coiled two-handed ready, a one-handed high cover, short whippy cuts with a little hop, and a leaping spin cut as the finisher. |
| 2 | **VI · Niman** | balanced, Force synergy | Obi-Wan's signature guard: a deep, wide, side-on stance, the saber raised high over and behind the head with the blade level and pointing at the foe, the off arm thrown out long toward them, fingers open: the Force leads and the blade waits above it. The free hand reaches on the wind-up and pulls back as the blade comes through; a clean spinning finisher. |
| 3 | **V · Djem So** | power vs brutes and bosses | Anakin's two-handed high guard, Vader's level wall block, big two-handed cuts that sink the hips, an overhead hammer finisher, and the riposte as the "block, then strike back". |

Reverse-grip Niman is Starkiller's guard from *The Force Unleashed* on Djem So's wide feet (`FOOTWORK_GRIP` in `data/poses.js`): crouched with the off side leading, the saber arm down and out at the weapon side with the blade raked back and a little up (clear of the body, so it reads from the front), the free hand thrust out ahead, open.

The stance ids in code stay `fast` / `medium` / `strong` (saves and unlocks key off them); each carries `form` in
`src/data/stances.js`. **Vaapad (VII)** is still the natural candidate for a fourth or unlockable stance.

## Grip

- **Regular grip:** the blade comes out of the thumb side. This is the default.
- **Reverse grip:** the blade comes out of the pinky side, lying along the forearm (Ahsoka, Starkiller, Shien users).

The grip is a player preference (`GRIP` in the menu settings, saved like the others). It is visual only: hit arcs don't use the blade mesh. Each grip has its own guards and cuts in `src/data/poses.js`: the reverse set carries the fist high over a hanging elbow and drives slashes with a hard body turn (the fist leads, the blade wheels through the front), and turns the back cut into a stab driven past the hip.

Reverse-grip rules (Shien always; Niman when the grip preference is reverse):

- **The wrist:** the blade leaves the pinky side, so it lies back along the forearm or stands square off it, never runs on
  past the knuckles. `applySaberPose` (`anim/saber.js`, `reverseWrist`) enforces this on every pose (guards, cuts, catches,
  flips, blends), taking off whatever part of the blade points on along the forearm (`REV_ALONG`).
- **The cuts:** the arm decides where a reverse blade can point. With the forearm reaching out at the foe the blade can
  only hang to the floor, and the swing misses everything in front (it did, until December 2026). So every strike key has
  the fist up before the collarbone and the elbow hanging under it: the forearm stands, and the blade is free to point
  straight out. The fist leads across and the blade wheels level through the front. A flat or diagonal stroke whose blade
  turns nearly half way round is routed level round the side it came from (`REV_ROUND`), never down through the legs, and
  the way back to the guard is picked to stay off his body (`anim/way-round.js`).
- **The overhead** is a hammer-fist chop: the blade goes up over the shoulder, over the top and down through the front.
- **Check the reach** after changing a key: from a foe's place 1.8 m ahead, the blade between two frames has to cross it
  between knee and head on every cut, in Shien, Niman and Jar'Kai.
- **Second takes** (`SWING_VARIANTS`): the same cut struck again alternates with its variant, variant first, so a
  string never repeats a stroke. The flat cut out to the weapon side alternates with a tight **backhand** (arm bent, the
  body turn carries the blade across like a scythe). The flat cut across the body
  alternates with a **hook** (fist thrown across at shoulder height, the blade in one flat sweep). The thrust
  alternates with an **overhand stab** (fist raised by the ear, then driven out before the collarbone, the
  blade straight out at the foe).
- **They reach the height you aim at** (`CUT_ANGLE.rev` in data/stances.js): every reverse cut aimed at the head is lifted,
  and every diagonal, overhead or rising one aimed at the legs is dropped, its variants too. A cut lifted to the head is
  one-handed, so the off arm never crosses the face.
- **Low cuts are real sweeps:** the hero crouches into them (`SWING_KEY_LOOK`), and the crouch and lean
  carry the near level blade round at knee height, clear of the floor.
- **Finishers are on rails** (`FINISHER.rail`, `player/jedi/finisher.js`): the guard is already beaten, so the hero turns to the
  foe, steps to a blade's length, and the cut is steered onto him (`steerCut`, then `railCut` on the strike's frame); a turning
  beat comes round before it strikes. Plain cuts, a string's third too, have none of this. `smoke:blade-meets` ONLY=connects checks it.
- **Spinning cuts** (`SWING_SPIN_KEYS`): a strafe or mid-string spin and a spinning finisher throw the arm straight out
  at shoulder height with the blade square off the fist, and the body turns it round. A reverse blade can't wheel about
  the fist, so the forms that twirl in a forward grip spin the body instead (`SWING_SPINS_GRIP`: Niman, Jar'Kai with
  both blades reversed), and Shien spins on the second cut of a string. Shien's finisher opens with the stab.
- To film the cuts: `node tools/shots/cuts.mjs <out-dir> [form] [grip] [moves]` after a build.
- **Blocks:** two per form, alternating each raise (`block2`): Shien's hanging wall and Ahsoka's high forearm shield,
  Niman's hanging wall and Starkiller's slanted bar.

## Combos and deflects

- **Combo rhythm** (`FLOW` in `src/player/jedi/combat.js`): one press queues the next cut, and none is thrown away. A press
  from `open` on links in rhythm: the next cut leaves at `at`, straight out of the follow-through. An earlier one is
  rushed: its cut still comes, at `rushed`, without the flow's spins or a perfect string. `beat` in `data/stances.js`
  shares a string's time out between its three cuts (Juyo two quick and one long, Makashi quick, quick, held); its sum is
  always that of an even string, so damage a second doesn't move.
- **Flow between cuts:** every cut starts from where the blade actually is, and goes to its chamber by the shortest way
  that stays off his body: straight, or over the crown, round a side or through the front (`anim/way-round.js`). A linked cut eases out of the last one's body
  turn, hop and hip drop, and the follow-through settles a little toward the guard rather than freezing.
- **Graceful, not a bat** (`swingPose` in `src/player/anim/saber.js`, tuned by `load`, `accel`, `lag`, `recover` and
  `weight` in `SWING_STYLE`): a cut is one motion. The wind-up eases into a chamber loaded a little past its key, so the
  hang at the top is a slow settle rather than a dead stop. The stroke accelerates into contact and *carries through*: the
  follow-through leaves contact at the tip's arrival speed and bleeds it off over the rest of the arc, instead of
  stopping on impact. The wrist leads: the tip trails the hilt into the stroke, whips past at contact and leads out of it
  (Ataru whippy, Djem So and the darksaber stiff-wristed). The recovery flows back toward the guard and hands over at the
  guard's own pace. The hips shift onto the back foot in the wind-up and through onto the front one in the strike, feet
  planted. One-handed forms work the free hand against the blade (`SWING_OFF`): a forehand reaches it out at the foe and
  draws it back behind the hip before the blade comes through; a backhand tucks it in and flings it out the other way. Hit
  timing, durations and damage are untouched. How hands, arms and feet of a cut are worked out: `docs/saber-cuts.md`.
- **Wind-ups go behind the head:** side, diagonal and overhead cuts load with the fists by the head and the blade laid
  back behind it (`BEHIND` in `src/data/windups.js`, a depth per form; `anim/windups.js`), so the side reads. Only the
  chamber moves, never the times or the strike. The blade must come out by the side that was asked for: laid straight
  back it is half a turn from the strike, and the shortest way there can be the wrong one, so the chamber names the way
  (`via`, `cut-curve.js`). Cuts at the legs and rising cuts load low; the staff's overhead keeps its own chamber.
- **The blade stays out of the arms too:** `clearLimbs` in `bladeclear.js` turns it beside the legs, and in a cut beside both
  upper arms and the other forearm, each as thick as the body really is. `seen` may hold a turn back, so whatever it holds
  back is cleared again. To measure clipping, test points against the closed body (its winding number): going by the nearest
  skin point's normal, as `swing-check.mjs` does, calls open air beside a shoulder or between the legs "inside".
- **The whip is the flow:** smoothing the arms must not even out the blade. What reads as fluid is the tip hanging back,
  whipping through contact and gliding out, so a strike should be over in about six frames at half its top speed, not
  nine (`accel`, `lag`, `B_MOST`). The blade never stands still at the end of a cut either: the way back begins before
  the follow-through is done (`ROLL`), the tip trailing the hilt round the turn (`TRAIL`), and a cut that follows on
  takes up the speed the hand and blade already had (`CARRY`). One-frame jumps are caught by `seen` in `bladeclear.js`,
  tight in the wind-up (`DRAW`) and loose in the strike (`CUT`), so it doesn't slow the strike itself. After any change
  to arms or elbows, compare the tip's speed through the cut with the build before it. Players feel a softer strike at
  once, even when it looks smoother: the tip goes from a quarter of its top speed to all of it in about three frames, and
  peaks near 140 m/s on average (100 in Djem So, 180 in Jar'Kai). Limits meant for the arms (`ARM_MOST`, `CLEAR_RATE`,
  `ELBOW_MOST`, `FOLLOW.rate`) must leave the arm quick enough to keep up with that, or it is dragged through the body.
- **The hit answers the click:** `ts` in `SWING_STYLE` is the wait from the press to the blade in the foe. It was 0.4 of
  the swing in every form, 0.22 s in Niman and 0.32 s in Djem So, which players feel as lag however fast the blade then is. Keep
  it near 0.3 and put a form's weight elsewhere: how deep it loads (`SWING_SHAPE`), how hard it lands (`accel`, `bite`) and how long it
  carries on. Everything that needs the moment of the strike asks `strikeAt` (`data/poses.js`); never write 0.35. An
  ordinary click holds the button for about 0.1 s, so a held cut waits just past its chamber (`drawAt`) and makes up the wait (`catchUp`).
- **Nothing blends the stroke:** pose inertia took a fast stroke for a snap and blended it over 0.16 s, so the blade came
  in behind the cut, late and high. Between the chamber and the follow-through (`saberPose.stroke`) it leaves the arms alone.
- **The strike is always a frame:** a quick stroke lasts three or four frames, so the swing's clock stops on the strike instead of
  stepping over it (`strikeFrame` in `jedi/weight.js`).
- **On the crosshair** (`steerCut` in `anim/saber.js`, `anim/steer.js`, `cutPoint` in `jedi/cutaim.js`): as the stroke gathers,
  the hilt and the blade are brought over so the blade's line runs through the point the crosshair is on. A miss along the
  way the tip is travelling is left alone: that is only a matter of when. The hips and the chest are mirrored against
  each other in the rig, so what each has left to turn counts opposite ways.
- **Deflects:** catching a bolt (block or parry) moves the blade to one of the catches in `SABER_DEFLECTS`
  (`src/data/poses.js`): high, mid or low, on the weapon side or across the body, two or three per zone and per grip.
  The side comes from where the bolt arrives; bolts down the middle alternate forehand and cross-body, and the height
  rotates mid/high/mid/low so a volley never repeats one block. Each catch snaps in, flicks the bolt away, and hands
  back to the guard. The form's block decides the hands (see the lore grip above: Makashi and Shien one-handed, most others two-handed). A
  blade is met differently (next point). A swing in flight keeps the blade (the cut already deflects).

## Changes of move

- **Blocking a blade:** every form and grip has its own block for each of nine directions a cut can come in from
  (`data/blocks.js`: `COVERS` are the poses, `FORM_BLOCKS` how a form takes them, `CUT_FROM` which way each enemy cut comes).
  `player/jedi/blockdir.js` works out the direction, for the held guard, blocks and parries alike. At contact the block gives
  at most `BLOCK_GIVE` (`anim/saber.js`) and the foe's weapon is brought the rest of the way (`enemies/cut-reach.js`), so it
  stays the block it was. A new enemy cut needs its line in `CUT_FROM`. See them all:
  `node tools/shots/block-dirs.mjs <out>`; test: `npm run smoke:block-dirs`.
- **Pose inertia** (`src/player/anim/inertia.js`, tuned by `INERTIA`): the pose code may put a joint anywhere it likes
  when the hero changes what he is doing (lands, stops a sprint, starts a cut, comes out of a dash, raises a gun). The
  last step of `animatePlayer` blends it: a joint that jumped carries on from where it was and closes on the new pose
  over a beat. So a new pose never needs its own hand-made blend in, and nothing should add a one-frame snap on purpose
  except the catches and a shot's recoil (left out of the move key there). The blade's sweep for hits runs on the pose's
  own joints, before the blend, so timing is the pose code's.
- A new state that changes the hero's pose belongs in `moveKey` in that file.
- **A lightsaber arm** (one the saber pose solved this frame, `applySaberPose`) is blended only as far as the blend keeps
  it out of the body (`keepArmsClear`): joint by joint, a blend could swing the arm straight through the chest to get
  where it was going. An arm joint that turns right round in a frame is blended too (`mostArm`). The wrist turns at most
  `WRIST_RATE` a second (`ik.js holdAim`), the hilt rolling in the fingers for the rest, so the blade still points where
  the pose asks. The elbow turns round the arm at most `ELBOW_MOST` a second, so in a fast cut a forearm may brush the
  chest for a frame or two instead of the elbow jumping to the other side.
- **The hips under a blow** (`src/player/anim/drive.js`): a punch, palm or knife writes its drive as a shift of the torso
  (`torso.position.z`). The waist takes the first 9 cm; the hips carry the rest and the legs are solved again under
  them, so the blow is a lunge and the waist never stretches. Nothing else should slide the torso further than that.
- **A blow stops at the body** (`src/player/contact.js`, tuned by `CONTACT` in `data/movement.js`): while he strikes, no
  foe lets him through. A cut's step, a lunge or a held W ends at the edge of its body and slides round it, and a
  finisher that ends behind the foe curves round it. Film it with the audit's `lunge` and `punch`.
- **Bodies are solid when nobody strikes, too:** walking, running, jumping or flying into a foe stops the hero or slides
  him round it (`CONTACT.walk`), and a foe never walks into a hero (`src/enemies/heroroom.js`): the foe gives room, the
  hero is never pushed. Dashes, dodges, rolls and slides stop at a body or go round it too. Over their heads
  (`CONTACT.high`) is the way past: a jump, a flip, the jetpack, and for the trooper a vault with a hand on their shoulder
  (`src/player/trooper/vault-over.js`). A move whose path is worked out belongs in `passing()` in `contact.js`. Tested by
  `smoke:bodies`.
- **So is everybody else** (`src/world/persons.js`): partners, the squad, people being got out, a hub's people, a story's
  figures left on the field, a crowd's nearest. The builders of bodies register each one, so a new character is solid
  without a word, for as long as it is in the scene, seen and upright. A hologram isn't, nor is anything with
  `userData.ghost` on its group. The squad (`src/allies/room.js`) and the foes give way; somebody on a scripted walk
  nudges the hero along rather than going through him.
- **A cut that leaps** (`hop` in the swing) tucks the knees (`LEAP_LEGS`) and lets go of the feet until he lands.

## Arms and blades on the Blender body

The body the arms keep clear of is measured off the Blender body: the trunk (`TORSO` in `anim/ik.js`, let out or taken
in for the lean / standard / broad build by `BODY_FIT`, set from `model/index.js`) and the head (`HEAD`). Every saber
pose (guards, cuts, catches, moving or standing, every mode and the customizer stand) goes through `applySaberPose`:

- **Room for the arms** (`roomFor` in `anim/saber.js`): before an arm is solved, `reachCost` asks whether any elbow
  can reach the fist (and, two-handed, the pommel) without the arm or the fist sinking into the trunk or the head. If
  none can, the hilt is brought out the least way that clears (forward, out to its own side, or up and forward, at most
  `ROOM.most`; Jar'Kai's off hilt `ROOM.offMost`), eased in and out. A two-handed hilt carried where the off arm can't
  follow even then (a follow-through far past the weapon hip, a chamber behind the weapon shoulder) is let go by the
  off hand for those frames and taken again on the way back (`saberPose.reach`); the staff never lets go.
- The off arm's elbow eases from its free pole to the two-handed one with the grip (it used to flip half way).
- A cut's wind-up leaves from rest (`windOut`): the old ease left at three times the wind-up's average speed on its
  first frame.
- **The arms reach the hit** (`src/player/anim/cut-curve.js`): `strikeReach` carries the strike key's fist out until the
  arm is nearly straight (`extend` in `SWING_STYLE`, 1 = all the way; the reverse grip keeps its bent, hooking arm, as its
  blade stands square off the forearm), and `cutCurve` runs chamber, strike and follow-through as one curve with no
  corner at the hit. The stroke takes five or six frames, so the eye sees the blade travel.
- **Nothing jumps in a frame:** the blade as it is seen may only gather so much speed from one frame to the next (`seen`
  in `anim/bladeclear.js`, after the body has pushed it clear), and the arm goes round its shoulder no faster than
  `ARM_MOST` on the way to the strike. After changing either, or the reverse grip's roll, check that every form's cuts
  still reach a foe at 1.8 m: a blade turned too far down passes under it.
- **Elbows hang** (`solveArmClear` in `anim/ik.js`): an elbow never stands higher than both its shoulder and its wrist,
  takes a long way round under the shoulder rather than over it, and a wrist is never folded right up against its own
  shoulder (`FOLD`), where a centimetre of travel swings the whole arm and a held guard shakes. In a cut both arms are
  planned from start to end before it begins (`anim/arm-plan.js`). A new pose with the fist by the shoulder or the hip will be moved forward by these.
  A hand drawn back beside the hip has its elbow behind it, never swung round in front.
- **The arms go round the body, not through it.** Three things make room, and a new pose gets them for free:
  the shoulder joint itself moves, forward and in as the hand reaches across, up as it reaches overhead (`anim/girdle.js`);
  the chest turns after a hand that goes out past the far hip, with the blade kept exactly where it was (`follow` in
  `anim/saber.js`); and the arms keep clear of the trunk as it was measured off the dressed body, by height
  (`TORSO.at` in `anim/ik.js`: refit it if an outfit changes the body's size). Judge a cut to the end of its
  follow-through, front and side: that is where the arm used to sink in.
- How soon a cut answers and how near the crosshair it lands: `tools/shots/swing-feel.mjs`, on two builds side by side.
- To measure it: `npm run build && node tools/shots/swing-check.mjs [builds] [form[:grip],…] [moves]` plays every
  form's cuts, standing (`string`, `right`, `left`, `low`, `stab`, `spin`, `guard`) and on the move (`run`, `strafeR`, `strafeL`, `back`,
  `sprint`), on each build, and prints how deep any blade or forearm sinks into the skinned body and every joint that
  snaps (`JSON=<file>` keeps it, `SHOTS=<dir>` films it, `DIST=<an index.html>` checks another build).
- **The body's helper joints** (`tools/blender/deform.py`, driven by `bodyHelpers` in `src/player/model/body.js`): the
  Blender body is weighted onto forearm and upper-arm twist joints and half-bend joints at the shoulder, elbow, hip and
  knee, each turned from its own joint every frame. A pose only ever sets the rig's joints; a wrist turned right over or
  an arm thrown overhead keeps its shape on its own. Check a change with `tools/shots/rom.mjs` and `tools/shots/skin.mjs`.

## Mandalorian

- **Blasters:** gunslinger stances (Din Djarin). Quick draw, one-handed hip shots with the pistol, and a two-handed brace for the rifle.
- **Aimed fire (RMB):** the same IK aim as hip fire, held drawn: both pistols down the crosshair line for dual, and for the single blaster the off arm comes up as the beskar guard: the forearm across the visor, the elbow out to his left so it shows from behind. No joint-angle brace (it pointed the muzzles at the sky).
- **Long guns:** at rest the gun hangs across the body with the off hand on the barrel, and rides the stride. `foregrip()` slides the off hand to a point on the barrel the arm can reach, so the fist is never left in the air; the left palm turns to the gun at a capped rate (`WRIST_RATE`).
- **On the move** (`src/player/anim/mando-motion.js`, every number in `src/data/mando-motion.js`): each arm swings with the legs whenever its own hand is free, so a shot stops the gun arm, a gadget the other, and never both. The forearm trails the upper arm on a spring, the hand passes behind the hip, and the trunk nods a beat after each footfall. A long gun comes up across the chest on the run and rides the shoulders.
- **In the air** the body hangs under the pack: it leans on speed and on speeding up, turns about the chest, and the legs trail and arrive late, each at its own pace. Arms balance it. When the jets cut he falls like a man, not a frozen jump, and reaches one boot out to run on. Never hold one air pose: if a move is steady for more than half a second something still has to drift.
- **Springs, not eases.** An ease sets off at full speed in one frame, which is what made gadgets and draws snap. A new Mandalorian move uses `spring()` there, or the critically damped step in `gadgetpose.js`.
- **Changing guns and venting** are something the hand does: down to the holster or over the shoulder and back up with the gun (it stays hidden until the hand is there), and the blaster tipped over to vent.
- **The dive:** he flies chest up with the pistols out ahead and the back arched (`DIVE_ARCH`), so the helmet finds the reticle without folding the neck.
- **Running away:** past ~120° off the aim line on foot he turns and runs like the Jedi instead of backpedalling. Shooting while he runs fires only the gun hand: the chest twists the gun shoulder back, the arm and blaster stay on the crosshair and the helmet turns to it, while the legs keep running. He always turns in over his off-hand shoulder, so the gun side stays toward the target, and turns back the same way, eased rather than whipped. With dual blasters the hand on the target's side shoots (changing hands only once the target is well across). The torso twists at most ~55° and the arm reaches at most ~150° round from the chest, so it never swings through his back. He squares up to fire the rifle. Backpedalling while bracing runs the legs backwards.
- **Cape:** worn under the jetpack (Boba, Din). The top panel hangs in the gap between back plate and pack and only sways sideways; a hinged hem below the pack takes the trail and flutter, so it never swings through the pack.
- **Jetpack:** upright hover with small corrections. Lean into travel at speed, and land with a knee-bend absorb. The slam's three-point landing is worked out from the floor up (`mandoKneel`), so the back knee and front boot always meet it. Boba Fett, not Superman, unless boosting.
- **Darksaber:** heavy and effortful, as in Mandalorian season 2–3. It "fights back" against an unsure wielder: wide, weighty swings, often two-handed, with recovery after each blow. Bo-Katan, who wields it confidently, is the cleaner reference for a mastered version.

## Force powers

Every power is its own whole-body move, so you can tell a Push from a Pull from a Barrier by the outline alone. `src/data/casts.js` holds them as a few keys (where the hand is, which way the elbow hangs, how far the trunk turns and leans, how low the hips sit, how the feet spread) and `src/player/anim/cast.js` draws them over whatever guard he is in.

- **The power comes from the ground.** The hips drop and the shoulder turns in behind the hand. A power that only lifts an arm reads as a wave.
- **The saber gets out of the way.** `blade` names the guard the saber hand takes meanwhile; `run` tucks it behind the hip.
- **What a master teaches has its own move** (`data/teachings.js`), never the ordinary power's: Held Breath presses the air down with a flat palm and holds dead still (`hush`, `still`). The gunners' are in `anim/gadgetpose.js` (`scorch`, `watch`, `fly`, `stomp`, `order`, `march`, `callin`) and `anim/boots.js`. `HERO=mando node tools/shots/force-film.mjs` films them.
- **The hit lands on the open pose.** Push goes off at once, so its wind-up is two frames. Repulse gathers first and goes off as he opens out (`hit`, `jedi/force.js` afterWind).
- **Saber away:** the weapon hand is held out for it, gives as it lands, and the other hand hangs. Circling Blade leaves both hands free.
- **On the run** the legs keep the stride, holstered both hands do it, and a cut begun after a power takes the body back.
- **A new power, or a master's version of one,** gets a new `kinds` row and a `castGesture('<row>', seconds)`. Never reuse Push's.

Film them with `node tools/shots/force-film.mjs <out> <forms> <moves>`: strips from two sides, plus how long, how far, what it cost and the quickest any joint turned.

## Agility

Dashes, jumps, flips, the Force leap and glide, slam dives, landings and the run move like the form (or the Mando)
too. Speeds, durations, i-frames and hitboxes stay in `data/config.js`, `data/mando.js` and `player/movement.js`; the
body move for each lives in `src/data/acrobatics.js`, `src/data/leaps.js` and `src/data/agility.js`, and is posed by
`src/player/anim/agility.js`.

**The Jedi's double jump, dash and duel step** (`roll` in the data) are keyed whole-body moves, one of each per form and direction, in
`src/data/acrobatics.js` (its header explains the channels), drawn by `src/player/anim/acro.js`. Each is written from what
the form's masters do: what the feet do, what the blade is for, and how he ends. Rules they keep:

- Something changes all the way through: no pose is held from take-off to landing.
- The blade has a job in every key (it leads, trails, shields, whirls), and both hands have a named place (`ARMS`).
- A duel step stays on its feet and keeps facing the foe: no somersault, no back turned, over in a third of a second (Shii-Cho's
  turn, Shien's Spin Advance and Ataru's tumbles are the exceptions, and are what those forms are). A dash may do anything.
- Turns are whole by the end, sideways moves are written going right, and a move on the ground ends with `foot: 1`.
- Along the floor one turn is enough: a second one has a sixth of a second to itself and reads as a blur. Two are for the second
  jumps and the flips out of the guard, where he is off the ground for longer.
- Soresu's guard is really up through its duel steps, so there the block holds the blade and only the body is keyed.

| Form | Double jump | Dash forward / side / back |
|---|---|---|
| I Shii-Cho | the Wide Turn: open like a star, once round | driving bound / star leap / spring back, sweeping |
| II Makashi | the Count's Leap: one slow, straight somersault | fleche / inquartata / upright retreat |
| III Soresu | tight tuck in a wheeling blade, down in Obi-Wan's guard | low glide behind one circle / shoulder slip / slide into the guard |
| IV Ataru | the Corkscrew: laid-out somersault, two twists | front aerial / butterfly / back layout |
| V Djem So | the Hammer: bent back like a bow, thrown over | shoulder charge / heavy bound / braced skid |
| V Shien | the Barrel Roll, laid flat | drill / heel sweep / three-point skid |
| VI Niman | the Swan: a long arch folded over the top | palm-led glide / open whirl / Force shove |
| VII Juyo | the Saw: two somersaults behind the blade | all but on all fours / whipped off-axis turn / snatched back tuck |
| VII Vaapad | the Spire: straight up, twice round | one stride, knee first / crossing step / straight back, one wrist turn |
| Saber staff | split somersault, the staff whirling | front handspring / aerial / back handspring |
| Jar'Kai | the Wings: a ball behind crossed blades, burst open | dart, arms folded / two-bladed whirl / back flip, blades spread |

Film and measure them with `node tools/shots/acro-film.mjs <out> [forms] [moves]` (boots under the floor, joints and
elbows that jump; also cuts and slams pressed mid-move, the saber holstered, and the other grips). On the new body, from
several sides and with the floor's dust: `node tools/shots/dash-film.mjs`.

**What the keys don't have to say.** The keys give the shape; six layers give it a body, on every form alike. All of them are
the pose and nothing else, kept on `player`, so an ally or a partner has his own.

- **The boots** (`src/player/anim/dash-feet.js`, numbers `src/data/dash-feet.js`). The game slides him over the floor as fast
  as it likes, so each boot has a life of its own in the world: it pushes (stays put while the heel rolls up and the leg goes
  long), is carried (in the keys' shape, or low over the floor in a step) and lands where he will be. A boot starts from where
  it was and at the speed it was swinging, never flies backwards over the floor, and is put where the leg can reach it, or the
  hips come down. How low they may come is `least`; a deep lunge with the back knee over the floor says its own with `hips` in
  `acrobatics.js` (Makashi's balestra, Shien's spin step), or that knee goes into the floor. Every height there is over the
  floor he stands on, never over the map's zero, so a step is the same on a roof as on the sand.
  Out of a run the lower boot pushes, and a move whose keys start on the other foot is mirrored (`wrongFoot`).
  Held on, he runs out of it on the foot that is down; let go, he skids, and the stand takes both boots from where they are.
- **The weight** (`dash-weight.js`). He is shown leaving the mark a moment behind where the game has him, and his trunk swings
  against the push and the landing. A flip out of the guard has his knees give and drive him off the floor the same way.
- **The turn** (`turning.js`). Off the floor he turns about his real centre of weight and faster curled up than laid out. So a
  key says how far round he is by the end and what shape he is in, and never the speed in between. A turn cut short by the next
  move goes on round (`left`, `p0` on the flip), it doesn't unwind.
- **Boots on the wall** (`wall-push.js`) as he kicks off it.
- **The blade kept out of him** (`bladeclear.js`): a move that whips it past his legs is held off them.
- **The arms** (`HANDS` in `saber.js`). In a move of this kind each hand, each blade and the second hand's hold on the hilt go after
  their keys on a spring, so changing from one move to the next is never a blend of joints (that one swings an elbow through
  him). The second hand is asked whether it can reach before it sets off, an elbow gives way softly to a sleeve that only
  brushes the tunic (`arm.soft` in `ik.js`), and a weapon whirled in the fingers (`pose.whirl`) leaves the wrist at rest.
  Between two holds whose straight way runs through his shoulder the hand goes round in front of it (`roundIn` in `acro.js`),
  so a key only has to say where a hand is, not how it gets there.

If a boot jumps, look at who has the feet at that moment: the stride (`gait.js`), the stand (`jedi-feet.js`), the move
(`dash-feet.js`), or `inertia.js` blending two of them. A hand-over must start from where the boot was last seen (`noteFeet`,
`refoot`, `takeFeet`), never from where the next owner would have had it, and at the speed it was going (`v`): one swinging out
ahead comes down out there and he brakes on it, one coming down slows for the floor. Of two boots in the air the one under him
comes down first; one far behind would drag his hips down after it in a frame.

**His height is handed over too**, and nearly every bob in these moves was that going wrong. Who has it: `acroBody` turns him
about his weight and holds him on the floor by the keys' `foot` and `hug`; the boots' layer lowers him by what a leg is short
(`settle`: no faster than his legs could, `DASH_FEET.rise` and `fall`); `inertia.js` blends what is left, except in a turn,
where his pivot is not his weight.

- Coming down, the hips are on their way before the boot lands (`need` in `step`), never in the frame it does.
- One move taking over from another (a step held on into a dash) starts at the height he had and eases into its own (`TAKE`).
- Jumped out of, he rises from as low as the floor had him (`_held`, let go of over `rise`), and the leg that drove him follows
  at half its pace (`loose`).
- A cut out of a step takes the boots where they are: the stride's clock is set by the one nearest its landing, and that one
  comes down there (`late`, `CUT_FEET.run.put`).
- A dash begun in the air (`flies`) has its boots reach for the floor in time for where the fall ends; both stay over it while
  the legs are blended (`bootsUp`, `_bootK`).

**Everything else he does off the ground** is keyed the same way, one of each per form, in `src/data/leaps.js`: the flip
out of a raised guard (forward, side, back), the kick off a wall (back off one he faces, forward off one he runs along),
the jump attack, the flight of the aerial cut, the Force leap and the arms of a plain jump. The last four last as long as
he is in the air, so `src/player/anim/stages.js` reads how far through them he is off the move itself (the wind-up left,
his climb, his height over the floor). Rules they keep:

- The flip out of the guard is down at about 0.76 of its length, so its turns are done and `foot: 1` is set by then.
- Ataru's flip over a foe (`over`) has the whole way worked out beforehand, so it is one laid somersault, eyes on the foe.
- The jump attack touches down at 0.55, whatever the height; `up` is its longer wind-up off the ground, the only one with
  time for a somersault. Its landing gives way as soon as he walks, cuts or blocks.
- A cut, a block or a power in the air takes the body back from the Force leap and the plain jump.
- The moment the Force catches him in a glide shows on every form alike: his knees give over boots that stay where they
  were and he is lifted out of it again, laid over the pose once it is done (`src/player/anim/glide-catch.js`).

| Form | Flip out of the guard, forward / side / back | Jump attack |
|---|---|---|
| I Shii-Cho | straddle over the blade / open cartwheel / star | both hands, down wide, the floor swept clear |
| II Makashi | balestra / upright pass / straight layout | upright, one knee raised, the point laid down |
| III Soresu | ball in a wheeling blade / shell / neat tuck into the guard | behind the blade, up in Obi-Wan's guard |
| IV Ataru | front full / Webster / double back | somersault, then blade first |
| V Djem So | leaping stride into the chop / heavy roll / anvil | bent back like a bow, hammered in |
| V Shien | split, arms swept back / cheat twist / three points | the reversed blade stabbed down |
| VI Niman | walkover on the palm / float / long layout | arms open, then the palm to the floor |
| VII Juyo | pounce / double whip / gainer kick | somersault, down on top of it |
| VII Vaapad | one turn, one knee / tight side tuck / plank layout | a spear, straight down |
| Saber staff | round the level staff / flat turn, staff whirling / layout | staff whirled up, stamped in, swept out |
| Jar'Kai | crossed, thrown open / propeller / back full, blades shut | somersault, both blades at once |

A landing's depth and spring are still each form's row in `src/data/agility.js`.

Knees bend with **+x** on the knee joint (the shin folds back); −x hyperextends. Hips are −x for thigh forward.
Flips turn about the centre of mass, not the feet. A flip is described by turns about the body's axes (somer, twist,
roll, spin) plus a leg shape (tuck, pike, layout, split, slide, kneeslide) and an air guard for the saber hand(s).

The Force slide (Z out of a sprint) is a real knee slide: the hips sit almost to the floor in the first fifth of it, the lead leg
reaches out along the ground, the trail shin folds under, and the body leans back over it, rising out at the end
(`kneeslide` in `anim/agility.js`; there's no slide in the capture library, so this one is authored).

![Slide: before and after](gait/slide.jpg)

Chained moves go where the last one sends you. Each dash, evade, wall kick and double jump steers the momentum it
inherits (`commitTo`, `turnTo` and `offWall` in `player/movement.js`) instead of stacking its push on the old run:
a dash keeps only the momentum along its own direction, a double jump turns the leap toward the held keys, and a wall
kick drops whatever still drives into the wall. Flips start through `launchFlip` (`anim/agility.js`), which sets
`flip.face` from the travel direction so the body faces the way the flip should turn (`animation.js` turns to it
fast), and blends out of a flip that's cut short instead of snapping. A landing roll always rolls along the travel.

The Mando keeps to beskar and jets: the ground dodge is a thruster-shoved slide, a hop tucks the knees, ignition
snaps the legs together under the pack, and a jet slam drops into a three-point landing.

## Standing about

Everyone who isn't a player has an idle. The numbers are all in `src/data/idles.js`; one clock (`src/player/anim/idling.js`)
decides whose weight is on which leg and when the next small move comes, and each body lays that over its own pose:
`src/game/cast-idle.js` (the heroes' body: story cast, temple and covert folk, townsfolk) and `src/enemies/idle.js` (the
troopers' body: foes, the squad, civilians).

- The feet stay planted: the hips move and the legs are solved back to where the feet stand.
- Each of the cast has a stand of their own (`CAST_STAND`); anyone else gets one by what they are (`STANDS_OF`).
- A foe or a squadmate only rests (rifle dipped, small moves) while `atEase`: nobody to fight. Squared up to somebody, it
  shows the weight and a roll of the neck, never anything that could be taken for a blow or a shot.
- **What they carry, at rest** (`src/enemies/rest.js`, numbers `RESTS`): a rifle low across the body, at port or on the shoulder,
  a sword shouldered or stood on its point, a maul on its head, a pike on its butt, a shield on its foot. A weapon must never run
  straight on down a hanging arm: the hand is on a bone of its own (`wrist`, and `heldBone` for sliding a haft; a rifle's hands are
  `palmL`/`palmR` on the markers `onGripL`/`onGripR`), all straight in a blow. The hold is laid over the frame's finished pose and
  lifted (`liftRest`) before anything eases from that pose. On while there is nobody to fight, and for a scene's stand-ins; a new
  weapon needs its line in `RESTS` and `REST_TILT`. `REST=<n>` in the film tool shows the nth hold, `SPOT=<s>` a foe seeing you.
- In a scene people only stand: a hand to the chin in the back of a shot pulls the eye.
- An owner that poses a whole body itself sets `F.busy` (heroes' body) or `o.idle = false` (troopers' body).
- Look at one with `node tools/shots/idles.mjs <out-dir> cast` (`MOVE=<id>` holds a small move, `HOW=film` films it).

## Standing ready, and blocking (foes and the squad)

`src/enemies/ready.js`, numbers in `src/data/idles.js`.

- **Ready** (`READY`, by what they hold): feet apart with the weapon side back, hips low, trunk over the front foot, the free
  hand up or closed on the haft. On while somebody is squared up to a target at a walk; let go of as a blow starts. A saber or a
  staff duellist keeps its form's guard and only breathes in it (`FORM_BOB`).
- **Saber duellists stand, guard, block and run in the hero's own poses.** `enemies/form-poses.js` reads them from the hero's data
  (`SABER_GUARDS` in `data/poses.js`, the nine blocks of `data/blocks.js`, `data/form-runs.js`), so redraw a pose there and every
  foe has it too. Never copy one into the foes' data. They face you, so you see it as in a mirror.
  A guard on a line is the form's stance `HERO_POSES.guard` of the way to its block there. `foestance.js` lays the pose over the
  frame's (`layHold`) and lifts it again (`liftHold`) before anything eases from it; cuts, saber locks and a guard knocked wide
  keep the arm's own angles. The chest turns until both hands reach the hilt (`reachRound`), so check a new two-handed pose on both.
- A saber staff, a magnaguard and anyone behind a shield keep poses of their own (`hero: false`, `STAFF_STANCE`, `SHIELD_GUARD`).
- **Before a duel** (`game/duel-draw.js`) the foe comes up into that same stance as they draw; one with no saber squares up in
  their ready stance (`standFoe`). In a form with a flourish it lights the blade that way (below). `stepIn` starts the real foe exactly as the scene left them.
  Then the scene turns to the hero and waits for the ignite key (`yourShot`, `sceneIgnite` in `game/cutscene.js`): pressed, even while the foe was
  still drawing, the form's longest flourish plays and the fight starts with the blade lit; left alone, it is theirs to light in the fight.
  `npm run smoke:duel-light` checks it, in co-op too.
- Nothing in a ready stance may read as a blow starting: no weapon above the chest, no quick moves.
- `carry` is where the weapon arm rests between blows, and where a wind-up starts from (`carryOf`).
- **Blocking** (`BLOCK_BODY`, by line): the weapon's own pose is the form's (above), or `BLOCK_POSE` in `data/duel.js` with no form. The body goes in behind
  it, never away from it, or the blade stops short of the cut
  (`npm run smoke:blade-meets` checks that blades still meet). `BLOCK_GIVE` is how it gives as the blow lands.
- A struck riot shield is held set for `SHIELD_SET.t` s. Its bearer's sword stays on its own side of it (`SHIELD_GUARD`).
- A co-op guest's puppet works all of this out from the snapshot, so don't read `aim` or anything only the host knows.
- Film: `AIM=1 node tools/shots/idles.mjs <out> grunt,brute` and `AIM=1 BLOCK=R,L,H,Lo node tools/shots/idles.mjs <out> acolyte:soresu`.
  For the stances above, `BLOCK=ready` or `BLOCK=guard,guardL,guardH,guardLo`; `ZOOM=2` comes closer.

## The body under a stance (the Jedi)

- **The hips turn with the cut** (`anim/hips-turn.js`): poses say how far the chest turns (`twist`); `HIPS` gives the hips their
  share of it, running a little ahead in a cut. The chest keeps its turn in the world, so the blade's path, timing and hits are
  untouched. The rig is mirrored: a chest turned +a is turned the other way from `vis.rotation.y` +a. Never add a body turn to a
  cut with the chest's own sign.
- **The eyes stay on the foe through a cut** (`EYES` in `player/animation.js`).
- **Feet** (`anim/jedi-feet.js`, and `docs/saber-cuts.md` for cuts): flat whichever way they point; `FOOTWORK.back` turns the rear one out; a
  planted foot the leg can't reach rolls up onto its ball, then the hips come down to it, and it is never dragged. `lead` below 0 (Makashi) puts the sword foot in front.
- **Standing alive** (`data/stance-life.js`): each form's breath, weight shift and wandering point. Vaapad only breathes.
- **Hilts stay in the fist**: a blade more than about 120 degrees back from the forearm's line is past a wrist
  (`node tools/shots/wrist.mjs`).

## Lighting the blade

Off the belt, a form with an entry in `src/data/salutes.js` can light its blade its own way before it settles into its ready guard:
Makashi's fencer's salute, Soresu's Obi-Ani, Ataru's whirl off the wrist, Djem So's and Shien's great swing over the shoulder, Niman's still
centre, Juyo's snap forward, Jar'Kai's second blade a beat behind the first. The rest have the plain spin of the hilt (`FLOURISH` in `anim/ease.js`).

- **It never costs anything.** It is arms only: the legs, the speed and the view carry on. An attack, a guard, a power, a step, a jump or a
  blow taken ends it on that frame with the blade lit (`stepSalute` in `src/player/holster.js`). A new move that needs the hands goes in `busy()` there.
- **It never wears out its welcome.** Your own press of the ignite key plays it every time nobody is on you. By itself, as a fight or a duel begins,
  it comes once in `SALUTE.again` seconds of play at most.
- **A new one is data:** a few keys in chest space (as in `data/poses.js`), when the blade lights, and whole turns laid over them in `spins`. The
  form's ready guard is added as the last key, and on the run its last stretch goes over into the form's run (`anim/salute.js`).
- **A spin turns one way.** Once it is going, the blade never comes back the way it went, never slows between turns, and the last turn is what
  brings it into the guard.
- **`wheel` is the way to draw a new spin.** The blade turns about one axis from the belt into the guard and every frame of it turns the same
  amount, so it can't wobble or hitch, which a path through keyed directions does however well they are placed. Leave `blade` out of its keys.
  The hilt turns in the fingers for it, so the reverse grip can wheel too, and the low pass swings out by itself, further on the run.
- **Never two turns in the same place.** A second one goes somewhere else: his other side (`cross`, Juyo), up by the head after the waist
  (the Obi-Ani), or the other hand (Jar'Kai). A slow form like Djem So gets one.
- **`even: true` for a spin drawn as keys:** `at` only spaces them, and the blade goes along them at one pace, easing only into the guard. Start
  the first key as the hilt leaves the belt (blade down and back), so the spin is under way as the hand comes up (`saluteAim`).
- **Off the floor and his legs:** a blade swept low goes out to the side, not straight down. The film tool prints its least gap to both.
- **Behind the head or the back,** give the blade's way round as keys, not `spins`, and lift it steeply over the crown: a flat blade is held
  behind the head by `keepClear` and then hops to the front. `TURNS=1` on the film tool prints the hilt's turn frame by frame, where a hop shows.
- **The wrist is what a spin turns about.** `hand` is the fist, and a fist kept still sends the wrist and the whole forearm round it. Let the hand's
  keys go round a small circle so the wrist stays put (within 10 cm a turn), and move the arm only between turns. `TURNS=1` prints where the wrist is.
  On the run his chest leans, so a blade passing ahead of him points lower than it does standing: keep it level or above there.
- **`aim: true` for one that isn't `even`** turns the hilt straight from how it hung at the belt (`saluteFrom`) into the first key. Without either,
  the arm's joints swing it out across him first. `saluteHeld` keeps that turn from being blended a second time by `anim/inertia.js`.
- **Two blades:** each key has an `offBlade`, and `light2` is when the second lights (`player.offLit`, sent to a partner as `o2`).
- **Another grip:** a form plays in the grip it is drawn for (`SALUTE_GRIP`): Shien's is the reverse one.
- Judge how fluid it is from a gif of every frame (`HZ=50 SMOOTH=1 FRAMES=1`): one that skips frames looks jerky whatever the pose does.
- Film it from both sides, standing and with `RUN=1`: `node tools/shots/salutes.mjs <out> soresu`. Test: `npm run smoke:salute`.
- **Duellists have the same ones** (`src/enemies/salute.js`): Inquisitors, form masters and bosses, as they draw in their entrance, and in a fight
  as an answer to yours. They are read from `data/salutes.js` and put on the foe's body by `onFoe` (`enemies/form-poses.js`), so redraw one for the
  hero and they get it. Who has which, and when one answers (one duellist, the nearest, out of reach, once in a while), is `FOE_SALUTE` there.
  A foe's hilt hangs the other way up from the hero's, so a `wheel` finds its own way round to be under way as far as his (`W.as`).
  Whatever the foe has to do ends it (`stands`), and it never makes a scene longer: it has to fit in `DRAW_BEAT` (`game/cutscene.js`).
  Film: `node tools/shots/foe-salutes.mjs <out> juyo` (`PLAY=1` in a fight, `SCENE=1` through the scene's lens). Test: `npm run smoke:foe-salute`.

## The people you duel, in their own body

Ilsa, Tarn, Sera, Kast, Vael, Kael, Skye and Brakka talk as hero-model figures (`game/cast.js`) and fight on the lighter body
every enemy shares (`enemies/mesh.js`). A look with a `figure` (`data/saber-cast.js`, `data/named-looks.js`: a name in
`data/cast.js`) keeps the detailed model through the fight, the finisher, the codex and on a partner's screen.

- The shared body still does everything: AI, poses, hits, cuts. Only its weapon is drawn. `game/foe-figure.js` lays the figure
  over it once a frame, last, so **pose the body as for any foe** and the figure follows. Never pose the figure itself.
- The fists come first. Each hand is set on the hilt, gun or pole where the body holds it, then the arm is solved to that wrist, so
  blades meet where they always did. An arm that can't reach takes the shoulder along, then gives a little (`FIGURE`).
- Something new for a hand to hold needs its own slot on the body, named in `HELD`, or it is hidden with the rest.
- The hit flash and wind-up glow come from the body's `bodyMat`, over the whole figure and gentler.
- Marks still land on the body (`enemies/scars.js`, `marks.js`); `enemies/figure-marks.js` copies each onto the figure as a decal,
  cloth included. A cut-off part is made from the figure's own joint, with what the hand holds and the cloth that hangs from it.
- A figure takes a good part of a second to build, so a mission builds its own behind the loader (`readyFigures`). At most
  `FIGURE.most` at once; anyone past that keeps the lighter body.
- Whoever has a `body` in `data/cast.js` (the ten you cross sabers with by name) wears the players' new body, his or hers
  (`player/model/newman`, `newwoman`), in scenes, duels and the codex. `game/cast-bodies.js` fetches its files. Its cloth runs on a
  thread per person, so at most `FIGURE.full` fight in it at once (`few` on a small computer); the next wear the figure from before.
  On a foe it is its own mirror image: `root.scale.x` stays -1, and cloth, hair and cut pieces have that taken out (`turned`).
  Her trunk and arms are shorter, so lengths in `foe-figure.js` go by `F.trunk`, `F.arm` and `handSize`.

## Gait

The legs on the ground are solved, not swung (`src/player/anim/gait.js`, tuned in `GAIT` in `src/data/movement.js`).
A stride clock advances with distance travelled; each foot follows a stance path, where its ground contact moves
back at exactly the body's speed so it stays put in the world, then a swing path that leaves and arrives at that same
speed. Two-bone leg IK puts the ankle on the path, compensating for the body's lean. Steps lengthen and quicken with
speed; a walk keeps both feet down for a moment, a run has a flight phase; the foot heel-strikes, rolls and toes off.
Strafing and backpedalling follow the same paths in the direction of travel. A form's `gait` in `data/stances.js`
still sets its character: `amp` scales step length, `lift` the swing foot's height, `bob` the hip dip. Standing, the
stance footwork owns the legs and the two blend by speed. The body also leans with acceleration (a push to start, a
sit-back to stop, a bank into a turn).

A foot in its stance is locked where it touched down, so a hard stop or a turn mid-stride can't drag it; the swing
then starts from wherever the lock left it. Standing and at walking pace the footing (`src/player/anim/footing.js`,
tuned in `FOOTING`) keeps both feet locked on the floor and steps one at a time when a foot is out of place: stopping
out of a run settles in a step or two, turning on the spot steps round (a locked foot keeps its heading by turning at
the ankle), and switching form or sinking into a guard steps the feet to the new width. The stance's leg shape in
`FOOTWORK` (`data/poses.js`) is what the feet are stepped to. A foot left more than `FOOTING.stretch` from its hip (a
finisher that runs past the foe) is dragged along, or the legs open into the splits.

Each foot stands on whatever is under it (`groundAt` in `world/collision.js`): a step, rubble or a crate top. A foot
reaches at most `GAIT.reachDown` below the body's support (past an edge it hangs), and the hips sink to let the lower
foot reach the ground.

A lean carries the hips out ahead of the feet, so the strides run under the **hips** (`GAIT.underHip`), not the body's
origin; otherwise a leaning runner's legs both trail behind him. Knees stay soft: the last centimetres of a leg's reach
are eased onto (`LEG_SOFT`), because a two-bone knee snaps as it locks straight. Changes of speed take a beat to reach
the legs (`blendIn`, `blendOut`, `shapeRate`), the rear foot swings first on setting off, and being thrown the other way
mid-stride (`pathJump`) carries each foot over from where it was. A pose made of joint angles that lands on the ground
(the slides, a slam) goes through `feetClearFloor`, which eases any boot up out of the floor.

### The heroes' strides

Each hero has his own walk, jog, run and sprint in `src/data/strides.js` (`STRIDES`): a handful of keys (thigh, knee and
toes through the swing, how long the foot is down, where it lands, the hips' height and bob, the pelvis' and chest's
turn, the arms). `src/player/anim/stride.js` builds the foot paths from them and blends by speed; `gait.js` puts the feet
on them. The arm swings opposite the leg on its own side, and only while the hand is free.

**The run is measured on real runners** (`run: 1` on a stride). `src/data/runner.js` holds how recorded ones turn, drop and tip
their hips, turn and fold the chest, and swing, bend and lift each arm, as the first waves of each motion over a stride; the
stride says how much of each. What makes it read as a run: the back leg opens out behind him and the foot rolls off over its
toes, he lands on the ball of the foot close under him with the knee already giving, the hips turn with the leg that is
pushing, the elbows stay bent and close to his sides, and the fists are loose. One arm is not the mirror of the other at the
same moment: it does the same half a stride later (`pump`/`pumpL`, `strideArm`). After changing a stride check that the leg
still reaches (`stride-film.mjs … loop` prints knees that snap).

`STRIDE_FEEL` is the weight (`stepWeight`): a stop throws the leading foot out ahead and sits the hips back over it, a
start pitches him low over the driving leg, a turn banks him. Going sideways the hips turn to the way he is going while
the `waist` joint (between the hips and the torso) undoes it, so the chest and the gun stay on target; going backwards
the stride plays in reverse. All of it is shown only: speeds and stopping distances are `MOVE` and never read from here.

**With the saber in hand each form runs its own way** (`src/data/form-runs.js`, drawn by `src/player/anim/runs.js`): its own
stride (length, height, bounce, lean, shoulders) and the two ends of its arm swing, one for each grip. The arms swing between
the ends with the legs and the blade trails the hand a little (`drag`), so it streams behind him. Bare-handed he runs on the
shared strides. Only the look differs: speed is still the form's `data/stances.js`.

| Form | The run |
|---|---|
| I Shii-Cho | an open athlete's run, both arms thrown, the blade streaming wide |
| II Makashi | upright, quick small steps, head level, the point on the line, one hand at his back |
| III Soresu | the opening guard kept up: blade cocked by the head, two fingers ahead, low even steps |
| IV Ataru | long bounds, knees high, the blade whipped back past the hip |
| V Djem So | both hands at the shoulder, the blow already raised, heavy rolling steps |
| V Shien | a long, low sprint, the reversed blade laid back along the arm |
| VI Niman | even and floating, the open palm leading, the saber back over the shoulder |
| VII Juyo | thrown forward, shoulders thrashing, the blade raked round like a scythe |
| VII Vaapad | a straight back and high knees, the blade standing over the shoulder |
| Saber staff | tipped end over end at his side with the stride |
| Jar'Kai | folded low over quick steps, both arms back like wings |

Film them: `SOFT=1 FORM=ataru,juyo node tools/shots/stride-film.mjs <out> jedi loop,go,strafe` (`GRIP=1` turns the grip).

A plain jump is `src/player/anim/air.js` (`JUMPS`): off a run the leading knee drives and the other leg extends, the lead
foot reaches out as the ground comes up (by time left to fall, so any height works), and the stride picks up on that foot.
Standing, he goes up long, tucks and lands into bent knees. `JUMPS.land` sets how deep.

Film any of it with `node tools/shots/stride-film.mjs <out-dir> <heroes> <cases>`, which also prints foot slip, feet
under the floor and one-frame snaps. Check it at `HZ=30` too.

### Motion capture

`tools/mocap/convert.mjs` turns CMU clips into compact cycles in `src/data/mocap.js`. The heroes' flips, rolls and saber
cuts use them (`?mocap=0` in the URL turns that off, to compare), and the enemies' walk and run (`src/enemies/gait.js`).
The heroes' own strides and jumps no longer do.

![Flips: procedural (above each pair) and captured](gait/mocap-flips.jpg)

Flips and rolls take their timing from captured ones too (`MOCAP_MOVES`): a back tuck, a front handspring, a side
flip and a dive roll. Each gives how far through its turn the whole body is (measured head over feet, so the crouch
before and the settle after don't count) and the legs through it. `flipBody` turns the body on that curve instead of a
symmetric ease, so a flip turns early off the push, whips through the middle and opens for the landing, and keeps the
form's turn count, twist and duration from `data/agility.js`. Where the style's legs match the clip (a tuck; an aerial's
split) the legs are the captured ones; a pike or layout keeps its authored shape. Spins and slides keep their twirl.

A saber cut's body comes from the swordplay captures (`MOCAP_SWORD`: every strike in them, averaged and lined up on
contact). The hips lead: the body is already turning through the strike and keeps going after contact, and the
shoulders trail the hips, then whip past them at contact (`mocapCut`, applied to the whole body's turn and the
torso's twist in animation.js). The blade's keyframes in `data/poses.js` and the hit timing don't change.

![Cuts: procedural and captured](gait/mocap-cuts.jpg)

To add or swap a clip, download its BVH (the CMU BVH conversion by B. Hahne), add it to `CLIPS` or `JUMP` in the
converter and run `node tools/mocap/convert.mjs <bvh folder>`. The data used here was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

**Cuts step.** A grounded cut's forward drive is root motion (`stepIntoCut` in `player/jedi/combat.js`, laid round the
strike by `driveSpan` in `data/cut-feet.js`): the same distance the old shove carried, but the body drives through
the strike instead of sliding out ahead of it. One foot steps and lands with the blade, the other holds its spot
(`docs/saber-cuts.md`, The feet). In the air a cut still shoves.

**Hit reactions are directional.** A blow drives the body the way it pushes (`player.flinchDir`, set in
`player/damage.js`): reeling back from the front, pitched forward from behind, knocked sideways from the flank, harder
for a heavy blow. The shove doesn't run the legs: the footing steps to catch the body (a stumble). Enemies flinch the
same way (`e.flinchDir`, posed in `enemies/ai.js`).

## Rig features to use

- **New joints** (`src/player/model/rig.js`): chest (upper-body twist separate from the hips), wrists (snap and weapon angle), ankles (foot plant), four robe flaps and the cape pivot (follow-through and secondary motion).
- **Weapon holds:** weapons carry a `hold` tag in `src/player/model/weapons.js` (`saber-1h`, `pistol`, `rifle-2h`). Pose sets should key off hold + grip + form, so new weapon types slot in.

## How poses are authored

Guards and swings live in `src/data/poses.js` as **hand position + blade direction** in chest space (+x the weapon
hand's side, +y up, +z forward), not joint angles. `src/player/anim/ik.js` solves the arm (two-bone IK), points the
blade (splitting the turn between the new wrist joint and the hilt) and closes the off hand on the hilt for
two-handed holds. That means:

- A guard is described the way you'd describe a film still: "both hands by the weapon shoulder, blade up and back".
- A swing is three keys (chamber, strike, follow-through); the hand travels on an arc between them and the blade
  slerps. `SWING_STYLE` sets each form's timing, reach, hop, hip drop, off-hand flare and finisher.
- Timings: every form's strike key sits just after 35% of the swing, where combat.js applies damage, so the blade is
  crossing the front as the hit lands. Swing durations and hit arcs are untouched.
- The Mando's blasters use the same solver (`anim/guns.js`): low at the hip until he shoots, then up one-handed down
  the aim line; the disruptor is shouldered with the off hand on the foregrip.
- Cloth (robe panels, cape) is a damped spring per panel in `animation.js` (`secondaryMotion`). The bosses (Vexis, Kharel, the Marshal, the Magistrate) wear the heroes' Verlet cloth (`src/enemies/realcape.js`); every other foe keeps three sprung bands (`enemies/upper.js` `capeSwing`). Check with `tools/shots/boss-cloth.mjs`.

**Check every weapon at once** with `tools/shots/pose-audit.mjs`: it plays a hero with each weapon or form through his
moves on a held clock, films each as a strip, and lists joints that snap in one frame, joints past their limits, sunk
forearms, boots under the floor and an off hand that has left the gun. `finish` plays a form's saber finisher and `takedown` the Mando's knife; `string` and `guardstring` throw his blows at a foe. Run it on the old and the new build and compare.
The Jedi is held in a fight, or his blade goes out and every form is filmed bare-handed. Fast cuts always list some snaps; a new one in a run, a hold or a change of move is a fault.

To preview: `npm run dev`, play, or capture frames with a fixed camera; the poses hot-reload with Vite.

## Room between people in a scene

Nobody stands inside the hero, in any cutscene. `keepApart` in `src/game/blocking.js` is the one rule for it: 3.1 m to somebody of
a man's height, more for someone bigger (`BLOCK.talk`, `BLOCK.perSize`), 2.2 m at the least to one of the story's cast
(`BLOCK.cast`). `src/game/cutscene.js` applies it as a scene starts, at every cut, and mid-shot if somebody ends up right against
the hero. Whoever was built for the scene steps back; otherwise the hero does. It looks all the way round, up and down stairs too,
so a wall or a dais never means nobody moves.

A new scene gets this by going through `start` with its people in `actors`. One whose lenses and marks are placed by hand (a
`film`, a scene in your hands) has no `actors`, and sets its own distances:
about 1 m at least, unless they touch on purpose. In a scene in your hands the squad moves out of everybody's way by itself
(`squadClear` in `src/game/in-hand.js`). Tests: `npm run smoke:scene-space`, and `npm run smoke:open-door` for the squad.

## Acting in cutscenes

Whoever is built like a hero acts out each line of a cutscene, said or heard (`src/player/anim/acting.js`).

- **What a line feels like** is in `src/data/feelings.js`. A new line needs nothing done: its words pick the feeling. If it reads
  wrong, name it in `SAID` (by its exact words) or `SAYS` (by a few of them). How strong each feeling is on the face and in the
  body is `FEELINGS`, on the same page.
- **The mouth** takes its shapes from the letters (`anim/speech.js`) and stops when the words do.
- **The face's joints** (lips, cheeks, lower lids, eyes) are worked out as the Blender head loads (`model/face.js`), so a new head
  needs no new export for them as long as its features stand where this one's do.
- **A helmet hides the face**, so its wearer plays everything bigger with the head, shoulders and free hand. A gunner's off hand
  leaves the gun to talk; elbows stay in, and a gesture is held for a few words, never one per word.
- A hand a scene is using isn't his to talk with: on one knee, on the end of a line or with a hand on something, the
  gestures stay off it (`freeHands` in `src/player/animation.js`), and the trunk holds still under a hand that is touching something.
- **A line said in play** (the comm strip) is acted by whoever a story scene has on set, and by a hero it has hold of:
  `hear()` in `src/game/hear.js`. `restAs()` is how somebody feels between lines (Rook, glad or carried off).

## How a scene is filmed

Every scene is cut in the style of whoever is playing (`src/data/scene-style.js`, put on by `filmCut` in `src/game/cutscene.js`):
the Jedi's lens is still, level and centred; the Mandalorian's is low and wide with the face off to one side and a slow pan; the
trooper's is handheld and close in. A shot list says who is in the frame and for how long, never which style.

- **One close-up a scene.** `KEY_LINES` names the line that gets it, by a few of its words. A scene with no line named there gets
  one picked by feeling (`KEY_FEEL`), and a duel spends it on the hero just before the blades. Name the line for a new chapter.
  A hologram's face has little to show, so when a grown-up on a hologram has the line the close-up is of the hero hearing it.
- **No room, no style.** Where a wall is in the way the shot goes half as low, then to the plain angle level with the eyes.
- **Left alone:** openings filmed by hand (`film`), title shots and ships.
- **Sway** goes by CAMERA SWAY, and COMFORT and reduced motion have none: the trooper's quick zoom is a cut there too.

- **The film look** (`src/engine/film-look.js`, numbers in `src/data/film-look.js`): whoever the shot is about stays sharp and the place
  behind them goes soft, more the closer the frame; the place's own grade leans a step further, and there is a light grain. Nobody
  sets it per scene: `inFocus` in `src/game/cutscene.js` says who a shot is about. A shot placed by hand (`rig`) is in focus
  where it looks, so aim it at the face. Soft backgrounds need HIGH graphics and are dropped for the visit on a machine too slow for
  them, LOW has none of the look, and Settings, "Film look in scenes", turns it off. It shares photo mode's passes (`docs/photo-mode.md`).

`npm run smoke:camera` checks the close-up, each hero's style and the film look.

## Slide and wall-run

- **Slide**, a baseball slide (`kneeslide` / `slideLegs` in `src/player/anim/agility.js`, the Mando's in `mandoBody`): he drops in over the first sixth, hips right down on the floor, leaning back a little with the torso turned sideways to the skid (`SLIDE_TWIST`, `twist` in `MANDO_MOBILITY.slide`). The right leg goes straight out along the floor, toes up; the left knee drops out to the side with its shin folded under the lead leg. Out of it he POPS UP (`slidePop`): the folded foot plants under the hips in a squat (`POP_LEGS`), the chest comes forward over it (`SLIDE_POP`, `pop`), and he rises straight into the run. Dust kicks up along the skid (`locomotion.js`). The Jedi's free hand trails behind and the saber hand carries the blade up and clear (`slide` in `AIR_GUARDS`; bare-handed, `bareArms`); the Mando's arms stay on his weapon.
- **Wall-run** (Jedi), after Cal in Jedi: Fallen Order / Survivor (`wallState` / `wallLegs`): the run knows how far the face is (`wallBeside` gives `d`), and the body is set over against it so the feet land on the wall; it rolls out from the feet (`animation.js`) and pitches into the run. The legs sprint (`WALL_STRIDE`): knee high through the swing, the sole flat on the face, driving back behind the hips; the shoulders counter-swing. The arm away from the wall is thrown wide and the near arm held in (`wallW` / `wallO`). Eased on at the catch and off at the drop.
- All of it is visual: slide time, speed, ducking, wall-run speed and time, and hit boxes are unchanged.

## The Mandalorian's blows

Each punch, hook, blade cut and bash is a PATH for the fist (`src/data/blows.js`, drawn by `src/player/anim/blows.js`): from
wherever the hand is, back to `load`, out to `hit`, on through `on` and home to the guard at the chin. The arm is solved onto
it, so it is at full reach on the frame the blow lands, which is the frame the hit-stop holds. Tune a blow there, not joint by
joint. The step in stops him where that arm just reaches (`stand` per blow, `MANDO_MELEE` in `src/data/duel.js`): change one
and check the other, or the fist goes through the head or stops short of it. Move blending leaves a blow's arms alone
(`anim/inertia.js`), as it would land them late and half bent. Film with `pose-audit.mjs … mando fists,single string,guardstring`; one saber cut
frame by frame is `VIEWS=front,side EVERY=1 … jedi ataru cut,cutL,cutR,cutD`.

## The Mandalorian's gadgets

Every gadget has a body behind it (`src/player/anim/gadgetpose.js`, timings in `MANDO.gadget`, `src/data/mando.js`): the
arm is out before anything leaves it, the chest turns to bring that shoulder ahead, and the gun waits low meanwhile.
Flame: arm locked out, leaning in. Rocket: braced, then a kick back through the shoulder. Birds: wrist level, a still
beat, then the flock. Detonator: a real throw, overarm far and underarm close, the detonator in the hand until release.
Bacta stim: the injector off the belt and in under the right pauldron.
Grapple: a snap of the wrist, then a haul from the hips. Dead Eye: the gun snaps head to head just ahead of each shot.

## The Jedi's bare hands

With the saber on the belt every blow, kick, guard and rest is keyed in `src/data/palms.js` and drawn by `src/player/anim/palms.js`.

- **The clock** (`u`) runs 0 to 1 up to the frame the blow lands and 1 to 2 on the way home, so the arm or leg is at full reach on the
  frame the hit-stop holds, whatever the move's length in `CFG.holster`. Kicks say where that frame falls with `at`.
- **The whole body throws it**: a key carries the chest's turn, the lean, how far the hips sink and drive, and where each foot stands,
  not only the hands. Feet stay planted on the floor until a key steps them.
- **Hands** are placed in arm lengths from their own shoulder (`h`), with the way the elbow hangs (`e`). Keep elbows down.
- **Rests**: `calm` out of a fight, `guard` in one, `ward` for the block, `gather` for the charged palm (`full`: what it has come to when it is full). The charge is seen
  from behind him, so the drawn-back hand stays clear of the body; its light is `src/fx/gather-fx.js`.
- **A takedown** lifts a reeling enemy with the hands and drives it into the floor on the blow (`src/enemies/haul.js`).

Film with `HANDS=1 node tools/shots/force-film.mjs <out> niman string,burst,spin,takedown,hold` (`BACK=1`: from behind) (the unarmed moves are listed there).

## NPC gait review

The lightweight troop, duellist and squad rigs use the same two-bone ankle solver
(`src/enemies/leg-ik.js`). Its reach is three-dimensional; use the thigh and shin
lengths and solve in the body's local frame, allowing for the bounded lateral
hip roll. Keep the soft extension continuous rather than snapping the knees
straight. Do not trade a correct endpoint for exaggerated crouching.

- `npm run smoke:foe-ik` checks 1,435 ordinary/lateral reachable placements and
  continuous soft extension. This is intentionally independent of rendering.
- `node tools/shots/foe-motion.mjs grunt,brute,duelist,acolyte:niman 15` measures
  joint discontinuities in seeded fights. Treat counts as diagnostic, not as a
  substitute for inspection: actual fights can diverge and hit-stop is filtered.
- `DIST=<index.html> node tools/shots/foe-locomotion.mjs <out-directory> duelist 1`
  gives an actual game capture and locked-ankle target error. Use the same seed
  and range for the two builds; differing AI actions are not a matched path.
- A stable planted ankle is only one quality dimension. Review front, side,
  rear, starts/stops, strafing and turning at 30 and 60 Hz. Keep gameplay timing,
  AI decisions, collision and input responsiveness independent of cosmetic polish.

## Animation regression contract and review captures

`npm run smoke:animation-contract` runs in the existing CI data job; it imports real
hero stride definitions and NPC mocap data without launching a renderer. It samples
all hero/form profiles at typical and authored speeds, checks finite values,
touchdown and speed-key blend continuity, the procedural planted sweep identity, and compares the
weight/hip-turn filters along the same input timing at 30 and 60 Hz. The synthetic
fault checks prove that a loop discontinuity, bad planted sweep, foot slide, one-frame
joint jump-and-return, malformed quaternion, and tilted head are detected. A normal
continuous fast turn, quaternion sign flip, intentional contact release, and held
game clock do not count as errors. It complements `smoke:foe-ik`, not replaces it.

For the runtime audit, build once then run one class/rate at a time. For example:

```powershell
$env:FILM = '0'; $env:HZ = '60'; $env:FORM = 'hands'
$env:JSON = 'review-jedi-60.json'
node tools/shots/stride-film.mjs motion-review jedi walk,go,loop,strafe,back180
```

Repeat with HZ=30 against the same DIST build, and keep a matching baseline.
FILM=1 (default) produces the old side/back contact sheets; TRACE=1 retains the
raw samples in the JSON. The capture always owns the virtual rAF clock from boot,
and checks both actual game time and movement. A frozen sandbox or input that
never turned into locomotion now fails instead of generating zero-motion passes.

Jedi Q walk and its forward sprint are distinct. Shift is not a separate Jedi
ground sprint. ARC ground sprint is hold Shift, and the gunner classes do not expose
Jedi Q walk; Mando has no distinct ground sprint. Unsupported case/class pairs
are marked skipped rather than counted as measured.

The new diagnostics are deliberately not universal pass/fail thresholds:
- Planted-foot drift is measured from first to last sample per persistent world-space
  ball-of-foot lock (centimetres), not from a previous step. Explicit releases,
  airborne and held-clock samples end the contact. A contact must have at least two
  sampled frames to be counted. Null drift means no valid contacts, not zero slip.
- World head tilt is the angle of the matrix-transformed local up vector to world
  vertical; it is robust to the mirrored rig, independent of yaw. The 95th percentile
  of tilt and the 5th-to-95th vertical head-height span are measured for gait only.
- Snap candidates are isolated angular-speed spikes or out-and-back pose detours,
  using degrees/second rather than a fixed angle per frame. They are classified as
  steady gait, transition, or authored movement; hit-stop intervals are counted and
  excluded. Do not indiscriminately smooth high-speed attacks to reduce a count.
- Review the same input trace and A/B capture at 30 and 60 Hz; reports include
  elapsed simulation time, travel, speed, sample counts, and actual walk/sprint
  states. Compare motion within the same frame rate and move; no head/foot metric
  alone proves a pose looks natural.

Keep the renderer-free contract as a small regression gate; the broad visual and
gameplay diagnostics stay separately reviewable until reliable class/move-specific
baselines are agreed.
