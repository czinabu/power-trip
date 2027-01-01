// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW EACH CHAPTER'S OPENING IS STAGED (game/cutscene.js playOpening), per story, by chapter id. Edit freely.
//
// A chapter's opening plays its scene (the chapter's `talk`) on the field, with the people talking standing there
// (data/cast.js), then its `opening` lines, then the GOAL: the camera looks out over the field and the one line that
// says what you are there to do comes up. Per chapter:
//   goal   that line (short: what to do, not why; the scene has just said why)
//   holo   speakers who are somewhere else: they stand in as a flickering blue hologram (a call, a transmission)
//   off    speakers heard only over comms: no figure at all (the hero listens; the line carries a comms mark)
//   far    heard on the field itself, across it, with no figure of the scene's own (Vael in his chains): no comms mark
//   on     the story's voice in person (by default the voice is in the hero's ear unless the talk has them there)
//   stay   false: nobody stays on the field after this opening (by default whoever data/cast.js marks `stays` and was
//          there in person hangs back behind the hero for walk-up lines: game/onset.js)
//   where  replaces the talk's own place line under the scene (null: none). The talk's `where` was written for the card;
//          a scene staged on the chapter's own ground drops a "where" that would contradict it
//   oneshot  true: the scene never cuts (God of War style): the lens drifts off the play camera to whoever speaks and
//          settles back onto it, with no letterbox (game/cutscene.js oneLens). Set on the openings that are a talk face
//          to face, on the ground the fight is on, with nobody walking on from across the field. Left off: the trials
//          (the one you talk to is the one you fight next), a rival's entrance or a chase (they want their cuts), a talk
//          held aboard a ship or over comms (a wide look at a new place reads better), and hologram calls. It is for a few
//          words between the hero and the cast: a longer talk (over ONE.talk seconds), or one with squadmates standing
//          round it, cuts between the faces instead, so nobody listens to one still picture for half a minute
//   ship   the chapter starts on the way in: the hero's own ship goes by, the lens gives chase down onto the field, and the
//          wide look comes as it pulls away (game/ship-shots.js). { alt: how high the chase starts (m), side: the side it
//          is first seen from (1 or -1), v: its speed (m/s),
//          turn: which way it comes in, off the way the hero faces (radians: tools/shots/ship-path.mjs finds a way in
//          that misses the rocks and towers), chase: false for a field ringed by cliffs }. Under the open sky only, and not with oneshot
//   giant  something huge that stands too far off to look up at past the hero (a place finds the nearer ones by itself:
//          game/cutscene.js firstLook): the lens for the title, { from, low, at, fov } in the map's own metres: where it
//          stands, and what it looks at first and last
//   empty  the Mandalorian's guns are put away for the talk, and back in hand as the lens cuts to the field (Rook is in it:
//          nobody holds a gun on a child)
//   film   the opening has pictures of its own, every lens placed by hand (bindFilm: game/film-throne.js). Nobody is stood
//          round the hero for it: it is for a chapter whose people are already on its field
// Anyone in the lines not listed stands there in person, if data/cast.js has a figure for them.

// the ice front's walkers, from the snow beside the wrecked speeder out in front of the trench
const ICE_WALKERS = { from: [-36, 0.6, -12], low: [-4, 6, -182], at: [-4, 32, -182], fov: 38 };

