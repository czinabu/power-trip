// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO DO YOU WANT TO BE (the ARC trooper's story, the end of THE HUNT, played by game/corps.js). Edit freely.
//
// THE IDEA. A clone is told what he is before he can walk. Three times this story gives you an order, and is better for your not
// obeying it; here, for once, somebody asks. The Captain has his old ARC kit carried up a canyon for you. And a squad of commandos
// who never got the order come down off the ridge, still counting to four with one man short. Two places to walk to, and no
// card: ARC TROOPER or CLONE COMMANDO (the signature pair of powers, data/trooper-progression.js t_sig), and what you take you wear from there.
//
//   talk     said while you are free to walk about: who, say · gap: s of nothing before it · act: what happens with it · open: from here on you can choose
//   had      somebody who made the choice before the story asked it (an older save): no squad on the ridge, and a word about what he wears
//   ways     the two of them: node (the power's id), row picks (data/customize.js) that go on, how near (r) you have to be, and what the HUD says of it there
//   scenes   what happens when you take one (game/beats.js). `ask` is F, by the names in data/handwork.js HAND_WORDS
// One frame for all of it: the Captain and his crate on the left, the squad's line on the right, everybody facing +z, where you come from.

const YOU = 'YOU', CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', STAVE = 'STAVE', RUNG = 'RUNG', COG = 'COG';
const by = (who) => (say, o) => ({ who, say, ...o });
const you = by(YOU), capt = by(CAPT), vant = by(VANT), stave = by(STAVE), rung = by(RUNG), cog = by(COG);

const C = [-2.3, -0.6], LINE = -0.9, MOSS = 3.9;   // where the Captain stands · the squad's line, and the place in it nobody has filled

