// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// IT THROWS THE STREET AT YOU (The Long Chase, both runs through Khel Dar): the quarry doesn't only run. It leaves a
// crate hanging in the air behind it and sends it back down the street at you, and it pulls a load down off a roof to
// shut the way. The Mandalorian's bounty is a droid with no such tricks, so its crates carry a charge.
//   Ways to answer a crate: jump it · step out of its lane · hit it. A saber cuts it in half, and a cut left to the last
//   moment sends it back; a gun sets it off, and shot early it goes off in the droid's back. Either one trips the quarry
//   and you gain on it. A dropped load is something to vault, or run round.
//   every: [least, most] s between them · first: s into the leg · dmg: a crate's, a load's · speed: m/s of a crate ·
//   trip: s it stumbles for · charge: { hero: true } whose crates blow up · line: { … }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TW, ev, defineEvent, prop, line, words, laneMesh, layLane, hurtMe, shoveMe, foesIn, hurtFoe, puffAt, pickHero, tell, paceOf } from './kit.js';
import { G, player, solids, isGunner, heroKey } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { playerPos, fwd } from '../../player/helpers.js';
import { segBlockedTall, solidsChanged, groundAt } from '../../world/collision.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { sparks, explosion } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';

const CUT = 3.1, LATE = 0.17, R = 0.85;   // how far off a blade takes it (m) · how late a press sends it back (s) · its half-width
const r1 = (n) => Math.round(n * 10) / 10;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.1, ...o });
function crateMesh(charge, glow){
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 1.42), std(0xd0a468)); g.add(b);
  // a frame round it, and a cross on each side, so it reads as a crate from any angle as it tumbles
  const bars = []; for (const u of [-0.7, 0.7]) for (const v of [-0.7, 0.7]){ bars.push(new THREE.BoxGeometry(1.56, 0.18, 0.18).translate(0, u, v), new THREE.BoxGeometry(0.18, 1.56, 0.18).translate(u, 0, v), new THREE.BoxGeometry(0.18, 0.18, 1.56).translate(u, v, 0)); }
  for (const z of [-0.73, 0.73]) bars.push(new THREE.BoxGeometry(1.8, 0.16, 0.06).rotateZ(Math.PI / 4).translate(0, 0, z), new THREE.BoxGeometry(0.06, 0.16, 1.8).rotateX(Math.PI / 4).translate(z, 0, 0));
  g.add(new THREE.Mesh(mergeGeometries(bars), std(0x7a4c2a))); bars.forEach(q => q.dispose());
  if (glow){ const h = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.86, 1.86), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.4, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.userData.glow = true; g.add(h); g.userData.glow = h; }
  if (charge){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 14), std(0x2a2e36)); c.rotation.x = Math.PI / 2; c.position.z = 0.8; g.add(c);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false })); l.position.z = 0.92; g.add(l); g.userData.light = l; }
  g.traverse(o => { if (o.isMesh && !o.userData.glow) o.castShadow = true; });
  return g;
}

