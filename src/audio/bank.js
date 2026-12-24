// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BANK of short sounds written in code (audio/takes.js, audio/throat.js) and played as they are: a few goes at each, one
// picked at random and never the last one again. They're written ahead in idle time, one at a time, for whatever a place or
// a fight is about to need, and kept for the rest of the session.

import { shared } from '../state.js';

const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 60);
/* write(...args) gives the samples at `rate`; many(...args) is how many goes of it to keep */
export function bank(write, rate, many){
  const made = {}, last = {}; let queue = [], busy = false;
  const go = (key, args) => { const d = write(...args), b = shared.AC.createBuffer(1, d.length, rate); b.copyToChannel(d, 0); (made[key] = made[key] || []).push(b); return b; };
  const short = (key, args) => (made[key] || []).length < many(...args);
  function next(){
    const q = queue[0];
    if (!q || !shared.AC){ busy = false; return; }
    if (short(q[0], q[1])) go(q[0], q[1]); else queue.shift();
    idle(next);
  }
  return {
    // one go at it. With none written yet it's written on the spot (a few ms), or, if it can wait, not played this time
    take(key, args, canWait){
      const l = made[key] || []; let i = Math.floor(Math.random() * l.length);
      if (l.length > 1 && i === last[key]) i = (i + 1) % l.length;
      if (short(key, args)) this.want([[key, args]], true);
      const b = l[i] || (canWait ? null : go(key, args));
      last[key] = i;
      return b;
    },
    // have these ready: [[key, args]…]. soon: before the rest of the queue
    want(list, soon){
      list = list.filter(([k, a]) => short(k, a) && !queue.some(q => q[0] === k));
      queue = soon ? [...list, ...queue] : [...queue, ...list];
      if (!busy && queue.length){ busy = true; idle(next); }
    },
    forget(){ queue = []; },   // (what the last place still wanted)
    made,   // key → its goes, as buffers (to look at from the console)
  };
}
