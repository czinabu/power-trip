// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* FALSE MOUSE JUMPS. While Chrome (and so the Windows app) holds the cursor it still moves the hidden one, and puts it back in the
   middle of the window when it nears an edge. That is not the hand's, but in a busy frame it gets through as one: a third of the
   window or more, back against the way the mouse is going, 95 degrees on a 1920 window and more on a wider one. Going round a foe with
   the mouse always moving one way is what brings it on. (Seen with a real mouse: tools/shots/real-mouse.mjs)

   1. PIECES. Chrome adds up everything since the last frame, so the jump is hidden in with the hand's own movement (60, 60, -660, 60:
      -480), but it keeps the pieces (getCoalescedEvents). There it stands out, and is taken away, and nothing else is.
   2. A LONE MOVEMENT out of nowhere, where there are no pieces to tell by, is held back until the next one: going on the same way
      it was a flick, and both count, the whole of it; otherwise it never happened. */
export const PIECE = {
  share: 0.14,    // a piece at least this much of the window's width (or height, for one that goes up or down)...
  times: 2.5,     // ...this many times the longest of the last `near` ms
  near: 120,
  same: 0.5,      // ...and not going the hand's way (the cosine between them): that could be the start of a flick
};
const wrong = { x: 0, y: 0 }; let hand = [], pieces = 0;
document.addEventListener('pointermove', (e) => {
  wrong.x = wrong.y = pieces = 0;
  if (!document.pointerLockElement && e.isTrusted) return;
  const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [], t = performance.now();
  hand = hand.filter(m => t - m.t < PIECE.near);
  const got = all.length ? all : [e]; pieces = got.length;
  for (let i = 0; i < got.length; i++){
    const c = got[i], x = c.movementX, y = c.movementY, d = Math.hypot(x, y); if (!d) continue;
    const by = [...hand, ...got.slice(i + 1, i + 4).map(q => ({ x: q.movementX, y: q.movementY }))];   // (what came before it, and what comes right after)
    if (by.length && (Math.abs(x) > innerWidth * PIECE.share || Math.abs(y) > innerHeight * PIECE.share)){
      let far = 0, hx = 0, hy = 0; for (const m of by){ far = Math.max(far, Math.hypot(m.x, m.y)); hx += m.x; hy += m.y; }
      if (d > far * PIECE.times && x * hx + y * hy < PIECE.same * d * Math.hypot(hx, hy)){ wrong.x += x; wrong.y += y; spikes.n++; spikes.px = Math.round(Math.abs(x) > Math.abs(y) ? x : y); spikes.at = t; continue; }
    }
    hand.push({ x, y, t }); if (hand.length > 200) hand.shift();
  }
}, true);
// what the hand did in this movement: all of it but the false pieces (its pointermove always comes just before). `sure`: it was in pieces, each looked at
export function handMove(e){ const m = { x: e.movementX - wrong.x, y: e.movementY - wrong.y, sure: pieces > 1 }; wrong.x = wrong.y = pieces = 0; return m; }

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
export function cleanMouse(x, y, sure = false){
  const t = performance.now(), d = Math.hypot(x, y);
  if (held){
    const h = held, l = Math.hypot(h.x, h.y);
    if (t - h.t <= SPIKE.wait && x * h.x + y * h.y > 0.7 * d * l && d >= SPIKE.share * l){ held = null; last.push({ t, d: Math.max(d, l) }); return { x: x + h.x, y: y + h.y }; }
    if (d > 0) drop(); else return null;
  }
  last = last.filter(m => t - m.t < SPIKE.near);
  if (!sure && d > SPIKE.px * room && d > SPIKE.times * last.reduce((m, q) => Math.max(m, q.d), 0)){ held = { x, y, t }; return null; }
  last.push({ t, d });
  return { x, y };
}
