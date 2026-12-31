// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER OWN WEIGHT (data/vorran-quests.js): what is only done on Vorran.
//
//   · A CUT (the `seams` step, and the last of them in `weigh`): F strikes the torch and F lifts it. It gets hot as it goes; let it go white and
//     the steel screams, and the wardens on that deck come. Lifted off, it cools.
//   · A LOAD (the `loads` step): ride one up and knock out its pin. The plate goes down, and you go on up, on the hook.
//   · A LADLE (the `salt` step): its lid is up for a few seconds at a time, on the yard's own clock.
//   · THE WEIGHING (the `weigh` step): the last cuts on her back, and then she comes in two, and the front of her goes down the slip into the sea
//     (zones/vorran-sets.js bowPose), with whoever of theirs was standing on it. What is left still hangs there, and people move in.
//
// CO-OP: the host keeps it and says how it stands (`ys`, once a second, five times while somebody cuts); what happens once goes out as `ysw`, and what
// a guest does comes to the host as `ysf`. Every screen runs her fall for itself from the moment it is told.

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players } from '../player/players.js';
import { startRide, endRide } from '../player/ride.js';
import { allies } from '../allies/squad.js';
import { damageEnemy } from '../enemies/damage.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { puff } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { groundAt } from '../world/collision.js';
import { halos } from '../world/zones/thane-sets.js';
import { berthBow, bowGroup, bowLamps, bowPose, plateOf, poseBow, snapWires } from '../world/zones/vorran-sets.js';
import { CLOCK, CRANES, CUT, DECKS, HER, WINCH, downAt, liftAt, taper } from '../data/zone-vorran.js';
import { AFTER, CUTTING, DROP, LADLES, LOST, NOTICE, SAID, SEAMS, WEIGH, lidAt } from '../data/vorran-quests.js';
import { EXTRAS, STEPS, questStep } from './zone-quests.js';
import { deckHears, emptyDecks, moveFolk } from './vorran.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'vorran', PI = Math.PI, DUST = 0xb8a088, FOAM = 0xe2eaea;
const C = { on: false, t: 0, root: null, step: null, cuts: [], loads: {}, salt: [], W: null, fall: [], sent: 0, lost: null, spark: 0 };
const host = () => net.role !== 'guest' || !connected(), mySlot = () => net.status === 'connected' ? net.slot : 0;
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
const r2 = (n) => Math.round(n * 100) / 100, smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const heroAt = (slot) => { for (const P of players) if ((P.local ? mySlot() : P.slot) === slot) return P.pos; return null; };
const say = ([who, line]) => comms({ who, say: line }, { now: true, talk: true });   // (the host's comms go to every screen: game/story.js)
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'ysw', k }); }
const act = (k, o = {}) => { if (host()) DO[k](mySlot(), o); else send({ ...o, t: 'ysf', k }); };
const kind = () => C.step && C.step.kind;
export const launchNow = () => ({ at: HER.at, cuts: C.cuts.map(c => ({ ...c })), loads: { ...C.loads }, salt: C.salt.slice(), W: C.W && { ...C.W }, bow: bowGroup() ? Array.from(bowGroup().matrix.elements) : null, falling: C.fall.length });   // (tests)
/* her decks and the slip are cleared for it: nobody who works here is anywhere near her */
export const shiftOver = () => { const Q = questStep('weigh'); return HER.at === 'going' || HER.at === 'whole' && !!Q && Q.i > 0; };

