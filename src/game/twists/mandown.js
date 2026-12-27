// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MAN DOWN (Brothers in Arms, holding the gallery): the Captain stands out in the open to watch the drill, and partway
// through it he lies down where he is and calls himself hit. The drill clock stops until somebody goes out there, gets
// him on his feet and walks him back to the line at a wounded man's pace. The droids don't stop. He does it again later,
// from further off.
//   Ways to answer: go yourself while the squad holds the gallery · send the squad to him (H) and hold it yourself, and
//   call them back once he's up · break the wave first, then go.
//   marks: [frac…] the hold's progress he goes down at · spots: [[x, z]…] where · home: [x, z, r] the line he's brought back
//   to · time: s of work to get him up · pace: m/s he can walk · bonus: s the clock gains when he's back ·
//   line: { … } the first one's banner line · more: the next one's
import { TW, prop, unprop, line, words, ringMesh, puffAt, heroes } from './kit.js';
import { G } from '../../state.js';
import { V3, clamp, dampToward } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { S as SFX } from '../../audio/sfx.js';
import { eventAll } from '../../audio/events.js';
import { groundAt, collideSolids, findClearSpawn } from '../../world/collision.js';
import { navRoute } from '../../enemies/nav.js';
import { updateLegs } from '../../enemies/gait.js';
import { allies, squadIn, squadWanted } from '../../allies/squad.js';
import { offerWork, takeWork } from '../handwork.js';
import { HAND } from '../../data/handwork.js';
import { makeFigure, stepFigure, dropFigure } from '../cast.js';
import { borrowSet, returnSet } from '../onset.js';

const NAME = 'THE CAPTAIN', LEASH = 5, REACH = 2.2;
const WATCH = 0, DOWN = 1, UP = 2, BACK = 3, OUT = 4;   // watching from the open · down · walking back with somebody · on the line · going out again

function body(S, x, z){
  if (S.F) return S.F;
  S.F = borrowSet(NAME);   // (he's here already, hanging back since the chapter opened)
  if (S.F) S.lent = true; else S.F = makeFigure(NAME, x, z, Math.PI);
  if (S.F) S.F.g.position.set(x, groundAt(x, z, 3.2), z);
  return S.F;
}
// the legs and the lean of a man who's down, or hurt and walking
function pose(S, dt){
  const F = S.F;
  if (!F) return;
  const g = F.g, lying = S.p === DOWN ? 1 - 0.55 * clamp(S.w, 0, 1) : 0;
  if (S.lie > 0.02 || lying){
    S.lie = dampToward(S.lie, lying, dt, lying > S.lie ? 7 : 5);
    g.rotation.x = -1.48 * S.lie; g.position.y = groundAt(g.position.x, g.position.z, 3) + 0.24 * S.lie;
    updateLegs(F, g, dt, 'off');
    return;
  }
  S.lie = 0;
  if (S.p === UP){
    g.rotation.x = 0.16; g.rotation.z = Math.sin(TW.t * 5) * 0.07;
    g.position.y = groundAt(g.position.x, g.position.z, g.position.y + 0.6);
    updateLegs(F, g, dt, 'walk');
    return;
  }
  g.rotation.x = 0; g.rotation.z = 0;
  if (S.p === OUT){ g.position.y = groundAt(g.position.x, g.position.z, g.position.y + 0.6); updateLegs(F, g, dt, 'ground'); return; }
  F.look = heroes().reduce((b, h) => !b || Math.hypot(h.pos.x - g.position.x, h.pos.z - g.position.z) < Math.hypot(b.x - g.position.x, b.z - g.position.z) ? h.pos : b, null);
  stepFigure(F, dt);
}
const turn = (g, x, z, dt) => { const w = Math.atan2(x - g.position.x, z - g.position.z), d = Math.atan2(Math.sin(w - g.rotation.y), Math.cos(w - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * 7); };
// who he leans on: the nearest hero, or a squadmate, close enough to have hold of him
function leader(p){
  let best = null, bd = LEASH;
  for (const h of heroes()){ const d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d < bd){ bd = d; best = h.pos; } }
  if (!best) for (const a of allies){ if (a.state === 'down') continue; const q = a.group.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd){ bd = d; best = q; } }
  return best;
}

