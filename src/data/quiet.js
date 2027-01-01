// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE QUIET SCENE AN ACT, for each of the three stories, and two more in the Jedi's second (played by game/quiet.js, its props by game/quiet-sets.js): a chapter's last
// fight is over, the screen goes dark, and it comes up on two people and something small to do with your hands. Nobody to fight,
// about a minute, and then the road on. Edit freely.
//
// THE IDEA. The loud chapters say what everybody is fighting for; these are what it is. So nobody in them explains anything they
// could be doing instead: she hands you a bowl, he keeps cleaning a clean rifle, a child knocks on a wall. Each one plants or
// pays something: the second cup (data/dawn.js), the knocking (data/campaign-mando.js), the bucket (data/homecoming.js), the
// class (data/dawn.js), the three beds (data/lift-door.js).
//
//   (`gate`: ACT IV's, whoever is playing it. data/warship.js says what it answers)
//   [story][chapter]   it comes at the close of that chapter, before what the chapter hands you and the upgrade page
//     where    the two lines in the corner as it comes up
//     place    'field': the chapter's own map, built again and empty · 'ship': that hero's ship, on its way somewhere · 'map': another
//              mission's map (`map`: its id, or a level's number)
//     leaves   what it leaves in the story, as a choice's answer is left: { id: key } (game/choices.js). Gone past or not
//     at       [x, z, yaw] of its frame on that map: +z out of it toward the lens, +x to the right of whoever is looking
//     dim      false: the light stays as it is (a place that is dark enough already) · under: it has the sky and the light of this mission's night
//     with     who is there ({ by: a choice, … } if that depends) · them: [x, z, yaw] in the frame, high: m up what they sit on (0: on their feet)
//     sit      the same for you: m up what you sit on
//     set      which of game/quiet-sets.js lays it out, and does what a beat's `act` asks
//     beats    game/beats.js. `ask` is F, by the names in data/handwork.js HAND_WORDS
// Nobody answers a prompt for you to get on with it: after a while it does itself. HOLD F goes past the rest.

const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', TARN = 'TARN ODO', PELL = 'PELL', ARM = 'THE ARMORER', NELL = 'NELL', BRAKKA = 'BRAKKA',
  BRISK = 'BRISK', VANT = 'SGT. VANT', KAST = 'GENERAL KAST', TAVI = 'TAVI', SERA = 'SERA QUILL', SEX = 'COMMANDER SEXTON';
const line = (who) => (say, o) => ({ who, say, ...o });
const you = line('YOU'), vael = line(VAEL), ilsa = line(ILSA), tarn = line(TARN), pell = line(PELL), arm = line(ARM), nell = line(NELL), brakka = line(BRAKKA),
  brisk = line(BRISK), vant = line(VANT), kast = line(KAST), tavi = line(TAVI), sera = line(SERA), sexton = line(SEX), child = line('A CHILD');

export const QUIET_CFG = { sun: 0.45, fill: 0.62, out: 0.9, black: 1.7, up: 1.3, away: 1.0, gap: 0.5, lost: 6, wait: 24 };   // sun, fill: how much of its own light a place keeps · s: the dark coming down · under it · coming up · going down again · between two lines · a guest without a word from the host · ...and before the host has said anything at all

/* two people sat either side of something low: they are at the left, you are at the right. eye: how high theirs are, mine: how
   high yours are */
const ACROSS = ({ eye = 1.45, mine = 1.45, x = 0.95, mid = 0.55 } = {}) => ({
  wide: { from: [0.5, 1.5, 4.3], to: [0, 0.95, 0], fov: 42, push: 0.06 },
  them: { from: [0.62, mine + 0.1, 1.25], to: [-x, eye - 0.04, 0.02], fov: 34, push: 0.05 },
  you: { from: [-0.62, eye + 0.1, 1.25], to: [x, mine - 0.04, 0.02], fov: 34, push: 0.05 },
  hands: { from: [0.1, 1.55, 1.35], to: [0.02, mid, 0.05], fov: 38, push: 0.08 },
  two: { from: [-0.2, 1.2, 2.7], to: [0, 1.05, 0], fov: 46, push: 0.05 },
  out: { from: [1.5, 2.3, 5.6], to: [0, 0.8, 0], fov: 44, push: -0.12 },
});
const PARTY = [[-2.7, null, 1.2], [2.7, null, 1.3], [0.2, null, -2.4]];

