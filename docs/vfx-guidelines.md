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
- **Shapes over particles.** Stars for impacts and muzzle flashes, rings for shock fronts, lumpy shaded puffs for
  fire, smoke and dust. Small debris uses `sparks()`, pooled particles stretched along their velocity.
- **Effects leave their source.** Force powers come out of the palm: the free (left) hand with the saber drawn, both
  hands with it holstered (`src/fx/palms.js`: `castHands`, `palmPoints`, `castFrom`, which waits for the arm to get out
  before reading the palm). The Mando's flamethrower, wrist rocket and birds leave his left gauntlet (`gauntletPoint`),
  blaster bolts the barrel of the gun that fired them. A co-op partner's powers use their puppet's palms.
- **The Force grows to look at, too.** Each Force Level makes a power a bigger sight: wider rings and more light all the way,
  then torn-up stones, a low wall of air, a split floor and, at the top, a storm in the wall. The levels and amounts are in
  `src/data/force-grand.js`, the drawing in `src/fx/force-grand.js` (`grandPush`, `grandPull`, `grandBlast`...), called with
  the caster's `lookLevel()`; co-op sends it along. Level 1 is the plain effect, a new power gets its own `grand…` call, and
  a master's way keeps its own extra on top. Looks only. Test: `smoke:force-grand`. Film: `LV=10 tools/shots/force-film.mjs`.
- **Contact stays small.** Blade hits, parries, deflects, blocks and clashes are a small hot flash and a few short sparks
  right on the contact point (`hitSpark`, `clashFlash`, `clashSparks`): no wide rings, no big sprays, and any screen
  flash is faint and tight. Area powers (repulse rings, slams, explosions) may still fill space; contact may not.
- **Colour carries meaning.** Blade colour for saber and Force effects (`stance().blade`), green for healing and
  Judgement, gold for parries and ripostes, orange for explosives, blue-white for the jetpack and disruptor.

## Building blocks (`src/fx/ink.js`)

| Call | Use |
|---|---|
| `inkSprite(opts)` | One pooled sprite: `shape` disc / star / ring / puff, size over life, velocity, fade, colour ramp, flat (`normal`) or camera-facing |
| `sparks(pos, color, n, speed, opts)` | Streak sparks (pooled particles) |
| `muzzleFlash(pos, dir, color, size)` | Two-frame star + barrel spike |
| `hitSpark` / `boltImpact` / `clashFlash` / `clashSparks` | Blade hits, bolt hits, parries and deflects: small, at the contact point |
| `groundRing(pos, color, r, dur, op)` | Flat shock front along the floor |
| `puff(pos, color, size, life, vel, opts)` | A billow of fire / smoke / dust (pass `ramp` for fire) |
| `explosion(pos, radius, big)` | Rockets, missile, detonator, whistling birds |
| `dustRing`, `motes`, `thrust`, `jetIgnite` | Landings, healing, jetpack exhaust and ignition |
| `barrierMaterial` / `bindBarrier` | A force field's shell (the throne's). The Force Barrier has none: grit hanging in the air, ripples off the palm and the stopped bolts themselves (`src/fx/ward-fx.js`) |

`spawnHitSpark`, `spawnParryFlash`, `spawnGroundShock` and `spawnPushWave` in `src/fx/vfx.js` keep their old
signatures and now draw with the kit, so the boss, enemies and hazards pick up the new look for free.

## Performance rules

- Nothing allocates per effect: sprites (260) and particles (420) are fixed pools that recycle the oldest.
- Never add a `PointLight` at runtime (it recompiles every lit material). Use `flashLight()` from `src/fx/lights.js`,
  or keep one light in the scene and fade it (see the saber throw).
- Emit continuous effects (flamethrower, jetpack) by time, not per frame, so cost doesn't scale with frame rate.
- Effects never touch damage, hitboxes or timings; those stay in the ability code.
