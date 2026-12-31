// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUNT (data/thane-quests.js): what is only done on Thane.
//
//   · THE SNARE: stand on a bridge over a man who has not noticed you, and F lets a loop down. He goes up, his friends look for him along the
//     ground, and the last of a patrol goes home by himself. One of them (the `lamp` step) stops now and then and turns his lamp up: be still.
//   · THE CAGES: what is in them, their doors, and all five let out at once on whoever is in the camp (the `loose` step).
//   · THE MACHINE: a greathorn after you, and something behind you that it will not see until it hits it (the `ram` step).
//   · THEY GIVE UP (the `quit` step): eyes round the camp, and a man filling in a form. One clock; everything on it is a sum of the time.
//
// CO-OP: the host keeps all of it and says how it stands (`th`, a few times a second); what happens once goes out as `thw`, and a guest's F
// comes to the host as `thf`.

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { navClearance, navNearestOpen, navRoute } from '../enemies/nav.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { unaware } from '../enemies/patrol.js';
import { BEAST_KIT, BEAST_TYPES, isBeast } from '../data/beasts.js';
import { buildBeast } from '../beasts/model.js';
import { posture } from '../beasts/pose.js';
import { CRASH, POSES, mind, quitField, wrong } from '../beasts/brain.js';
import { craftMesh } from '../world/craft/index.js';
import { partnerStand } from '../net/partner.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { bark } from '../fx/barks.js';
import { burst } from '../fx/particles.js';
import { puff, sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { rng } from '../world/shapes.js';
import { AFTER, CAGES, FOREMAN, LAMP, QUIT, RAM, SNARE, SURVEYOR, TRACKER } from '../data/thane-quests.js';
import { CAMP } from '../data/zone-thane.js';
import { DRESS, trapperDress } from '../data/thane-dress.js';
import { castFigure, stepFigure } from './cast.js';
import { soon, placed } from './soon.js';
import { EXTRAS, STEPS, nearestHero, questStep } from './zone-quests.js';
import { sendQuestFoes, zoneTier } from './zone-fights.js';
import { alsoEye, fewerBeats, raiseIt, watchHot } from './kheldar-watch.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'thane', PI = Math.PI;
const C = { on: false, t: 0, root: null, step: null, taken: 0, hung: [], runs: [], L: null, beam: null, pens: null, loose: null, hits: 0, broke: -1, horn: null, saw: null, show: null, cast: null, eyes: null, seen: 0, dim: 0, vel: [], sent: 0, over: false };
const host = () => net.role !== 'guest' || !connected();
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
export const theyLeft = () => C.on && (finished('worth') || C.over);
export const huntNow = () => ({ taken: C.taken, hung: C.hung.length, runs: C.runs.length, lamp: C.L && { ...C.L }, loose: C.loose, hits: C.hits, horn: C.horn, show: C.show ? C.show.t : null, seen: C.seen, dim: C.dim, gone: theyLeft(), pens: C.pens ? C.pens.map(p => !!p.F && p.F.visible) : [] });   // (tests)
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const party = () => [playerPos(), ...(net.role === 'host' && connected() ? partnerStand().map(P => P.pos) : [])];
const far = (H, x, z) => Math.min(...H.map(h => Math.hypot(h.x - x, h.z - z)));
const byNid = (nid) => nid == null ? null : enemies.find(e => e.nid === nid && !e.dead) || null;
const floor = (x, z, y) => groundAt(x, z, (y || 0) + 0.8);
const drop = (e) => { const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } };
const pickOne = (l) => l[Math.random() * l.length | 0];
/* once, on every screen: here, and to the others */
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'thw', k }); }
const say = (who, line) => comms({ who, say: line }, { now: true, talk: true });   // (the host's comms go to every screen: game/story.js)

