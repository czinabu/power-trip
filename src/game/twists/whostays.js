// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO STAYS (CROSSED OUT, chapter 12: One). Four children stand round the circle, and One hasn't come for you. Every so often One turns
// from you and goes to whoever is furthest off, and lifts the blade over them. Get in between before it comes down and the two blades meet, and One
// is wide open. Don't, and it stops an inch short: that one sits down, and One has a breath to get over you. Nobody is ever hurt but the
// two of you. One you stand in front of later gets back up.
//   kids: [[x, z] …] · fight: [first, later] s One fights before going · speed: m/s of the walk · raise: s with the blade up · near: m from
//   the child that counts as in the way · ward: × what gets through meanwhile · open: s One is open · mend: share of health · named, kicker, line
import { TW, prop, line, ringMesh, beamMesh, layBeam } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, closeOn, nearHero } from './foehand.js';
import { G, shared } from '../../state.js';
import { V3 } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const HELD = 0xff5a3a, NOW = 0xffe08a, REACH = 1.55;
const sit = (k, on) => { if (shared.stays) shared.stays.sit(k, on); };
export default {
  mood: { fill: 0.92, sun: 0.92 },
  begin(){ TW.s = { p: 0, t: 0, n: 0, k: -1, down: [], held: false, said: false, ring: null, line: null, foe: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(); if (!S.ring){ S.ring = prop(ringMesh(HELD, 0.07, 0.85)); S.line = prop(beamMesh(HELD, 0.03, 0.5)); S.ring.visible = S.line.visible = false; }
    if (!e || e.dead){ S.ring.visible = S.line.visible = false; return; }
    TW.k = Math.min(1, TW.k + dt * 0.3); if (!ctx.guest) run(tw, S, e, dt);
    const on = S.p > 0 && S.k >= 0; S.ring.visible = S.line.visible = on; if (!on) return;
    const [x, z] = tw.kids[S.k], h = nearHero(e).pos, there = Math.hypot(h.x - x, h.z - z) < (tw.near ?? 2.5), p = e.group.position;
    S.ring.position.set(x, 0.1, z); S.ring.scale.setScalar(S.p === 2 ? 2.4 - 1.1 * Math.min(1, S.t / (tw.raise ?? 1)) : 2.4 + 0.12 * Math.sin(S.t * 9)); S.ring.material.color.setHex(there ? NOW : HELD); S.line.material.color.setHex(there ? NOW : HELD); layBeam(S.line, { x: p.x, y: 0.12, z: p.z }, { x, y: 0.12, z });
  },
  status(){ const S = TW.s; return S.p === 2 ? 'GET IN THE WAY' : S.p === 1 ? 'ONE IS GOING TO ' + name(S.k) : S.down.length ? S.down.length + ' OF 4 SAT DOWN' : 'ONE IS WATCHING THEM'; },
  done(){ const e = TW.s.foe; if (e && !e.dead){ if (TW.s.held) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.p, Math.round(S.t * 10) / 10, S.k]; },
  sync(tw, w){ const S = TW.s; S.p = w[0]; S.t = w[1]; S.k = w[2]; },
};
const name = (k) => (shared.stays && shared.stays.names[k]) || 'THEM';
const over = (p, w, c) => floater(V3(p.x, p.y + 2.4, p.z), w, c, 'key');
function run(tw, S, e, dt){
  const p = e.group.position, h = nearHero(e).pos; S.foe = e; S.t += dt; const go = (n) => { S.p = n; S.t = 0; };
  if (!S.said){ S.said = true; showBanner(tw.named || 'STAND IN THE WAY', line(tw), 5.5, { twist: 1, kicker: tw.kicker }); }
  if (S.held && !ours(e)){ S.held = false; if (S.p) { go(0); S.k = -1; } }
  if (S.p === 0){
    const f = tw.fight || [7, 5.5]; if (S.t < f[S.n ? 1 : 0] || !ready(e)) return;
    const far = (k) => Math.hypot(tw.kids[k][0] - h.x, tw.kids[k][1] - h.z), all = tw.kids.map((_, k) => k), up = all.filter(k => !S.down.includes(k)); S.k = (up.length ? up : all).reduce((a, b) => far(b) > far(a) ? b : a);   // (all four down: they are asked again)
    takeFoe(e, { hyper: true, ward: tw.ward ?? 0.3 }); S.held = true; S.n++; go(1); over(p, name(S.k), '#ffb090'); sfx(180, 0.4, 'triangle', 0.05, 120); return;
  }
  const [x, z] = tw.kids[S.k], a = e.group.userData.weaponArm; faceTo(e, x, z, dt, 10);
  if (S.p === 1){ closeOn(e, x, z, REACH, tw.speed ?? 3.7, dt); if (Math.hypot(p.x - x, p.z - z) < REACH + 0.2 || S.t > 7){ go(2); sfx(420, 0.3, 'sawtooth', 0.03, 620); } return; }
  const len = tw.raise ?? 1.05, k = Math.min(1, S.t / len); if (a) a.rotation.x = -0.35 - 1.9 * Math.min(1, k * 1.6); if (k < 1) return;
  S.held = false; const kid = S.k;
  if (Math.hypot(h.x - x, h.z - z) < (tw.near ?? 2.5)){ S.down = S.down.filter(q => q !== kid); sit(kid, false); SFX.saberHit(V3(x, 1.3, z), 1.4); G.shake = Math.max(G.shake, 0.3); openFoe(e, tw.open ?? 3.4, 'NOT THIS ONE', '#ffe27a'); }
  else { if (!S.down.includes(kid)) S.down.push(kid); sit(kid, true); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (tw.mend ?? 0.05)); giveFoe(e, 0.5); over({ x, y: -0.7, z }, 'THAT ONE STAYS', '#ff9a80'); sfx(110, 0.6, 'sine', 0.06, 70); }
  go(0); S.k = -1;
}
