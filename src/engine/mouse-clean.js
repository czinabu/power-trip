// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* FALSE MOUSE JUMPS. Chrome on Windows (and so the Windows app) sometimes reports one huge mouse movement that no hand made while it
   holds the cursor (three.js issue 27040), and one of 680 px turns the view by 90 degrees in a single frame. A hand can't do that: a
   real flick speeds up and slows down over several events. So a movement that comes out of nowhere is held back until the next one:
   going on the same way it was a flick, and both count, the whole of it; otherwise it never happened. */
export const SPIKE = {
  px: 150,        // a movement up to this long is always taken as it is (px, for a frame of 1/60 s: more in a longer one, up to 4 x)
  times: 4,       // ...and one up to this many times the longest of the last `near` ms
  near: 100,
  wait: 80,       // ms the next movement has to come within, to vouch for one held back
  share: 0.2,     // ...and how much of its length it has to have, the same way
};
let held = null, last = [], room = 1;
export const spikes = { n: 0, px: 0, at: -1e9 };   // how many were left out, the last one's length and when (engine/view-log.js)
const drop = () => { if (held){ spikes.n++; spikes.px = Math.round(held.x); spikes.at = held.t; held = null; } };
// each frame, how long it was (s): a slow frame's movement is all in one event, and it is that much longer
export function mouseFrame(dt){ room = Math.max(1, Math.min(4, dt * 60)); if (held && performance.now() - held.t > SPIKE.wait) drop(); }
// a movement as it was reported: what to turn the view by, or null (nothing yet, or nothing at all)
export function cleanMouse(x, y){
  const t = performance.now(), d = Math.hypot(x, y);
  if (held){
    const h = held, l = Math.hypot(h.x, h.y);
    if (t - h.t <= SPIKE.wait && x * h.x + y * h.y > 0.7 * d * l && d >= SPIKE.share * l){ held = null; last.push({ t, d: Math.max(d, l) }); return { x: x + h.x, y: y + h.y }; }
    if (d > 0) drop(); else return null;
  }
  last = last.filter(m => t - m.t < SPIKE.near);
  if (d > SPIKE.px * room && d > SPIKE.times * last.reduce((m, q) => Math.max(m, q.d), 0)){ held = { x, y, t }; return null; }
  last.push({ t, d });
  return { x, y };
}
