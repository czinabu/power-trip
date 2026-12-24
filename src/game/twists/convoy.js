// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CONVOY (The Iron Road): three hover trucks run for the gate, and the one you're after rides the bed of the last,
// beside its gun, which shells the road behind it. Catch it and it jumps down to fight you while the trucks roll on; then
// it runs for the bed again. Short of the gate your own side's gunship finds them, the three go over one after another,
// and it has the last of the road to do on foot. The wrecks are still burning when you fight it there.
//   Ways through the shells: weave (they walk up the road at you, a ring each) · get off the ground · put the gun out
//   (your sights on it, and hold: the truck slews and it takes them a while to bring it back) · catch up: it won't fire
//   on its own.
//   gap: m between trucks · stop: m short of the leg's end the gunship finds them · every: s between salvos (hold: while
//   they're halted) · shells: in one · r, dmg: each one's · out: s the gun is down for · name, kicker, line: when it's
//   first seen · found, foot: when the gunship comes · wrecks: where each ends up, last truck first: { x, z, yaw, side:
//   1 or -1, the way it rolls } · after: 1 it is over already (the duel that follows: only the wrecks)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TW, ev, prop, line, words, pickHero, puffAt, tell, smooth, paceOf } from './kit.js';
import { takeFoe, giveFoe, hop, hopping, ours } from './foehand.js';
import { G, player, solids, isGunner } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { playerPos, fwd } from '../../player/helpers.js';
import { groundAt, segBlockedTall, solidsChanged, findClearSpawn } from '../../world/collision.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { sparks, puff, explosion } from '../../fx/ink.js';
import { S as SFX, sfx } from '../../audio/sfx.js';

const N = 3, DECK = 1.46, GUN_Z = -2.35, GUN_Y = 2.35;   // trucks · the bed's height · where the gun stands on it
const RIDE = 0, HIT = 1, OVER = 1.1;                    // rolling · found by the gunship · s a truck takes to go over
const DUE = (i) => 1.5 + i * 0.28, SWERVE = 0.62;       // when each is hit · how far off the road it has got by then
const r1 = (n) => Math.round(n * 10) / 10, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.12, ...o });

