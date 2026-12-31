// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE MORE TIME (data/jakku-quests.js): what is only done on Jakku.
//
//   · A BOMB (the `bombs` step): off the wall it beeps, and there are twenty seconds to get it to a hole in her side. If it goes off in there it hurts,
//     and there is another one behind it.
//   · THE SLED (the `sail` step) is game/jakku-sled.js.
//   · THE EYES (the `wake` step): four thousand pairs of them, on the zone's own clock. Four desks to switch on; whoever is moving while the eyes are
//     lit gets two of them for company.
//   · THE TORCH (the `light` step): her engines, one after another, straight up. What is left afterwards is four small flames, and people.
//
// CO-OP: the host keeps it and says how it stands (`yj`, once a second, ten times while the sled is going); what happens once goes out as `yjw`, and
// what a guest does comes to the host as `yjf`. Every screen runs the fire for itself from the moment it is told, and minds its own hero's feet.

import * as THREE from 'three';
import { G, enemies, player, shared } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { players } from '../player/players.js';
import { startRide, endRide } from '../player/ride.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { damageEnemy } from '../enemies/damage.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { DRILL } from '../data/factions.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { puff } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event, going } from '../audio/events.js';
import { groundAt } from '../world/collision.js';
import { SKY, bombMesh, deskMeshes, burners, eyesMesh, fire, hornMesh, windows } from '../world/zones/jakku-torch.js';
import { BELLS, CLOCK, CORE, HER, TOWN, landY, midX } from '../data/zone-jakku.js';
import { AFTER, BOMBS, DESK, DESKS, EYES, FUSE, HORN_AT, NOTICE, OVER, SAID, SLED, STAGE, TORCH, WHEEL, eyesAt, eyesLit } from '../data/jakku-quests.js';
import { EXTRAS, STEPS, questStep } from './zone-quests.js';
import { arrived, boardSled, bringStorm, drive, holdStorm, makeSled, newSled } from './jakku-sled.js';
import { emptyCrews, moveFolk, crewsHear, within } from './jakku.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'jakku', PI = Math.PI, SAND = 0xd8b080;
const C = { on: false, t: 0, root: null, step: null, lit: false, woke: false, sent: 0, talk: [], bombs: [], fly: [], sled: null, desks: [], seenT: 0, calm: 0, L: null, over: null };
const host = () => net.role !== 'guest' || !connected(), mySlot = () => net.status === 'connected' ? net.slot : 0;
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
const r2 = (n) => Math.round(n * 100) / 100, smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const heroAt = (slot) => { for (const P of players) if ((P.local ? mySlot() : P.slot) === slot) return P.pos; return null; };
const say = ([who, line], wait = 0) => { if (wait) C.talk.push({ t: wait, l: [who, line] }); else comms({ who, say: line }, { now: true, talk: true }); };   // (the host's comms go to every screen: game/story.js)
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'yjw', k }); }
const act = (k, o = {}) => { if (host()) DO[k](mySlot(), o); else send({ ...o, t: 'yjf', k }); };
const kind = () => C.step && C.step.kind, banner = (a, b, s = 3) => showBanner(a, b, s, { kicker: 'JAKKU' });
export const torchNow = () => ({ lit: C.lit, woke: C.woke, up: STAGE.up, bombs: C.bombs.map(b => ({ s: b.s, slot: b.slot, left: b.left })), sled: C.sled && { ...C.sled }, desks: C.desks.slice(), eyes: eyesAt(CLOCK.t), look: eyesLit(CLOCK.t), L: C.L && { ...C.L, lit: C.L.lit.slice() }, march: C.rank ? C.rank.n : 0, awake: enemies.filter(e => e.woken && !e.dead).length });   // (tests)
/* she is lit, for good · they are awake · nobody of the crews is in the core while the eyes are on, or in her at all once she is lit */
export const isLit = () => C.lit, areAwake = () => C.woke, coreShut = () => kind() === 'wake' || C.woke;
/* how much of the light there is comes from her engines, 0 … 1 (game/jakku.js has the zone's light) */
export const glare = () => C.L && C.L.mode === 'burn' ? C.glare || 0 : 0;

