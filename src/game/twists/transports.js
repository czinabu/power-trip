// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TRANSPORTS (the Ice Front, holding the rear trench): the ships you're holding for go out over your head, one at a
// time. The base's ion cannon clears each one's path, and the shock of it rolls over the snow: everything in the open
// out there locks up for a moment. The first gets away clean. Before each of the others a rocket team sets up between
// the lines, and anything they leave standing gets shot at; and the fighters chasing the ships come down in the snow.
//   Ways to use it: go over the top for the rocket team, or drop them from the trench, or send the squad (H) · charge
//   while the shock has them · fall back out of a wreck's ring and let them stand in it.
//   marks: [frac…] the hold's progress each one lifts at · lead: how much sooner a rocket team is there · teams: [[x, z]…]
//   where they set up · clean: s the clock gains for one that gets away untouched (and loses for one that's hit) ·
//   stun: s the shock holds them · safe: m round the hold the shock spares · line: { … }
import * as THREE from 'three';
import { TW, ev, defineEvent, prop, unprop, line, words, smooth, pickHero, beamMesh, layBeam } from './kit.js';
import { G, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { spawnEnemy } from '../../enemies/spawn.js';
import { findClearSpawn, groundAt } from '../../world/collision.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, sparks, puff } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { gust } from '../../audio/director.js';
import { engine } from '../../audio/sky.js';
import { event, eventAll } from '../../audio/events.js';
import { makeBeacon } from '../objectives.js';

const LIFE = 10.5, GUN = 2.2, SHOCK = 3.3, ROCKETS = 4.3;   // seconds into a launch: it's gone · the cannon fires · the shock lands · the rockets go
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.35, ...o });

// a fat old transport: a clam of a hull with its cargo pods slung under it, three engines, a painted band and its lamps.
// You only ever see it from below, so its paint carries the light the snow throws back up at it.
function transportMesh(c){
  const g = new THREE.Group(), lit = (color, k) => std(color, { emissive: color, emissiveIntensity: k }), hull = lit(c[0], 0.42), dark = lit(0x5a6472, 0.4), band = lit(c[1], 0.2);
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.SphereGeometry(1, 22, 14), hull).scale.set(4.4, 1.7, 9.5);
  add(new THREE.SphereGeometry(1, 22, 14), dark, 0, -0.35).scale.set(4.6, 0.55, 9.7);
  add(new THREE.TorusGeometry(1, 0.1, 6, 28), band, 0, 0, 2.6).scale.set(4.25, 1.66, 4);
  const pod = new THREE.BoxGeometry(2.3, 1.7, 3), rib = new THREE.BoxGeometry(2.42, 0.2, 0.34);
  for (const x of [-1.5, 1.5]) for (const z of [-4.2, -0.6, 3]){ add(pod, z === -0.6 ? band : hull, x, -1.6, z); for (const k of [-0.8, 0.8]) add(rib, dark, x, -2.42, z + k); }
  add(new THREE.BoxGeometry(1.8, 0.9, 1.8), dark, 0, 1.7, 5);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false }), bulb = new THREE.SphereGeometry(0.2, 8, 6);
  for (const s of [-1, 1]) for (const [x, z] of [[2.1, 7.4], [3.7, 3.4], [4.2, -1.2], [3.3, -5.4]]) add(bulb, lamp, s * x, -0.62, z);
  for (const x of [-2, 0, 2]) add(new THREE.CircleGeometry(0.75, 14), new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }), x, 0, -9.3 + Math.abs(x) * 0.6).rotation.y = Math.PI;
  return g;
}
// a black fighter: a ball between two slabs
function fighterMesh(){
  const g = new THREE.Group(), dark = std(0x2a2e36), grey = std(0x7a828e);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), grey));
  for (const s of [-1, 1]){ const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.6, 3.2), dark); w.position.x = s * 2; g.add(w); const a = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.5), grey); a.position.x = s * 1.2; g.add(a); }
  return g;
}
// a rocket launcher on its tripod
function launcherMesh(){
  const g = new THREE.Group(), dark = std(0x2a2e36), grey = std(0x7a828e);
  for (let i = 0; i < 3; i++){ const a = i * 2.1, l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), dark); l.position.set(Math.cos(a) * 0.35, 0.5, Math.sin(a) * 0.35); l.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); g.add(l); }
  const box = new THREE.Group(); box.position.y = 1.25; box.rotation.x = -0.6; g.add(box);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 1.7), grey); box.add(b);
  for (const x of [-0.22, 0.22]) for (const y of [-0.16, 0.16]){ const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), new THREE.MeshBasicMaterial({ color: 0xff5a2a, toneMapped: false })); t.rotation.x = Math.PI / 2; t.position.set(x, y, 0.88); box.add(t); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// where a ship is, t seconds into its launch: up from behind the base, over the trench and out
