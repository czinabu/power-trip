// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SHIP IN THE STORY: what is said on the way, out to a mission and home from one (game/ship-trips.js flies them, docs/flight.md
// "A trip"). Edit the words freely: each line stays up as long as it takes to read, and the jump waits for the last of them.
//
//   first   the first time you fly her yourself: lift (leaving the ground), fly (the stick is yours), tunnel (in hyperspace)
//   out     on the way to a chapter, by its id, in hyperspace (`by`, as below) · pick: when Act II's pick comes next, and there is no telling where to
//   back    on the way home from one, in hyperspace ({ by: a choice, its answers, else }: by what was chosen there)
//   hop     from a mission straight to the next one's world, with no home to go to between them: by the chapter you leave
// Keep them short, and true whatever was chosen before (`by` is for where it can't be).

const VAEL = 'MASTER VAEL', KAST = 'GENERAL KAST', SERA = 'SERA QUILL', SEXTON = 'COMMANDER SEXTON';
const CLONE = (say) => ({ by: 'sexton', lost: [{ who: 'HINGE', say }], else: [{ who: SEXTON, say }] });   // (with General Kast dead, whoever commands the Doorkeepers)
const l = (who, say) => ({ who, say });

export const SHIP_TRIPS = {
  jedi: {
    hub: 'temple', name: 'THE DAWNREACH', firstHome: 'trial-first',   // (the chapter whose way home is the first)
    first: {
      lift: [l(VAEL, 'She carried the Order\'s children to safety. Now she carries you. The Dawnreach is yours, Knight.')],
      fly: [l(VAEL, 'The ring is where you are going. Turn until she is looking at it, and hold her there.')],
      tunnel: [l(VAEL, 'There. I still like that part best.')],
    },
    out: {
      'after-you': [l(VAEL, 'Sixteen children, and a landing nobody has used in years. Go in softly.')],
      lothal: [l(VAEL, 'RX-4 says he is not afraid of prisons. He has told me four times.')],
      hoth: [l(VAEL, 'Kast will shout at you for being late. Let her. She has earned it.')],
      jakku: [l(VAEL, 'A lot of people are buried in those wrecks. Walk carefully.')],
      mustafar: [l(VAEL, 'I taught him to fly, you know. He never looked at the controls. He looked at me, to see if I was pleased.')],
      chase: { by: 'general', struck: CLONE('Khel Dar has forty ways out, General, and she only needs one. Do not give her time to pick.'),
        else: [l(KAST, 'Khel Dar has forty ways out, and Ilsa only needs one. Do not give her time to pick.')] },
      'open-door': [l(SEXTON, 'We have kept you a place on the dyke, General. It is a wet one.')],
      return: { by: 'general', struck: CLONE('The younglings learned to walk on top of that gate, General. Nobody is going to tell them.'),
        else: [l(KAST, 'All those years we taught children their first steps on top of a Sith gate. Do not tell them.')] },
      pick: [l(VAEL, 'Two places need you, and there is only one of you. Get clear of the clouds, and then choose.')],
    },
    hop: {
      archive: [l(VAEL, 'This is the Dawnreach. I will fly, and you will watch my hands.'), l(VAEL, 'The younglings are ahead of us. So is Ilsa.')],
    },
    back: {
      'trial-first': [l(VAEL, 'Sit down before you fall down. I will take her from here.'), l(VAEL, 'Nobody can follow us where we are going.')],
      'after-you': [l(VAEL, 'The children are down and fed. The clones asked me where they should put their boots.')],
      'trial-acrobat': { by: 'sera', struck: [l(VAEL, 'I had a seat ready for her. Leave it empty. I will come and fold the blanket.')],
        else: [l(SERA, 'A year in a cell, and you fly me home in a straight line. Next time, I steer.')] },
      'trial-knight': { by: 'general', struck: [l(VAEL, 'Her men are flying home by themselves, Knight. They asked me not to tell you which way.')],
        else: [l(KAST, 'I have not sat down in two days. Wake me when there is ground.')] },
      jakku: [l(VAEL, 'I have read what the cores say. Come home first. Then we talk about it.')],
      mustafar: { by: 'general', struck: CLONE('We have made up beds for all of them, General. I heard about Master Vael. Just bring them in.'),
        else: [l(KAST, 'I have beds ready for all of them. I heard about Vael. Just bring them in.')] },
      chase: { by: 'general', struck: CLONE('I heard it over the comm, General. You do not have to tell it twice.'),
        else: [l(KAST, 'I heard it over the comm. You do not have to tell it twice. Come home.')] },
      'open-door': [l(SEXTON, 'The ships are away, General. Go home and get dry.')],
    },
  },
};