/* ---------------- the bombs ---------------- */
const outside = (p) => within(p.x, p.y + 0.4, p.z) !== 'her', mine = () => C.bombs.findIndex(b => b.s === 1 && b.slot === mySlot());
const atHole = (b, B, p) => Math.abs(p.y - B.y) < 3 && Math.hypot(p.x - B.hole.x, p.z - B.hole.z) < FUSE.throw;
STEPS.bombs = {
  begin(s){ C.step = s; C.bombs = BOMBS.map(() => ({ s: 0, slot: null, left: FUSE.time, beep: 0, wait: 0 })); C.sent = 0; }, end(){ C.step = null; C.bombs = []; },
  step(dt){
    for (const [i, b] of C.bombs.entries()){
      if (b.s === 3 && (b.wait -= dt) <= 0){ b.s = 0; b.left = FUSE.time; C.sent = 0; } if (b.s !== 1) continue;
      const p = heroAt(b.slot); b.left -= dt; if (!p || b.left <= 0) all('blew', { i, slot: p ? b.slot : -1 });
    }
    return C.bombs.every(b => b.s === 2) && !C.fly.length; },
  guest(dt){ for (const b of C.bombs) if (b.s === 1) b.left = Math.max(0, b.left - dt); },
  words(s){ const i = mine(), n = C.bombs.filter(b => b.s === 2).length; return i >= 0 ? 'GET IT OUT THROUGH THE HOLE IN HER SIDE · ' + Math.ceil(C.bombs[i].left) : s.task + ' · ' + n + ' / ' + C.bombs.length; },
  marks(){ const i = mine(); return i >= 0 ? [{ x: BOMBS[i].hole.x, z: BOMBS[i].hole.z, kind: 'obj' }] : C.bombs.flatMap((b, k) => b.s === 0 ? [{ x: BOMBS[k].x, z: BOMBS[k].z, kind: 'obj' }] : []); },
};
function drawBombs(dt){
  if (!C.bombs.length && !C.fly.length){ if (C.boxes) for (const q of C.boxes) q.g.visible = false; return; }
  C.boxes ||= BOMBS.map(() => { const q = bombMesh(); C.root.add(q.g); return q; }); const me = playerPos();
  BOMBS.forEach((B, i) => { const b = C.bombs[i], q = C.boxes[i], f = C.fly.find(v => v.i === i); q.g.visible = !!f || !!b && b.s < 2; if (!q.g.visible) return;
    if (f) { q.g.position.copy(f.p); q.g.rotation.x += dt * 5; q.g.rotation.z += dt * 3; q.lamp.visible = true; return; }
    let lit = Math.sin(C.t * 4) > 0; if (b.s === 0){ q.g.position.set(B.x, B.y + 1.3, B.z); q.g.rotation.set(0, B.x < midX(B.y) ? PI / 2 : -PI / 2, 0); } else {
      const p = heroAt(b.slot); if (p){ const yaw = b.slot === mySlot() ? player.faceYaw : (players.find(P => !P.local && P.slot === b.slot) || {}).yaw || 0; q.g.position.set(p.x - Math.sin(yaw) * 0.42, p.y + 1.32, p.z - Math.cos(yaw) * 0.42); q.g.rotation.set(0, yaw + PI, 0); }
      const every = 0.12 + 0.78 * clamp(b.left / FUSE.time, 0, 1); b.beep -= dt; if (b.beep <= 0){ b.beep = every; const d = q.g.position.distanceTo(me); if (d < 40) sfx(b.left < 5 ? 1760 : 1320, 0.07, 'square', 0.05 * clamp(1 - d / 40, 0.1, 1), 1320); } lit = b.beep > every * 0.5; }
    q.lamp.visible = q.halo.visible = lit; });
}
function bang(p, big){ SFX.boom(p.clone(), big); G.shake = Math.max(G.shake, clamp(1.2 - p.distanceTo(playerPos()) / 90, 0.15, 1)); burst(p, 0xffc070, 34, 11, 7, 1); burst(p, 0xffffff, 12, 6, 4, 0.7); for (let k = 0; k < 14; k++){ const a = k / 14 * PI * 2; puff(p.clone(), k % 3 ? 0x8a7a70 : 0xffb060, 2.8, 1.5, V3(Math.sin(a) * 9, rand(-2, 6), Math.cos(a) * 9), { drag: 2, grow0: 0.4 }); } sfx(52, 1.4, 'sawtooth', 0.11, 28); }
function flying(dt){ for (let k = C.fly.length - 1; k >= 0; k--){ const f = C.fly[k]; f.t += dt; f.v.y -= 16 * dt; f.p.addScaledVector(f.v, dt); if (f.t < 1.7 && f.p.y > landY(f.p.x, f.p.z) + 1) continue; C.fly.splice(k, 1); bang(f.p, 1.3); sfx(70, 2.6, 'triangle', 0.09, 48); } }   // (and the whole of her hums with it)

/* ---------------- the sled ---------------- */
STEPS.sail = {
  begin(s){ C.step = s; C.sled = newSled(SLED.drums); C.sent = 0; }, end(){ C.step = null; if (player.ride && player.ride.kind === 'helm') endRide('done'); if (C.sled && C.sled.mode !== 'in') C.sled = null; },
  step(dt){ const S = C.sled; if (!S) return false; if (S.mode === 'in') return true; if (S.slot != null && !heroAt(S.slot)) S.slot = null; if (S.slot === mySlot() || S.slot == null) drive(S, dt, S.slot === mySlot(), () => all('knock')); holdStorm(S, dt); if (S.mode === 'go' && arrived(S)) all('ashore', { n: S.drums }); return false; },
  guest(dt){ const S = C.sled; if (!S || S.mode === 'in') return; if (S.slot === mySlot()){ drive(S, dt, true, () => act('knock')); if ((S.wire -= dt) < 0){ S.wire = 0.1; send({ t: 'yjf', k: 'steer', p: [r2(S.x), r2(S.y), r2(S.z), r2(S.yaw), r2(S.v)] }); } } else { S.t += dt; S.x += Math.sin(S.yaw) * S.v * dt; S.z += Math.cos(S.yaw) * S.v * dt; } },
  words(s){ const S = C.sled; if (!S || S.mode === 'in') return s.task; const n = ' · ' + S.drums + (S.drums === 1 ? ' DRUM' : ' DRUMS'); return S.mode === 'wait' ? s.task : (S.slot === mySlot() ? (S.soft ? 'SOFT SAND. GET BACK BETWEEN THE POLES' : 'KEEP THE WIND BEHIND YOU AND STAY BETWEEN THE POLES') : S.slot == null ? 'GET BACK ON THE SLED' : 'HOLD ON') + n; },
  marks(){ const S = C.sled; if (!S || S.mode === 'in') return []; const [x, z] = S.mode === 'go' && S.slot != null ? SLED.lane[S.leg] : [S.x, S.z]; return [{ x, z, kind: 'obj' }]; },
};
const aboardSled = () => boardSled(() => C.sled, C.sled.slot === mySlot() ? 0 : 1 + (mySlot() + 3 - (C.sled.slot ?? 0)) % 4 % 3, () => act('leave'));

