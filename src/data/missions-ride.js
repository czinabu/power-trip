// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HARD RIDE: the chase on speeders (docs/level-design.md, "A speeder chase"). Three legs of one road out of Khel Dar, each a
   checkpoint, played in the seat from the first moment to the last. The objectives are game/ride.js, every number of it is
   data/speeder.js, and the road itself is src/speeder/. */

import { RUN_LEVEL } from './speeder.js';

export const RIDE_MISSIONS = {
  hardride: {
    id: 'hardride', title: 'HARD RIDE', rank: 3, order: 4,
    blurb: 'a speeder chase: down the canyon, across the salt flats and through the old mine, after a courier who cannot be let through',
    level: RUN_LEVEL,
    kit: 5, grant: { jedi: ['throw'], mando: ['grapple'], trooper: [] },
    objectives: [
      { kind: 'ride', leg: 'narrows', title: 'THROUGH THE NARROWS',
        say: { jedi: 'He left Khel Dar an hour ago with a chart to the refuge in his case. There is one road out, and he has left his friends on it.',
               mando: 'Courier\'s got a chart to the covert\'s children. One road, and he paid people to sit on it. Ride through them.',
               trooper: 'Target is a courier carrying a chart to the refuge. One road, and it is held. We go through them at speed.' },
        task: { jedi: 'Ride the canyon. Throw your speeder into them, or send their bolts back', mando: 'Ride the canyon. Shoot them out of the saddle, or ride them into the wall', trooper: 'Ride the canyon. Shoot them out of the saddle, or ride them into the wall' } },
      { kind: 'ride', leg: 'skiff', title: 'BRING DOWN THE WAR SKIFF', tellAt: 5,
        skiffLine: { jedi: 'It flies as long as there is somebody left to fly it.', mando: 'No crew, no skiff.', trooper: 'It is only as good as its crew. Clear the deck.' },
        say: { jedi: 'That is a war skiff. It is only wood and iron. The danger is the men standing on it.', mando: 'War skiff. Don\'t waste shots on the hull. It\'s the crew you want.', trooper: 'War skiff on the flats. The hull is armoured. The crew is not.' },
        task: { jedi: 'Clear its deck: turn their fire, throw your blade, or ram its side', mando: 'Clear its deck: shoot the crew, burn them, or ram its side', trooper: 'Clear its deck: shoot the crew, use grenades, or ram its side' } },
      { kind: 'ride', leg: 'courier', title: 'CATCH THE COURIER',
        courier: { name: 'THE COURIER' },
        say: { jedi: 'There he is, going into the old mine. He is quick. He is also frightened, and that will slow him.', mando: 'There he is. He\'s heading through the old mine. Close on him and take the bike out from under him.', trooper: 'Eyes on the courier, entering the mine. Close the gap and take his speeder.' },
        task: { jedi: 'Close on him, then leap onto his speeder', mando: 'Close on him, then leap onto his speeder', trooper: 'Close on him, then leap onto his speeder' } },
    ],
    done: { jedi: 'The chart is yours again, and nobody else has seen it. The refuge will sleep tonight.', mando: 'Got the chart. Got a faster bike, too.', trooper: 'Chart recovered. The refuge is safe, and I am keeping the speeder.' },
  },
};
