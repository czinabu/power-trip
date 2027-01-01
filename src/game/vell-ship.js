// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAKING THE GALLOWS (data/vell-quests.js): what is only done on Vell.
//
//   · THE CHAINS (the `slip` step): she lifts and they go tight, she drops and they lie slack; a pin only comes out in the slack.
//   · THE LAMP BUOYS (the `lamps` step): sail up to one and it is on your rope; it goes where you go, and stays by the gap when you bring it there.
//   · THE GLASS (the `hush` step): keep turning the storm back, so that the great wave comes and no horn goes. The cutters are all out there.
//   · THE WHEEL (the `voyage` step): she leaves her moorings with everybody in her. Whoever took the wheel steers; the rest of the party are aboard.
//     Between the wall and the rocks, round to the gap, and then the great wave is called up behind her and carries her over the bar.
//   · AFTERWARDS she lies in the Crown (world/zones/vell-sets.js berthShip), the light is lit, and the boats are out.
//
// CO-OP: the host keeps all of it and says how it stands (`vs`, a few times a second, ten while she sails); what happens once goes out as `vsw`,
// and what a guest does comes to the host as `vsf`. Where the ship is, is the host's: a guest who has freed her finds her as the host has her.

import * as THREE from 'three';
import { G, shared, enemies, player, keys } from '../state.js';
import { V3, clamp, rand, wrapAngle } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players } from '../player/players.js';
import { startRide, endRide } from '../player/ride.js';
import { padMove } from '../engine/gamepad.js';
import { carryView } from '../engine/camera.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { allies } from '../allies/squad.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { bark } from '../fx/barks.js';
import { puff } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { makeBike } from '../speeder/bikes.js';
import { bringFree, freeOn } from '../speeder/free.js';
import { D } from '../speeder/state.js';
import { layWake } from '../fx/wake.js';
import { halos } from '../world/zones/thane-sets.js';
import { berthShip, chainsShow, poseShip, shipGroup, shipMatrix } from '../world/zones/vell-sets.js';
import { AFTER, BUOYS, HUSH, LOST, NOTICE, ORDERS, SLIP, TULL, VELL_QUESTS, VOYAGE, pullAt } from '../data/vell-quests.js';
import { CLOCK, FOLK, HARBOUR, LIGHT, SEA, SHELTER, SHIP, STACKS, TEETH, TOLL, callToll, dryY, isSea, leeAt, seaY, tollAt, tollLine, tollPhase, tollZ } from '../data/zone-vell.js';
import { EXTRAS, STEPS, questStep } from './zone-quests.js';
import { fewerBeats, raiseIt, watchHot } from './kheldar-watch.js';
import { HORN } from './vell-tide.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'vell', PI = Math.PI, HELM = [...SHIP.helm], HELMY = 26, FOAM = 0xe2eaea, CROWD = 60, FINE = [0.034, 0.028];
const C = { on: false, t: 0, root: null, step: null, pins: [0, 0], buoys: [], hush: null, V: null, out: false, lost: null, cutters: [], sent: 0, folk: null };
const host = () => net.role !== 'guest' || !connected(), mySlot = () => net.status === 'connected' ? net.slot : 0;
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, r2 = (n) => Math.round(n * 100) / 100, mix = (a, b, k) => a + (b - a) * k;
const heroAt = (slot) => { for (const P of players) if ((P.local ? mySlot() : P.slot) === slot) return P.pos; return null; };
const party = () => players.filter(P => P.local || P.here).map(P => ({ slot: P.local ? mySlot() : P.slot, p: P.pos }));
const say = (who, line) => comms({ who, say: line }, { now: true, talk: true });   // (the host's comms go to every screen: game/story.js)
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'vsw', k }); }
const act = (k, o = {}) => { const s = mySlot(); if (host()) DO[k](s, o); else send({ ...o, t: 'vsf', k }); };
export const takeWheel = () => act('wheel');   // (tests)
/* she has gone from the wall, for good: the host's to say */
export const sheIsHome = () => C.on && HARBOUR.at === 'home';
export const shipNow = () => ({ at: HARBOUR.at, pins: C.pins.slice(), pull: pullAt(CLOCK.t), buoys: C.buoys.map(b => ({ x: b.x, z: b.z, slot: b.slot, home: b.home })), hush: C.hush && { ...C.hush }, V: C.V && { ...C.V }, crowd: C.used || 0, cutters: C.cutters.length });   // (tests)
/* a place on her, as she lies: [x, z] at anchor, and how high → where that is now */
const _v = new THREE.Vector3(); const aboard = (x, y, z) => { const S = shipGroup(); _v.set(x, y, z); return S ? _v.applyMatrix4(S.matrix) : _v; };

/* ---------------- the chains ---------------- */
STEPS.slip = {
  begin(s){ C.step = s; C.pins = [0, 0]; C.clang = 0; }, end(){ C.step = null; },
  step: () => C.pins.every(n => n >= SLIP.pins), guest(){},
  words(s){ const k = pullAt(CLOCK.t); return (k < SLIP.slack ? 'SLACK. NOW' : 'TIGHT. WAIT FOR HER TO DROP') + ' · ' + (C.pins[0] + C.pins[1]) + ' / ' + SLIP.pins * 2 + ' PINS'; },
  marks: () => SLIP.at.flatMap(([x, z], i) => C.pins[i] < SLIP.pins ? [{ x, z, kind: 'obj' }] : []),
};
function chainSong(dt){   // (they groan as they come tight, and they rattle down)
  const near = Math.hypot(playerPos().x, playerPos().z + 100) < 70; if (HARBOUR.at !== 'anchor' || !near){ C.pull = null; return; } const k = pullAt(CLOCK.t), slack = k < SLIP.slack;
  if (C.pull != null && slack !== C.pull){ if (slack){ for (let i = 0; i < 4; i++) sfx(170 - i * 22, 0.09, 'square', 0.03, 60); } else sfx(74, 1.1, 'sawtooth', 0.035, 132); } C.pull = slack;
}