// the child from the refuge's ramp (data/tavi-meet.js), at the other end of a pipe. Two rooms, 9 m apart in the frame, and nobody is
// ever in the other's: you at the grate in Sera's old cell, Tavi at the one it comes out of. who: who brought you to it, out of the
// picture (Sera; or, with her dead, one of the children she was in there with)
const PIPE = (who, W) => ({
  where: ['TESSARIL, SERA\'S OLD CELL', 'BEFORE THE SHIP LEAVES'], place: 'field', at: [0, 1, 0],
  with: TAVI, them: [-9, -0.3, 0.45], high: 0.3, sit: 0.36, you: [0.5, null, -0.3, -0.45], set: 'pipe',   // (backs to the wall, the grate between each of them and the lens's middle)
  shots: {
    wide: { from: [-0.9, 1.45, 3.3], to: [0.25, 1.0, -0.3], fov: 42, push: 0.07 },
    you: { from: [-0.35, 1.3, 1.35], to: [0.42, 1.28, -0.25], fov: 34, push: 0.05 },
    grate: { from: [-0.5, 1.2, 1.05], to: [0.1, 1.0, -0.5], fov: 38, push: 0.07 },
    far: { from: [-8.0, 1.45, 3.2], to: [-8.85, 0.85, -0.3], fov: 42, push: 0.06 },
    them: { from: [-8.25, 1.1, 1.2], to: [-8.95, 1.0, -0.25], fov: 34, push: 0.05 },
    hers: { from: [-8.1, 1.15, 0.85], to: [-8.7, 0.95, -0.5], fov: 38, push: 0.06 },
    out: { from: [-7.9, 1.7, 3.3], to: [-8.95, 0.8, -0.3], fov: 46, push: -0.1 } },
  beats: [
    { shot: 'wide', ...who(W[0], { from: 'here' }) },
    { shot: 'grate', act: 'hark', ...tavi('Hello? What are you called?', { gap: 0.9 }) },
    { shot: 'you', ...you('...Tavi?', { gap: 0.7 }) },
    { shot: 'far', act: 'heard', ...tavi('You don\'t sound like a guard.') },
    { shot: 'you', ...you('You were on the ship. I put you on it myself.') },
    { shot: 'them', ...tavi('They stopped it. They wanted one of us, and everybody was crying.') },
    { shot: 'them', ...tavi('So I said it was me.', { gap: 1.0 }) },
    { shot: 'you', ...you('That was not your job.') },
    { shot: 'them', ...tavi('It was somebody\'s.', { gap: 0.9 }) },
    { shot: 'wide', ...who(W[1], { from: 'here', gap: 0.8 }) },
    { shot: 'grate', ask: 'ongrate', hold: true, time: 1.6 },
    { shot: 'you', ...you('I have to go. I will come back for you.') },
    { shot: 'hers', act: 'hand', ...tavi('You said that last time.', { gap: 0.6 }) },
    { shot: 'you', ...you('And here I am.') },
    { shot: 'them', ...tavi('I still haven\'t thought of a name for you.', { gap: 0.6 }) },
    { shot: 'you', ...you('Keep thinking.', { gap: 0.8 }) },
    { shot: 'out', act: 'rest', for: 2.8 },
  ],
});

// before the last stair: Kast, humming, with her lightsaber in her hand; or whoever has her place, who has carried it since Hoth
const HUMS = ['What tune?', 'How long have I been doing that?', 'He does not have to. It only ever sounds like me, being sensible.', 'So take this. And do not give it back because I ask you nicely.', 'When I stop having such good ideas.'];
const HERS = ['What tune?', 'How long have I been doing that?', 'No. It only ever sounds like an order. A sensible one.', 'This was General Kast\'s. Take it. And do not give it back because I ask you nicely.', 'When I stop liking the orders.'];
const HUMMING = (who, them, W) => ({
    where: ['JEDHA, THE TEMPLE STEPS', 'BEFORE THE LAST STAIR'], place: 'map', map: 0, under: 'gate-wake', at: [0, 20.5, 0], leaves: { kast: 'held' },
    with: who, them: [-0.56, 0, 1.2], high: 0, sit: 0, you: [0.56, null, 0, -1.2], set: 'hers',
    shots: {
      wide: { from: [1.1, 1.0, 4.9], to: [0, 2.5, 0], fov: 48, push: 0.06 },
      them: { from: [0.95, 2.1, 1.45], to: [-0.57, 2.12, 0.02], fov: 34, push: 0.05 },
      you: { from: [-0.9, 2.16, 1.45], to: [0.6, 2.14, 0.02], fov: 34, push: 0.05 },
      hands: { from: [0.25, 2.12, 1.75], to: [0, 1.8, 0], fov: 38, push: 0.06 },
      out: { from: [1.3, 0.9, 5.6], to: [0, 2.8, 0], fov: 50, push: -0.1 } },
    beats: [
      { shot: 'wide', act: 'hum', for: 3.4 },
      { shot: 'you', ...you('What is that tune?') },
      { shot: 'them', ...them(W[0], { gap: 1.2 }) },
      { shot: 'them', ...them(W[1], { gap: 0.8 }) },
      { shot: 'you', ...you('Has he said anything to you?') },
      { shot: 'them', ...them(W[2], { gap: 0.8 }) },
      { shot: 'hands', act: 'offer', for: 1.6 },
      { shot: 'them', ...them(W[3]) },
      { shot: 'hands', ask: 'hersaber' },
      { shot: 'hands', act: 'taken', for: 2.4 },
      { shot: 'you', ...you('When, then?') },
      { shot: 'them', ...them(W[4], { gap: 0.8 }) },
      { shot: 'out', act: 'again', for: 3.4 },
    ],
});