/* ---------------- the eyes ---------------- */
const inCore = (p) => Math.hypot(p.x - CORE.x, p.z - CORE.z) < CORE.hall && p.y < CORE.h;
STEPS.wake = {
  begin(s){ C.step = s; C.desks = DESKS.map(() => false); C.calm = 2; C.sent = 0; }, end(){ C.step = null; },
  step(dt){ C.calm -= dt; return C.desks.every(Boolean); }, guest(){},
  words(s){ const n = C.desks.filter(Boolean).length, u = eyesAt(CLOCK.t); return (!inCore(playerPos()) ? s.task : enemies.some(e => e.woken && !e.dead) ? 'TWO OF THEM ARE UP' : u > 0.3 ? 'DO NOT MOVE' : u > 0 ? 'STAND STILL' : 'GO') + ' · ' + n + ' / ' + C.desks.length; },
  marks: () => DESKS.flatMap((d, i) => C.desks[i] ? [] : [{ x: d.x, z: d.z, kind: 'obj' }]),
};
function eyes(dt){
  const D = shared.arenaGroup.getObjectByName('jakku-droids'), step = kind() === 'wake', me = playerPos(); if (!D) return; if (C.woke && C.lit) D.visible = false;   // (they are all outside)
  if (!C.eyes || C.eyes.parent !== D.parent){ C.eyes = eyesMesh(D); D.parent.add(C.eyes); } const u = step ? eyesAt(CLOCK.t) : C.woke ? 0.75 + 0.05 * Math.sin(C.t * 1.4) : 0; C.eyes.visible = u > 0.01 && D.visible;
  if (C.eyes.visible) C.eyes.userData.tint.setRGB(...(step ? [1.9 * u, 0.62 * u * u, 0.14 * u * u] : [0.2 * u, 0.6 * u, 1.1 * u]));
  const near = step && inCore(me); if (near && u > 0){ C.red ||= holdPoolLight(0xff6a30, 0, 40); if (C.red){ C.red.position.set(CORE.x, 9, CORE.z); C.red.intensity = 60 * Math.max(0, u - 0.25); } } else if (C.red){ releasePoolLight(C.red); C.red = null; }
  if (step || C.woke || C.tables){ C.tables ||= deskMeshes().map(d => { C.root.add(d.g); return d; }); C.tables.forEach((d, i) => { const k = C.woke || C.desks[i], hex = k ? 0x7ad8ff : 0xff5030; d.scr.material.color.setHex(hex); d.halo.material.uniforms.uC.value.setHex(hex); d.halo.visible = k || Math.sin(C.t * 3 + i) > 0; }); }
  if (!near){ C.at = null; C.seenT = 0; return; }
  const was = C.phase || 0, now = u <= 0 ? 0 : u <= 0.3 ? 1 : 2; C.phase = now; if (now === 1 && was === 0) sfx(60, EYES.lit - EYES.hum + 0.1, 'sawtooth', 0.09, 240); if (now === 2 && was === 1){ sfx(1500, 0.16, 'square', 0.07, 700); sfx(120, 0.5, 'triangle', 0.09, 60); G.shake = Math.max(G.shake, 0.16); } if (now === 0 && was === 2) sfx(420, 0.3, 'triangle', 0.05, 90);
  // are you moving? Only your own feet count, and only while they are looking
  if (!C.at) C.at = me.clone(); const d = me.distanceTo(C.at); C.at.copy(me); C.v = (C.v || 0) + ((d > 4 ? 0 : d / Math.max(dt, 1e-3)) - (C.v || 0)) * Math.min(1, dt * 12); C.seenT = eyesLit(CLOCK.t) && C.v > EYES.still && !(player.ride && player.ride.safe) && !player.downed ? C.seenT + dt : 0; if (C.seenT > 0.16 && !(C.told > C.t)){ C.told = C.t + 1.5; act('seen'); }
}
function wakeTwo(p){
  if (C.calm > 0 || enemies.some(e => e.woken && !e.dead)) return; C.calm = EYES.cool; const a0 = Math.atan2(p.x - CORE.x, p.z - CORE.z), up = p.y > 6;
  for (let i = 0; i < EYES.n; i++){ const a = a0 + (i ? 0.42 : -0.42), r = up ? 21.4 : 21, x = CORE.x + Math.sin(a) * r, z = CORE.z + Math.cos(a) * r, y = groundAt(x, z, up ? CORE.ring.y + 0.6 : 1), was = G.waveTotal; G.waveTotal = 1; spawnEnemy(i ? 'grunt' : 'blaster', V3(x, y, z), { quiet: true, dress: i ? DRILL.grunt : DRILL.blaster }); G.waveTotal = was; const e = enemies[enemies.length - 1]; Object.assign(e, { woken: true, state: 'chase', st: 0 }); e.group.position.set(x, y, z); e.group.rotation.y = a + PI; }
  all('caught');
}

