// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LIGHTS OUT (The Kill House, the cells): they are ready for you this time, so Brisk pulls the power from inside his
// cell as the door goes. The room is black. Each guard has a torch, and until one finds you with it he doesn't know
// where you are: he stands and sweeps it, and a hit from the dark lands twice as hard. Your muzzle flash turns the near
// ones your way. Get out of a torch for a few seconds, round a corner or back through the door, and he loses you.
//   Ways to play it: one shot, move, another shot · in close behind a torch · or loud: once they've all found you it's
//   the same fight as any room.
//   range, fov: a torch's reach (m) and half its spread (rad) · notice: s in the light before he's sure · lose: s out of
//   it before he gives up · dark: × damage to a guard who hasn't seen you · line: { … }
import * as THREE from 'three';
import { TW, prop, unprop, line, words, beamMesh, layBeam, heroes, tell } from './kit.js';
import { G, player, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { segBlockedTall } from '../../world/collision.js';
import { unaware } from '../../enemies/patrol.js';
import { holdPoolLight } from '../../fx/lights.js';
import { bark } from '../../fx/barks.js';
import { showBanner } from '../../ui/banners.js';
import { sfx } from '../../audio/sfx.js';
import { players } from '../../player/players.js';

const LIT = 0, FAIL = 1, DARK = 2;
const CALM = 0xffe9b8, WARY = 0xffb040, HOT = 0xff5a3a, RAYS = 10;
const r1 = (n) => Math.round(n * 10) / 10, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SEEN = ['THERE!', 'CONTACT!', 'I SEE HIM!'], LOST = ['WHERE DID HE GO?', 'LOST HIM.', 'QUIET. LISTEN.'];
let say = 0;

// a torch: its light in the air, and the fan of it on the floor, each ray cut where a wall stops it
function torchMesh(){
  const air = prop(beamMesh(CALM, 0.05, 0.1, 1)); air.renderOrder = 4;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((RAYS + 2) * 3), idx = [];
  for (let k = 1; k <= RAYS; k++) idx.push(0, k, k + 1);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const fan = prop(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: CALM, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })));
  fan.renderOrder = 3; fan.frustumCulled = false; fan.userData.noBake = true;
  const lens = prop(new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false }))); lens.userData.noBake = true;
  return { air, fan, lens };
}
function layTorch(T, x, y, z, yaw, range, fov, clip){
  const p = T.fan.geometry.attributes.position.array, dx = Math.sin(yaw), dz = Math.cos(yaw), hx = x + dx * 0.45 + dz * 0.18, hz = z + dz * 0.45 - dx * 0.18;
  p[0] = x; p[1] = y + 0.06; p[2] = z;
  for (let k = 0; k <= RAYS; k++){
    const a = yaw - fov + 2 * fov * k / RAYS, ax = Math.sin(a), az = Math.cos(a);
    if (clip){
      let d = range;
      if (segBlockedTall(x, z, x + ax * range, z + az * range, y + 1.4)){ let lo = 0, hi = range; for (let i = 0; i < 4; i++){ const m = (lo + hi) / 2; if (segBlockedTall(x, z, x + ax * m, z + az * m, y + 1.4)) hi = m; else lo = m; } d = lo; }
      (T.len || (T.len = []))[k] = d;
    }
    const d = T.len ? T.len[k] : range, j = (k + 1) * 3;
    p[j] = x + ax * d; p[j + 1] = y + 0.06; p[j + 2] = z + az * d;
  }
  T.fan.geometry.attributes.position.needsUpdate = true;
  const far = T.len ? T.len[RAYS >> 1] : range, a = V3(hx, y + 1.35, hz), b = V3(x + dx * Math.max(1, far), y + 0.35, z + dz * Math.max(1, far));
  layBeam(T.air, a, b); T.air.scale.x = T.air.scale.z = Math.max(0.3, Math.tan(fov) * far * 0.8);
  T.lens.position.copy(a);
}

