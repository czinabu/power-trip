// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A JOURNEY: what a mission needs to go through several places (data/missions.js vault is the first; numbers and words in
// data/journey.js). Three things game/mission.js borrows from here:
//
//   advance   an objective kind: get through a place. With `groups` you fight your way across it (each steps in as the last
//             thins out, or as you reach it), then with a `door` you open it your own way (the breach kind's); with neither
//             it's a quiet stretch: reach `to`, with `lines` said as you pass
//   flee      an objective kind: take something and get out before the place falls in (its twist: twists/collapse.js)
//   after     an objective's `after: 'fall'`: once it's done the floor gives way under it, and the party comes down in the
//             place below. The screen goes dark on the way, and the place is really beside this one on the map
//
// Everything here runs on every screen: the host decides (when the floor goes, that the Ledger is taken) and a co-op guest is
// told in the mission's snapshot (journeySnap), then each screen drops its own hero. An objective marked `below` is past the
// drop: a hero who missed it (joined late, came back from a lost link) is set down at its start.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player, shared, solids, heroKey } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { net } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { burst } from '../fx/particles.js';
import { S } from '../audio/sfx.js';
import { distantBoom } from '../audio/director.js';
import { event } from '../audio/events.js';
import { fadeTo } from '../world/doorway.js';
import { setDoorsOpen } from '../world/doors.js';
import { solidsChanged } from '../world/collision.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { regroupSquad } from '../allies/squad.js';
import { makeBeacon, pulseMarker, setObjectiveHud, heroIn } from './objectives.js';
import { partyWave } from './flow.js';
import { comms } from './story.js';
import { TW, dispose } from './twists/kit.js';
import { ROUTE, DIM, FALL, ADVANCE } from '../data/journey.js';

const words = (v) => v && typeof v === 'object' && !Array.isArray(v) ? heroKey(v) : v;
// what the mission lends it (game/mission.js)
let API = { mark: (m) => m, spawn(){}, cast: (g) => g, alive: () => false, sweep(){}, kick: () => '', voice: () => '', color: () => 0xffffff, breach: null };
export function bindJourney(api){ API = { ...API, ...api }; }

const J = { fall: null, fell: false, taken: false, region: null, k: 0, top: -1, bits: [], pit: null, tw: false, place: false };
export const journeyState = () => J;

/* ---------- ADVANCE ---------- */
const lowestZ = () => { let z = Infinity; for (const h of players) if (targetable(h) || h.local) z = Math.min(z, h.pos.z); return z; };
export const ADVANCE_KIND = {
  cue: 'battle',
  music: (o, s) => o.groups ? { urgency: s.k / o.groups.length, danger: s.left > 4, focus: s.clear } : { urgency: 0, focus: true },
  begin(o, s){
    s.k = 0; s.foes = []; s.rest = 0; s.left = 0; s.clear = !o.groups; s.said = new Set(); s.z0 = lowestZ();
    if (o.door != null) API.breach.begin(o, s.b = {});
    else s.mark = API.mark(makeBeacon(o.to[0], o.to[1], 0, API.color(), o.r / 0.9));
  },
  update(o, s, dt){
    const z = lowestZ();
    for (const [i, l] of (o.lines || []).entries()) if (z < l.z && !s.said.has(i)){ s.said.add(i); comms({ who: API.voice(), say: words(l.say) }); }
    if (!s.clear){
      s.foes = s.foes.filter(API.alive); s.left = s.foes.length;
      const g = o.groups[s.k];
      if (g){
        s.rest = s.left <= (s.k ? ADVANCE.near : 0) ? s.rest + dt : 0;
        if (!s.k || s.rest > ADVANCE.rest || (g.z != null && z < g.z)){
          const list = [], cast = API.cast(g.group); for (const t in cast) for (let n = 0; n < cast[t]; n++) list.push(t);
          partyWave(list).forEach((t, n) => { const [x, zz] = g.spots[n % g.spots.length], e = API.spawn(t, x + rand(-0.7, 0.7), zz + rand(-0.7, 0.7)); if (e) s.foes.push(e); });
          s.k++; s.rest = 0; s.left = s.foes.length;
          if (g.line) showBanner('', words(g.line), 1.8);
        }
      } else if (!s.left){ s.clear = true; S.reward(1); if (o.clearLine) showBanner('', words(o.clearLine), 2); }
      setObjectiveHud({ kicker: API.kick(), title: o.title, frac: clamp((s.k - s.left / Math.max(1, s.left + 2)) / o.groups.length, 0, 1), status: (o.status || 'FIGHT THROUGH') + (s.left ? ' · ' + s.left + ' LEFT' : ''), warn: s.left > 0 });
      if (!s.clear) return;
    }
    if (o.door != null) return API.breach.update(o, s.b, dt);
    pulseMarker(s.mark, dt, G.gt);
    setObjectiveHud({ kicker: API.kick(), title: o.title, status: o.status || 'FIND THE WAY THROUGH', frac: clamp((s.z0 - z) / Math.max(1, s.z0 - o.to[1]), 0, 1) });
    return heroIn(o.to[0], o.to[1], o.r);
  },
};

