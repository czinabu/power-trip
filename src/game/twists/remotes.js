// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE REMOTES (The Last Lesson: Ilsa's sparring match): she thinks you're getting comfortable. Worn past each mark she
// steps back, whistles, and two training remotes come off their shelf and round you, darting from spot to spot and
// stinging. A light on each goes white before it fires. Send a bolt back at one, or get in reach and cut it, or shove it,
// and it drops. Down both and she's caught watching, wide open. She'll call them off by herself if you can't.
//   marks: [share…] of her health she calls them at · n: how many · every: seconds between a remote's shots · tell: seconds
//   its light warns · dmg, spd: a sting's · stay: seconds before she calls them off · open: seconds open · ward: × the
//   damage she takes while she watches · line: { … }
import * as THREE from 'three';
import { TW, prop, line } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, hop, hopping, openSpot, nearHero, worn } from './foehand.js';
import { G, player, bolts } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { playerPos, fwd } from '../../player/helpers.js';
import { players } from '../../player/players.js';
import { fireBolt } from '../../enemies/bolts.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { sparks } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event, eventAll } from '../../audio/events.js';

const r1 = (n) => Math.round(n * 10) / 10;
export function remoteMesh(){
  const g = new THREE.Group(), shell = new THREE.MeshStandardMaterial({ color: 0x9a9ea6, roughness: 0.45, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.4 });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 2), shell); ball.castShadow = true; g.add(ball);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.03, 6, 22), dark); band.rotation.x = Math.PI / 2; g.add(band);
  for (let i = 0; i < 6; i++){ const a = i * Math.PI / 3, t = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.07, 6), dark); t.position.set(Math.sin(a) * 0.2, i % 2 ? 0.13 : -0.13, Math.cos(a) * 0.2); t.lookAt(0, 0, 0); t.rotateX(Math.PI / 2); g.add(t); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false })); eye.position.set(0, 0, 0.21); g.add(eye);
  g.userData.eye = eye;
  return g;
}
// the remotes, on every screen: they dart, hang, look at you and light up before they fire (also Vael's trials: game/knighting.js)
export function drawRemotes(S, dt){
  S.mesh.forEach((m, i) => {
    const R = S.rem[i]; m.visible = !!R && !R.dead; if (!m.visible){ m.userData.on = false; return; }
    const k = Math.min(1, dt * 7), pp = playerPos();
    if (!m.userData.on){ m.userData.on = true; m.position.set(R.x, R.y, R.z); }
    m.position.x += (R.x - m.position.x) * k; m.position.y += (R.y + Math.sin(G.gt * 3 + i * 2) * 0.09 - m.position.y) * k; m.position.z += (R.z - m.position.z) * k;
    m.lookAt(pp.x, pp.y + 1.3, pp.z);
    const hot = R.hot > 0; m.userData.eye.material.color.setHex(hot ? 0xffffff : 0xff3a2a); m.userData.eye.scale.setScalar(hot ? 1.9 : 1);
    if (hot && !m.userData.hot) SFX.aimLock(m.position);
    m.userData.hot = hot;
  });
}
export default {
  begin(){ TW.s = { phase: 0, t: 0, mark: 0, n: 0, next: 0, rem: [], mesh: [], x: 0, z: 0, down: 0 }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe();
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt);
    while (S.mesh.length < S.rem.length) S.mesh.push(prop(remoteMesh()));
    drawRemotes(S, dt);
  },
  target(){ const S = TW.s, R = S.rem.find(r => !r.dead); return S.phase === 2 && R ? V3(R.x, 0, R.z) : null; },
  status(){ const S = TW.s; return S.phase === 2 ? 'SEND THEIR BOLTS BACK · ' + S.rem.filter(r => r.dead).length + ' / ' + S.rem.length : null; },
  snap(){ const S = TW.s; return [S.phase, S.rem.map(r => [r1(r.x), r1(r.y), r1(r.z), r.dead ? 1 : 0, r.hot > 0 ? 1 : 0])]; },
  sync(tw, w){ const S = TW.s; S.phase = w[0]; w[1].forEach((a, i) => { const R = S.rem[i] || (S.rem[i] = {}); if (a[3] && !R.dead) pop(a[0], a[1], a[2]); Object.assign(R, { x: a[0], y: a[1], z: a[2], dead: !!a[3], hot: a[4] }); }); S.rem.length = w[1].length; },
  done(){ clear(TW.s); },
  end(){ clear(TW.s); },
};
function clear(S){ S.phase = 0; for (const m of S.mesh || []) m.visible = false; S.rem = []; if (S.foe) giveFoe(S.foe); }
export function pop(x, y, z){
  const at = V3(x, y, z);
  burst(at, 0xffb060, 12, 5, 3, 0.7); burst(at, 0x9a9ea6, 8, 4, 3, 0.8); sparks(at, 0xffffff, 8, 9, { life: 0.3, size: 0.3 });
  event('pop', at); SFX.zap(at);
}
function run(tw, S, e, dt){
  if (!e || e.dead){ if (S.phase) clear(S); return; }
  S.foe = e;
  const h = nearHero(e), hp = h.pos, p = e.group.position;
  if (S.phase === 0){
    if (G.gt < S.next || !ready(e) || !worn(S, e, tw.marks || [0.62])) return;
    takeFoe(e, { hyper: true, ward: tw.ward ?? 0.2 }); S.phase = 1; S.t = 0; S.n++;
    const c = openSpot(hp.x, hp.z, 7, 9.5, (x, z) => Math.hypot(x - p.x, z - p.z)); hop(e, c.x, c.z, 0.6, 1.3);
    if (S.n === 1) showBanner('THE REMOTES', line(tw), 4, { twist: 1, kicker: 'SPARRING' });
    return;
  }
  if (!ours(e)){ if (S.phase){ for (const m of S.mesh) m.visible = false; S.rem = []; S.phase = 0; S.next = G.gt + 5; giveFoe(e); } return; }
  faceTo(e, hp.x, hp.z, dt, 5);
  if (S.phase === 1){
    if (hopping(e, dt) || S.t < 1.0) return;
    eventAll('whistle', V3(p.x, 1.7, p.z));   // she whistles them up
    S.phase = 2; S.t = 0; S.rem = []; S.mesh.forEach(m => m.userData.on = false);
    for (let i = 0; i < (tw.n ?? 2); i++) S.rem.push({ x: p.x + (i ? 1.2 : -1.2), y: 2.6, z: p.z, a: Math.atan2(p.x - hp.x, p.z - hp.z) + (i ? 0.9 : -0.9), move: 0.3 + i * 0.4, shot: 1.6 + i * 0.9, hot: 0, dead: false });
    return;
  }
  // up and at you
  const every = (tw.every ?? 2.1) * diffTellMul(), tell = (tw.tell ?? 0.55) * diffTellMul();
  flyRemotes(S, dt, hp, { every, tell, spd: tw.spd, dmg: tw.dmg, src: e });
  if (S.rem.every(R => R.dead)){ S.rem = []; S.phase = 0; S.next = G.gt + 8; openFoe(e, tw.open ?? 3, 'CAUGHT WATCHING'); return; }
  if (S.t > (tw.stay ?? 18)){   // she calls them off
    eventAll('whistle', V3(p.x, 1.7, p.z), { down: 1 }); for (const m of S.mesh) m.visible = false;
    S.rem = []; S.phase = 0; S.next = G.gt + 8; showBanner('', 'SHE CALLS THEM OFF', 1.8); giveFoe(e, 0.4);
  }
}
// one step of them, for whoever runs them: a dart, a light, a sting, and down when they are hit. hp: the hero they are after
export function flyRemotes(S, dt, hp, o){
  S.rem.forEach((R, i) => {
    if (R.dead) return;
    if ((R.move -= dt) <= 0 && !(R.hot > 0)){   // a dart to a new spot round you
      R.move = rand(0.9, 1.7); R.a += rand(0.5, 1.2) * (Math.random() < 0.5 ? -1 : 1);
      const d = rand(4, 5.6); R.x = hp.x + Math.sin(R.a) * d; R.z = hp.z + Math.cos(R.a) * d; R.y = hp.y + rand(1.5, 2.3); eventAll('dart', V3(R.x, R.y, R.z));
    }
    const at = S.mesh[i] ? S.mesh[i].position : V3(R.x, R.y, R.z);
    if (R.hot > 0 && (R.hot -= dt) <= 0){
      const from = at.clone(), dir = V3(hp.x - from.x, hp.y + 1.35 - from.y, hp.z - from.z).normalize();
      fireBolt(from.addScaledVector(dir, 0.35), dir, o.spd ?? 18, o.dmg ?? 6, false, true, o.src); SFX.foeShot(from, 'remote', true);
      const b = bolts[bolts.length - 1]; if (b) b.remote = i + 1;
      R.shot = o.every * rand(0.85, 1.25);
    } else if (!(R.hot > 0) && (R.shot -= dt) <= 0) R.hot = o.tell;
    if (struck(at, S, i)){ R.dead = true; pop(at.x, at.y, at.z); floater(V3(at.x, at.y + 0.5, at.z), 'DOWN', '#ffe27a', 'key'); SFX.reward(1); }
  });
}
// has a hero done for it: a bolt sent back, the blade, a shove, or (a co-op partner) a hand on it
function struck(at, S, i){
  for (const b of bolts){
    if (!b.friendly || b.life <= 0) continue;   // (one bolt, one remote: spent on the first, it does nothing to another right beside it)
    if (b.remote){   // off your blade: it goes home to whichever remote is nearest its way, wherever that one darts to
      if (b.home == null || !S.rem[b.home] || S.rem[b.home].dead){
        let d = 1e9; b.home = null; S.rem.forEach((R, j) => { const m = S.mesh[j]; if (R.dead || !m) return; const q = m.position.distanceTo(b.mesh.position) + (j === b.remote - 1 ? -4 : 0); if (q < d){ d = q; b.home = j; } });
      }
      if (b.home != null){ b.dir.copy(S.mesh[b.home].position).sub(b.mesh.position).normalize(); b.mesh.quaternion.setFromUnitVectors(V3(0, 1, 0), b.dir); }
    }
    if (b.mesh.position.distanceTo(at) < 0.85){ b.life = 0; return true; }
  }
  const pp = playerPos(), dx = at.x - pp.x, dz = at.z - pp.z, d = Math.hypot(dx, dz) || 1, f = fwd(), ahead = (dx * f.x + dz * f.z) / d;
  if (player.hp > 0 && !player.downed){
    if ((player.swing || player.atkT > 0) && d < 3.4 && ahead > 0.2) return true;
    if (player.castT > 0 && d < 8 && ahead > 0.75) return true;
  }
  return players.some(q => !q.local && q.here && !q.down && Math.hypot(q.pos.x - at.x, q.pos.z - at.z) < 1.8);
}
