// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TARGET of a bounty hunt, found (game/bounty.js; the numbers are data/bounties.js HUNT_TUNE). From here on it is a real
// foe of the host's, so everything a hero has works on it: shots, a pull, a grapple, a leap.
//
//   stand   picked out first time: a moment with their mouth open
//   run     off through the streets by the nearest way out, as fast as you are close. A hit makes them stumble; enough of
//           them, or a hand on the collar, and they turn round. Out of sight, their tracks still say where they went
//   den     where they were going: whoever was waiting comes at you, and then so do they
//   fight   until they are beaten. They can't be killed outright: they give up first, and kneel (game/alignment.js)
//   walk    bound, they follow whoever is nearest to a waystone. On the way somebody comes to fetch them back
//   gone    handed over: into the carbonite, or up in the light
// Only the host runs any of it. A guest is sent the phase, who the target is among the foes, and where the prisoner walks.

import * as THREE from 'three';
import { G, shared, enemies } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { HUNT_TUNE as H, HUNT_WORDS } from '../data/bounties.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { ZONES } from '../data/zones.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { navLineClear } from '../enemies/nav.js';
import { groundAt } from '../world/collision.js';
import { disposeTree } from '../player/mesh.js';
import { runSpeed, stumble, lungs } from './runner.js';
import { CHASE } from '../data/chases.js';
import { takeFoe, giveFoe, openFoe, ready, faceTo, closeOn } from './twists/foehand.js';
import { pickHero } from './twists/kit.js';
import { sendQuestFoes, zoneTier } from './zone-fights.js';
import { wayOut, wayOf, lineAt, lineNear, lineOf } from './bounty-deal.js';
import { layTrail, clearTrail, trailTo, trailOn } from './bounty-trail.js';
import { showBanner } from '../ui/banners.js';
import { comms } from './story.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';

const Q = { ph: null, e: null, D: null, key: null, way: null, d: 0, t: 0, hp: 0, run: null, lead: 0, seen: true, sent: false, right: true, stone: null, len: 0, friends: 0, C: null, end: null, change: null, nid: 0, over: null };
export const QUARRY = { get e(){ return Q.e; }, busy: () => Q.ph === 'walk', get led(){ return !!Q.guest; } };   // (led: the host's, followed here)
const words = () => HUNT_WORDS[G.hero] || HUNT_WORDS.mando;
const name = () => Q.D.T.name;
const pos = () => Q.e ? Q.e.group.position : Q.C ? Q.C.g.position : null;
const gapTo = (p) => { const h = pickHero(p.x, p.z); return h ? Math.hypot(h.pos.x - p.x, h.pos.z - p.z) : 999; };
const to = (ph) => { Q.ph = ph; Q.t = 0; Q.change && Q.change(); };
// the foes a hunt brought with it that are still standing
const helpers = () => Q.guest ? { length: Q.men || 0 } : enemies.filter(e => e.zq === 'hunt' && !e.dead && e !== Q.e && e.state !== 'spared');

/* ---------------- the host ---------------- */
// o: { x, z, right (picked out first time), onEnd(alive), change() (tell the guests) }
export function startQuarry(key, D, o){
  dropQuarry();
  Object.assign(Q, { key, D, right: o.right, end: o.onEnd, change: o.change, seen: true, sent: false, friends: 0, over: null });
  const was = G.waveTotal, T = D.T;
  G.waveTotal = zoneTier(o.x, o.z);
  spawnEnemy(T.foe, V3(o.x, 0, o.z), { plain: true, named: true, keep: true });
  G.waveTotal = was;
  const e = Q.e = enemies[enemies.length - 1];
  e.hp = e.maxHp = Math.round(e.maxHp * T.tough); Q.hp = e.hp;
  e.zq = 'hunt'; e.callName = T.name; e.st = 0.05; e.finUntil = 1e9;   // (no finisher takes the choice out of your hands)
  floorOn(e);
  e.wanted = { yields: () => Q.e === e && (Q.ph === 'fight' || Q.ph === 'run' || Q.ph === 'stand'), at: H.yieldAt, time: H.kneel, knelt, bound, fell };
  Q.nid = e.nid;
  const h = pickHero(o.x, o.z); if (h) faceTo(e, h.pos.x, h.pos.z);
  Q.lead = o.right ? H.lead.cold : H.lead.warm;
  to('stand');
}
const floorOn = (e) => { e.hpFloor = Math.max(1, e.maxHp * (H.yieldAt - 0.04)); };
export function dropQuarry(){
  const e = Q.e;
  if (e){ const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } }
  if (!Q.guest) for (const o of helpers()) o.zq = null, o.zr = 'hunt';   // (whoever was with them is just a patrol now: let go once you are far off)
  dropPrisoner();
  if (Q.over){ dropOver(); }
  Object.assign(Q, { ph: null, e: null, D: null, way: null, stone: null, nid: 0, guest: false });
}

