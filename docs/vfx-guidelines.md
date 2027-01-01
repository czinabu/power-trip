# VFX guidelines

Ability and weapon effects sit in the same world as the inked heroes, but the ink belongs to solid things: light, fire and
smoke have no outline. The kit lives in `src/fx/ink.js`.

## The language

- **Light falls away.** A flare is a white-hot core (pushed over 1.0 so it blooms) that falls away into its colour. No
  drawn rim, no flat bands: a glow with a black line round it reads as a sticker.
- **Smooth timing.** Opacity holds, then lets go; fire cools without steps through its colour ramp (white, yellow, orange,
  ember, smoke). Only what is given a `ramp` burns: warm-coloured dust is still dust.
- **Marks on the floor stay strong.** Rings and marks that tell you something (`groundRing`, `src/enemies/ways/marks.js`)
  keep a solid band, and the marks keep their dark edge, so they read on snow and sand.
- **Beacons are quiet up close.** A spot to reach (`makeBeacon`) is a thin ring and a low glow that is gone by head height.
  The thread of light over it only shows from far off, or from nearer where nothing on the screen points there (`alone`: hubs,
  training). Numbers in `src/data/beacon-look.js`, drawing in `src/fx/beacon.js`. Never a solid column.
- **Shapes over particles.** Stars for muzzle flashes, rings for shock fronts, lumpy shaded puffs for fire, smoke and dust.
  Small debris uses `sparks()`: needles of light stretched along their flight, white-hot at the head. `burst()` throws round
  embers when its colour is bright enough to be light, and small matte splinters when it isn't (stone, dust). No flat triangles.
- **Effects leave their source.** Force powers come out of the palm: the free (left) hand with the saber drawn, both
  hands with it holstered (`src/fx/palms.js`: `castHands`, `palmPoints`, `castFrom`, which waits for the arm to get out
  before reading the palm). The Mando's flamethrower, wrist rocket and birds leave his left gauntlet (`gauntletPoint`),
  blaster bolts the barrel of the gun that fired them. A co-op partner's powers use their puppet's palms.
- **The Force grows to look at, too.** Each Force Level makes a power a bigger sight: wider rings and more light all the way,
  then torn-up stones, a low wall of air, a split floor and, at the top, a storm in the wall. The levels and amounts are in
  `src/data/force-grand.js`, the drawing in `src/fx/force-grand.js` (`grandPush`, `grandPull`, `grandBlast`...), called with
  the caster's `lookLevel()`; co-op sends it along. Level 1 is the plain effect, a new power gets its own `grand…` call, and
  a master's way keeps its own extra on top. Looks only. Test: `smoke:force-grand`. Film: `LV=10 tools/shots/force-film.mjs`.
- **Air and dust, not hoops.** What something heavy or the Force does to the world is the effect: dust in the floor's own colour
  and light, loose stones, wind that splits round a body, trails off the hands, and the picture bent where air is pressed. The
  Force leap is made of these alone (`src/fx/leap-fx.js`, amounts in `src/data/leap-look.js`): no rings but the mark on a dive's
  target, no twinkles. A cloud is never a ring of equal puffs, dust in front of the hero is thinned so he isn't lost in it, and
  what belongs to a blow that stops the game starts a moment old (`age`), or the freeze holds an empty frame. Film it:
  `SHOTS=13,72,114 MAP=graveyard AT=62,46 KEEP=1 tools/shots/leap-film.mjs <out> run,drop,guard,dive`.
- **A dash is seen in what he leaves behind.** Steps, dashes, flips, second jumps, wall kicks, slides and landings of every hero
  are drawn by `src/fx/dash-fx.js` (amounts in `src/data/dash-look.js`): dust off the boot that does the work at the moment it
  does it, thrown the other way, a wake dragged along behind him, wind past him, and stones and bent air only for the Force.
  A step in a fight is two boots on a floor and no more. A bare floor (metal, polished stone: `floorSoil().k` below 0.4) gives
  about half as much, snow a clean white. The picture runs past him for the few frames of a Force dash (`smearPast`), as much
  as the CAMERA style allows, and never with reduced motion. In co-op your browser tells your partner's what your boots did
  (`SAID`), and theirs draws it again (`src/net/partner-moves.js`), so a new kind of moment needs a line in both.