/* ---------------- the snare ---------------- */
const snares = () => finished('snares') || !!questStep('snares');
const under = (e, me, r) => unaware(e) && !isBeast(e) && !e.quits && me.y - e.group.position.y > SNARE.high && Math.hypot(e.group.position.x - me.x, e.group.position.z - me.z) < r;
const below = (me, r) => { let out = null, bd = r; for (const e of enemies) if (under(e, me, r)){ const d = flat(e.group.position, me); if (d < bd){ bd = d; out = e; } } return out; };
function snared(nid, from){   // the host's: he is gone from the ground
  const e = byNid(nid); if (!e || !unaware(e) || isBeast(e) || from.y - e.group.position.y < SNARE.high - 1) return;
  const g = e.group.position, d = flat(g, from) || 1, k = Math.min(1, 1.7 / d), x = from.x + (g.x - from.x) * k, z = from.z + (g.z - from.z) * k, beat = e.beat, at = { x: g.x, z: g.z };
  drop(e); C.taken++; C.sent = 0; if (C.L && C.L.nid === nid) C.L.done = true;
  all('hang', { x, z, y: from.y, ty: e.type }); const left = enemies.filter(o => o.beat === beat && beat != null && unaware(o) && !o.quits);
  left.forEach((o, i) => { o.patrol.look = { ...at, t: SNARE.stare + i * 0.4 }; });
  if (left.length === 1){ all('bark', { n: left[0].nid, s: pickOne(SNARE.last) }); C.runs.push({ e: left[0], t: -SNARE.stare }); } else if (left.length) all('bark', { n: left[0].nid, s: pickOne(SNARE.left) });
}
/* somebody who has had enough: off through the trees, and nobody sees him go */
function sendHome(e){ e.quits = true; e.hired = true; e.beat = null; e.zq = null; e.state = 'chase'; e.st = 0; e.patrol = { pts: [[e.group.position.x, e.group.position.z]], k: 0, dir: 1, wait: 0, pause: 9, spd: SNARE.run, face: null, sweep: 0.3, period: 2, look: null, alert: false }; }
function runners(dt, H){
  for (let i = C.runs.length - 1; i >= 0; i--){
    const r = C.runs[i], e = r.e, g = e.group.position; if (e.dead || !enemies.includes(e) || (!e.quits && !unaware(e))){ C.runs.splice(i, 1); continue; }
    if ((r.t += dt) < 0) continue; if (!e.quits) sendHome(e);
    if ((r.way = (r.way || 0) - dt) <= 0){
      r.way = 2; const h = H.reduce((b, h) => flat(h, g) < flat(b, g) ? h : b), a = Math.atan2(g.x - h.x, g.z - h.z);
      for (let k = 0; k < 9; k++){ const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = g.x + Math.sin(b) * 20, z = g.z + Math.cos(b) * 20; if (navClearance(x, z) < 0.8) continue; const w = navRoute(g.x, g.z, x, z, 0, 5000); if (w){ Object.assign(e.patrol, { pts: [[g.x, g.z], ...w], k: 1, dir: 1, wait: 0 }); break; } }
    }
    if (r.t > SNARE.gone && (far(H, g.x, g.z) > 24 || r.t > SNARE.gone * 2)){ drop(e); C.runs.splice(i, 1); }
  }
}
const ROPE_MAT = new THREE.MeshStandardMaterial({ color: 0xa89468, roughness: 1 });
function hang({ x, z, y, ty }){
  const F = castFigure('TRAPPER', trapperDress(ty), { scene: true, empty: true }), g = F.g, rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, -0.5, 0), ROPE_MAT); rope.position.set(x, y - 0.05, z); C.root.add(g, rope);
  C.hung.push({ g, rope, x, z, y, y0: floor(x, z, 0) + 1.9, t: 0, k: Math.random() * 6 }); if (C.hung.length > SNARE.keep){ const o = C.hung.shift(); C.root.remove(o.g); C.root.remove(o.rope); }
  bark(g, pickOne(SNARE.cry)); sfx(220, 0.35, 'sawtooth', 0.04, 880); event('whirl', V3(x, y, z)); SFX.dash(); burst(V3(x, floor(x, z, 0) + 0.2, z), 0xa89468, 10, 4, 3, 0.6);
}
function drawHung(dt){
  const me = playerPos();
  for (const h of C.hung){
    h.t += dt; h.g.visible = h.rope.visible = Math.hypot(h.x - me.x, h.z - me.z) < 70; if (!h.g.visible) continue;
    const u = smooth(h.t / SNARE.rise), end = h.y - 1.5, foot = h.y0 + (end - h.y0) * u + Math.sin(h.t * 5) * 0.25 * Math.exp(-h.t * 1.2), sw = 0.1 + 0.5 * Math.exp(-h.t * 0.5), a = Math.sin(h.t * 1.7 + h.k) * sw, b = Math.sin(h.t * 1.3 + h.k * 2) * sw * 0.7;   // (by one foot, and cross about it)
    const L = h.y - foot; h.rope.scale.y = L; h.rope.rotation.set(b, 0, a); h.g.position.set(h.x + Math.sin(a) * L, foot, h.z - Math.sin(b) * L); h.g.rotation.set(PI + b, h.k + h.t * 0.25 * Math.sin(h.t * 0.4 + h.k), a);
  }
}
STEPS.snare = {
  begin(s){ C.step = s; C.taken = 0; }, end(){ C.step = null; }, step: (dt, H, s) => C.taken >= s.n, guest(){},
  words: (s) => s.task + ' · ' + Math.min(s.n, C.taken) + ' / ' + s.n,
  marks(){ const me = playerPos(), l = enemies.filter(e => unaware(e) && !isBeast(e) && !e.quits && flat(e.group.position, me) < 60).map(e => ({ x: e.group.position.x, z: e.group.position.z, kind: 'obj' })); return l.length ? l : SNARE.at.map(([x, z]) => ({ x, z, kind: 'obj' })); },
};