function run(){
  const p = pos(), h = pickHero(p.x, p.z);
  Q.way = wayOut(Q.key, p.x, p.z, h && h.pos);
  if (!Q.way) return fight(false);
  Q.d = 0; Q.hp = Q.e.hp; Q.run = lungs(Q.e);
  layTrail(Q.way, words().tint); trailTo(0);
  showBanner(name() + ' BOLTS', 'Hits make them stumble. Stay close and they tire.', 2.2);
  SFX.dash && SFX.dash();
  to('run');
}
function fight(caught, line){
  const e = Q.e;
  if (e.state === 'sig') giveFoe(e, 0.3);
  if (caught) openFoe(e, 1.7, 'GOT YOU');
  clearTrail();
  if (line) showBanner(line[0], line[1], 2.4, { kicker: name() });
  to('fight');
}
function stepRun(e, dt){
  const p = e.group.position, near = pickHero(p.x, p.z), gap = near ? Math.hypot(near.pos.x - p.x, near.pos.z - p.z) : 999;
  if (e.hp < Q.hp - 0.5 && !(Q.lead > 0) && G.gt >= Q.run.nextTrip) stumble(Q.run, CHASE.hit.time, CHASE.hit.wind, 'THEY STUMBLE');
  Q.hp = e.hp; Q.lead = Math.max(0, Q.lead - dt);
  if (e.yielding) return to('fight');
  if (e.hp <= e.maxHp * H.hurt) return fight(false, ['OUT OF BREATH', 'They have had enough of running, and draw.']);
  if (gap < H.catch && Math.abs(near.pos.y - p.y) < 2.4 && !(Q.lead > 0)) return fight(true, ['CAUGHT', 'You have them by the collar, and nobody is here to help them.']);
  if (e.state !== 'sig'){ if (ready(e)) takeFoe(e); else return; }   // (knocked out of their stride: up they get, and on)
  Q.d = Math.max(Q.d, lineNear(Q.way, p.x, p.z).d);
  const to_ = lineAt(Q.way, Q.d + 1.3), far = Math.hypot(to_.x - p.x, to_.z - p.z);
  if (far > 3.2 && !navLineClear(p.x, p.z, to_.x, to_.z, 0)){   // (thrown behind something: a new way to the same place)
    const end = Q.way.pts[Q.way.pts.length - 1], w = wayOf(p.x, p.z, end[0], end[1]);
    if (w){ Q.way = w; Q.d = 0; layTrail(w, words().tint); }
  }
  let v = Q.lead > 0 ? 10.5 : H.pace[H.pace.length - 1][1];
  if (!(Q.lead > 0)) for (const [g, s] of H.pace) if (gap < g){ v = s; break; }
  v = runSpeed(Q.run, v, Q.lead > 0 ? 99 : gap, false, dt);   // (they tire, stumble and spring clear like any runner)
  Q.v = (Q.v || 0) + (v - (Q.v || 0)) * Math.min(1, dt * 9);
  const m = Math.min(1, Q.v * dt / (far || 1));
  p.x += (to_.x - p.x) * m; p.z += (to_.z - p.z) * m;
  faceTo(e, to_.x, to_.z, dt, 10);
  if (Math.random() < dt * 7) puff(V3(p.x, p.y + 0.1, p.z), 0xb0a898, 0.7, 0.4, V3(0, 0.5, 0));
  trailTo(Q.d);
  const seen = gap < H.sight;
  if (seen !== Q.seen){ Q.seen = seen; if (!seen) showBanner('OUT OF SIGHT', 'They are still leaving tracks.', 2.4, { kicker: name() }); }
  if (Q.d >= Q.way.len - 1){ Q.seen = gap < H.sight; to('den'); }
}
// where they were running to: friends first, then the target themselves
function stepDen(e, dt){
  const p = e.group.position, gap = gapTo(p);
  if (e.state !== 'sig' && ready(e)) takeFoe(e);
  if (e.hp < Q.hp - 0.5 || e.yielding) return fight(false);
  if (!Q.sent && gap < H.den + 11){
    Q.sent = true; sendQuestFoes('hunt', Q.D.T.guards, [p.x, p.z]);
    showBanner('NOT ALONE', name() + ' had somebody waiting.', 2.4);
  }
  const h = pickHero(p.x, p.z); if (h && gap < 30) faceTo(e, h.pos.x, h.pos.z, dt, 4);
  if (gap < H.den) fight(false);
}

