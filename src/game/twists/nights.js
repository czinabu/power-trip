// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NIGHTS (CROSSED OUT, chapter 14: Darth Vexis). Worn past each of `marks`, he breaks off, the lights go down to one lamp on the floor, and he
// stands out in the dark and watches you. Nothing else happens. Chalk goes down round the lamp, a stroke a night, and he will wait for longer than
// you can. Leave the light and walk out to where his eyes are, and he is wide open, and answers what he is asked. Stay in it until the
// thirtieth, and he comes in when you have stopped looking.
//   lamp: [x, z] · r: how far its light goes · marks: shares of his health · out: [near, far] m from the lamp he stands · near: m that finds him
//   secs: how long all of the nights take · from, to: the first of them and the last · open: s he is open · dmg: what it costs you
import * as THREE from 'three';
import { TW, prop, line, hurtMe, shoveMe } from './kit.js';
import { ready, takeFoe, giveFoe, openFoe, faceTo, nearHero, openSpot, worn } from './foehand.js';
import { G, shared } from '../../state.js';
import { V3 } from '../../utils.js';
import { showBanner } from '../../ui/banners.js';
import { puff } from '../../fx/ink.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const add = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
function props(tw, S){
  // his eyes: two small red points, seen from anywhere the stone isn't in the way
  S.eyes = prop(new THREE.Group()); S.eyes.userData.noBake = true;
  for (const s of [-1, 1]){ const core = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a48, toneMapped: false, fog: false })), halo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), add(0xff2a20, 0.35)); core.position.x = halo.position.x = s * 0.09; S.eyes.add(core, halo); }
  // a stroke round the lamp for every night
  S.strokes = Array.from({ length: tw.to - tw.from }, (_, k) => { const a = k / (tw.to - tw.from) * Math.PI * 2, m = prop(new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.62).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0ead8, transparent: true, opacity: 0.9, depthWrite: false }))); m.position.set(tw.lamp[0] + Math.sin(a) * tw.r, 0.07, tw.lamp[1] + Math.cos(a) * tw.r); m.rotation.y = a + 0.12 * Math.sin(k * 7); m.visible = false; m.renderOrder = 3; m.userData.noBake = true; return m; });
}
export default {
  mood: { fill: 0.2, sun: 0.06, rim: 0.5, sky: 0.3, near: 0.8, far: 0.9, blade: 1.4, fog: 0x05070c },
  begin(){ TW.s = { p: 0, t: 0, n: 0, x: 0, z: 0, night: 0, foe: null, eyes: null, strokes: null }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(); if (!S.eyes) props(tw, S); const gone = S.p === 1 && e && !e.dead;
    TW.k = Math.max(0, Math.min(1, TW.k + (gone ? dt * 1.6 : -dt * 1.8))); if (shared.nights) shared.nights.dark = TW.k;
    if (e && !ctx.guest) run(tw, S, e, dt);
    const on = S.p === 1 && e && !e.dead; S.eyes.visible = on && S.t > 0.7; S.strokes.forEach((m, k) => { m.visible = on && k < S.night - tw.from; });
    if (ctx.guest && e) e.group.visible = !on; if (!on) return;
    const h = nearHero(e).pos, blink = Math.sin(G.gt * 0.9) > 0.985 ? 0.1 : 1; S.eyes.position.set(S.x, 2.62, S.z); S.eyes.rotation.y = Math.atan2(h.x - S.x, h.z - S.z); S.eyes.scale.set(1, blink, 1);
  },
  status(tw){ const S = TW.s, t = tw || TW.tw; return S.p === 1 ? 'NIGHT ' + S.night + ' · FIND HIM' : S.n >= t.marks.length ? 'HE HAS NOTHING LEFT TO HIDE' : 'GET CLOSE ENOUGH TO ASK'; },
  done(){ const e = TW.s.foe; if (shared.nights) shared.nights.dark = 0; if (e && !e.dead){ e.group.visible = true; if (TW.s.p === 1) giveFoe(e); e.ward = null; } },
  snap(){ const S = TW.s; return [S.p, Math.round(S.t * 10) / 10, Math.round(S.x * 10) / 10, Math.round(S.z * 10) / 10, S.night]; },
  sync(tw, w){ const S = TW.s; [S.p, S.t, S.x, S.z, S.night] = w; },
};
function run(tw, S, e, dt){
  const p = e.group.position; S.foe = e; S.t += dt;
  if (S.p === 0){
    if (!S.due && S.t > 2) S.due = worn(S, e, tw.marks); if (!S.due || !ready(e)) return;
    // he isn't there any more
    S.due = false; const c = openSpot(tw.lamp[0], tw.lamp[1], tw.out[0], tw.out[1], (x, z) => { const h = nearHero(e).pos; return (z > 20 ? 30 : 0) - Math.hypot(x - h.x, z - h.z) + Math.random() * 6; }); puff(V3(p.x, 1.4, p.z), 0x10121c, 3, 0.7, V3(0, 0.6, 0)); sfx(90, 1.2, 'sine', 0.08, 40);
    takeFoe(e, { hyper: true, ward: 0 }); e.group.visible = false; S.x = c.x; S.z = c.z; p.set(c.x, 0, c.z); S.p = 1; S.t = 0; S.night = tw.from;
    if (!S.n) showBanner(tw.named, line(tw), 5, { twist: 1, kicker: tw.kicker }); return;
  }
  const h = nearHero(e).pos, d = Math.hypot(h.x - S.x, h.z - S.z); p.set(S.x, p.y, S.z); e.state = 'sig'; e.st = 99; faceTo(e, h.x, h.z, dt);
  const was = S.night; S.night = Math.min(tw.to, tw.from + Math.floor(Math.max(0, S.t - 1.5) / tw.secs * (tw.to - tw.from))); if (S.night !== was){ sfx(1500 + (S.night % 5) * 60, 0.05, 'triangle', 0.02, 900); if (S.night % 4 === 0) SFX.knock(V3(S.x, 0.2, S.z), 'stone', 0.45); }   // (chalk, and now and then his boot on the stone, from where he is)
  const back = (n) => { S.p = 0; S.t = 0; S.n++; e.group.visible = true; e.ward = null; if (shared.nights) shared.nights.answer(n); };
  if (S.t > 0.9 && d < tw.near){ const n = S.n; back(n); S.found = (S.found || 0) + 1; openFoe(e, tw.open, 'FOUND YOU'); return; }
  if (S.night < tw.to) return;
  // he comes in, from behind, when you have stopped looking
  const yaw = Math.atan2(h.x - S.x, h.z - S.z), c = { x: h.x - Math.sin(yaw) * 1.9, z: h.z - Math.cos(yaw) * 1.9 }; p.set(c.x, 0, c.z); faceTo(e, h.x, h.z); back(-1); giveFoe(e, 0.8); SFX.heavy(V3(h.x, 1, h.z)); G.shake = Math.max(G.shake, 0.4); hurtMe(tw.dmg, c.x, c.z); shoveMe(9, c.x, c.z);
}
