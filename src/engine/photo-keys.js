// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PHOTO MODE HAS THE KEYS FIRST. A dozen screens listen for keys ahead of the game (a scene's skip, the menus' arrows, the pause
// keys), and among them the first to have asked is the first to hear. main.js loads this before any of them, so while photo mode is
// up nothing behind it hears a key at all. ui/photo-mode.js puts its own answer here.
import { G } from '../state.js';
export const photoKeys = { down: null, up: null };
window.addEventListener('keydown', (e) => { if (G.photo && photoKeys.down) photoKeys.down(e); }, true);
window.addEventListener('keyup', (e) => { if (G.photo && photoKeys.up) photoKeys.up(e); }, true);