/* ---------- FLEE ---------- */
export const FLEE_KIND = {
  cue: 'chase',
  music: (o, s) => ({ urgency: s.phase === 'run' ? 0.9 : 0.3, danger: s.phase === 'run', focus: true }),
  begin(o, s){ s.phase = 'take'; s.at = 0; s.late = 0; s.mark = API.mark(makeBeacon(o.take[0], o.take[1], 0, API.color(), 2.6)); },
  update(o, s, dt){
    if (s.phase === 'take'){
      const on = heroIn(o.take[0], o.take[1], 2.8);
      s.at = on ? s.at + dt : 0;
      pulseMarker(s.mark, dt, G.gt);
      setObjectiveHud({ kicker: API.kick(), title: o.title, status: o.takeStatus || 'TAKE IT', frac: clamp(s.at / 0.7, 0, 1) });
      if (s.at < 0.7) return;
      s.phase = 'run'; J.taken = true; s.z0 = o.take[1];
      S.reward(2); burst(V3(o.take[0], 2, o.take[1]), 0x7ad8ff, 24, 6, 4, 0.9);
      if (o.opens != null){ setDoorsOpen(o.opens); const [dx, dz] = o.exit; burst(V3(dx, 1.6, dz), 0xffb050, 30, 11, 6, 1); burst(V3(dx, 1, dz), 0x9a9a9a, 24, 6, 4, 1.4); S.boom(V3(dx, 1, dz), 1.1); G.shake = Math.max(G.shake, 0.9); }
      s.mark.position.set(o.to[0], o.to[2] || 0, o.to[1]);
      return;
    }
    pulseMarker(s.mark, dt, G.gt);
    const all = players.filter(h => h.local ? player.hp > 0 && !player.downed : targetable(h)), out = all.filter(h => h.pos.z < o.to[1] + o.r).length;
    const last = all.reduce((z, h) => Math.max(z, h.pos.z), -Infinity), gap = s.front != null ? Math.max(0, Math.round(s.front - last)) : null;
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: clamp((s.z0 - last) / (s.z0 - o.to[1]), 0, 1), warn: gap != null && gap < 6,
      status: out && out < all.length ? 'HOLD THE WAY FOR THEM' : (o.runStatus || 'GET OUT') + (gap != null ? ' · ' + gap + ' M BEHIND YOU' : '') });
    if (!out) return;
    s.late += dt;   // (a party waits a moment for whoever is still in there)
    if (out < all.length && s.late < 6) return;
    G.shake = Math.max(G.shake, 1); distantBoom(6); burst(V3(0, 7, -127), 0xa8948c, 50, 10, 3, 1.8);
    showBanner(o.doneLine || 'OUT', o.doneSub || '', 2.4);
    return true;
  },
};