/* ---------------- a cut ---------------- */
const fresh = (spots, quick) => spots.map(s => ({ ...s, p: 0, heat: 0, slot: null, quick }));
function cutting(dt, time){
  for (const [i, c] of C.cuts.entries()){
    const p = c.slot != null && heroAt(c.slot); if (c.slot != null && (!p || Math.hypot(p.x - c.x, p.z - c.z) > CUTTING.leave || Math.abs(p.y - c.y) > 2.2)){ c.slot = null; C.sent = 0; }
    if (c.slot == null || c.p >= 1){ c.heat = Math.max(0, c.heat - dt / CUTTING.cool); continue; }
    c.p = Math.min(1, c.p + dt / time); if (!c.quick) c.heat += dt / CUTTING.heat;
    if (c.p >= 1){ c.slot = null; C.sent = 0; all('through', { i, n: C.cuts.filter(q => q.p >= 1).length }); }
    else if (c.heat >= 1){ c.heat = 1; c.slot = null; c.p = Math.max(0, c.p - CUTTING.burst); C.sent = 0; all('scream', { i }); deckHears(c.deck, true); }
  }
}
function cooling(dt, time){ for (const c of C.cuts) if (c.slot != null && c.p < 1){ c.p = Math.min(0.99, c.p + dt / time); if (!c.quick) c.heat = Math.min(0.98, c.heat + dt / CUTTING.heat); } else c.heat = Math.max(0, c.heat - dt / CUTTING.cool); }
const mine = () => C.cuts.find(c => c.slot === mySlot());
const cutWords = (task) => { const c = mine(), n = C.cuts.filter(q => q.p >= 1).length, k = C.cuts.length > 1 ? ' · ' + n + ' / ' + C.cuts.length : ''; if (!c){ const me = playerPos(), hot = C.cuts.find(q => q.p > 0 && q.p < 1 && Math.hypot(q.x - me.x, q.z - me.z) < 6 && Math.abs(q.y - me.y) < 2.2); return hot ? (hot.heat > 0.3 ? 'LET IT COOL' : 'COOL ENOUGH. GO ON') + ' · CUT ' + Math.floor(hot.p * 100) + '%' : task + k; } return (c.quick ? 'IT CUTS LIKE BREAD' : c.heat > 0.72 ? 'NEARLY WHITE. LIFT IT OFF' : 'CUTTING') + ' · ' + Math.floor(c.p * 100) + '%'; };
const cutMarks = () => C.cuts.filter(c => c.p < 1).map(c => ({ x: c.x, z: c.z, kind: 'obj' }));
STEPS.seams = { begin(s){ C.step = s; C.cuts = fresh(SEAMS, false); C.sent = 0; }, end(){ C.step = null; C.cuts = []; }, step(dt){ cutting(dt, CUTTING.time); return C.cuts.every(c => c.p >= 1); }, guest(dt){ cooling(dt, CUTTING.time); }, words: (s) => cutWords(s.task), marks: cutMarks };

/* ---------------- a load ---------------- */
const loadOf = (id) => CRANES.find(c => c.id === id), O = {};
const pinReady = (c) => { const o = liftAt(c, CLOCK.t, O); return !(CLOCK.t < c.bare) && HER.at === 'whole' && o.k > DROP.k0 && o.k < DROP.k1 && o.y > DROP.low && ((CLOCK.t + c.off) % 34) < 18.2; };   // (on its way up)
STEPS.loads = {
  begin(s){ C.step = s; C.loads = {}; C.sent = 0; }, end(){ C.step = null; },
  step: () => DROP.ids.every(id => C.loads[id]), guest(){},
  words(s){ const n = DROP.ids.filter(id => C.loads[id]).length, id = C.riding && C.riding(), c = id && loadOf(id); return (c && !C.loads[id] ? (pinReady(c) ? 'KNOCK THE PIN OUT' : 'WAIT UNTIL IT IS HIGH') : s.task) + ' · ' + n + ' / ' + DROP.ids.length; },
  marks: () => DROP.ids.filter(id => !C.loads[id]).map(id => { const c = loadOf(id); return { x: c.x + Math.sin(c.a0) * c.r, z: c.z + Math.cos(c.a0) * c.r, kind: 'obj' }; }),
};
export const ridingIs = (fn) => { C.riding = fn; };   // (which load this screen's hero is standing on: game/vorran.js)
/* you have hold of the hook, and it goes where it was going */
function onHook(c){
  startRide({ kind: 'winch', line: V3(0, 0, 0), jump: () => true, step(r, dt, pp){ const o = liftAt(c, CLOCK.t, O), up = o.k >= 0.995, q = smooth(r.t / 0.3); pp.set(pp.x + (o.x - pp.x) * q, pp.y + (o.y + (up ? 0.1 : 1.5) - pp.y) * q, pp.z + (o.z - pp.z) * q); r.line.set(o.x, o.y + 6, o.z); return up || r.t > 16; },
    off(r, why){ player.moveVel.set(0, 0, 0); if (why === 'done') SFX.land(0.3); } });
}
function falling(dt){
  for (let i = C.fall.length - 1; i >= 0; i--){
    const f = C.fall[i]; f.t += dt; if (f.down){ if (f.t > 26){ f.g.removeFromParent(); C.fall.splice(i, 1); } continue; }
    f.v += DROP.g * dt; f.g.position.y -= f.v * dt; f.g.rotation.x += f.rx * dt; f.g.rotation.z += f.rz * dt; if (f.g.position.y > f.y0 + 0.3) continue;
    f.down = true; f.t = 0; f.g.position.y = f.y0 + 0.36; f.g.rotation.set(0.03, f.g.rotation.y + 0.4, -0.02); const at = f.g.position, d = Math.hypot(at.x - playerPos().x, at.y - playerPos().y, at.z - playerPos().z);
    for (let k = 0; k < 14; k++){ const a = k / 14 * PI * 2; puff(V3(at.x + Math.sin(a) * 3, at.y + 0.3, at.z + Math.cos(a) * 3), DUST, 2.6, 1.6, V3(Math.sin(a) * 9, 1.6 + rand(0, 2), Math.cos(a) * 9), { drag: 2, grow0: 0.4 }); } burst(at, 0xffc080, 26, 9, 6, 0.9); SFX.boom(at.clone(), 1.1); sfx(58, 1.6, 'sawtooth', 0.1, 34); sfx(420, 1.1, 'triangle', 0.07, 130); G.shake = Math.max(G.shake, clamp(1.3 - d / 120, 0.3, 1.1));
    if (host()) for (const e of enemies.slice()){ const p = e.group.position; if (!e.dead && Math.abs(p.y - at.y) < 3 && Math.hypot(p.x - at.x, p.z - at.z) < DROP.hit) damageEnemy(e, 9999, V3(p.x - at.x, 0, p.z - at.z).normalize(), 2); }
  }
}

