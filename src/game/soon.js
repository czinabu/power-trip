// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PEOPLE YOU ARE WALKING TOWARD, MADE A LITTLE EACH FRAME. Somebody of the story's (a hero-class body: an outfit of a hundred
// parts, cloth that has to hang, hair) takes 50 to 200 ms to put together, and the open worlds used to do it the moment you
// came near: the picture stopped for that long. They are built by generators now (game/cast.js castSlowly), which stop between
// their pieces, and get a small share of every frame from well before they would be seen.
//   soon(m, make, d, near)  whoever `m` is (anything that keeps its figure in m.F): make(m) is the generator that builds them,
//                           d how far off they are, near how close they are first shown. True once m.F is there
//   stepSoon(dt)            once a frame (main.js)
//   placed, local           the two ways the worlds' people are made: one of the story's in what they wear there, and
//                           somebody in a look of their own, for good (slim). Both hidden till they are whole
import { shared } from '../state.js';
import { loadingNow } from '../ui/loading.js';
import { through } from '../engine/slowly.js';
import { sendSlowly, cardFull } from '../engine/send.js';
import { castSlowly, heroSlowly, stepFigure } from './cast.js';
import { settleSlowly } from '../player/model/cloth.js';
import { slim } from '../player/model/slim.js';

// ahead: m before they would be seen · beside: nearer than this with nothing begun, they are made at once (a lift, a waystone) ·
// share: of a frame's time, and of one when they ought to be in sight already · least: ms · left: frames nobody has asked for them in: not coming after all
export const SOON = { ahead: 24, beside: 13, share: 0.13, hurry: 0.3, least: 1.5, left: 120 };
const jobs = [];
let atOnce = 0, place = null;   // (frames since somebody was made in one go: one at a time · the arena they are being made for)
function here(){ if (place === shared.arenaGroup) return; place = shared.arenaGroup; for (const j of jobs.splice(0)) j.it.return(); }   // (a new place: whoever was on the way belonged to the last)

// nobody is looking: the loading screen is up, or this place hasn't been drawn once yet. Whatever takes long is best done now
export const unseen = () => loadingNow() || place !== shared.arenaGroup;

export function soon(m, make, d, near){
  if (m.F) return true;
  here(); let j = jobs.find(j => j.m === m);
  if (d > near + SOON.ahead * (j ? 1.6 : 1)) return false;
  if (loadingNow() || (!j && d < SOON.beside && atOnce > 0)){   // (behind the loading screen nobody waits)
    if (j) jobs.splice(jobs.indexOf(j), 1);
    atOnce = 0; m.F = through(j ? j.it : make(m)); return true;
  }
  if (!j) jobs.push(j = { m, it: make(m), d, near, idle: 0 });
  j.d = d; j.idle = 0;
  return false;
}
export function stepSoon(dt){
  atOnce++; here(); if (!jobs.length || !(dt > 0)) return;
  for (let i = jobs.length; i--;) if (++jobs[i].idle > SOON.left) jobs.splice(i, 1)[0].it.return();
  if (!jobs.length) return;
  let j = jobs[0]; for (const o of jobs) if (o.d < j.d) j = o;
  const until = performance.now() + Math.max(SOON.least, dt * 1000 * (j.d < j.near ? SOON.hurry : SOON.share));
  do { const r = j.it.next(); if (r.done){ j.m.F = r.value; jobs.splice(jobs.indexOf(j), 1); return; } } while (performance.now() < until && !cardFull());
}
export const makingSoon = () => jobs.length;   // (tests)
export function forget(m){ const i = jobs.findIndex(j => j.m === m); if (i >= 0) jobs.splice(i, 1)[0].it.return(); }   // (they are not coming after all)

export function* placed(name, dress, root, x, y, z, face = 0, opts = { scene: true, empty: true }){
  const F = yield* castSlowly(name, dress, opts), g = F.g;
  g.position.set(x, y, z); g.rotation.y = face; g.visible = false; root.add(g);
  yield* finish(g);
  return F;
}
function* finish(g, more = null){ let whole = false; try { if (more) yield* more; yield* sendSlowly(g); whole = true; } finally { if (!whole) g.removeFromParent(); } }
// at: { x, y, z, face } · own: what their figure starts with ({ t, seed, scale … }) · size: [w, h, d], where it isn't their scale alone
export function* local(def, root, at, own = {}, { size = null, wears = null } = {}){
  const target = yield* heroSlowly(def); slim(target, { wears });
  yield;
  const F = { g: target.group, target, kind: 'hero', own: true, scale: 1, walk: null, talk: false, look: null, t: Math.random() * 10, gest: 0, turn: 0, sort: 'town', ...own }, g = F.g;
  if (size) g.scale.set(...size); else g.scale.setScalar(F.scale);
  g.position.set(at.x, at.y, at.z); g.rotation.y = at.face || 0; g.visible = false; root.add(g);
  stepFigure(F, 0); target.vis.updateWorldMatrix(true, true);
  yield* finish(g, settleSlowly(target, 1));
  return F;
}