/* ---------- on their knees (game/alignment.js calls these) ---------- */
const GIVEN = 'Enough. Enough!';
function knelt(e){
  e.hpFloor = 0; e.ward = 0; Q.kneltT = H.grace;   // (a blow already on its way does nothing)
  clearTrail();
  if (Q.ph !== 'fight') to('fight');
  comms({ who: name(), say: GIVEN }, { remote: true, front: true });
  Q.change && Q.change();
}
function stepFight(e, dt){
  if (Q.kneltT > 0 && (Q.kneltT -= dt) <= 0 && e.ward === 0) e.ward = null;
  // up again: they thought better of it
  if (e.yielded && !e.yielding && !e.dead && e.state !== 'yield'){
    e.yielded = false; e.ward = null; e.hp = Math.max(e.hp, e.maxHp * H.again); floorOn(e);
    showBanner('CHANGED THEIR MIND', 'Beat them again, and be quicker with the binders.', 2.4, { kicker: name() });
  }
}
function fell(){
  if (!Q.e) return;
  Q.e = null; Q.t = 0; Q.ph = 'dead';
}
function bound(e){
  if (Q.e !== e) return;
  const p = e.group.position.clone(), yaw = e.group.rotation.y;
  comms({ who: name(), say: Q.D.T.bound }, { remote: true, front: true });
  const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); }
  Q.e = null;
  // the nearest waystone that is a walk away, but not across the city
  const list = ZONES[Q.key].waystones.map(w => ({ w, d: Math.hypot(w.x - p.x, w.z - p.z) * 1.2 })).sort((a, b) => a.d - b.d);
  let best = null;
  for (const o of list){ const way = wayOf(p.x, p.z, o.w.x, o.w.z); if (!way) continue; if (!best || best.len < H.walk.least) best = { w: o.w, len: way.len }; if (best.len >= H.walk.least) break; }
  Q.stone = best ? best.w : ZONES[Q.key].waystones[0]; Q.len = best ? best.len : 40; Q.friends = 0;
  prisoner(p.x, p.z, yaw);
  walkOn();
  to('walk');
}
const wantBack = () => showBanner('THEY WANT THEM BACK', 'Friends of theirs, by the look of it.', 2.6, { kicker: name() });
const walkOn = () => showBanner('ALIVE', 'Walk them to the waystone on your compass. They follow you.', 3, { kicker: name() });
function stepWalk(dt){
  const C = Q.C, p = C.g.position, h = pickHero(p.x, p.z), gap = h ? Math.hypot(h.pos.x - p.x, h.pos.z - p.z) : 999;
  const left = Math.hypot(Q.stone.x - p.x, Q.stone.z - p.z), foes = helpers();
  C.down = foes.length > 0;   // (somebody is fighting over them: they get down out of the way)
  C.far = !C.down && gap > H.walk.wait;
  // AT THE HERO'S LEFT, level with them: the camera looks over the right shoulder. Which way the hero is going is read
  // from their feet, whoever they are
  if (h && dt > 0){
    const vx = h.pos.x - (C.hx ?? h.pos.x), vz = h.pos.z - (C.hz ?? h.pos.z), v = Math.hypot(vx, vz), k = Math.min(1, dt * 5);
    if (v > dt * 1.2 && v < 2){ C.dx = (C.dx ?? vx / v) + (vx / v - (C.dx ?? 0)) * k; C.dz = (C.dz ?? vz / v) + (vz / v - (C.dz ?? 0)) * k; }
    C.hx = h.pos.x; C.hz = h.pos.z; C.hv = (C.hv || 0) + ((v < 2 ? v / dt : 0) - (C.hv || 0)) * k;
  }
  if (!C.down && !C.far && h){
    const n = Math.hypot(C.dx || 0, C.dz || 0) || 1, dx = (C.dx || 0) / n, dz = (C.dz || 0) / n, x0 = p.x, z0 = p.z;
    let sx = h.pos.x + dz * H.walk.near, sz = h.pos.z - dx * H.walk.near;
    if ((!dx && !dz) || !navLineClear(h.pos.x, h.pos.z, sx, sz, 0)){ sx = h.pos.x; sz = h.pos.z; }
    const off = Math.hypot(sx - p.x, sz - p.z);
    if (off > (C.v > 0.4 ? 0.3 : 1) && gap > 1.1) closeOn({ group: C.g }, sx, sz, 0.25, Math.min(H.walk.speed, C.hv * 0.9 + 0.6 + off * 2.5), dt);
    if (dt > 0) C.v = Math.hypot(p.x - x0, p.z - z0) / dt;
    if (C.v > 0.4) faceTo({ group: C.g }, p.x + (p.x - x0) * 20, p.z + (p.z - z0) * 20, dt, 9);
  } else C.v = 0;
  if (!Q.friends && (left < Q.len * (1 - H.friendsAt) / 1.15 || left < 15)){
    Q.friends = 1;
    const w = wayOf(p.x, p.z, Q.stone.x, Q.stone.z), at = w ? lineAt(w, Math.min(14, w.len)) : { x: p.x + 8, z: p.z };
    sendQuestFoes('hunt', Q.D.T.friends, [at.x, at.z]);
    wantBack();
    Q.change && Q.change();
  }
  if (Q.friends && !foes.length && left < H.hand && gap < 9) handOver(true);
}
function handOver(host){
  over();
  Q.ph = 'gone'; Q.t = 0;
  if (host){ const f = Q.end; Q.end = null; f && f(true); }
}

