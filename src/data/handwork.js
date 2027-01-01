// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HANDWORK: what a hero does with their hands at a spot (a console, a door, a cable, a jammed ramp) instead of standing
// in it (game/handwork.js). Standing there still gets it done, slowly; working it well gets it done fast.
//
//   beat   a needle sweeps a bar, and F as it crosses the mark jumps the work ahead. A miss lets it slip a little.
//          A foe right on top of you takes your hands off it: F is your own power again until you clear them
//   call   one press when everything is ready (the charge you backed away from, the breach the squad is waiting on)
//   hold   F held down for as long as it takes, and what you are doing moves with it (a helmet lifted off somebody's head)
//   pull   F at the top of something that moves by itself (a walker's foot coming up): the needle is that, not a sweep
// Everything here is in seconds of the job's own `time`, so a mission's numbers mean what they always did.
// Edit the numbers freely.

export const HAND = {
  idle: 0.5,           // the pace of just standing on it (what used to be all there was: 1)
  sweep: 1.25,         // s for the needle to cross the bar
  good: 0.16, perfect: 0.055,        // how far from the mark's middle still counts, in shares of the bar
  give: 0.75, givePerfect: 1.2,      // s of work a press is worth
  slip: 0.5,           // s of work a miss loses
  rest: 0.35,          // s after a press before the needle starts again
  hold: 1.4, back: 0.5,     // s a hold takes, and s it takes to run all the way back when it is let go
  crowd: 2.6,          // m: a foe this near takes your hands off it
  ask: 0.4,            // s between two presses the host takes from one partner (co-op)
};
// a hero's own words for the work, by what it is
export const HAND_WORDS = {
  slice: { jedi: 'TEAR', mando: 'SPLICE', trooper: 'SLICE' },
  door: { jedi: 'CUT', mando: 'PLANT', trooper: 'SET' },
  cable: { jedi: 'HOOK THE CABLE', mando: 'HOOK THE CABLE', trooper: 'HOOK THE CABLE' },
  heave: { jedi: 'HEAVE', mando: 'HEAVE', trooper: 'HEAVE' },   // (the walker's cable, as its foot comes up: CABLE)
  cinch: { jedi: 'PULL IT TIGHT', mando: 'PULL IT TIGHT', trooper: 'PULL IT TIGHT' },
  fuelfeed: { jedi: 'OPEN THE FEED', mando: 'OPEN THE FEED', trooper: 'OPEN THE FEED' },   // (her engines: data/jakku-quests.js)
  charge: { jedi: 'SET THE CHARGE', mando: 'SET THE CHARGE', trooper: 'SET THE CHARGE' },
  fix: { jedi: 'FREE IT', mando: 'FIX IT', trooper: 'FIX IT' },
  rmshutter: { jedi: 'LIFT THE SHUTTER', mando: 'LIFT THE SHUTTER', trooper: 'LIFT THE SHUTTER' }, rmcut: { jedi: 'CUT ALONG THE CHALK', mando: 'CUT ALONG THE CHALK', trooper: 'CUT ALONG THE CHALK' }, rmwheel: { jedi: 'WIND IT OPEN', mando: 'WIND IT OPEN', trooper: 'WIND IT OPEN' },   // (her ship: game/remainder.js)
  up: { jedi: 'GET HIM UP', mando: 'GET HIM UP', trooper: 'GET HIM UP' },
  lift: { jedi: 'LIFT WITH THEM', mando: 'TAKE THE WEIGHT', trooper: 'TAKE THE WEIGHT' },
  promise: { jedi: 'SHAKE ON IT', mando: 'SHAKE ON IT', trooper: 'SHAKE ON IT' },   // (meeting Tavi: data/tavi-meet.js, data/quiet.js)
  takehand: { jedi: 'GIVE TAVI YOUR HAND', mando: 'GIVE THEM YOUR HAND', trooper: 'GIVE THEM YOUR HAND' },
  ongrate: { jedi: 'PUT YOUR HAND ON THE GRATE', mando: 'PUT YOUR HAND ON THE GRATE', trooper: 'PUT YOUR HAND ON THE GRATE' },
  giveblade: { jedi: 'GIVE TAVI THE BLADE', mando: 'GIVE IT', trooper: 'GIVE IT' },   // (Tavi: data/tavi-scenes.js, data/tavi-lessons.js)
  goon: { jedi: 'TELL TAVI TO GO ON', mando: 'GO ON', trooper: 'GO ON' },   // (the door on Thane, and what Tavi builds after it: data/tavi-home.js)
  switchon: { jedi: 'SWITCH IT ON', mando: 'SWITCH IT ON', trooper: 'SWITCH IT ON' },
  braidit: { jedi: 'TIE THE BRAID', mando: 'TIE IT', trooper: 'TIE IT' },
  lightit: { jedi: 'TELL TAVI TO LIGHT IT', mando: 'LIGHT IT', trooper: 'LIGHT IT' },
  crossit: { jedi: 'CROSS BLADES', mando: 'CROSS BLADES', trooper: 'CROSS BLADES' },
  cutbraid: { jedi: 'CUT THE BRAID', mando: 'CUT IT', trooper: 'CUT IT' },
  liftstone: { jedi: 'RAISE IT', mando: 'HEAVE IT UP', trooper: 'HEAVE IT UP' },   // (Vael's trials, and the knighting after them: data/knighting.js)
  standup: { jedi: 'RISE', mando: 'RISE', trooper: 'RISE' },
  liftwith: { jedi: 'LIFT IT TOGETHER', mando: 'LIFT IT TOGETHER', trooper: 'LIFT IT TOGETHER' },
  call: { jedi: 'BREACH', mando: 'BLOW IT', trooper: 'CALL THE BREACH' },
  pry: { jedi: 'CUT THE HINGE', mando: 'PRY IT OPEN', trooper: 'PRY IT OPEN' },   // (the day you found Rook: data/missions-finding.js)
  notch: { jedi: 'CUT HIS LINE', mando: 'CUT HIS LINE', trooper: 'CUT HIS LINE' },
  knock: { jedi: 'KNOCK ON IT', mando: 'KNOCK ON IT', trooper: 'KNOCK ON IT' },
  line: { jedi: 'REACH FOR HIM', mando: 'THROW YOUR LINE', trooper: 'THROW A LINE' },   // (the day it took him: data/rook-taken.js)
  raise: { jedi: 'RAISE IT', mando: 'RAISE IT', trooper: 'RAISE IT' },   // (under the ice on Hoth: game/heavy-door.js, and the battle over it: game/twists/crossing.js)
  post: { jedi: 'LEAVE TAVI HERE', mando: 'LEAVE RIN HERE', trooper: 'LEAVE YOUR SECOND HERE' },
  rise: { jedi: 'GET UP', mando: 'GET UP', trooper: 'GET UP' },   // (beaten to your knees on the White Field: game/rise.js)
  hold: { jedi: 'PULL', mando: 'PULL', trooper: 'PULL' },
  bucket: { jedi: 'PICK IT UP', mando: 'PICK IT UP', trooper: 'PICK IT UP' },
  lightlamp: { jedi: 'LIGHT THE LAMP' }, markwall: { jedi: 'MARK THE WALL' }, gosleep: { jedi: 'GO TO SLEEP' }, coverlamp: { jedi: 'COVER THE LAMP' }, lookout: { jedi: 'LOOK OUTSIDE' }, tellname: { jedi: 'TELL HIM' },   // (Six: data/the-lamp.js)
  raisestone: { jedi: 'RAISE THE STONE' },   // (Six: data/ash-road.js)
  tuckin: { jedi: 'COVER TOMA' }, helpup: { jedi: 'GIVE HER YOUR HAND' }, sitby: { jedi: 'SIT DOWN' },   // (Six: data/seven.js)
  openbook: { jedi: 'OPEN THE BOOK' },   // (Six: data/other-door.js)
  look: { jedi: 'LOOK', mando: 'LOOK', trooper: 'LOOK' },   // (what he left behind him, from here on: data/trail.js)
  listen: { jedi: 'LISTEN', mando: 'LISTEN', trooper: 'LISTEN' },
  tapback: { jedi: 'KNOCK BACK', mando: 'KNOCK BACK', trooper: 'KNOCK BACK' },
  memory: { jedi: 'TAKE ITS MEMORY', mando: 'TAKE ITS MEMORY', trooper: 'TAKE ITS MEMORY' },
  knockgate: { jedi: 'KNOCK', mando: 'KNOCK', trooper: 'KNOCK' },
  kneel: { jedi: 'KNEEL', mando: 'KNEEL', trooper: 'KNEEL' },   // (the day you bring him home: data/homecoming.js)
  helmoff: { jedi: 'LIFT IT OFF', mando: 'LIFT IT OFF', trooper: 'LIFT IT OFF' },
  page: { jedi: 'TURN THE PAGE', mando: 'TURN THE PAGE', trooper: 'TURN THE PAGE' },   // (the Jedi's story, by its own hands: data/pages.js, data/last-ship.js, data/dock.js, data/dawn.js)
  front: { jedi: 'BACK TO THE FIRST PAGE', mando: 'BACK TO THE FIRST PAGE', trooper: 'BACK TO THE FIRST PAGE' },
  holdup: { jedi: 'HOLD THE DOOR', mando: 'HOLD THE DOOR', trooper: 'HOLD THE DOOR' },
  letgo: { jedi: 'LET GO', mando: 'LET GO', trooper: 'LET GO' },
  hers: { jedi: 'GIVE IT BACK TO HER', mando: 'GIVE IT BACK TO HER', trooper: 'GIVE IT BACK TO HER' },   // (Ilsa's practice blade, and her run with it)
  class: { jedi: 'TAKE THE CLASS', mando: 'TAKE THE CLASS', trooper: 'TAKE THE CLASS' },
  one: { jedi: 'ONE', mando: 'ONE', trooper: 'ONE' },
  two: { jedi: 'TWO', mando: 'TWO', trooper: 'TWO' },
  three: { jedi: 'THREE', mando: 'THREE', trooper: 'THREE' },
  draw: { jedi: 'DRAW YOUR BLADE', mando: 'DRAW YOUR BLADE', trooper: 'DRAW YOUR BLADE' },   // (the Doorkeepers: data/after-you.js)
  lower: { jedi: 'LOWER THE BLADE', mando: 'LOWER THE BLADE', trooper: 'LOWER THE BLADE' },
  standby: { jedi: 'STAND NEXT TO HER' }, outblade: { jedi: 'HOLD IT OUT' }, askwait: { jedi: 'HOLD UP YOUR HAND' },   // (The Open Door, for Six: data/door-six.js)
  walkon: { jedi: 'KEEP WALKING', mando: 'KEEP WALKING', trooper: 'KEEP WALKING' },   // (Wick, and the tone: data/open-door.js)
  takerifle: { jedi: 'TAKE THE RIFLE', mando: 'TAKE THE RIFLE', trooper: 'TAKE THE RIFLE' },
  thecall: { jedi: 'GIVE THE CALL', mando: 'GIVE THE CALL', trooper: 'GIVE THE CALL' },
  holdhand: { jedi: 'HOLD OUT A HAND' },   // (CROSSED OUT: data/quiet-ship.js)
  hername: { jedi: 'CALL HER NAME', mando: 'CALL HER NAME', trooper: 'CALL HER NAME' },   // (the names in the Ledger: data/roll-call.js)
  hisname: { jedi: 'CALL HIS NAME', mando: 'CALL HIS NAME', trooper: 'CALL HIS NAME' },
  shoulder: { jedi: 'HAND ON HIS SHOULDER', mando: 'HAND ON HIS SHOULDER', trooper: 'HAND ON HIS SHOULDER' },   // (the trooper's story, by its own hands: data/midnight.js, data/ramp.js, data/lift-door.js, data/docks.js)
  takefront: { jedi: 'TAKE THE FRONT', mando: 'TAKE THE FRONT', trooper: 'TAKE THE FRONT' },
  turnround: { jedi: 'TURN ROUND', mando: 'TURN ROUND', trooper: 'TURN ROUND' },
  standwith: { jedi: 'STAND WITH HER', mando: 'STAND WITH HER', trooper: 'STAND WITH HER' },
  holdon: { jedi: 'HOLD ON', mando: 'HOLD ON', trooper: 'HOLD ON' },
  hishand: { jedi: 'TAKE HIS HAND', mando: 'TAKE HIS HAND', trooper: 'TAKE HIS HAND' },
  herarm: { jedi: 'HOLD HER ARM', mando: 'HOLD HER ARM', trooper: 'HOLD HER ARM' },   // (Sera and the Commander: data/quiet.js)
  oldcrate: { jedi: 'OPEN THE CRATE', mando: 'OPEN THE CRATE', trooper: 'OPEN THE CRATE' },   // (their old armour, on Jakku: data/battalion-grows.js)
  report: { jedi: 'REPORT TO THE CAPTAIN', mando: 'REPORT TO THE CAPTAIN', trooper: 'REPORT TO THE CAPTAIN' },
  cutloose: { jedi: 'CUT HIM LOOSE', mando: 'CUT HIM LOOSE', trooper: 'CUT HIM LOOSE' },
  gohand: { jedi: 'GO', mando: 'GO', trooper: 'GO' },   // (at the lift door: data/lift-door.js)
  frontdoor: { jedi: 'TAKE THE FRONT', mando: 'TAKE THE FRONT', trooper: 'TAKE THE FRONT' },   // (a year later: data/docks.js)
  kit: { jedi: 'TAKE THE KIT', mando: 'TAKE THE KIT', trooper: 'TAKE THE KIT' },   // (the end of The Hunt: data/corps.js)
  place: { jedi: 'TAKE THE PLACE', mando: 'TAKE THE PLACE', trooper: 'TAKE THE PLACE' },
  strapon: { jedi: 'STRAP IT ON', mando: 'STRAP IT ON', trooper: 'STRAP IT ON' },
  takehelm: { jedi: 'PUT IT ON', mando: 'PUT IT ON', trooper: 'PUT IT ON' },
  theword: { jedi: 'GIVE THE WORD', mando: 'GIVE THE WORD', trooper: 'GIVE THE WORD' },
  helmon: { jedi: 'PUT IT ON HIM', mando: 'PUT IT ON HIM', trooper: 'PUT IT ON HIM' },
  takebowl: { jedi: 'TAKE THE BOWL', mando: 'TAKE THE BOWL', trooper: 'TAKE THE BOWL' },   // (the quiet scenes: data/quiet.js)
  eat: { jedi: 'EAT', mando: 'EAT', trooper: 'EAT' },
  knockhull: { jedi: 'KNOCK ON THE HULL', mando: 'KNOCK ON THE HULL', trooper: 'KNOCK ON THE HULL' },
  tobelt: { jedi: 'TIE IT TO YOUR BELT', mando: 'TIE IT TO YOUR BELT', trooper: 'TIE IT TO YOUR BELT' },
  hiscup: { jedi: 'DRINK HIS TEA', mando: 'DRINK HIS TEA', trooper: 'DRINK HIS TEA' },
  writename: { jedi: 'WRITE HIS NAME', mando: 'WRITE HIS NAME', trooper: 'WRITE HIS NAME' },
  sitdown: { jedi: 'SIT DOWN', mando: 'SIT DOWN', trooper: 'SIT DOWN' },
  openbar: { jedi: 'OPEN IT FOR HIM', mando: 'OPEN IT FOR HIM', trooper: 'OPEN IT FOR HIM' },
  barrel: { jedi: 'LOCK THE BARREL', mando: 'LOCK THE BARREL', trooper: 'LOCK THE BARREL' },
  raiselake: { jedi: 'RAISE THE WATER', mando: 'HAUL ON THE RING', trooper: 'HAUL ON THE RING' },   // (the valley's drowned library: data/zone-tython.js)
  liftslab: { jedi: 'LIFT THE SLAB', mando: 'HEAVE IT OVER', trooper: 'HEAVE IT OVER' },
  gapreach: { jedi: 'REACH IN WITH THE FORCE', mando: 'RUN YOUR LINE IN', trooper: 'DIG IT OUT' },
  gapsend: { jedi: 'LET TAVI TRY', mando: 'LET RIN TRY', trooper: 'DIG IT OUT' },
  setlens: { jedi: 'SET THE LENSES', mando: 'SET THE LENSES', trooper: 'SET THE LENSES' },
  lenstop: { jedi: 'CALL IT DOWN', mando: 'PUT A LINE ON IT', trooper: 'SHAKE IT LOOSE' },
  strongbox: { jedi: 'OPEN THE STRONGBOX', mando: 'OPEN THE STRONGBOX', trooper: 'OPEN THE STRONGBOX' },   // (Khel Dar: data/kheldar-quests.js)
  sealit: { jedi: 'PRESS HER SEAL ON IT', mando: 'PRESS HER SEAL ON IT', trooper: 'PRESS HER SEAL ON IT' },
  logbook: { jedi: 'WRITE HER NAME IN IT', mando: 'WRITE HER NAME IN IT', trooper: 'WRITE HER NAME IN IT' },
  slipin: { jedi: 'SLIP IT IN', mando: 'SLIP IT IN', trooper: 'SLIP IT IN' },
  cagepin: { jedi: 'PULL THE PIN', mando: 'PULL THE PIN', trooper: 'PULL THE PIN' },   // (Thane: data/thane-quests.js)
  bigpin: { jedi: 'PULL THE BIG PIN', mando: 'PULL THE BIG PIN', trooper: 'PULL THE BIG PIN' },
  bowls: { jedi: 'TAKE THE BOWLS', mando: 'TAKE THE BOWLS', trooper: 'TAKE THE BOWLS' },   // (Tessaril: data/tessaril-quests.js)
  wardenstamp: { jedi: 'TAKE THE STAMP', mando: 'TAKE THE STAMP', trooper: 'TAKE THE STAMP' },
  pinorder: { jedi: 'PIN UP THE ORDER', mando: 'PIN UP THE ORDER', trooper: 'PIN UP THE ORDER' },
  cellbar: { jedi: 'TAKE THE BAR OFF', mando: 'TAKE THE BAR OFF', trooper: 'TAKE THE BAR OFF' },
  shiftbell: { jedi: 'RING THE SHIFT BELL', mando: 'RING THE SHIFT BELL', trooper: 'RING THE SHIFT BELL' },
  longbar: { jedi: 'PULL THE LONG BAR', mando: 'PULL THE LONG BAR', trooper: 'PULL THE LONG BAR' },
  leaveblade: { jedi: 'LEAVE YOUR BLADE' }, fillbowl: { jedi: 'FILL THE BOWL' }, setbowl: { jedi: 'SET IT DOWN' }, sitwithus: { jedi: 'SIT WITH THEM' }, openshutter: { jedi: 'OPEN THE SHUTTERS' },   // (the Quiet House: data/quiet-house.js)
  lowerblade: { jedi: 'LOWER YOUR BLADE' }, pushwith: { jedi: 'PUSH WITH THEM' },   // (the Keeper: data/keeper.js)
  takethree: { jedi: 'TAKE THEM WITH YOU' }, hidethree: { jedi: 'HIDE THEM HERE' }, takecups: { jedi: 'TAKE THE CUPS' }, takeshoes: { jedi: 'TAKE THE SHOES' }, hushthem: { jedi: 'GET THEM BACK IN' }, hermask: { jedi: 'PUT ON HER MASK' }, bynames: { jedi: 'CALL THEIR NAMES' }, throughbars: { jedi: 'SPEAK THROUGH THE BARS' }, weakenlock: { jedi: 'WEAKEN THE LOCK' }, holdcrane: { jedi: 'HOLD IT UP' }, fillcup: { jedi: 'FILL A CUP' }, givecup: { jedi: 'GIVE IT TO HIM' }, sitwith: { jedi: 'SIT DOWN' }, forcedoor: { jedi: 'OPEN THE DOOR' }, lookwall: { jedi: 'LOOK AT THE WALL' }, countmarks: { jedi: 'COUNT THEM' },   // (the Empire's Count: data/empires-count.js)
  drawmarks: { jedi: 'DRAW THEM' },   // (Twenty-Seven Nights: data/twenty-seven.js)
  lookchains: { jedi: 'LOOK AT THEM' }, lookfloor: { jedi: 'LOOK' }, wakethem: { jedi: 'WAKE THEM' }, pulloff: { jedi: 'PULL THEM OFF IT' }, leaveopen: { jedi: 'OPEN THE DOOR' },   // (The Empty Chair: data/empty-chair.js)
  saynow: { jedi: 'NOW' }, tearplate: { jedi: 'TEAR UP A PLATE' }, bladeout: { jedi: 'PUT YOUR BLADE OUT' },   // (The Middle of the Road: data/middle-road.js)
  sinkstone: { jedi: 'SINK THE STONE' }, pullship: { jedi: 'PULL' }, holdstill: { jedi: 'HOLD STILL' },   // (The Black Ships: data/black-ships.js)
  stonehelp: { jedi: 'LIFT SOME OF IT' }, nodnow: { jedi: 'NOD' }, nomarks: { jedi: 'STOP RUA' },   // (Whoever Stays: data/whoever-stays.js)
  callblade: { jedi: 'CALL YOUR BLADE' }, knockhouse: { jedi: 'KNOCK' }, teargate: { jedi: 'TEAR IT OPEN' },
  bonehorn: { jedi: 'SOUND THE HORN', mando: 'SOUND THE HORN', trooper: 'SOUND THE HORN' },
  muster: { jedi: 'SOUND THE MUSTER', mando: 'SOUND THE MUSTER', trooper: 'SOUND THE MUSTER' },   // (Kesh: data/kesh-quests.js)
  burnspire: { jedi: 'CUT THROUGH THE RELAY', mando: 'BURN OUT THE RELAY', trooper: 'BURN OUT THE RELAY' },
  herhand: { jedi: 'TAKE HER HAND', mando: 'TAKE HER HAND', trooper: 'TAKE HER HAND' },
  hollow: { jedi: 'REACH INTO ITS HAND', mando: 'REACH INTO ITS HAND', trooper: 'REACH INTO ITS HAND' },   // (the empty cradle: data/warship.js)
  hersaber: { jedi: 'TAKE HER LIGHTSABER', mando: 'TAKE HER LIGHTSABER', trooper: 'TAKE HER LIGHTSABER' },   // (Kast, before the last stair: data/quiet.js)
};