const at = (p, t) => V3(p.x + Math.sin(t * 0.5) * 1.5, 3 + 12 * smooth(t / 4.4) + Math.max(0, t - 5) * 7, p.z0 - 1.6 * t * t);

// p: { x, z0 (where it comes up), gun: [x, y, z] the cannon's mouth, cx, cz (the shock's middle), k, hull, band }
defineEvent('launch', {
  late: () => LIFE - 4,
  start(e){
    const m = e.ship = prop(transportMesh([e.p.hull, e.p.band])); e.meshes.push(engine(m, 'freighter', { size: 1.2, bus: 'sfx' })); m.rotation.y = Math.PI;
    e.shots = [0, 1].map(() => { const s = prop(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff6a4a, toneMapped: false }))); s.visible = false; s.userData.noBake = true; e.meshes.push(s); return s; });
    TW.s.ship = e;
    gust('snow');
  },
  update(e, dt){
    const p = e.p, t = e.age, m = e.ship, q = at(p, t), pp = playerPos();
    if (t > LIFE) return false;
    m.position.copy(q); m.rotation.set(-0.1 - Math.min(0.35, t * 0.05), Math.PI, Math.sin(t * 1.3) * 0.05 + (e.hit ? 0.14 : 0));
    // the wash of it going over: snow off the ground, and the ground shaking
    const d = Math.hypot(q.x - pp.x, q.z - pp.z);
    if (d < 26) G.shake = Math.max(G.shake, 0.3 * (1 - d / 26));
    if (t > 1 && Math.random() < dt * 40) burst(V3(q.x + rand(-7, 7), groundAt(q.x, q.z, 3) + 0.3, q.z + rand(-6, 6)), 0xe8f0fa, 2, 7, 3, 1.1);
    if (Math.random() < dt * 30) burst(V3(q.x + rand(-2, 2), q.y, q.z + 9), 0xffb060, 1, 2, 0, 0.5);
    if (e.hit && Math.random() < dt * 26) puff(V3(q.x + 3, q.y + 0.6, q.z + 2), 0x3a3a40, 2.2, 1.1, V3(0, 1.5, 6));
    // the ion cannon, twice, up past it
    e.shots.forEach((s, i) => {
      const u = (t - GUN - i * 0.45) / 1.0;
      if (u >= 0 && !s.told){ s.told = true; event('ion', V3(...p.gun), { k: 1.3 }); G.shake = Math.max(G.shake, 0.45); burst(V3(...p.gun), 0xff8a5a, 14, 8, 2, 0.7); }
      s.visible = u >= 0 && u < 1;
      if (s.visible){ s.position.set(p.gun[0] + (p.x - p.gun[0]) * u, p.gun[1] + 26 * u, p.gun[2] + (-60 - p.gun[2]) * u); s.scale.set(1.5, 1.5, 3); s.lookAt(p.x, 40, -120); }
    });
    if (t > SHOCK - 0.35 && !e.held){ e.held = true; event('breath', V3(p.cx, 4, p.cz), { secs: 0.35 }); }
    if (t > SHOCK && !e.shock){
      e.shock = true;
      for (const [r, w] of [[46, 0.9], [30, 0.6]]) groundRing(V3(p.cx, 0, p.cz), 0xffb8a0, r, w, 1);
      SFX.boom(V3(p.cx, 4, p.cz), 1.3);
    }
    return true;
  },
  end(e){ if (TW.s.ship === e) TW.s.ship = null; },
});
// a rocket team's shots: p: { x, y, z }, up at whatever ship is over them
defineEvent('rockets', {
  late: () => 0.4,
  start(e){
    const s = TW.s.ship; e.to = s ? s.ship.position.clone() : V3(e.p.x, 20, e.p.z);
    if (s) s.hit = true;
    e.trails = [0, 1, 2].map(() => { const m = prop(beamMesh(0xffb060, 0.09, 0.9)); m.visible = false; e.meshes.push(m); return m; });
  },
  update(e){
    const p = e.p;
    e.trails.forEach((m, i) => {
      const u = (e.age - i * 0.16) / 0.45;
      if (u >= 0 && !m.told){ m.told = true; SFX.rocket(V3(p.x, p.y, p.z)); burst(V3(p.x, p.y, p.z), 0xffa050, 8, 5, 3, 0.5); }
      m.visible = u >= 0 && u < 1.2; m.material.opacity = 0.9 * (1.2 - u);
      if (m.visible){ const k = Math.min(1, u), a = V3(p.x, p.y, p.z), b = e.to; layBeam(m, a.clone().lerp(b, Math.max(0, k - 0.5)), a.clone().lerp(b, k)); }
      if (u >= 1 && !m.hit){ m.hit = true; burst(e.to, 0xffa050, 18, 12, 4, 0.9); SFX.boom(e.to, 0.8); }
    });
    return e.age < 1.2;
  },
});
// a fighter shot out of the sky, down into the ring a blast has already drawn: p: { x, z, fuse, dx, dz }
defineEvent('wreck', {
  late: (p) => p.fuse - 0.4,
  start(e){ e.m = prop(fighterMesh()); e.meshes.push(engine(e.m, 'wreck', { bus: 'sfx', power: () => e.down ? 0 : 1 })); },
  update(e, dt){
    const p = e.p, u = Math.min(1, e.age / p.fuse), k = 1 - u;
    if (u < 1){
      e.m.position.set(p.x + p.dx * 46 * k, 0.8 + 38 * k * (0.55 + 0.45 * k), p.z + p.dz * 46 * k);
      e.m.rotation.set(e.age * 3, Math.atan2(-p.dx, -p.dz), e.age * 5);
      puff(e.m.position.clone(), Math.random() < 0.4 ? 0xff8a3a : 0x2a2a30, 1.6, 0.9, V3(0, 1, 0));
      return true;
    }
    if (!e.down){ e.down = true; e.m.position.set(p.x, groundAt(p.x, p.z, 3) + 0.5, p.z); e.m.rotation.set(0.5, Math.atan2(-p.dx, -p.dz), 0.8); sparks(e.m.position.clone(), 0xffb060, 14, 14, { life: 0.7 }); }
    if (Math.random() < dt * 9) puff(V3(p.x + rand(-1, 1), 1.2, p.z + rand(-1, 1)), Math.random() < 0.3 ? 0xff8a3a : 0x2a2a30, 1.5, 1.3, V3(0, 2.2, 0));
    e.m.position.y -= Math.max(0, e.age - p.fuse - 8) * dt * 0.8;
    return e.age < p.fuse + 11;
  },
});