/* ---------------- the prisoner, on every screen ---------------- */
const cuffs = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
function prisoner(x, z, yaw){
  dropPrisoner();
  const g = buildEnemyMesh({ ...ENEMY_TYPES[Q.D.T.foe], weapon: 'none' }, { seed: Q.nid });   // (the same face as the foe they were: its number)
  const u = g.userData; for (const w of [u.saber, u.staff, u.shield, u.offSaber, u.gun, u.rifle]) if (w) w.visible = false;
  g.position.set(x, groundAt(x, z, 3), z); g.rotation.y = yaw;
  const rings = [0.92, 1.28].map(y => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.026, 6, 20), cuffs(words().tint)); m.rotation.x = Math.PI / 2; m.position.y = y; g.add(m); return m; });
  g.updateMatrixWorld(true); if (u.chest) for (const r of rings) u.chest.attach(r);   // (they lean as the body leans)
  shared.arenaGroup.add(g);
  Q.C = { g, down: false, far: false, v: 0, legs: null, kneelOne: 0, t: 0 };
}
function dropPrisoner(){ if (Q.C){ const g = Q.C.g; if (g.parent) g.parent.remove(g); Q.C = null; } }
function drawPrisoner(dt){
  const C = Q.C; if (!C) return;
  const g = C.g, p = g.position;
  C.t += dt;
  p.y += (groundAt(p.x, p.z, p.y + 1.2) - p.y) * Math.min(1, dt * 12);
  C.kneelOne = clamp(C.kneelOne + (C.down ? dt * 4 : -dt * 4), 0, 1);
  updateLegs(C, g, dt, C.kneelOne > 0.02 ? 'off' : C.v < 2.4 ? 'walk' : 'ground');
  updateUpper(C, g, dt, null);
  // the arms behind them, held there
  const u = g.userData;
  for (const a of [u.offArm, u.offArmR, u.weaponArm]) if (a){ a.rotation.x = 0.85; a.rotation.z = 0; }
  if (u.chest) u.chest.rotation.x += 0.12;
  if (u.head) u.head.rotation.x += 0.22;
}