- **Contact stays small.** A lightsaber through a body (`saberCut`) is one line of light along the blade's own way, white-hot in
  its colour, burning away to molten orange with the melt thrown along it. The line
  always lies along the swing: pass `cut` when the blow knows it, or `swingWay` (`src/fx/trail.js`) reads it off the blade. Blades meeting (`clashFlash`) are a white point in a
  soft glow with thin flares, a second flicker and a fall of hot metal. Dragged through a wall or the floor, a blade leaves a
  glowing groove (`src/fx/saber-marks.js`). No rings, no wide sprays, and any screen flash is faint and tight. The flare is at full
  size on its first frame, because the hit's freeze holds there. Numbers: `src/data/saber-hits.js`. Film it:
  `tools/shots/saber-hits.mjs`. Area powers (repulse rings, slams, explosions) may still fill space; contact may not.
- **A saber cuts where the blade went.** A killing cut parts the body along the plane the blade moved in, at the spot it met
  (`src/enemies/scars.js` picks the parts, `src/enemies/slice.js` cuts the meshes; numbers: `src/data/cuts.js`). A new blade blow calls
  `severLimbs` with what it knows of the blade, and never holds the body up: it falls on the blow. Test: `smoke:true-cuts`.
- **Colour carries meaning.** Blade colour for saber and Force effects (`stance().blade`), green for healing and
  Judgement, gold for parries and ripostes, orange for explosives, blue-white for the jetpack and disruptor.

## Building blocks (`src/fx/ink.js`)

| Call | Use |
|---|---|
| `inkSprite(opts)` | One pooled sprite: `shape` disc / star / ring / puff, size over life, velocity, fade, colour ramp, flat (`normal`) or camera-facing |
| `sparks(pos, color, n, speed, opts)` | Streak sparks (pooled particles) |
| `muzzleFlash(pos, dir, color, size)` | Two-frame star + barrel spike |
| `saberCut(pos, cut, dir, color, power, { kill, metal, wear, took })` | A lightsaber through a body, along the way its tip was going. `wear`: what it wears, which sets the sparks and the glowing edge (`HIT.cut.wear`); `took`: the plates held |
| `clashFlash` / `clashSparks` / `embers` | Blocks, parries, deflects; extra spit off the blades; drops of melt that fall and bounce |
| `hitSpark` / `boltImpact` | Everything else that lands, and bolts: small, at the contact point |
| `groundRing(pos, color, r, dur, op)` | Flat shock front along the floor |
| `puff(pos, color, size, life, vel, opts)` | A billow of fire / smoke / dust (pass `ramp` for fire) |
| `explosion(pos, radius, big)` | Rockets, missile, detonator, whistling birds |
| `dustRing`, `motes`, `thrust`, `jetIgnite` | Landings, healing, jetpack exhaust and ignition |
| `barrierMaterial` / `bindBarrier` | A force field's shell (the throne's). The Force Barrier has none: grit hanging in the air, ripples off the palm and the stopped bolts themselves (`src/fx/ward-fx.js`) |

Air and dust (`src/fx/billows.js`, `src/fx/airflow.js`), each kind one draw call however much of it there is:

| Call | Use |
|---|---|
| `dustRoll(at, opts)` / `billow(pos, vel, opts)` | A cloud rolling out along the floor; one billow of it. In the colour of the ground it came off (`floorSoil`, set as a world is built), lit by that world's sun and sky and dim in whatever shadow it is raised in, fading out into the floor (`floorUnder`) |
| `lightDust(at, { color, k, r, life })` | A light inside the cloud for a moment |
| `airRound(at, dir, opts)` / `airLine(a, b, c, d, opts)` | Wind that splits round a body and closes behind it; one streak along a curve |
| `trailHands(k, color)` | Trails off the hero's palms, for as long as it is called each frame |
| `scuff(at, dx, dz, S)` / `dragFx(K, dt, at, vx, vz, S)` (`src/fx/dash-fx.js`) | Dust thrown one way off one spot; something slid along the floor, a puff for every so many metres |
| `pressAir(at, { r, life, push })` | The picture bent by a front of pressed air. Follows the CAMERA style's `leap`, and off for reduced motion |

`spawnHitSpark`, `spawnParryFlash`, `spawnGroundShock` and `spawnPushWave` in `src/fx/vfx.js` keep their old
signatures and now draw with the kit, so the boss, enemies and hazards pick up the new look for free.

## Performance rules

- Nothing allocates per effect: sprites (260) and particles (420) are fixed pools that recycle the oldest. All the particles are one
  draw call. Contact effects thin out with distance and share a cap on sparks per frame (`HIT.lod`).
- Never add a `PointLight` at runtime (it recompiles every lit material). Use `flashLight()` from `src/fx/lights.js`,
  or keep one light in the scene and fade it (see the saber throw).
- Emit continuous effects (flamethrower, jetpack) by time, not per frame, so cost doesn't scale with frame rate.
- Effects never touch damage, hitboxes or timings; those stay in the ability code.