/* ---------------- a ladle ---------------- */
STEPS.salt = { begin(s){ C.step = s; C.salt = LADLES.at.map(() => false); C.sent = 0; }, end(){ C.step = null; }, step: () => C.salt.every(Boolean), guest(){}, words: (s) => s.task + ' · ' + C.salt.filter(Boolean).length + ' / ' + C.salt.length, marks: () => LADLES.at.filter((_, i) => !C.salt[i]).map(([x, z]) => ({ x, z, kind: 'obj' })) };

/* ---------------- the weighing ---------------- */
STEPS.weigh = {
  begin(s){ C.step = s; C.W = { mode: 'cut', t: 0, wave: 0, waveT: 0, up: false, salted: finished('salt') }; C.cuts = fresh(WEIGH.pins.slice(0, finished('seams') ? 1 : 3), finished('salt')); C.sent = 0; if (host()) say(SAID.start); },
  end(){ C.step = null; const W = C.W; C.W = null; C.cuts = []; if (HER.at === 'going') { letGo(); berthBow(W && W.mode === 'done' ? 'gone' : 'whole'); } },
  step(dt){
    const W = C.W; W.t += dt;
    if (W.mode === 'cut'){
      if (!W.up){ const h = players.some(P => (P.local || P.here) && P.pos.y > 55 && Math.abs(P.pos.z - CUT) < 26); if (h){ W.up = true; say(finished('loads') ? SAID.busy : SAID.alone); W.waveT = 1.2; } }
      else if (!finished('loads') && W.wave < WEIGH.wave.n && (W.waveT -= dt) <= 0 && deckHears('t', true)){ W.wave++; W.waveT = WEIGH.wave.every; }
      cutting(dt, WEIGH.time); if (C.cuts.every(c => c.p >= 1)){ W.mode = 'let'; W.t = 0; C.sent = 0; say(SAID.let); }
    } else if (W.mode === 'let'){ if (W.t > WEIGH.hush) all('part', { salted: W.salted }); }
    else if (W.mode === 'part' && W.t > WEIGH.end){ all('home'); C.lost = { t: 0, n: 0, L: LOST[W.salted ? 'salted' : 'plain'] }; }
    return W.mode === 'done'; },
  guest(dt){ const W = C.W; W.t += dt; if (W.mode === 'cut') cooling(dt, WEIGH.time); },
  words(s){ const W = C.W; return !W ? s.task : W.mode === 'cut' ? cutWords(s.task) : W.mode === 'let' ? 'GET BACK BEHIND THE LINE' : 'STAND STILL'; },
  marks: cutMarks,
};
/* somebody on the wrong side of the line, or under it, when she goes: over it in one jump */
function wayOut(p){
  if (p.y > 80 || p.z > CUT + 2.4 && p.y > 20 || p.z > CUT + 12 || Math.abs(p.x) > 46) return null; if (p.y < 20) return [(p.x < 0 ? -1 : 1) * 51, 0, p.z];
  const d = DECKS.reduce((a, b) => Math.abs(b.y - p.y) < Math.abs(a.y - p.y) ? b : a); let x = clamp(p.x, 3 - d.w, d.w - 3); if (d.id === 't' && Math.abs(x) < 6.4) x = x < 0 ? -6.8 : 6.8; return [x, d.y, WEIGH.hop - (d.id === 'a' ? -3 : 0)];
}
function hop(){
  const p = playerPos(), to = wayOut(p); if (!to) return false; if (player.ride) endRide('moved'); const d = Math.hypot(to[0] - p.x, to[2] - p.z), T = clamp(d / 24, 0.7, 2.2), x0 = p.x, y0 = p.y, z0 = p.z, h = 2.4 + d * 0.08;
  startRide({ kind: 'leap', keep: true, safe: true, jump: () => true, step(r, dt, pp){ const k = Math.min(1, r.t / T), y = pp.y; pp.set(x0 + (to[0] - x0) * k, y0 + (to[1] - y0) * k + Math.sin(k * PI) * h, z0 + (to[2] - z0) * k); r.vy = dt > 0 ? (pp.y - y) / dt : 0; return k >= 1; }, off(){ const q = playerPos(); q.set(to[0], to[1] + 0.02, to[2]); player.vy = 0; player.grounded = true; player.moveVel.set(0, 0, 0); SFX.land(0.4); } }); SFX.dash(); return true;
}
function hold(){
  if (player.ride && (player.ride.kind === 'leap' || player.ride.kind === 'stand') || player.downed) return; if (player.ride) endRide('moved'); const p = playerPos(), at = p.clone(); G.yaw = PI;
  startRide({ kind: 'stand', still: true, safe: true, keep: true, jump: () => true, dodge: () => {}, step(r, dt, pp){ pp.copy(at); r.ground = pp.y; player.faceYaw = Math.atan2(-pp.x * 0.2, -1); return !C.W || C.W.mode !== 'part'; }, off(){ shared.seatView = null; player.vy = 0; player.grounded = true; } }); shared.seatView = view; C.viewT = 0;
}
const wide = (on) => document.body.classList.toggle('wide-shot', on);   // (nothing on the screen but her, and what is said: styles/zone-map.css)
const letGo = () => { shared.seatView = null; wide(false); if (player.ride && player.ride.kind === 'stand') endRide('done'); };
/* what happens on her way down: [s after she parts, what] */
const along = (z0, z1, n, f) => { for (let i = 0; i < n; i++) f(z0 + (z1 - z0) * i / (n - 1), i); };
const big = (x, y, z, r, up, hex = DUST) => puff(V3(x, y, z), hex, r, 2.6, V3(rand(-4, 4), up, rand(-4, 4)), { drag: 1.1, grow0: 0.4, shade: 0.16, op: 0.8 });
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/* the sea getting out of her way: jets round the front of her, up and out and down again */
const JETS = Array.from({ length: 150 }, (_, i) => { const late = i >= 54, n = late ? 96 : 54, a = (late ? i - 54 : i) / n * PI * 2, q = Math.sin(i * 12.9898) * 43758.5, r = q - Math.floor(q); return { x: Math.sin(a) * (late ? 40 : 24) * (0.8 + r * 0.4), z: (late ? -300 : -262) - Math.cos(a) * (late ? 44 : 18) * (0.8 + (r * 7 % 1) * 0.4), a, h: (late ? 32 : 18) * (0.35 + (r * 13 % 1) * 1.1), w: (late ? 3 : 2.2) * (0.6 + r * 0.9), at: (late ? 13.5 : 11.5) + r * 0.7 + (late ? 0.5 - Math.cos(a) * 0.4 : 0), for: 2.1 + r * 0.8 }; }), _e = new THREE.Euler(), _s = new THREE.Vector3(), _j = new THREE.Matrix4();
function jets(t){
  if (t < 11.4 || t > 18 ){ if (C.jets) C.jets.visible = false; return; }
  if (!C.jets){ C.jets = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7, 1, true).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xf2f6f4, emissive: 0x9fb4b6, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }), JETS.length); C.jets.frustumCulled = false; C.jets.userData.noBake = true; C.root.add(C.jets); }
  C.jets.visible = true; JETS.forEach((j, i) => { const u = clamp((t - j.at) / j.for, 0, 1), h = 4 * u * (1 - u) * j.h, k = u * 9; _q.setFromEuler(_e.set(-Math.cos(j.a) * (0.2 + u * 0.35), 0, -Math.sin(j.a) * (0.2 + u * 0.35))); _j.compose(_a.set(j.x + Math.sin(j.a) * k, -5, j.z - Math.cos(j.a) * k), _q, _s.set(...(h > 0.2 ? [j.w * (0.7 + u * 0.6), h, j.w * (0.7 + u * 0.6)] : [0, 0, 0]))); C.jets.setMatrixAt(i, _j); }); C.jets.instanceMatrix.needsUpdate = true;
}
const BEATS = [
  [0, () => { SFX.boom(V3(0, 57, CUT), 1.4); sfx(1500, 0.9, 'sawtooth', 0.1, 70); sfx(52, 3, 'sawtooth', 0.1, 30); G.shake = Math.max(G.shake, 1.3); for (const d of DECKS) along(-d.w + 2, d.w - 2, 7, x => { burst(V3(x, d.y, CUT), 0xffd090, 8, 7, 5, 0.9); }); showBanner('SHE BREAKS', 'All the way across, just behind the well.', 2.6, { kicker: 'VORRAN' }); }],
  [0.9, () => { snapWires(1); SFX.heavy(); sfx(900, 0.5, 'sawtooth', 0.08, 200); G.shake = Math.max(G.shake, 0.8); }],
  [1.7, () => { bowLamps(false); }], [1.95, () => { bowLamps(true); }], [2.2, () => { bowLamps(false); }],
  [2.5, () => { snapWires(2); SFX.heavy(); sfx(760, 0.6, 'sawtooth', 0.09, 150); event('topple', V3(0, 30, -60)); }],
  [4.5, () => { SFX.boom(V3(0, 4, -44), 1.8); sfx(40, 3, 'sawtooth', 0.14, 24); G.shake = Math.max(G.shake, 1.8); along(-24, 24, 11, x => { big(x, 1, -44 + rand(-4, 4), 17, 10); big(x * 1.7, 1, -44 + rand(-10, 10), 13, 5); }); burst(V3(0, 3, -44), 0xffb060, 60, 16, 10, 1.4); }],
  [5.4, () => { snapWires(3); SFX.heavy(); sfx(600, 0.8, 'sawtooth', 0.09, 110); }],
  [7.1, () => { SFX.boom(V3(0, 4, -120), 1.8); sfx(38, 6, 'sawtooth', 0.14, 30); G.shake = Math.max(G.shake, 1.5); for (const s of [-1, 1]) along(-60, -180, 9, z => big(s * 27 * taper(z), 1, z, 15, 6)); }],
  [11.6, () => { SFX.boom(V3(0, 0, -250), 1.6); sfx(70, 5, 'sawtooth', 0.1, 40); for (const s of [-1, 1]) along(0, 1, 9, k => { big(s * (8 + k * 34), 2, -262 - k * 40, 30, 26 + rand(0, 14), FOAM); }); }],
  [14.4, () => { SFX.boom(V3(0, 0, -300), 1.8); G.shake = Math.max(G.shake, 0.7); along(-44, 44, 13, x => { big(x, 2, -262 + rand(-14, 6), 34, 30 + rand(0, 20), FOAM); big(x * 1.3, 4, -320 + rand(-20, 10), 38, 34 + rand(0, 20), FOAM); }); }],
  [17.4, () => { showBanner('SHE LAUNCHED', 'Eleven months early, and by herself.', 4, { kicker: 'VORRAN' }); }],
];
function parting(dt){
  const W = C.W; if (!W || W.mode !== 'part') return; const p = bowPose(W.t); poseBow(p); jets(W.t); for (; W.beat < BEATS.length && W.t >= BEATS[W.beat][0]; W.beat++) BEATS[W.beat][1]();
  if (W.t > 1.4){ hold(); wide(W.t < 16.4 && !!shared.seatView); } if (W.t < 5 || W.t > 7 && W.t < 13) G.shake = Math.max(G.shake, W.t < 5 ? 0.16 : 0.24);
  if (W.t > 7.2 && W.t < 13 && (W.dust = (W.dust || 0) - dt) < 0){ W.dust = 0.07; const s = Math.random() < 0.5 ? -1 : 1, z = -116 - p[1] + rand(-60, 74); if (z > -236) { big(s * rand(16, 34), 1, z, rand(8, 16), rand(2, 7)); burst(V3(s * 20 * taper(z + p[1]), 0.6, z), 0xffb060, 6, 8, 6, 0.7); } }
  if (W.t > 11.4 && W.t < 18 && (W.foam = (W.foam || 0) - dt) < 0){ W.foam = 0.06; big(rand(-40, 40), -3, -264 - p[1] * 0.2 + rand(-20, 20), rand(14, 30), rand(8, 26), FOAM); }
  for (const e of enemies) if (e.post && !e.dead && e.over && e.group.position.y > 20 && !['ragdoll', 'knockdown'].includes(e.state)){ e.state = 'knockdown'; e.st = 3; }
}
/* THE LENS: from down in the slip as she comes, from the end of the quay as she goes by, from over the yard as she stands on her nose, and then from
   behind whoever did it */