/* ---------------- the one who looks up ---------------- */
function speeds(H, dt){ H.forEach((h, i) => { const v = C.vel[i] ||= { x: h.x, z: h.z, s: 0 }, now = Math.hypot(h.x - v.x, h.z - v.z) / dt; v.s += (Math.min(12, now) - v.s) * Math.min(1, dt * 7); v.x = h.x; v.z = h.z; }); }
STEPS.lamp = {
  begin(s){ C.step = s; C.L = { nid: null, mode: 'walk', t: 0, v: 0, rest: 0.5, done: false }; }, end(){ C.step = null; const e = C.L && byNid(C.L.nid); if (e && host() && unaware(e)) drop(e); C.L = null; },
  step(dt, H){
    const L = C.L, P = LAMP.path; if (L.done) return true;
    let e = L.nid == null ? null : enemies.find(e => e.nid === L.nid); if (e && e.dead) return true;   // (or he was beaten: that is him seen to)
    if (!e){
      if (L.nid != null){ L.nid = null; L.rest = 4; } if (watchHot() || (L.rest -= dt) > 0 || far(H, P[1][0], P[1][1]) > 80) return false;
      const was = G.waveTotal; G.waveTotal = zoneTier(...P[0]); spawnEnemy('officer', V3(P[3][0], 0, P[3][1]), { keep: true, name: TRACKER, quiet: true }); G.waveTotal = was; e = enemies[enemies.length - 1]; e.callName = TRACKER; e.state = 'chase'; e.st = 0; e.beat = 99; e.hired = true;
      e.group.position.y = floor(P[3][0], P[3][1], 1); e.patrol = { pts: P.map(p => [...p]), k: 2, dir: -1, wait: 0, pause: 1.5, spd: LAMP.spd, face: null, sweep: 0.4, period: 5, look: null, alert: false }; Object.assign(L, { nid: e.nid, mode: 'walk', t: 0, v: 0 }); C.sent = 0; return false;
    }
    if (!unaware(e)){ L.mode = 'fight'; L.v = 0; return false; }
    if (e.hp < e.maxHp - 0.01 || watchHot()){ e.patrol.alert = true; return false; }
    L.t += dt; const g = e.group.position, y = e.group.rotation.y, stop = () => { e.patrol.look = { x: g.x + Math.sin(y) * 4, z: g.z + Math.cos(y) * 4, t: 0.3 }; };
    if (L.mode === 'walk'){ L.v = Math.max(0, L.v - LAMP.drain * dt); if (L.t > LAMP.walk){ L.mode = 'warn'; L.t = 0; } return false; }
    stop(); if (L.mode === 'warn'){ if (L.t > LAMP.warn){ L.mode = 'up'; L.t = 0; } return false; }
    let rate = 0; H.forEach((h, i) => { const s = C.vel[i] ? C.vel[i].s : 0; if (h.y - g.y > 4 && flat(h, g) < LAMP.r && s > LAMP.still) rate = Math.max(rate, LAMP.moving * (0.45 + 0.55 * Math.min(1, s / 5))); });
    L.v = clamp(L.v + (rate || -LAMP.drain) * dt, 0, 1);
    if (L.v >= 1){ say(TRACKER, 'Up! They are UP! They have been up there the whole time!'); e.patrol.alert = true; L.mode = 'fight'; L.v = 0; const h = H.reduce((b, h) => flat(h, g) < flat(b, g) ? h : b); raiseIt(e, h); C.sent = 0; return false; }
    if (L.t > LAMP.up){ L.mode = 'walk'; L.t = 0; } return false;
  },
  guest(){},
  words(s){ const m = C.L && C.L.nid != null ? C.L.mode : ''; return m === 'warn' ? 'He is slowing down. Stand still' : m === 'up' ? 'His lamp is on the branches. Do not move' : m === 'fight' ? 'He has seen you' : m === 'walk' ? 'Get over him while he walks, and drop the snare' : s.task; },
  marks(){ const e = C.L && byNid(C.L.nid); return [e ? { x: e.group.position.x, z: e.group.position.z, kind: 'obj' } : { x: LAMP.path[1][0], z: LAMP.path[1][1], kind: 'obj' }]; },
};
alsoEye(() => { const L = C.on && C.L; return L && L.v > 0.02 ? { v: L.v, t: L.v > 0.6 ? 'HE KNOWS' : 'HE HEARD SOMETHING' } : null; });
function drawLamp(){
  const L = C.L, e = L && byNid(L.nid), lit = !!e && (L.mode === 'up' || L.mode === 'warn'); if (C.beam) C.beam.visible = lit; if (!lit) return;
  if (!C.beam){ const cone = new THREE.CylinderGeometry(3.4, 0.12, 30, 20, 6, true).translate(0, 15, 0), P = cone.attributes.position; cone.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: P.count * 3 }, (_, i) => (1 - P.getY((i / 3) | 0) / 30) ** 1.6), 3));   // (it thins to nothing at the top)
    C.beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0xffe6a8, vertexColors: true, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); C.root.add(C.beam); }
  const g = e.group, up = L.mode === 'up' ? 1 : smooth(L.t / LAMP.warn); C.beam.position.set(g.position.x, g.position.y + 1.5, g.position.z); C.beam.rotation.set((1 - up) * 1.2 + Math.sin(C.t * 1.9) * 0.16 * up, g.rotation.y, Math.sin(C.t * 1.3) * 0.2 * up, 'YXZ'); C.beam.scale.y = 0.2 + 0.8 * up;
}