// a hover truck, facing +z: a slab of a hull on four pods, a cab, and a bed with cargo on it (or the gun)
function truckMesh(last, i){
  const g = new THREE.Group(), A = [], B = [], C = [], L = [], box = (l, w, h, d, x, y, z, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rx) b.rotateX(rx); b.translate(x, y, z); l.push(b); };
  box(A, 2.7, 0.5, 7.2, 0, 1.2, 0); box(A, 2.5, 1.35, 1.9, 0, 2.05, 2.55); box(A, 2.3, 0.5, 1.1, 0, 1.55, 3.75, 0.5);
  box(B, 2.9, 0.22, 7.4, 0, 0.92, 0); box(B, 2.2, 0.55, 0.1, 0, 2.35, 3.52, -0.18); for (const s of [-1, 1]){ box(B, 0.12, 0.42, 4.6, s * 1.3, 1.66, -1.1); box(C, 0.06, 0.16, 6.6, s * 1.38, 1.24, 0); }
  box(B, 2.6, 0.42, 0.12, 0, 1.66, -3.45);
  for (const x of [-1.15, 1.15]) for (const z of [-2.4, 2.4]){ const p = new THREE.CylinderGeometry(0.52, 0.44, 0.42, 14); p.translate(x, 0.75, z); B.push(p); const d = new THREE.CylinderGeometry(0.4, 0.4, 0.05, 14); d.translate(x, 0.53, z); L.push(d); }
  for (const x of [-0.7, 0.7]){ const e = new THREE.CylinderGeometry(0.24, 0.3, 0.5, 12); e.rotateX(Math.PI / 2); e.translate(x, 1.2, -3.75); B.push(e); const f = new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12); f.rotateX(Math.PI / 2); f.translate(x, 1.2, -4.01); L.push(f); }
  if (!last){ box(C, 1.9, 1.15, 1.8, -0.1, 2.05, 0.2); box(A, 1.6, 0.9, 1.5, 0.15, 1.92, -1.9); box(B, 2.0, 0.1, 1.9, -0.1, 2.3, 0.2); }
  for (const [l, m] of [[A, std(0x9a7a58)], [B, std(0x4a5058)], [C, std(i === 1 ? 0xb06a2c : i ? 0x5c7a86 : 0xc89a34)], [L, new THREE.MeshBasicMaterial({ color: 0xffa050, toneMapped: false })]]){
    if (!l.length) continue;
    const q = new THREE.Mesh(mergeGeometries(l.map(b => b.index ? b.toNonIndexed() : b)), m); q.castShadow = l !== L; g.add(q); l.forEach(b => b.dispose());
  }
  if (last){
    const t = new THREE.Group(), dark = std(0x5a606a), base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.75, 14), dark); base.position.set(0, 1.8, GUN_Z); g.add(base);
    t.position.set(0, GUN_Y, GUN_Z); const h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.9), dark); t.add(h);
    for (const x of [-0.24, 0.24]){ const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.7, 10), std(0x22262c)); b.rotation.x = Math.PI / 2; b.position.set(x, 0.05, 1.1); t.add(b); const m = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 14), new THREE.MeshBasicMaterial({ color: 0xff7a3a, toneMapped: false })); m.position.set(x, 0.05, 1.95); t.add(m); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false })); eye.position.set(0, 0.3, 0.42); t.add(eye);
    t.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(t); g.userData.gun = t; g.userData.eye = eye;
  }
  return g;
}
// where the leg is, d metres along it (and on past either end, straight on)
function along(P, d){
  let k = 0; while (k < P.pts.length - 2 && d > P.cum[k + 1]) k++;
  const a = P.pts[k], b = P.pts[k + 1], t = (d - P.cum[k]) / (P.cum[k + 1] - P.cum[k] || 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const wreckOf = (tw, i) => (tw.wrecks && tw.wrecks[i]) || null;

export default {
  fadeOwn: true,   // (the wrecks burn on: they go with the mission)
  mood: null,
  begin(tw, ctx){
    const S = TW.s = { p: tw.after ? HIT : RIDE, t: 0, d: 0, at: [], pos: [], m: [], hit: Array(N).fill(tw.after ? -9 : null), from: null,
                       on: true, air: false, hop: null, foe: null, out: 0, heat: 0, next: 3.6, sol: [], mine: 0, mineT: 0, hum: 0 };
    for (let i = 0; i < N; i++){ const m = prop(truckMesh(i === 0, i)); m.visible = false; S.m.push(m); }
    if (tw.after){ for (let i = 0; i < N; i++){ const w = wreckOf(tw, i); S.at[i] = [w.x, w.z, w.yaw]; } return; }
    if (ctx.guest || !ctx.s || !ctx.s.P) return;
    S.d = ctx.s.d; this.place(tw, S, ctx.s); this.bed(S, ctx.s, ctx.quarry, 1, 0);
  },
  // the three on the road: the last one S.d along it, the others ahead of it
  place(tw, S, s){
    for (let i = 0; i < N; i++){
      const d = S.d + i * (tw.gap ?? 9), a = along(s.P, d - 2.6), b = along(s.P, d + 2.6);
      S.at[i] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1])];
    }
  },
  // the bed under it (game/mission.js placeOnPath): k: how far onto it it is · h: the arc of a leap on or off
  bed(S, s, q, k, h){
    const a = S.at[0]; S.air = k > 0 && k < 1; S.on = k > 0;
    s.deck = k > 0 && a ? [a[0], (S.y ?? groundAt(a[0], a[1], 3)) + DECK, a[1], k, h] : null;
    if (q) q.air = S.air;
  },
  update(tw, dt, ctx){
    const S = TW.s, q = ctx.quarry, s = ctx.s;
    S.t += dt; TW.k = 1;
    if (!ctx.guest){
      if (!TW.fade && !tw.after && s && s.P) this.host(tw, S, dt, s, q);
      if (S.from) this.scatter(tw, S);
    } else if (q && !tw.after){ q.deck = S.on && !S.air; q.air = S.air; }
    const p = playerPos(), k = ctx.guest ? 1 - Math.exp(-14 * dt) : 1;   // (a guest's follow the host's as its quarry does: it stays on the bed)
    S.m.forEach((m, i) => {
      const a = S.at[i]; if (!a) return;
      const P = S.pos[i] || (S.pos[i] = [...a, groundAt(a[0], a[1], 3)]), mx = (a[0] - P[0]) * k, mz = (a[1] - P[1]) * k;
      P[0] += mx; P[1] += mz; P[2] += wrap(a[2] - P[2]) * Math.min(1, dt * (ctx.guest ? 14 : 8)); P[3] += (groundAt(P[0], P[1], 3) - P[3]) * Math.min(1, dt * 7);
      const v = Math.hypot(mx, mz) / Math.max(dt, 1e-3), over = S.hit[i] != null ? clamp((TW.t - S.hit[i]) / OVER, 0, 1) : 0, w = wreckOf(tw, i), sd = w ? w.side : 1;
      m.visible = true;
      if (!over){
        m.position.set(P[0], P[3], P[1]); m.rotation.set(0, P[2], 0, 'YXZ');
        if (v > 2 && Math.random() < dt * 22) puff(V3(P[0] - Math.sin(P[2]) * 3 + rand(-1, 1), P[3] + 0.3, P[1] - Math.cos(P[2]) * 3 + rand(-1, 1)), 0x8a7a6a, 1.5, 0.9, V3(-Math.sin(P[2]) * 2, 1.2, -Math.cos(P[2]) * 2));
        if (i === 0) S.y = P[3];
      } else {   // over it goes, up off its pods and onto its side
        const e = smooth(over), up = Math.sin(over * Math.PI);
        m.position.set(P[0], P[3] + 1.35 * e + up * 1.5, P[1]); m.rotation.set(up * 0.35, P[2], -sd * 1.42 * e, 'YXZ');
        const bx = P[0] + Math.cos(P[2]) * sd * 1.6 * e, bz = P[1] - Math.sin(P[2]) * sd * 1.6 * e;   // (its hull is over on that side now)
        if (over < 1){ if (Math.random() < dt * 60) sparks(V3(bx, P[3] + 0.4, bz), 0xffb050, 3, 9, { life: 0.5, grav: 12 }); }
        else {
          if (!m.userData.down){
            m.userData.down = true;
            if (TW.t - S.hit[i] < 3){ puffAt(bx, bz, 0x6a5a4a, 12); SFX.boom(V3(bx, 0.5, bz), 0.7); }
            for (const c of m.children) if (c.material && c.material.isMeshStandardMaterial) c.material.color.multiplyScalar(0.42); else if (c.isMesh) c.visible = false;   // (scorched, and its lights are out)
          }
          if (Math.hypot(bx - p.x, bz - p.z) < 50) this.burn(dt, bx, P[3], bz, P[2]);
        }
      }
      this.solid(S, i, over >= 1 ? 2 : over || i === 0 && !(S.on && !S.air) && Math.hypot(a[0] - (S.qx ?? 1e3), a[1] - (S.qz ?? 1e3)) < 5 ? 0 : 1, P, sd);
    });
    if (S.p === RIDE) this.gun(tw, S, dt, p);
    // the engines, and the air they push
    const a = S.pos[0]; if (a && S.hit[0] == null && (S.hum -= dt) <= 0){ S.hum = 0.45; const d = Math.hypot(a[0] - p.x, a[1] - p.z); if (d < 40) sfx(64, 0.55, 'sawtooth', 0.045 * (1 - d / 44), 58); }
  },
  burn(dt, x, y, z, yaw){
    const f = rand(-2.6, 2.6), fx = x + Math.sin(yaw) * f, fz = z + Math.cos(yaw) * f;
    if (Math.random() < dt * 22) burst(V3(fx + rand(-0.6, 0.6), y + rand(1.2, 2.2), fz + rand(-0.6, 0.6)), Math.random() < 0.6 ? 0xff8a30 : 0xffc060, 2, 1.4, 4.2, 0.85);
    if (Math.random() < dt * 4) puff(V3(fx, y + 2.8, fz), 0x33302e, 2.4, 1.8, V3(0.6, 2.4, 0));
  },
  // something to run round, wherever each one is: two stout posts, fore and aft (a truck stands at any angle). as: 0
  // nothing, 1 on its pods, 2 on its side
  solid(S, i, as, P, sd){
    const L = S.sol[i] || (S.sol[i] = []);
    if (!as || L.length && L.as !== as){ if (L.length){ for (const c of L.splice(0)){ const k = solids.indexOf(c); if (k >= 0) solids.splice(k, 1); } solidsChanged(); } L.as = 0; if (!as) return; }
    if (L.as === 2) return;   // (it isn't going anywhere)
    const o = as === 2 ? sd * 1.75 : 0, x = P[0] + Math.cos(P[2]) * o, z = P[1] - Math.sin(P[2]) * o;
    for (let k = 0; k < 2; k++){
      const c = L[k] || { r: as === 2 ? 1.5 : 1.4, h: as === 2 ? 2.4 : i ? 2.7 : DECK, carrier: true };
      c.x = x + Math.sin(P[2]) * (k ? 1.9 : -1.9); c.z = z + Math.cos(P[2]) * (k ? 1.9 : -1.9);
      if (!L[k]){ L.push(c); solids.push(c); }
    }
    L.as = as; solidsChanged();
  },
  host(tw, S, dt, s, q){
    const fight = s.clash || null, go = S.p === RIDE, max = s.P.len - 1 - (N - 1) * (tw.gap ?? 9);
    if (q && q.g){ S.qx = q.g.position.x; S.qz = q.g.position.z; }
    if (go){
      // while it fights you the trucks draw off; after, they ease up for it to catch them
      const lead = S.d - s.d;
      S.d = fight ? Math.max(S.d, Math.min(S.d + dt * 7, s.d + 13, max)) : lead > 0 ? Math.max(S.d, s.d + lead - dt * 4.5) : s.d + Math.min(0, lead + dt * 14);
      this.place(tw, S, s);
    }
    // off the bed with a leap when you've caught it
    if (fight !== S.foe){ if (fight && S.on) this.down(S, fight); else if (S.foe && S.foe.hop) giveFoe(S.foe, 0.2); S.foe = fight; }
    if (fight && fight.hop && (!ours(fight) || !hopping(fight, dt))) giveFoe(fight, 0.25);
    // …and up onto it again
    const want = go && !fight && Math.abs(S.d - s.d) < (S.on ? 4 : 2.4) ? 1 : 0;
    if (fight){ S.hop = null; this.bed(S, s, q, 0, 0); }
    else {
      if (want !== (S.hop ? S.hop.to : S.on ? 1 : 0)) S.hop = { t: 0, to: want, dur: want ? 0.55 : 0.75, h: want ? 1.0 : 1.6 };
      const H = S.hop;
      if (H){
        H.t += dt; const u = Math.min(1, H.t / H.dur);
        this.bed(S, s, q, H.to ? Math.max(0.001, u) : 1 - u, H.h * 4 * u * (1 - u));
        if (u >= 1){ S.hop = null; if (q){ const g = q.g.position; puff(V3(g.x, g.y + 0.1, g.z), 0xb0a898, 1.4, 0.4, V3(0, 0.5, 0)); SFX.land(0.5); } }
      } else this.bed(S, s, q, S.on ? 1 : 0, 0);
    }
    if (!go) return;
    if (S.trip){ s.tripT = S.trip; S.trip = 0; }   // (its gun blown out from under it, the truck slews)
    if (!S.told && S.t > 4.6){ S.told = 1; showBanner(words(tw.name, 'THE CONVOY'), line(tw), 4.4, { kicker: words(tw.kicker, 'THE LAST TRUCK HAS A GUN') }); }
    if (s.d > s.P.len - (tw.stop ?? 24) && !s.hold && !fight && s.stand.every(t => t.done)){ this.found(tw, S, s); return; }
    // the gun
    if (S.out > 0){ S.out = Math.max(0, S.out - dt); if (!S.out){ S.heat = 0; S.next = 1.6; } return; }
    S.heat = Math.max(0, S.heat - dt * 0.06);
    if ((S.next -= dt) > 0 || fight || !q) return;
    const a = S.at[0], gx = a[0] + Math.sin(a[2]) * GUN_Z, gz = a[1] + Math.cos(a[2]) * GUN_Z, h = pickHero(gx, gz), v = paceOf(h), d = Math.hypot(h.pos.x - gx, h.pos.z - gz);
    if (!s.seen || d < 7 || d > 38 || segBlockedTall(gx, gz, h.pos.x, h.pos.z, 2.8)){ S.next = 0.5; return; }
    const halt = !!s.hold, n = halt ? 2 : tw.shells ?? 4, tx = h.pos.x + clamp(v.x, -8, 8) * 0.55, tz = h.pos.z + clamp(v.z, -8, 8) * 0.55, side = Math.random() < 0.5 ? -1 : 1, L = Math.hypot(tx - gx, tz - gz) || 1, ux = (tx - gx) / L, uz = (tz - gz) / L;
    S.next = (halt ? tw.hold ?? 5.5 : tw.every ?? 3.4) * diffTellMul();
    for (let i = 0; i < n; i++){
      const f = halt ? L : L * (0.62 + i * 0.19), off = side * (halt ? (i ? 2.6 : -0.4) : (i % 2 ? 1 : -1) * rand(0.3, 1.5));
      ev('blast', { x: r1(gx + ux * f - uz * off), z: r1(gz + uz * f + ux * off), r: tw.r ?? 2.1, fuse: r1((0.8 + i * 0.2) * diffTellMul()), dmg: tw.dmg ?? 14, foe: 40, from: [r1(gx), GUN_Y, r1(gz)], col: 0xff7a3a });
    }
  },
  // caught: it jumps down between you and the trucks as they pull away
  down(S, e){
    const p = e.group.position, h = pickHero(p.x, p.z).pos, dx = h.x - p.x, dz = h.z - p.z, l = Math.hypot(dx, dz) || 1, r = clamp(l - 1.4, 2.4, 3.6);
    const c = findClearSpawn(p.x + dx / l * r, p.z + dz / l * r, 0.8);
    takeFoe(e, { hyper: true }); e.flipY = DECK; p.y = DECK; hop(e, c.x, c.z, 0.5, 0.8);
  },
  // the gunship finds them, short of the gate: they scatter off the road, and it gets all three
  found(tw, S, s){
    S.p = HIT; S.t = 0; S.out = 0; S.from = S.at.map(a => [...a]);
    s.tripT = 1.3;   // (it lands hard: the trucks are off the road by the time it runs on)
    const a = S.at[0], c = S.at[N - 1], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1;
    ev('flyby', { x: r1(a[0]), z: r1(a[1]), dx: dx / l, dz: dz / l });
    for (let i = 0; i < N; i++){ const [x, z] = this.off(tw, S, i, SWERVE); ev('blast', { x: r1(x), z: r1(z), r: 3.4, fuse: DUE(i), dmg: 12, foe: 60, col: 0x7ad0ff, big: 1 }); }
    showBanner(words(tw.found, 'THE CONVOY IS FOUND'), words(tw.foot, 'Stand clear of the trucks.'), 3.2, { kicker: words(tw.name, 'THE CONVOY') });
  },
  // how far truck i has got from where it was found to where it ends (u: 0..1): a swerve that starts straight on
  off(tw, S, i, u){
    const a = S.from[i], w = wreckOf(tw, i); if (!w) return a;
    const r = Math.min(4.5, 0.6 * Math.hypot(w.x - a[0], w.z - a[1])), mx = a[0] + Math.sin(a[2]) * r, mz = a[1] + Math.cos(a[2]) * r, i0 = (1 - u) * (1 - u), i1 = 2 * u * (1 - u), i2 = u * u;
    return [a[0] * i0 + mx * i1 + w.x * i2, a[1] * i0 + mz * i1 + w.z * i2, a[2] + wrap(w.yaw - a[2]) * smooth(u)];
  },
  scatter(tw, S){
    for (let i = 0; i < N; i++){
      const T = DUE(i), o = clamp((S.t - T) / OVER, 0, 1);
      S.at[i] = this.off(tw, S, i, S.t < T ? SWERVE * S.t / T : SWERVE + (1 - SWERVE) * (1 - (1 - o) * (1 - o)));
      if (S.t >= T && S.hit[i] == null) S.hit[i] = TW.t;
    }
  },
  // the gun, on this screen: it follows whoever is nearest, and this hero's fire on it counts
  gun(tw, S, dt, p){
    const m = S.m[0], t = m.userData.gun, P = S.pos[0]; if (!t || !P) return;
    const gx = P[0] + Math.sin(P[2]) * GUN_Z, gz = P[1] + Math.cos(P[2]) * GUN_Z, dead = S.out > 0, h = pickHero(gx, gz), want = dead ? Math.PI : wrap(Math.atan2(h.pos.x - gx, h.pos.z - gz) - P[2]);
    t.rotation.y += wrap(want - t.rotation.y) * Math.min(1, dt * 4); t.rotation.x += ((dead ? 0.5 : 0.03) - t.rotation.x) * Math.min(1, dt * 6); m.userData.eye.visible = !dead;
    const at = V3(gx, m.position.y + GUN_Y, gz);
    if (dead !== !!S.wasOut){ S.wasOut = dead; if (dead){ explosion(at, 1.8); SFX.boom(at, 0.9); floater(V3(gx, at.y + 1.3, gz), 'THE GUN IS OUT', '#ffe27a', 'key'); SFX.reward(0); } }
    if (dead){ if (Math.random() < dt * 14) puff(at, 0x3a3a40, 1.2, 1, V3(0, 2.4, 0)); return; }
    if (!isGunner() || player.hp <= 0 || player.downed || G.mode !== 'play' || G.cutscene) return;
    const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz) || 1, f = fwd(), ahead = (dx * f.x + dz * f.z) / d;
    if (d > 36 || ahead < 0.985 - 0.4 / Math.max(6, d) || segBlockedTall(p.x, p.z, gx, gz, 2.2)) return;
    let add = 0;
    if (G.gt - (player.atkPressAt ?? -9) < 0.1 && S.pressed !== player.atkPressAt){ S.pressed = player.atkPressAt; add = 0.11; } else if (player.firing) add = dt * 0.55;
    if (!add) return;
    S.mine += add; if (Math.random() < 0.5) sparks(at, 0xffc060, 3, 7, { life: 0.35 });
    if ((S.mineT -= dt) <= 0 || S.mine > 0.1){ S.mineT = 0.2; tell(['gun', Math.round(S.mine * 100) / 100]); S.mine = 0; }
  },
  heard(tw, a){
    const S = TW.s;
    if (a[0] !== 'gun' || S.p !== RIDE || S.out > 0 || !(a[1] > 0)) return;
    S.heat += Math.min(0.5, a[1]);
    if (S.heat >= 1){ S.out = tw.out ?? 7; S.heat = 0; S.trip = 1.2; }
  },
  note(tw){ const S = TW.s; return !tw.after && S.p === RIDE && S.out > 0 ? 'ITS GUN IS OUT' : null; },
  snap(tw){ const S = TW.s; return tw.after ? null : [S.p, S.on ? 1 : 0, S.air ? 1 : 0, r1(S.out), S.at.map(a => [Math.round(a[0] * 100) / 100, Math.round(a[1] * 100) / 100, Math.round(a[2] * 100) / 100]), S.hit.map(h => h == null ? -1 : r1(TW.t - h))]; },
  sync(tw, w){ const S = TW.s; S.p = w[0]; S.on = !!w[1]; S.air = !!w[2]; S.out = w[3]; S.at = w[4]; w[5].forEach((h, i) => { if (h >= 0 && S.hit[i] == null) S.hit[i] = TW.t - h; }); },
  // the chase is over: whatever it missed (the console's skip), they're down
  done(tw){ const S = TW.s; if (S.p === RIDE && !TW.guest && tw.wrecks){ S.p = HIT; S.from = S.at.map(a => [...a]); S.t = 0; } },
  end(){ const S = TW.s; for (const L of S.sol || []) for (const c of L || []){ const k = solids.indexOf(c); if (k >= 0) solids.splice(k, 1); } solidsChanged(); },
};