function view(cam, pp){
  const W = C.W; if (!W || W.mode !== 'part') return false; const t = W.t, p = bowPose(t), mz = -116 - p[1], my = 42 + p[2];
  if (t < 6.9){ const k = smooth((t - 1.4) / 5.5); _a.set(56 - k * 3, 7 + k * 3, 6 + k * 10); _b.set(-4, 38 + p[2] * 0.9, -66); }
  else if (t < 11.3){ _a.set(-50, 9 + (t - 7) * 0.8, -226 + (t - 7) * 3); _b.set(0, Math.max(14, my), mz + 40); }
  else if (t < 16.4){ const k = (t - 11.3) / 5.1; _a.set(118 - k * 12, 46 + k * 10, -176 - k * 6); _b.set(0, 18 + k * 8, -262 - k * 50); }
  else { const k = smooth((t - 16.4) / 5), side = pp.x > 0 ? -1 : 1, low = pp.y < 20; _a.set(low ? 0 : pp.x + side * (2.6 + k * 0.6), low ? 66 : pp.y + 3.4 + k * 0.5, low ? -20 : pp.z + 7.4 + k * 2); _b.set(low ? 0 : pp.x + side * 6, low ? 40 : pp.y - 1, -240); }
  _m.lookAt(_a, _b, UP); _q.setFromRotationMatrix(_m); cam.position.copy(_a); cam.quaternion.copy(_q); return true;
}

