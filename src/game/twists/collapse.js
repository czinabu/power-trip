// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE COLLAPSE (The Burning Archive, the way out): the roof comes in behind you and doesn't stop. A front of falling stone
// runs up the passage after the party (along -z), closing it for good as it goes; it hurries if you leave it well behind
// and eases off a little when it's almost on you, so it is always close. Under it you're hurt every moment you stay. Pieces
// of the roof come down ahead of you too, each on a ring drawn where it will land.
// It waits until the objective is running (a `flee` objective: game/journey.js). data/journey.js COLLAPSE has the numbers.
//   line: { … } the banner's line as it starts · end: [z] where it stops · any of COLLAPSE's numbers, to change them
import * as THREE from 'three';
import { TW, ev, defineEvent, prop, line, ringMesh, discMesh, heroes, hurtMe, shoveMe, meIn } from './kit.js';
import { G, player } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { groundAt } from '../../world/collision.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { S } from '../../audio/sfx.js';
import { distantBoom } from '../../audio/director.js';
import { event } from '../../audio/events.js';
import { COLLAPSE, DIM, ROUTE } from '../../data/journey.js';

const STONE = [0x80606c, 0xbc9480, 0x6a5058];
const slab = (w, h, d, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: STONE[k % 3], roughness: 0.95, flatShading: true })); m.castShadow = true; m.receiveShadow = true; m.userData.noBake = true; return prop(m); };

/* ROOF — one piece of it on a spot ahead of you. p: { x, y (the floor there), z, r, fuse, dmg } */
defineEvent('roof', {
  late: (p) => p.fuse - 0.2,
  start(e){
    const p = e.p, a = ringMesh(0xffa040, 0.1, 0.9), b = discMesh(0xff7a2a, 0.24);
    for (const m of [a, b]){ prop(m); m.position.set(p.x, p.y + 0.09, p.z); e.meshes.push(m); }
    a.scale.setScalar(p.r); b.scale.setScalar(0.01);
    const s = slab(p.r * 1.25, 0.9, p.r * 1.05, Math.round(Math.abs(p.x * 7)) % 3); s.visible = false; s.rotation.set(0.4, p.x, 0.25); e.meshes.push(s);
    burst(V3(p.x, p.y + 6, p.z), 0xa08c84, 6, 2, -3, 0.9); event('crack', V3(p.x, p.y + 6, p.z));
  },
  update(e, dt){
    const p = e.p, [ring, disc, s] = e.meshes, left = p.fuse - e.age;
    if (!e.hit){
      disc.scale.setScalar(Math.max(0.01, p.r * clamp(e.age / p.fuse, 0, 1)));
      ring.material.opacity = 0.5 + 0.45 * Math.abs(Math.sin(e.age * 14));
      if (left < 0.42){ s.visible = true; s.position.set(p.x, p.y + 0.4 + 7 * (left / 0.42), p.z); s.rotation.z += dt * 3; }
      if (left > 0) return true;
      e.hit = true; ring.visible = disc.visible = false; s.position.y = p.y + 0.35;
      burst(V3(p.x, p.y + 0.4, p.z), 0xb8a49c, 18, 7, 4, 1.1); S.boom(V3(p.x, p.y, p.z), 0.6);
      G.shake = Math.max(G.shake, 0.4 * clamp(1 - Math.hypot(playerPos().x - p.x, playerPos().z - p.z) / 14, 0, 1));
      if (meIn(p.x, p.z, p.r, p.y + 2.4) && hurtMe(p.dmg, p.x, p.z) !== 'none') shoveMe(5, p.x, p.z, 3);
      return true;
    }
    return left > -4;   // (it lies there a while: nothing you can bump into)
  },
});

const N = (tw, k) => tw[k] ?? COLLAPSE[k];
// a stretch of the passage closed for good: three slabs down across it, a breath apart
function closeUp(st, z){
  const y = groundAt(0, z, 6), w = ROUTE.out.half, inside = z > -82;
  for (let k = 0; k < 3; k++){
    const m = slab(inside ? 4.4 : w * 0.85, 2.2 + rand(0, 1.4), 1.8 + rand(0, 0.8), k + Math.round(-z)), x = (k - 1) * (inside ? 4 : w * 0.68) + rand(-0.5, 0.5);
    m.rotation.set(rand(-0.4, 0.4), rand(-0.4, 0.4), rand(-0.35, 0.35));
    st.falling.push({ m, y0: y + 9 + k, y1: y + 0.7 + rand(0, 0.8), t: -k * 0.09 }); m.position.set(x, y + 9 + k, z + rand(-0.5, 0.5));
  }
  if (!st.boomT || G.gt - st.boomT > 0.5){ st.boomT = G.gt; const d = Math.abs(playerPos().z - z); distantBoom(d); G.shake = Math.max(G.shake, clamp(0.75 - d / 30, 0.12, 0.7)); }
}

