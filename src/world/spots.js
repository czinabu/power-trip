// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SPOTS: the things standing in an arena that make a sound of their own. The builder that puts a fire, a generator or a
// flag down says so on the next line, with the kind it is (data/soundscapes.js SPOTS) and how big (1: a brazier, a hut's
// generator; 2: twice the thing, heard further off). Plain data: audio/places.js gives the nearest few a voice. An arena
// that is spread wider moves its spots with the props they belong to (world/spread.js).

import { shared } from '../state.js';

export function resetSpots(){ shared.spots = []; }
/* gives the spot back. On a thing that moves, set its `on` to the group it rides: the sound goes with it, and stops when it's gone */
export function spot(kind, x, y, z, size = 1){ const s = { kind, x, y, z, size }; shared.spots.push(s); return s; }
