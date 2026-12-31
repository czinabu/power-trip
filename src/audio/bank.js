// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BANK of short sounds written in code (audio/takes.js, audio/throat.js) and played as they are: a few goes at each, one
// picked at random and never the last one again. They're written ahead, one at a time and off the page's own thread
// (audio/writer.js), for whatever a place or a fight is about to need, and kept for the rest of the session.

import { shared } from '../state.js';
import { bufferOf, play } from './engine.js';
import { write } from './writer.js';

const LATE = 0.15;   // s: a sound that is written this long after its moment no longer belongs to it
/* kind: who writes it (audio/writers.js), at `rate` samples a second; many(...args) is how many goes of it to keep */
export function bank(kind, rate, many){
  const made = {}, last = {}, due = {}; let queue = [], busy = false;
  const short = (key, args) => (made[key] || []).length < many(...args);
  const keep = (key, ch) => { const b = bufferOf(ch, rate); (made[key] = made[key] || []).push(b); return b; };
  function next(){
    while (queue.length && !short(...queue[0])) queue.shift();
    busy = !!queue.length && !!shared.AC;
    if (!busy) return;
    const [key, args] = queue[0];
    write(kind, args, ch => { keep(key, ch); next(); });
  }
  return {
    /* one go at it, played the way `spec` says (engine.js play). With none written yet it is written at once and played as
       soon as it's there, `late` seconds after its moment at the most; or, if it can wait, not played this time (false) */
    play(key, args, spec, canWait, late = LATE){
      const l = made[key] || []; let i = Math.floor(Math.random() * l.length);
      if (l.length > 1 && i === last[key]) i = (i + 1) % l.length;
      if (short(key, args)) this.want([[key, args]], true);
      last[key] = i;
      if (l[i]){ spec.buf = l[i]; play(spec); return true; }
      if (canWait || !shared.AC) return false;
      const p = spec.pos; if (p) spec.pos = { x: p.x, y: p.y, z: p.z };   // (whoever it belongs to has moved on by then)
      const mine = { spec, t: shared.AC.currentTime, late };
      if (due[key]){ due[key].push(mine); return true; }
      due[key] = [mine];
      write(kind, args, ch => {
        const buf = keep(key, ch), all = due[key]; due[key] = null;
        for (const d of all){ const by = shared.AC.currentTime - d.t; if (by <= d.late) play({ ...d.spec, buf, at: Math.max(0, (d.spec.at || 0) - by) }); }
      }, true);
      return true;
    },
    // have these ready: [[key, args]…]. soon: before the rest of the queue
    want(list, soon){
      list = list.filter(([k, a]) => short(k, a) && !queue.some(q => q[0] === k));
      queue = soon ? [...list, ...queue] : [...queue, ...list];
      if (!busy) next();
    },
    forget(){ queue = []; },   // (what the last place still wanted)
    made,   // key → its goes, as buffers (to look at from the console)
  };
}
