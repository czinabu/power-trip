// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TURN OF A BOSS'S FIGHT, SHOWN — the blow that ends a phase puts him on a knee (boss/finale.js BEAT, with `clear: true` in his
// `beat`), and what he does there before he is up again is shown side-on, in a short staged shot (data/killcam.js `dark`), while
// nothing can land on anyone. (Darth Vexis's turns change the room, and have shots of their own: boss/vexis-turns.js)
//   his look:  beatStart → turnShot(e, M.next, true, T) · beatPose → turnShotPose(e) · frame and guestFrame → turnShotFrame(e, dt) · defeatStart and teardown →
//              turnShotDrop() · netFx → turnShotNet(m, e, T)
//   T[p]:      the turn into phase p: { cut: s after the blow the view cuts to it, kind: another shot than `dark`, acts: [[s, fn(e, host)], …] what happens, once each,
//              pose(e, t, dt, host): his body in it, every frame }
// With the KILL CAM setting off, or no room for the lens, it all happens just the same in the play view. Co-op: the host says when.

import { clamp } from '../utils.js';
import { CLEAR } from '../data/stand-clear.js';
import { cutClear, holdOff, letNear, landing } from './stand-clear.js';
import { killCam, stagedOn } from '../engine/killcam.js';
import { finisherSpent } from '../player/jedi/finisher.js';
import { hooks } from '../net/run.js';

const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
let U = null;   // { e, p, host, D: his T[p], B: his beat's times, t: s since the blow, cut, done: how many acts have been }

export function turnShot(e, p, host, T, B){
  turnShotDrop();
  if (!T[p]) return;
  U = { e, p, host, D: T[p], B, t: 0, cut: false, done: 0 };
  finisherSpent(e);
}
export function turnShotDrop(){
  if (U){ letNear(U.e); U.e.kneelOne = 0; if (!U.host){ U.e.kneel = 0; U.e.legMode = null; U.e.upperMode = null; } }
  U = null;
}
export function turnShotFrame(e, dt){
  if (!U || U.e !== e) return;
  const { D, B } = U, t = U.t += dt;
  if (!U.cut && t >= D.cut){
    U.cut = true; cutClear(e, CLEAR.turn, () => killCam(U.D.kind || 'dark', e), 'guard');
    if (U.host && hooks.fin) hooks.fin({ k: 'turn', n: e.nid, p: U.p, ...stands(e) });
  }
  while (U.done < D.acts.length && t >= D.acts[U.done][0]) D.acts[U.done++][1](e, U.host);
  if (!U.cut || stagedOn()) holdOff(e, CLEAR.turn, t, U.cut); else letNear(e);   // (nobody follows him in as he goes back, nor stands in reach of him in the picture)
  if (!U.host){ e.legMode = 'off'; e.upperMode = 'off'; e.kneel = ss(0, 0.35, t) * (1 - ss(B.kneel, B.kneel + B.rise * 0.6, t)); }   // (only where he is comes from the host)
  if (!U.host) turnShotPose(e, dt);
  if (t > B.kneel + B.rise) turnShotDrop();
}
// his body in it, over the beat's own pose (his look's beatPose; on a partner's screen, turnShotFrame)
export function turnShotPose(e, dt = 1 / 60){ if (!U || U.e !== e) return; e.kneelOne = e.kneel; if (U.D.pose) U.D.pose(e, U.t, dt, U.host); }
export function turnShotNet(m, e, T, B){
  if (m.k !== 'turn' || !e || !T[m.p]) return;
  turnShot(e, m.p, false, T, B); U.cut = true; U.t = U.D.cut;
  cutTo(m, e, () => killCam(U.D.kind || 'dark', e), 'guard');
}
// where the blow has driven him to by the cut (host), and him stood there in the shot of it, on a screen where he would still be sliding back
export const stands = (e) => { const p = landing(e); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; };
export function cutTo(m, e, ask, pose){
  const g = e.group.position, x = g.x, z = g.z, there = Number.isFinite(m.x) && Number.isFinite(m.z);
  if (there){ g.x = m.x; g.z = m.z; }
  if (!cutClear(e, CLEAR.turn, ask, pose)){ g.x = x; g.z = z; } else if (there && e.want){ e.want.pos.x = m.x; e.want.pos.z = m.z; }
}