export default {
  mood: DIM.out,
  begin(tw){ TW.k = 1; TW.s = { run: 0, t: 0, front: N(tw, 'from'), shown: N(tw, 'from'), next: 1.2, falling: [], toldT: -9 }; },
  update(tw, dt, ctx){
    const st = TW.s, end = (tw.end || [-126])[0], me = playerPos();
    TW.k += (clamp((me.z + 130) / 14, 0, 1) - TW.k) * Math.min(1, dt * 3);   // (daylight as you come out)
    if (!ctx.guest){
      if (!st.run){ if (ctx.s && ctx.s.phase === 'run'){ st.run = 1; showBanner('THE ROOF IS COMING IN', line(tw), 3, { twist: 1, kicker: 'RUN' }); } else return; }
      if ((st.t += dt) > N(tw, 'wait') && st.front > end){
        // paced by whoever is furthest back: never far behind them, never quite unfair
        const lead = heroes().reduce((b, h) => Math.min(b, st.front - h.pos.z), 99);
        st.front = Math.max(end, st.front - N(tw, 'spd') * (lead > N(tw, 'lead') ? N(tw, 'hurry') : lead < N(tw, 'mercy') ? N(tw, 'ease') : 1) * dt);
      }
      if (ctx.s) ctx.s.front = st.front;
      if ((st.next -= dt) <= 0){
        const every = N(tw, 'every'), ahead = N(tw, 'ahead'), hs = heroes(), h = hs[Math.floor(Math.random() * hs.length)];
        st.next = rand(every[0], every[1]) / Math.max(1, hs.length * 0.8);
        if (h){ const z = h.pos.z - rand(ahead[0], ahead[1]), x = clamp(h.pos.x + rand(-1.6, 1.6), -ROUTE.out.half + 1, ROUTE.out.half - 1); if (z > end && z < -83) ev('roof', { x: Math.round(x * 10) / 10, y: groundAt(x, z, 6), z: Math.round(z * 10) / 10, r: N(tw, 'r'), fuse: N(tw, 'fuse'), dmg: N(tw, 'dmg') }); }
      }
    }
    if (!st.run) return;
    while (st.shown - N(tw, 'step') > st.front){ st.shown -= N(tw, 'step'); closeUp(st, st.shown + 1); }
    for (const f of st.falling){ if (f.t >= 0.3) continue; f.t += dt; const u = clamp(f.t / 0.3, 0, 1); f.m.position.y = f.y0 + (f.y1 - f.y0) * u * u; if (u >= 1) burst(V3(f.m.position.x, f.y1, f.m.position.z), 0xa8948c, 7, 6, 3, 1.2); }
    // the dust rolling ahead of it, grit off the ceiling over your head
    const w = ROUTE.out.half, fy = groundAt(0, st.front, 6);
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 40) burst(V3(rand(-w, w), fy + rand(0.2, 4), st.front - rand(0, 1.5)), Math.random() < 0.2 ? 0xff9a50 : 0x9c8880, 2, 3, 1, 1.4);
    if (Math.random() < dt * 8) burst(V3(me.x + rand(-3, 3), me.y + 5.5, me.z - rand(0, 7)), 0xb8a49c, 1, 1, -6, 0.6);
    G.shake = Math.max(G.shake, 0.08);
    // under it
    if (me.z > st.front + 0.4 && player.hp > 0 && !player.downed && G.mode === 'play'){
      hurtMe(N(tw, 'dps') * dt, me.x, st.front + 3, { silent: true });
      me.z -= 1.5 * dt;   // (carried along: nobody is walled in behind it)
      if (G.gt - st.toldT > 1.6){ st.toldT = G.gt; floater(V3(me.x, me.y + 1.9, me.z), 'IT\'S ON YOU · RUN', '#ff9a5a'); }
    }
  },
  snap(){ const s = TW.s; return [s.run, Math.round(s.front * 10) / 10]; },
  sync(tw, w){ const s = TW.s; if (w[0] && !s.run){ s.run = 1; } s.front = w[1]; },
};