/* ---------------- the cages ---------------- */
const DOOR_MAT = new THREE.MeshStandardMaterial({ color: 0x565a5c, metalness: 0.5, roughness: 0.6 }), PIN_MAT = new THREE.MeshStandardMaterial({ color: 0xd8a040, metalness: 0.4, roughness: 0.4 });
function pens(){
  return CAGES.map((c) => {
    const g = new THREE.Group(), n = Math.round(c.s * 2 / 0.62), bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, c.h - 0.3, 0.09), DOOR_MAT, n + 1), M = new THREE.Matrix4(); for (let i = 0; i <= n; i++) bars.setMatrixAt(i, M.makeTranslation(-c.s + i * c.s * 2 / n, c.h / 2, 0));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(c.s * 2, 0.16, 0.16), DOOR_MAT), pin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.26), PIN_MAT); rail.position.y = pin.position.y = c.h * 0.55; g.add(bars, rail, pin); g.position.set(c.x, 0.3, c.z + c.hz + 0.05); C.root.add(g); return { c, g, pin, F: null };
  });
}
const wear = (b) => { const t = BEAST_TYPES[b]; return { ...t, ...(t.coats.dark || {}) }; };
function drawPens(dt){
  const me = playerPos(), near = Math.hypot(me.x - CAMP[0], me.z - CAMP[1]) < 110; if (!C.pens){ if (!near) return; C.pens = pens(); }
  const Q = questStep('cages'), open = finished('cages') && C.loose == null, small = CAGES.filter(c => !c.big); let built = false;
  for (const p of C.pens){
    const { c, g } = p, fall = open ? 1 : C.loose == null ? 0 : clamp(C.loose - (c.big ? 0 : 0.25 + c.at[0] * 0.012 + 0.2), 0, 0.5) * 2; g.visible = near; g.rotation.x = fall * fall * (PI / 2 - 0.06);
    p.pin.visible = !(open || C.loose != null || (Q && (c.big ? Q.i > 1 : Q.i > 0 || Q.got.includes(small.indexOf(c)))));
    if (!near || !BEAST_KIT.in) continue; const inside = !open && fall < 0.4;
    if (!p.F){ if (!inside || built) continue; built = true; p.F = buildBeast(wear(c.beast)); p.F.position.set(c.x, 0.55, c.z); p.F.rotation.y = c.at[0] * 0.03; C.root.add(p.F); p.y = p.F.rotation.y; }
    p.F.visible = inside; if (!inside || Math.hypot(me.x - c.x, me.z - c.z) > 45) continue;
    const watching = Math.hypot(me.x - c.x, me.z - c.z) < 12; p.F.rotation.y += clamp(wrap((watching ? clamp(Math.atan2(me.x - c.x, me.z - c.z), -0.6, 0.6) : p.y) - p.F.rotation.y), -dt, dt); posture(p.F, dt, watching ? POSES.look : c.beast === 'longarm' ? POSES.sit : C.t % 9 < 4 ? POSES.easy : POSES.prowl, 5, () => 0.52);
  }
}
/* one of the five, out and after the people it knows */
function letOut(type, x, z, o = {}){
  const q = { x, z }; navNearestOpen(x, z, 0, 4, q); const e = spawnEnemy(type, V3(q.x, 0, q.z), { coat: 'dark', pack: 9900, packN: 3, quiet: true }); if (!e) return null;
  e.st = 0; e.state = 'beast'; e.called = true; e.group.position.y = floor(q.x, q.z, 1); mind(e).home = { x: CAMP[0], z: CAMP[1] }; return Object.assign(e, o);
}
const theirs = (id) => enemies.filter(e => e.zq === id && !e.dead && !e.quits && !isBeast(e));
STEPS.loose = {
  begin(s){ C.step = s; C.loose = 0; C.out = false; C.look = 0; SFX.land(0.6); event('topple', V3(CAMP[0] + 12, 1, CAMP[1] - 16)); G.shake = Math.max(G.shake, 0.3); },
  end(){ C.step = null; C.loose = null; if (host()) for (const e of enemies) if (e.penned && !e.dead) quitField(e); },
  step(dt, H, s, a){
    if (!C.out && C.loose > 0.45){ C.out = true; if (BEAST_KIT.in) for (const c of CAGES) letOut(c.beast, c.x, c.z + c.hz + (c.big ? 3 : 2.2), { penned: true, freed: true, sootheT: 1e9 }); sendQuestFoes(a.id, finished('snares') ? s.foes.slice(0, 4) : s.foes, [CAMP[0], CAMP[1] + 9]); }   // (the ones already up in the nets are not there to be sent)
    if (!C.out) return false; const L = theirs(a.id);
    if ((C.look -= dt) <= 0){ C.look = 1.5; for (const e of enemies) if (e.penned && !e.dead && L.length){ const M = mind(e); if (!M.tgt || M.tgt.kind !== 'foe') wrong(e, 'foe', L.reduce((b, o) => flat(o.group.position, e.group.position) < flat(b.group.position, e.group.position) ? o : b)); } }
    if (C.loose > 45 && L.length) for (const e of L){ sendHome(e); C.runs.push({ e, t: 0 }); }
    return !L.length && C.loose > 4;
  },
  guest(){}, words: (s, a) => s.task + (C.loose > 1.5 && theirs(a.id).length ? ' · ' + theirs(a.id).length + ' left' : ''), marks: () => [{ x: CAMP[0], z: CAMP[1], kind: 'obj' }],
};