// a crate sent back down the street. p: { x, z, y, dx, dz (unit), spd, len, fuse, dmg, blast }
defineEvent('hurl', {
  late: (p) => p.fuse + p.len / p.spd - 0.3,
  start(e){
    const p = e.p;
    e.lane = prop(laneMesh(p.blast ? 0xffa030 : 0xff4a3a, 0.2)); e.meshes.push(e.lane); layLane(e.lane, p.x, p.z, p.x + p.dx * p.len, p.z + p.dz * p.len, R * 2.3); e.lane.position.y = p.y + 0.09;
    e.body = prop(crateMesh(p.blast, p.blast ? 0xffa030 : 0xff5a4a)); e.meshes.push(e.body); e.body.position.set(p.x, p.y + 0.8, p.z); e.hot = 0; e.foes = new Set();
    e.spin = [rand(-3, 3), rand(-3, 3), rand(-2, 2)]; event('heave', e.body.position, { secs: Math.max(0.2, p.fuse - e.age) });
  },
  update(e, dt){
    const p = e.p, b = e.body, up = clamp(e.age / p.fuse, 0, 1);
    if (e.gone) return e.age - e.gone < 0.4;
    if (up < 1){   // it lifts, and hangs there
      b.position.y = p.y + 0.8 + 0.55 * up + (Math.random() - 0.5) * 0.05; b.rotation.set(e.spin[0] * up * 0.4, e.spin[1] * up * 0.4, e.spin[2] * up * 0.3);
      e.lane.material.opacity = 0.12 + 0.2 * Math.abs(Math.sin(e.age * 10));
      if (Math.random() < dt * 20) burst(V3(p.x + rand(-0.8, 0.8), p.y + 0.3, p.z + rand(-0.8, 0.8)), p.blast ? 0xffb060 : 0xff6a5a, 1, 1.5, 3, 0.6);
    } else {
      if (!e.flew){ e.flew = true; SFX.whoosh(b.position, true); }
      const run = (e.age - p.fuse) * p.spd;
      if (run > p.len){ this.smash(e, 'end'); return true; }
      b.position.set(p.x + p.dx * run, p.y + 1.15 + Math.sin(run * 0.5) * 0.12, p.z + p.dz * run); b.rotation.x += e.spin[0] * dt * 2; b.rotation.y += e.spin[1] * dt * 2; b.rotation.z += e.spin[2] * dt * 2;
      e.lane.material.opacity *= 0.95;
    }
    if (b.userData.light) b.userData.light.visible = Math.sin(e.age * (16 + 20 * up)) > 0;
    // your answer to it
    const me = playerPos(), q = b.position, dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), ago = G.gt - (player.atkPressAt ?? -9), on = player.hp > 0 && !player.downed && G.mode === 'play';
    if (on && isGunner()){   // held in your sights and shot at
      const f = fwd(), ahead = d > 0.5 ? (dx * f.x + dz * f.z) / d : 1;
      if (d < 26 && ahead > 0.985 - 0.5 / Math.max(6, d)){
        if (ago < 0.1 && e.pressed !== player.atkPressAt){ e.pressed = player.atkPressAt; e.hot += 0.14; } else if (player.firing) e.hot += dt;
        if (e.hot > 0.26){ const early = Math.hypot(q.x - p.x, q.z - p.z) < 4; floater(V3(q.x, q.y + 1.2, q.z), early ? 'SET OFF IN ITS BACK' : 'SHOT DOWN', early ? '#ffe27a' : '#bfe0ff', 'key'); this.smash(e, 'shot'); if (early) tell(['trip', e.id]); return true; }
      }
    } else if (on && d < CUT && ago < 0.34 && up >= 1 && dx * p.dx + dz * p.dz < 0.4){   // cut
      const late = ago < LATE && d < CUT * 0.86;
      floater(V3(me.x, me.y + 2.3, me.z), late ? 'SENT BACK' : 'CUT IN HALF', late ? '#ffe27a' : '#bfe0ff', 'key'); SFX.clash(q); G.shake = Math.max(G.shake, 0.3);
      if (late){ e.back = true; tell(['trip', e.id]); }
      this.smash(e, late ? 'back' : 'cut'); return true;
    }
    if (on && up >= 1 && !e.me && d < R + 0.5 && me.y < p.y + 1.75){
      e.me = true;
      if (hurtMe(p.dmg, q.x, q.z) !== 'none'){ shoveMe(11, 0, 0, 4, [p.dx, p.dz]); this.smash(e, 'hit'); return true; }
    }
    foesIn(q.x, q.z, R + 0.6, (f) => { if (up >= 1 && !e.foes.has(f)){ e.foes.add(f); hurtFoe(f, 45, q.x - p.dx, q.z - p.dz, 12); } });
    return true;
  },
  // it comes apart: cut, shot, spent, or on somebody
  smash(e, how){
    const p = e.p, q = e.body.position; e.gone = e.age; e.how = how; e.body.visible = e.lane.visible = false;
    burst(V3(q.x, q.y, q.z), 0xb09060, 18, 8, 4, 1); sparks(V3(q.x, q.y, q.z), 0xd0b080, 10, 9, { life: 0.5, grav: 12 });
    if (p.blast){
      explosion(V3(q.x, q.y, q.z), 2.2); SFX.boom(V3(q.x, q.y, q.z), 0.9);
      const me = playerPos(); if (how === 'end' && Math.hypot(me.x - q.x, me.z - q.z) < 2.6) hurtMe(p.dmg * 0.7, q.x, q.z);
      foesIn(q.x, q.z, 3, (f) => hurtFoe(f, 50, q.x, q.z, 12));
    } else event('smash', q);
    if (how === 'back'){ const t = V3(p.x + p.dx * 2, p.y + 1.4, p.z + p.dz * 2); for (let i = 1; i <= 8; i++) burst(V3(q.x + (t.x - q.x) * i / 8, q.y + 0.3, q.z + (t.z - q.z) * i / 8), 0xffe0a0, 3, 3, 1, 0.6); }
  },
});

