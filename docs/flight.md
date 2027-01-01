# Flying your own ship

From the helm of any hero's ship (`FLY THE SHIP`) you take the stick. The hub stands still behind it, and the space round
the world the ship is at is drawn in its place. Leaving (`G`) puts you back in the cabin as you left it.

| File | What it holds |
| --- | --- |
| `src/data/flight.js` | every number: the flight model, each hero's hull, the camera, the jump, each world's look from space |
| `src/flight/model.js` | the flight model, a plain function of a ship and what the pilot asks. Taken from Kiru Gate, with its numbers |
| `src/data/dogfight.js` | every number of a fight in space: the enemy's ships, the waves, their pilots, each hero's guns |
| `src/flight/fight.js`, `fight-foes.js`, `fight-fx.js` | the fight, the enemy's pilots, the shots and the fire |
| `src/flight/flight.js` | the phases, the jump, the camera, what stops her, the frame |
| `src/flight/space.js` | the scene: stars, dust, tunnel, ship, and the place round a world (`buildPlace`) |
| `src/game/ship-trips.js`, `src/data/ship-trips.js` | the ship in the story: when she is flown, and who says what on the way |
| `src/flight/ground.js` | taking off and landing: the world under her, the pad, the dust, the cloud |
| `src/flight/worlds.js` | the planets and the nebula, baked once on the graphics card into pictures |
| `src/flight/keys.js`, `pad.js` | mouse and keys, and a controller |
| `src/ui/flight-hud.js`, `styles/flight.css` | the crosshair, the course, the one line that says what the next key does |
| `src/ui/fight-hud.js`, `styles/dogfight.css` | what a fight adds to the crosshair: shield, hull, heat, the lead mark, who is where |
| `src/audio/flight.js`, `dogfight.js` | the drive, the wind-up, the jump; the guns and the hits |

## How it goes

![Leaving Orvane](flight/takeoff.jpg)

She takes off first (`lift`, then `rise`), about eleven seconds, `F` to skip. `lift` is a scene of its own: the world's own sky,
ground and horizon from `data/worlds.js`, with her on a pad in the middle. `STANDS` in `data/flight.js` says which layout a
world is seen by and which way she leaves; `LIFT` has every time and height. The cut to `rise` is hidden in the cloud:
there the world lies straight below the place you fly in (`buildPlace(…, under)`), and its air thins out to the stars.
Both are built and drawn once under the dark before it starts, so nothing hitches on the way up. Left at the helm in space
she is still there next time; walk off the ship, or land, and she takes off again. A place with no ground (the Halcyon,
deep space) starts in space.

`fly`, `spool`, `tunnel`, `out`, and back to `fly` (`PHASES`). `M` opens the same galaxy map as on board
(`ui/galaxy-ui.js`, `ctx.flying`), and the course is the same one (`game/ship-nav.js`). A course is a direction
(`wayTo`, worked out from the map): it must be held within `JUMP.aim` degrees for `JUMP.hold` seconds with no world in the
way, then `F` jumps. The next world is built under the flash. Near a world `F` opens the helm's page for landing, and
launching from there is the helm's ordinary launch. The quick jump at the helm (`ui/hyperspace.js`) is still there.

## Landing, and a trip

![Coming down on Mustafar](flight/landing.jpg)

`land` is the take-off's own clear way flown backwards (`stepLanding` in `ground.js`, `LAND` in the data), with her nose the other
way round: a world that takes off well lands well, and needs nothing more. In a trip `down` comes before it, from open space into
the cloud. At the stick on your own, launching something from the page to land sets her down first (`landHer`).

![Where to, after Jakku](flight/where-to.jpg)