/* ---------------- handed over: into the carbonite for a Mandalorian, up in the light for the others ---------------- */
function over(){
  dropOver();
  const C = Q.C; if (!C) return;
  const g = new THREE.Group(), p = C.g.position, ice = G.hero === 'mando';
  g.position.copy(p); g.rotation.y = C.g.rotation.y;
  let slab = null, beam = null;
  if (ice){
    slab = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.55, metalness: 0.1 }), rim = new THREE.MeshStandardMaterial({ color: 0x4a515a, roughness: 0.7 });
    const put = (geo, mt, x, y, z) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = true; slab.add(o); return o; };
    put(new THREE.BoxGeometry(1.3, 2.5, 0.34), rim, 0, 1.25, 0); put(new THREE.BoxGeometry(1.1, 2.3, 0.4), m, 0, 1.25, 0.02);
    // ...and them in it, gone the same grey, half out of the front with their hands up
    const b = buildEnemyMesh({ ...ENEMY_TYPES[Q.D.T.foe], weapon: 'none' }, { seed: Q.nid }), u = b.userData, L = { kneel: 0 };
    updateLegs(L, b, 0.016, 'off'); updateUpper(L, b, 0.016, null);
    for (const w of [u.saber, u.staff, u.shield, u.offSaber, u.cape0]) if (w) w.visible = false;
    for (const a of [u.offArm, u.offArmR, u.weaponArm]) if (a) a.rotation.set(-1.15, 0, 0);
    if (u.head) u.head.rotation.x = -0.12;
    b.traverse(o => { if (o.isMesh && !(o.material && o.material.side === THREE.BackSide)) o.material = m; });
    b.position.set(0, 0.16, 0.19); b.scale.set(1, 1.02, 0.66); slab.add(b);
    for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(0.06, 0.12, 0.06), cuffs(i ? 0x7bffae : 0xff5a3a), 0.6, 0.7 + i * 0.35, 0.2);
    slab.scale.set(1, 0.01, 1); g.add(slab);
  } else {
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: words().tint, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));   // (one-sided: standing in it doesn't fill the screen)
    beam.position.y = 7; g.add(beam);
  }
  shared.arenaGroup.add(g);
  C.v = 0; C.down = false;
  Q.over = { g, slab, beam, t: 0 };
  sfx(ice ? 160 : 520, 0.9, ice ? 'sawtooth' : 'sine', 0.05, ice ? 60 : 1040);
}
function stepOver(dt){
  const O = Q.over, C = Q.C; O.t += dt;
  if (O.slab){
    const k = clamp(O.t / 0.8, 0, 1); O.slab.scale.y = Math.max(0.01, 1 - (1 - k) ** 3);
    if (O.t < 1.1 && Math.random() < dt * 40) puff(V3(O.g.position.x + rand(-0.8, 0.8), O.g.position.y + rand(0.1, 1.6), O.g.position.z + rand(-0.6, 0.6)), 0xe6eef4, rand(0.8, 1.5), 0.7, V3(0, 0.7, 0));
    if (k >= 1 && C) dropPrisoner();
    if (O.t > 9) dropOver();
  } else {
    O.beam.material.opacity = 0.34 * Math.min(1, O.t / 0.4) * clamp((3 - O.t) / 0.5, 0, 1); O.beam.rotation.y += dt;
    if (C && O.t > 0.6){ C.g.position.y += dt * (2 + (O.t - 0.6) * 5); C.g.rotation.y += dt * 1.2; }
    if (O.t > 2.4 && C) dropPrisoner();
    if (O.t > 3) dropOver();
  }
}
function dropOver(){ const O = Q.over; if (!O) return; if (O.g.parent) O.g.parent.remove(O.g); disposeTree(O.g); Q.over = null; }