/* ---------------- they march ---------------- */
const RANK = 72;
/* once they are awake: two lines of them down the way out while her engines are being lit, and after that they carry the town */
function march(dt){
  const Q = questStep('light'), guard = C.woke && !C.lit && !!Q && Q.i > 0, carry = C.woke && C.lit; if (!guard && !carry){ if (C.rank) C.rank.C.group.visible = false; return; }
  if (!C.rank){ const K = crowdOf(null, RANK, { body: () => { const g = buildEnemyMesh({ ...ENEMY_TYPES.blaster, ...DRILL.blaster }, { seed: 3, wear: 0.4 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); return g; }, id: 'jakku-rank', clips: FOLK_CLIPS, cell: [0.05, 0.036] }); C.root.add(K.group); C.rank = { C: K, n: 0, at: [] }; }
  const K = C.rank.C; K.group.visible = true; K.step(dt); let n = 0;
  if (guard){ if (!C.rank.at.length) for (let i = 0; i < RANK; i++){ const e = i % 2 ? 1 : -1, x = e * 6.6, z = -4 + (i >> 1) * 3.1; if (groundAt(x, z, 1.5) > landY(x, z) + 0.4) continue; C.rank.at.push([x, z, -e * PI / 2]); } for (const [x, z, a] of C.rank.at) K.set(n++, x, landY(x, z), z, a, 'stand', C.t * 0.4 + n * 0.3, 1); }   // (down both sides of the way out)
  else for (let i = 0; i < RANK; i++){ const L = WALK, l = L.l, s = ((i >> 1) * 6.4 + C.t * 1.3) % (l * 2), back = s > l, q = back ? 2 * l - s : s; let k = 0; while (k < L.d.length - 1 && q > L.d[k + 1]) k++; const [a, b] = [L.p[k], L.p[Math.min(k + 1, L.p.length - 1)]], f = clamp((q - L.d[k]) / Math.max(1, L.d[k + 1] - L.d[k]), 0, 1), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? PI : 0), o = (back ? 2.4 : -1.2) + (i % 2) * 1.1, x = a[0] + (b[0] - a[0]) * f + Math.cos(yaw) * o * (back ? -1 : 1), z = a[1] + (b[1] - a[1]) * f - Math.sin(yaw) * o * (back ? -1 : 1); K.set(n++, x, landY(x, z), z, yaw, 'walk', C.t * 1.3 / K.look.strides.walk + i * 0.4, 1); }
  C.rank.n = n; while (n < RANK) K.set(n++, 0, -90, 0, 0, 'stand', 0, 1); K.flush();
}
/* from the core's door round to the town, and back again */
const WALK = { p: [[170, 60], [90, 60], [40, 58], [34, 20], [-44, -6], [-56, -70], [-90, -112]], d: [0], l: 0 }; WALK.p.forEach((p, i) => { if (i) WALK.d.push(WALK.l += Math.hypot(p[0] - WALK.p[i - 1][0], p[1] - WALK.p[i - 1][1])); });