// the steps, on the night before Exegol, without Ilsa: whoever is left to sit down beside you (Tarn; Sera if he is dead too; then General Kast;
// and with all of them dead, whoever commands the Doorkeepers)
const CLONES = ['The men want to know where you are, General. I told them you were thinking.', 'She counted them?', 'So how many is it?', 'Then move over. My knees are twice as old as yours.', 'That one is broken.'];
const COUNTING = (who, them, W) => ({
    where: ['THE TEMPLE STEPS, JEDHA', 'AN HOUR BEFORE THE GATE'], place: 'field', dim: false, at: [0, 10, 0],
    with: who, them: [-1.7, 1.7, 2.3], high: 0, sit: 0.36, you: [0.6, null, 0, -0.35], stand: true, set: 'steps',
    shots: {
      wide: { from: [2.4, 1.3, 4.6], to: [0, 1.1, 0.4], fov: 42, push: 0.06 },
      them: { from: [1.1, 1.5, 0.5], to: [-1.7, 2.0, 1.7], fov: 36, push: 0.05 },
      up: { from: [-0.5, 1.7, 1.9], to: [0.6, 1.95, 0], fov: 36, push: 0.04 },
      you: { from: [-0.5, 1.45, 1.8], to: [0.6, 1.3, 0], fov: 34, push: 0.05 },
      near: { from: [0.6, 1.5, 1.9], to: [-0.6, 1.36, 0], fov: 34, push: 0.05 },
      two: { from: [0, 1.35, 3.0], to: [0, 1.15, 0], fov: 40, push: 0.05 },
      out: { from: [0.3, 2.2, 6.4], to: [0, 1.3, -1], fov: 46, push: -0.12 } },
    beats: [
      { shot: 'wide', for: 1.6 },
      { shot: 'them', ...them(W[0]) },
      { shot: 'up', ...you('Ilsa said there were two hundred and twelve. Steps.') },
      { shot: 'them', ...them(W[1]) },
      { shot: 'up', ...you('The day Vael found her. She was six.', { gap: 0.8 }) },
      { shot: 'them', ...them(W[2]) },
      { shot: 'up', ...you('I keep losing my place.') },
      { shot: 'wide', act: 'join', ...them(W[3]) },
      { shot: 'up', ask: 'sitdown' },
      { shot: 'two', act: 'sat', for: 1.6 },
      { shot: 'near', ...them(W[4]) },
      { shot: 'you', ...you('Count it anyway.', { gap: 0.9 }) },
      { shot: 'two', act: 'count', ...you('One.') },
      { shot: 'two', ...them('Two.') },
      { shot: 'out', for: 2.8 },
    ],
});

