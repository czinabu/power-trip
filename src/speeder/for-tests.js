// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// what the tests and the dev console reach of the speeder chase: window.GAME.speeder (main.js)

import { D, FIELD } from './state.js';
import { ROAD, turnInto, halfAt } from './road.js';
import { makeBike } from './bikes.js';
import { slamTo } from './drive.js';
import { sendRider, leapTarget, leapOn, layMine, dropSaddle } from './riders.js';
import { mateSeats } from './mates.js';
import { rideState } from '../game/ride.js';
import { partnerRide } from '../net/partner.js';

export const SPEEDER = { D, FIELD, ROAD, turnInto, makeBike, sendRider, leapTarget, leapOn, layMine, dropSaddle, half: halfAt, slam: slamTo, mates: mateSeats, partner: partnerRide, gap: n => { rideState().gap = n; } };