/* ---------------- lighting her ---------------- */
const horned = () => all('horn', {});
STEPS.warn = { begin(s){ C.step = s; C.W = { t: 0, done: false }; }, end(){ C.step = null; }, step(dt){ const W = C.W; W.t += dt; if (C.woke && !W.done && W.t > 0.8){ W.done = true; W.t = 0; say(SAID.walk); all('ranks'); } return W.done && W.t > 1.2; }, guest(){}, words: (s) => s.task, marks: () => C.woke ? [] : [{ x: HORN_AT.x, z: HORN_AT.z, kind: 'obj' }] };
STEPS.helm = { begin(s){ C.step = s; STAGE.up = true; }, end(){ C.step = null; }, step(){ if (!players.some(P => (P.local || P.here) && Math.abs(P.pos.y - WHEEL.y) < 3 && Math.hypot(P.pos.x - WHEEL.x, P.pos.z - WHEEL.z) < 7)) return false; say(SAID.up); say(SAID.ready, 7); if (!finished('bombs')) say(SAID.alone, 15); return true; }, guest(){}, words: (s) => s.task, marks: () => [{ x: WHEEL.x, z: WHEEL.z, kind: 'obj' }] };
/* with fuel in her one is enough to light the rest; with none, each of them by hand; and if their boxes are still in her, one side and then the other */
const need = () => !finished('sail') ? [0, 1, 2, 3] : !finished('bombs') ? [0, 3] : [TORCH.one];
STEPS.light = {
  begin(s){ C.step = s; STAGE.up = true; C.L = { mode: 'pilots', t: 0, need: need(), lit: [], full: finished('sail'), wave: 0, waveT: 1.4 }; C.sent = 0; },
  end(){ const L = C.L; C.step = null; if (L && L.mode === 'burn') letGo(); if (L && L.mode !== 'done' && !C.lit) STAGE.up = false; C.L = null; },
  step(dt){
    const L = C.L; L.t += dt;
    if (L.mode === 'pilots'){ if (!finished('bombs') && L.wave < TORCH.wave.n && players.some(P => (P.local || P.here) && Math.abs(P.pos.y - 152) < 4 && P.pos.z < HER.z + 17) && (L.waveT -= dt) <= 0 && crewsHear('engines')){ L.wave++; L.waveT = TORCH.wave.every; } if (L.need.every(i => L.lit.includes(i))){ L.mode = 'clear'; L.t = 0; C.sent = 0; say(SAID.lit); } }
    else if (L.mode === 'clear'){ if (L.t > TORCH.clear || L.t > 2.5 && players.filter(P => P.local || P.here).every(P => onBridge(P.pos))) all('burn', { full: L.full }); }
    else if (L.mode === 'burn' && L.t > TORCH.end){ all('home'); C.over = { t: 0, n: 0, L: OVER[L.full ? 'full' : 'thin'] }; }
    return L.mode === 'done'; },
  guest(dt){ if (C.L) C.L.t += dt; },
  words(s){ const L = C.L; return !L ? s.task : L.mode === 'pilots' ? s.task + (L.need.length > 1 ? ' · ' + L.lit.length + ' / ' + L.need.length : '') : L.mode === 'clear' ? 'GET TO THE BRIDGE · ' + Math.max(0, Math.ceil(TORCH.clear - L.t)) : 'HOLD ON'; },
  marks(){ const L = C.L; if (!L) return []; if (L.mode === 'pilots') return L.need.filter(i => !L.lit.includes(i)).map(i => ({ x: TORCH.pilots[i].x, z: TORCH.pilots[i].z, kind: 'obj' })); return [{ x: TORCH.stand[0], z: TORCH.stand[1], kind: 'obj' }]; },
};
const onBridge = (p) => Math.abs(p.y - 152) < 4 && p.z > HER.z + 20 && Math.abs(p.x - midX(152)) < 11;
/* still among her engines when they go: out of the door and on to the bridge in one run */
function hop(){
  const p = playerPos(); if (onBridge(p) || p.y < 148) return false; if (player.ride) endRide('moved'); const door = [midX(152), HER.z + 17], far = p.z < door[1] - 1 && p.y < 170, x0 = p.x, y0 = p.y, z0 = p.z, a = far ? Math.hypot(door[0] - x0, door[1] - z0) : 0, m = far ? door : [x0, z0], b = Math.hypot(TORCH.stand[0] - m[0], TORCH.stand[1] - m[1]), T = clamp((a + b) / 26, 0.6, 2.2), f = a / (a + b);
  startRide({ kind: 'leap', keep: true, safe: true, jump: () => true, step(r, dt, pp){ const k = Math.min(1, r.t / T), y = pp.y, q = k < f ? k / f : (k - f) / Math.max(1e-3, 1 - f); if (k < f) pp.set(x0 + (m[0] - x0) * q, y0 + (152 - y0) * q, z0 + (m[1] - z0) * q); else pp.set(m[0] + (TORCH.stand[0] - m[0]) * q, (far ? 152 : y0 + (152 - y0) * q), m[1] + (TORCH.stand[1] - m[1]) * q); pp.y += Math.sin(q * PI) * 1.6; r.vy = dt > 0 ? (pp.y - y) / dt : 0; return k >= 1; }, off(){ playerPos().set(TORCH.stand[0], 152.02, TORCH.stand[1]); player.vy = 0; player.grounded = true; player.moveVel.set(0, 0, 0); SFX.land(0.4); } }); SFX.dash(); return true;
}
function hold(){
  if (player.ride && (player.ride.kind === 'leap' || player.ride.kind === 'stand') || player.downed) return; if (player.ride) endRide('moved'); const at = playerPos().clone();
  startRide({ kind: 'stand', still: true, safe: true, keep: true, jump: () => true, dodge: () => {}, step(r, dt, pp){ pp.copy(at); r.ground = pp.y; player.faceYaw = at.y > 140 ? PI : Math.atan2(HER.x - pp.x, HER.z - pp.z); return !C.L || C.L.mode !== 'burn'; }, off(){ shared.seatView = null; player.vy = 0; player.grounded = true; } }); shared.seatView = view;
}
const wide = (on) => document.body.classList.toggle('wide-shot', on);   // (nothing on the screen but her, and what is said: styles/zone-map.css)
const letGo = () => { shared.seatView = null; wide(false); if (player.ride && player.ride.kind === 'stand') endRide('done'); };
/* when each of her engines catches, s after it begins, and what else happens then */
const CATCH = [1.2, 2.3, 3.2, 4.4], END = 24.5;
const BEATS = [
  [0, () => { sfx(38, 1.4, 'sawtooth', 0.1, 70); SFX.heavy(); }],
  ...CATCH.map((t, i) => [t, () => { SFX.boom(V3(midX(172) + BELLS[i][0], 190, HER.z), 1.5); sfx(44 - i * 3, 5, 'sawtooth', 0.12, 30); G.shake = Math.max(G.shake, 0.9 + i * 0.2); C.kick = 1; }]),
  [4.8, () => { event('topple', V3(0, 40, HER.z)); banner('THE STEADFAST', 'All four of them, for the first time in eight years.', 3); }],
  [6.2, () => { G.shake = Math.max(G.shake, 1.4); SFX.boom(V3(0, 4, HER.z), 1.6); }],
  [10.6, () => { sfx(60, 4, 'triangle', 0.1, 34); }],
];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), X = midX(172);
function burning(dt){
  const F = C.fire, L = C.L; if (!F) return; F.time(C.t); C.burn.lit.forEach((b, i) => b.set(C.lit || !!L && (L.mode !== 'pilots' || L.lit.includes(i))));
  if (L && L.mode === 'burn'){
    const t = L.t; for (; L.beat < BEATS.length && t >= BEATS[L.beat][0]; L.beat++) BEATS[L.beat][1](); if (t > 0.9){ hold(); wide(t < 21.5 && !!shared.seatView); }
    const fade = smooth((END + 2 - t) / 4), thin = L.full ? 1 : 0.62; let sum = 0; C.kick = Math.max(0, (C.kick || 0) - dt * 1.4); F.big.forEach((b, i) => { const u = t - CATCH[i], k = u < 0 ? 0 : smooth(u / 1.5) * (1 + 0.1 * Math.sin(t * 3 + i)) * thin, cough = L.full ? 1 : t > 12 ? 0.6 + 0.4 * Math.sin(t * 9 + i * 2) : 1; b.set(k * fade * cough, clamp(u * 3, 0, 1) * smooth(fade * 1.4)); F.small[i].set(clamp(u, 0, 1), 1); sum += k * fade * cough / 4; });
    C.glare = clamp(sum * 1.1, 0, 1); going('front', V3(playerPos().x, playerPos().y + 6, playerPos().z - 8), 0.25 + C.glare * 0.7, 1.6); G.shake = Math.max(G.shake, 0.24 * C.glare * (t < 21 ? 1 : 0.4)); F.halo.visible = sum > 0.02;
    const s = t - 5.6, q = t - 4.8; F.sand.set(26 + 330 * (1 - Math.exp(-Math.max(0, s) * 0.2)), 8 + Math.max(0, s) * 4, s < 0 ? 0 : 0.85 * (1 - smooth((s - 4) / 9))); F.sky.set(50 + 170 * (1 - Math.exp(-Math.max(0, q) * 0.2)), 30 + 1.6 * Math.max(0, q), t < 9.4 ? 0 : smooth(t - 9.4) * 0.5 * (1 - smooth((t - 20.4) / 3)), 0.55 * C.glare); F.lick.set(38 + 20 * smooth((t - 1) / 4), 13, t < 1.2 ? 0 : 0.5 * smooth((t - 1.2) / 2) * (1 - smooth((t - 7) / 4)), 0.4);
    C.light ||= holdPoolLight(0xa8dcff, 0, 170); if (C.light){ const at = camera_(); C.light.position.set(at.x + (X - at.x) * 0.3, Math.min(at.y + 60, 230), at.z + (HER.z - at.z) * 0.3); C.light.intensity = 900 * C.glare; }
    F.big.forEach(b => b.gain(1.25 - 0.3 * smooth(t / 3)));
  } else { if (C.light){ releasePoolLight(C.light); C.light = null; } C.glare = 0; for (const b of F.big) b.set(0, 0); F.sand.set(0, 1, 0); F.sky.set(0, 1, 0); F.lick.set(0, 1, 0); F.small.forEach((s, i) => s.set(C.lit ? 0.7 + 0.06 * Math.sin(C.t * 5 + i * 2) : L && L.lit.includes(i) ? 0.35 : 0, C.lit || L ? 0.95 : 0)); F.halo.visible = C.lit; }
}
const camera_ = () => C.eye || playerPos();
/* THE LENS: up on her stern as they catch, down in the town with everybody looking up, over the clouds as it comes through, from a long way out over
   the sand, and then in with the two of you */