const alive = (e) => e && !e.dead && !e.converted && enemies.includes(e);
export default {
  mood: { fill: 1.05, sun: 0.9 },
  begin(){ TW.s = { n: 0, team: null, ship: null, due: [], fell: 0 }; },
  update(tw, dt, ctx){
    const S = TW.s, tm = S.team;
    TW.k = Math.min(0.6, TW.k + dt * 0.1);
    // the launcher itself (both screens): it comes down with its gunner
    if (tm && !tm.m){ tm.m = prop(launcherMesh()); tm.m.position.set(tm.x, groundAt(tm.x, tm.z, 3), tm.z); }
    if (tm && tm.m && !tm.up){ tm.m.rotation.z = Math.min(1.35, tm.m.rotation.z + dt * 4); }
    if (ctx.guest) return;
    const f = ctx.frac || 0;
    for (const d of S.due) d.t -= dt;
    while (S.due.length && S.due[0].t <= 0) S.due.shift().run();
    if (tm){
      tm.up = alive(tm.e);
      if (tm.beacon && !tm.up){ ctx.unmark(tm.beacon); tm.beacon = null; }
      if (!tm.up && !tm.told){ tm.told = true; floater(V3(tm.x, 2.4, tm.z), 'ROCKETS DOWN', '#7bffae', 'key'); SFX.reward(1); }
    }
    // the next one's rocket team, setting up between the lines
    const i = S.n;
    if (i > 0 && i < tw.marks.length && !tm && f >= tw.marks[i] - (tw.lead ?? 0.22)) this.team(tw, ctx, S, i);
    if (i < tw.marks.length && f >= tw.marks[i]){ S.n++; this.launch(tw, ctx, S, i); }
  },
  team(tw, ctx, S, i){
    const [x, z] = tw.teams[(i - 1) % tw.teams.length], c = findClearSpawn(x, z, 1.4), g = findClearSpawn(c.x, c.z - 1.3, 0.8);
    spawnEnemy('blaster', V3(g.x, 0, g.z), { keep: true });
    const e = enemies[enemies.length - 1];
    e.aiHold = true; e.home = V3(g.x, 0, g.z); e.marker = true;   // (his hands are full: he works the launcher)
    for (const [t, dx] of [['grunt', -2.4], ['blaster', 2.4]]){ const q = findClearSpawn(c.x + dx, c.z - 1, 0.9); spawnEnemy(t, V3(q.x, 0, q.z)); }
    S.team = { e, x: c.x, z: c.z, up: true, m: null, i, beacon: makeBeacon(c.x, c.z, 0, 0xff4a3a, 1.4) };
    ctx.mark(S.team.beacon);
    eventAll('setup', V3(c.x, 1, c.z));
    if (!S.told){ S.told = true; showBanner('ROCKET TEAM', words(tw.rockets, 'Drop their gunner before the next ship lifts.'), 4, { twist: 1, kicker: 'BETWEEN THE LINES' }); }
    else showBanner('', 'ANOTHER ROCKET TEAM IS SETTING UP', 1.8);
  },
  // one goes: over the trench, the cannon ahead of it, and whatever is out there gets its moment
  launch(tw, ctx, S, i){
    const [cx, cz] = ctx.o.at, col = words(tw.ship, null) || [0xb8bec8, 0xc8402a];
    ev('launch', { x: cx + (i % 2 ? 5 : -4), z0: tw.from ?? 74, gun: tw.gun ?? [-32, 9, 58], cx, cz: cz - 30, k: i, hull: col[0], band: col[1] });
    if (i === 0) showBanner(words(tw.first, 'THE FIRST TRANSPORT IS AWAY'), line(tw), 4, { twist: 1, kicker: 'LOOK UP' });
    S.due.push({ t: SHOCK, run: () => {
      let n = 0;
      for (const e of enemies){
        const p = e.group.position;
        if (e.dead || e.converted || e.champion || e.state === 'spawn' || Math.hypot(p.x - cx, p.z - cz) < (tw.safe ?? 8)) continue;
        e.stunT = Math.max(e.stunT || 0, tw.stun ?? 2.6); e.openUntil = G.gt + (tw.stun ?? 2.6); n++;
        sparks(V3(p.x, p.y + 1.2, p.z), 0xffb8a0, 6, 6, { life: 0.4 });
      }
      if (n) floater(V3(cx, 2.6, cz - 6), n + ' LOCKED UP BY THE SHOCK', '#ffd0b8', 'key');
    } });
    if (i > 0){
      const tm = S.team;
      S.due.push({ t: ROCKETS, run: () => {
        const s = ctx.s, sec = tw.clean ?? 4, up = tm && alive(tm.e);
        if (up) ev('rockets', { x: tm.x, y: groundAt(tm.x, tm.z, 3) + 1.4, z: tm.z });
        if (s && s.prog != null) s.prog = Math.max(0, Math.min(ctx.o.time * 0.97, s.prog + (up ? -sec : sec)));
        showBanner('', up ? 'SHE\'S HIT, AND STILL FLYING · −' + sec + ' S' : 'CLEAN AWAY · +' + sec + ' S', 2);
        if (!up) SFX.reward(1);
        if (tm){ if (tm.beacon){ ctx.unmark(tm.beacon); tm.beacon = null; } if (alive(tm.e)) tm.e.aiHold = false; S.due.push({ t: 2, run: () => { unprop(tm.m); if (S.team === tm) S.team = null; } }); S.due.sort((a, b) => a.t - b.t); }
      } });
      // the fighter on its tail doesn't get out of the shock: down it comes, on them or on you
      S.due.push({ t: SHOCK + 0.5, run: () => {
        const h = pickHero(cx, cz), foes = enemies.filter(e => !e.dead && !e.t.beast && !e.converted && Math.hypot(e.group.position.x - cx, e.group.position.z - cz) > 9);
        const t = foes.length && Math.random() < 0.65 ? foes[Math.floor(Math.random() * foes.length)].group.position : h.pos;
        const x = t.x + rand(-2.5, 2.5), z = t.z + rand(-3, 1), a = rand(-0.6, 0.6), fuse = 2.8;
        ev('blast', { x, z, r: 4.6, fuse, dmg: tw.dmg ?? 26, foe: tw.foeDmg ?? 130, col: 0xffa040, big: 1 });
        ev('wreck', { x, z, fuse, dx: Math.sin(a), dz: -Math.cos(a) });
        if (!S.fell++) floater(V3(h.pos.x, 2.4, h.pos.z), 'FIGHTER COMING DOWN', '#ffa040', 'key');
      } });
      S.due.sort((a, b) => a.t - b.t);
    }
  },
  gate(){ const tm = TW.s.team; return tm && tm.up ? { rate: 1, warn: true, status: 'ROCKET TEAM · DROP THE GUNNER BEFORE SHE LIFTS' } : null; },
  target(){ const tm = TW.s.team; return tm && tm.up ? V3(tm.x, 0, tm.z) : null; },
  snap(){ const S = TW.s, tm = S.team; return [S.n, tm ? [tm.i, Math.round(tm.x * 10) / 10, Math.round(tm.z * 10) / 10, tm.up ? 1 : 0] : 0]; },
  sync(tw, w){
    const S = TW.s, r = w[1];
    S.n = w[0];
    if (S.team && (!r || r[0] !== S.team.i)){ unprop(S.team.m); S.team = null; }
    if (r && !S.team) S.team = { i: r[0], x: r[1], z: r[2], up: true, m: null };
    if (r) S.team.up = !!r[3];
  },
  // the last one lifts as the hold is won
  done(tw){
    if (TW.guest || !TW.o) return;
    const [cx, cz] = TW.o.at, col = words(tw.ship, null) || [0xb8bec8, 0xc8402a];
    TW.s.due = [];
    ev('launch', { x: cx, z0: tw.from ?? 74, gun: tw.gun ?? [-32, 9, 58], cx, cz: cz - 30, k: 9, hull: col[0], band: col[1] });
  },
};