// a load brought down across the street: { x, z, y, yaw, w, fuse, dmg, life }. It stays there, low enough to vault
defineEvent('topple', {
  late: (p) => p.life - 1,
  start(e){
    const p = e.p, g = e.body = prop(new THREE.Group()), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    e.meshes.push(g); g.position.set(p.x, p.y + 9, p.z); g.rotation.y = p.yaw; g.visible = false;
    const n = Math.max(2, Math.round(p.w / 1.5));
    for (let i = 0; i < n; i++){ const k = crateMesh(false); k.scale.setScalar(0.68 + 0.1 * ((i * 7) % 3)); k.position.set(-p.w / 2 + (i + 0.5) * p.w / n, 0.52, ((i * 5) % 3 - 1) * 0.18); k.rotation.y = (i * 1.7) % 1 - 0.5; g.add(k); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, p.w + 1.6, 8), std(0x5a4a3a)); pole.rotation.z = Math.PI / 2 - 0.05; pole.position.set(0.3, 1.12, 0.1); g.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(p.w * 0.75, 1.5, 8, 3), std([0xb8402a, 0x2a6a8a, 0xd8a03a][e.id % 3], { side: THREE.DoubleSide })); cloth.rotation.x = -1.05; cloth.position.set(-0.3, 0.8, 0.62); g.add(cloth);
    e.lane = prop(laneMesh(0xff5a2a, 0.25)); e.meshes.push(e.lane); layLane(e.lane, p.x - c * p.w / 2, p.z + s * p.w / 2, p.x + c * p.w / 2, p.z - s * p.w / 2, 1.9); e.lane.position.y = p.y + 0.09;
    e.across = Math.abs(c) > Math.abs(s); event('shed', V3(p.x, p.y + 5, p.z), { secs: Math.max(0.2, p.fuse + 0.36 - e.age) });
  },
  update(e){
    const p = e.p, t = e.age, FALL = 0.36;
    if (t < p.fuse){ e.lane.material.opacity = 0.14 + 0.24 * t / p.fuse; return true; }
    const u = clamp((t - p.fuse) / FALL, 0, 1), me = playerPos(), hx = e.across ? p.w / 2 : 0.6, hz = e.across ? 0.6 : p.w / 2;
    e.body.visible = true; e.body.position.y = p.y + 9 * (1 - u * u);
    if (u >= 1 && !e.down){
      e.down = true; e.lane.visible = false;
      for (let i = -2; i <= 2; i++) puffAt(p.x + (e.across ? i * p.w / 5 : 0), p.z + (e.across ? 0 : i * p.w / 5), 0xb89868, 5);
      SFX.boom(V3(p.x, p.y, p.z), 0.7); event('smash', V3(p.x, p.y + 0.5, p.z)); if (Math.hypot(me.x - p.x, me.z - p.z) < 18) G.shake = Math.max(G.shake, 0.35);
      if (Math.abs(me.x - p.x) < hx + 0.5 && Math.abs(me.z - p.z) < hz + 0.5 && me.y < p.y + 1.6){ hurtMe(p.dmg, p.x, p.z); shoveMe(8, p.x, p.z, 4); }
      foesIn(p.x, p.z, p.w / 2 + 1, (f, q) => { if (Math.abs(q.x - p.x) < hx + 0.5 && Math.abs(q.z - p.z) < hz + 0.5) hurtFoe(f, 60, p.x, p.z, 10); });
      solids.push(e.sol = { x: p.x, z: p.z, hx, hz, h: p.y + 1.1, box: true, fallen: true }); solidsChanged();
    }
    if (t > p.life - 0.6) e.body.scale.setScalar(Math.max(0.01, (p.life - t) / 0.6));
    return t < p.life;
  },
  end(e){ const i = e.sol ? solids.indexOf(e.sol) : -1; if (i >= 0){ solids.splice(i, 1); solidsChanged(); } if (e.down) puffAt(e.p.x, e.p.z, 0xb89868, 8); },
});

