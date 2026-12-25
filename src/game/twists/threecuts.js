// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THREE CUTS (the trial of the Knight: General Kast, the clan champion): the way her army tested a new blade. Worn past
// each mark she steps back, salutes, and gives you three cuts, each one called before it comes: from your right, your
// left or above. Parry one, or slip it, and it's clean; hold a block and it only counts for half; take it and it doesn't
// count at all. She doesn't flinch while she's giving them (hit her now and most of it is wasted), and when the third is
// done she stands open for as long as you earned.
//   marks: [share…] of its health it salutes at · wind: [s, s, s] each cut's wind-up · call: seconds between the call and the
//   blade moving · open: seconds open for each clean one · ward: × the damage it takes while it gives them · name, kicker,
//   line: the first salute's banner · well: what it says if you take none of the three
import { TW, line, words } from './kit.js';
import { ready, takeFoe, giveFoe, openFoe, faceTo, hop, hopping, openSpot, nearHero, worn } from './foehand.js';
import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { quickStrike, windupPose } from '../../enemies/duel.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { sparks } from '../../fx/ink.js';
import { heard } from '../../audio/voices.js';
import { eventAll } from '../../audio/events.js';

const CALL = { R: 'FROM YOUR RIGHT', L: 'FROM YOUR LEFT', H: 'FROM ABOVE' }, ORDERS = ['RLH', 'LRH', 'HRL', 'HLR', 'RHL', 'LHR'];
const SWING = { windup: 1, strike: 1 };
export default {
  begin(){ TW.s = { phase: 0, t: 0, k: 0, n: 0, mark: 0, next: 0, clean: 0, order: 'RLH', said: '', call: '' }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe();
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt);
    // the call, on every screen: over its head, before the blade moves
    if (e && S.call !== S.said){
      S.said = S.call;
      if (S.call){ const p = e.group.position; floater(V3(p.x, p.y + 2.5 * e.group.scale.y, p.z), CALL[S.call.slice(-1)], '#ffe27a', 'key'); heard(e.group, 'CUT', '', S.call.endsWith('H') ? 1.25 : 0.82); }
    }
  },
  status(tw){ const S = TW.s; return S.phase > 1 ? words(tw.tag, 'PARRY OR SLIP EACH CUT') : null; },
  snap(){ return [TW.s.phase, TW.s.call]; },
  sync(tw, w){ TW.s.phase = w[0]; TW.s.call = w[1]; },
  done(){ const e = TW.s.foe; if (e) giveFoe(e); TW.s.phase = 0; },
  end(){ const e = TW.s.foe; if (e) giveFoe(e); },
};
const HELD = (tw) => ({ hyper: true, ward: tw.ward ?? 0.35 });
function run(tw, S, e, dt){
  if (!e || e.dead){ S.phase = 0; S.call = ''; return; }
  S.foe = e;
  const h = nearHero(e), hp = h.pos, p = e.group.position, dist = Math.hypot(hp.x - p.x, hp.z - p.z);
  switch (S.phase){
    case 0: {
      if (G.gt < S.next || !ready(e) || !worn(S, e, tw.marks || [0.74, 0.4])) return;
      // it steps back out of the fight, facing you
      takeFoe(e, HELD(tw));
      const a = Math.atan2(p.x - hp.x, p.z - hp.z), c = openSpot(hp.x, hp.z, 5, 6.5, (x, z) => { const d = Math.atan2(x - hp.x, z - hp.z) - a; return 1 - Math.cos(d); });
      hop(e, c.x, c.z, 0.5, 0.9);
      S.phase = 1; S.t = 0; S.n++; S.k = 0; S.clean = 0; S.order = ORDERS[Math.floor(Math.random() * ORDERS.length)];
      return;
    }
    case 1:
      faceTo(e, hp.x, hp.z, dt, 16);
      if (hopping(e, dt)) return;
      S.phase = 2; S.t = 0;
      if (S.n === 1) showBanner(words(tw.name, 'THREE CUTS'), line(tw), 3.4, { twist: 1, kicker: words(tw.kicker, 'A SALUTE') });
      else showBanner('', words(tw.again, 'THREE MORE'), 1.6);
      return;
    case 2: {   // the salute: blade up before its face, a glint, and down
      faceTo(e, hp.x, hp.z, dt);
      const T = S.n === 1 ? 2.0 : 1.2, u = Math.min(1, S.t / T), up = Math.sin(Math.min(1, u * 1.25) * Math.PI);
      salute(e, up);
      if (!S.glint && u > 0.35){ S.glint = true; sparks(V3(p.x, p.y + 2.4 * e.group.scale.y, p.z), 0xffffff, 5, 6, { life: 0.35, size: 0.25 }); eventAll('salute', V3(p.x, p.y + 1.8, p.z)); }
      if (S.t < T) return;
      S.glint = false; next(S);
      return;
    }
    case 3: {   // the call, and it closes on you
      if (e.state !== 'sig'){ if (SWING[e.state] || e.state === 'chase' || e.state === 'recover') takeFoe(e, HELD(tw)); else { over(S, e); return; } }
      faceTo(e, hp.x, hp.z, dt);
      const reach = (e.t.range || 2.6) * 0.8, k = Math.min(1, S.t / (tw.call ?? 0.5));
      drawn(e, S.order[S.k], k);
      if (dist > reach){ const v = Math.min((dist - reach) / Math.max(dt, 1e-3), 9.5) * dt / (dist || 1); p.x += (hp.x - p.x) * v; p.z += (hp.z - p.z) * v; }
      if (S.t < (tw.call ?? 0.5) || (dist > reach + 0.6 && S.t < 2.6)) return;
      if (dist > reach + 2.5){ showBanner('', 'YOU WALKED AWAY', 1.6); giveFoe(e, 0.4); over(S, e); return; }   // (you walked away from it)
      // the cut: a real one, on the line it called
      const w = (tw.wind || [0.62, 0.55, 0.5])[S.k] * diffTellMul();
      e.cutRes = null;
      quickStrike(e, w);
      const pl = e.plan;
      if (pl) Object.assign(pl, { side: S.order[S.k], cut: null, c: null, hitK: 0.5, swingMul: 1, dmg: 1, fin: false, chain: 0, feint: false, hold: 0, thrust: false });
      e.lastSide = S.order[S.k]; e.hyper = true; e.ward = tw.ward ?? 0.35;
      S.phase = 4; S.t = 0;
      return;
    }
    case 4: {   // the blade's own: the duel's rules decide it (block, parry, dodge, clash or a hit)
      if (SWING[e.state] && S.t < 4) return;
      if (e.state === 'lock'){ S.t = 0; return; }   // (blade to blade: when it's settled)
      if (e.state === 'stagger' || e.state === 'knockdown'){ over(S, e); e.hyper = false; e.ward = null; return; }   // you broke its guard: that's an end to it
      takeFoe(e, HELD(tw)); S.phase = 5; S.t = 0;
      return;
    }
    case 5: {
      faceTo(e, hp.x, hp.z, dt);
      if (S.t < (h.local ? 0.22 : 0.45)) return;   // (a partner's answer comes over the wire)
      const r = e.cutRes, v = r === 'hit' ? 0 : r === 'blocked' ? 0.5 : 1;
      S.clean += v;
      floater(V3(p.x, p.y + 2.3 * e.group.scale.y, p.z), v === 1 ? 'CLEAN' : v ? 'HELD' : 'TAKEN', v === 1 ? '#8affc0' : v ? '#bfe8ff' : '#ff9a7a');
      if (++S.k < 3){ next(S); return; }
      S.call = '';
      if (S.clean >= 3){ showBanner(words(tw.wellName, 'WELL MET'), words(tw.well, 'Three cuts, and none of them touched you.'), 2.6); }
      if (S.clean > 0) openFoe(e, S.clean * (tw.open ?? 1.1), S.clean >= 3 ? 'WIDE OPEN' : 'OPEN'); else giveFoe(e, 0.3);
      over(S, e);
    }
  }
}
function next(S){ S.phase = 3; S.t = 0; S.call = S.k + S.order[S.k]; }
function over(S, e){ S.phase = 0; S.t = 0; S.call = ''; S.next = G.gt + 6; if (e.state === 'sig') giveFoe(e); }
// its blade before its face
function salute(e, k){
  const u = e.group.userData, a = u.weaponArm;
  if (u.staff){ u.staff.rotation.z = 0.5 - k * 1.2; return; }
  if (a){ a.rotation.x = -0.35 - k * 1.55; a.rotation.z = -k * 0.35; }
}
// drawn back on the side it has called, so the blade says it too (the duel's own wind-up poses: enemies/duel.js)
function drawn(e, side, k){
  const a = e.group.userData.weaponArm, st = e.group.userData.staff;
  e.plan = { side, cut: null, c: null, w0: st ? [0.5, 0.3] : [-0.35, 0, a ? a.rotation.y : 0] };
  windupPose(e, k * 0.6);
  e.plan = null;
}