/* ---------------- what you see of it ---------------- */
const mk = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, ...o });
function drawCuts(dt){
  const show = kind() === 'seams' || kind() === 'weigh' && C.W && C.W.mode === 'cut', L = C.lines ||= []; while (L.length < C.cuts.length){ const g = new THREE.Group(), chalk = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.09).rotateX(-PI / 2), mk(0xf4ead8, { transparent: true, opacity: 0.75, depthWrite: false })), hot = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.16).rotateX(-PI / 2), mk(0xff5020)); chalk.position.y = 0.035; hot.position.y = 0.05; for (const o of [chalk, hot]) o.userData.noBake = true; g.add(chalk, hot); halos(g, [[0, 0.3, 0, 1]], 0xffc890, 1.6, 0.8); C.root.add(g); L.push({ g, chalk, hot, lamp: g.children[2] }); }
  const me = playerPos(); L.forEach((l, i) => { const c = C.cuts[i]; l.g.visible = !!(show && c && Math.abs(me.y - c.y) < 13); if (!l.g.visible) return; const w = 5; l.g.position.set(c.x, c.y, c.z); l.chalk.scale.x = w; const k = Math.max(0.001, c.p) * w; l.hot.scale.x = k; l.hot.position.x = (k - w) / 2; const h = c.heat; l.hot.material.color.setRGB(0.12 + 1.3 * smooth(h * 2), 0.06 + 1.1 * smooth((h - 0.35) * 1.6), 0.05 + 1.2 * smooth((h - 0.66) * 3)); const lit = c.slot != null; l.lamp.visible = lit; l.lamp.position.x = k - w / 2;
    if (lit && (C.spark -= dt) < 0){ C.spark = 0.06; const at = V3(c.x + k - w / 2, c.y + 0.1, c.z); burst(at, h > 0.7 ? 0xffffff : 0xffb060, 4, 3.4, 4, 0.5); sfx(190 + h * 520 + rand(0, 30), 0.09, 'sawtooth', 0.022 + h * 0.02, 160 + h * 600); } });
}
function drawLids(){
  const me = playerPos(), near = Math.hypot(me.x - 132, me.z + 40) < 170; if (!C.lids){ const m = new THREE.MeshStandardMaterial({ color: 0x4a5058, roughness: 0.6, metalness: 0.4 }), geo = new THREE.CylinderGeometry(1.2, 2, 0.5, 14); C.lids = LADLES.at.map(([x, z]) => { const g = new THREE.Group(), lid = new THREE.Mesh(geo, m); lid.castShadow = true; g.add(lid); halos(g, [[0, 3.6, 0, 3.4]], 0xff8a3a, 1.8, 0.8); g.position.set(x, 0, z); C.root.add(g); return { g, lid, lamp: g.children[1] }; }); C.lids.forEach(l => l.g.traverse(o => { o.userData.noBake = true; })); }
  C.lids.forEach((l, i) => { l.g.visible = near && HER.at !== 'gone'; const k = lidAt(i, CLOCK.t); l.lid.position.set(k * 1.5, 3.44 + k * 1.3, 0); l.lid.rotation.z = -k * 0.9; l.lamp.visible = k > 0.4; if (near && k > 0.6 && Math.random() < 0.05) burst(V3(LADLES.at[i][0], 3.6, LADLES.at[i][1]), 0xffa050, 5, 3, 5, 0.7); });
}

