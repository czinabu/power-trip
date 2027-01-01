// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOMEBODY COMES OUT OF THE DARK (data/friend-opens.js): in Darth Vexis's last phase, in the Jedi's story, whoever the choice on the
// dock left you with goes at him, blade on blade, and it leaves him wide open for the next blow, which is yours. It is a move of
// his own as far as the fight is concerned (boss/finale.js asks `friend` between his moves), so nothing else of his runs over
// it, and only its opening counts: she never hurts him herself, and nothing hurts her.
//
// Host only: she is a squadmate, so the guests' screens draw her like any other, and are told when he is open.

import { G, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { storyHero } from '../data/campaign.js';
import { handWalk } from '../allies/squad.js';
import { navLineClear } from '../enemies/nav.js';
import { heroCut } from '../allies/hero-ally.js';
import { bringMate, sendOff } from '../allies/company.js';
import { findClearSpawn } from '../world/collision.js';
import { chapterAt } from './campaign.js';
import { answer, stands } from './choices.js';
import { comms, commsBusy } from './story.js';
import { tell, onTold } from './story-wire.js';
import { floater } from '../fx/floaters.js';
import { sparks } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { OPENS as D } from '../data/friend-opens.js';

const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const W = { t: 0, n: 0, last: 0, a: null, name: '', from: null, out: 0, after: null };
export const friendState = () => W;
const who = () => { const w = G.mode === 'play' && G.chapter >= 0 && storyHero() === 'jedi' && (chapterAt(G.chapter) || {}).id === 'exegol' && D[answer(D.by)]; return w && stands(w) ? w : null; };
export function friendDrop(){ if (W.name) sendOff(W.name); Object.assign(W, { t: 0, n: 0, last: 0, a: null, name: '', from: null, out: 0, after: null }); }

// boss/finale.js, between his moves, once he is in his last phase: the move to make now, or null
export function friendMove(e, C, F){
  if (F.phase < 3) return null;
  const w = who(); if (!w || W.n >= w.times || W.name || C.hero.down) return null;
  const at = F.def.phaseAt[F.phase - 2] || 1, k = e.hp / (e.maxHp * at);
  if (W.t < w.first || W.n && (W.t - W.last < w.again || k > w.under) || C.dist > 12) return null;
  if (commsBusy() && W.t - W.last < w.first + 10) return null;
  return MOVE;
}
// every frame of his (boss/vexis-finale.js): the clock, and her on her way back into the dark
export function friendFrame(e, dt){
  if (e.fin && e.fin.phase >= 3 && !e.fin.over) W.t += dt;
  if (!(W.out > 0)) return;
  if ((W.out -= dt) <= 0){ sendOff(W.name); W.a = null; W.name = ''; }
}
function leave(){
  const a = W.a, f = W.from; if (!a) return void (W.name && (sendOff(W.name), W.name = ''));
  W.out = D.leave; a.hand = (m, h) => { handWalk(m, f.x, f.z, 6, h); return { e: null }; };
}
const face = (e, p, dt, k) => { const g = e.group, d = Math.atan2(p.x - g.position.x, p.z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * k); };
const MOVE = {
  id: 'friend',
  start(e, C, M){
    const w = M.w = who(), p = e.group.position, a0 = Math.atan2(C.tx, C.tz); let best = null, s0 = -9;
    for (const a of [1.35, -1.35, 1.9, -1.9, 0.9, -0.9]){
      const q = findClearSpawn(p.x + Math.sin(a0 + a) * D.from, p.z + Math.cos(a0 + a) * D.from, 0.7), s = (navLineClear(q.x, q.z, p.x, p.z, 0) ? 2 : 0) - Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - D.from) * 0.3 + Math.random() * 0.3;
      if (s > s0){ s0 = s; best = q; }
    }
    W.n++; W.last = W.t; W.from = { x: best.x, z: best.z }; W.name = w.def.name; W.out = 0;
    W.a = bringMate(w.def, best.x, best.z, Math.atan2(p.x - best.x, p.z - best.z));
    M.k = 0; M.cutT = 0; M.at = -1; M.openAt = -1; e.hyper = true; e.legMode = 'off'; e.vel.set(0, 0, 0);
    if (W.a){ SFX.ignite && SFX.ignite('ataru', W.a.group.position); const R = D.reach * (e.group.scale.x || 1); W.a.hand = (m, h) => { const q = m.group.position, d = Math.hypot(p.x - q.x, p.z - q.z); if (d > R) handWalk(m, p.x, p.z, D.run, h); else M.near = true; return { e, face: Math.atan2(p.x - q.x, p.z - q.z) }; }; }
  },
  update(e, C, M, dt){
    const w = M.w, a = W.a, g = e.group, p = g.position, u = g.userData; if (!a) return true;
    if (M.openAt < 0){
      face(e, a.group.position, dt, 6); if (u.weaponArm) u.weaponArm.rotation.x += (-1.5 - u.weaponArm.rotation.x) * Math.min(1, dt * 9);
      if (M.at < 0){ if (!M.near && M.t < 1.6) return false; M.at = M.t; M.cutT = 0; }
      M.cutT -= dt;
      if (M.hitT > 0 && (M.hitT -= dt) <= 0) clash(e, a);
      if (M.k < w.cuts.length && M.cutT <= 0){ heroCut(a, M.k % 3, w.cuts[M.k]); if (w.calls[M.k]) say(w.def.name, w.calls[M.k]); M.hitT = 0.17; M.cutT = w.beat; M.k++; return false; }
      if (M.k < w.cuts.length || M.cutT > 0) return false;
      // his guard is gone
      M.openAt = M.t; M.open = true; e.hyper = false; e.openUntil = G.gt + w.open; say(w.def.name, w.yours); opened(p.x, p.y, p.z, g.scale.y, w.word); tell('opens', [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +g.scale.y.toFixed(2), w.word]);
      SFX.stun(p); G.slowmo = Math.min(G.slowmo, 0.45); G.slowmoT = Math.max(G.slowmoT, 0.35);
      const b = Math.atan2(a.group.position.x - p.x, a.group.position.z - p.z), to = { x: p.x + Math.sin(b) * D.back, z: p.z + Math.cos(b) * D.back };
      a.hand = (m, h) => { const q = m.group.position; handWalk(m, to.x, to.z, 4, h, true); const f = Math.atan2(p.x - q.x, p.z - q.z); m.group.rotation.y = f; return { face: f }; };
      return false;
    }
    const t = M.t - M.openAt, k = ss(0, 0.3, t) * (1 - ss(w.open - 0.5, w.open, t));
    e.kneel = 0.75 * k; g.rotation.x = 0.2 * k; if (u.weaponArm) u.weaponArm.rotation.x += (0.5 * k - 0.4 - u.weaponArm.rotation.x) * Math.min(1, dt * 8);
    return t >= w.open;
  },
  end(e, C, M){
    M.open = false; const w = M.w; leave();
    if (W.n === 1 && !e.dead && e.hp > 1.1) comms(w.after, { brisk: true, front: true });
  },
};
const say = (name, line) => comms([{ who: name, say: line }], { now: true, brisk: true, front: true });
function clash(e, a){
  const p = e.group.position, q = a.group.position, c = V3((p.x + q.x) / 2, p.y + 1.7 * e.group.scale.y * 0.8, (p.z + q.z) / 2);
  SFX.saberHit(c, 1.3); sparks(c, 0xffe0c8, 14, 9, { life: 0.35, size: 0.35 }); G.shake = Math.max(G.shake, 0.3); G.hitstop = Math.max(G.hitstop, 0.05);
}
function opened(x, y, z, s, word){ floater(V3(x, y + 2.6 * s, z), word, '#ffe27a', 'key'); SFX.reward(1); }
onTold('opens', ([x, y, z, s, word]) => { if (shared.finale) opened(x, y, z, s, word); });
