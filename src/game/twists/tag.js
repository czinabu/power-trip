// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CATCH ME (the trials of Sera Quill and the Acrobat, and the Mando's Jet Ace): worn past each mark, the foe breaks off
// and makes you chase it. It springs away across the yard and waits there while a ring shuts on the floor round it. Get
// to it before the ring is shut (a touch will do, or one good hit from where you stand: a thrown blade, a shot, a Pull)
// and it's CAUGHT, wide open. Too slow and it comes down on top of you: get off the mark and it lands badly, open for a
// moment; stand there and it hits you and is away again.
//   air: the Jet Ace's way. It goes up on its jets instead, circles over you shooting, and has to be brought down: fly up
//   to it, or hit it hard enough. Leave it up there too long and it dives on you.
//   marks: [share…] of its health it breaks off at · hops: springs in one chase, at most · wait: [first, later] seconds it
//   waits (air: how long it stays up) · far: [nearest, farthest] metres it springs · touch: m · chip: the share of its
//   health in hits that brings it down from where it is · open, badly: seconds open when caught, and when it lands badly ·
//   dive: { dmg, r } · air: metres up · col · line: { … } the first chase's banner line · tag: its words over the ring
import { TW, prop, line, words, ringMesh, discMesh, ev, streak, paceOf } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, fellFoe, faceTo, hop, hopping, openSpot, heroAt, caughtAt, nearHero, worn } from './foehand.js';
import { G } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { diffTellMul } from '../../data/difficulty.js';
import { pairShot, gunsUp } from '../../enemies/beskar.js';
import { fireBolt } from '../../enemies/bolts.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { S as SFX } from '../../audio/sfx.js';
import { eventAll } from '../../audio/events.js';