/* ---------------- F ---------------- */
const DO = {
  torch(s, { i, on: up }){ const c = C.cuts[i]; if (!c || c.p >= 1) return; if (up && c.slot == null && !(C.W && C.W.mode !== 'cut')) c.slot = s; else if (!up && c.slot === s) c.slot = null; C.sent = 0; },
  pin(s, { id }){ const c = loadOf(id); if (!c || kind() !== 'loads' || C.loads[id] || CLOCK.t < c.bare) return; const o = liftAt(c, CLOCK.t); if (!(o.k > DROP.k0 - 0.06 && o.k < DROP.k1 + 0.06)) return; C.loads[id] = true; C.sent = 0; all('drop', { id, n: DROP.ids.filter(q => C.loads[q]).length }); },
  salt(s, { i }){ if (kind() !== 'salt' || C.salt[i] !== false || lidAt(i, CLOCK.t) < (s === mySlot() ? 0.5 : 0.1)) return; C.salt[i] = true; C.sent = 0; all('tip', { i, n: C.salt.filter(Boolean).length }); },
};
EXTRAS.unshift({
  pick(){
    if (!C.on || G.zone !== KEY || player.ride || !C.step) return null; const me = playerPos(), k = C.step.kind;
    if (k === 'seams' || k === 'weigh' && C.W && C.W.mode === 'cut'){ const m = mine(); if (m) return { words: 'LIFT THE TORCH OFF', tap: () => act('torch', { i: C.cuts.indexOf(m), on: false }) }; const i = C.cuts.findIndex(c => c.p < 1 && c.slot == null && Math.hypot(me.x - c.x, me.z - c.z) < CUTTING.reach && Math.abs(me.y - c.y) < 1.6); if (i >= 0) return { words: C.cuts[i].heat > 0.5 ? 'STILL HOT' : k === 'weigh' ? 'FINISH THE CUT' : 'CUT THE SEAM', tap: () => act('torch', { i, on: true }) }; }
    if (k === 'loads'){ const id = C.riding && C.riding(), c = id && loadOf(id); if (c && !C.loads[id] && pinReady(c)) return { words: 'KNOCK THE PIN OUT', tap: () => act('pin', { id }) }; }
    if (k === 'salt') for (const [i, [x, z]] of LADLES.at.entries()) if (!C.salt[i] && Math.hypot(me.x - x, me.z - z) < LADLES.reach && me.y < 3) return lidAt(i, CLOCK.t) > 0.5 ? { words: 'TIP THE SALT IN', tap: () => act('salt', { i }) } : { words: 'THE LID IS DOWN. WAIT', tap(){} };
    return null;
  },
  marks: () => [],
});

