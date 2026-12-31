// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WALK OUT (Vael's Chains): Vael is free, but he can barely walk, and he won't leave before the last child. He goes
// out behind the line, slow, at its tail. The hold's zone rides on the line (game/mission.js followLine), so he is in
// the stand you're walking out; a line that doesn't walk out (escort: false) makes him the zone instead. When the hold
// stalls (foes on him and you away) he stops where he is and waits for you. He has a blade again, and he uses it: he
// guards the children's backs from where the walk has him (allies/guardian.js).
//   path: [[x, z]…] the way he walks (the hold's zone follows him along it as its progress climbs) · who: the cast name
//   of the one walking (data/cast.js) · line: { jedi } the banner's line
import { TW, line } from './kit.js';
import { enemies } from '../../state.js';
import { showBanner } from '../../ui/banners.js';
import { meetAlly } from '../codex.js';
import { CIV } from '../civilians.js';
import { makeGuardian, stepGuardian, dropGuardian, guardianWire } from '../../allies/guardian.js';
import { GUARDIANS } from '../../data/hero-allies.js';

function along(P, f){
  let len = 0; const seg = [];
  for (let i = 0; i < P.length - 1; i++){ const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(l); len += l; }
  let d = Math.max(0, Math.min(1, f)) * len;
  for (let i = 0; i < seg.length; i++){
    if (d <= seg[i] || i === seg.length - 1){ const t = Math.min(1, d / (seg[i] || 1)); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t, Math.atan2(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])]; }
    d -= seg[i];
  }
  return [P[0][0], P[0][1], 0];
}
export default {
  cast: tw => [GUARDIANS[tw.who || 'MASTER VAEL']],   // (made with the map: allies/hero-ally.js readyAllies)
  begin(){ TW.s = { A: null, said: false, x: null, z: null, net: null }; },
  update(tw, dt, ctx){
    // a line walking the whole way (game/mission.js): he comes out behind the last of them, so he's in the line you guard
    const L = ctx.line, tail = L && L.kids[L.kids.length - 1];
    const f = ctx.frac || 0, S = TW.s, [x, z, yaw] = tail ? along(L.path, Math.max(0, tail.d - L.gap) / L.len) : along(tw.path, f);
    if (!S.A){ const who = tw.who || 'MASTER VAEL'; S.A = makeGuardian(who, x, z, yaw); meetAlly(who); }
    const p = S.A.group.position, w = ctx.guest && S.net, k = w ? 1 - Math.exp(-10 * dt) : 1;   // (a guest's: where the host has him, so his cuts land where they show)
    p.x += ((w ? w[1] : x) - p.x) * k; p.z += ((w ? w[2] : z) - p.z) * k;
    stepGuardian(S.A, dt, yaw, ctx.guest, w ? w[0] : null);
    if (!ctx.guest) CIV.list.push(S.A.civ);
    TW.k = 0;
    if (!S.said && !ctx.guest){ S.said = true; showBanner('VAEL WALKS OUT', line(tw), 4, { twist: 1, kicker: 'THE HOLD MOVES' }); }
    if (ctx.guest || !ctx.o || !ctx.s || !ctx.s.zone || L) return;   // (walking with the line: the zone rides on the line)
    // the hold's zone is where he is: the objective reads o.at every frame, and the foes marching on it turn with it
    if (S.x === null || Math.hypot(x - S.x, z - S.z) > 0.02){
      S.x = x; S.z = z;
      ctx.o.at = [x, z];
      ctx.s.zone.position.set(x, 0, z);
      for (const e of enemies) if (e.goal && e.goal.pos) e.goal.pos.set(x, 0, z);
    }
  },
  // co-op: his last move and where he is, so the guest's screen shows the same cut (allies/guardian.js)
  snap(){ const A = TW.s.A, p = A && A.group.position; return A ? [guardianWire(A), Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100] : null; },
  sync(tw, w){ TW.s.net = w; },
  end(){ if (TW.s.A){ dropGuardian(TW.s.A); TW.s.A = null; } },
};