export default {
  begin(tw){ const [x, z] = tw.spots[0]; TW.s = { p: WATCH, i: 0, w: 0, lie: 0, x, z, ring: null }; body(TW.s, x, z); },
  update(tw, dt, ctx){
    const S = TW.s, F = S.F;
    if (!F) return;
    const p = F.g.position;
    if (ctx.guest){   // (his place is the host's; the pose is worked out here)
      if (S.gx != null){ const k = Math.min(1, dt * 8), dx = S.gx - p.x, dz = S.gz - p.z; if (Math.hypot(dx, dz) > 6){ p.x = S.gx; p.z = S.gz; } else { p.x += dx * k; p.z += dz * k; } if (S.p !== WATCH) F.g.rotation.y = S.gy; }
    } else this.host(tw, dt, ctx, S, F, p);
    pose(S, dt);
    // a ring round him while he's down, filling as he's got up
    if (S.p === DOWN){
      if (!S.ring) S.ring = prop(ringMesh(0xff8a4a, 0.14, 0.9));
      S.ring.position.set(p.x, groundAt(p.x, p.z, 3) + 0.08, p.z); S.ring.scale.setScalar(1.7 + Math.sin(TW.t * 6) * 0.12);
    } else if (S.ring){ unprop(S.ring); S.ring = null; }
  },
  host(tw, dt, ctx, S, F, p){
    const [hx, hz, hr] = tw.home;
    if (S.p === WATCH || S.p === BACK || S.p === OUT){
      const due = S.i < tw.marks.length && (ctx.frac || 0) >= tw.marks[S.i];
      // between the two he goes back out into the open, to the next spot
      if (S.p === BACK && (S.t += dt) > 3 && S.i < tw.marks.length){
        const [x, z] = tw.spots[S.i % tw.spots.length];
        S.path = navRoute(p.x, p.z, x, z) || [[x, z]]; S.p = OUT;
      }
      if (S.p === OUT){
        const t = S.path[0], d = t ? Math.hypot(t[0] - p.x, t[1] - p.z) : 0;
        if (!t) S.p = WATCH;
        else if (d < 0.4) S.path.shift();
        else { const v = Math.min(d, 3.8 * dt); p.x += (t[0] - p.x) / d * v; p.z += (t[1] - p.z) / d * v; turn(F.g, t[0], t[1], dt); }
      }
      if (due && (S.p !== BACK) && Math.hypot(p.x - hx, p.z - hz) > hr + 3){
        S.p = DOWN; S.w = 0; F.look = null;
        const c = findClearSpawn(p.x, p.z, 0.8); p.x = c.x; p.z = c.z;
        eventAll('fallen', V3(p.x, 0.5, p.z)); puffAt(p.x, p.z, 0xb0a898, 6);
        if (!S.i++) showBanner('MAN DOWN', line(tw), 4, { twist: 1, kicker: NAME });
        else showBanner('MAN DOWN AGAIN', words(tw.more), 3, { twist: 1, kicker: NAME });
      }
    } else if (S.p === DOWN){
      const id = 'md' + S.i, by = heroes().some(h => Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < REACH), mate = squadIn(p.x, p.z, REACH + 0.8), time = tw.time ?? 2.2;
      if (!by) squadWanted(p.x, p.z, REACH);
      offerWork({ id, x: p.x, z: p.z, r: REACH, kind: 'beat', what: 'up' });
      const done = takeWork(id);
      S.w = Math.max(0, S.w + ((by ? HAND.idle * dt : 0) + (mate ? HAND.idle * dt : 0) + done) / time - (by || mate ? 0 : dt * 0.1));
      if (S.w >= 1){
        S.p = UP; S.w = 1;
        floater(V3(p.x, 2.2, p.z), 'ON HIS FEET · WALK HIM BACK', '#7bffae', 'key'); SFX.reward(0);
      }
    } else if (S.p === UP){
      const L = leader(p);
      S.alone = !L;
      if (L){
        const dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d > 1.15){ const v = Math.min(d - 1.1, (tw.pace ?? 3.6) * dt); p.x += dx / d * v; p.z += dz / d * v; collideSolids(p, 0.45, false); }
        turn(F.g, L.x, L.z, dt);
      }
      S.far = Math.max(0, Math.hypot(p.x - hx, p.z - hz) - hr);
      if (!S.far){
        S.p = BACK; S.t = 0;
        showBanner('', words(tw.back, 'NOBODY GETS LEFT OUT THERE'), 2);
        SFX.reward(1);
        const s = ctx.s;
        if (s && s.prog != null && tw.bonus){ s.prog = Math.min(ctx.o.time * 0.97, s.prog + tw.bonus); floater(V3(p.x, 2.4, p.z), '+' + tw.bonus + ' S ON THE CLOCK', '#7bffae'); }
      }
    }
  },
  gate(){
    const S = TW.s;
    if (S.p !== DOWN && S.p !== UP || !S.F) return null;
    const p = S.F.g.position, d = heroes().reduce((b, h) => Math.min(b, Math.hypot(h.pos.x - p.x, h.pos.z - p.z)), 99);
    return { rate: 0, warn: true, status: S.p === DOWN ? 'MAN DOWN · ' + (d < REACH ? 'GET HIM UP' : 'GO TO HIM' + (G.hero === 'trooper' ? ', OR SEND THE SQUAD (H)' : '') + ' · ' + Math.round(d) + ' M')
      : S.alone ? 'HE CAN\'T WALK ALONE · GO BACK FOR HIM' : 'WALK HIM BACK TO THE LINE · ' + Math.ceil(S.far ?? 0) + ' M' };
  },
  target(tw){
    const S = TW.s, F = S.F;
    if (!F || (S.p !== DOWN && S.p !== UP)) return null;
    return S.p === DOWN || S.alone ? V3(F.g.position.x, 0, F.g.position.z) : V3(tw.home[0], 0, tw.home[1]);
  },
  snap(){ const S = TW.s, g = S.F && S.F.g; return g ? [S.p, Math.round(g.position.x * 100) / 100, Math.round(g.position.z * 100) / 100, Math.round(g.rotation.y * 100) / 100, Math.round(S.w * 100) / 100, S.i, S.alone ? 1 : 0] : null; },
  sync(tw, w){ const S = TW.s; S.p = w[0]; S.gx = w[1]; S.gz = w[2]; S.gy = w[3]; S.w = w[4]; S.i = w[5]; S.alone = !!w[6]; },
  done(){ const S = TW.s; if (S.F){ S.p = BACK; S.t = -99; } },
  end(){
    const S = TW.s, F = S.F;
    if (!F) return;
    F.g.rotation.x = 0; F.g.rotation.z = 0;
    if (S.lent) returnSet(F); else dropFigure(F);
    S.F = null;
  },
};