/* ---------------- the lamp buoys ---------------- */
const layBuoys = () => { const done = finished('lamps') || sheIsHome(); C.buoys = BUOYS.from.map((p, i) => { const [x, z] = done ? BUOYS.to[i] : p; return { x, z, slot: null, home: done ? i : null, G: null }; }); };
const freeSpot = (b) => BUOYS.to.map((p, i) => ({ p, i, d: Math.hypot(p[0] - b.x, p[1] - b.z) })).filter(q => !C.buoys.some(o => o.home === q.i)).sort((a, b) => a.d - b.d)[0];
STEPS.lamps = {
  begin(s){ C.step = s; if (!sheIsHome()) C.buoys.forEach((b, i) => { [b.x, b.z] = BUOYS.from[i]; b.slot = b.home = null; }); C.sent = 0; }, end(){ C.step = null; for (const b of C.buoys) b.slot = null; },
  step(){
    for (const b of C.buoys){ if (b.home != null) continue; const at = b.slot != null && heroAt(b.slot);
      if (b.slot != null && (!at || !isSea(at.x, at.z) || Math.hypot(at.x - b.x, at.z - b.z) > 24)){ b.slot = null; C.sent = 0; }
      if (b.slot == null){ const H = party().find(h => isSea(h.p.x, h.p.z) && Math.hypot(h.p.x - b.x, h.p.z - b.z) < BUOYS.hook && !C.buoys.some(o => o.slot === h.slot)); if (H){ b.slot = H.slot; C.sent = 0; all('hook', { x: b.x, z: b.z }); } continue; }
      const q = freeSpot(b); if (q && q.d < BUOYS.drop){ b.home = q.i; b.slot = null; C.sent = 0; all('laid', { i: q.i, n: C.buoys.filter(o => o.home != null).length }); } }
    return C.buoys.every(b => b.home != null); },
  guest(){},
  words(s){ const mine = C.buoys.some(b => b.slot === mySlot()), n = C.buoys.filter(b => b.home != null).length; return (mine ? 'TOW IT TO THE GAP IN THE CLIFFS' : 'SAIL CLOSE TO A LAMP BUOY, TO GET A ROPE ON IT') + ' · ' + n + ' / ' + C.buoys.length; },
  marks(){ const mine = C.buoys.find(b => b.slot === mySlot()); if (mine) return BUOYS.to.flatMap((p, i) => C.buoys.some(b => b.home === i) ? [] : [{ x: p[0], z: p[1], kind: 'obj' }]); return C.buoys.filter(b => b.home == null && b.slot == null).map(b => ({ x: b.x, z: b.z, kind: 'obj' })); },
};
function tow(dt){
  let mine = false; for (const b of C.buoys){
    if (b.slot != null){ const p = heroAt(b.slot); if (p){ const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > BUOYS.rope){ b.x = p.x + dx / d * BUOYS.rope; b.z = p.z + dz / d * BUOYS.rope; } b.yaw = Math.atan2(-dx, -dz); } mine ||= b.slot === mySlot(); }
    else if (b.home != null){ const [x, z] = BUOYS.to[b.home], k = 1 - Math.exp(-dt); b.x += (x - b.x) * k; b.z += (z - b.z) * k; }
  }
  if (D.free) D.free.drag = mine ? BUOYS.drag : 1;
}

/* ---------------- the storm glass ---------------- */
STEPS.hush = {
  begin(s){ C.step = s; C.hush = { slot: null, p: 0, t: 0, go: null }; C.sent = 0; }, end(){ C.step = null; C.hush = null; HORN.held = false; },
  step(dt){
    const H = C.hush; if (H.go != null){ H.go += dt; return tollZ() > HUSH.at[1] + HUSH.watch * TOLL.v - 40 || H.go > 40; }
    if (H.slot != null){ const p = heroAt(H.slot); if (!p || Math.hypot(p.x - HUSH.at[0], p.z - HUSH.at[1]) > HUSH.leave || Math.abs(p.y - HUSH.y) > 2 || watchHot()){ H.slot = null; C.sent = 0; } }
    if (H.slot != null){ H.t += dt; H.p = Math.max(0, H.p - dt / HUSH.back); } else if (H.t > 0) H.p += dt / HUSH.creep;
    if (H.p >= 1){ H.p = 0; H.t = 0; C.sent = 0; all('horn'); }
    if (H.t >= HUSH.hold){ H.go = 0; H.slot = null; C.sent = 0; callToll(HUSH.at[1] - HUSH.away); all('comes', { z: r2(tollZ()) }); }
    return false; },
  guest(dt){ const H = C.hush; if (!H) return; if (H.go != null) H.go += dt; else if (H.slot != null){ H.t += dt; H.p = Math.max(0, H.p - dt / HUSH.back); } else if (H.t > 0) H.p = Math.min(0.99, H.p + dt / HUSH.creep); },
  words(s){ const H = C.hush; if (!H) return s.task; if (H.go != null) return 'LOOK SOUTH, OVER THE RAIL'; if (H.slot == null) return H.t > 0 ? 'IT IS CREEPING DOWN. TAKE HOLD AGAIN' : s.task; return 'HOLD HIM BACK · ' + Math.max(0, Math.ceil(HUSH.hold - H.t)) + ' S'; },
  marks: () => C.hush && C.hush.slot == null && C.hush.go == null ? [{ x: HUSH.at[0], z: HUSH.at[1], kind: 'obj' }] : [],
};
/* the four of them out there, and what he does to them */
function layCutters(list, chase){ dropCutters(); C.cutters = list.map(([x, z], i) => { const B = makeBike('cutter', { quiet: true }); B.g.name = 'vell-cutter'; C.root.add(B.g); return { B, x, z, yaw: chase ? PI : 0.4 + i * 1.7, roll: 0, over: false, chase, i, fire: 1 + i * 0.5 }; }); }
function dropCutters(){ for (const c of C.cutters) c.B.drop(); C.cutters = []; }
function cutters(dt){
  if (!C.cutters.length) return; const zt = tollZ(), V = C.V;
  for (const c of C.cutters){
    const h = tollAt(c.x, c.z, zt) * (1 - SHELTER * leeAt(c.x, c.z)), past = c.z - zt - tollLine(c.x);
    if (!c.over && h > 11 && past > -4){ c.over = true; c.at = C.t; const y = seaY(c.x, c.z), at = V3(c.x, y + 1, c.z); burst(at, FOAM, 26, 9, 7, 1.4); for (let i = 0; i < 5; i++) puff(V3(c.x + rand(-3, 3), y + 1, c.z + rand(-3, 3)), FOAM, 3.4, 1.4, V3(rand(-3, 3), 7 + rand(0, 5), rand(-1, 4)), { grav: 12, shade: 0.14, op: 0.75 }); SFX.boom(at, 0.5); }
    if (c.over){ c.roll += (PI * (c.i % 2 ? 1 : -1) - c.roll) * (1 - Math.exp(-dt * 1.7)); if (h > 5) c.z += 9 * dt; }
    else if (c.chase && V){   // (either side of her, and never quite getting there)
      const s = c.i % 2 ? 1 : -1, fx = Math.sin(V.yaw), fz = Math.cos(V.yaw), a = 24 - c.i * 26, b = s * (44 + c.i * 7 + Math.sin(C.t * 0.5 + c.i) * 8), tx = V.x + fx * a + fz * b, tz = V.z + fz * a - fx * b, dx = tx - c.x, dz = tz - c.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l * 0.7, 24) * dt, nx = c.x + dx / l * v, nz = c.z + dz / l * v; if (dryY(nx, nz) < 0){ c.x = nx; c.z = nz; } c.v = v / Math.max(dt, 1e-3); c.yaw += wrapAngle((l > 8 ? Math.atan2(dx, dz) : V.yaw) - c.yaw) * Math.min(1, dt * 2.4); if (c.v > 4) layWake('cut' + c.i, c.x, c.z, c.yaw, c.v, 1.3);
      if ((c.fire -= dt) <= 0 && (V.mode === 'sail' || V.mode === 'wait')){ c.fire = 1.3 + Math.random() * 1.6; shot(c); }
    } else if (!c.chase){ c.yaw += 0.12 * dt; c.x += Math.sin(c.yaw) * 5 * dt; c.z += Math.cos(c.yaw) * 5 * dt; }
    const y = seaY(c.x, c.z), nx = Math.sin(c.yaw) * 2.4, nz = Math.cos(c.yaw) * 2.4; c.B.g.position.set(c.x, y - (c.over ? 0.3 : 0), c.z); c.B.g.rotation.set(Math.atan2(seaY(c.x - nx, c.z - nz) - seaY(c.x + nx, c.z + nz), 4.8), c.yaw, c.roll); c.B.step(C.t, c.over ? 0 : 0.6);
  }
}
const BOLT = { l: [], m: null };
function shot(c){
  BOLT.m ||= new THREE.MeshBasicMaterial({ color: 0xff5a3a, toneMapped: false }); const g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.4), BOLT.m), to = aboard(rand(-9, 9), rand(18, 29), rand(-60, 10)).clone(), from = V3(c.x, seaY(c.x, c.z) + 1.4, c.z); g.position.copy(from); g.lookAt(to); C.root.add(g); const far = from.distanceTo(to); BOLT.l.push({ g, d: to.sub(from).normalize(), t: far / 90 });
  const me = playerPos(); sfx(620, 0.1, 'square', 0.03 * clamp(1 - Math.hypot(me.x - c.x, me.z - c.z) / 130, 0.1, 1), 180);
}
function bolts(dt){ for (let i = BOLT.l.length - 1; i >= 0; i--){ const b = BOLT.l[i]; b.g.position.addScaledVector(b.d, 90 * dt); if ((b.t -= dt) > 0) continue; burst(b.g.position, 0xffb070, 8, 5, 3, 0.6); b.g.removeFromParent(); b.g.geometry.dispose(); BOLT.l.splice(i, 1); } }