/* ---------------- the machine ---------------- */
const [FX, FZ] = RAM.at;
function saw(){
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x8c9298, metalness: 0.6, roughness: 0.45 }), hub = new THREE.MeshStandardMaterial({ color: 0x9a3a2a, roughness: 0.7 }), teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.1, 3).translate(0, 7, 0), steel, 30), M = new THREE.Matrix4();
  for (let i = 0; i < 30; i++) teeth.setMatrixAt(i, M.makeRotationZ(i / 30 * PI * 2)); const wheel = new THREE.Group(); wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 0.24, 40).rotateX(PI / 2), steel), teeth, new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.9, 16).rotateX(PI / 2), hub)); wheel.traverse(o => { o.castShadow = true; });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.5, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false })); lamp.position.set(FX, 10.6, FZ - 0.7); g.add(wheel, lamp); C.root.add(g); return { g, wheel, lamp };
}
function machine(dt){
  const me = playerPos(), d = Math.hypot(me.x - FX, me.z - FZ); if (!C.saw){ if (d > 190) return; C.saw = saw(); } const S = C.saw, dead = finished('feller') || C.broke >= 0, t = C.broke >= 0 ? C.broke : 99; S.g.visible = d < 200;
  if (C.broke >= 0) C.broke += dt; S.lamp.visible = !dead || (t < 1.6 && Math.sin(t * 40) > 0);
  if (!dead){ S.wheel.position.set(FX, 7.4, FZ - 22); S.wheel.rotation.set(0, 0, C.t * 0.7); }
  else { const k = clamp((t - 0.7) / 0.7, 0, 1), y = 7.4 - 5.9 * k * k; S.wheel.position.set(FX, y, FZ - 22 - k * 3); S.wheel.rotation.set(-1.28 * k * k, 0, 0.7 + Math.min(t, 0.7) * 5); if (k >= 1 && !S.down){ S.down = true; if (t < 3){ G.shake = Math.max(G.shake, 0.5 * clamp(1 - d / 60, 0, 1)); SFX.land(1); burst(V3(FX, 0.4, FZ - 25), 0x9a8a70, 30, 12, 5); } } }
  if (d < 120 && (dead || C.hits) && (S.puff = (S.puff || 0) - dt) <= 0){ S.puff = dead ? 0.3 : 0.7 / C.hits; const r = Math.random; puff(V3(FX + (r() - 0.5) * 6, 9 + r() * 3, FZ + (r() - 0.5) * 6), 0x3a3a3c, 2 + r() * 1.6, 2.6, V3(0.6, 2.4, 0)); if (r() < 0.25 && d < 60) sparks(V3(FX - 5.8, 4 + r() * 4, FZ + (r() - 0.5) * 9), 0xffc060, 6, 7, { life: 0.4 }); }
}
CRASH.on = (e, x, z) => { if (C.on && host() && C.step && C.step.kind === 'ram' && e.nid === C.horn && Math.abs(x - FX) < RAM.hx && Math.abs(z - FZ) < RAM.hz){ C.back = true; all('ram', { n: C.hits + 1, x, z }); } };
STEPS.ram = {
  begin(s){ C.step = s; C.hits = 0; C.horn = null; C.rest = 0; C.back = C.ran = false; }, end(){ C.step = null; const e = host() && byNid(C.horn); if (e){ e.freed = true; quitField(e); } C.horn = null; },
  step(dt, H){
    if (!BEAST_KIT.in) return true; if (C.hits >= RAM.n) return C.broke > 2.6;
    const e = byNid(C.horn);
    if (!e){ if (C.horn != null){ C.horn = null; C.rest = 6; all('word', { a: 'THE GREATHORN IS GONE', b: 'There is another one at the edge of the stumps.', s: 3 }); } if (far(H, ...RAM.at) < 60 && (C.rest -= dt) <= 0){ const o = letOut('greathorn', ...RAM.from, { solo: true }); if (!o) return true; o.hp = o.maxHp = Math.round(o.maxHp * RAM.hp); mind(o).home = { x: RAM.from[0], z: RAM.from[1] }; C.horn = o.nid; C.look = 2; } return false; }
    const M = mind(e); if (M.do === 'charge') C.ran = true; else if (C.ran && M.do === 'hunt'){ C.ran = false; C.back = true; }   // (a run that missed counts too: from beside the machine it would only ever go past it)
    if (C.back && M.do === 'hunt'){ C.back = false; M.do = 'go'; M.t = M.T = 9; M.n = 0; M.pathT = 0; M.spot = { x: RAM.from[0], z: RAM.from[1] }; }   // (it backs off, for another run at you)
    if ((C.look -= dt) <= 0){ C.look = 1; const h = nearestHero(e.group.position, 34); if (h && (M.do === 'graze' || (M.do === 'hunt' && (!M.tgt || M.tgt.kind !== 'hero')))){ wrong(e, 'hero', h); M.tgt = { kind: 'hero', o: h, pos: h.pos, r: 0.45 }; } else if (h && M.do === 'hunt') M.mad = G.gt; }
    return false;
  },
  guest(){}, words: (s) => s.task + ' · ' + C.hits + ' / ' + RAM.n, marks: () => [{ x: RAM.stand[0], z: RAM.stand[1], kind: 'obj' }],
};
function rammed({ n, x, z }){
  C.hits = n; const d = Math.hypot(playerPos().x - x, playerPos().z - z); G.shake = Math.max(G.shake, 0.7 * clamp(1 - d / 40, 0, 1)); event('buckle', V3(x, 3, z)); sfx(90, 0.7, 'sawtooth', 0.08, 40);
  sparks(V3(x, 3, z), 0xffc060, 26, 13, { life: 0.6 }); burst(V3(x, 2.5, z), 0x6a6e74, 24, 11, 6); if (n >= RAM.n){ C.broke = 0; for (let i = 0; i < 4; i++) burst(V3(FX + (i - 1.5) * 3, 7 + i, FZ), i % 2 ? 0xff9a40 : 0x4a4a4c, 26, 13, 7); event('boom', V3(FX, 6, FZ)); }
  showBanner(n >= RAM.n ? 'THE MACHINE STOPS' : n === 1 ? 'IT FELT THAT' : 'SOMETHING HAS COME LOOSE', n >= RAM.n ? 'It is the first quiet up here in nine days.' : 'Again.', n >= RAM.n ? 4 : 1.8, { kicker: 'THE CUTTING' });
}