/* ---------- THE FLOOR GIVES WAY ---------- */
const bit = (m) => { m.userData.noBake = true; scene.add(m); J.bits.push(m); return m; };
function startFall(){
  if (J.fall || J.fell) return;
  J.fall = { t: 0, st: 'crack', shakeT: 0, vy: 0, chunks: [], done: 0 };
  showBanner(FALL.warn.title, words(FALL.warn.sub), 2.2, { kicker: 'LOOK OUT' });
  S.boom(V3(0, 0, 0), 1); event('split', V3(0, 0, 0), { k: 1.4 });
  // the cracks running out across the flagstones
  const m = new THREE.MeshBasicMaterial({ color: 0x0c0608 }), hot = new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false });
  for (let k = 0; k < 11; k++){
    let a = k / 11 * Math.PI * 2 + rand(-0.2, 0.2), x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6;
    for (let i = 0; i < 3; i++){ const l = rand(1.3, 2.1), nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l; for (const [mat, w, y] of [[hot, 0.26 - i * 0.06, 0.03], [m, 0.15 - i * 0.03, 0.04]]){ const q = bit(new THREE.Mesh(new THREE.BoxGeometry(l + 0.1, 0.02, w), mat)); q.position.set((x + nx) / 2, y, (z + nz) / 2); q.rotation.y = -a; q.visible = false; q.userData.from = i * 0.35 + rand(0, 0.25); } x = nx; z = nz; a += rand(-0.6, 0.6); }
  }
}
/* the hole: a disc that clears the depth the floor laid down, drawn straight after it, so whatever is down there (the shaft,
   the stones going down it) shows through the floor's one flat sheet */
