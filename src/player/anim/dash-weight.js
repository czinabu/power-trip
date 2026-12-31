// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WEIGHT IN A STEP OR A DASH. The game throws him to full speed in one frame and he is safe from that frame on; nothing of
   that changes. But a body isn't thrown: it leans into the push, comes away over a few frames, and its chest and head come after
   its hips. So the hero as he is SHOWN leaves the mark a moment behind where he is, and has caught up long before he lands (the
   camera, his hits and what hits him go by where he is). His trunk swings against each push and each landing, his eyes staying level.

   Laid on once the move is posed and before the boots (anim/dash-feet.js), and taken off first thing in the next frame. It runs
   on past the end of the move until it has died away, whatever he does next. */

import { clamp } from '../../utils.js';
import { player } from '../../state.js';
import { DASH_WEIGHT as C } from '../../data/dash-feet.js';

export function weightStart(fl){
  // (from where he stood a frame ago: by now the game has already moved him by one. One move into the next: from where he is shown)
  const g = player.group.position, o = player._dashW, f0 = C.hang, P = player._stood, near = P && Math.hypot(g.x - P.x, g.z - P.z) < 1.2, x = near ? P.x : g.x, z = near ? P.z : g.z;
  const sx = o ? o.ox : 0, sz = o ? o.oz : 0;
  player._dashW = { t: 0, tau: fl.far ? C.dash : C.step, x: x + sx / f0, z: z + sz / f0, ox: sx, oz: sz, px: 0, pz: 0, vx: o ? o.vx : near ? P.vx : 0, vz: o ? o.vz : near ? P.vz : 0, lx: x + sx, lz: z + sz,
    y: near ? P.y : g.y, up: fl.evade ? C.spring : null, py: 0,   // (thrown up all at once by the game: his legs are seen to give and drive him off the floor)
    n: fl.wall || null,   // (kicked off a wall it is only the way out from it that is new: along it he goes on as he ran)
    a: o ? o.a : 0, av: o ? o.av : 0, b: o ? o.b : 0, bv: o ? o.bv : 0, on: false, x1: 0, z1: 0, h1: 0, h2: 0, still: 0 };
}

export function weightOff(R, vis){
  const W = player._dashW; if (!W || !W.on) return;
  W.on = false;
  vis.position.x -= W.px; vis.position.z -= W.pz; vis.position.y -= W.py;
  R.torso.rotation.x -= W.x1; R.torso.rotation.z -= W.z1; R.head.rotation.x -= W.h1; R.head.rotation.z -= W.h2;
}

export function dashWeight(dt, R, vis){
  const W = player._dashW, g = player.group.position, P = player._stood || (player._stood = { x: g.x, y: g.y, z: g.z, vx: 0, vz: 0 });
  if (dt > 0){ P.vx = (g.x - P.x) / dt; P.vz = (g.z - P.z) / dt; P.x = g.x; P.y = g.y; P.z = g.z; }
  if (!W) return;
  const a = player.group.rotation.y, c = Math.cos(a), s = Math.sin(a);
  W.t += dt;
  const f = C.hang * Math.exp(-((W.t / W.tau) ** 2));
  W.ox = -(g.x - W.x) * f; W.oz = -(g.z - W.z) * f;
  if (W.n){ const o = W.ox * W.n.x + W.oz * W.n.z; W.ox = W.n.x * o; W.oz = W.n.z * o; }
  const far = Math.hypot(W.ox, W.oz); if (far > C.most){ W.ox *= C.most / far; W.oz *= C.most / far; }
  // how he is seen to move, and the push that takes: his trunk is left behind by it and comes after
  if (dt > 0){
    const x = g.x + W.ox, z = g.z + W.oz, vx = (x - W.lx) / dt, vz = (z - W.lz) / dt, k = 1 - Math.exp(-C.smooth * dt);
    if (Math.hypot(vx, vz) < 60){
      const nx = W.vx + (vx - W.vx) * k, nz = W.vz + (vz - W.vz) * k, ax = (nx - W.vx) / dt, az = (nz - W.vz) / dt; W.vx = nx; W.vz = nz;
      const fwd = ax * s + az * c, side = ax * c - az * s;   // (+ side: to his left as he is seen from behind, the way the rig leans for +)
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++){
        W.av += (-C.swing * fwd - W.a * C.stiff - W.av * C.damp) * h; W.a += W.av * h;
        W.bv += (-C.swing * side - W.b * C.stiff - W.bv * C.damp) * h; W.b += W.bv * h;
      }
    }
    W.lx = x; W.lz = z;
  }
  W.px = W.ox * c - W.oz * s; W.pz = W.ox * s + W.oz * c;
  if (W.up){ const U = W.up; W.py = -Math.max(0, g.y - W.y) * U.hang * Math.exp(-((W.t / U.time) ** 2)) - (W.t < U.dip[1] ? U.dip[0] * Math.sin(Math.PI * W.t / U.dip[1]) : 0); }
  vis.position.x += W.px; vis.position.z += W.pz; vis.position.y += W.py;
  const x1 = clamp(W.a, -C.lean, C.lean), z1 = clamp(W.b, -C.lean, C.lean);
  W.x1 = x1; W.z1 = z1; W.h1 = -x1 * C.level; W.h2 = -z1 * C.level;
  R.torso.rotation.x += W.x1; R.torso.rotation.z += W.z1; R.head.rotation.x += W.h1; R.head.rotation.z += W.h2;
  W.on = true;
  if (W.t > 0.9 || W.t > 0.2 && !player.flip && Math.abs(W.a) + Math.abs(W.b) < 0.004 && Math.abs(W.av) + Math.abs(W.bv) < 0.05){ W.still += dt; if (W.still > 0.1){ weightOff(R, vis); player._dashW = null; } } else W.still = 0;
}