/* ---------------- they give up ---------------- */
STEPS.quit = {
  begin(s){ C.step = s; C.show = { t: 0, said: 0, run: false }; }, end(){ C.step = null; },
  step(dt, H, s){
    const S = C.show, d = far(H, ...s.at); S.run = d < (S.t > 0 ? QUIT.r : QUIT.near) && !watchHot();
    if (S.run) S.t += dt; for (; S.said < QUIT.lines.length && S.t >= QUIT.lines[S.said][0]; S.said++) say(QUIT.lines[S.said][1], QUIT.lines[S.said][2]);
    if (S.t < QUIT.end) return false; S.run = false; all('word', { a: QUIT.banner[0], b: QUIT.banner[1], s: 5 }); return true;
  },
  guest(dt){ if (C.show && C.show.run) C.show.t += dt; },
  words: (s) => C.show && C.show.t > 0 ? s.task : s.wait, marks: (s) => C.show && C.show.t > 0 ? [] : [{ x: s.at[0], z: s.at[1], kind: 'obj' }],
};
const [CX, CZ] = CAMP, [LX, LZ] = QUIT.land, RAMP = [LZ - 11.4, LZ - 7.4], SCALE = 0.55;
// who is on: where each stands, which way he looks, when he goes; and what comes out of the trees to look at them: [from, to]
const MEN = [
  { who: SURVEYOR, dress: DRESS.tille, x: CX + 1.7, z: CZ + 2.6, to: FOREMAN }, { who: FOREMAN, dress: trapperDress('officer'), x: CX - 1.6, z: CZ + 2.8, to: SURVEYOR },
  ...[[-5.4, -1.2, 'blaster'], [5.2, -0.6, 'grunt'], [1.8, -4.8, 'grunt'], [-2.8, -4.6, 'blaster']].map(([x, z, ty], i) => ({ who: i ? 'TRAPPER ' + i : 'TRAPPER', dress: trapperDress(ty), x: CX + x, z: CZ + z, out: true })),
].map((m, i) => ({ ...m, go: QUIT.walk + (m.out ? i * 0.7 : 2.6 + i * 0.8) }));
const WILD = [
  { b: 'greathorn', from: [CX + 35, CZ + 4.6], to: [CX + 11.5, CZ + 4.6] }, { b: 'hound', from: [CX - 35, CZ + 4.6], to: [CX - 12, CZ + 5] }, { b: 'hound', from: [CX - 38, CZ + 3.2], to: [CX - 15, CZ + 3.4] }, { b: 'hound', from: [CX - 2.5, CZ - 36], to: [CX - 2.5, CZ - 11.5] },
];
const shipY = (t) => t < QUIT.down[0] ? null : t < QUIT.down[1] ? 3.3 + 130 * (1 - smooth((t - QUIT.down[0]) / (QUIT.down[1] - QUIT.down[0]))) : t < QUIT.up[0] ? 3.3 : t < QUIT.up[1] ? 3.3 + 170 * ((t - QUIT.up[0]) / (QUIT.up[1] - QUIT.up[0])) ** 2 : null;
function manAt(m, t){   // from where he stood, to the foot of the ramp, and up it
  const pts = [[m.x, m.z], [LX + (m.x > CX ? 0.7 : -0.7), RAMP[0]], [LX + (m.x > CX ? 0.5 : -0.5), RAMP[1]]]; let left = Math.max(0, t - m.go) * QUIT.pace, [x, z] = pts[0], yaw = null; const go = left > 0;
  for (let i = 1; i < 3 && left > 0; i++){ const d = Math.hypot(pts[i][0] - x, pts[i][1] - z), k = Math.min(1, left / d); yaw = Math.atan2(pts[i][0] - x, pts[i][1] - z); x += (pts[i][0] - x) * k; z += (pts[i][1] - z) * k; left -= d; }
  return { x, z, yaw, go, in: go && left > 0, y: smooth((z - RAMP[0]) / (RAMP[1] - RAMP[0])) * 1.9 };
}
const there = ({ m }) => placed(m.who, m.dress, C.root, m.x, floor(m.x, m.z, 1), m.z, 0, { scene: true, empty: !m.out });
function carrier(){ const g = craftMesh('dropship', { color: 0x7c7e74, color2: 0x4a4c46 }, true); g.scale.setScalar(SCALE); const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 4.6), DOOR_MAT); ramp.position.set(0, -2.35 / SCALE, (RAMP[0] + 2 - LZ) / SCALE); ramp.scale.setScalar(1 / SCALE); ramp.rotation.x = -0.45; g.add(ramp); g.userData.ramp = ramp; C.root.add(g); return g; }
function stage(dt){
  const S = C.show; if (!S || (!(S.t > 0) && !C.step)) return; const me = playerPos(), t = S.t, y = shipY(t), d = Math.hypot(me.x - CX, me.z - CZ); if (t > QUIT.end && !S.run) S.t += dt;
  if (!C.cast){ if (d > 110) return; C.cast = { men: MEN.map(m => ({ m, F: null })), wild: BEAST_KIT.in ? WILD.map(w => ({ w, g: null })) : [], ship: null }; } let built = false; const A = C.cast;
  for (const a of A.men){
    const m = a.m; if (!soon(a, there, d, 100)) continue;
    const F = a.F, g = F.g, q = manAt(m, t); g.visible = !q.in && t < QUIT.up[0] && d < 100; if (!g.visible) continue;
    g.position.x = q.x; g.position.z = q.z; F.walking = q.go; const line = QUIT.lines.findLast(l => t >= l[0]); F.talk = !!line && line[1] === m.who && t - line[0] < 1.5 + line[2].length * 0.055;
    const other = m.to && MEN.find(o => o.who === m.to); if (q.go){ g.rotation.y += wrap(q.yaw - g.rotation.y) * Math.min(1, dt * 7); F.look = null; } else F.look = m.out || (t > 19 && t < 24) ? { x: m.x + (m.x - CX) * 4, z: m.z + (m.z - CZ) * 4 } : { x: other.x, z: other.z };
    if (d < 60) stepFigure(F, dt); if (q.y > 0.02) g.position.y = floor(q.x, q.z, 0) + q.y;
  }
  for (const [i, a] of A.wild.entries()){
    const w = a.w; if (!a.g){ if (built || t < QUIT.out[0] - 8 + i) continue; built = true; a.g = buildBeast(wear(w.b)); C.root.add(a.g); }
    const g = a.g, k = smooth((t - QUIT.out[0] - i * 0.8) / (QUIT.out[1] - QUIT.out[0])) * (1 - smooth((t - QUIT.turn - i * 0.6) / 9)), x = w.from[0] + (w.to[0] - w.from[0]) * k, z = w.from[1] + (w.to[1] - w.from[1]) * k, back = t > QUIT.turn + i * 0.6; g.visible = k > 0.01 && d < 110; if (!g.visible) continue;
    const face = back ? Math.atan2(w.from[0] - w.to[0], w.from[1] - w.to[1]) : Math.atan2(CX - x, CZ - z), go = Math.hypot(x - g.position.x, z - g.position.z) > dt * 0.4; g.rotation.y = g.userData.set ? g.rotation.y + clamp(wrap(face - g.rotation.y), -dt * 2.4, dt * 2.4) : face; g.userData.set = true; g.position.set(x, floor(x, z, 1), z); if (d < 60 && !player.downed && me.y < 4){ const r = w.b === 'greathorn' ? 2.6 : 1.3, dx = me.x - x, dz = me.z - z, l = Math.hypot(dx, dz); if (l < r){ const k = Math.min(r - l, dt * 6) / (l || 1); me.x += (l ? dx : 1) * k; me.z += dz * k; } }   // (it walks its own way, and moves you out of it)
    posture(g, dt, go ? POSES.easy : POSES.look, 5, floor);
  }
  if (y != null){
    if (!A.ship) A.ship = carrier(); A.ship.visible = true; A.ship.position.set(LX, y, LZ + (t > QUIT.up[0] ? 90 * ((t - QUIT.up[0]) / (QUIT.up[1] - QUIT.up[0])) ** 2 : 0)); A.ship.userData.ramp.visible = t > QUIT.down[1] - 1 && t < QUIT.up[0]; A.ship.rotation.x = t > QUIT.up[0] ? -0.25 * smooth((t - QUIT.up[0]) / 4) : 0;
    if ((S.hum = (S.hum || 0) - dt) <= 0 && d < 90){ S.hum = 1.1; sfx(58, 1.5, 'sawtooth', 0.045, t < QUIT.up[0] ? 48 : 96); } if (y < 16 && Math.random() < dt * 14){ const a = Math.random() * 6.28; puff(V3(LX + Math.cos(a) * 8, 0.4, LZ + Math.sin(a) * 9), 0xb8a88e, 1.6, 0.9, V3(Math.cos(a) * 5, 0.4, Math.sin(a) * 5)); }
    if (y < 9 && me.y < 6 && !player.downed){ const dx = me.x - LX, dz = me.z - LZ, l = Math.hypot(dx, dz); if (l < 10){ const k = Math.min(10 - l, dt * 9) / (l || 1); me.x += (l ? dx : 1) * k; me.z += dz * k; } }   // (nobody stands under it)
  } else if (A.ship) A.ship.visible = false;
}
function clearCast(){ const A = C.cast; if (!A) return; for (const a of A.men) if (a.F) C.root.remove(a.F.g); for (const a of A.wild) if (a.g) C.root.remove(a.g); if (A.ship) C.root.remove(A.ship); C.cast = null; }
/* the eyes round the camp, more of them with every horn, and the light going */
const EYES = 28, M4 = new THREE.Matrix4(), V = new THREE.Vector3(), SC = new THREE.Vector3(), QT = new THREE.Quaternion();
function drawEyes(dt){
  const Q = questStep('worth'), t = C.show ? C.show.t : 0, n = Q ? Q.i === 0 ? Q.got.length : Q.i === 1 ? 3 : 0 : 0, k = t > QUIT.dark ? Math.max(0, 1 - (t - QUIT.dark) / 6) : 1; if (Q && Q.i < 2 && n > (C.blown || 0)){ const me = playerPos(); event('horn', V3(CX + (me.x - CX) * 0.8, 3, CZ + (me.z - CZ) * 0.8), {}); } C.blown = n; C.seen += (n - C.seen) * Math.min(1, dt * 0.9); if (C.seen < 0.01) C.seen = 0; C.dim = Math.min(0.72, C.seen * 0.24) * k;
  if (!C.seen || Math.hypot(playerPos().x - CX, playerPos().z - CZ) > 120){ if (C.eyes) C.eyes.m.visible = false; return; }
  if (!C.eyes){ const R = rng(717), at = Array.from({ length: EYES * 3 }, (_, i) => { const a = R() * 6.28, r = 32 + R() * 9; return { x: CX + Math.sin(a) * r, z: CZ + Math.cos(a) * r, a, y: R() < 0.25 ? 2.4 + R() * 1.4 : 0.7 + R() * 0.5, k: R() * 9, g: Math.floor(i / EYES) }; }); C.eyes = { at, m: new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffd46a, toneMapped: false, fog: false }), at.length * 2) }; C.eyes.m.frustumCulled = false; C.root.add(C.eyes.m); }
  C.eyes.m.visible = true; C.eyes.at.forEach((e, i) => { const on_ = clamp((C.seen - e.g) * 1.6, 0, 1) * k, s = 0.085 * on_ * (e.y > 2 ? 1.5 : 1), shut = (C.t * 0.23 + e.k) % 1 < 0.035 ? 0.08 : 1, w = e.y > 2 ? 0.3 : 0.14; for (const j of [0, 1]) C.eyes.m.setMatrixAt(i * 2 + j, M4.compose(V.set(e.x + Math.cos(e.a) * (j ? w : -w), e.y, e.z - Math.sin(e.a) * (j ? w : -w)), QT, SC.set(s, s * shut, s))); }); C.eyes.m.instanceMatrix.needsUpdate = true;
  if ((C.cry = (C.cry ?? 1) - dt) <= 0){ C.cry = 3.5 + Math.random() * 4; const e = pickOne(C.eyes.at); SFX.beast({ t: BEAST_TYPES[e.y > 2 ? 'greathorn' : 'hound'], group: { position: V3(e.x, 1, e.z) } }, e.y > 2 ? 'snort' : 'howl'); }
}
export const dusk = (me) => C.on ? C.dim * smooth((95 - Math.hypot(me.x - CX, me.z - CZ)) / 45) : 0;   // (0 … 1, how far the light has gone round the camp: game/thane.js)