/* ---------------- the wheel ---------------- */
const LANE = VOYAGE.lane, inRock = (x, z) => dryY(x, z) > 0 || [...TEETH, ...STACKS].some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + 1) ** 2);
/* what of her is on something, there: 0 nothing, more than 0 her bow half, less than 0 her stern (and the edge of the map counts as rock) */
const OUT = { x: 0, z: 0 };   // (…and which way is off it)
const touches = (x, z, yaw) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); let n = 0; OUT.x = OUT.z = 0; for (const [a, b] of VOYAGE.hull){ const px = x + fx * b + fz * a, pz = z + fz * b - fx * a; if (inRock(px, pz) || Math.max(Math.abs(px), Math.abs(pz)) > 475){ n += b + 0.5; const l = Math.hypot(x - px, z - pz) || 1; OUT.x += (x - px) / l; OUT.z += (z - pz) / l; } } return n; };
STEPS.voyage = {
  begin(s){ C.step = s; }, end(){ C.step = null; if (C.V && C.V.mode !== 'done') putBack(); },
  step(dt){
    const V = C.V; if (!V) return HARBOUR.at === 'home'; V.t += dt; V.mt += dt;
    if (heroAt(V.slot) == null) V.slot = mySlot();
    if (V.slot === mySlot()) [V.s, V.f] = hands();
    if (V.mode === 'strain'){ if (V.mt > VOYAGE.strain){ all('part'); mode('sail'); say(TULL, ORDERS.start[0]); } return false; }
    if (V.mode === 'in'){ if (V.mt > VOYAGE.in){ mode('done'); all('home'); C.lost = { t: 0, n: 0 }; } return false; }
    helm(V, dt); if ((V.wire = (V.wire || 0) - dt) < 0) V.wire = 0.1;
    if (V.mode === 'sail'){
      const g = VOYAGE.gates[V.gate]; if (g && Math.hypot(g[0] - V.x, g[1] - V.z) < 48){ say(TULL, ORDERS.gate[V.gate]); V.gate++; if (V.gate === 1) V.word = 9; }
      if (V.word > 0 && (V.word -= dt) <= 0) say(TULL, finished('lamps') ? ORDERS.lights : ORDERS.dark);
      if (V.x > LANE.x0 && V.x < LANE.x1 && V.z > LANE.z0 && V.z < LANE.z1 && Math.cos(V.yaw) > LANE.true && V.v > 3){ mode('wait'); callToll(V.z - VOYAGE.behind - tollLine(V.x)); all('behind', { z: r2(tollZ()) }); say(TULL, ORDERS.wait); }
    } else if (V.mode === 'wait' && V.z - tollZ() - tollLine(V.x) < VOYAGE.lift){ mode('ride'); all('up'); say(TULL, ORDERS.ride); }
    if (V.mode === 'ride' && V.v < 0.35 && V.z > VOYAGE.end[1] - 3){ mode('in'); say(TULL, ORDERS.in); }
    return false; },
  guest(dt){ const V = C.V; if (!V) return; V.t += dt; V.mt += dt; if (V.mode === 'done' || V.mode === 'strain' || V.mode === 'in') return; V.yaw = wrapAngle(V.yaw + V.turn * dt); V.x += Math.sin(V.yaw) * V.v * dt; V.z += Math.cos(V.yaw) * V.v * dt; if (V.slot === mySlot() && (V.wire = (V.wire || 0) - dt) < 0){ V.wire = 0.1; const [s, f] = hands(); send({ t: 'vsf', k: 'steer', s: r2(s), f: r2(f) }); } },
  words(s){ const V = C.V; if (!V) return s.task; return { strain: 'HOLD ON', sail: V.slot === mySlot() ? (V.gate < 2 ? 'STEER HER BETWEEN THE WALL AND THE ROCKS' : 'BRING HER BOW ROUND TO THE GAP IN THE CLIFFS') : 'WATCH THE ROCKS', wait: 'KEEP HER STRAIGHT. HE IS BEHIND YOU', ride: 'OVER THE BAR', in: 'STILL WATER', done: 'STILL WATER' }[V.mode]; },
  marks(){ const V = C.V; if (!V){ const p = aboard(HELM[0], HELMY, HELM[1]); return [{ x: p.x, z: p.z, kind: 'obj' }]; } if (V.mode !== 'sail' && V.mode !== 'wait') return []; const g = VOYAGE.gates[V.gate] || [240, 96]; return [{ x: g[0], z: g[1], kind: 'obj' }]; },
};
const mode = (m) => { C.V.mode = m; C.V.mt = 0; C.sent = 0; };
const hands = () => player.still || G.mode !== 'play' || G.paused ? [0, 0] : padMove.on ? [clamp(-padMove.x, -1, 1), clamp(padMove.y, -1, 1)] : [(keys['a'] ? 1 : 0) - (keys['d'] ? 1 : 0), (keys['w'] ? 1 : 0) - (keys['s'] ? 1 : 0)];
function helm(V, dt){
  const ride = V.mode === 'ride', pull = V.mode === 'wait' || ride, [ex, ez] = VOYAGE.end; let s = V.s, want = V.f > 0.1 ? VOYAGE.v : V.f < -0.1 ? VOYAGE.back : VOYAGE.idle, push = VOYAGE.push; const off = !ride && (V.off = Math.max(0, (V.off || 0) - dt)) > 0; if (off){ want = V.away * VOYAGE.off; push = 3; }   // (they have touched something: she is brought off it, whatever the wheel says, and swings where it says)
  if (pull && !off){ s = clamp(wrapAngle(Math.atan2(ex - V.x, 70) - V.yaw) * (ride ? 3.4 : 2), -1, 1); want = VOYAGE.v; }   // (Tull has a hand on it too)
  if (ride){ const left = Math.max(0, ez - V.z); want = Math.min(VOYAGE.surf, Math.sqrt(2 * VOYAGE.spin * left) + 0.05); push = V.v > want ? 9 : 7; }
  V.v += clamp(want - V.v, -push * dt, push * dt); V.turn += (s * VOYAGE.turn * (ride ? 1.8 : 1) * (off ? 0.8 : clamp(Math.abs(V.v) / 7, 0.12, 1) * (V.v < -0.5 ? -1 : 1)) - V.turn) * (1 - Math.exp(-VOYAGE.ease * (pull || off ? 3 : 1) * dt));
  const yaw = wrapAngle(V.yaw + V.turn * dt), x = V.x + Math.sin(yaw) * V.v * dt, z = V.z + Math.cos(yaw) * V.v * dt;
  if (ride){ V.x = x + (ex - x) * Math.min(1, dt * (V.z > 60 ? 1.2 : 0.2)); V.z = z; V.yaw = yaw; if (V.z > ez - 12) V.yaw += wrapAngle(-V.yaw) * Math.min(1, dt * 2); return; }
  const on = touches(x, z, yaw); if (!on){ V.x = x; V.z = z; V.yaw = yaw; return; }
  if (Math.abs(V.v) > 2.4 && !(C.t - V.hit < 3)){ V.hit = C.t; all('scrape', { n: V.hits }); say(TULL, ORDERS.scrape[V.hits % ORDERS.scrape.length]); V.hits++; }
  V.off = VOYAGE.back0; V.away = on > 0 ? -1 : 1; V.v = V.away * 1.4; const ax = V.x + Math.sin(V.yaw) * V.v * dt, az = V.z + Math.cos(V.yaw) * V.v * dt;
  if (!touches(ax, az, V.yaw)){ V.x = ax; V.z = az; } else if (!touches(V.x, V.z, yaw)) V.yaw = yaw; else { touches(V.x, V.z, V.yaw) || touches(ax, az, V.yaw); const l = Math.hypot(OUT.x, OUT.z); if (l > 0.2){ V.x += OUT.x / l * 3 * dt; V.z += OUT.z / l * 3 * dt; } else { V.x += (240 - V.x) / 400 * dt; V.z += dt; } }
}
/* how she sits in it, on every screen: she is too long to feel a small sea, and he picks all of her up */
function sit(V, dt){
  const fx = Math.sin(V.yaw), fz = Math.cos(V.yaw), h = (d) => { const x = V.x + fx * d, z = V.z + fz * d; return isSea(x, z) || true ? seaY(x, z) - SEA : 0; }, a = h(48), b = h(0), c = h(-48), k = 1 - Math.exp(-dt * (V.mode === 'ride' || V.mode === 'wait' ? 3 : 1.4)), calm = V.mode === 'in' ? 1 - smooth(V.mt / (VOYAGE.in - 2)) : 1;
  V.y += ((a + b * 2 + c) / 4 * calm - V.y) * k; V.pitch += (clamp(Math.atan2(a - c, 96) * 0.9, -0.2, 0.2) * calm - V.pitch) * k; V.roll += (clamp(V.turn * 0.32 + Math.sin(C.t * 0.7) * 0.012, -0.12, 0.12) * calm - V.roll) * k;
  if (V.mode === 'in'){ const q = Math.min(1, dt * 1.5), [x, z] = VOYAGE.end; V.x += (x - V.x) * q; V.z += (z - V.z) * q; V.yaw += wrapAngle(-V.yaw) * q; V.v = V.turn = 0; }
  poseShip(V.x, V.z, V.yaw, V.y, V.pitch, V.roll);
  // a hill of white at her bow, and all of it behind her
  const v = Math.abs(V.v); if (v > 2){ layWake('ship', V.x - fx * 40, V.z - fz * 40, V.yaw, v * 1.6, 9); if ((V.foam = (V.foam || 0) - dt * v) < 0){ V.foam = 1.1; for (const s of [-1, 1]){ const d = rand(40, 70), w = 17 * clamp((74 - d) / 30, 0.1, 1) + 1, x = V.x + fx * d + fz * w * s, z = V.z + fz * d - fx * w * s; puff(V3(x, seaY(x, z) + 0.5, z), FOAM, 3 + v * 0.16, 1.5, V3(fz * s * 4 + fx * 2, 2 + v * 0.2, -fx * s * 4 + fz * 2), { grav: 7, drag: 1.2, grow0: 0.4, shade: 0.12, op: 0.6 }); } } }
}
/* everybody at their place on her: this screen's hero, wherever they were */
function boardHero(){
  const V = C.V; if (!V || player.ride && player.ride.kind === 'helm') return; if (freeOn()) endRide('moved'); const [sx, sz] = VOYAGE.seats[mySlot() === V.slot ? 0 : mySlot() < V.slot ? mySlot() + 1 : mySlot()] || VOYAGE.seats[1]; let first = true, yaw = V.yaw;
  startRide({ kind: 'helm', still: true, keep: true, jump: () => true, dodge: () => {}, step(r, dt, pp){
    const V = C.V; if (!V) return true; const x = pp.x, y = pp.y, z = pp.z, p = aboard(sx, HELMY + 0.02, sz); pp.copy(p); if (!first) carryView(pp.x - x, pp.y - y, pp.z - z); if (first) G.yaw = V.yaw; else G.yaw += wrapAngle(V.yaw - yaw); first = false; yaw = V.yaw; r.ground = pp.y; player.faceYaw = V.yaw; return false; },
    off(r, why){ shared.seatView = null; const p = playerPos(); player.vy = 0; player.grounded = true; if (HARBOUR.at === 'home'){ const q = aboard(sx, HELMY, sz); p.copy(q); G.yaw = V.yaw; } } });
  shared.seatView = view; C.viewT = 0;
}
/* THE LENS: over her stern, so that you see all of her and where she is going; and three pictures of her going over */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function view(cam, pp, dt){
  const V = C.V; if (!V) return false; const t = V.mt; C.viewT += dt; let cut = true;
  const fx = Math.sin(V.yaw), fz = Math.cos(V.yaw), off = (v, ahead, side, y) => v.set(V.x + fx * ahead + fz * side, y, V.z + fz * ahead - fx * side), dry = (v, up) => { v.y = Math.max(v.y, seaY(v.x, v.z) + up); return v; };
  if (V.mode === 'wait' && t > 2){ if (!C.side){ off(C.side = new THREE.Vector3(), 78, 66, 0); C.side.z = Math.min(C.side.z, 38); } _a.copy(C.side); _a.y = SEA + 12; dry(_a, 4); off(_b, -34, -6, SEA + 17 + V.y * 0.5); C.low = null; }   // (off her bow, looking back at what is behind her)
  else if (V.mode === 'ride' && t < 4.4){ C.side = null; C.low ||= off(new THREE.Vector3(), 168, 24, 0); dry(_a.copy(C.low), 5); off(_b, 20, 0, SEA + 15 + V.y); }   // (low down in the gap: she comes at you with all of him under her)
  else if (V.mode === 'ride' && t < 8){ dry(off(_a, -104, 10, SEA + 40), 9); off(_b, 70, 0, SEA + 4 + V.y); }   // (over the top of him, and down the other side)
  else if (V.mode === 'in' || V.mode === 'ride'){ const k = (V.mode === 'in' ? t + 5 : t - 8) * 0.05 + 2.4; _a.set(240 + Math.sin(k) * 168, 96, 176 + Math.cos(k) * 168); _b.set(240, 12, 168); }   // (and from above, shut in all round)
  else { cut = false; const a = V.yaw + clamp(wrapAngle(G.yaw - V.yaw), -2.4, 2.4), up = V.mode === 'strain' ? 0 : 1; _a.set(V.x - Math.sin(a) * 112, SEA + 47 + V.y * 0.8, V.z - Math.cos(a) * 112); _a.y = Math.max(_a.y, seaY(_a.x, _a.z) + 7); _b.set(V.x + Math.sin(V.yaw) * 26 * up, SEA + 13 + V.y * 0.8, V.z + Math.cos(V.yaw) * 26 * up); }
  _m.lookAt(_a, _b, UP); _q.setFromRotationMatrix(_m); const k = cut ? 1 : smooth(C.viewT / 1.8); if (k < 1){ _c.copy(cam.position).lerp(_a, k); cam.position.copy(_c); cam.quaternion.slerp(_q, k); } else { cam.position.copy(_a); cam.quaternion.copy(_q); } return true;
}
/* it was put aside half way: nothing of it has happened */
function putBack(){ C.V = null; HORN.busy = false; if (player.ride && player.ride.kind === 'helm') endRide('done'); berthShip('anchor'); showSquad(true); if (dryY(playerPos().x, playerPos().z) < 0){ const [x, z] = HELM; playerPos().set(x, HELMY, z + 1); } dropCutters(); C.sent = 0; }
const showSquad = (up) => { for (const a of allies) if (a.group && !a.net) a.group.visible = up; };