export const QUIET = {
  /* ==================== THE JEDI ==================== */
  jedi: {
    // Tarn told Vael to say it. The second cup is his: dawn.js has it on the steps a year later, and Vexis is told about it in between
    'trial-first': {
      where: ['THE HIDDEN REFUGE', 'BEFORE FIRST LIGHT'], place: 'field', at: [-9, -6, 0.4],
      with: VAEL, them: [-0.84, 0, 1.25], high: 0.42, sit: 0.42, set: 'tea', shots: ACROSS({ eye: 1.4, mine: 1.4, x: 0.84 }),
      beats: [
        { shot: 'hands', act: 'pour', for: 2.6 },
        { shot: 'you', ...you('Who is the other one for?') },
        { shot: 'them', ...vael('Habit. Twenty years, and I still put out two cups.') },
        { shot: 'you', ...you('It is his. Vexis.') },
        { shot: 'them', ...vael('He took it too sweet. He was the quickest I ever taught, and the most afraid. I saw it, and I told myself it would pass.') },
        { by: 'tarn', struck: { shot: 'them', ...vael('I saw it again tonight, with Tarn on his knees.', { gap: 0.9 }) } },
        { by: 'tarn', struck: { shot: 'you', ...you('And what do you tell yourself about me?') } },
        { by: 'tarn', struck: { shot: 'them', ...vael('That it was dark, and you were tired. That is how it starts.', { gap: 1.0 }) } },
        { shot: 'you', ...you('Ilsa told me to ask you why we hide.') },
        { shot: 'them', ...vael('Because if nobody could find us, I would not lose another one.', { gap: 1.0 }) },
        { shot: 'two', ...you('You lost her at the same table.') },
        { shot: 'them', ...vael('Yes.', { gap: 1.0 }) },
        { shot: 'hands', ask: 'hiscup' },
        { shot: 'you', act: 'drink', for: 2.2 },
        { shot: 'you', ...you('It is cold.') },
        { shot: 'them', ...vael('It always is. Nobody has ever picked it up.', { gap: 0.8 }) },
        { shot: 'out', act: 'rest', for: 2.6 },
      ],
    },
    'trial-acrobat': { by: 'sera',
      spared: PIPE(sera, ['Every night, since they brought that one in. Listen.', 'Two walls between you, and their ships land within the hour. We have a pad full of children, Knight.']),
      struck: PIPE(child, ['This was the lady\'s cell. She let me listen at the grate. Listen.', 'The pilot says their ships are coming. Is the lady coming with us?']) },
    // the hilt on your belt was his General's (data/after-you.js), his General was her master, and the wreck with their armour in it
    // was his ship (data/battalion-grows.js CRATE)
    jakku: { by: 'sera',
      spared: {
        where: ['JAKKU, BY THE WRECKS', 'WHILE THE SHIP LOADS'], place: 'field', at: [0, 31, 0],
        with: SERA, them: [-0.75, 0.1, 0.55], high: 0, you: [0.06, null, -0.48, -0.12], stand: true, set: 'hilt', party: [[3.0, null, -1.4], [-2.4, null, -1.2], [-3.0, null, 0.4]],
        shots: {
          wide: { from: [0.2, 2.0, 5.3], to: [0.5, 1.35, 0], fov: 40, push: 0.06 },
          them: { from: [0.95, 2.05, 1.9], to: [-0.7, 2.08, 0.1], fov: 34, push: 0.05 },
          you: { from: [-0.05, 2.05, 1.9], to: [0.16, 2.1, -0.4], fov: 34, push: 0.05 },
          man: { from: [0.75, 2.0, 1.8], to: [1.85, 1.82, 0.1], fov: 32, push: 0.05 },
          arm: { from: [0.75, 1.95, 2.5], to: [0.05, 1.78, 0], fov: 44, push: 0.06 },
          hands: { from: [0.35, 1.95, 1.9], to: [-0.25, 1.62, 0], fov: 38, push: 0.08 },
          out: { from: [0.3, 2.5, 6.6], to: [0.5, 1.4, 0], fov: 42, push: -0.12 } },
        beats: [
          { shot: 'wide', ...sera('That was my master\'s ship. Who is the clone?') },
          { shot: 'you', ...you('Commander Sexton. He hid sixteen children from them.') },
          { shot: 'them', ...sera('That is my master\'s lightsaber on your belt.') },
          { shot: 'you', ...you('Yes.') },
          { shot: 'them', ...sera('Where did you find it?') },
          { shot: 'you', ...you('In his hand.', { gap: 0.7 }) },
          { shot: 'arm', act: 'light', for: 1.3 },
          { shot: 'man', ...sexton('He had his back to me. He was laughing at something I had said.', { gap: 0.7 }) },
          { shot: 'arm', ask: 'herarm', hold: true, time: 2.2 },
          { shot: 'them', act: 'held', ...sera('Did you have a chip?') },
          { shot: 'man', ...sexton('I had a chip. It was my hand.', { gap: 1.0 }) },
          { shot: 'arm', act: 'out', for: 1.2 },
          { shot: 'hands', act: 'offer', ...you('It should be yours.') },
          { shot: 'them', ...sera('No. You wear it, where he can see it. Every day.') },
          { shot: 'man', act: 'back', ...sexton('Yes, General.') },
          { shot: 'them', ...sera('I will fly on the same ship as you. I will not stand next to you.', { gap: 0.8 }) },
          { shot: 'out', act: 'rest', for: 2.4 },
        ],
      },
      struck: {
        // (she is dead, and he never found her: he asks. Nobody else on that field had the nerve to)
        where: ['JAKKU, BY THE WRECKS', 'WHILE THE SHIP LOADS'], place: 'field', at: [0, 31, 0],
        with: SEX, them: [-0.72, 0.15, 1.3], high: 0, you: [0.72, null, 0, -1.3], stand: true, set: 'asked', party: [[3.0, null, -1.4], [-2.4, null, -1.2], [-3.0, null, 0.4]],
        shots: {
          wide: { from: [0.2, 2.0, 5.3], to: [0, 1.35, 0], fov: 40, push: 0.06 },
          them: { from: [0.75, 2.05, 1.7], to: [-0.72, 1.84, 0.1], fov: 34, push: 0.05 },
          you: { from: [-0.7, 2.05, 1.7], to: [0.72, 2.04, 0], fov: 34, push: 0.05 },
          hands: { from: [0.1, 1.95, 1.9], to: [0, 1.5, 0.05], fov: 40, push: 0.08 },
          two: { from: [0, 1.85, 3.3], to: [0, 1.6, 0], fov: 42, push: 0.05 },
          out: { from: [0.3, 2.5, 6.6], to: [0, 1.4, 0], fov: 42, push: -0.12 } },
        beats: [
          { shot: 'wide', ...sexton('That was my General\'s ship. He had a student. Sera Quill.') },
          { shot: 'them', ...sexton('I have been looking for her for eight years, to tell her how he died. Did you ever find her, General?') },
          { shot: 'you', ...you('Yes. In a cell on Tessaril.') },
          { shot: 'them', ...sexton('Where is she now?', { gap: 0.9 }) },
          { shot: 'you', ...you('She put her lightsaber down. I killed her.', { gap: 1.2 }) },
          { shot: 'two', act: 'still', for: 1.6 },
          { shot: 'them', ...sexton('He had his back to me. He was laughing at something I had said.', { gap: 0.7 }) },
          { shot: 'them', ...sexton('I had a chip in my head. It was still my hand.', { gap: 0.9 }) },
          { shot: 'them', ...sexton('What did you have?', { gap: 1.8 }) },
          { shot: 'hands', act: 'offer', ...you('This was his. You should have it.') },
          { shot: 'them', ...sexton('No. Keep it on your belt. I want it to be the first thing you touch.') },
          { shot: 'hands', act: 'back', for: 1.3 },
          { shot: 'two', ...sexton('We will go where you go, General. I will be watching your hands.', { gap: 0.8 }) },
          { shot: 'out', act: 'rest', for: 2.4 },
        ],
      } },
    // thirty children out of the academy, and Vael isn't on the ship
    mustafar: {
      where: ['ABOARD THE DAWNREACH', 'THE SAME NIGHT'], place: 'ship', layout: 'shJedi', at: [0, 5.6, 0],
      with: PELL, them: [-0.72, 0.05, 1.3], high: 0.34, sit: 0.34, you: [0.94, null, 0, -1.2], set: 'names',
      shots: { ...ACROSS({ eye: 1.02, mine: 1.33, x: 0.8, mid: 0.6 }), them: { from: [0.55, 1.2, 1.2], to: [-0.72, 0.98, 0.05], fov: 34, push: 0.05 },
        page: { from: [0.12, 1.32, 0.62], to: [0.02, 0.56, 0.1], fov: 36, push: 0.1 } },
      beats: [
        { shot: 'wide', act: 'write', for: 1.6 },
        { shot: 'them', ...pell('They only had numbers. So I asked everybody, and I wrote it down.') },
        { shot: 'page', for: 1.6 },
        { shot: 'you', ...you('That is my star chart.') },
        { shot: 'them', ...pell('It is the back of your star chart. Thirty. You can count them.') },
        { shot: 'you', ...you('You left somebody out.', { gap: 0.8 }) },
        { shot: 'page', ask: 'writename', hold: true, time: 2.6 },
        { shot: 'page', act: 'wrote', for: 1.2 },
        { shot: 'them', ...pell('Is he one of us?') },
        { shot: 'you', ...you('He taught me to hold a door.') },
        { shot: 'them', ...pell('Then we call him too, in the morning. With everybody.') },
        { shot: 'you', ...you('And when he does not answer?') },
        { shot: 'them', ...pell('Then we know who to go and get.', { gap: 0.8 }) },
        { shot: 'out', act: 'rest', for: 2.6 },
      ],
    },
    // the gate to Exegol is open and they go through it in the morning
    return: { by: 'ilsa',
      spared: {
        where: ['THE TEMPLE STEPS, JEDHA', 'AN HOUR BEFORE THE GATE'], place: 'field', dim: false, at: [0, 10, 0],
        with: ILSA, them: [-0.6, 0, 0.35], high: 0.36, sit: 0.36, you: [1.7, null, 1.7, -2.3], stand: true, set: 'steps',
        shots: {
          wide: { from: [-2.6, 1.5, 5.0], to: [0.45, 1.1, 0.6], fov: 40, push: 0.06 },
          them: { from: [0.55, 1.45, 1.9], to: [-0.6, 1.3, 0], fov: 34, push: 0.05 },
          up: { from: [0.1, 1.3, 0.55], to: [1.66, 1.9, 1.7], fov: 36, push: 0.04 },
          you: { from: [-0.5, 1.45, 1.8], to: [0.6, 1.3, 0], fov: 34, push: 0.05 },
          two: { from: [0, 1.35, 3.0], to: [0, 1.15, 0], fov: 40, push: 0.05 },
          out: { from: [0.3, 2.2, 6.4], to: [0, 1.3, -1], fov: 46, push: -0.12 } },
        beats: [
          { shot: 'wide', for: 1.6 },
          { shot: 'them', ...ilsa('Two hundred and twelve.') },
          { shot: 'up', ...you('What is?') },
          { shot: 'them', ...ilsa('Steps. I was six. I was counting them when Vael found me, and he sat down and counted too.') },
          { shot: 'up', ask: 'sitdown' },
          { shot: 'two', act: 'sat', for: 1.6 },
          { shot: 'them', ...ilsa('The night I opened the gate, I ran down every one of them. I could not stop counting.') },
          { shot: 'you', ...you('And?') },
          { shot: 'them', ...ilsa('Two hundred and eleven. Somebody broke one.') },
          { shot: 'you', ...you('We can mend a step.') },
          { shot: 'them', ...ilsa('And if we come back? What would I even do here?') },
          { shot: 'you', ...you('Teach the early class. Somebody has to get Joss out of bed.', { gap: 0.7 }) },
          { shot: 'them', ...ilsa('...That is cruel.', { gap: 0.9 }) },
          { shot: 'two', act: 'count', ...ilsa('One.') },
          { shot: 'two', ...you('Two.') },
          { shot: 'out', for: 2.8 },
        ],
      },
      struck: { by: 'tarn',
        spared: COUNTING(TARN, tarn, ['You have been out here an hour, Knight.', 'Did she count them?', 'And how many are there?', 'Then sit, and start again. I will keep the tally.', 'That one is broken.']),
        struck: { by: 'sera',
          spared: COUNTING(SERA, sera, ['They are asking for you inside. I said I had not seen you.', 'She counted them?', 'So how many is it?', 'Then sit down. Two of us might get to the end of it.', 'That one is broken.']),
          struck: { by: 'general',
            spared: COUNTING(KAST, kast, ['My troopers are asking where you are. I told them you were thinking.', 'She counted them?', 'So how many is it?', 'Move over. I have not sat down since Hoth.', 'That one is broken.']),
            struck: { by: 'sexton', kept: COUNTING(SEX, sexton, CLONES), lost: COUNTING('HINGE', line('HINGE'), CLONES) } } },
      } },
  },

  /* ==================== THE MANDALORIAN ==================== */
  mando: {
    // the night he was taken
    'trial-first': {
      where: ['THE COVERT, ORVANE', 'THE FIRST NIGHT WITHOUT HIM'], place: 'field', at: [9.5, 9.5, -2.35],
      with: ARM, them: [-1.0, 0, 1.25], high: 0.46, sit: 0.46, set: 'bowls',
      shots: { ...ACROSS({ eye: 1.5, mine: 1.5, mid: 0.7 }), back: { from: [2.0, 1.62, -1.5], to: [0.55, 1.2, 0.1], fov: 38, push: 0.06 } },
      beats: [
        { shot: 'wide', for: 1.6 },
        { shot: 'them', act: 'offer', ...arm('Eat.') },
        { shot: 'you', ...you('I\'m not hungry.', { gap: 0.8 }) },
        { shot: 'them', ...arm('He will ask me if you ate.', { gap: 0.8 }) },
        { shot: 'hands', ask: 'takebowl' },
        { shot: 'two', act: 'take', ...arm('I will look at the fire.') },
        { shot: 'back', ask: 'eat', hold: true, time: 2.2 },
        { shot: 'back', act: 'ate', for: 1.0 },
        { shot: 'them', ...you('He hates this soup.') },
        { shot: 'them', ...arm('He hates every soup. He eats it because you do.', { gap: 1.0 }) },
        { shot: 'you', act: 'down', ...arm('Sleep an hour. I will wake you when the ship is warm.') },
        { shot: 'you', ...you('Wake me before that.', { gap: 0.6 }) },
        { shot: 'out', for: 2.6 },
      ],
    },
    // she was in the cell next to his
    mustafar: {
      where: ['ABOARD THE CINDERWAKE', 'OUT OF CALDUS'], place: 'ship', layout: 'shMando', at: [-9.6, 2.2, 1.1],
      with: NELL, them: [-0.7, 0.05, 1.15], high: 0.4, sit: 0.4, you: [0.85, null, -0.08, -1.15], set: 'hull',
      shots: { ...ACROSS({ eye: 1.05, mine: 1.42, x: 0.8, mid: 0.9 }), them: { from: [0.6, 1.25, 1.35], to: [-0.7, 1.02, 0.05], fov: 34, push: 0.05 },
        wall: { from: [-0.3, 1.75, 1.9], to: [0.35, 1.25, -0.4], fov: 42, push: 0.06 } },
      beats: [
        { shot: 'wide', for: 1.6 },
        { shot: 'them', ...nell('It\'s too quiet. In there, there was always knocking.') },
        { shot: 'you', ...you('Rook.') },
        { shot: 'them', ...nell('He did three, and then I did three. So you knew nobody had gone anywhere.') },
        { shot: 'them', ...nell('Is my father in trouble?', { gap: 0.8 }) },
        { by: 'ossik', trusted: { shot: 'you', ...you('He\'s flying behind us. He hasn\'t taken his eyes off this ship.') }, else: { shot: 'you', ...you('Yes.', { gap: 0.8 }) } },
        { shot: 'them', ...nell('He was scared.') },
        { shot: 'you', ...you('I know. So was I.', { gap: 0.8 }) },
        { shot: 'wall', ask: 'knockhull' },
        { shot: 'wall', act: 'knock', for: 2.2 },
        { shot: 'them', act: 'answer', for: 2.4 },
        { shot: 'them', ...nell('Do it till I\'m asleep.') },
        { shot: 'two', ...you('Nobody\'s going anywhere.', { gap: 0.7 }) },
        { shot: 'out', act: 'more', for: 3.0 },
      ],
    },
    // the night before Duren, and what is on his belt
    chase: {
      where: ['ABOARD THE CINDERWAKE', 'THE NIGHT BEFORE DUREN'], place: 'ship', layout: 'shMando', at: [0, 5.6, 0],
      with: BRAKKA, them: [-1.0, 0, 1.25], high: 0.5, sit: 0.5, set: 'dent', shots: ACROSS({ eye: 1.56, mine: 1.52, mid: 0.95, x: 1.0 }),
      beats: [
        { shot: 'hands', act: 'work', for: 2.6 },
        { shot: 'them', ...brakka('Leave the dent. He\'ll want it.') },
        { shot: 'you', ...you('It\'s a bucket.') },
        { shot: 'them', ...brakka('You slept in your first helmet for a year. And every morning you asked me if they were coming.') },
        { shot: 'you', ...you('Nobody came.') },
        { shot: 'them', ...brakka('I came.', { gap: 1.1 }) },
        { shot: 'you', ...you('He\'s stopped asking. What if I\'m late?') },
        { shot: 'them', ...brakka('Then be late. Then knock.', { gap: 0.9 }) },
        { shot: 'hands', ask: 'tobelt' },
        { shot: 'two', act: 'belt', for: 1.8 },
        { shot: 'them', ...brakka('Get some sleep.') },
        { shot: 'you', ...you('You first.', { gap: 0.6 }) },
        { shot: 'out', for: 2.6 },
      ],
    },
  },

  /* ==================== THE ARC TROOPER ==================== */
  trooper: {
    // they have just carried him out of a cell
    archive: {
      where: ['ABOARD THE KESTREL', 'OFF VORRAN'], place: 'ship', layout: 'shTrooper', at: [0, 5.6, 0],
      with: BRISK, them: [-0.95, 0, 1.2], high: 0.5, sit: 0.5, set: 'bar', shots: ACROSS({ eye: 1.45, mine: 1.52, mid: 0.95 }),
      beats: [
        { shot: 'wide', act: 'shake', for: 1.6 },
        { shot: 'them', ...brisk('He paid up. One ration bar, eight years late, and I cannot get it open.') },
        { shot: 'you', ...you('Your hands are shaking.') },
        { shot: 'them', ...brisk('It is cold in here.') },
        { shot: 'you', ...you('Give it here.') },
        { shot: 'hands', ask: 'openbar' },
        { shot: 'hands', act: 'open', for: 1.6 },
        { shot: 'them', ...brisk('Two hours, brother. They only had the one question. Where are the others.') },
        { shot: 'you', ...you('You didn\'t tell them.') },
        { shot: 'them', ...brisk('I told them about the foreman. All of it. One of them had to leave the room.', { gap: 0.9 }) },
        { shot: 'them', ...brisk('I nearly did. At the end. I had the first word of it in my mouth.') },
        { shot: 'you', ...you('And then the door came in.') },
        { shot: 'them', ...brisk('And then the door came in.', { gap: 0.8 }) },
        { shot: 'hands', act: 'half', ...brisk('Half. Do not tell Vant.') },
        { shot: 'out', for: 2.6 },
      ],
    },
    // the Marshal has the Captain
    mustafar: {
      where: ['ABOARD THE KESTREL', 'THREE HOURS BEHIND THE MARSHAL'], place: 'ship', layout: 'shTrooper', at: [0, 5.6, 0],
      with: VANT, them: [-0.95, 0, 1.2], high: 0.5, sit: 0.5, set: 'rifle', shots: ACROSS({ eye: 1.45, mine: 1.52, mid: 0.75 }),
      beats: [
        { shot: 'hands', act: 'wipe', for: 2.6 },
        { shot: 'you', ...you('Is that the Captain\'s?') },
        { shot: 'them', ...vant('That is three times I have cleaned it.') },
        { shot: 'you', ...you('Is it clean?') },
        { shot: 'them', ...vant('It was clean the first time.', { gap: 0.9 }) },
        { shot: 'hands', ask: 'barrel' },
        { shot: 'hands', act: 'lock', for: 1.4 },
        { shot: 'them', ...vant('Nine seconds, he does that in. With his eyes shut, to annoy me.') },
        { shot: 'them', ...vant('I have had somebody to walk behind since the day they decanted me. I do not know how to be the one in front.') },
        { shot: 'you', ...you('Neither do I.') },
        { shot: 'them', ...vant('I know. I would still rather it was you.', { gap: 0.9 }) },
        { shot: 'two', ...you('Until we get him back.') },
        { shot: 'two', act: 'hand', ...vant('Until we get him back.', { gap: 0.6 }) },
        { shot: 'out', for: 2.6 },
      ],
    },
    // the lift is open, and she asked for a minute
    spearhead: {
      where: ['THE FOOT OF THE SPIRE', 'BEFORE THE LIFT'], place: 'field', dim: false, at: [0, 9, 0],
      with: KAST, them: [-0.54, 0, 1.3], high: 0, sit: 0, you: [0.54, null, 0, -1.3], set: 'beds',
      shots: {
        wide: { from: [1.4, 1.5, 4.6], to: [0, 1.6, 0], fov: 42, push: 0.06 },
        them: { from: [0.95, 2.2, 1.45], to: [-0.55, 2.16, 0.02], fov: 34, push: 0.05 },
        you: { from: [-0.9, 2.22, 1.45], to: [0.58, 2.2, 0.02], fov: 34, push: 0.05 },
        two: { from: [0.1, 1.9, 2.7], to: [0, 1.8, 0], fov: 42, push: 0.05 },
        salute: { from: [1.35, 2.4, 1.15], to: [-0.55, 2.12, 0], fov: 40, push: 0.05 },
        hands: { from: [0.35, 1.9, 1.7], to: [0, 1.55, 0], fov: 44, push: 0.08 },
        out: { from: [1.7, 1.2, 5.8], to: [0, 2.0, 0], fov: 46, push: -0.1 } },
      beats: [
        { shot: 'wide', for: 1.4 },
        { shot: 'them', ...kast('I told you I chose the three of you because you asked questions.') },
        { shot: 'you', ...you('You did.') },
        { shot: 'them', ...kast('It was a kind thing to say. It was not true.', { gap: 0.9 }) },
        { shot: 'them', ...kast('There were four hundred of you asleep in there, and I had time for three. I did the beds nearest the door.') },
        { shot: 'you', ...you('And his?') },
        { shot: 'them', ...kast('The fourth. It was empty. He was outside in the rain, standing somebody else\'s watch.', { gap: 1.1 }) },
        { shot: 'you', ...you('So it was luck.') },
        { shot: 'them', ...kast('That night was.', { gap: 0.6 }) },
        { shot: 'you', ...you('And then the order came, and we chose.', { gap: 0.8 }) },
        { shot: 'salute', act: 'salute', for: 1.4 },
        { shot: 'salute', ...you('No more of that, General.') },
        { shot: 'hands', ask: 'herhand' },
        { shot: 'hands', act: 'shake', for: 1.6 },
        { shot: 'two', ...kast('Go and get your brother, trooper.', { gap: 0.6 }) },
        { shot: 'out', act: 'let', for: 2.4 },
      ],
    },
  },

  /* ==================== ACT IV ==================== */
  gate: {
    // one of yours is humming already (data/warship.js)
    'gate-warship': { by: 'general',
      spared: HUMMING(KAST, kast, HUMS),
      struck: { by: 'sexton', kept: HUMMING(SEX, sexton, HERS), lost: HUMMING('HINGE', line('HINGE'), HERS) } },
  },
};
const gather = (q) => { if (!q.by) q.party = q.party || PARTY; else for (const k in q) if (k !== 'by') gather(q[k]); };   // (a scene that goes by a choice: every way of it)
for (const s of Object.values(QUIET)) Object.values(s).forEach(gather);

/* NELL (data/campaign-mando.js): Ossik's girl, eight or so, in what they gave her on Caldus and somebody's blanket */
export const NELL_LOOK = { parts: { robe: 'none', hair: 'coils' }, palette: { skin: 0x9a6444, hair: 0x2a1a12, robe: 0x5a4a44, tabard: 0x6c5a4c, tunic: 0xa8927c }, build: { head: 1.14, bulk: 0.86, shoulders: 0.86 } };
