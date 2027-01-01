// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WRITER: has a sound written (audio/writers.js) on a thread of its own, one after another. A place's wind is half a million
// samples and takes tens of milliseconds, a shout ten: on the page's own thread each of them was a frame or more that never
// came. Where there is no thread to be had it is done here, in idle time, as it used to be.
//
//   write(kind, args, then, now)   then(channels) once it's written. now: before whatever else is waiting (somebody is listening
//                                  for it). args must be plain data: they are copied across

import Thread from './writer-thread.js?worker&inline';
import { written } from './writers.js';

const jobs = [];
let thread = null, at = null;   // the thread (false: none to be had) · the one being written
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 60);

function done(ch){
  const j = at; at = null;
  try { if (j) j.then(ch); } finally { next(); }
}
function lost(){   // (it couldn't be started, or it died: what it had goes back in the queue)
  if (thread) thread.terminate();
  thread = false;
  if (at){ jobs.unshift(at); at = null; }
  next();
}
function hire(){
  try { thread = new Thread(); thread.onmessage = e => done(e.data); thread.onerror = lost; }
  catch(e){ thread = false; }
}
function next(){
  if (at || !jobs.length) return;
  if (thread === null) hire();
  const j = at = jobs.shift();
  if (thread) thread.postMessage([j.kind, j.args]);
  else idle(() => done(written(j.kind, j.args)));
}
export function write(kind, args, then, now){
  if (now && thread === false) return then(written(kind, args));   // (a few ms, on the spot)
  if (now) jobs.unshift({ kind, args, then }); else jobs.push({ kind, args, then });
  next();
}