const r1 = (n) => Math.round(n * 10) / 10;
export default {
  begin(){ TW.s = { phase: 0, t: 0, n: 0, hops: 0, wait: 1.7, x: 0, z: 0, mark: 0, caught: 0, next: 0, ring: null, disc: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), col = tw.col ?? 0x3ad28a;
    if (!S.ring){ S.ring = prop(ringMesh(col, 0.08, 0.95)); S.disc = prop(discMesh(col, 0.16)); }
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt);
    // the ring round it: it shuts as its patience runs out (up on its jets: round the ground under it)
    const on = S.phase === 2 && e && !e.dead;
    S.ring.visible = S.disc.visible = !!on;
    if (on){
      const p = e.group.position, k = Math.min(1, S.t / S.wait), r = tw.air ? 3.2 : 4.6 - k * 4;
      S.ring.position.set(p.x, 0.12, p.z); S.ring.scale.setScalar(Math.max(0.5, r)); S.ring.material.opacity = 0.65 + 0.3 * Math.sin(S.t * (8 + k * 16));
      S.disc.position.set(p.x, 0.09, p.z); S.disc.scale.setScalar(Math.max(0.5, r));
      if (tw.air) jets(e, dt);
      else if (Math.random() < dt * 10) burst(V3(p.x + rand(-0.5, 0.5), p.y + rand(0.2, 1.8), p.z + rand(-0.5, 0.5)), col, 1, 1.5, 1.2, 0.6);
    }
  },
  target(){ const S = TW.s; return S.phase === 1 || S.phase === 2 ? V3(S.x, 0, S.z) : null; },
  status(tw){ const S = TW.s; return S.phase === 1 || S.phase === 2 ? words(tw.tag, tw.air ? 'BRING IT DOWN' : 'CATCH HER') : null; },
  snap(){ const S = TW.s; return [S.phase, r1(S.x), r1(S.z), r1(S.t), r1(S.wait)]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[3]) > 0.4) S.t = w[3]; S.phase = w[0]; S.x = w[1]; S.z = w[2]; S.wait = w[4]; },
  done(){ const e = TW.s.foe; if (e) giveFoe(e); TW.s.phase = 0; },
  end(){ const e = TW.s.foe; if (e) giveFoe(e); },
};
function jets(e, dt){
  const p = e.group.position;
  if (Math.random() < dt * 40) burst(V3(p.x + rand(-0.2, 0.2), p.y + 0.7, p.z + rand(-0.2, 0.2)), 0xffb050, 1, 1.5, -5, 0.5);
}
function run(tw, S, e, dt){
  if (!e || e.dead){ S.phase = 0; return; }
  S.foe = e;
  if (S.phase === 0){
    if (G.gt < S.next || !ready(e) || !worn(S, e, tw.marks || [0.78, 0.5, 0.25])) return;
    S.hops = 0; S.n++;
    if (S.n === 1) showBanner(words(tw.name, tw.air ? 'UP IT GOES' : 'KEEP UP'), line(tw), 3.4, { twist: 1, kicker: words(tw.kicker, 'TRIAL') });
    spring(tw, S, e);
    return;
  }
  // knocked out of it by something you threw at it (a Pull, a grapple, a blast): that counts
  if (S.phase !== 3 && !ours(e)){ caught(tw, S, e); return; }
  if (S.phase === 1){   // springing away
    if (hopping(e, dt)) return;
    S.phase = 2; S.t = 0; S.hp = e.hp; S.shot = 0.7;
    S.wait = (tw.wait || (tw.air ? [8, 7] : [2.3, 1.7]))[S.n > 1 || S.hops > 1 ? 1 : 0] * diffTellMul();
    if (!tw.air) eventAll('perch', e.group.position);
  } else if (S.phase === 2){
    const h = nearHero(e), hp = h.pos, p = e.group.position;
    faceTo(e, hp.x, hp.z, dt);
    if (tw.air) strafe(tw, S, e, hp, dt);
    if (heroAt(e, tw.touch ?? 2.9, tw.air ? 1.9 : 2.6) || S.hp - e.hp >= e.maxHp * (tw.chip ?? 0.045)){ caught(tw, S, e); return; }
    if (S.t < S.wait) return;
    // too slow: it comes down on you. The mark is where you stand (and where you're going, a little)
    const D = tw.dive || {}, v = paceOf(h), fuse = tw.air ? 0.95 : 0.8;
    S.phase = 3; S.t = 0; S.dive = { x: hp.x + v.x * 0.15, z: hp.z + v.z * 0.15, r: D.r ?? 2.6 };
    ev('blast', { x: r1(S.dive.x), z: r1(S.dive.z), r: S.dive.r, fuse, dmg: D.dmg ?? 18, col: tw.col ?? 0x3ad28a, as: 'area' });
    const dx = p.x - S.dive.x, dz = p.z - S.dive.z, l = Math.hypot(dx, dz) || 1;   // (down beside you, not inside you)
    hop(e, S.dive.x + dx / l * 1.1, S.dive.z + dz / l * 1.1, fuse, tw.air ? 0.8 : 4.2);
    floater(V3(p.x, p.y + 2.3, p.z), 'TOO SLOW', '#ff9a7a', 'key'); S.at = G.gt + fuse - 0.12;   // (its landing, not a shot of its that was already on the way)
  } else if (S.phase === 3){   // coming down on you
    if (hopping(e, dt)) return;
    if (S.t < (S.rest || 0) + 0.02) return;
    if (!ours(e)){ S.phase = 0; giveFoe(e); return; }
    if (!caughtAt(S.dive.x, S.dive.z, S.dive.r, S.at)){ openFoe(e, tw.badly ?? 1.4, 'LANDED BADLY'); over(S); return; }
    if (S.hops < (tw.hops ?? 3)) spring(tw, S, e);
    else { giveFoe(e, 0.2); over(S); }
  }
}
function spring(tw, S, e){
  const h = nearHero(e), hp = h.pos, p = e.group.position, far = tw.far || [8, 11];
  takeFoe(e); S.hops++; S.phase = 1; S.t = 0;
  // somewhere across the yard you can get to, and not the way it was already going to be
  const c = tw.air ? { x: p.x, z: p.z } : openSpot(hp.x, hp.z, far[0], far[1], (x, z) => Math.max(0, 6 - Math.hypot(x - p.x, z - p.z)) + Math.random() * 3);
  S.x = c.x; S.z = c.z; S.a = Math.atan2(p.x - hp.x, p.z - hp.z); S.dir = Math.random() < 0.5 ? 1 : -1;
  faceTo(e, c.x, c.z);
  hop(e, c.x, c.z, tw.air ? 0.7 : 0.62, tw.air ? 0 : 3.4, tw.air || 0);
  if (tw.air) SFX.jetIgnite();
  streak(p.x, p.y + 1, p.z, V3(c.x - p.x, 1.5, c.z - p.z).normalize(), tw.col ?? 0x3ad28a, 6);
}
// up on its jets: round and round over you, a shot at a time
function strafe(tw, S, e, hp, dt){
  const p = e.group.position, far = tw.far || [6, 8];
  S.a += S.dir * dt * 0.75;
  const x = hp.x + Math.sin(S.a) * far[0], z = hp.z + Math.cos(S.a) * far[0], k = Math.min(1, dt * 1.6);
  p.x += (x - p.x) * k; p.z += (z - p.z) * k; e.flipY = tw.air + Math.sin(S.t * 2.2) * 0.35; e.legMode = 'air';
  S.x = p.x; S.z = p.z; gunsUp(e, dt);   // (a pistol in each hand: enemies/beskar.js)
  if ((S.shot -= dt) > 0) return;
  S.shot = rand(0.8, 1.15) * diffTellMul();
  if (pairShot(e, hp, 24, tw.shot ?? 8)) return;
  const from = V3(p.x, p.y + 1.4, p.z), dir = V3(hp.x - p.x, hp.y + 1.1 - from.y, hp.z - p.z).normalize();
  fireBolt(from, dir, 24, (tw.shot ?? 8), false, false, e);
}
function caught(tw, S, e){
  S.caught++;
  if (tw.air) fellFoe(e, 1.7, 'BROUGHT DOWN'); else openFoe(e, tw.open ?? 2.4, 'CAUGHT');
  over(S);
}
function over(S){ S.phase = 0; S.t = 0; S.next = G.gt + 5; }
