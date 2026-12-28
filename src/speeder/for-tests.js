// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// what the tests and the dev console reach of the speeder chase: window.GAME.speeder (main.js)

import { D, FIELD } from './state.js';
import { ROAD, turnInto, halfAt } from './road.js';
import { makeBike } from './bikes.js';
import { slamTo } from './drive.js';
import { sendRider, leapTarget, leapOn, layMine, dropSaddle } from './riders.js';
import { mountFree, stepOff, freeOffer, freeSpeed, bringFree } from './free.js';
import { trailCount, trailPoints } from '../fx/trails.js';
import { ROADS, ORVANE_LIFE } from '../data/zone-orvane.js';
import { sendRaider, sendRaid } from './raiders.js';
import { sendSkiff, skiffsUp, loseSkiff } from './war-skiff.js';
import { crustHoles } from '../game/salt-crust.js';
import { trailInfo, trailStatus } from '../game/salt-trail.js';
import { mateSeats } from './mates.js';
import { rideState } from '../game/ride.js';
import { partnerRide } from '../net/partner.js';

export const SPEEDER = { D, FIELD, ROAD, turnInto, makeBike, sendRider, leapTarget, leapOn, layMine, dropSaddle, half: halfAt, slam: slamTo, mates: mateSeats, partner: partnerRide, free: { on: mountFree, off: stepOff, offer: freeOffer, speed: freeSpeed, bring: bringFree, trails: trailCount, points: trailPoints, roads: ROADS }, raid: { holes: crustHoles, skiff: sendSkiff, skiffs: skiffsUp, lose: loseSkiff, one: sendRaider, band: sendRaid, trail: trailInfo, status: trailStatus, calm: () => { const { threat, after } = ORVANE_LIFE; ORVANE_LIFE.threat = {}; ORVANE_LIFE.after = null; return () => Object.assign(ORVANE_LIFE, { threat, after }); } }, gap: n => { rideState().gap = n; } };
