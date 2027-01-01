// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CHAIR (CROSSED OUT, chapter 16: One). Worn past each of `marks`, One turns away from you and goes for the chair. Catch One on the way and that is
// the end of it. If not, One sits, and it wakes up: rings go out over the whole floor, faster each time, and nothing gets through to One. Jump
// them, come up the steps, and One is pulled off it, wide open. Leave One in it for `secs` and One gets up again better than before.
//   seat: [x, z] · foot: z of the steps · marks: shares of One's health · speed: m/s of the walk · catch: m that stops One on it · near: m from the seat
//   that pulls One off · secs: how long One will sit · beat: s between rings, each time · dmg · open: [caught, pulled off] s · mend: share of health
import { TW, line } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, closeOn, nearHero, worn } from './foehand.js';
import { rings } from '../chair-rings.js';
import { G, shared } from '../../state.js';
import { V3 } from '../../utils.js';
import { groundAt } from '../../world/collision.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const word = (p, w, c = '#d8b8ff') => floater(V3(p.x, p.y + 2.4, p.z), w, c, 'key');
export default {
  mood: { fill: 0.7, sun: 0.75 },
  begin(){ TW.s = { p: 0, t: 0, n: 0, next: 0, off: 0, foe: null, R: rings() }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(); S.R.step(dt); TW.k = Math.max(0, Math.min(1, TW.k + (S.p === 2 ? dt * 1.4 : -dt * 1.2)));
    if (shared.chair && shared.chair.want) shared.chair.want(S.p === 2 ? 1 : S.p === 1 ? 0.7 : 0.35); if (!e || e.dead) return; if (!ctx.guest) run(tw, S, e, dt); else e.group.visible = S.p !== 2;
  },
  status(tw){ const S = TW.s, t = tw || TW.tw; return S.p === 1 ? 'ONE IS GOING FOR THE CHAIR' : S.p === 2 ? 'GET ONE OFF IT' : S.n >= t.marks.length ? 'ONE IS NEARLY DONE' : 'KEEP ONE AWAY FROM IT'; },
  done(){ const S = TW.s, e = S.foe; S.R.clear(); if (shared.chair && shared.chair.sit) shared.chair.sit(false); if (e && !e.dead){ e.group.visible = true; if (S.p) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.p, Math.round(S.t * 10) / 10, S.n, S.R.fired]; },
  sync(tw, w){ const S = TW.s; const was = S.p; [S.p, S.t, S.n] = w; if (S.heard != null && w[3] > S.heard) S.R.fire(tw.dmg); S.heard = w[3]; if ((was === 2) !== (S.p === 2) && shared.chair && shared.chair.sit) shared.chair.sit(S.p === 2); },
};
function run(tw, S, e, dt){
  const p = e.group.position, h = nearHero(e).pos, [cx, cz] = tw.seat, C = shared.chair || {}; S.foe = e; S.t += dt; const go = (n) => { S.p = n; S.t = 0; };
  if (S.p === 1 && !ours(e)) go(0);
  if (S.p === 0){
    if (!S.due && S.t > 2) S.due = worn(S, e, tw.marks); if (!S.due || !ready(e)) return;
    S.due = false; takeFoe(e, { hyper: true, ward: 0.35 }); go(1); if (!S.said){ S.said = true; showBanner(tw.named, line(tw), 5, { twist: 1, kicker: tw.kicker }); } word(p, 'I ONLY WANT TO SIT DOWN'); sfx(180, 0.5, 'triangle', 0.05, 120); return;
  }
  const back = () => { S.n++; if (C.sit) C.sit(false); e.group.visible = true; go(0); };
  if (S.p === 1){
    // (a moment's start, so that being next to One already doesn't count as catching One)
    const d = Math.hypot(h.x - p.x, h.z - p.z), ahead = (h.x - p.x) * (cx - p.x) + (h.z - p.z) * (cz + 2 - p.z) > 0;
    if (S.t > 0.5 && d < tw.catch && ahead && p.z > tw.foot - 2.2){ back(); S.caught = (S.caught || 0) + 1; openFoe(e, tw.open[0], 'NOT THAT WAY'); SFX.saberHit(V3((p.x + h.x) / 2, 1.3, (p.z + h.z) / 2), 1.2); return; }
    faceTo(e, cx, cz, dt); if (p.z > tw.foot) closeOn(e, cx, tw.foot - 0.4, 0.3, tw.speed, dt); else { p.x += Math.max(-dt * 3, Math.min(dt * 3, cx - p.x)); p.z = Math.max(cz + 1.5, p.z - tw.speed * 0.7 * dt); p.y = groundAt(p.x, p.z, p.y + 0.7); }
    if (p.z > cz + 1.75 && S.t < 9) return;
    p.set(cx, 1.2, cz + 1.5); go(2); S.next = 0.9; e.group.visible = !C.sit; if (C.sit) C.sit(true); e.ward = 0; word(V3(cx, 2, cz), 'THERE YOU ARE', '#c890ff'); SFX.heavy(V3(cx, 1, cz)); return;
  }
  // in it
  e.state = 'sig'; e.st = 99; p.set(cx, 1.2, cz + 1.5); faceTo(e, h.x, h.z, dt); if ((S.next -= dt) <= 0){ S.next = tw.beat[Math.min(S.n, tw.beat.length - 1)]; S.R.fire(tw.dmg); }
  if (S.t > 0.6 && Math.hypot(h.x - cx, h.z - cz) < tw.near && h.y > 0.3){
    const n = S.off++; back(); p.set(cx + (h.x < cx ? 1.6 : -1.6), 0, tw.foot + 0.6); openFoe(e, tw.open[1], 'OFF IT'); SFX.saberHit(V3(cx, 2.2, cz + 1), 1.4); G.shake = Math.max(G.shake, 0.4); if (C.answer) C.answer(n); return;
  }
  if (S.t < tw.secs) return;
  back(); p.set(cx, 0, tw.foot + 0.4); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * tw.mend); giveFoe(e, 0.6); if (C.answer) C.answer(-1);
}