function openPit(){
  const r = FALL.r, A = shared.archive;
  shared.pit = { x: 0, z: 0, r: r - 0.4 };
  if (shared.floorMesh) shared.floorMesh.renderOrder = -4;
  const shape = new THREE.Shape(); for (let k = 0; k < 26; k++){ const a = k / 26 * Math.PI * 2, q = r * (0.93 + ((k * 7) % 5) * 0.035); shape[k ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const mask = bit(new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.012, 0.006, 0.01, 1.0); gl_FragDepth = 1.0; }' })));
  mask.position.y = 0.045; mask.renderOrder = -3; mask.frustumCulled = false; J.pit = mask;
  const wall = bit(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.99, r * 0.8, 9, 26, 3, true), new THREE.MeshStandardMaterial({ color: 0x5a4450, roughness: 1, side: THREE.BackSide, flatShading: true }))); wall.position.y = -4.55;
  const base = bit(new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x120a10 }))); base.position.y = -8.9;
  for (const m of J.bits) if (m.userData.from != null) m.visible = false;
  // the floor itself, going down in pieces with the dais
  const mats = [0x866e70, 0x6c5860, 0xa88c88].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true }));
  for (let k = 0; k < 30; k++){ const a = rand(0, Math.PI * 2), d = Math.sqrt(Math.random()) * r * 0.92, w = rand(0.9, 2.1), m = bit(new THREE.Mesh(new THREE.BoxGeometry(w, rand(0.3, 0.6), w * rand(0.6, 1)), mats[k % 3])); m.castShadow = true; m.position.set(Math.cos(a) * d, -0.25, Math.sin(a) * d); m.rotation.y = rand(0, 6); J.fall.chunks.push({ m, v: rand(0, 1.5), wx: rand(-2, 2), wz: rand(-2, 2), wait: d / r * 0.22 }); }
  if (A){ for (const c of A.daisSolids){ const i = solids.indexOf(c); if (i >= 0) solids.splice(i, 1); } solidsChanged(); J.fall.chunks.push({ m: A.dais, v: 0, wx: 0.25, wz: -0.18, wait: 0 }); }
  for (let k = 0; k < 26; k++){ const a = rand(0, Math.PI * 2); burst(V3(Math.cos(a) * r * rand(0.4, 1), 0.3, Math.sin(a) * r * rand(0.4, 1)), k % 4 ? 0xa8948c : 0xff9a50, 3, 6, 5, 1.5); }
  S.boom(V3(0, 0, 0), 1.6); G.shake = Math.max(G.shake, 1.1);
  player.grounded = false;
}
// this screen's hero, set down through the hole in the vault's roof
function dropIn(at = FALL.at, high = FALL.high){
  const p = playerPos(), k = net.role === 'guest' ? (net.slot || 1) : 0, a = k * 2.1;
  p.set(at[0] + (k ? Math.sin(a) * FALL.spread : 0), high, at[1] + (k ? Math.cos(a) * FALL.spread : 0));
  G.yaw = player.faceYaw = at[2] || 0;
  player.vel.set(0, 0, 0); if (player.moveVel) player.moveVel.set(0, 0, 0);
  player.vy = high ? -9 : 0; player.grounded = !high;
  regroupSquad();
}
function updateFall(dt, host){
  const F = J.fall; F.t += dt;
  if (F.st === 'crack' || F.t < FALL.open){
    G.shake = Math.max(G.shake, 0.2 + 0.4 * F.t / FALL.open);
    for (const m of J.bits) if (m.userData.from != null && F.t > m.userData.from) m.visible = true;
    if (Math.random() < dt * 26){ const a = rand(0, Math.PI * 2), d = rand(1, FALL.r); burst(V3(Math.cos(a) * d, 0.2, Math.sin(a) * d), Math.random() < 0.4 ? 0xff9a50 : 0xa8948c, 3, 3, 5, 0.9); }
    if (!F.held && F.t >= FALL.open - 0.35){ F.held = true; event('breath', V3(0, 0, 0), { secs: 0.35 }); }   // a breath, and then it goes
    if (F.t >= FALL.open){ F.st = 'open'; openPit(); }
    return;
  }
  for (const c of F.chunks){ if ((c.wait -= dt) > 0) continue; c.v += 20 * dt; c.m.position.y -= c.v * dt; c.m.rotation.x += c.wx * dt; c.m.rotation.z += c.wz * dt; if (c.m.position.y < -9) c.m.visible = false; }
  const p = playerPos(), since = F.t - FALL.open;
  if (F.st === 'open'){
    if (Math.random() < dt * 30){ const a = rand(0, Math.PI * 2); burst(V3(Math.cos(a) * FALL.r, 0.2, Math.sin(a) * FALL.r), 0xa8948c, 2, 3, 2, 1.2); }
    // whoever stands on the lip goes with it
    const d = Math.hypot(p.x, p.z);
    if (d > FALL.r - 0.5 && d < 40 && since > 0.5){ p.x -= p.x / d * 9 * dt; p.z -= p.z / d * 9 * dt; }
    if (p.y < -0.6 && F.goT == null) F.goT = since;
    if ((F.goT != null && since - F.goT > FALL.dark - FALL.fade) || since > FALL.late){ F.st = 'dark'; F.darkT = 0; fadeTo(1, FALL.fade, true); }
    return;
  }
  if (F.st === 'dark'){
    if ((F.darkT += dt) < FALL.fade + 0.08){ p.y = Math.max(p.y, -9); return; }
    if (host) API.sweep();
    dropIn(); F.st = 'air'; F.airT = 0; fadeTo(0, FALL.back, true);
    for (let k = 0; k < 9; k++){ const a = rand(0, Math.PI * 2), d = rand(1.6, 3.6), m = J.bits.length && F.chunks[k] && F.chunks[k].m; if (m && m !== (shared.archive || {}).dais){ m.visible = true; m.position.set(FALL.at[0] + Math.cos(a) * d, FALL.high - rand(0, 4), FALL.at[1] + 0.5 + Math.sin(a) * d); F.chunks[k].v = 8; F.chunks[k].below = true; } }
    F.chunks = F.chunks.filter(c => c.below);
    return;
  }
  if (F.st === 'air'){
    F.airT += dt;
    for (const c of F.chunks) if (c.m.position.y < 0.3){ c.m.position.y = 0.25; c.v = c.wx = c.wz = 0; }
    if ((player.grounded && p.y < 1.5) || F.airT > 4){
      F.st = 'down';
      for (let k = 0; k < 14; k++){ const a = k / 14 * Math.PI * 2; burst(V3(p.x + Math.cos(a) * 1.4, 0.3, p.z + Math.sin(a) * 1.4), 0xa8948c, 3, 5, 2, 1.4); }
      G.shake = Math.max(G.shake, 0.8); S.boom(V3(p.x, 0, p.z), 0.7); S.land(1);
      showBanner(FALL.land.title, words(FALL.land.sub), 2.2, { kicker: FALL.land.kicker });
    }
    return;
  }
  for (const c of F.chunks) if (c.m.position.y < 0.3){ c.m.position.y = 0.25; c.v = c.wx = c.wz = 0; }
  if ((F.done += dt) > FALL.done){ J.fell = true; J.fall = null; }
}
// an objective's `after`, once it is done (host): true when the next one may begin
export function journeyAfter(o){
  if (o.after !== 'fall' || J.fell) return true;
  if (!J.fall) startFall();
  return false;
}

