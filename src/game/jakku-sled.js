// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SLED (data/jakku-quests.js SLED): four drums of fuel, two runners and a sail, and it goes when the storm does. The wind is out of the west: the
// more of it you have behind you, the faster you go; over the top of a dune you are in the air; off the marked way the sand is soft; and what you run
// into costs you a drum. Whoever raised the sail steers, on their own screen, and tells the host where it is. Anybody else may stand on it.

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { V3, clamp, rand, wrapAngle } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { startRide, endRide } from '../player/ride.js';
import { padMove } from '../engine/gamepad.js';
import { allies } from '../allies/squad.js';
import { puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { going } from '../audio/events.js';
import { segBlockedTall } from '../world/collision.js';
import { poles, sledMesh } from '../world/zones/jakku-torch.js';
import { BREATH, CLOCK, breathAt, landY } from '../data/zone-jakku.js';
import { SLED } from '../data/jakku-quests.js';

const PI = Math.PI, SEATS = [[0, -2.05], [-0.75, 1.9], [0.75, 1.9], [0, 0.4]], T = {};
/* the sled as it is: `slot` whose hands it is in (null nobody's), `mode` 'wait' (standing with the sail furled), 'go', or 'in' (it got there) */
export const newSled = (drums = 0) => ({ mode: 'wait', slot: null, x: SLED.at[0], y: landY(...SLED.at), z: SLED.at[1], yaw: SLED.yaw, v: 0, vy: 0, up: 0, air: false, drums, bump: 0, leg: 1, wire: 0, t: 0 });
const distSeg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const offLane = (x, z) => Math.min(...SLED.lane.slice(1).map((p, i) => distSeg(x, z, SLED.lane[i], p)));
/* how hard it blows where the sled is: the front of it gets there before it gets to the middle */
const wind = (S) => { const B = breathAt(CLOCK.t, T); return B.wall == null ? B.k : Math.max(B.k, clamp((B.wall - S.x) / 60, 0, 1)); };
const steer = () => player.still || G.mode !== 'play' || G.paused ? 0 : padMove.on ? clamp(-padMove.x, -1, 1) : (keys['a'] ? 1 : 0) - (keys['d'] ? 1 : 0);

/* bring the storm: the clock goes to a little before it gets here, in the round that leaves the sand lying as it lies now (the host's to do) */
export function bringStorm(){
  const { u } = breathAt(CLOCK.t, T), want = BREATH.hit - SLED.lead; if (u >= want && u < BREATH.end - 14) return false;
  CLOCK.t += want - u + (u >= BREATH.move[0] ? BREATH.every : 0); return true;
}
/* ...and it does not blow over while somebody is on their way (the host's clock) */
export function holdStorm(S, dt){ if (S && S.mode === 'go' && S.slot != null && breathAt(CLOCK.t, T).u > BREATH.end - 7 && T.u < BREATH.end) CLOCK.t -= dt; }

/* one frame of it, on the screen of whoever steers (or the host's, with nobody at it). hit(): it ran into something */
export function drive(S, dt, mine, hit){
  S.t += dt; const k = wind(S), s = mine && S.bump <= 0 ? steer() : 0, held = S.slot != null, along = Math.max(0.14, Math.sin(S.yaw)), soft = offLane(S.x, S.z) > SLED.half + 1.5; S.soft = soft; S.bump = Math.max(0, S.bump - dt);
  const want = held ? (SLED.push + SLED.v * k * along) * (soft ? 0.5 : 1) : 0; if (!S.air) S.v += clamp(want - S.v, -(held ? 9 : 5) * dt, 6 * dt);
  S.turn = (S.turn || 0) + (s * SLED.turn * (0.4 + 0.6 * clamp(Math.abs(S.v) / 8, 0, 1)) - (S.turn || 0)) * (1 - Math.exp(-7 * dt)); S.yaw = wrapAngle(S.yaw + (S.turn + (held ? Math.sin(S.t * 1.7) * 0.2 * k : 0)) * dt * (S.air ? 0.4 : 1));
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), x = clamp(S.x + fx * S.v * dt, -350, 350), z = clamp(S.z + fz * S.v * dt, -350, 350);
  // into something: off along whichever side of it is open, and back the way you came if neither is
  const wall = (yaw, d) => { const sx = Math.sin(yaw), sz = Math.cos(yaw); return [-1.2, 0, 1.2].some(q => segBlockedTall(S.x + fz * q, S.z - fx * q, S.x + sx * d + fz * q, S.z + sz * d - fx * q, S.y + 1)); };
  if (S.v > 0.5 && wall(S.yaw, 3.2 + S.v * dt)){ if (S.bump <= 0 && S.v > 6.5) hit(); S.bump = SLED.bump; const side = [0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].find(q => !wall(S.yaw + q, 7)); S.turn = 0; if (side){ S.yaw = wrapAngle(S.yaw + side); S.v = Math.max(3.4, S.v * 0.45); } else S.v = -5; return; }
  S.x = x; S.z = z; const g = landY(x, z), was = S.y; S.vy -= 15 * dt; let y = S.y + S.vy * dt;
  if (y <= g || !S.air && y - g < 0.05){ if (S.air && S.vy < -5){ S.land = clamp(-S.vy / 14, 0.2, 1); } y = g; S.air = false; S.vy = dt > 0 ? clamp((g - was) / dt, -12, 12) : 0; } else S.air = y - g > 0.25; S.y = y;
  if (S.leg < SLED.lane.length - 1 && Math.hypot(SLED.lane[S.leg][0] - x, SLED.lane[S.leg][1] - z) < SLED.half + 3) S.leg++;
  while (S.leg < SLED.lane.length - 1){ const [a, b] = SLED.lane[S.leg], [c, d] = SLED.lane[S.leg - 1]; if ((x - a) * (a - c) + (z - b) * (b - d) > 0) S.leg++; else break; }   // (past it is past it)
}
export const arrived = (S) => Math.hypot(S.x - SLED.end[0], S.z - SLED.end[1]) < SLED.r;