/* ---------------- F ---------------- */
EXTRAS.unshift({
  pick(){
    if (!C.on || G.zone !== KEY || !snares() || player.downed || G.cutscene || player.ride) return null; const me = playerPos(); if (me.y < SNARE.high) return null;
    const e = below(me, SNARE.reach); if (e) return { words: SNARE.verb, tap(){ if (host()) snared(e.nid, me); else send({ t: 'thf', n: e.nid, x: me.x, y: me.y, z: me.z }); } };
    return below(me, SNARE.near) ? { words: 'WAIT TILL HE IS UNDER YOU', tap(){} } : null;   // (a press now would be a power, and give you away)
  },
  marks: () => [],
});

/* ---------------- told to everyone ---------------- */
const HEAR = {
  hang, ram: rammed, bark({ n, s }){ const e = byNid(n); if (e) bark(e.group, s); }, word({ a, b, s }){ showBanner(a, b, s || 3, { kicker: 'THANE' }); },
};
on('thw', (m) => { if (net.role === 'guest' && C.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('thf', (m) => { if (net.role !== 'host' || !C.on || ![m.x, m.y, m.z].every(Number.isFinite)) return; const e = byNid(m.n); if (e && Math.hypot(e.group.position.x - m.x, e.group.position.z - m.z) < SNARE.reach + 3) snared(m.n, m); });
const r2 = (n) => Math.round(n * 100) / 100;
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; const L = C.L; C.sent = L || (C.show && C.show.run) ? 0.15 : 1.2;
  send({ t: 'th', n: C.taken, h: C.hits, l: L && L.nid != null ? [L.nid, L.mode, r2(L.t), r2(L.v)] : null, s: C.show ? [r2(C.show.t), C.show.run ? 1 : 0] : null });
}
on('th', (d) => {
  if (net.role !== 'guest' || !C.on) return; C.taken = d.n; C.hits = d.h; if (C.L){ if (d.l){ const [nid, mode, t, v] = d.l; Object.assign(C.L, { nid, mode, t, v }); } else C.L.nid = null; }
  if (d.s){ const S = C.show ||= { t: 0, run: false }; if (Math.abs(S.t - d.s[0]) > 0.35) S.t = d.s[0]; S.run = !!d.s[1]; }
});

export function startHunt(onNow){
  Object.assign(C, { on: onNow, t: 0, root: null, step: null, taken: 0, hung: [], runs: [], L: null, beam: null, pens: null, loose: null, hits: 0, broke: -1, horn: null, saw: null, show: null, cast: null, eyes: null, seen: 0, dim: 0, vel: [], sent: 0, over: false, rest: 0, out: false }); if (!onNow) return;
  C.root = new THREE.Group(); C.root.name = 'thane-hunt'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); if (finished('worth')) fewerBeats(AFTER.beats);
}
/* once a frame (game/thane.js) */
export function updateHunt(dt){
  if (!C.on) return; C.t += dt; if (C.loose != null) C.loose += dt;
  if (host()){ const H = party(); speeds(H, dt); if (C.runs.length) runners(dt, H); }
  if (C.L && !host()) C.L.t += dt;
  drawHung(dt); drawLamp(); drawPens(dt); machine(dt); stage(dt); drawEyes(dt); tell(dt);
  if (C.show && C.show.t >= QUIT.end) C.over = true; if (C.show && C.show.t >= QUIT.gone){ clearCast(); C.show = null; fewerBeats(AFTER.beats); }
}