/* ---------- every frame, every screen ---------- */
// a dim place eases in as this screen's hero walks into it (a twist's own mood wins while one is on)
function regions(dt){
  if (TW.tw){ J.region = null; J.k = MOOD.k; J.tw = true; return; }
  const p = playerPos(), want = p.z < -128 ? null : p.z < -81 ? 'out' : p.z < -37 ? 'vault' : p.z > 34 && p.z < 68 ? 'stacks' : null;
  if (J.region !== want){ if (J.region == null || J.k <= 0){ J.region = want; setMood(want ? DIM[want] : null); J.k = want === 'vault' && (J.fall || J.tw) ? 1 : 0; J.tw = false; } else J.k = Math.max(0, J.k - dt * 2.4); }
  else if (want) J.k = Math.min(1, J.k + dt * 1.6);
  MOOD.k = J.region ? J.k : 0;
}
export function updateJourney(dt, o, guest, def){
  const A = shared.archive;
  if (!A){ J.place = false; return; }
  if (J.place && o && G.mode === 'play'){ J.place = false; if (!o.below) dropIn(o.start || def.start, 0); }
  if (J.fall) updateFall(dt, !guest);
  // past the drop, and still up in the hall (joined late, or a link that dropped at the wrong moment)
  else if (o && o.below && playerPos().z > -36 && G.mode === 'play'){ J.fell = true; dropIn(o.start, 0); }
  regions(dt);
  if (A.ledger){ A.ledger.visible = !J.taken; A.ledger.rotation.y += dt * 0.5; A.ledger.position.y = 1.98 + Math.sin(G.gt * 1.6) * 0.05; }
  // the shelf in the stacks: it comes down over the lane as you walk into it
  const T = A.topple, p = playerPos();
  if (T){
    if (J.top < 0 && Math.hypot(p.x - T.g.position.x, p.z - T.g.position.z) < 5.2 && p.z < 50){ J.top = 0; event('topple', V3(T.g.position.x, 4, T.g.position.z)); }
    if (J.top >= 0 && J.top < 1){
      J.top = Math.min(1, J.top + dt * (0.35 + J.top * 3)); T.g.rotation.x = -T.lean * J.top;
      if (J.top >= 1){ if (T.c){ T.c.h = 1.2; solidsChanged(); } const x = T.g.position.x, z = T.g.position.z; S.boom(V3(x, 3, z - 3), 0.8); G.shake = Math.max(G.shake, 0.6); for (let k = 0; k < 10; k++) burst(V3(x + rand(-1.2, 1.2), rand(2, 6), z - rand(1, 3.6)), k % 3 ? 0xa8948c : 0xff9a50, 3, 4, 2, 1.2); }
    }
  }
}
export const journeySnap = () => shared.archive ? { f: J.fall || J.fell ? 1 : 0, l: J.taken ? 1 : 0 } : undefined;
// (the floor goes on a guest's screen when it goes on the host's; one that arrives after it is set down below: updateJourney)
export function journeySync(w, o){
  if (!w) return;
  J.taken = !!w.l;
  if (w.f && !J.fall && !J.fell){ if (o && o.below) return; startFall(); }
}
// a guest whose host started the mission, or a leg of it, over: set down where that leg starts
export function journeyPlace(){ J.place = true; }
export function clearJourney(){
  for (const m of J.bits){ scene.remove(m); dispose(m); }
  if (J.region) setMood(null);
  if (J.fall && (J.fall.st === 'dark')) fadeTo(0, 0.3, true);
  Object.assign(J, { fall: null, fell: false, taken: false, region: null, k: 0, top: -1, bits: [], pit: null, tw: false, place: false });
  shared.pit = null;
  // the floor back as it was (a guest keeps its map when the host starts the leg over; the host's is built afresh)
  const A = shared.archive;
  if (!A) return;
  A.dais.position.set(0, 0, 0); A.dais.rotation.set(0, 0, 0); A.dais.visible = true;
  for (const c of A.daisSolids) if (!solids.includes(c)) solids.push(c);
  if (A.topple){ A.topple.g.rotation.x = 0; if (A.topple.c) A.topple.c.h = 7; }
  solidsChanged();
}
// where the next leg is, for the glance and the arrow (game/mission.js nextSpot)
export const journeySpot = (o) => o.kind === 'flee' ? o.take : o.door != null ? o.stack : o.to;