/* ---------------- what you see ---------------- */
const M = {};
const mats = () => M.lamp ? M : Object.assign(M, { lamp: new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }), red: new THREE.MeshStandardMaterial({ color: 0xb04330, roughness: 0.7 }), iron: new THREE.MeshStandardMaterial({ color: 0x4a545a, roughness: 0.6, metalness: 0.4 }), brass: new THREE.MeshStandardMaterial({ color: 0xd0a050, roughness: 0.4, metalness: 0.5 }), rope: new THREE.MeshBasicMaterial({ color: 0x8a7258 }), wood: new THREE.MeshStandardMaterial({ color: 0x6c5a44, roughness: 0.9 }), sail: new THREE.MeshLambertMaterial({ color: 0xd8cdb0, side: THREE.DoubleSide }), hull: new THREE.MeshLambertMaterial({ color: 0x2f6a7c }) });
function buoyMesh(b){
  const m = mats(), g = new THREE.Group(), add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(1.5, 1.2, 1, 12), m.red, 0, 0.1, 0); for (let i = 0; i < 4; i++){ const a = i * PI / 2 + PI / 4, l = add(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 5), m.iron, Math.sin(a) * 0.62, 2.5, Math.cos(a) * 0.62); l.rotation.set(-Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); } add(new THREE.CylinderGeometry(0.34, 0.34, 0.75, 10), m.lamp, 0, 4.9, 0); add(new THREE.ConeGeometry(0.6, 0.5, 10), m.iron, 0, 5.5, 0);
  const r = add(new THREE.CylinderGeometry(0.05, 0.05, 1, 5).rotateX(PI / 2).translate(0, 0, 0.5), m.rope, 0, 0.6, 0); r.visible = false; halos(g, [[0, 4.9, 0, 3.4]], 0xffd98a, 1.6, 0.6); C.root.add(g); return { g, r };
}
function drawBuoys(){
  const me = playerPos(); for (const b of C.buoys){ b.G ||= buoyMesh(b); const y = seaY(b.x, b.z), g = b.G.g; g.visible = Math.hypot(me.x - b.x, me.z - b.z) < 620; if (!g.visible) continue; g.position.set(b.x, y, b.z); g.rotation.set((seaY(b.x, b.z + 1.4) - seaY(b.x, b.z - 1.4)) * -0.3, 0, (seaY(b.x + 1.4, b.z) - seaY(b.x - 1.4, b.z)) * 0.3 + Math.sin(C.t * 1.3 + b.x) * 0.06);
    const p = b.slot != null && heroAt(b.slot), r = b.G.r; r.visible = !!p; if (p){ const d = Math.hypot(p.x - b.x, p.z - b.z); r.rotation.y = Math.atan2(p.x - b.x, p.z - b.z); r.scale.z = Math.max(0.1, d - 2); } }
}
/* three brass pins to a capstan */
function drawPins(){
  const S = shipGroup(); if (!S) return; if (!C.pegs){ C.pegs = SLIP.at.map(([x, z]) => Array.from({ length: SLIP.pins }, (_, i) => { const a = (i - 1) * 0.9 + PI, o = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 8), mats().brass); o.position.set(x + Math.sin(a) * 1.5, SLIP.y + 0.9, z - Math.cos(a) * 1.5); o.userData.noBake = true; S.add(o); return o; })); }
  const out = finished('chains') || HARBOUR.at !== 'anchor', step = C.step && C.step.kind === 'slip'; C.pegs.forEach((L, k) => L.forEach((o, i) => { o.visible = step ? i >= C.pins[k] : !out; }));
}
/* the light, once it is lit again; and the boats that go out by it */
function drawAfter(){
  const up = sheIsHome(); if (!up){ if (C.after) C.after.g.visible = false; return; }
  if (!C.after){
    const g = new THREE.Group(), beam = new THREE.Group(), geo = new THREE.CylinderGeometry(16, 1.4, 440, 20, 1, true).rotateX(PI / 2).translate(0, 0, 222), n = geo.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++){ const k = Math.pow(1 - geo.attributes.position.getZ(i) / 446, 1.6); col.set([k, k * 0.86, k * 0.58], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); for (const s of [0, PI]){ const o = new THREE.Mesh(geo, mat); o.rotation.y = s; o.rotation.x = 0.03; o.frustumCulled = false; o.renderOrder = 5; beam.add(o); } beam.position.set(LIGHT.x, LIGHT.deck + 3, LIGHT.z); g.add(beam);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 16), mats().lamp); lamp.position.copy(beam.position); g.add(lamp); halos(g, [[LIGHT.x, LIGHT.deck + 3, LIGHT.z, 14]], 0xffe0a0, 1.4, 0.8);
    const hull = new THREE.CylinderGeometry(1.5, 0.7, 8, 6, 1).rotateX(PI / 2).scale(1, 0.6, 1).translate(0, 0.5, 0), sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.4, 1.2, 0, 8.6, 0.6, 1, 1.6, -3.6, 0, 1.4, 1.6, 0, 7.4, 1, -0.4, 1.6, 4], 3)); sail.computeVertexNormals();
    const fleet = [[hull, mats().hull], [sail, mats().sail]].map(([a, b]) => { const o = new THREE.InstancedMesh(a, b, 9); o.frustumCulled = false; o.castShadow = true; g.add(o); return o; }); C.after = { g, beam, fleet }; g.traverse(o => { o.userData.noBake = true; }); C.root.add(g);
  }
  const A = C.after; A.g.visible = true; A.beam.rotation.y = CLOCK.t * 0.42;
  for (let i = 0; i < 9; i++){ const c = i < 6 ? [-70, 205] : [150, 250], r = i < 6 ? 34 + i * 9 : 24 + (i - 6) * 9, w = (i % 2 ? 1 : -1) * (2.4 + (i % 3) * 0.5) / r, a = CLOCK.t * w + i * 2.4, x = c[0] + Math.sin(a) * r, z = c[1] + Math.cos(a) * r, y = seaY(x, z), yaw = a + (w > 0 ? PI / 2 : -PI / 2); _a.set(x, y - 0.1, z); _q.setFromEuler(E.set((seaY(x - Math.sin(yaw) * 3, z - Math.cos(yaw) * 3) - seaY(x + Math.sin(yaw) * 3, z + Math.cos(yaw) * 3)) / 6, yaw, Math.sin(C.t + i) * 0.07, 'YXZ')); _m.compose(_a, _q, ONE); for (const f of A.fleet) f.setMatrixAt(i, _m); } for (const f of A.fleet) f.instanceMatrix.needsUpdate = true;
}
const E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
/* the eleven hundred: as many of them as there is room for at the rail */
const PLACES = (() => { const out = []; for (let i = 0; i < CROWD; i++){ const s = i % 2 ? 1 : -1, r = i / 2 | 0; if (i < 40) out.push([s * (15.7 - (r % 3) * 0.7), 21, -19 - r * 2.5 + (r % 2) * 0.7, s * PI / 2]); else out.push([((i * 7) % 11 - 5) * 1.1, 21, -20 - ((i * 13) % 45), PI + ((i * 5) % 7 - 3) * 0.3]); } return out; })();
function people(dt){
  const S = shipGroup(), Q = questStep('over'), up = sheIsHome() || C.V || Q && Q.i > 0, me = playerPos(); if (!S || !up || (!C.V && Math.hypot(me.x - aboard(0, 21, -40).x, me.z - _v.z) > 150)){ if (C.folk) C.folk.forEach(F => { F.group.visible = false; }); C.used = 0; return; }
  C.folk ||= [0, 1].map(i => { const K = crowdOf(null, CROWD / 2, { body: () => buildCivilian('prisoner', 'grey' + i), id: 'tessaril' + i, clips: FOLK_CLIPS, cell: FINE }); K.group.userData.noBake = true; S.add(K.group); for (let j = 0; j < CROWD / 2; j++) K.tone(j, [0xffffff, 0xf0e4d0, 0xe4ecf0, 0xe8d8c8][j % 4]); return K; });
  const V = C.V, hold = V && (V.mode === 'ride' && V.mt < 5.4 || V.mode === 'strain'); C.folk.forEach(F => { F.group.visible = true; F.step(dt); });
  PLACES.forEach(([x, y, z, yaw], i) => { const c = (C.t * 0.09 + i * 0.37) % 1; C.folk[i % 2].set(i / 2 | 0, x, y, z, V && !hold ? (V.mode === 'wait' ? 0 : PI) : yaw, hold ? 'cower' : V ? 'look' : c < 0.3 ? 'talk' : c < 0.6 ? 'stand' : c < 0.8 ? 'nod' : 'look', C.t * 0.7 + i * 0.3, 0.92 + (i % 5) * 0.03); }); C.folk.forEach(F => F.flush()); C.used = CROWD;
}

