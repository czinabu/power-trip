// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STILLNESS (CROSSED OUT, chapter 8: the Keeper). A foe who never strikes first. While you stand still she stands too, guard up, and there
// is nothing to do but listen; stir, and she answers like any duellist, and turns nearly every cut. What she is listening for comes sooner
// the longer you are still: somebody knocking, a winter ago. Then she looks to the gate, loses her breath and is wide open.
//   need: [first, later, hurt] seconds of stillness until the knocking · stir: how fast that fills while you are not still · ward: × what her
//   calm lets through (rageWard: once she is badly hurt) · tell: seconds of knocking before she breaks · open: seconds she is open ·
//   near: m within which she can feel you standing there · gate: [x, z] where it comes from · named, kicker, line: its words
import { TW, prop, line, ringMesh, words } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, nearHero } from './foehand.js';
import { G, player } from '../../state.js';
import { V3 } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { groundRing } from '../../fx/ink.js';
import { thumps } from '../house-folk.js';

const CALM = 0x9fd8c0, KNOCKS = 0xffc070;
const busy = () => player.atkT > 0 || player.meleeT > 0 || player.palmT > 0 || player.kickT > 0 || !player.grounded || Math.hypot(player.moveVel.x + player.vel.x, player.moveVel.z + player.vel.z) > 0.7;
const pulseAt = (at, y) => groundRing(V3(at[0], y, at[1]), KNOCKS, 5, 0.7, 0.8);
export default {
  mood: { fill: 0.85, sun: 0.85, fog: 0x8a8a92 },
  begin(){ TW.s = { phase: 0, k: 0, t: 0, n: 0, still: 0, held: false, beat: 0, hp: 0, said: 0, ring: null, foe: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe();
    if (!S.ring){ S.ring = prop(ringMesh(CALM, 0.05, 0.7)); S.ring.visible = false; }
    if (!e || e.dead){ S.ring.visible = false; return; }
    TW.k = Math.min(1, TW.k + dt * 0.3); if (!ctx.guest) run(tw, S, e, dt);
    // the ring closes on her while it is quiet, and beats while it knocks
    const p = e.group.position, need = S.need || 4, k = S.phase ? 1 : Math.min(1, S.k / need); S.ring.visible = S.phase < 2; S.ring.position.set(p.x, p.y + 0.1, p.z);
    S.ring.scale.setScalar(S.phase ? 1.1 + 0.35 * Math.abs(Math.sin(S.t * 11)) : 4.2 - 3.1 * k); S.ring.material.color.setHex(S.phase ? KNOCKS : CALM); S.ring.material.opacity = S.phase ? 0.9 : 0.25 + 0.5 * k;
  },
  status(){ const S = TW.s; return S.phase === 1 ? 'SOMEBODY IS KNOCKING' : S.phase === 2 ? 'SHE IS OPEN' : S.still > 0.35 ? 'LISTEN' : S.far ? 'GO TO HER' : 'STAND STILL'; },
  done(){ const e = TW.s.foe; if (e && !e.dead){ if (TW.s.held) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.phase, Math.round(S.k * 10) / 10, Math.round(S.t * 10) / 10, S.need || 4]; },
  sync(tw, w){ const S = TW.s; S.phase = w[0]; S.k = w[1]; S.t = w[2]; S.need = w[3]; },
};
function run(tw, S, e, dt){
  S.foe = e; S.t += dt; const hurt = e.hp <= e.maxHp * ((TW.o && TW.o.rage) || 0.35), ward = hurt ? tw.rageWard ?? 0.4 : tw.ward ?? 0.16, h = nearHero(e).pos, gate = tw.gate || [e.group.position.x, e.group.position.z + 9];
  S.need = hurt ? tw.need[2] : tw.need[S.n ? 1 : 0]; if (S.held && !ours(e)) S.held = false; S.far = Math.hypot(h.x - e.group.position.x, h.z - e.group.position.z) > (tw.near ?? 7); S.still = busy() || S.far ? 0 : S.still + dt;
  const hold = () => { if (!S.held && ready(e)){ takeFoe(e, { hyper: true, ward }); S.held = true; } };
  if (S.phase === 0){
    if (!S.said){ S.said = 1; showBanner(tw.named || 'SHE WILL NOT STRIKE FIRST', line(tw), 4.4, { twist: 1, kicker: tw.kicker }); }
    if (S.still > 0.3) hold(); else if (S.held){ giveFoe(e, 0.05); S.held = false; }
    if (S.held) faceTo(e, h.x, h.z, dt, 6);
    e.ward = ward; if (S.hp && e.hp < S.hp - 0.5 && S.t > (S.turned || 0)){ S.turned = S.t + 1.6; const p = e.group.position; floater(V3(p.x, p.y + 2.3, p.z), words(tw.turns, 'TURNED'), '#bfe8d8'); } S.hp = e.hp;
    S.k += dt * (S.still > 0.3 ? 1 : tw.stir ?? 0.2);
    if (S.k >= S.need){ S.phase = 1; S.t = 0; S.beat = 0; S.turned = 0; thumps(0.2, 4); pulseAt(gate, e.group.position.y + 0.1); if (!S.n) floater(V3(h.x, h.y + 2.4, h.z), 'SOMEBODY IS KNOCKING', '#ffd9a0'); }
  } else if (S.phase === 1){
    hold(); if (S.held) faceTo(e, gate[0], gate[1], dt, 5); if ((S.beat += dt) > 0.55){ S.beat = 0; thumps(0.16, 2); pulseAt(gate, e.group.position.y + 0.1); }
    if (S.t >= (tw.tell ?? 1.2) && S.held || S.t > 3.5){ S.held = false; S.phase = 2; S.t = 0; openFoe(e, tw.open ?? 3.4, words(tw.breaks, 'SHE CAN HEAR IT'), '#ffd9a0'); G.shake = Math.max(G.shake, 0.2); }
  } else if (S.t >= (tw.open ?? 3.4)){ S.phase = 0; S.k = 0; S.t = 0; S.n++; S.hp = e.hp; }
}