/* ---------------- on it ---------------- */
const seat = (S, i, out) => { const [a, b] = SEATS[i] || SEATS[3], s = Math.sin(S.yaw), c = Math.cos(S.yaw); return out.set(S.x + c * a + s * b, S.y + 0.67 + (b > 1 ? 0.1 : 0), S.z - s * a + c * b); };
const _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const showSquad = (up) => { for (const a of allies) if (a.group && !a.net) a.group.visible = up; };
/* the hero on this screen gets on. get() → the sled as it is now; left(): they got off by themselves */
export function boardSled(get, i, left){
  if (player.ride && player.ride.kind === 'helm') return; let vt = 0;
  startRide({ kind: 'helm', still: true, keep: true, safe: true, jump(){ endRide('jump'); return true; }, dodge: () => {}, step(r, dt, pp){ const S = get(); if (!S || S.mode === 'in') return true; seat(S, i, pp); r.ground = pp.y; player.faceYaw = S.yaw; return false; },
    off(r, why){ shared.seatView = null; showSquad(true); const S = get(), p = playerPos(); if (S){ p.set(S.x + Math.cos(S.yaw) * 2.4, 0, S.z - Math.sin(S.yaw) * 2.4); p.y = landY(p.x, p.z) + 0.05; G.yaw = S.yaw + PI; for (const a of allies) if (a.group && !a.net) a.group.position.set(p.x + rand(-3, 3), landY(p.x, p.z + 3), p.z + 3); } player.vy = 0; player.grounded = true; if (why === 'jump') left(); } });
  showSquad(false); G.yaw = get().yaw;
  /* THE LENS: low and behind, further back the faster it goes, with the wall of the storm over your shoulder while it is still coming */
  shared.seatView = (cam, pp, dt) => {
    const S = get(); if (!S || S.mode === 'in') return false; vt += dt; const B = breathAt(CLOCK.t, T), look = B.wall != null && S.x - B.wall > 34 && vt > 1.5 && vt < 7, k = clamp(S.v / 18, 0, 1), a = look ? S.yaw + 2.6 : S.yaw, d = look ? 8 : 8.4 + 2.6 * k, sx = Math.sin(a), sz = Math.cos(a);
    const o = look ? 0 : 2.7; _a.set(S.x - sx * d - sz * o, S.y + (look ? 2 : 4.8 - 0.9 * k), S.z - sz * d + sx * o); _a.y = Math.max(_a.y, landY(_a.x, _a.z) + 1.4); _b.set(S.x + sx * (look ? 0 : 9), S.y + (look ? 7 : 1.9), S.z + sz * (look ? 0 : 9)); _m.lookAt(_a, _b, UP); _q.setFromRotationMatrix(_m); const e = 1 - Math.exp(-(look ? 5 : 6) * dt), f = vt < 0.1 ? 0.3 : e;
    _c.copy(cam.userData.sled && vt > dt ? cam.userData.sled.p : cam.position).lerp(_a, f); const q0 = cam.userData.sled && vt > dt ? cam.userData.sled.q : cam.quaternion.clone(); q0.slerp(_q, f); cam.position.copy(_c); cam.quaternion.copy(q0); cam.userData.sled = { p: _c.clone(), q: q0 }; if (S.mode === 'go') G.yaw = S.yaw; return true; };
}

