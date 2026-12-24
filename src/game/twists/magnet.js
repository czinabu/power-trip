// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MAGNET (The Buyer): the beskar turns your blade and your bolts, but it was never his and it doesn't fit. The yard's
// crane has a magnet on it, and it's still running: it swings out over the fight, its ring lights up on the floor, and
// when it bites, anything in armour under it goes up. Get the Buyer under it (he follows you: put the ring between you,
// or hold him there, or shove him in) and it tears a plate off him: he's open for a moment, and he never gets it back.
// Three plates and he's just a man in a coat. It lifts his troops too, and it has opinions about a Mandalorian.
//   first, every: seconds before the magnet comes, and between · charge: [first, later] seconds its ring warns · r: its
//   reach (m) · ward: [× the damage he takes with 3, 2, 1, 0 plates left on him] · open: seconds open as one comes off ·
//   lift: { foe } the damage it does his troops · high: metres up it hangs · line, bare: { … }
import * as THREE from 'three';
import { TW, prop, unprop, line, words, ringMesh, discMesh, heroes, meIn, foesIn } from './kit.js';
import { openFoe, openSpot } from './foehand.js';
import { G, player, isMando } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { damageEnemy } from '../../enemies/damage.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { sparks, groundRing } from '../../fx/ink.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const COL = 0x6ab8ff, BESKAR = 0xc6ccd6, r1 = (n) => Math.round(n * 10) / 10;
const WARD = [0.5, 0.7, 0.88, 1.1];
function magnetMesh(){
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.55, metalness: 0.6 }), hazard = new THREE.MeshStandardMaterial({ color: 0xd2a02a, roughness: 0.6, metalness: 0.3 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(1.7, 1.5, 0.7, 14), dark, 0, 0, 0);
  add(new THREE.CylinderGeometry(1.78, 1.78, 0.16, 14), hazard, 0, 0.22, 0);
  add(new THREE.CylinderGeometry(0.5, 0.9, 0.7, 8), dark, 0, 0.65, 0);
  for (let i = 0; i < 3; i++){ const a = i * Math.PI * 2 / 3, c = add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), hazard, Math.sin(a) * 0.7, 1.7, Math.cos(a) * 0.7); c.rotation.set(-Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); }
  const cable = add(new THREE.CylinderGeometry(0.07, 0.07, 30, 6), dark, 0, 17.6, 0); cable.castShadow = false;
  const face = add(new THREE.CircleGeometry(1.35, 20), new THREE.MeshBasicMaterial({ color: COL, transparent: true, opacity: 0.35, toneMapped: false, side: THREE.DoubleSide }), 0, -0.37, 0); face.rotation.x = Math.PI / 2; face.castShadow = false;
  g.userData.face = face;
  return g;
}
// the plates he bought, standing off a body they weren't made for: two pauldrons and a breastplate
const PLATES = [[[-0.36, 0.34, 0], [0.34, 0.16, 0.4], [0, 0, 0.35]], [[0.36, 0.34, 0], [0.34, 0.16, 0.4], [0, 0, -0.35]], [[0, 0.12, 0.24], [0.5, 0.46, 0.09], [-0.12, 0, 0]]];
function plateMesh(i){
  const [, s, r] = PLATES[i], m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshStandardMaterial({ color: BESKAR, roughness: 0.28, metalness: 0.85 }));
  m.rotation.set(...r); m.castShadow = true; return m;
}
export default {
  mood: { fill: 0.92, rim: 1.1, fog: 0x1e2438 },
  begin(){ TW.s = { phase: 0, t: 0, x: 0, z: 0, off: 0, next: -1, n: 0, mag: null, ring: null, disc: null, beam: null, on: [], shown: 0, stuck: [], sel: false }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), high = tw.high ?? 7.5, r = tw.r ?? 3.4;
    if (!S.mag){
      S.mag = prop(magnetMesh()); S.mag.position.set(0, high + 14, 0);
      S.ring = prop(ringMesh(COL, 0.08, 0.9)); S.disc = prop(discMesh(COL, 0.2));
      S.beam = prop(new THREE.Mesh(new THREE.CylinderGeometry(1.4, r, high, 20, 1, true), new THREE.MeshBasicMaterial({ color: COL, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })));
      S.beam.userData.noBake = true;
    }
    if (e && !S.foe){ S.foe = e; dress(S, e); }
    TW.k = Math.min(1, TW.k + (e ? dt * 0.3 : 0));
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, r, dt);
    // the plates that have come off, on every screen
    while (S.shown < S.off) tear(S, e);
    // the magnet: it swings over to its spot, hums as it charges, and bites
    const M = S.mag, up = S.phase === 0, k = Math.min(1, dt * 2.6);
    M.position.x += (S.x - M.position.x) * k; M.position.z += (S.z - M.position.z) * k; M.position.y += ((up ? high + 12 : high) - M.position.y) * k;
    M.rotation.z = clamp((M.position.x - S.x) * 0.02, -0.12, 0.12); M.rotation.x = clamp((S.z - M.position.z) * 0.02, -0.12, 0.12);
    const T = S.charge || 3, f = S.phase === 2 ? Math.min(1, S.t / T) : S.phase === 3 ? 1 : 0;
    S.ring.visible = S.phase === 2 || S.phase === 3; S.disc.visible = S.ring.visible;
    S.ring.position.set(S.x, 0.12, S.z); S.ring.scale.setScalar(r); S.ring.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(S.t * (3 + f * 9)));
    S.disc.position.set(S.x, 0.09, S.z); S.disc.scale.setScalar(Math.max(0.01, r * f));
    M.userData.face.material.opacity = 0.3 + 0.7 * f;
    S.beam.visible = S.phase === 3; S.beam.position.set(S.x, high / 2, S.z); S.beam.material.opacity = S.phase === 3 ? 0.34 * Math.max(0, 1 - S.t / 1.0) : 0;
    if (S.phase === 2){
      if ((S.hum = (S.hum || 0) - dt) <= 0){ S.hum = 0.4 - f * 0.24; sfx(70 + f * 90, 0.16, 'sawtooth', 0.03 + f * 0.03, 80 + f * 120); }
      if (Math.random() < dt * (6 + f * 30)) sparks(V3(S.x + rand(-1.4, 1.4), high - 0.5, S.z + rand(-1.4, 1.4)), COL, 1, 5, { life: 0.3, size: 0.25 });
    }
    if (S.phase === 3 && S.was !== 3) bite(S, r);
    S.was = S.phase;
    for (const b of S.stuck) if (b.t < 1){   // a plate on its way up to it
      b.t = Math.min(1, b.t + dt * 1.6); const u = b.t * b.t;
      b.m.position.set(b.x + (M.position.x + b.dx - b.x) * u, b.y + (M.position.y - 0.45 - b.y) * u, b.z + (M.position.z + b.dz - b.z) * u);
      b.m.rotation.x += dt * 9 * (1 - b.t); b.m.rotation.y += dt * 7 * (1 - b.t);
      if (b.t >= 1) SFX.clash && SFX.clash(b.m.position);
    } else b.m.position.set(M.position.x + b.dx, M.position.y - 0.45, M.position.z + b.dz);
  },
  target(){ const S = TW.s; return S.phase === 2 && S.off < 3 ? V3(S.x, 0, S.z) : null; },
  status(){ const S = TW.s; return S.off >= 3 ? null : S.phase === 2 ? 'GET HIM UNDER THE MAGNET' : 'HIS BESKAR: ' + (3 - S.off) + ' PLATE' + (S.off === 2 ? '' : 'S') + ' LEFT'; },
  snap(){ const S = TW.s; return [S.phase, r1(S.t), r1(S.x), r1(S.z), S.off, S.charge || 3]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[1]) > 0.4) S.t = w[1]; S.phase = w[0]; S.x = w[2]; S.z = w[3]; S.off = w[4]; S.charge = w[5]; },
  done(){ const e = TW.s.foe; if (e) e.ward = null; TW.s.phase = 0; },
  end(){ const e = TW.s.foe; if (e) e.ward = null; for (const m of TW.s.on || []) if (m && m.parent) m.parent.remove(m); },
};
function dress(S, e){
  const c = e.group.userData.chest || e.group;
  S.on = PLATES.map(([p], i) => { const m = plateMesh(i); m.position.set(...p); c.add(m); return m; });
}
// one comes off him and goes up to it
function tear(S, e){
  const i = S.shown++, on = S.on[i], at = on ? on.getWorldPosition(new THREE.Vector3()) : V3(S.x, 1.6, S.z);
  if (on && on.parent) on.parent.remove(on);
  const m = prop(plateMesh(i)), a = i * 2.2 + 0.4; m.scale.setScalar(1.25); m.position.copy(at);
  S.stuck.push({ m, t: 0, x: at.x, y: at.y, z: at.z, dx: Math.sin(a) * 0.75, dz: Math.cos(a) * 0.75 });
  burst(at, BESKAR, 14, 6, 5, 0.8); sparks(at, 0xffd06a, 12, 10, { life: 0.4, size: 0.35 });
  sfx(1500, 0.4, 'sawtooth', 0.05, 300); G.shake = Math.max(G.shake, 0.5);
}
// it bites: everything loose in it goes up (each screen's own hero, and the sound of it)
function bite(S, r){
  sfx(180, 0.9, 'sawtooth', 0.08, 60); SFX.zap(V3(S.x, 3, S.z)); groundRing(V3(S.x, 0, S.z), COL, r * 1.3, 0.5, 1); G.shake = Math.max(G.shake, 0.45);
  for (let i = 0; i < 16; i++) burst(V3(S.x + rand(-r, r) * 0.8, 0.3, S.z + rand(-r, r) * 0.8), i % 3 ? 0x9aa4b4 : COL, 1, 1.5, 14, 0.8);
  if (isMando() && meIn(S.x, S.z, r)){
    player.vel.y = Math.max(player.vel.y, 9.5);
    floater(V3(S.x, 2.4, S.z), 'YOUR BESKAR TOO', '#9fd0ff');
  }
}
function run(tw, S, e, r, dt){
  if (!e || e.dead){ S.phase = 0; return; }
  const W = tw.ward || WARD;
  e.ward = W[Math.min(S.off, W.length - 1)];
  const p = e.group.position;
  if (S.lift > 0){ S.lift -= dt; e.flipY = S.lift > 0 ? Math.sin(Math.min(1, S.lift / 0.9) * Math.PI) * 1.7 : 0; e.legMode = S.lift > 0 ? 'air' : null; }
  if (S.next < 0) S.next = tw.first ?? 6;
  switch (S.phase){
    case 0: {
      if (S.off >= 3 || (S.next -= dt) > 0) return;
      const h = heroes()[0], hp = h ? h.pos : p;
      // out over open ground, a few steps from both of you
      const c = openSpot(p.x, p.z, 4, 7.5, (x, z) => Math.abs(Math.hypot(x - hp.x, z - hp.z) - 5));
      S.x = c.x; S.z = c.z; S.phase = 1; S.t = 0;
      if (!S.n++) showBanner('THE CRANE IS STILL RUNNING', line(tw), 4.4, { kicker: 'THE MAGNET' });
      return;
    }
    case 1: if (S.t < 1.1) return; S.phase = 2; S.t = 0; S.charge = (tw.charge || [4.4, 3.4])[S.n > 1 ? 1 : 0]; return;
    case 2: {
      if (S.t < S.charge) return;
      S.phase = 3; S.t = 0;
      foesIn(S.x, S.z, r, (f, fp) => {
        if (f === e || f.champion) return;
        damageEnemy(f, (tw.lift && tw.lift.foe) ?? 45, V3(fp.x - S.x, 0, fp.z - S.z + 0.01).normalize(), 0);
        if (f.dead || f.t.fly || f.fin) return;
        f.state = 'knockdown'; f.st = 1.6; f.vel.set((S.x - fp.x) * 1.1, 11, (S.z - fp.z) * 1.1);
      });
      if (Math.hypot(p.x - S.x, p.z - S.z) > r + 0.3){ S.next = tw.every ?? 6.5; return; }
      S.off++;
      e.ward = W[Math.min(S.off, W.length - 1)];
      openFoe(e, tw.open ?? 2.6, S.off >= 3 ? 'BARE' : 'PLATE TORN OFF'); e.ward = W[Math.min(S.off, W.length - 1)];
      S.lift = 0.9; S.next = tw.every ?? 6.5;
      if (S.off >= 3) showBanner(words(tw.bareName, 'NO MORE BESKAR'), words(tw.bare, 'Nothing between you and him now.'), 2.6);
      return;
    }
    case 3: if (S.t > 1.1){ S.phase = 0; S.t = 0; } return;
  }
}