/* ---------------- F ---------------- */
const DO = {
  pin(s, { i }){ if (!C.step || C.step.kind !== 'slip' || !(C.pins[i] < SLIP.pins)) return; if (pullAt(CLOCK.t) < SLIP.slack + (s === mySlot() ? 0 : 0.2)){ C.sent = 0; all('pin', { i, n: C.pins[i] + 1 }); } else { C.clang = (C.clang || 0) + 1; all('clang', { i }); if (C.clang % 2 === 0){ const [x, z] = SLIP.at[i]; raiseIt({ group: { position: V3(x, SLIP.y, z) } }, { x, z }); } } },
  glass(s, { on: up }){ const H = C.hush; if (!H || H.go != null) return; if (up && H.slot == null && !watchHot()) H.slot = s; else if (!up && H.slot === s) H.slot = null; C.sent = 0; },
  wheel(s){ if (C.V || !C.step || C.step.kind !== 'voyage' || watchHot()) return; all('off', { slot: s, held: !finished('chains'), chase: !finished('glass') }); say(TULL, finished('chains') ? ORDERS.start[0] : ORDERS.chain[0]); },
  steer(s, { s: a, f }){ const V = C.V; if (V && V.slot === s && Number.isFinite(a) && Number.isFinite(f)){ V.s = clamp(a, -1, 1); V.f = clamp(f, -1, 1); } },
};
EXTRAS.unshift({
  pick(){
    if (!C.on || G.zone !== KEY || player.ride || !C.step) return null; const me = playerPos(), k = C.step.kind;
    if (k === 'slip') for (const [i, [x, z]] of SLIP.at.entries()){ if (C.pins[i] >= SLIP.pins || Math.hypot(me.x - x, me.z - z) > SLIP.reach || Math.abs(me.y - SLIP.y) > 2) continue; if (watchHot()) return { words: 'NOT WITH THEM LOOKING FOR YOU', tap(){} }; return { words: pullAt(CLOCK.t) < SLIP.slack ? 'KNOCK THE PIN OUT' : 'IT IS TIGHT. WAIT', tap: () => act('pin', { i }) }; }
    if (k === 'hush' && C.hush && C.hush.go == null && Math.abs(me.y - HUSH.y) < 2){ if (C.hush.slot === mySlot()) return { words: 'LET GO OF THE GLASS', tap: () => act('glass', { on: false }) }; if (C.hush.slot == null && Math.hypot(me.x - HUSH.at[0], me.z - HUSH.at[1]) < HUSH.reach) return watchHot() ? { words: 'WAIT UNTIL THEY STOP LOOKING', tap(){} } : { words: 'TAKE HOLD OF THE GLASS', tap: () => act('glass', { on: true }) }; }
    if (k === 'voyage' && !C.V){ const p = aboard(HELM[0], HELMY, HELM[1]); if (Math.hypot(me.x - p.x, me.z - p.z) < VOYAGE.wheel && Math.abs(me.y - p.y) < 2) return watchHot() ? { words: 'LOSE THEM FIRST', tap(){} } : { words: 'TAKE THE WHEEL', tap: () => act('wheel') }; }
    return null;
  },
  marks: () => [],
});

