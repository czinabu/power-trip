# Flying your own ship

From the helm of any hero's ship (`FLY THE SHIP`) you take the stick. The hub stands still behind it, and the space round
the world the ship is at is drawn in its place. Leaving (`G`) puts you back in the cabin as you left it.

| File | What it holds |
| --- | --- |
| `src/data/flight.js` | every number: the flight model, each hero's hull, the camera, the jump, each world's look from space |
| `src/flight/model.js` | the flight model, a plain function of a ship and what the pilot asks. Taken from Kiru Gate, with its numbers |
| `src/flight/flight.js` | the phases, the jump, the camera, what stops her, the frame |
| `src/flight/space.js` | the scene: stars, dust, tunnel, ship, and the place round a world (`buildPlace`) |
| `src/flight/ground.js` | taking off: the world under her, the pad, the dust, the cloud |
| `src/flight/worlds.js` | the planets and the nebula, baked once on the graphics card into pictures |
| `src/flight/keys.js`, `pad.js` | mouse and keys, and a controller |
| `src/ui/flight-hud.js`, `styles/flight.css` | the crosshair, the course, the one line that says what the next key does |
| `src/audio/flight.js` | the drive, the wind-up, the jump |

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

## Rules

- `main.js` runs `updateFlight` instead of the hub's whole frame, so flying costs less than walking. Anything that must
  keep going meanwhile (co-op, music, sound) is called in that branch.
- `keys.js` is imported right behind `engine/rebind.js`: its listeners come before the fight's and keep what they take. It
  may import nothing heavier than `state.js`.
- Everything solid is a ball in `P.solids`. Nothing hurts the ship: she is pushed off and slides past.
- A new world on the map needs an entry in `FROM_SPACE` (without one it looks like deep space) and one in `STANDS` (without
  one there is no take-off). `GAME.flight.clear()` in the console, while she stands there, says how near she passes to
  anything for each way out: pick the clearest.
- In co-op only the host flies. The guests stay in the cabin, and hear where the ship is through `shareNav`.
- Reduced motion takes out the shake and most of the stretch, and halves the flash.

## Tests

`npm run smoke:flight` (`HEROES=`, `SHOTS=dir`) and `npm run smoke:coop-flight`. They run the clock by hand with
`GAME.flight.run(seconds, picture)`.