export const CORPS = {
  hud: { title: 'WHO DO YOU WANT TO BE?', wait: 'HEAR THEM OUT', open: 'THE CAPTAIN\'S KIT, OR THE EMPTY PLACE IN THE LINE' },
  turn: Math.PI, room: 3.4,      // the way it is turned if the map lets it (its front down the canyon) · m of level ground it needs round its middle
  captain: [...C, 0.35], vant: [-4.5, 0.15, 0.75], crate: [-3.6, -0.75, 0.3],
  squad: [[-5.6, 1.9], [-6.0, 3.4], [0.0, 4.4], [7.4, 2.4]],   // the rest of yours, while a scene is on
  men: [{ who: STAVE, at: [1.24, LINE] }, { who: RUNG, at: [2.57, LINE] }, { who: COG, at: [5.23, LINE] }],
  helmet: { at: [MOSS, LINE, 0.12], paint: { plate: 0x8f9a96, mark: 0x2f8a80, visor: 0x07090c } },   // the fourth man's, in his place
  from: { far: [16, 12], apart: 1.7, pace: 2.1 },   // m off they come from · between one man and the next · m/s
  talk: [
    capt('Before we go. Vant, bring it here.', { act: 'crate' }),
    vant('Hold. Three of them, coming down off the ridge.', { act: 'come', gap: 0.6 }),
    vant('Do not shoot. Look at the armour.'),
    stave('Harrow Squad, Captain. Count off. One.', { act: 'line', gap: 0.3 }),
    rung('Two.'),
    cog('Four.', { gap: 1.1 }),
    you('You skipped three.', { gap: 0.4, open: true }),
    stave('Three was Moss. We were behind the lines with a dead receiver when the order came. Nobody ever told us to do it.'),
    stave('So the Marshal has hunted us ever since. Moss was last month. We still leave him the place.'),
    stave('We watched you take three camps today. The place is yours, if you want it.'),
    capt('And I had a speech ready, about my old ARC kit.'),
    capt('They told us what we were before we could walk, brother. Nobody ever asked you.'),
    capt('So I am asking. It is not an order. That is the whole point of it.'),
  ],
  had: {
    arc: [capt('My old kit still looks better on you, brother. Do not tell Vant I said so.')],
    commando: [capt('Katarn plate. I would have dressed you in my old kit, brother. But nobody asked me, and that is how it should be.')],
  },
  ways: {
    arc: { node: 'commander', at: [C[0] + 0.1, C[1] + 1.35], r: 2.0, near: 4.2, what: 'kit', color: 0x4a9fff, wear: { helmet: 'arc', shoulders: 'arc', gear: 'arc', kama: 'long' },
      hud: 'ARC TROOPER · THE SQUAD HITS HARDER, AND YOU CALL THE ARTILLERY' },
    commando: { node: 'commando', at: [MOSS, LINE + 1.3], r: 2.0, near: 3.6, what: 'place', color: 0x38b8a8, wear: { helmet: 'commando', shoulders: 'commando', gear: 'commando', kama: 'none' },
      hud: 'CLONE COMMANDO · HEAVY PLATE OUT IN FRONT, AND A ROCKET LAUNCHER' },
  },
  scenes: {
    arc: {
      gap: 0.35, you: [C[0] + 0.22, null, C[1] + 1.02, Math.PI], party: [[-0.5, null, 1.9, -2.3], [0.5, null, 0.9, -2.0], [-0.6, null, 3.1, -2.6]], out: [C[0] + 0.5, C[1] + 1.9, Math.PI],
      shots: {
        wide: { from: [-0.6, 1.5, 2.7], to: [-2.7, 1.25, -0.2], fov: 46, push: 0.07 },
        crate: { from: [-2.75, 1.75, 0.75], to: [-3.6, 0.65, -0.75], fov: 40, push: 0.1 },
        his: { from: [-3.15, 2.05, 0.85], to: [-2.28, 1.84, -0.6], fov: 34, push: 0.06 },
        you: { from: [-2.95, 2.25, -1.25], to: [-2.08, 2.1, 0.42], fov: 38, push: 0.05 },
        hands: { from: [-0.45, 2.45, -0.95], to: [-2.12, 1.98, 0.1], fov: 42, push: 0.08 },
        full: { from: [-0.55, 0.85, -2.0], to: [-2.05, 1.42, 0.42], fov: 56, push: 0.1 },
        vant: { from: [-3.5, 2.1, 1.35], to: [-4.5, 1.92, 0.15], fov: 36, push: 0.05 },
        line: { from: [0.25, 2.15, 0.95], to: [1.75, 2.08, -0.9], fov: 42, push: 0.06 },
      },
      beats: [
        { shot: 'crate', act: 'open', for: 1.5 },
        { shot: 'his', ...capt('Nine campaigns. There is more thread in that kama than cloth.') },
        { shot: 'you', ...you('Will it fit?', { gap: 0.5 }) },
        { shot: 'his', ...capt('Brother. We are clones.') },
        { shot: 'hands', act: 'strap', ask: 'strapon', hold: true, time: 1.8 },
        { shot: 'full', act: 'on', for: 2.8 },
        { shot: 'you', ...you('What are my orders, Captain?', { gap: 0.6 }) },
        { shot: 'his', ...capt('You have not been listening.') },
        { shot: 'vant', ...vant('He never does. It is why you picked him.') },
        { shot: 'line', act: 'nod', ...stave('It suits you, ARC. We will see you at the spire. You will want some doors opened.') },
      ],
    },
    commando: {
      gap: 0.35, you: [MOSS, null, LINE + 1.35, Math.PI], party: [[1.0, null, 2.2, 2.6], [6.4, null, 1.7, -2.5], [7.0, null, 0.4, -2.0]], out: [MOSS, LINE + 1.2, 0],
      shots: {
        helm: { from: [2.95, 0.75, 0.65], to: [MOSS, 0.22, LINE], fov: 38, push: 0.14 },
        you: { from: [3.95, 1.5, -2.35], to: [MOSS, 1.62, 0.45], fov: 46, push: 0.08 },
        stave: { from: [2.05, 2.4, 0.5], to: [1.24, 2.26, LINE], fov: 36, push: 0.05 },
        rung: { from: [1.8, 2.45, 0.5], to: [2.57, 2.34, LINE], fov: 36, push: 0.05 },
        me: { from: [3.25, 2.4, 0.55], to: [MOSS, 2.26, LINE], fov: 34, push: 0.07 },
        cog: { from: [5.95, 2.35, 0.45], to: [5.23, 2.22, LINE], fov: 36, push: 0.05 },
        line: { from: [3.4, 1.0, 2.9], to: [3.24, 1.42, LINE], fov: 50, push: 0.08 },
        side: { from: [-0.45, 2.3, 0.35], to: [3.2, 2.05, -0.95], fov: 38, push: 0.06 },
        capt: { from: [-1.05, 1.98, 0.5], to: [-2.4, 1.8, -0.6], fov: 36, push: 0.05 },
      },
      beats: [
        { shot: 'helm', act: 'meet', for: 1.6 },
        { shot: 'stave', ...stave('Moss would tell you to stop looking at it and put it on.') },
        { shot: 'you', act: 'lift', ask: 'takehelm', hold: true, time: 1.6 },
        { shot: 'line', act: 'on', for: 2.6 },
        { shot: 'stave', ...stave('Harrow Squad. Count off. One.') },
        { shot: 'rung', ...rung('Two.') },
        { shot: 'me', act: 'quiet', ask: 'three' },
        { shot: 'me', ...you('Three.', { gap: 0.5 }) },
        { shot: 'cog', ...cog('Four.', { gap: 0.8 }) },
        { shot: 'side', ...stave('Harrow Squad. All present.', { gap: 0.8 }) },
        { shot: 'capt', act: 'capt', ...capt('I carried that crate all the way up here.') },
        vant('I carried it.'),
        capt('Nobody ordered him to do that. Good.'),
      ],
    },
  },
  // whoever is left with nothing to put on (skipped, or no room for a scene): the word that goes with it
  after: { arc: [capt('It suits you, ARC.')], commando: [stave('Harrow Squad. All present.')] },
};