/* ---------------- told to everyone ---------------- */
const HEAR = {
  word({ a, b, s }){ showBanner(a, b, s || 3, { kicker: 'VELL' }); },
  pin({ i, n }){ C.pins[i] = n; const [x, z] = SLIP.at[i], at = V3(x, SLIP.y + 1, z); SFX.land(0.7); sfx(240, 0.25, 'square', 0.06, 70); burst(at, 0xffd090, 12, 5, 4, 0.7); if (n >= SLIP.pins) showBanner(i ? 'THE STARBOARD CHAIN' : 'THE PORT CHAIN', 'One link. She has not noticed.', 2.6, { kicker: 'VELL' }); },
  clang({ i }){ const [x, z] = SLIP.at[i]; burst(V3(x, SLIP.y + 1, z), 0xffb060, 10, 6, 3, 0.5); SFX.heavy(); sfx(880, 0.6, 'triangle', 0.08, 640); G.shake = Math.max(G.shake, 0.2); showBanner('IT WAS TIGHT', 'That rang all the way down her. Wait for the slack.', 2, { kicker: 'VELL' }); },
  hook({ x, z }){ SFX.dash(); sfx(520, 0.2, 'sine', 0.05, 780); burst(V3(x, seaY(x, z) + 1, z), FOAM, 12, 4, 4, 0.8); },
  laid({ i, n }){ const [x, z] = BUOYS.to[i]; SFX.reward && SFX.reward(1); burst(V3(x, seaY(x, z) + 4, z), 0xffe0a0, 20, 5, 4, 1); showBanner(i === 2 ? 'THE TURN' : 'THE GAP', n < 3 ? 'One more lamp where it will do some good.' : 'There is a channel. Nobody has steered by it in a very long time.', 3, { kicker: 'VELL' }); },
  horn(){ event('stormhorn', V3(playerPos().x, 40, playerPos().z)); showBanner('THE HORN WENT', 'The light got down to the bottom. The cutters have gone in, and will come out again. Take hold of it once more.', 4, { kicker: 'VELL' }); },
  comes({ z }){ HORN.held = true; if (!host()) callToll(z); if (C.hush) C.hush.go = 0; layCutters(HUSH.cutters, false); showBanner('HE IS COMING', 'And nobody has said so.', 4, { kicker: 'VELL' }); },
  off({ slot, held, chase }){
    C.V = { t: 0, mt: 0, x: VOYAGE.start[0], z: VOYAGE.start[1], yaw: VOYAGE.start[2], v: 0, turn: 0, y: 0, pitch: 0, roll: 0, mode: held ? 'strain' : 'sail', slot, gate: 0, hits: 0, s: 0, f: 0 };
    berthShip('sea'); if (C.V.mode === 'strain') chainsShow(true); HORN.busy = true; HORN.held = true; if (host()){ for (const e of enemies.slice()){ removeEnemy(e); } enemies.length = 0; fewerBeats([]); }
    dropCutters(); if (chase) layCutters([[60, -20], [-70, -30], [90, 40]], true); boardHero(); showSquad(false); event('topple', V3(0, 10, -40)); sfx(46, 3, 'sawtooth', 0.09, 62); showBanner('THE GALLOWS', 'Eleven years. Something that was asleep moves over.', 4, { kicker: 'VELL' }); },
  part(){ chainsShow(false); SFX.boom(aboard(0, 20, -100).clone(), 1.2); G.shake = Math.max(G.shake, 1); sfx(1300, 0.9, 'sawtooth', 0.09, 90); if (C.V){ C.V.mode = 'sail'; C.V.mt = 0; } showBanner('THE CHAIN PARTS', 'They will have heard that on the moon.', 2.6, { kicker: 'VELL' }); },
  scrape(){ SFX.heavy(); SFX.boom(playerPos(), 0.5); G.shake = Math.max(G.shake, 0.8); },
  behind({ z }){ if (!host()) callToll(z); event('stormhorn', V3(playerPos().x, 40, playerPos().z - 60)); },
  up(){ G.shake = Math.max(G.shake, 0.6); sfx(40, 4, 'sawtooth', 0.1, 70); },
  home(){ berthShip('home'); HORN.busy = HORN.held = false; if (C.V) C.V.mode = 'done'; if (player.ride && player.ride.kind === 'helm') endRide('done'); C.V = null; dropCutters(); showSquad(true); const p = playerPos(); bringFree(p.x, p.z, 0); if (host()) fewerBeats(AFTER.beats); showBanner('THE CROWN', 'There is no way in here, and it is not on their chart, and there is a prison ship in it.', 5, { kicker: 'VELL' }); },
};
on('vsw', (m) => { if (net.role === 'guest' && C.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('vsf', (m) => { if (net.role === 'host' && C.on && Object.hasOwn(DO, m.k)) DO[m.k](m.from, m); });
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; const V = C.V; C.sent = V ? 0.1 : C.buoys.some(b => b.slot != null) ? 0.2 : 1;
  send({ t: 'vs', at: HARBOUR.at, sh: r2(CLOCK.shift), p: C.pins, b: C.buoys.map(b => [r2(b.x), r2(b.z), b.slot, b.home]), h: C.hush ? [C.hush.slot, r2(C.hush.p), r2(C.hush.t), C.hush.go == null ? null : r2(C.hush.go)] : null, v: V ? [r2(V.x), r2(V.z), Math.round(V.yaw * 1e4) / 1e4, r2(V.v), Math.round(V.turn * 1e4) / 1e4, V.mode, r2(V.mt), V.slot, V.gate] : null });
}
on('vs', (d) => {
  if (net.role !== 'guest' || !C.on) return; if (Math.abs(CLOCK.shift - d.sh) > 0.4) CLOCK.shift = d.sh; C.pins = d.p;
  d.b.forEach(([x, z, slot, home], i) => { const b = C.buoys[i]; if (!b) return; if (slot !== mySlot() || Math.hypot(b.x - x, b.z - z) > 12){ b.x = x; b.z = z; } b.slot = slot; b.home = home; });
  if (d.h && C.hush){ C.hush.slot = d.h[0]; C.hush.p = d.h[1]; C.hush.t = d.h[2]; if (d.h[3] != null) C.hush.go = d.h[3]; }
  if (d.v){ if (!C.V) HEAR.off({ slot: d.v[7] }); const V = C.V, [x, z, yaw, v, turn, md, mt, slot, gate] = d.v; if (V.mode === 'strain' && md === 'sail') chainsShow(false); V.x = mix(V.x, x, 0.35); V.z = mix(V.z, z, 0.35); V.yaw += wrapAngle(yaw - V.yaw) * 0.35; Object.assign(V, { v, turn, slot, gate }); if (V.mode !== md){ V.mode = md; V.mt = mt; } }
  else if (C.V) { if (d.at === 'home') HEAR.home(); else putBack(); }
  else if (d.at !== HARBOUR.at && d.at !== 'sea') berthShip(d.at);   // (she is where the host has her)
});

/* where Hesper Tull is: at her door, at the wheel beside you, or down on the beach with the others */
const beside = () => { const p = aboard(HELM[0] + 6, HELMY, HELM[1] - 0.4); return { x: p.x, y: p.y, z: p.z, face: C.V ? C.V.yaw : HARBOUR.at === 'home' ? 0 : PI }; };
const home0 = FOLK.find(m => m.id === 'tull'), voice = FOLK.find(m => m.id === 'block'), [bx, bz] = AFTER.stand.at;
const whereTull = () => !C.on ? null : questStep('over') || C.out ? beside() : sheIsHome() ? { x: bx, y: dryY(bx, bz), z: bz, face: AFTER.stand.face } : { x: home0.at[0], y: dryY(...home0.at), z: home0.at[1], face: home0.face };
const whereVoice = () => HARBOUR.at === 'sea' ? null : { x: voice.at[0], y: SHIP.deck, z: voice.at[1], face: voice.face };
for (const [id, fn] of [['over', whereTull], ['chains', whereVoice]]){ const q = VELL_QUESTS.find(q => q.id === id); q.giver.where = fn; for (const o of Object.values(q.byHero)) o.giver.where = fn; }

export function startShip(onNow){
  dropCutters(); for (const b of BOLT.l) b.g.removeFromParent(); BOLT.l = []; Object.assign(C, { on: onNow, t: 0, root: null, step: null, pins: [0, 0], buoys: [], hush: null, V: null, out: false, lost: null, sent: 0, folk: null, pegs: null, after: null, used: 0, pull: null, viewT: 0, clang: 0, side: null, low: null }); HORN.held = HORN.busy = false; CLOCK.shift = 0; shared.seatView = null; if (!onNow) return;
  C.root = new THREE.Group(); C.root.name = 'vell-ship-things'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); layBuoys(); if (sheIsHome()) fewerBeats(AFTER.beats);
}
/* once a frame (game/vell.js) */
export function updateShip(dt){
  if (!C.on) return; C.t += dt; const V = C.V;
  if (V){ if (!C.step || C.step.kind !== 'voyage'){ if (host()) return putBack(); } if (V.mode === 'strain'){ G.shake = Math.max(G.shake, 0.12 + V.mt * 0.04); } sit(V, dt); if (V.mode === 'strain') V.pitch = -0.03 * smooth(V.mt / 2); if (!player.ride) boardHero(); showSquad(false); C.out = true; }
  if (HORN.held && !C.V && C.hush && C.hush.go != null && tollZ() > -150) HORN.held = false;
  if (C.lost && host()){ const L = C.lost; L.t += dt; for (; L.n < LOST.length && L.t >= LOST[L.n][0]; L.n++) say(LOST[L.n][1], LOST[L.n][2]); if (L.t > 20){ C.lost = null; all('word', { a: NOTICE[0], b: NOTICE[1], s: 7 }); } }
  chainSong(dt); tow(dt); cutters(dt); bolts(dt); people(dt); drawBuoys(); drawPins(); drawAfter(); tell(dt);
  if (C.cutters.length && !C.V && !C.hush && C.cutters.every(c => c.over && C.t - c.at > 45)) dropCutters();
}