// the voice of the Jedi's last act: General Kast, or whoever has the comms if you killed her (data/campaign-jedi.js JEDI_VOICE_LATE)
const LATE = ['GENERAL KAST', 'COMMANDER SEXTON', 'HINGE'];
export const STAGE = {
  jedi: {
    'last-lesson': { goal: 'Training blades, first to yield. Beat Ilsa.', on: ['MASTER VAEL'] },
    siege: { goal: 'Hold the temple steps. Keep the Empire off the doors.', where: 'THE TEMPLE STEPS, BEFORE DAWN', oneshot: true },
    archive: { goal: 'Get the archivists out, then reach the Ledger\'s vault.', off: ['MASTER VAEL'] },
    refuge: { goal: 'Hold the ramp until the last transport is loaded.', off: ['MASTER VAEL'] },
    'trial-first': { goal: 'Trial: break the Wall\'s guard and beat Tarn Odo.', off: ['MASTER VAEL'] },
    'open-door': { goal: 'Hold the dyke until the ships are away.', off: ['GENERAL KAST'] },
    'after-you': { goal: 'Search the landing. Find the transport, and whoever has the children.', off: ['MASTER VAEL'] },
    lothal: { ship: { alt: 96, side: 1, chase: false }, goal: 'Walk RX-4 to the gate and open the pens.', off: ['MASTER VAEL'] },
    'trial-acrobat': { goal: 'Trial: ground Sera Quill and beat her.', off: ['MASTER VAEL'] },
    hoth: { goal: 'Hold the trenches until the transports clear the shield.', off: ['MASTER VAEL'], oneshot: true, giant: ICE_WALKERS },
    'trial-knight': { goal: 'Trial: parry General Kast and beat her.', off: ['MASTER VAEL'] },
    jakku: { ship: { alt: 48, over: 30, turn: 0.26, side: -1 }, goal: 'Pull the nav cores from the wrecks before the salvage crews burn them.', off: ['MASTER VAEL'] },
    mustafar: { goal: 'Break the academy and get its children out.', on: ['MASTER VAEL'], oneshot: true },
    chase: { goal: 'Run Ilsa down before she reaches her ship.', off: LATE },
    return: { goal: 'Break the three seals and open the Sith gate.', where: 'JEDHA, THE TEMPLE\'S GREAT HALL AT NIGHT', oneshot: true },
    spearhead: { goal: 'Break the line before the Citadel door, and take the gate.', on: LATE, oneshot: true },
    chains: { goal: 'Break the chains and get the children out.', far: ['MASTER VAEL'], oneshot: true },
    exegol: { goal: 'Fight through his guard to the throne. End Darth Vexis.', on: LATE, oneshot: true },
  },
  mando: {
    finding: { ship: { alt: 96, turn: 0.13, side: 1, chase: false }, goal: 'Get to the wreck. Find out if anyone lived.', off: ['THE ARMORER'], where: 'THE SALT FLATS OF ORVANE' },
    'finding-day': { goal: 'Walk Rook to the wreck where you found him.', oneshot: true, empty: true },
    siege: { ship: { alt: 60, over: 30, v: 26, turn: 0.52, side: -1 }, goal: 'It is an ambush. Fight your way to the landing pad.', holo: ['ROOK'], where: 'SALT HOLLOW, ORVANE' },
    archive: { goal: 'Clear the upper yard so the clan can reach the hangar.', where: 'THE CANYON, AT DUSK' },
    refuge: { goal: 'Hold the ramp, kill the jammers, then deal with the droid.', oneshot: true },
    'trial-first': { goal: 'Answer Kael Varr\'s challenge. Put him on the ground.' },
    lothal: { ship: { alt: 42, side: 1 }, goal: 'Open the three locks, free the prisoners, and take the warden.', holo: ['THE ARMORER'], where: 'THE GALLOWS, IN THE STORM' },
    'trial-acrobat': { goal: 'Keep Skye on the ground, and beat her.' },
    hoth: { ship: { alt: 92, over: 62, side: -1 }, goal: 'Hold the gate, light the signal cairns, and get the foundlings out.', holo: ['THE ARMORER'], where: 'THE HOLDFAST ON THANE' },
    'trial-knight': { goal: 'Beskar to beskar. Beat Brakka.' },
    jakku: { ship: { alt: 48, over: 30, turn: 0.26, side: 1 }, goal: 'Pull the nav cores from the old wrecks.', holo: ['OSSIK VANE', 'SKYE'] },
    mustafar: { ship: { alt: 96, side: -1, chase: false }, goal: 'Break the meltworks. If Rook is here, bring him out.', holo: ['THE ARMORER'], where: 'THE MELTWORKS, CALDUS' },
    chase: { goal: 'Run VX-7 down before it lifts off.', holo: ['THE IRON MAGISTRATE', 'SKYE'] },
    spearhead: { ship: { alt: 74, over: 30, v: 26, turn: 0.79, side: 1 }, goal: 'Take the iron road and break the citadel gate.', where: 'THE IRON ROAD, DUREN' },
    exegol: { goal: 'Through the Iron Guard, then through the Magistrate.', film: 'throne' },
  },
  trooper: {
    order: { goal: 'Get General Kast to the ship. Hold off the company.' },
    siege: { goal: 'Hold the yard. Keep the purge troopers off the freighter.', oneshot: true },
    archive: { goal: 'Breach all three rooms and bring Brisk home.', oneshot: true },
    refuge: { goal: 'Get the Halcyon\'s power back up and pull the chip files.', where: 'THE HALCYON, ADRIFT' },
    'trial-first': { goal: 'Take every post as one squad.', oneshot: true },
    lothal: { ship: { alt: 48, over: 32, v: 25, side: 1 }, goal: 'Reach the archive and get the batch file before the sea does.', where: 'TIPOCA CITY\'S LOWER LEVELS' },
    'trial-acrobat': { goal: 'Run the Marshal\'s old course and beat his time.', off: ['THE CAPTAIN'] },
    hoth: { goal: 'Hold the forward trench beside Kast\'s clones.', oneshot: true, giant: ICE_WALKERS },
    'trial-knight': { goal: 'Trial: beat General Kast.' },
    jakku: { goal: 'Find out what the foundry makes, and shut it down.', off: ['THE CAPTAIN'] },
    mustafar: { goal: 'Take the gate, hold it, and reach his command post.', off: ['THE CAPTAIN'] },
    spearhead: { oneshot: true },
  },
  // ACT IV (data/campaign-gate.js)
  gate: {
    'gate-warship': { goal: 'Get aboard, kill the guns, and find out what it carried.', film: 'warship' },
  },
};