/* DOORS (a breach objective): each hero opens one their own way, by whoever worked it last
   cut     THE JEDI cuts it: no charge, no fuse. The last cut and a shove, and it falls in on them at once
   plant   THE MANDO plants it quickly, backs off `clear` m and blows it by hand: they reel for `stun` times as long
   stack   THE ARC TROOPER stacks the squad and calls it: the more of them on the door, the longer the room reels
   wait: s before a charge nobody calls goes off by itself */
export const DOOR = {
  jedi: { kind: 'cut', time: 1.15, stun: 1 },
  mando: { kind: 'plant', time: 0.85, stun: 1.5, clear: 4.5 },
  trooper: { kind: 'stack', time: 0.9, stun: 1.1, perMate: 0.12, clear: 0 },
  wait: 6, fuse: 0.35,
};
export const DOOR_WORDS = {
  cut: { hud: 'CUT THROUGH THE DOOR', line: 'THE DOOR FALLS IN' },
  plant: { hud: 'PLANT THE CHARGE', back: 'BACK OFF FROM THE DOOR', call: 'BLOW IT', line: 'CHARGE SET · GET BACK AND BLOW IT' },
  stack: { hud: 'SET THE CHARGE', back: 'STACKED UP', call: 'CALL THE BREACH', line: 'STACKED UP · CALL IT' },
};

