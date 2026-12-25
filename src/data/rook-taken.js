// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOSS, AS DATA: how VX-7 gets Rook out of the covert with you right behind it (the Mandalorian's story, chapter
// `refuge`, the end of data/missions.js covert). game/snatch.js plays it and game/twists/tells.js is the duel before it,
// where he helps you from up on the blast wall, and that is how the droid finds him. No cutscene in any of it: but
// for the second and a half when it has him, the hero is yours from the first knock to the bucket. Edit the words and the numbers freely.
//
// THE SHAPE OF IT  The grab, in the breath after the duel. A chase in two legs: to the tunnels, which are shut to it, then
// over your head to its ship. The line: you get one on him, and hold. Then it is cut, and there is his bucket.
//
// Places are the covert's yard as it stands once built (80 m across), in metres: +z is toward the hangar. Seconds
// everywhere else. `say` lines: t is when, counted from the start of that part.

export const VX = 'VX-7', MAGISTRATE = 'THE IRON MAGISTRATE', ARMORER = 'THE ARMORER', ROOK = 'ROOK', YOU = 'YOU';

export const TAKEN = {
  // up on the blast wall with his legs over the yard side; the crate he gets up there by; where he comes running from
  seat: { at: [16.6, 6.36, Math.PI], y: 2.4, up: [[16, 10.2, 1.1]], from: [9, 24, Math.PI] },
  wall: [18.1, 6.72, 2.4],   // where it lands beside him

  /* BEFORE IT: he helps (game/twists/tells.js). up: he has climbed up there with his bucket on · after: once the first one has
     gone past you, and the second */
  tells: {
    up: [ { who: ROOK, say: 'It SPINS before it jumps! I can SEE it from up here!' }, { who: YOU, say: 'Rook. You\'re supposed to be on that ship.' } ],
    after: [ [ { who: ROOK, say: 'It WORKED! Did you see? It WORKED!' }, { who: VX, rival: true, say: 'Audio contact. Elevated.' }, { who: YOU, say: 'Rook. Get down from there.' } ],
             [ { who: VX, rival: true, say: 'Three beats. Not random. Triangulating.' }, { who: YOU, say: 'Get DOWN!' } ] ],
  },

  /* THE GRAB. look: its head comes round · jump, fly: it goes · land → grab, over: he is on its shoulder · see, shot: and you
     see it happen (in the wall's own frame: +z out over the yard, +x to the right of somebody looking at it from there) */
  grab: { look: 0.12, jump: 0.5, fly: 0.85, h: 4.6, grab: 1.5, over: 0.42, see: 0.95, shot: { from: [2.5, 0.05, 3.5], to: [-0.2, 1.1, 0], fov: 45, push: 0.08 },
    say: [ { t: 0.1, who: VX, rival: true, say: 'Located.' }, { t: 1.95, who: ROOK, say: 'PUT ME DOWN!' } ] },

  /* THE RUN. Each leg: the leaps it takes [x, z, how long, how high], what it leaves where it stood, and when it goes on.
     near: a hero this close and it is off again · rest: at least this long there · wait: and never longer than this */
  legs: [
    { hops: [[-3, 10.4, 1.0, 5.2], [-24.4, 16.6, 1.0, 5.2]], crouch: 0.34, touch: 0.12, near: 9, rest: 2.1, wait: 5.2, face: 1.9,
      shells: [{ t: 1.5, at: [-3, 10.4], r: 3.2, fuse: 1.15 }, { t: 3.2, at: [-19.5, 13.6], r: 3, fuse: 1.1 }],
      say: [ { t: 0.5, who: VX, rival: true, say: 'Foundling acquired. Count complete.' },
             { t: 2.3, who: ARMORER, say: 'The tunnels are shut to it.' },
             { t: 4.0, who: VX, rival: true, say: 'Rerouting.' } ] },
    { hops: [[0, 20.2, 1.2, 6.8]], crouch: 0.34, near: 12, rest: 1.0, wait: 6, face: 0,
      shells: [{ t: 0.45, at: [-23.6, 16.2], r: 3.2, fuse: 1.0 }, { t: 0.9, at: [-15.5, 15], r: 2.8, fuse: 0.95, gun: true }, { t: 1.5, at: [-10, 16.6], r: 2.8, fuse: 0.95, gun: true }, { t: 2.1, at: [-5, 15.4], r: 2.8, fuse: 0.95, gun: true }],
      say: [ { t: 0.35, who: ROOK, say: 'I\'M UP HERE! GRAB MY HANDS!' } ] },
  ],
  shell: { dmg: 16, from: 1.1 },
  door: { at: [-27.45, 17.33], shut: 2.1 },   // the tunnel door comes down in front of it (t in the first leg)
  // what he shouts the first time you are near enough to hear it, on each leg
  near: [ [ { who: ROOK, say: 'THIS ONE! HIT THIS ONE!' } ], [ { who: ROOK, say: 'It\'s getting on the ship! It\'s getting ON THE SHIP!' } ] ],
  noShot: { floater: 'ROOK IS IN THE WAY', line: { who: YOU, say: 'I can\'t shoot it. It\'s got him in front of it.' } },

  /* ITS SHIP: when it starts its run in (t in the first leg), how long that takes, where it sets down */
  ship: { at: [0, 0.2, 29.1], call: 2.7, come: 3.7, path: [[-34, 46, -46], [-16, 25, -10], [-2, 13, 20]] },
  ramp: { climb: 1.15, k: 1.15, reach: 15, auto: 2.8, leave: 9 },   // s it takes to back up the ramp · how far out along it it stands · m a line carries · s before you throw it anyway · s before it goes with nobody there

  /* THE LINE. It ends when it ends (`cut`), however hard you pull. What your hands decide is how near he gets: pull is
     0..1, a clean press is worth `good`, and it bleeds away at `bleed` a second */
  line: { throw: 0.3, cut: 11.7, start: 0.32, good: 0.15, clean: 0.22, slip: 0.06, bleed: 0.085, max: 0.94,
    high: [3.3, 1.0], out: [0.75, 2.5],   // the ship's height, and how far down the ramp he's dragged, with no pull and with all of it (m)
    bucket: 5.0,   // it falls off him as he looks up
    holo: 7.6, raise: 11.0,
    say: [ { t: 0.05, who: YOU, say: 'Rook! Catch!' },
           { t: 1.8, who: ROOK, say: 'I\'ve got it! I\'ve got your line!' },
           { t: 4.3, who: YOU, say: 'Don\'t let go.' },
           { t: 6.0, who: ROOK, say: 'I won\'t! I WON\'T!' },
           { t: 7.8, who: MAGISTRATE, rival: true, say: 'You never learned to let go of anything.' },
           { t: 10.7, who: MAGISTRATE, rival: true, say: 'Cut it.' } ] },

  /* GONE. cut, face: when the lens leaves the staff for him, and him for you · shut: the ramp, from when to when · free: you
     have your feet back · knocks: three from inside the hull, each time further off [when, how loud] */
  gone: { fall: 0.6, back: 3.6, cut: 0.3, face: 2.45, free: 3.7, shut: [1.0, 2.25], knocks: [[2.85, 0.95], [4.9, 0.5], [6.9, 0.2]], end: 8.2, title: 'IT HAS ROOK',
    say: [ { t: 0.3, who: ROOK, say: 'You come and get me! You COME AND GET ME!' } ] },

  /* WHAT HE LEFT. lift: into your hand, from when to when · tap: you knock on it, three times · up: you get up again (as
     soon as you take a step, too) · belt: and it goes on your belt · hold: and that is the objective */
  bucket: { rest: [1.9, 17.6, 0.7], mark: 1.6, lift: [0.45, 0.95], tap: 2.3, up: 3.9, belt: [4.0, 4.55], hold: 4.7, title: 'HIS BUCKET', status: 'IT CAME OFF WHEN HE LOOKED UP' },
  hud: { title: 'GET ROOK BACK', grab: 'IT HEARD HIM', run: 'IT HAS HIM', ramp: 'GET A LINE ON HIM', line: 'HOLD ON' },
};