/* ---------------- once a frame ---------------- */
export function stepQuarry(dt, me){
  if (Q.over){ if (!Q.over.beam || Q.over.t < 0.6) drawPrisoner(dt); stepOver(dt); if (!Q.over) Q.ph = Q.ph === 'gone' ? null : Q.ph; return; }
  if (!Q.ph) return;
  Q.t += dt;
  const e = Q.e;
  if (Q.guest){ guestStep(dt); return; }
  if (Q.ph === 'dead'){ if (Q.t > 1.2){ Q.ph = null; const f = Q.end; Q.end = null; f && f(false); } return; }
  if (Q.ph === 'walk'){ stepWalk(dt); if (Q.ph === 'walk' || Q.over) drawPrisoner(dt); return; }
  if (!e || !enemies.includes(e)){ if (Q.ph !== 'gone'){ Q.e = null; Q.ph = 'dead'; Q.t = 0; } return; }
  if (e.dead && !e.spared) return;   // (fell() has it)
  if (Q.ph === 'stand'){
    if (e.state === 'spawn') return;
    if (Q.right){
      if (!Q.sent){ Q.sent = true; openFoe(e, H.cold, 'CAUGHT COLD'); }
      if (Q.t < H.cold && !e.yielding) return;
    }
    Q.sent = false;
    if (e.yielding) return to('fight');
    if (!Q.right || Q.D.T.nerve === 'run') run(); else fight(false, [name(), 'They would rather fight.']);
  }
  else if (Q.ph === 'run') stepRun(e, dt);
  else if (Q.ph === 'den') stepDen(e, dt);
  else if (Q.ph === 'fight') stepFight(e, dt);
}

/* ---------------- co-op ---------------- */
const r1 = (n) => Math.round(n * 10) / 10, r2 = (n) => Math.round(n * 100) / 100;
export function quarrySnap(){
  if (!Q.ph) return null;
  const C = Q.C, p = C && C.g.position;
  return { p: Q.ph, n: Q.nid, d: r1(Q.d), m: helpers().length, s: Q.stone && Q.stone.id, f: Q.friends, w: Q.way && (Q.ph === 'run' || Q.ph === 'den') ? Q.way.pts.map(a => [r1(a[0]), r1(a[1])]) : undefined,
    c: C ? [r2(p.x), r2(p.z), r2(C.g.rotation.y), r1(C.v), C.down ? 1 : 0, C.far ? 1 : 0] : undefined };
}
// what the host says of it, at a guest. key null: it is over, and they were handed over if they were walking
export function quarryGuest(key, D, m){
  if (!key){ if (Q.ph === 'walk') handOver(false); else { clearTrail(); Q.ph = null; Q.e = null; } return; }
  if (!m) return;
  const was = Q.ph;
  if (Q.D !== D){ dropPrisoner(); Object.assign(Q, { D, key, ph: null, way: null, e: null, seen: true }); }
  Q.guest = true; Q.nid = m.n; Q.d = m.d; Q.men = m.m; if (m.f && !Q.friends && was === 'walk') wantBack(); Q.friends = m.f; Q.stone = m.s ? ZONES[key].waystones.find(w => w.id === m.s) : null;
  if (m.p !== was) Q.t = 0;
  Q.ph = m.p;
  if (m.w && (!Q.way || Q.way.pts.length !== m.w.length || Math.hypot(Q.way.pts[0][0] - m.w[0][0], Q.way.pts[0][1] - m.w[0][1]) > 0.5)){ Q.way = lineOf(m.w); layTrail(Q.way, words().tint); showBanner(name() + ' BOLTS', 'Hits make them stumble. Stay close and they tire.', 2.2); }
  if (m.p === 'fight' && trailOn()) clearTrail();
  if (trailOn() && Q.way) trailTo(m.d);
  if (m.c){ if (!Q.C){ clearTrail(); prisoner(m.c[0], m.c[1], m.c[2]); walkOn(); } Q.C.net = m.c; }
}
function guestStep(dt){
  Q.e = enemies.find(e => e.nid === Q.nid) || null;
  if (trailOn() && Q.ph === 'run' && Q.e) trailTo(Q.d = lineNear(Q.way, Q.e.group.position.x, Q.e.group.position.z).d);
  if (Q.e) Q.seen = gapTo(Q.e.group.position) < H.sight;
  const knees = !!Q.e && Q.e.state === 'yield'; if (knees && !Q.knees){ clearTrail(); comms({ who: name(), say: GIVEN }, { remote: true, front: true }); } Q.knees = knees;
  const C = Q.C; if (!C || !C.net) return;
  const [x, z, yaw, v, down, far] = C.net, p = C.g.position, k = Math.min(1, dt * 9);
  p.x += (x - p.x) * k; p.z += (z - p.z) * k; C.g.rotation.y += Math.atan2(Math.sin(yaw - C.g.rotation.y), Math.cos(yaw - C.g.rotation.y)) * k;
  C.v = v; C.down = !!down; C.far = !!far;
  drawPrisoner(dt);
}
// is this the one being looked for (game/alignment.js: its prompt binds, and says so)
export const isQuarry = (e) => !!e && Q.nid > 0 && e.nid === Q.nid;

