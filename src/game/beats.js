// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* BEATS: a short piece of the story told on the field, with the hero in it, as a list of data (his trail: data/trail.js;
   the way home: data/homecoming.js). One beat plays after another, and each may have
     say, who, rival   a line: it is up for as long as it takes to read, and `gap` s after it
     for               at least this many seconds
     shot              cut to one of the piece's lenses: { from, to, fov, push } in its own frame, and it eases `push` of the way in
     act               ask the piece's own code for something
     ask               put a prompt up (game/handwork.js HAND_WORDS) and wait there for it, up to `for` s: then it goes on by itself
   Whoever plays them keeps the clock and its own place in the list, S: { t, i, shot, shotT, shotD } (i from -1), so a co-op
   guest can be sent the host's clock and be wherever that is. */

import * as THREE from 'three';
import { clamp } from '../utils.js';
import { briskFor } from './story.js';

// the list with every beat's own time in it: { beats: [{ …, t0, t1 }], end }
export function layBeats(list, gap = 0){
  let t = 0;
  const beats = list.map(b => { const q = { ...b, t0: t }; t += Math.max(b.for || 0, b.say ? briskFor(b.say) + (b.gap ?? gap) : 0) || 1; q.t1 = t; return q; });
  return { beats, end: t };
}
// every beat the clock has come to, one at a time, however far it has jumped
export function stepBeats(P, S, each){
  let to = P.beats.findIndex(b => S.t < b.t1); if (to < 0) to = P.beats.length - 1;
  while (S.i < to){
    const b = P.beats[++S.i];
    if (b.shot){ S.shot = b.shot; S.shotT = b.t0; const next = P.beats.find((q, k) => k > S.i && q.shot); S.shotD = (next ? next.t0 : P.end) - b.t0; }
    each(b);
  }
}
// a point in a piece's own frame A: { x, y, z, yaw }, in the world: +z out of it toward whoever is looking at it, +x to their right
export function inFrame(A, x, y, z, out = new THREE.Vector3()){
  const c = Math.cos(A.yaw), s = Math.sin(A.yaw); return out.set(A.x + x * c + z * s, A.y + y, A.z - x * s + z * c);
}
// the lens on one of its shots: never quite still, and never going anywhere
const _pos = new THREE.Vector3(), _look = new THREE.Vector3();
export function lensTo(camera, A, s, S){
  inFrame(A, ...s.from, _pos); inFrame(A, ...s.to, _look);
  _pos.lerp(_look, (s.push ?? 0.05) * clamp((S.t - S.shotT) / Math.max(1, S.shotD), 0, 1));
  camera.position.copy(_pos); camera.up.set(0, 1, 0); camera.lookAt(_look);
  const fov = s.fov || 50; if (Math.abs(camera.fov - fov) > 0.05){ camera.fov = fov; camera.updateProjectionMatrix(); }
}
