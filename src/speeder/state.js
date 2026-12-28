// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SPEEDER CHASE, WHAT IT KEEPS: where the hero's speeder is on the road (D: x across it, + his left, a metres ahead of the
// middle, y up), and what the riders and the mission put into the driving (FIELD). Read by everything in src/speeder/.

import { player, shared } from '../state.js';
import { ROAD } from './road.js';

export const D = { bike: null, free: null, x: 0, a: 0, vx: 0, va: 0, y: 0, vy: 0, roll: 0, yaw: 0, pitch: 0, dive: 0, slamT: 0, slamCd: 0, slamDir: 0, boostT: 0, boostCd: 0, crashT: 0, scrapeT: 0, slow: 1, leap: null, leapCd: 0, sway: 0, hit: new Set(), grip: 0 };
// (free: a speeder of his own in open country, and where it is: free.js)
// the riders' and the mission's say in it (riders.js, game/ride.js): slam(x, a, dir, already hit) → how many he hit · hitBlock(o) → what running
// over it costs, or nothing for a plain rock · fell(e, saddle) ·
// beside(within): how far across the nearest rider at your side is · skiff(x, a, dir): the same slam, into the war skiff · deck: that skiff, for the men on it (skiff.js) · role: how a kind of rider of the mission's own rides · want: the road's speed · pace: the host's, for a co-op guest
export const FIELD = { slam: null, hitBlock: null, fell: null, skiff: null, beside: null, deck: null, role: {}, want: null, pace: null, steps: [] };

// (mate: how somebody rides beside you off the road, speeder/mates.js)
export const onRoad = () => ROAD.on && !!(shared.arenaLevel && shared.arenaLevel.ride);
export const riding = () => !!(player.ride && player.ride.kind === 'bike');