/* ---------------- told to everyone ---------------- */
const WHERE = { a: 'HER BELLY', b: 'THE GUN DECK', c: 'THE CREW DECK', t: 'HER BACK' }, CRANE = { east: 'THE EAST CRANE', west: 'THE WEST CRANE', north: 'THE NORTH CRANE' };
const HEAR = {
  word({ a, b, s }){ showBanner(a, b, s || 3, { kicker: 'VORRAN' }); },
  through({ i, n }){ const c = C.cuts[i]; if (!c) return; c.p = 1; c.slot = null; SFX.land(0.8); sfx(150, 0.8, 'triangle', 0.08, 60); burst(V3(c.x, c.y + 0.2, c.z), 0xffd090, 22, 6, 5, 0.8); G.shake = Math.max(G.shake, 0.3); if (kind() === 'seams') showBanner(WHERE[c.deck], n < C.cuts.length ? 'All the way through. She has not noticed.' : 'That is the last of them. She is only holding hands with herself.', 2.8, { kicker: 'VORRAN' }); },
  scream({ i }){ const c = C.cuts[i]; if (!c) return; c.slot = null; sfx(1900, 1.3, 'sawtooth', 0.09, 640); sfx(1320, 1.1, 'triangle', 0.07, 500); burst(V3(c.x, c.y + 0.2, c.z), 0xffffff, 26, 8, 6, 0.7); G.shake = Math.max(G.shake, 0.4); showBanner('IT WENT WHITE', 'She screamed. The whole of this deck heard it. Lift it off sooner, and let it cool.', 3, { kicker: 'VORRAN' }); },
  drop({ id, n }){
    const c = loadOf(id), o = liftAt(c, CLOCK.t), g = plateOf(id); C.loads[id] = true; c.bare = downAt(c, CLOCK.t); g.position.set(o.x, o.y, o.z); C.root.add(g); C.fall.push({ g, t: 0, v: 0, y0: groundAt(o.x, o.z, o.y - 1), rx: 0.5, rz: -0.7 }); sfx(980, 0.3, 'square', 0.08, 420); SFX.heavy();
    if (C.riding && C.riding() === id && !player.ride) onHook(c); showBanner(CRANE[id], n < 3 ? ['', 'That is one accident.', 'That is two. People are starting to look up.'][n] : 'That is three. Nobody is going to stand under a crane for a month.', 3.2, { kicker: 'VORRAN' }); },
  tip({ i, n }){ C.salt[i] = true; const [x, z] = LADLES.at[i]; for (let k = 0; k < 8; k++) puff(V3(x + rand(-0.8, 0.8), 3.6, z + rand(-0.8, 0.8)), 0xf4f0e8, 1.6, 1.2, V3(rand(-1, 1), rand(2, 5), rand(-1, 1)), { drag: 1, grow0: 0.4 }); burst(V3(x, 3.6, z), 0xfff0c0, 24, 4, 6, 0.9); sfx(2400, 0.7, 'sawtooth', 0.03, 900); showBanner('A PINCH OF SALT', n < 3 ? 'It spits, and goes a slightly worse colour.' : 'It looks like steel. It rings like steel.', 2.6, { kicker: 'VORRAN' }); },
  part(){
    const W = C.W ||= { mode: 'cut', t: 0 }; W.mode = 'part'; W.t = 0; W.beat = 0; for (const c of [CRANES[2], WINCH]) c.stop = c === WINCH ? CLOCK.t : downAt(c, CLOCK.t);
    for (const e of enemies) if (e.post && !e.dead && e.group.position.y > 20 && e.group.position.z < CUT + 1.5){ e.over = true; e.skid = null; e.state = 'knockdown'; e.st = 3; e.vel.set(rand(-2, 2), 1.5, -3); }
    hop(); for (const a of allies) if (!a.net && a.group && wayOut(a.group.position)){ const q = wayOut(a.group.position); a.group.position.set(q[0] + rand(-1, 1), q[1], q[2] + 1); } berthBow('going'); moveFolk(); },
  home(){ const W = C.W; if (W) W.mode = 'done'; letGo(); berthBow('gone'); if (host()) emptyDecks(); moveFolk(); C.cuts = []; },
};
on('ysw', (m) => { if (net.role === 'guest' && C.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('ysf', (m) => { if (net.role === 'host' && C.on && Object.hasOwn(DO, m.k)) DO[m.k](m.from, m); });
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; C.sent = C.cuts.some(c => c.slot != null) ? 0.2 : 1;
  send({ t: 'ys', at: HER.at, c: C.cuts.map(c => [r2(c.p), r2(c.heat), c.slot]), l: DROP.ids.map(id => C.loads[id] ? 1 : 0), s: C.salt.map(v => v ? 1 : 0), w: C.W ? [C.W.mode, r2(C.W.t)] : null });
}
on('ys', (d) => {
  if (net.role !== 'guest' || !C.on) return; if (C.cuts.length === d.c.length) d.c.forEach(([p, h, slot], i) => { Object.assign(C.cuts[i], { p, heat: h, slot }); }); d.l.forEach((v, i) => { if (v) C.loads[DROP.ids[i]] = true; }); d.s.forEach((v, i) => { if (i < C.salt.length) C.salt[i] = !!v; });
  if (d.w && d.w[0] === 'part' && HER.at === 'whole'){ HEAR.part({}); C.W.t = d.w[1]; } else if (d.at !== HER.at && d.at !== 'going'){ if (d.at === 'gone') HEAR.home(); else { letGo(); berthBow('whole'); moveFolk(); } }   // (she is where the host has her)
});

export function startLaunch(onNow){
  for (const f of C.fall) f.g.removeFromParent(); Object.assign(C, { on: onNow, t: 0, root: null, step: null, cuts: [], loads: {}, salt: [], W: null, fall: [], sent: 0, lost: null, spark: 0, lines: null, lids: null, jets: null }); shared.seatView = null; wide(false); if (!onNow) return;
  C.root = new THREE.Group(); C.root.name = 'vorran-launch'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); drawLids();
}
/* once a frame (game/vorran.js) */
export function updateLaunch(dt){
  if (!C.on) return; C.t += dt; parting(dt); falling(dt); drawCuts(dt); drawLids(); tell(dt);
  if (C.lost && host()){ const L = C.lost; L.t += dt; for (; L.n < L.L.length && L.t >= L.L[L.n][0]; L.n++) say(L.L[L.n].slice(1)); if (L.t > 40){ C.lost = null; all('word', { a: NOTICE[0], b: NOTICE[1], s: 7 }); } }
}
export { AFTER };
