// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NINE LAMPS (CROSSED OUT, for whoever walked away: the echo at the gate). A lamp for each of the children, in a ring round the dais, and
// the echo reaches for them one at a time. The more of them are out, the less your blade does to it. Get to the one it is reaching for
// before it has it, and it has nothing to hold on to: it is wide open. Any that are out light again when you stand at them.
//   at, ring: the middle of them and how far out they stand · every: s between one and the next · pull: s it takes to put one out
//   reach: [near, far] m from you the one it picks may be · near: m that counts as standing at one · light: s to light one again
//   open: s it is open · dark: × what your blows do with all of them out (1 with all nine lit) · named, kicker, line: its words
import * as THREE from 'three';
import { TW, prop, line, beamMesh, layBeam, heroes } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, nearHero } from './foehand.js';
import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { groundAt } from '../../world/collision.js';
import { showBanner } from '../../ui/banners.js';
import { puff } from '../../fx/ink.js';
import { sfx } from '../../audio/sfx.js';

const LIT = 0xffb050, PULL = 0x9a6aff, N = 9;
const spotOf = (tw, k) => { const a = (k + 0.5) / N * Math.PI * 2; return [tw.at[0] + Math.sin(a) * tw.ring, tw.at[1] + Math.cos(a) * tw.ring]; };
function props(tw, S){
  const metal = () => new THREE.MeshStandardMaterial({ color: 0x4a3c30, roughness: 0.7, metalness: 0.4 }), glow = (op) => new THREE.MeshBasicMaterial({ color: LIT, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  S.lamps = Array.from({ length: N }, (_, k) => {
    const [x, z] = spotOf(tw, k), g = prop(new THREE.Group()), y = groundAt(x, z, 1.4); g.position.set(x, y, z);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.08, 10), metal()), cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.14, 10), metal()), flame = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(0.95)), halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), glow(0.22)), pool = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28).rotateX(-Math.PI / 2), glow(0.16));
    foot.position.y = 0.04; cap.position.y = 0.44; flame.position.y = halo.position.y = 0.24; pool.position.y = 0.03; g.add(foot, cap, flame, halo, pool); g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return { g, x, y, z, flame, halo, pool, k: 1 };
  });
  S.beam = prop(beamMesh(PULL, 0.035, 0.75)); S.beam.visible = false;
}
const lit = (S) => { let n = 0; for (let k = 0; k < N; k++) if (S.on >> k & 1) n++; return n; };
export default {
  mood: { fill: 0.7, sun: 0.4, rim: 0.9, blade: 1.2 },
  begin(){ TW.s = { on: (1 << N) - 1, p: 0, t: 0, at: -1, relight: 0, saved: 0, lamps: null, foe: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(); if (!S.lamps) props(tw, S); TW.k = Math.min(1, TW.k + dt * 0.4);
    if (e && !e.dead && !ctx.guest) run(tw, S, e, dt); const pulling = S.p === 1 && e && !e.dead;
    S.lamps.forEach((L, k) => {
      const want = S.on >> k & 1 ? pulling && S.at === k ? 1 - 0.75 * Math.min(1, S.t / tw.pull) : 1 : 0; L.k += (want - L.k) * Math.min(1, dt * 7);
      const f = L.k * (0.9 + 0.1 * Math.sin(G.gt * (8 + k) + k)); L.flame.scale.setScalar(Math.max(0.001, f)); L.halo.material.opacity = 0.22 * f; L.pool.material.opacity = 0.16 * f; const c = pulling && S.at === k ? PULL : LIT; L.halo.material.color.setHex(c); L.pool.material.color.setHex(c);
    });
    S.beam.visible = pulling; if (pulling){ const L = S.lamps[S.at], p = e.group.position; layBeam(S.beam, V3(p.x, p.y + 1.6, p.z), V3(L.x, L.y + 0.24, L.z)); S.beam.material.opacity = 0.5 + 0.3 * Math.sin(G.gt * 18); }
  },
  target(){ const S = TW.s, L = S.p === 1 && S.lamps && S.lamps[S.at]; return L ? [L.x, L.z] : null; },
  status(){ const S = TW.s; return S.p === 1 ? 'GET TO THE LAMP IT IS REACHING FOR' : lit(S) + ' OF 9 LIT'; },
  done(){ const e = TW.s.foe; if (e && !e.dead){ if (TW.s.p === 1) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.on, S.p, Math.round(S.t * 10) / 10, S.at]; },
  sync(tw, w){ const S = TW.s; [S.on, S.p, S.t, S.at] = w; },
};
function run(tw, S, e, dt){
  S.foe = e; S.t += dt; const ward = tw.dark + (1 - tw.dark) * lit(S) / N, all = heroes().map(h => h.pos);
  const by = (k) => all.some(h => Math.hypot(h.x - S.lamps[k].x, h.z - S.lamps[k].z) < tw.near);
  // any that are out, lit again by whoever stands at them
  const near = S.lamps.findIndex((L, k) => !(S.on >> k & 1) && by(k)); if (near < 0) S.relight = 0; else if ((S.relight += dt) > tw.light){ S.relight = 0; S.on |= 1 << near; sfx(520, 0.3, 'sine', 0.05, 780); }
  if (S.p === 0){
    if (!(e.openUntil > G.gt)) e.ward = ward; if (S.t < (S.n ? tw.every : 3) || !ready(e)) return;
    const h = nearHero(e).pos, far = (L) => Math.hypot(L.x - h.x, L.z - h.z), can = S.lamps.map((L, k) => k).filter(k => S.on >> k & 1 && far(S.lamps[k]) > tw.reach[0] && far(S.lamps[k]) < tw.reach[1]); if (!can.length){ const on = S.lamps.map((L, k) => k).filter(k => S.on >> k & 1 && !by(k)).sort((a, b) => far(S.lamps[a]) - far(S.lamps[b])); if (!on.length){ S.t -= 1; return; } can.push(on[0]); }
    S.at = can[Math.floor(Math.random() * can.length)]; S.p = 1; S.t = 0; takeFoe(e, { hyper: true, ward }); sfx(150, 0.8, 'sawtooth', 0.04, 90);
    if (!S.n) showBanner(tw.named, line(tw), 6, { twist: 1, kicker: tw.kicker }); S.n = (S.n || 0) + 1; return;
  }
  const L = S.lamps[S.at], back = () => { S.p = 0; S.t = 0; }; if (!ours(e)){ back(); return; } faceTo(e, L.x, L.z, dt, 8); e.st = 99;
  if (S.t > 0.25 && by(S.at)){ back(); S.saved++; e.ward = null; openFoe(e, tw.open, 'NOTHING TO HOLD ON TO'); return; }
  if (S.t < tw.pull) return; S.on &= ~(1 << S.at); back(); giveFoe(e, 0.3); puff(V3(L.x, L.y + 0.4, L.z), 0x2a2434, 3, 0.4, V3(0, 0.8, 0)); sfx(240, 0.35, 'sine', 0.05, 120);
}
