// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER COUNT (CROSSED OUT, chapter 9: the Examiner). You are fighting as somebody else, and he knows how she fights: one, two, a breath, and
// the third. Two cuts near him and he stops to see if you will wait. Wait, and the third goes through his guard and leaves him wide open. Go
// early, or let it go by, and it is nothing he has read about, and he fights on. Any other cut of yours he turns, mostly.
//   wait: s of the breath before the third may come, and never less than the second cut takes and a little more, whatever the form (hurry: once he is badly hurt it is this much longer) · late: s after which it has gone by
//   ward: × what the rest of your cuts do to him · open: s he is open · near: m within which a cut counts · named, kicker, line: its words
import { TW, prop, line, ringMesh } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, nearHero } from './foehand.js';
import { G, player } from '../../state.js';
import { V3 } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { sfx } from '../../audio/sfx.js';

const HELD = 0xff5a3a, NOW = 0xffe08a, LINK = 1.7;   // (s between the first cut and the second)
const over = (p, w, c) => floater(V3(p.x, p.y + 2.45, p.z), w, c, 'key');
export default {
  mood: { fill: 0.92, sun: 0.92 },
  begin(){ TW.s = { n: 0, t: 0, at: 0, open: 0, held: false, said: false, runs: 0, ring: null, foe: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(); if (!S.ring){ S.ring = prop(ringMesh(HELD, 0.07, 0.8)); S.ring.visible = false; }
    if (!e || e.dead){ S.ring.visible = false; return; }
    TW.k = Math.min(1, TW.k + dt * 0.3); if (!ctx.guest) run(tw, S, e, dt);
    // the breath: a ring that closes round you, and turns gold when it is over
    const h = nearHero(e).pos, k = Math.min(1, S.t / S.need); S.ring.visible = S.n === 2; if (S.n !== 2) return;
    S.ring.position.set(h.x, h.y + 0.1, h.z); S.ring.scale.setScalar(k < 1 ? 2.6 - 1.6 * k : 1.0 + 0.12 * Math.sin(S.t * 14)); S.ring.material.color.setHex(k < 1 ? HELD : NOW); S.ring.material.opacity = k < 1 ? 0.7 : 1;
  },
  status(){ const S = TW.s; return S.open > 0 ? 'THAT IS HOW SHE DOES IT' : S.n === 2 ? S.t < S.need ? 'WAIT' : 'THREE' : S.n === 1 ? 'TWO' : 'ONE'; },
  done(){ const e = TW.s.foe; if (e && !e.dead){ if (TW.s.held) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.n, Math.round(S.t * 10) / 10, S.need || 1, Math.round(S.open * 10) / 10]; },
  sync(tw, w){ const S = TW.s; S.n = w[0]; S.t = w[1]; S.need = w[2]; S.open = w[3]; },
};
function run(tw, S, e, dt){
  const p = e.group.position, h = nearHero(e).pos, hurt = e.hp <= e.maxHp * ((TW.o && TW.o.rage) || 0.35), ward = tw.ward ?? 0.3; S.foe = e; S.t += dt; S.need = Math.max(tw.wait ?? 0.7, (S.dur || 0) + 0.3) * (hurt ? tw.hurry ?? 1.35 : 1);
  if (!S.said){ S.said = true; showBanner(tw.named || 'FIGHT AS SHE DOES', line(tw), 5, { twist: 1, kicker: tw.kicker }); }
  if (S.held && !ours(e)) S.held = false;
  const drop = (n, w) => { S.n = n; S.t = 0; if (S.held){ giveFoe(e, 0.05); S.held = false; } e.ward = ward; if (w) over(h, w, '#ff9a80'); };
  const w = player.swing, cut = !!(w && w.at && w.at !== S.at); if (cut) S.at = w.at;
  if (S.open > 0){ S.open -= dt; if (S.open <= 0) drop(0); return; }
  e.ward = ward;
  const near = Math.hypot(h.x - p.x, h.z - p.z) < (tw.near ?? 5.5);
  if (S.n === 2){
    if (!S.held && ready(e)){ takeFoe(e, { hyper: true, ward }); S.held = true; } if (S.held) faceTo(e, h.x, h.z, dt, 8);
    if (S.t >= S.need && !S.rang){ S.rang = true; sfx(660, 0.18, 'sine', 0.05, 660); }
    if (cut && S.t < S.need) return drop(0, 'TOO SOON'); if (S.t > (tw.late ?? 2.6)) return drop(0, S.runs ? '' : 'TOO LATE');
    if (cut && near){ S.runs++; S.n = 0; S.t = 0; S.held = false; S.open = tw.open ?? 3.4; over(h, 'THREE', '#ffe27a'); openFoe(e, S.open, '', '#ffe27a'); G.shake = Math.max(G.shake, 0.25); }
    return;
  }
  if (S.n === 1 && S.t > LINK) drop(0);
  if (!cut || !near) return; S.n++; S.t = 0; S.rang = false; S.dur = w.dur || 0; over(h, S.n === 1 ? 'ONE' : 'TWO', '#ffd0b8');
}
