// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DOOR (CROSSED OUT, chapter 10: Vael). He doesn't want to win: he wants the wheel that lifts the door behind him. He turns nearly
// every cut, and then he stops fighting, turns his back on you and walks to it. That is when you can stop him: on the way there, or with
// both hands on the wheel. Leave him to it and the door grinds up a hand's breadth, he gets his breath back, and somebody on the other side
// lets it down again.
//   wheel: [x, z] · fight: [first, later] s he fights before he goes · ward: × what gets through his guard, and back: once his back is
//   turned · turn: how much of a blow (as shares of his health, /1000) brings him round · open: s he reels then · speed: m/s of his walk ·
//   raise: s at the wheel until it has moved · mend: share of his health it gives him · named, kicker, line: its words
import { TW, prop, line, ringMesh, words } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, closeOn, nearHero } from './foehand.js';
import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { doorAt } from '../../world/last-door.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const GOLD = 0xffc070, UP = 0.7;
export default {
  mood: { fill: 0.9, sun: 0.9 },
  begin(){ TW.s = { p: 0, t: 0, k: 0, n: 0, held: false, hp: 0, said: false, ring: null, foe: null, y: 0 }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), [x, z] = tw.wheel; if (!S.ring){ S.ring = prop(ringMesh(GOLD, 0.06, 0.8)); S.ring.position.set(x, 0.1, z); S.ring.visible = false; }
    if (!e || e.dead){ S.ring.visible = false; return; }
    TW.k = Math.min(1, TW.k + dt * 0.3); if (!ctx.guest) run(tw, S, e, dt);
    S.ring.visible = S.p > 0; S.ring.scale.setScalar(S.p === 2 ? 1.9 - 1.1 * Math.min(1, S.t / (tw.raise ?? 5)) : 1.9 + 0.1 * Math.sin(S.t * 6));
    const want = S.p === 2 ? UP * Math.min(1, S.t / (tw.raise ?? 5)) : 0; S.y += (want - S.y) * Math.min(1, dt * (want > S.y ? 6 : 9)); doorAt(S.y < 0.005 ? 0 : S.y);
  },
  status(){ const S = TW.s; return S.p === 2 ? 'HE HAS THE WHEEL' : S.p === 1 ? 'HE IS GOING FOR THE DOOR' : S.p === 3 ? 'HE TURNED ROUND' : 'HE TURNS EVERY CUT'; },
  done(){ const e = TW.s.foe; if (e && !e.dead){ if (TW.s.held) giveFoe(e); e.ward = null; } doorAt(0); },
  end(){ doorAt(0); },
  snap(){ const S = TW.s; return [S.p, Math.round(S.t * 10) / 10]; },
  sync(tw, w){ const S = TW.s; S.p = w[0]; S.t = w[1]; },
};
function run(tw, S, e, dt){
  const p = e.group.position, h = nearHero(e).pos, [x, z] = tw.wheel, ward = tw.ward ?? 0.2, back = tw.back ?? 1; S.foe = e; S.t += dt;
  const go = (n) => { S.p = n; S.t = 0; S.k = 0; }, take = () => { if (!S.held && ready(e)){ takeFoe(e, { hyper: true, ward: back }); S.held = true; } };
  if (!S.said){ S.said = true; showBanner(tw.named || 'HE ONLY WANTS THE DOOR', line(tw), 5, { twist: 1, kicker: tw.kicker }); }
  if (S.held && !ours(e)) S.held = false;
  if (S.p === 0){ e.ward = ward; const f = tw.fight || [6.5, 4.5]; if (S.t < f[S.n ? 1 : 0]) return; take(); if (S.held){ go(1); S.hp = e.hp; floater(V3(p.x, p.y + 2.4, p.z), words(tw.goes, 'HE TURNS HIS BACK'), '#ffd9a0', 'key'); } return; }
  if (S.p === 3){ if (S.t >= (tw.open ?? 2.8)){ S.n++; go(0); } return; }
  // walking, or at it: a blow that counts brings him round, and he has nothing up when it lands
  take(); if (!S.held) return; e.ward = back;
  if ((S.hp - e.hp) / e.maxHp * 1000 >= (tw.turn ?? 60)){ S.held = false; go(3); e.ward = null; openFoe(e, tw.open ?? 2.8, words(tw.breaks, 'HE TURNS ROUND'), '#ffd9a0'); return; }
  if (S.p === 1){
    faceTo(e, x, z, dt, 9); closeOn(e, x, z, 0.55, tw.speed ?? 2.3, dt);
    if (Math.hypot(p.x - x, p.z - z) < 0.75){ go(2); SFX.heavy(p); }
    return;
  }
  faceTo(e, x + 0.01, z + 2, dt, 8); if ((S.k -= dt) <= 0){ S.k = 0.22; sfx(54 + Math.random() * 12, 0.24, 'sawtooth', 0.035, 42); G.shake = Math.max(G.shake, 0.06); }
  if (S.t >= (tw.raise ?? 5)){ e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (tw.mend ?? 0.1)); S.held = false; giveFoe(e, 0.4); S.n++; go(0); SFX.slam(V3(x, 0, z)); floater(V3(h.x, h.y + 2.4, h.z), 'THE DOOR MOVED', '#ff9a80'); }
}
