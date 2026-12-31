// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SOUND OF THE FIRE behind you (game/remainder-fire.js): low, never quite even, and louder the nearer it is.
import { sfx } from '../audio/sfx.js';
let t = 0;
export const SFX3 = { roar(dt, d){ if ((t -= dt) > 0) return; t = 0.32 + Math.random() * 0.3; const v = 0.055 * Math.max(0.2, 1 - d / 90); sfx(46 + Math.random() * 20, 0.9, 'sawtooth', v, 34 + Math.random() * 10); if (Math.random() < 0.6) sfx(900 + Math.random() * 1600, 0.05, 'square', v * 0.35, 300); } };
