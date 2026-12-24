// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// IS THE SCREEN KEPT QUIET? A leaf (state only), so the words, the numbers and the arrows can all ask (Settings · SCREEN
// ELEMENTS and DAMAGE NUMBERS: ui/readability.js). What it means for each: docs/hero-ui.md, "Marks in a fight".
import { G } from '../state.js';

export const quiet = () => (G.hudLevel || 'smart') !== 'full';
// the damage numbers: AUTO goes with SCREEN ELEMENTS (only on FULL)
export const numbersOn = () => { const v = G.dmgNumbers || 'auto'; return v === 'auto' ? !quiet() : v === 'always'; };
