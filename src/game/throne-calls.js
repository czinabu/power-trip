// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THREE KNOCKS, AND "NOW!": what Rook does for you in the last fight of the Mandalorian's story (its words and numbers:
// data/throne.js CALLS; the room it is in: game/throne.js). He is behind a shield at the far end of the yard with the
// Magistrate's helmet on his head, and he has seen that armour open after every big thing he does. So he counts you in: three
// knocks on the helmet, always one beat apart, and one beat after the last of them it opens. It is the prologue's lesson
// (game/twists/plates.js, tells.js) with nothing added to it, so by now you know it.
//
// The Magistrate's own moves say how long they have to go (boss/finale.js opensIn), so nothing about the fight changes but
// this: with the smiths freed, the armour splits a phase sooner.
//
// CO-OP: the host's boss, so the host calls it ('thr'); the opening itself every screen sees for itself.

import { G, shared, bolts } from '../state.js';
import { opensIn, finaleNow } from '../boss/finale.js';
import { armourSplits, ventLeft } from '../boss/magistrate.js';
import { skyInfo } from '../boss/magistrate-sky.js';
import { scene } from '../engine/renderer.js';
import { sceneOn } from './cutscene.js';
import { answer } from './choices.js';
import { comms, commsBusy } from './story.js';
import { nearHero } from './objectives.js';
import { rook, rookRap, rookPoint, rookCheer, arrowMark, stepArrow, tallyMark, stepTally } from './rook.js';
import { rookShout } from './twists/calls.js';
import { net, on, send, connected } from '../net/session.js';
import { S as SFX } from '../audio/sfx.js';
import { KNOCK } from '../data/rook.js';
import { CALLS } from '../data/throne.js';

const BEAT = KNOCK.gap * 4;   // s from his first knock to the armour opening: knock, knock, knock, now
const FRESH = () => ({ t: -1, fade: 0, sig: null, open: false, n: 0, got: 0, k: 0, tk: 0, tally: null, arrow: null, fight: 0, hits: 0 });
const C = FRESH(), HEARD = new Set();
export const callState = () => ({ ...C, tally: !!C.tally, arrow: !!C.arrow, heard: [...HEARD] });
const host = () => !(net.role === 'guest' && connected());
// once a run (the host says it, and it reaches every screen by itself)
function say(key, front = false){
  if (HEARD.has(key) || !host()) return false;
  HEARD.add(key); comms(CALLS[key].lines, { brisk: true, tag: 'throne', front }); return true;
}

// he starts knocking, and he stops (thrown out of it: nothing opens)
function call(){ C.t = 0; C.n++; rookRap(2.4, 1.6); rookShout('ready'); }
function drop(){ C.t = -1; }
on('thr', (m) => { if (host()) return; if (m.k === 'c') call(); else if (m.k === 'x') drop(); });

/* ---------- every frame of the fight, every screen ---------- */
export function updateCalls(dt){
  const e = finaleNow(); if (!e || !rook()){ hide(); return; }
  armourSplits(answer('smiths') === 'freed' ? CALLS.freed : CALLS.armour);
  if (!C.arrow){ C.arrow = arrowMark(CALLS.arrow); C.tally = tallyMark(CALLS.tally); C.arrow.visible = C.tally.visible = false; scene.add(C.arrow, C.tally); }
  const left = ventLeft(e), beaten = e.beaten || e.dead || (e.fin && e.fin.over), p = e.group.position, y = p.y + CALLS.up * (e.group.scale.y || 1);
  if (host() && !sceneOn()) lead(e, dt, beaten);
  // open: he says so, and the arrow says where
  if (left > 0 && !beaten){ if (!C.open){ C.open = true; C.t = -1; C.got++; rookShout('now'); SFX.reward && SFX.reward(0); } rookPoint(p); }
  else if (C.open){ C.open = false; rookPoint(null); if (!beaten){ if (say('works')) rookCheer(1.6); else if (C.got > 1 && answer('smiths') === 'freed') say('smiths'); } }
  if (C.t >= 0 && (C.t += dt) > BEAT + 0.5 || beaten) C.t = -1;
  // the strokes, then the arrow in their place
  C.tk += ((C.t >= 0 ? 1 : 0) - C.tk) * Math.min(1, dt * 16); C.k += ((C.open ? 1 : 0) - C.k) * Math.min(1, dt * (C.open ? 20 : 9));
  if (C.t >= 0) C.shown = C.t;
  C.tally.visible = C.tk > 0.05 && !(C.k > 0.3); if (C.tally.visible){ const u = C.shown / KNOCK.gap; stepTally(C.tally, p.x, y, p.z, Math.min(KNOCK.n, Math.floor(u) + 1), (u % 1) * 2, C.tk); }
  C.arrow.visible = C.k > 0.04; if (C.arrow.visible) stepArrow(C.arrow, p.x, y, p.z, C.k);
}
// the host: when to start knocking, and what he has to say
function lead(e, dt, beaten){
  const F = e.fin; if (!F || beaten) return;
  C.fight += dt;
  const split = F.phase >= armourSplits(), s = F.sig && F.sig.id !== 'beat' ? F.sig : null, to = split && s ? opensIn(e) : null;
  if (C.t < 0 && s && C.sig !== s && to !== null && to <= BEAT && to > CALLS.least){ C.sig = s; call(); if (connected()) send({ t: 'thr', k: 'c' }); }
  else if (C.t >= 0 && to === null && !(ventLeft(e) > 0)){ drop(); if (connected()) send({ t: 'thr', k: 'x' }); }
  if (split && !(F.sig && F.sig.id === 'beat')) say('learn');
  if (F.phase === 1 && C.fight > CALLS.door.at && !commsBusy()) say('door');
  if (F.sig && (F.sig.id === 'lastCharge' || F.sig.id === 'burnSky' && skyInfo() && skyInfo().at === 'tell')) say('jump', true);
}
/* ---------- before it: you, at the shield ---------- */
export function updateYard(at, r){
  if (!host() || sceneOn() || commsBusy() || shared.levelPhase === 'bossfight' || G.mode !== 'play') return;
  const h = nearHero(at.x, at.z).pos, d = Math.hypot(h.x - at.x, h.z - at.z) - r;
  if (d < CALLS.near.r - 4 && !HEARD.has('near')) say('near'); else if (C.hits > 2 && HEARD.has('near')) say('shot');
}
export const shieldHit = () => { C.hits++; };

function hide(){ if (C.arrow) C.arrow.visible = C.tally.visible = false; C.t = -1; }
// again: the same run, from the boss (he doesn't explain himself twice)
export function clearCalls(again){
  for (const m of [C.arrow, C.tally]) if (m){ m.removeFromParent(); m.traverse(o => { if (o.material) o.material.dispose(); }); }
  Object.assign(C, FRESH()); if (!again) HEARD.clear();
}