/* ---------------- what you see of it ---------------- */
export function makeSled(root){
  const m = sledMesh(), flags = poles(); let furl = 0, pitch = 0, dust = 0; root.add(m.g, flags); m.g.visible = false;
  return { hide(){ m.g.visible = flags.visible = false; }, draw(S, dt, poled, loaded){
    const me = playerPos(), near = Math.hypot(S.x - me.x, S.z - me.z) < 240; m.g.visible = near; flags.visible = poled; if (!near) return; const k = S.mode === 'in' ? 0 : wind(S), on = S.mode === 'go' && S.slot != null; furl += ((on ? 1 : 0) - furl) * Math.min(1, dt * 3); m.g.position.set(S.x, S.y, S.z);
    const f = 2.4, a = landY(S.x + Math.sin(S.yaw) * f, S.z + Math.cos(S.yaw) * f), b = landY(S.x - Math.sin(S.yaw) * f, S.z - Math.cos(S.yaw) * f), want = S.air ? clamp(-S.vy * 0.05, -0.4, 0.4) : Math.atan2(b - a, f * 2); pitch += (want - pitch) * Math.min(1, dt * 9); m.g.rotation.set(pitch, S.yaw, clamp(-(S.turn || 0) * 0.14, -0.3, 0.3), 'YXZ');
    m.drums.forEach((d, i) => { d.visible = loaded && i < S.drums; }); m.set(furl, 0.25 + 0.75 * k, S.t + CLOCK.t); if (on) going('front', V3(S.x, S.y, S.z), clamp(Math.abs(S.v) / 24, 0, 0.8), 0.5);
    if (Math.abs(S.v) > 4 && !S.air && (dust -= dt) < 0){ dust = 0.045; for (const s of [-1, 1]) puff(V3(S.x - Math.sin(S.yaw) * 2.6 + Math.cos(S.yaw) * s * 1.25, S.y + 0.2, S.z - Math.cos(S.yaw) * 2.6 - Math.sin(S.yaw) * s * 1.25), 0xd8b080, 0.7 + S.v * 0.05, 0.8, V3(-Math.sin(S.yaw) * 2 + Math.cos(S.yaw) * s * 3, 1.6, -Math.cos(S.yaw) * 2 - Math.sin(S.yaw) * s * 3), { drag: 1.6, grow0: 0.4 }); }
    if (S.land){ SFX.land(S.land); sfx(90, 0.3, 'triangle', 0.08, 40); G.shake = Math.max(G.shake, S.land * 0.7); for (let i = 0; i < 6; i++) puff(V3(S.x + rand(-1.5, 1.5), S.y + 0.2, S.z + rand(-1.5, 1.5)), 0xd8b080, 1.6, 0.9, V3(rand(-4, 4), 2, rand(-4, 4)), { drag: 2, grow0: 0.4 }); S.land = 0; }
  } };
}