/* POSTS (a capture objective): beating the foes on it takes it. A foe beaten within `reach` times the post's radius is
   worth `kill` of the whole; holding it clear only ticks at `hold`. */
export const POST = { kill: 0.17, reach: 1.5, hold: 0.4, squad: 0.6 };   // (squad: × that with only squadmates on it, for a post whose mission gives no `squadRate`)

/* THE WALKER'S CABLE (game/walker-cable.js): hook it at the tow point, run it round the leg, and HEAVE on it as the foot
   comes up (the needle is the foot's own step: the mark is the top of it). Wound on, one long pull makes it bite. Then the
   SAME CABLE goes on to the next leg: run it round that one and every leg already caught, and they are dragged together.
   loop: how far round (radians) a loop about two or three legs takes · lead: m the cable pays out from the last leg caught
   on the way to the next · grab: how near the next leg you have to come with it · room: m a loop is run out from the feet
   in it · draw: the share of the way to each other's middle that caught feet are dragged, drawn: how much of that is done
   by the time the loop is wound on (the last pull does the rest) ·
   hook: the share of the work done by hand at the point · turn: how far round (radians) running alone takes it ·
   heave: what a good heave winds on (radians; a clean one is worth HAND.givePerfect / HAND.give times that), slip: what a
   bad one loses · stagger: what the walker keeps of its pace after a heave (good, clean) · air: running it from off the
   ground (a jump, a jetpack) winds this much faster · force: a Jedi's heave, with the Force in it · mate: each man of the
   trooper's squad within `reach` m of the leg adds this to his, up to `mates` · cinch: s F is held for the last pull,
   alone: s after which it bites by itself · taut: m out past the ring where it starts to drag, slack: where it goes if you
   stay out there for `grace` s · keep: the share of the work a dropped cable keeps · ring: m, the way round one leg, shown on the ground */