function view(cam, pp){
  const L = C.L; if (!L || L.mode !== 'burn') return false; const t = L.t, high = pp.y > 140, Z = HER.z;
  if (t < 5.4){ const k = smooth(t / 5.4); _a.set(X - 96 + k * 14, 186 - k * 6, Z + 84 - k * 10); _b.set(X + 2, 200 + k * 46, Z - 4); }
  else if (t < 10.4){ const k = (t - 5.4) / 5; _a.set(TOWN[0] - 62 - k * 8, 13 + k * 2, TOWN[1] - 52 - k * 5); _b.set(X - 14, 118 + k * 20, Z); }
  else if (t < 15.8){ const k = (t - 10.4) / 5.4; _a.set(X + 420 - k * 60, SKY + 190 - k * 20, Z + 400 - k * 90); _b.set(X, SKY + 10, Z); }
  else if (t < 20.6){ const k = (t - 15.8) / 4.8; _a.set(-330 + k * 20, 16 + k * 5, 250 - k * 14); _b.set(X, 168, Z); }
  else if (high){ const k = smooth((t - 20.6) / 5); _a.set(midX(152) + 1.6 - k * 0.9, 154.2 - k * 0.3, Z + 30.6 - k * 0.5); _b.set(midX(152) - 5.6, 153.5, Z + 25); }
  else { const a = Math.atan2(HER.x - pp.x, HER.z - pp.z); _a.set(pp.x - Math.sin(a) * 6 + Math.cos(a) * 1.6, pp.y + 2, pp.z - Math.cos(a) * 6 - Math.sin(a) * 1.6); _b.set(X, 120, Z); }
  _m.lookAt(_a, _b, UP); _q.setFromRotationMatrix(_m); cam.position.copy(_a); cam.quaternion.copy(_q); (C.eye ||= new THREE.Vector3()).copy(_a); return true;
}

/* ---------------- F ---------------- */
const DO = {
  pull(s, { i }){ const b = C.bombs[i]; if (kind() !== 'bombs' || !b || b.s !== 0 || C.bombs.some(q => q.s === 1 && q.slot === s)) return; C.sent = 0; all('off', { i, slot: s }); },
  put(s, { i }){ const b = C.bombs[i], p = heroAt(s); if (kind() !== 'bombs' || !b || b.s !== 1 || b.slot !== s || !p) return; C.sent = 0; all('out', { i, p: [r2(p.x), r2(p.y), r2(p.z)], hole: atHole(b, BOMBS[i], p) }); },
  sail(s){ const S = C.sled; if (kind() !== 'sail' || !S || S.mode === 'in' || S.slot != null) return; const came = bringStorm(); S.slot = s; S.mode = 'go'; C.sent = 0; all('sail', { slot: s, came }); },
  leave(s){ const S = C.sled; if (S && S.slot === s){ S.slot = null; C.sent = 0; } },
  steer(s, { p }){ const S = C.sled; if (S && S.slot === s && p) [S.x, S.y, S.z, S.yaw, S.v] = p; },
  knock(s){ const S = C.sled; if (S && S.slot === s) all('knock'); },
  desk(s, { i }){ if (kind() !== 'wake' || C.desks[i] !== false || s === mySlot() && eyesAt(CLOCK.t) > 0) return; C.desks[i] = true; C.sent = 0; all('desk', { i, n: C.desks.filter(Boolean).length }); },
  seen(s){ const p = heroAt(s); if (kind() === 'wake' && p && inCore(p)) wakeTwo(p); },
  horn(){ if (kind() !== 'warn' || C.W.done) return; C.W.done = true; C.W.t = -1.6; horned(); },
  pilot(s, { i }){ const L = C.L; if (!L || L.mode !== 'pilots' || !L.need.includes(i) || L.lit.includes(i)) return; L.lit.push(i); C.sent = 0; all('pilot', { i, n: L.lit.length }); },
};
const near = (p, x, z, y, r) => Math.abs(p.y - y) < 2 && Math.hypot(p.x - x, p.z - z) < r;
EXTRAS.unshift({
  pick(){
    if (!C.on || G.zone !== KEY || player.ride || !C.step) return null; const p = playerPos(), k = C.step.kind;
    if (k === 'bombs'){ const m = mine(); if (m >= 0) return atHole(C.bombs[m], BOMBS[m], p) || outside(p) ? { words: 'THROW IT OUT', tap: () => act('put', { i: m }) } : null; const i = C.bombs.findIndex((b, q) => b.s === 0 && near(p, BOMBS[q].x, BOMBS[q].z, BOMBS[q].y, FUSE.reach)); if (i >= 0) return { words: 'PULL IT OFF THE WALL', tap: () => act('pull', { i }) }; }
    if (k === 'sail' && C.sled && C.sled.mode !== 'in' && Math.hypot(p.x - C.sled.x, p.z - C.sled.z) < 4 && Math.abs(p.y - C.sled.y) < 3) return C.sled.slot == null ? { words: 'RAISE THE SAIL', tap: () => act('sail') } : { words: 'GET ON', tap: aboardSled };
    if (k === 'wake') for (const [i, d] of DESKS.entries()) if (!C.desks[i] && near(p, d.x, d.z, d.y, DESK.reach)) return eyesAt(CLOCK.t) > 0 ? { words: 'NOT NOW. STAND STILL', tap(){} } : { words: 'SWITCH THE DESK ON', tap: () => act('desk', { i }) };
    if (k === 'warn' && !C.woke && !C.W.done && Math.hypot(p.x - HORN_AT.x, p.z - HORN_AT.z) < 3 && p.y < 4) return { words: 'BLOW THE HORN', tap: () => act('horn') };
    if (k === 'light' && C.L && C.L.mode === 'pilots') for (const i of C.L.need) if (!C.L.lit.includes(i) && near(p, TORCH.pilots[i].x, TORCH.pilots[i].z, 152, TORCH.reach)) return { words: C.L.need.length > 1 ? 'LIGHT IT' : 'LIGHT ALL FOUR', tap: () => act('pilot', { i }) };
    return null;
  },
  marks: () => [],
});