export default {
  mood: { fill: 0.13, sun: 0.03, rim: 0.7, sky: 0.15, near: 0.5, far: 0.7, blade: 1.8, fog: 0x040608 },
  begin(){ TW.s = { p: LIT, t: 0, foes: null, T: [], at: [], turn: 0, lampT: 0 }; },
  update(tw, dt, ctx){
    const S = TW.s, range = tw.range ?? 8, fov = tw.fov ?? 0.4;
    S.t += dt;
    if (!ctx.guest) this.host(tw, S, dt, ctx, range, fov);
    // the power: it stutters, and goes
    if (S.p !== S.was){ S.was = S.p; if (S.p === FAIL){ sfx(110, 0.9, 'sawtooth', 0.07, 28); } if (S.p === DARK){ sfx(60, 0.5, 'sine', 0.12, 24); } }
    if (S.p === FAIL){ if ((TW.flickT = (TW.flickT || 0) - dt) <= 0){ TW.flickT = rand(0.04, 0.13); TW.k = Math.random() < 0.5 ? rand(0, 0.4) : rand(0.7, 1); } }
    else TW.k = S.p === DARK ? Math.min(1, TW.k + dt * 5) : Math.max(0, TW.k - dt);
    // the torches
    const n = S.p === DARK ? S.at.length : 0;
    while (S.T.length < n) S.T.push(torchMesh());
    S.turn++;
    S.T.forEach((T, i) => {
      const on = i < n; T.air.visible = T.fan.visible = T.lens.visible = on;
      if (!on) return;
      const a = S.at[i], P = T.pos || (T.pos = [...a]), k = ctx.guest ? Math.min(1, dt * 10) : 1;
      P[0] += (a[0] - P[0]) * k; P[1] += (a[1] - P[1]) * k; P[2] += (a[2] - P[2]) * k; P[3] += wrap(a[3] - P[3]) * k;
      layTorch(T, P[0], P[1], P[2], P[3], range, fov, !T.len || (S.turn + i) % 3 === 0);
      const c = a[4] === 2 ? HOT : a[4] === 1 ? WARY : CALM; T.air.material.color.setHex(c); T.fan.material.color.setHex(c); T.fan.material.opacity = a[4] === 2 ? 0.2 : 0.3;
    });
    if (S.p !== DARK) return;
    // this hero's own shots give them away (each screen tells whoever runs it)
    if ((G.gt - (player.atkPressAt ?? -9) < 0.12 || player.firing) && !((S.flashT ?? 0) > TW.t)){ S.flashT = TW.t + 0.12; tell(['flash']); }
    // two real lights: your helmet's, turned down, and the nearest torch
    const p = playerPos(), H = TW.lights[0] || (TW.lights[0] = holdPoolLight(0xbcd4ff, 0, 7)), N = TW.lights[1] || (TW.lights[1] = holdPoolLight(CALM, 0, 9));
    if (H){ H.position.set(p.x + Math.sin(G.yaw) * 1.6, p.y + 1.9, p.z + Math.cos(G.yaw) * 1.6); H.intensity = 2.2; }
    if (N){
      let b = null, bd = 1e9; for (const T of S.T) if (T.fan.visible){ const d = Math.hypot(T.pos[0] - p.x, T.pos[2] - p.z); if (d < bd){ bd = d; b = T; } }
      if (b){ const l = Math.min(3.2, b.len[RAYS >> 1] * 0.7); N.position.set(b.pos[0] + Math.sin(b.pos[3]) * l, b.pos[1] + 1.1, b.pos[2] + Math.cos(b.pos[3]) * l); N.intensity = 5; N.color.copy(b.fan.material.color); } else N.intensity = 0;
    }
  },
  host(tw, S, dt, ctx, range, fov){
    const s = ctx.s;
    if (!s || s.phase !== 'clear') return;
    if (S.p === LIT && S.foes == null){ S.p = FAIL; S.t = 0; S.foes = s.foes; }
    if (S.p === FAIL && S.t > 0.9){
      S.p = DARK; S.t = 0;
      showBanner(words(tw.name, 'LIGHTS OUT'), line(tw), 4.6, { kicker: words(tw.kicker) });
      for (const e of s.foes) this.blind(e, tw);
    }
    if (S.p !== DARK) return;
    const hs = heroes(), loud = S.loud && TW.t - S.loud.t < 0.15 ? S.loud : null;
    S.at = []; S.on = 0; S.left = 0;
    for (const e of s.foes){
      if (e.dead || e.converted || !enemies.includes(e) || !e.patrol) continue;
      const p = e.group.position, yaw = e.group.rotation.y, D = e.dark || (e.dark = { see: 0, out: 0, hp: e.hp });
      S.left++;
      // who his torch is on (right up against him he knows whichever way he faces)
      let hit = null, near = 1e9;
      for (const h of hs){
        const dx = h.pos.x - p.x, dz = h.pos.z - p.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(dx, dz) - yaw));
        if (d > range || (off > fov && d > 1.6) || d > near || segBlockedTall(p.x, p.z, h.pos.x, h.pos.z, p.y + 1.4)) continue;
        hit = h; near = d;
      }
      const hurt = e.hp < D.hp - 0.5; D.hp = e.hp;
      if (unaware(e)){
        e.fromDark = tw.dark ?? 2;
        D.see = Math.max(0, D.see + (hit ? dt * (near < 3.5 ? 2.5 : 1) : -dt * 0.7));
        const h = hs.length ? hs.reduce((a, b) => Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < Math.hypot(a.pos.x - p.x, a.pos.z - p.z) ? b : a) : null;
        if (hit && D.see > (tw.notice ?? 0.5)) this.found(e, D);
        else if (hurt && h){   // hit from the dark: he swings his light the way it came from
          e.patrol.look = { x: h.pos.x, z: h.pos.z, t: 1.8 };
          for (const f of s.foes) if (f !== e && unaware(f) && !f.dead && Math.hypot(f.group.position.x - p.x, f.group.position.z - p.z) < 7) f.patrol.look = { x: h.pos.x + rand(-2, 2), z: h.pos.z + rand(-2, 2), t: 1.4 };
        } else if (loud && !e.patrol.look && Math.hypot(loud.x - p.x, loud.z - p.z) < (tw.flash ?? 9)) e.patrol.look = { x: loud.x, z: loud.z, t: 1.2 };
        S.at.push([r1(p.x), r1(p.y), r1(p.z), r1(yaw * 10) / 10, hit ? 1 : 0]);
      } else {
        S.on++; e.fromDark = 0;
        D.out = hit || hurt ? 0 : D.out + dt;
        if (D.out > (tw.lose ?? 2.6)){ this.blind(e, tw); if (hs.length){ const h = hs[0]; e.patrol.look = { x: h.pos.x, z: h.pos.z, t: 1.2 }; } bark(e.group, LOST[say++ % LOST.length], { color: '#cfe6ff' }); }
        S.at.push([r1(p.x), r1(p.y), r1(p.z), r1(yaw * 10) / 10, 2]);
      }
    }
  },
  // a muzzle flash in the dark, on whichever screen
  heard(tw, a, mine){ if (a[0] !== 'flash') return; const h = (!mine && players.find(q => !q.local)) || players[0]; TW.s.loud = { x: h.pos.x, z: h.pos.z, t: TW.t }; },
  // he can't see you: he stands where he is and works his torch across the room
  blind(e, tw){
    if (e.dead) return;
    const p = e.group.position;
    e.patrol = { pts: [[p.x, p.z]], k: 0, dir: 1, wait: 0, pause: 1, spd: 1.4, face: e.group.rotation.y, sweep: 1.0 + Math.random() * 0.5, period: rand(4, 6.5), look: null, alert: false };
    e.dark = { see: 0, out: 0, hp: e.hp }; e.fromDark = tw.dark ?? 2;
    if (e.aimLine) e.aimLine.visible = false;
    if (e.state === 'windup' || e.state === 'recover' || e.state === 'order'){ e.state = 'chase'; e.st = 0; }
  },
  found(e, D){
    e.patrol.alert = true; e.patrol.look = null; e.fromDark = 0; D.out = 0; D.see = 0;
    if (e.state === 'recover') e.state = 'chase';
    bark(e.group, SEEN[say++ % SEEN.length], { color: '#ffb27a' }); sfx(880, 0.12, 'square', 0.04, 1300);
  },
  note(){ const S = TW.s; return S.p !== DARK || S.left === 0 ? null : S.on ? 'SEEN BY ' + S.on : 'UNSEEN'; },
  snap(){ const S = TW.s; return [S.p, S.on || 0, S.left || 0, S.at]; },
  sync(tw, w){ const S = TW.s; if (S.p !== w[0]) S.t = 0; S.p = w[0]; S.on = w[1]; S.left = w[2]; S.at = w[3]; },
  done(){ off(TW.s); },
  end(){ off(TW.s); },
};
// the light is back: whoever is left is a guard like any other
function off(S){
  for (const e of S.foes || []){ if (e.patrol) e.patrol = null; e.fromDark = 0; e.dark = null; }
  for (const T of S.T || []) for (const m of [T.air, T.fan, T.lens]) unprop(m);
  S.T = []; S.at = []; S.p = LIT; S.foes = S.foes || [];
}