export const CABLE = { hook: 0.22, turn: 9.4, loop: 6.6, lead: 26, grab: 4.2, room: 3.6, draw: 0.36, drawn: 0.65, heave: 1.7, slip: 0.6, stagger: [0.5, 0.2], air: 1.4, force: 1.35, mate: 0.15, reach: 14, mates: 3,
                       cinch: 0.7, alone: 4, taut: 3.9, slack: 6.4, grace: 0.7, keep: 0.35, ring: 4.6, r: 0.06, color: 0xffd27a, hot: 0xff6a4a };
export const CABLE_WORDS = { run: 'RUN IT ROUND THE LEG', heave: 'HEAVE AS THE FOOT COMES UP', cinch: 'PULL IT TIGHT', taut: 'TOO FAR · THE CABLE IS SLIPPING',
                             drop: 'THE CABLE SLIPS', hooked: 'HOOKED · RUN IT ROUND THE LEG',
                             carry: 'CARRY IT TO THE NEXT LEG', loop: 'RUN IT ROUND THE LEGS', tied: 'NOW RUN IT ROUND THEM ALL', lost: 'THE CABLE RUNS OUT' };

/* TROUBLE: partway through a hold something goes wrong away from the spot, and it has to be put right. A hold with its own
   twist or a named foe on the way has trouble enough and gets none. at: the share of the hold · from: s a hold has to be
   · line: the same for a hold that walks people out (a shorter clock) · dist: how far off it is · time: s of work · slow: the hold's pace until it's fixed · squad: the pace of a squad sent to
   it alone (H) */
export const TROUBLE = { at: 0.42, from: 35, line: 24, dist: [13, 19], time: 3.6, r: 2.2, slow: 0.3, squad: 0.55, color: 0xffa040 };
export const TROUBLE_WORDS = {
  ramp: { name: 'THE RAMP IS JAMMED', task: 'Get to the release and free it. Nobody boards until you do.', hud: 'FREE THE RAMP RELEASE', done: 'THE RAMP IS CLEAR' },
  relay: { name: 'THE RELAY IS DOWN', task: 'Get to it and bring it back. The hold barely moves without it.', hud: 'BRING THE RELAY BACK UP', done: 'THE RELAY IS BACK' },
};