/* ---------------- told to everyone ---------------- */
const HEAR = {
  word({ a, b, s }){ banner(a, b, s || 3); },
  off({ i, slot }){ const b = C.bombs[i]; if (!b) return; Object.assign(b, { s: 1, slot, left: FUSE.time, beep: 0 }); SFX.heavy(); sfx(880, 0.3, 'square', 0.06, 1320); if (slot === mySlot()) banner('TWENTY SECONDS', ['The hole is at the far end, on the west side. Go round the well.', 'The hole is at the far end, on the east side. Go round the well.', 'The hole is in the north wall, past the stair.'][i], 2.6); },
  out({ i, p, hole }){ const b = C.bombs[i]; if (!b) return; b.s = 2; b.slot = null; const [ox, oz] = hole ? BOMBS[i].hole.out : [Math.sin(player.faceYaw), Math.cos(player.faceYaw)]; C.fly.push({ i, t: 0, p: V3(p[0], p[1] + 1.4, p[2]), v: V3(ox * 21, 7, oz * 21) }); SFX.dash(); const n = C.bombs.filter(q => q.s === 2).length; banner(['', 'THAT IS ONE', 'THAT IS TWO', 'THAT IS ALL OF THEM'][n], n < 3 ? 'It goes off in the air, and she hums with it from end to end.' : 'She has shaken off worse than that.', 3); },
  blew({ i, slot }){ const b = C.bombs[i]; if (!b) return; const p = heroAt(slot), at = p ? V3(p.x, p.y + 1, p.z) : V3(BOMBS[i].x, BOMBS[i].y + 1, BOMBS[i].z); b.s = 3; b.slot = null; b.wait = FUSE.again; bang(at, 1.2); const d = at.distanceTo(playerPos()); if (d < 6) hurtPlayer(FUSE.hurt * (d < 2 ? 1 : 0.6), at, false, false, false, { unblockable: true }); if (host()) for (const e of enemies.slice()) if (!e.dead && e.group.position.distanceTo(at) < 6) damageEnemy(e, 90, V3(e.group.position.x - at.x, 0, e.group.position.z - at.z).normalize(), 2); if (slot === mySlot()) banner('TOO SLOW', 'They were careful people. There was a second one behind it.', 3.4); },
  sail({ slot, came }){ const S = C.sled; if (!S) return; S.slot = slot; S.mode = 'go'; SFX.dash(); sfx(240, 0.5, 'triangle', 0.08, 90); if (came){ event('stormhorn', V3(S.x + 20, 20, S.z)); banner('HERE IT COMES', 'Point her east, and do not look round.', 3.4); } if (slot === mySlot()) aboardSled(); },
  knock(){ const S = C.sled; if (!S) return; SFX.heavy(); sfx(130, 0.4, 'sawtooth', 0.08, 50); G.shake = Math.max(G.shake, 0.6); if (S.drums > 1){ S.drums--; banner('A DRUM WENT OVER THE SIDE', S.drums + (S.drums === 1 ? ' is left.' : ' are left.'), 2); } },
  ashore({ n }){ const S = C.sled; if (!S) return; S.mode = 'in'; S.slot = null; S.v = 0; if (n) S.drums = n; if (player.ride && player.ride.kind === 'helm') endRide('done'); SFX.land(0.8); banner('YOU SAILED IT', n === 4 ? 'All four drums, and both boots.' : n + (n === 1 ? ' drum' : ' drums') + '. She will not ask what happened to the rest.', 4); },
  desk({ i, n }){ C.desks[i] = true; sfx(520, 0.12, 'square', 0.05, 780); sfx(1040, 0.2, 'sine', 0.04, 1560); burst(V3(DESKS[i].x, DESKS[i].y + 1.4, DESKS[i].z), 0x7ad8ff, 14, 3, 3, 0.6); if (n < 4) banner('', 'DESK ' + n + ' OF 4', 1.4); else { C.woke = true; SFX.reward && SFX.reward(1); for (let k = 0; k < 5; k++) sfx(110 * (1 + k * 0.5), 2.4, 'triangle', 0.05, 112 * (1 + k * 0.5)); G.shake = Math.max(G.shake, 0.5); banner('GOOD MORNING', 'Four thousand, one hundred and six of them, all at once.', 5); if (host()) say(SAID.awake, 1.6); } },
  caught(){ sfx(700, 0.5, 'square', 0.08, 350); banner('IT SAW YOU', 'Good morning. Please do not move.', 2.4); if (host()) say(SAID.seen); },
  horn(){ event('stormhorn', V3(HORN_AT.x, 8, HORN_AT.z)); G.shake = Math.max(G.shake, 0.3); banner('THE STORM HORN', 'There is no storm. They go anyway: nobody has ever blown it for nothing.', 4); },
  ranks(){ banner('THEY CAME OUTSIDE', 'Two lines of them, all the way down the road, telling people to mind the step.', 5); },
  pilot({ i, n }){ const L = C.L, q = TORCH.pilots[i]; if (L && !L.lit.includes(i)) L.lit.push(i); sfx(70, 1.6, 'sawtooth', 0.1, 130); SFX.heavy(); burst(V3(q.x, 153.6, q.z), 0x8ad8ff, 26, 6, 6, 0.9); if (L && n < L.need.length) banner('', 'ENGINE ' + n + ' OF ' + L.need.length, 1.6); },
  burn({ full }){ C.talk = []; const L = C.L ||= { need: [], lit: [], wave: 0, waveT: 0 }; Object.assign(L, { mode: 'burn', t: 0, beat: 0, full }); hop(); if (host()) emptyCrews(); },
  home(){ if (C.L) C.L.mode = 'done'; letGo(); C.lit = true; STAGE.up = true; if (host()) emptyCrews(); moveFolk(); if (C.win) C.win.visible = true; },
};
on('yjw', (m) => { if (net.role === 'guest' && C.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('yjf', (m) => { if (net.role === 'host' && C.on && Object.hasOwn(DO, m.k)) DO[m.k](m.from, m); });
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; const S = C.sled, L = C.L; C.sent = S && S.mode === 'go' ? 0.1 : 1;
  send({ t: 'yj', lit: C.lit, woke: C.woke, up: STAGE.up, b: C.bombs.map(b => [b.s, b.slot, r2(b.left)]), d: C.desks.map(v => v ? 1 : 0), s: S ? [S.mode, S.slot, r2(S.x), r2(S.y), r2(S.z), r2(S.yaw), r2(S.v), S.drums, S.leg] : null, l: L ? [L.mode, r2(L.t), L.need, L.lit, L.full] : null });
}
on('yj', (d) => {
  if (net.role !== 'guest' || !C.on) return; if (d.b.length === C.bombs.length) d.b.forEach(([s, slot, left], i) => Object.assign(C.bombs[i], { s, slot, left })); d.d.forEach((v, i) => { if (i < C.desks.length) C.desks[i] = !!v; }); C.woke = d.woke; STAGE.up = d.up;
  if (d.s){ const S = C.sled ||= newSled(d.s[7]); const [mode, slot, x, y, z, yaw, v, drums, leg] = d.s; S.mode = mode; S.drums = drums; if (slot !== mySlot() || S.slot !== slot) Object.assign(S, { slot, x, y, z, yaw, v, leg }); } else C.sled = null;
  if (d.l && C.L){ Object.assign(C.L, { need: d.l[2], lit: d.l[3], full: d.l[4] }); if (d.l[0] === 'burn' && C.L.mode !== 'burn'){ HEAR.burn({ full: d.l[4] }); C.L.t = d.l[1]; } else if (d.l[0] !== C.L.mode && d.l[0] !== 'done'){ C.L.mode = d.l[0]; C.L.t = d.l[1]; } }
  if (d.lit !== C.lit){ if (d.lit) HEAR.home(); else { C.lit = false; if (C.win) C.win.visible = false; moveFolk(); } }   // (she is as the host has her)
});

export function startTorch(onNow){
  for (const l of [C.red, C.light]) if (l) releasePoolLight(l); STAGE.up = STAGE.was = false; shared.seatView = null; wide(false);
  Object.assign(C, { on: onNow, t: 0, root: null, step: null, lit: onNow && finished('light'), woke: onNow && finished('wake'), sent: 0, talk: [], bombs: [], fly: [], sled: null, desks: [], seenT: 0, calm: 0, L: null, over: null, boxes: null, eyes: null, tables: null, rank: null, red: null, light: null, fire: null, win: null, sledge: null, at: null, W: null, glare: 0, told: 0 }); if (!onNow) return;
  STAGE.up = C.lit; C.root = new THREE.Group(); C.root.name = 'jakku-torch'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); C.root.add(hornMesh()); C.burn = burners(); C.root.add(C.burn.g); C.fire = fire(C.root); C.win = windows(); C.win.visible = C.lit; C.root.add(C.win); C.sledge = makeSled(C.root); if (finished('sail')) C.sled = { ...newSled(4), mode: 'in', x: SLED.end[0], z: SLED.end[1], y: landY(...SLED.end), yaw: 1.2 };
}
/* once a frame (game/jakku.js) */
export function updateTorch(dt){
  if (!C.on) return; C.t += dt; drawBombs(dt); flying(dt); eyes(dt); march(dt); burning(dt); if (C.sled) C.sledge.draw(C.sled, dt, kind() === 'sail', !finished('sail') || !C.lit); else C.sledge.hide(); tell(dt);
  for (let i = C.talk.length - 1; i >= 0; i--) if ((C.talk[i].t -= dt) <= 0) say(C.talk.splice(i, 1)[0].l);
  if (C.over && host()){ const L = C.over; L.t += dt; for (; L.n < L.L.length && L.t >= L.L[L.n][0]; L.n++) say(L.L[L.n].slice(1)); if (L.t > 44){ C.over = null; all('word', { a: NOTICE[0], b: NOTICE[1], s: 7 }); } }
}
export { AFTER };