A **trip** (`flyTrip`) is a flight the story asks for. `game/ship-trips.js` decides them and `data/ship-trips.js` has the words:
`leaveBy` as a mission ends (she climbs away from that world, and you say where to: home, or straight to the next one), `flyIn`
home, which opens in hyperspace with the hub already built behind it, `setOff` from the marked spot at home to the next mission's
world, and `hopBy` for the one stretch before there is a home, Jedha to the refuge, where nothing is asked. The first way home isn't
asked about either. (From Jedha to Exegol you walk through the gate: no ship.) The first time out (`sw_flew_<hero>`) the ship is given to you and `F` skips only the take-off, so you fly
the jump; after that one press goes straight to the landing and one more ends that. Flying it all yourself is always open. The
jump lasts as long as what is said in it. Before Act II's pick there is no telling where to, so she only leaves. A party doesn't
fly: it goes straight on. Another hero's story gets this with an entry in `SHIP_TRIPS` (and one in `data/way-home.js`), and every
mission it goes to needs its world to list it (`GALAXY` `missions`).

## A fight

![A fight over Jedha](flight/dogfight.jpg)

`DOGFIGHT` at the helm starts her in space (no take-off) with an Imperial patrol on its way: three waves (`PATROL`), the last
with a leader. `beginFight`, `stepFight` and `dropFight` are all `flight.js` knows of it, inside its own `fly` phase. The fight
has a small table of its own (`NEXT` in `fight.js`): `wait` to `on`, and from there `wait` again, `won` or `lost`. While
`fightOn()` there is no map, no landing and no jump. Shot down, `F` tries again from the same wave; nothing is lost or saved.

What makes it playable is Kiru Gate's, so change it with a reason:

- **Ships have weight** (`FLY.weight`, and `nose`, `roll`, `spool`, `retro`, `side` on each hull): a big swing has to build and be
  stopped, a small correction is answered at once. The limit is the weight, the quick small correction is what keeps aiming easy.
- **Hands off the throttle she keeps pace** with the enemy ahead (`FLY.match`), and with it held she closes in without overrunning
  (`FLY.close`). With a rock in her way she slides out round it (`slipPast`).
- **The enemy can be followed** (`fight-foes.js`): only a few press the attack at once, none brushes past, and one with you on its
  tail runs weaving at about your speed. A new manoeuvre sets `des`, where it wants to go, never its heading.
- **Shots go to the lead mark** once it is within `AIM.cone` of the crosshair.

Difficulty's `hp` and `dmg` apply. `tools/shots/dogfight.mjs` flies it with a person's delay and says how each fight went: a
change should leave all three heroes at about a minute, and a slower hand (`LAG=0.45`) able to win.

## Rules

- `main.js` runs `updateFlight` instead of the hub's whole frame, so flying costs less than walking. Anything that must
  keep going meanwhile (co-op, music, sound) is called in that branch.
- `keys.js` is imported right behind `engine/rebind.js`: its listeners come before the fight's and keep what they take. It
  may import nothing heavier than `state.js`.
- Everything solid is a ball in `P.solids`. Nothing hurts the ship out of a fight: she is pushed off and slides past. In one,
  a hard knock costs shield and hull (`fightCrash`).
- A new world on the map needs an entry in `FROM_SPACE` (without one it looks like deep space) and one in `STANDS` (without
  one there is no take-off). `GAME.flight.clear()` in the console, while she stands there, says how near she passes to
  anything for each way out: pick the clearest.
- In co-op only the host flies. The guests stay in the cabin, and hear where the ship is through `shareNav`.
- Nothing you read lies over your own ship. The display keeps to the sides and the top of the crosshair, the keys to the corner, and
  the camera never lets the crosshair dip into her (`VIEW.dip`). Anything that follows a place out there (an enemy's mark, the
  course) asks `overShip()` and turns into an arrow while she is in front of it. `smoke:flight-clear` measures it.
- Reduced motion takes out the shake and most of the stretch, and halves the flash.

## Tests

`npm run smoke:flight` (`HEROES=`, `SHOTS=dir`), `npm run smoke:ship-trips` (`ONLY=first,later,free`), `npm run smoke:dogfight` (`HEROES=`),
`npm run smoke:flight-clear` (`HEROES=`, `SIZES=`) and `npm run smoke:coop-flight`. They run the clock by hand with
`GAME.flight.run(seconds, picture)`.