export default {
  mood: null,
  begin(tw){ TW.s = { t: 0, next: tw.first ?? 5, n: 0, load: 2, tripped: new Set() }; },
  update(tw, dt, ctx){
    const S = TW.s; S.ctx = ctx;
    if (ctx.guest || G.cutscene) return;
    const s = ctx.s, q = ctx.quarry;
    if (!s || !s.P || !q) return;
    S.t += dt;
    if (s.tripT > 0 && Math.random() < dt * 30) burst(V3(q.g.position.x, q.g.position.y + 0.3, q.g.position.z), 0xd0b080, 2, 3, 2, 0.6);
    if (S.t < S.next) return;
    // only while it runs, in sight, down an open street, with room between you
    const p = q.g.position, h = pickHero(p.x, p.z), gap = Math.hypot(h.pos.x - p.x, h.pos.z - p.z);
    if (s.hold || s.clash || !s.seen || s.onCut || s.y > 0.4 || s.d > s.P.len - 6 || gap < 8 || gap > 34 || h.pos.y > 2.5 || segBlockedTall(p.x, p.z, h.pos.x, h.pos.z, 1.9)){ S.next = S.t + 0.4; return; }
    S.next = S.t + rand(...(tw.every || [3.8, 5.4])) * diffTellMul(); S.n++;
    if (S.n === 1) showBanner(words(tw.name, 'IT THROWS THE STREET AT YOU'), line(tw), 4, { twist: 1, kicker: q.def.name });
    if (S.n >= S.load && this.load(tw, s, h, p)){ S.load = S.n + 3; return; }   // (every third thing or so, the first place there's room for it)
    const v = paceOf(h), spd = tw.speed ?? 17, lead = gap / spd * 0.45, tx = h.pos.x + clamp(v.x, -9, 9) * lead - p.x, tz = h.pos.z + clamp(v.z, -9, 9) * lead - p.z, l = Math.hypot(tx, tz) || 1;
    ev('hurl', { x: r1(p.x), z: r1(p.z), y: r1(groundAt(p.x, p.z, p.y + 0.5)), dx: Math.round(tx / l * 1000) / 1000, dz: Math.round(tz / l * 1000) / 1000, spd, len: r1(gap + 9), fuse: r1(0.85 * diffTellMul()), dmg: tw.dmg ?? 15, blast: heroKey(tw.charge || {}) ? 1 : 0 });
  },
  // a load across the street just behind it, where the leg runs straight
  load(tw, s, h, p){
    const P = s.P, d = s.d - 2.5; if (d < 4) return false;
    let k = 0; while (k < P.pts.length - 2 && d > P.cum[k + 1]) k++;
    if (P.pts[k + 1][2] === 'leap' || P.cum[k + 1] - P.cum[k] < 9 || d - P.cum[k] < 3) return false;
    const a = P.pts[k], b = P.pts[k + 1], t = (d - P.cum[k]) / (P.cum[k + 1] - P.cum[k]), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    if (Math.hypot(h.pos.x - x, h.pos.z - z) < 7 || groundAt(x, z, 3) > 0.3) return false;
    const along = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);   // (streets run square to the map: so does what blocks them)
    ev('topple', { x: r1(x), z: r1(z), y: 0, yaw: along ? 0 : Math.PI / 2, w: 5.4, fuse: r1(0.8 * diffTellMul()), dmg: tw.dmg ?? 15, life: 15 });
    return true;
  },
  // somebody turned one back on it (a co-op guest says so from their own screen)
  heard(tw, a){
    const S = TW.s, c = S.ctx, s = c && c.s, q = c && c.quarry;
    if (a[0] !== 'trip' || S.tripped.has(a[1]) || !s || !q || s.hold || s.clash) return;
    S.tripped.add(a[1]); s.tripT = tw.trip ?? 1.5; s.burstT = 0;
    const p = q.g.position; burst(V3(p.x, p.y + 1.1, p.z), 0xffd080, 20, 8, 4, 0.9); SFX.boom(V3(p.x, p.y + 1, p.z), 0.6); floater(V3(p.x, p.y + 2.6, p.z), 'IT STUMBLES', '#ffe27a', 'key');
  },
  snap(){ return null; },
};
