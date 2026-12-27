// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TAPPING (under the ice on Hoth): somebody a long way in is hitting a pipe, three and a rest, and it is how you know which way to go.
//   at: [x, y, z] where from · every: s between
import { knock } from '../rook.js';
import { hostilesAlive } from '../objectives.js';
import { TW } from './kit.js';
export default {
  begin(){ TW.s = { t: 3 }; },
  update(tw, dt){ if ((TW.s.t -= dt) > 0) return; TW.s.t = tw.every ?? 7; const [x, y, z] = tw.at; knock('hull', { x, y, z }, { k: hostilesAlive() ? 0.6 : 1, size: 1.6 }); },
};