/* ---------------- what the HUD and the compass say ---------------- */
export function quarryInfo(){
  const p = pos(), me = playerPos(), out = { ph: Q.ph, status: '', marks: [], e: Q.e && { hp: Q.e.hp, max: Q.e.maxHp, state: Q.e.state, x: p.x, z: p.z }, way: Q.way && Q.way.len, d: Q.d, stone: Q.stone && Q.stone.id, prisoner: Q.C && { x: Q.C.g.position.x, z: Q.C.g.position.z, down: Q.C.down, far: Q.C.far } };
  if (!Q.ph || !Q.D) return out;
  const m = p ? Math.round(Math.hypot(p.x - me.x, p.z - me.z)) : 0, left = helpers().length;
  if (Q.ph === 'stand') out.status = 'THERE THEY ARE';
  else if (Q.ph === 'run') out.status = Q.seen ? 'RUN THEM DOWN · ' + m + ' M' : 'OUT OF SIGHT · FOLLOW THE TRACKS';
  else if (Q.ph === 'den') out.status = Q.seen && m < H.sight ? 'THEY HAVE GONE TO GROUND · ' + m + ' M' : 'FOLLOW THE TRACKS';
  else if (Q.ph === 'fight') out.status = Q.e && Q.e.state === 'yield' ? 'THEY GIVE UP · ' + words().bind + ', OR DON\'T' : 'BEAT THEM' + (left ? ' · ' + left + ' WITH THEM' : '');
  else if (Q.ph === 'walk') out.status = Q.C && Q.C.down ? 'BEAT THEIR FRIENDS · ' + left + ' LEFT' : Q.C && Q.C.far ? 'GO BACK FOR THEM · ' + m + ' M' : 'WALK THEM TO THE WAYSTONE · ' + Math.round(Math.hypot(Q.stone.x - me.x, Q.stone.z - me.z)) + ' M';
  if (p && (Q.ph === 'fight' || Q.ph === 'stand' || ((Q.ph === 'run' || Q.ph === 'den') && Q.seen))) out.marks.push({ x: p.x, z: p.z, kind: 'obj' });
  if (Q.ph === 'walk' && Q.stone){ out.marks.push(Q.C && Q.C.far ? { x: p.x, z: p.z, kind: 'obj' } : { x: Q.stone.x, z: Q.stone.z, kind: 'obj' }); }
  return out;
}
// (for tests and pictures: where the slab or the beam stands)
export const quarryOver = () => Q.over && { x: Q.over.g.position.x, y: Q.over.g.position.y, z: Q.over.g.position.z, yaw: Q.over.g.rotation.y };
