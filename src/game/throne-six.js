// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THRONE OF EXEGOL, FOR SOMEBODY WHO WALKED AWAY (words, places and beats: data/throne-six.js; how the part at the foot of the steps goes:
// game/crossed.js; the fight: boss/vexis.js, as a mission's last duel). smoke:throne-six

import { THRONE_SIX, FOOT } from '../data/throne-six.js';
import { crossedMission, crossedPart } from './crossed.js';

crossedMission(THRONE_SIX);
crossedPart('thronefoot', FOOT);
