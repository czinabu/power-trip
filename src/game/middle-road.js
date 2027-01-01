// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MIDDLE OF THE ROAD, played (data/middle-road.js has the rules, the words and the lenses; the ground is world/arenas/recuts/middle-road.js).
//   roadfire    from wreck to wreck when you say so. A ditch lights up, and then it fires: be on that side of them. Later it is both, and one
//               side has to be held off with a plate torn up out of the road. Inside a wreck, One's guards come after them
//   roadlamp    no more wrecks: the blade out, the lamp lit, all nine round you, and they stop shooting when they can see. 'roadkast'
//   roadfield   on to the ship, and what happens to the sky: 'roadend'

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase, bladeLit } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { oilLamp } from '../world/arenas/farmhouse.js';
import { holdPoolLight, releasePoolLight, flashLight } from '../fx/lights.js';
import { crowdOf, FOLK_CLIPS, CELL } from '../fx/crowd.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { fireBolt } from '../enemies/bolts.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { CHOIR } from '../data/factions.js';
import { SQUAD } from '../data/allies.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { shareChapter, following } from './chapter-wire.js';
import { heroes } from './twists/kit.js';
import { partnerStand } from '../net/partner.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { answer, storyWords } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import * as OWN from '../data/middle-road.js';
import * as KNIGHTS from '../data/knight-middle.js';
import { SIX, told } from '../data/knight-road.js';

const { ROAD_ID, HUD, FIRE, GUARDS, LAMP } = OWN; let { WORDS, MEET, END } = OWN;
// (the Knight's, when it is the Knight who walks them: data/knight-middle.js)
const tell = (def) => { ({ WORDS, MEET, END } = told(OWN, KNIGHTS, def.id === KNIGHTS.KNIGHT_MIDDLE, storyWords)); };

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindRoad(api){ API = { ...API, ...api }; }
const TAG = 'road', P = CUT_SPOTS.middle, KAST = 'GENERAL KAST', ONE = 'THE FIRST BLADE', TOVE = 'TOVE', CLERK = 'THE CLERK', SCENES = ['roadkast', 'roadend'], KINDS = ['roadfire', 'roadlamp', 'roadfield'], STILL = 0.0009, _p = new THREE.Vector3(), LAST = P.wrecks.length - 1;
const FRESH = () => ({ on: false, st: '', t: 0, i: -1, said: {}, kids: [], who: {}, mark: null, markAt: null, lead: 0, leg: 0, lie: 0, nerve: 0, falls: 0, fell: 0, sent: false, V: { p: 'rest', t: 0, side: 1, n: 0, shotT: 0, hit: 0, last: 0 }, plate: null, plateT: 0, plateRest: 0, lines: null, hits: [], lamp: null, light: null, lit: 0, carry: false, litT: 0, up: 0 });
let N = FRESH();
export const roadState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k), floor = (x, z) => groundAt(x, z, 1.4);
const way = () => answer('bex') || 'carried', home = () => answer('tove') === 'back', clerk = () => answer('clerk') === 'dragged', mid = () => N.lead - 1.3;
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], floor(at[0], at[1]), API.color(), 1.3)) : null; }

/* ---------- the nine, two and two, and whoever else is walking with them ---------- */
function brood(){
  for (const q of N.kids) scene.remove(q.m);
  N.kids = NINE.map((K, n) => { const q = { K, n, m: nineChild(K), anim: {}, to: null, yaw: 0, cower: STILL, pace: 3.2 }; scene.add(q.m); if (K.id === 'bex' && way() === 'taught') nineEyes(q.m); if (K.id === 'dov' && way() === 'carried') nineHands(q.m); return q; });
}
const row = (n) => [(n % 2 ? 1 : -1) * (n === 8 ? 0 : 0.4), -0.15 - Math.floor(n / 2) * 0.64];
const at = (q, x, z, yaw) => { q.to = null; q.yaw = yaw; q.m.position.set(x, floor(x, z), z); q.m.rotation.set(0, yaw, 0); };
const go = (q, x, z, yaw) => { q.to = [x, z]; q.yaw = yaw; };
function stepKid(q, dt){
  const p = q.m.position; let face = q.yaw;
  if (q.to){ const dx = q.to[0] - p.x, dz = q.to[1] - p.z, d = Math.hypot(dx, dz), m = Math.min(d, q.pace * dt); if (d > 0.03){ p.x += dx / d * m; p.z += dz / d * m; if (d > 0.25) face = Math.atan2(dx, dz); } else q.to = null; }
  p.y += (floor(p.x, p.z) - p.y) * Math.min(1, dt * 14); q.m.rotation.y = turn(q.m.rotation.y, face, dt * 7); animateCivilian(q.m, q.anim, dt, false, q.cower); q.m.userData.talk = commsSpeaker() === q.K.name;
}
// (the line they walk in, behind `lead`)
function file(now){ N.kids.forEach((q, n) => { const [x, z] = row(n); if (now) at(q, x, N.lead + z, 0); else go(q, x, N.lead + z, 0); }); const rear = N.lead - 3.5; for (const [id, x] of [['tove', -0.55], ['clerk', 0.55]]){ const F = N.who[id]; if (!F) continue; if (now) F.g.position.set(x, floor(x, rear), rear); else F.away = [x, rear]; }
  const S = N.who.six, front = N.lead + 1.15; if (S){ if (now) S.g.position.set(0, floor(0, front), front); else S.away = [0, front]; } }   // (Six in front of them, when it is the Knight who has the ditches)

function fig(id, name, x, z, yaw){ const F = makeFigure(name, x, z, yaw, { scene: true, empty: true }); if (!F) return null; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; F.g.position.y = floor(x, z); return N.who[id] = F; }
const dropWho = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; }, dropAll = () => { for (const id of Object.keys(N.who)) dropWho(id); };
function stepFolk(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ const g = F.g.position; F.talk = sp === F.name;
    if (F.away){ const dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, (F.pace || 3.2) * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; g.y = floor(g.x, g.z); F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else F.away = null; }
    else { F.walking = false; if (F.face != null) F.g.rotation.y = turn(F.g.rotation.y, F.face, dt * 6); } stepFigure(F, dt); }
}

/* ---------- the two ditches. One's people on the right of the road (x below 0), Kast's on the left ---------- */
const bare = (t) => () => { const g = buildEnemyMesh(t, { seed: 3, wear: 0.2, variant: 0 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); return g; };
function lines(){
  if (N.lines) return; const own = SQUAD.roster.jedi[0], looks = { [-1]: { ...ENEMY_TYPES.blaster, ...CHOIR.any, ...CHOIR.blaster }, 1: { model: own.model, color: own.color, eye: own.eye, cloth: own.cloth, scale: own.scale || 1, ranged: true, weapon: own.weapon } };
  N.lines = [-1, 1].map(s => { const n = P.men, t = looks[s], A = crowdOf(t, n, { variant: 0, cell: CELL.near }), B = crowdOf(null, n, { body: bare(t), id: 'road' + s, clips: FOLK_CLIPS, cell: CELL.near }), strip = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff4a2a : 0xff8a4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    strip.position.set(s * (P.lip - 0.5), 0.1, 0); strip.userData.noBake = strip.userData.passThrough = true; strip.renderOrder = 3; scene.add(A.group, B.group, strip); const [z0, z1] = P.ditch;
    return { s, A, B, strip, k: 0, men: Array.from({ length: n }, (_, i) => ({ x: s * (P.lip + 1.6 + (i * 0.618 % 1) * 1.3), z: z0 + (z1 - z0) * (i + 0.5) / n + Math.sin(i * 12.9) * 0.5, lag: (i * 0.381) % 1 })) }; });
}
// up: how many of them have stood up to look (0 none, 1 all of them)
function stepLines(dt){
  if (!N.lines) return; const V = N.V, m = mid(), firing = V.p !== 'rest' && N.st === 'walk';
  for (const L of N.lines){ const hot = firing && (V.side === L.s || V.side === 0); L.k = Math.max(0, Math.min(1, L.k + (hot ? dt * 3 : -dt * 2))); L.strip.position.z = m; L.strip.material.opacity = L.k * (V.p === 'warn' ? 0.45 + 0.25 * Math.sin(G.gt * 26) : 0.5);
    L.A.step(dt); L.B.step(dt); L.men.forEach((q, i) => { const near = Math.abs(q.z - m) < 13, see = N.up > q.lag * 0.9 + 0.05, yaw = Math.atan2(-q.x, m - q.z); if (see){ L.A.hide(i); L.B.set(i, q.x, P.top, q.z, yaw, 'stand'); } else { L.B.hide(i); L.A.set(i, q.x, P.top, q.z, near ? yaw : -L.s * Math.PI / 2, near && L.k > 0.2 + q.lag * 0.4 ? 'stand' : q.lag > 0.6 ? 'aim' : 'duck'); } }); L.A.flush(); L.B.flush(); }
}

/* ---------- the shooting ---------- */
// who is between them and that side? Any of you, or the plate. (A bolt at somebody else's hero is only drawn: each screen judges its own)
const over = (s) => heroes().filter(({ pos: h }) => h.x * s > FIRE.side && Math.abs(h.z - mid()) < 4), held = (s) => N.plateT > 0 && N.plateSide === s;
const zap = (from, to, dmg = FIRE.dmg, short) => { const d = to.clone().sub(from), b = fireBolt(from, d, FIRE.speed, dmg, false, Math.random() < 0.5); if (short){ b.life = d.length() / FIRE.speed; N.hits.push({ t: b.life, at: to.clone(), plate: short === 'plate' }); } };
function volley(s){
  const m = mid(), from = V3(s * (P.lip + 0.6), 1.5, m + (Math.random() - 0.5) * 15), H = over(s), q = H[Math.floor(Math.random() * H.length)], h = q && q.pos; flashLight(0xff7a4a, 5, 8, from, 0.08);
  if (held(s)) zap(from, V3(s * 2.0, 0.5 + Math.random() * 1.6, m + (Math.random() - 0.5) * 3.2), 0, 'plate');
  else if (q){ const to = V3(h.x + (Math.random() - 0.5) * 0.3, h.y + 1.05 + (Math.random() - 0.5) * 0.4, h.z + (Math.random() - 0.5) * 0.4); if (q.local) zap(from, to); else zap(from, to, 0, 'plate'); }
  else { N.V.hit++; zap(from, V3(-s * (0.3 + Math.random()), 0.1, m + (Math.random() - 0.5) * 5), 0, 'road'); }
}
function crossfire(dt){
  const V = N.V, k = N.leg, L = FIRE.legs[k], sides = V.side ? [V.side] : [-1, 1]; V.t += dt;
  if (V.p === 'rest'){ if (V.t < FIRE.rest[k]) return; V.t = 0; V.p = 'warn'; V.hit = 0; const both = V.n === 0 && L.first || Math.random() < L.both; V.side = both ? 0 : V.last === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() < 0.72 ? -V.last : V.last; if (V.side) V.last = V.side; V.n++;
    if (!commsBusy() || N.volleys < 4 || both && !N.toldBoth){ if (both) N.toldBoth = true; say(both ? WORDS.both : V.side > 0 ? WORDS.left : WORDS.right); } N.volleys = (N.volleys || 0) + 1; for (const s of V.side ? [V.side] : [-1, 1]) SFX.knock(V3(s * P.lip, 1.4, mid()), 'metal', 0.8); return; }
  if (V.p === 'warn'){ if (V.t >= FIRE.warn[k]){ V.p = 'fire'; V.t = 0; V.shots = 0; V.shotT = 0; } return; }
  V.shotT -= dt; while (V.shotT <= 0 && V.shots < FIRE.bolts){ V.shotT += FIRE.every; V.shots++; for (const s of sides) volley(s); }
  if (V.hit >= 3 && !N.lie){ N.lie = FIRE.lie; N.nerve++; N.fell++; G.shake = Math.max(G.shake, 0.25); if (N.nerve < FIRE.nerve) say(WORDS.fell[(N.fell - 1) % WORDS.fell.length]); }
  if (V.shots >= FIRE.bolts){ V.p = 'rest'; V.t = 0; }
}
function stepHits(dt){ N.hits = N.hits.filter(q => { if ((q.t -= dt) > 0) return true; sparks(q.at, q.plate ? 0xffd08a : 0xff8a50, 6, 6, { life: 0.4, size: 0.18 }); SFX.knock(q.at, q.plate ? 'metal' : 'stone', 0.5); return false; }); }
const calm = () => { N.V = { p: 'rest', t: 0, side: 1, n: 0, shotT: 0, hit: 0, last: 0 }; };

// a plate torn up out of the road: it stands on whichever side of them nobody is
const open = (was) => { const l = heroes().some(h => h.pos.x < -FIRE.side), r = heroes().some(h => h.pos.x > FIRE.side); return l === r ? was : r ? -1 : 1; };
function plate(dt){
  if (!N.plate){ const m = N.plate = new THREE.Group(), a = new THREE.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.65, metalness: 0.5 }), b = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.7, metalness: 0.5 }), put = (w, h, d, x, y, q) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), q); g.position.set(x, y, 0); g.castShadow = true; m.add(g); };
    put(4.4, 1.9, 0.16, 0, 0, a); put(2.6, 0.7, 0.15, -0.6, 1.25, a); put(1.2, 0.5, 0.15, 1.3, -1.15, a); for (const x of [-1.6, 0, 1.6]) put(0.16, 2.2, 0.28, x, 0, b); put(4.6, 0.14, 0.26, 0, 0.55, b); m.rotation.order = 'YXZ'; m.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); scene.add(m); }
  const m = N.plate; N.plateT = Math.max(0, N.plateT - dt); N.plateRest = Math.max(0, N.plateRest - dt); if (N.plateT > 0 && !following()) N.plateSide = open(N.plateSide); const up = N.plateT > 0 ? 1 : 0; N.plateK = Math.max(0, Math.min(1, (N.plateK || 0) + (up ? dt * 4 : -dt * 2.5))); m.visible = N.plateK > 0.01; if (!m.visible) return;
  N.plateX = (N.plateX ?? 2) + (N.plateSide * 2.05 - (N.plateX ?? 2)) * Math.min(1, dt * 9); m.position.set(N.plateX, -1.2 + 2.55 * N.plateK + Math.sin(G.gt * 3.1) * 0.04, mid()); m.rotation.set(0, Math.PI / 2, Math.sin(G.gt * 2.3) * 0.04); if (Math.random() < dt * 8) sparks(V3(N.plateX, 0.2, mid() + (Math.random() - 0.5) * 4), 0x9aa8c0, 1, 1.5, { life: 0.5, size: 0.14 });
}
function tear(){ N.plateT = FIRE.plate.time; N.plateRest = FIRE.plate.time + FIRE.plate.rest; N.plateSide = open(playerPos().x > 0 ? -1 : 1); torn(); if (once('plate', WORDS.plate)); }
function torn(){ N.plateX = N.plateSide * 2.05; G.shake = Math.max(G.shake, 0.35); SFX.heavy(V3(N.plateX, 0, mid())); sfx(70, 0.7, 'sine', 0.08, 150); for (let i = 0; i < 4; i++) sparks(V3(N.plateX, 0.3, mid() + (i - 1.5)), 0xb8b0a0, 5, 6, { life: 0.6, size: 0.2 }); }

/* ---------- the lamp ---------- */
function lampOn(){ if (!N.lamp){ const tin = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.5, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 0.8 }); N.lamp = oilLamp(tin, dark); N.lamp.g.scale.setScalar(1.15); N.lamp.g.traverse(o => { o.userData.noBake = o.userData.passThrough = o.userData.noOutline = true; }); scene.add(N.lamp.g); } if (!N.light) N.light = holdPoolLight(0xffb668, 0, 16); }
// (it is in the hand of whoever's story this is)
const bearer = () => { const B = following() && partnerStand().find(q => q.slot === 0); return B ? { h: B.pos, y: B.yaw } : { h: playerPos(), y: player.faceYaw }; };
const hand = () => { const { h, y } = bearer(); return V3(h.x + Math.sin(y) * 0.5 + Math.cos(y) * 0.22, h.y + 1.32, h.z + Math.cos(y) * 0.5 - Math.sin(y) * 0.22); };
function stepLamp(dt){
  if (!N.lamp) return; N.lit = Math.min(1, N.lit + dt * 1.2); let p = hand(); if (N.lampBy){ const q = N.lampBy.m, y = q.rotation.y; p = V3(q.position.x + Math.sin(y) * 0.3, q.position.y + 1.02, q.position.z + Math.cos(y) * 0.3); } else if (N.carry && !inHand() && !following()) player.touch = { at: p, elbow: 0.5 };
  N.lamp.g.visible = N.lampBy || N.carry; N.lamp.g.position.set(p.x, p.y - 0.58, p.z); const k = N.lit * (1 + Math.sin(G.gt * 11.3) * 0.035); N.lamp.set(k); if (N.light){ const y = N.lampBy ? N.lampBy.m.rotation.y : bearer().y; N.light.position.set(p.x + Math.sin(y) * 0.7, p.y + 0.4, p.z + Math.cos(y) * 0.7); N.light.intensity = N.lamp.g.visible ? 8 * k : 0; }
}

/* ---------- every frame of the mission ---------- */
function place(i){
  brood(); lines(); dropAll(); calm(); shared.stormStill = false; N.lampBy = null; N.carry = false; N.up = i === 2 ? 1 : 0; N.lead = i ? (i === 1 ? P.wrecks[LAST] + 1.4 : P.meet - 0.5) : P.wrecks[0] + 1.4; N.leg = 0; if (home()) fig('tove', TOVE, 0, N.lead - 3.5, 0); if (clerk()) fig('clerk', CLERK, 0.5, N.lead - 3.5, 0); if (MEET.six) fig('six', SIX, 0, N.lead + 1.15, 0); file(true); if (i === 2){ lampOn(); N.lampBy = N.kids.find(q => q.K.id === 'sefa'); }
}
const share = shareChapter('road', { N: () => N, keys: ['st', 'lead', 'z', 'lie', 'up', 'carry', 'plateSide'], fig: (id, name, x, z, yaw) => fig(id, name, x, z, yaw), drop: dropWho, out: () => [N.V.p, N.V.side, N.V.n, N.plateT, N.lampBy ? 1 : 0],
  into([p, side, n, plateT, by], _, first){
    Object.assign(N.V, { p, side, n }); if (p === 'fire' && N.fired !== n){ N.fired = n; if (!first) N.shots = { n: 0, t: 0, sides: side ? [side] : [-1, 1] }; } if (plateT > 0 && !(N.plateT > 0) && !first) torn(); N.plateT = plateT;
    N.lampBy = by ? N.kids.find(q => q.K.id === 'sefa') : null; if (by || N.carry) lampOn(); if (N.st === 'lamp' && !N.eased){ N.eased = true; atEase(); } } });
// a guest's screen: the same shooting, at this screen's own hero; and a blade lit by the lamp is shot at whoever lit it
function guestRoad(dt){
  const S = N.shots; if (S){ S.t -= dt; while (S.t <= 0 && S.n < FIRE.bolts){ S.t += FIRE.every; S.n++; for (const s of S.sides) volley(s); } if (S.n >= FIRE.bolts) N.shots = null; }
  if (N.i !== 1 || N.st !== 'lamp') return; const from = P.wrecks[LAST] + 1.4, far = Math.max(0, Math.min(1, (N.z - from) / (P.meet - from))); if (far < LAMP.quiet) wide(dt, far); N.litT = bladeLit() ? N.litT + dt : 0; if (N.litT > LAMP.shy){ N.litT = LAMP.shy - 1.2; warned(); }
}
export function updateRoad(dt, def, i){
  if (!def || (def.tells || def.id) !== ROAD_ID) return; if (!N.on){ N.on = true; tell(def); } if (N.i !== i){ const was = N.i; N.i = i; if (was < 0 || i !== was + 1) place(i); }
  if (!(dt > 0)) return; share(dt, def, i); if (following() && !inHand()) guestRoad(dt); N.lie = Math.max(0, N.lie - dt); const low = N.lie > 0; for (const q of N.kids){ q.cower += ((low ? 1 : STILL) - q.cower) * Math.min(1, dt * 8); stepKid(q, dt); } stepFolk(dt); plate(dt); stepHits(dt); stepLines(dt); stepLamp(dt);
}
const kind = (o) => ({ music: () => ({ urgency: 0.2, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }
const by = () => heroes().some(({ pos: h }) => Math.abs(h.z - mid()) < FIRE.near && Math.abs(h.x) < 9);

export const ROADFIRE_KIND = kind({
  cue: 'battle', music: () => ({ urgency: 0.35 + 0.12 * N.leg, danger: N.st !== 'wait', focus: false }),
  begin(o, s){ s.on = true; N.st = 'start'; N.t = 0; N.leg = 0; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (N.mark) pulseMarker(N.mark, dt, G.gt); const k = N.leg, from = P.wrecks[k], to = P.wrecks[k + 1];
    if (N.st === 'start'){ setObjectiveHud({ title: HUD.go, status: '', frac: null }); if (N.t > 0.6 && once('start', WORDS.start)) N.t = 0; else if (N.said.start && N.t > 0.6 && !commsBusy() && once('ready', WORDS.ready)) N.st = 'wait'; return false; }
    if (N.st === 'fight'){ if (!N.sent){ N.sent = true; N.t = 0; let n = 0; API.send(GUARDS[k - 1], () => ({ x: -(P.lip - 2.4) + Math.random(), z: from - 3 + (n++ % 4) * 2.6 })); } const up = hostilesAlive() + G.spawnQueue.length; setMark(null); setObjectiveHud({ title: HUD.fight, status: '', frac: null, warn: up > 0 }); if (up || N.t < 1.5) return false; N.st = 'wait'; N.t = 0; return false; }
    if (N.st === 'wait'){
      if (k === LAST){ setObjectiveHud(null); setMark(null); return N.t > 1 && !commsBusy() && player.grounded; }
      const spot = N.spot = N.spot && N.spot[2] === k ? N.spot : [0, from + 2.4, k]; setMark(spot); setObjectiveHud({ title: HUD.go, status: k + ' OF ' + LAST, frac: k / LAST }); if (home() && k === 1 && !commsBusy()) once('tove', WORDS.tove);
      offerWork({ id: 'roadgo' + k, x: spot[0], z: spot[1], r: 3.4, kind: 'call', what: 'saynow' }); if (takeCall('roadgo' + k)){ setMark(null); N.st = 'walk'; N.t = 0; N.nerve = 0; calm(); N.V.t = FIRE.rest[k] - 0.7; N.V.last = 0; if (k === 0) once('first', WORDS.first); } return false;
    }
    if (N.st === 'back'){ N.lead = Math.max(from + 1.4, N.lead - 5 * dt); for (const q of N.kids) q.pace = 5.4; file(); setObjectiveHud({ title: HUD.back, status: '', frac: null, warn: true }); if (N.lead <= from + 1.4 && N.t > 1.2){ N.st = 'wait'; N.t = 0; for (const q of N.kids) q.pace = 3.2; } return false; }
    // walking
    const V = N.V, open = N.lead < to - 1.2; if (open || V.p !== 'rest') crossfire(dt); const both = V.side === 0 && V.p !== 'rest', close = by();
    if ((k >= 2) && !N.plateRest){ offerWork({ id: 'roadplate', x: 0, z: mid(), r: 16, kind: 'call', what: 'tearplate' }); if (takeCall('roadplate')) tear(); }
    if (!N.lie && close) N.lead = Math.min(to + 1.4, N.lead + FIRE.pace * dt); file();
    setObjectiveHud({ title: HUD.walk, status: N.lie ? HUD.down : V.p === 'rest' ? HUD.quiet : both ? N.plateT > 0 ? HUD.held : HUD.both : V.side > 0 ? HUD.left : HUD.right, frac: Math.max(0, Math.min(1, (N.lead - from - 1.4) / (to - from))), warn: V.p !== 'rest' || N.lie > 0 });
    if (N.nerve >= FIRE.nerve){ N.st = 'back'; N.t = 0; N.lie = 0; N.falls++; calm(); say(WORDS.back); return false; }
    if (N.lead >= to + 1.4 && V.p === 'rest'){ N.leg++; N.t = 0; N.sent = false; calm(); N.plateT = Math.min(N.plateT, 0.5); N.st = GUARDS[k] ? 'fight' : 'wait'; if (N.st === 'fight') N.sent = false; say(WORDS.at[k]); }
    return false;
  },
});
// a lit blade is shot at; and what goes high and wide of a lamp
const warned = () => { const h = playerPos(); for (const s2 of [-1, 1]) zap(V3(s2 * (P.lip + 0.6), 1.5, h.z + (Math.random() - 0.5) * 12), V3(h.x, h.y + 1.1, h.z)); };
function wide(dt, far){ if ((N.V.shotT -= dt) <= 0){ N.V.shotT = 0.16 + far * 1.3 + Math.random() * 0.2; const s2 = Math.random() < 0.5 ? -1 : 1, z = N.z + (Math.random() - 0.5) * 16; zap(V3(s2 * (P.lip + 0.6), 1.5, z), V3(-s2 * 6, 0.1, z + (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4)), 0, 'road'); } }
export const ROADLAMP_KIND = kind({
  cue: 'calm',
  begin(o, s){ s.on = true; N.st = 'bare'; N.t = 0; N.leg = LAST; N.lead = P.wrecks[LAST] + 1.4; calm(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; } if (N.mark) pulseMarker(N.mark, dt, G.gt); const h = playerPos(), at0 = N.spot && N.spot[2] === 'out' ? N.spot : N.spot = [0, P.wrecks[LAST] + 2.6, 'out'];
    if (N.st === 'bare'){ setObjectiveHud({ title: HUD.bare, status: '', frac: null }); if (N.t > 0.7) once('bare', WORDS.bare[way()]); if (N.said.bare && N.t > 1.5 && !commsBusy()){ N.st = 'out'; N.t = 0; } return false; }
    if (N.st === 'out'){ setMark(at0); setObjectiveHud({ title: HUD.out, status: '', frac: null }); offerWork({ id: 'roadout', x: at0[0], z: at0[1], r: 3.4, kind: 'hold', what: 'bladeout', time: 0.9 }); if (takeCall('roadout')){ atEase(); sfx(260, 0.5, 'sine', 0.05, 60); say(WORDS.out); N.st = 'light'; N.t = 0; setMark(null); } return false; }
    if (N.st === 'light'){ setObjectiveHud(null); if (N.t < 0.8 || commsBusy()) return false; lampOn(); N.carry = true; sfx(900, 0.09, 'triangle', 0.03, 1400); say(WORDS.lamp); N.st = 'lamp'; N.t = 0; N.z = N.lead; return false; }
    // all of them round you, and as slow as the smallest
    const from = P.wrecks[LAST] + 1.4, far = Math.max(0, Math.min(1, (N.z - from) / (P.meet - from))), lit = bladeLit(); N.litT = lit ? N.litT + dt : 0; N.carry = !lit; if (!lit && !N.lie) N.z = Math.min(Math.max(N.z, h.z), N.z + LAMP.pace * dt); N.lead = N.z + 1.2;
    N.kids.forEach((q, n) => { const a = n / 9 * Math.PI * 2 + 0.35, r = 1.25 + (n % 2) * 0.35; q.pace = 2.6; go(q, Math.sin(a) * r * 0.95 + Math.max(-3, Math.min(3, h.x)) * 0.6, N.z + Math.cos(a) * r - 0.2, 0); }); for (const [id, x] of [['tove', -0.9], ['clerk', 0.9]]) if (N.who[id]) N.who[id].away = [x, N.z - 2.6]; if (N.who.six) N.who.six.away = [0, N.z - 2.1];
    setMark(P.meetAt); setObjectiveHud({ title: lit ? HUD.lit : HUD.lamp, status: '', frac: far, warn: lit });
    if (lit){ N.up = Math.max(0, N.up - dt); once('lit' + (N.lits = N.lits || 0), WORDS.lit); offerWork({ id: 'roadout2', x: h.x, z: h.z, r: 4, kind: 'hold', what: 'bladeout', time: 0.6 }); if (takeCall('roadout2')){ atEase(); N.lits++; } if (N.litT > LAMP.shy){ N.litT = LAMP.shy - 0.5; N.lie = 1; warned(); } return false; }
    // they go on shooting for a while, high and wide of it, and then they don't
    if (far < LAMP.quiet){ wide(dt, far); if (far > 0.12) once('one', WORDS.one); }
    else { N.up = Math.min(1, N.up + dt * 0.28); if (!commsBusy()) once('hush', WORDS.hush); }
    if (far >= 1 && h.z > P.meet - 1.4 && player.grounded) staged('roadkast'); return false;
  },
});
export const ROADFIELD_KIND = kind({
  cue: 'calm',
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.up = 1; const D = END; N.kids.forEach((q, n) => { const [x, z] = inD(D, D.kids[n]); q.pace = 2.7; go(q, x, z, 0); }); for (const id of ['tove', 'clerk']) if (N.who[id]) N.who[id].away = inD(D, D[id]).slice(0, 2); if (N.who.six) N.who.six.away = inD(D, D.six).slice(0, 2); N.lampBy = N.kids.find(q => q.K.id === 'sefa'); lampOn(); N.carry = false; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; } if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const h = playerPos(), spot = N.spot && N.spot[2] === 'ship' ? N.spot : N.spot = [END.at.x, END.at.z, 'ship']; setMark(spot); setObjectiveHud({ title: HUD.ship, status: '', frac: null }); if (N.t > 1) once('field', WORDS.field); if (Math.hypot(h.x - spot[0], h.z - spot[1]) < 2.4 && player.grounded && N.said.field && !commsBusy()) staged('roadend'); return false;
  },
});

/* ---------- the scenes ---------- */
const inD = (D, [x, z, yaw = 0]) => { const a = inFrame(D.at, x, 0, z, _p); return [a.x, a.z, D.at.yaw + yaw]; };
const lookAll = (at) => { for (const q of N.kids) if (!q.to) q.yaw = Math.atan2(at.x - q.m.position.x, at.z - q.m.position.z); }, faceTo = (F, at) => { F.face = Math.atan2(at.x - F.g.position.x, at.z - F.g.position.z); F.look = V3(at.x, 1.6, at.z); };
const stand = (D, order) => { order.forEach((q, n) => { const [x, z] = inD(D, D.kids[n]); at(q, x, z, 0); }); for (const [id, name] of [['tove', TOVE], ['clerk', CLERK]]) if (id === 'tove' ? home() : clerk()){ const [x, z, y] = inD(D, D[id]); dropWho(id); const F = fig(id, name, x, z, y); if (F) F.face = y; } if (D.six){ const [x, z, y] = inD(D, D.six); dropWho('six'); const F = fig('six', SIX, x, z, y); if (F) F.face = y; } };
sceneBook('roadkast', (_, S) => {
  const D = MEET, first = D.front.map(id => N.kids.find(q => q.K.id === id)), order = [first[1], first[0], ...N.kids.filter(q => !first.includes(q))]; let k = null; atEase(); lampOn(); N.carry = false; N.lampBy = null; N.up = 1; N.lead = P.meet; N.lie = 0; stand(D, order);
  return { D, A: D.at, act(what){ if (what === 'come' && !k){ k = fig('kast', storyWords(D.who) || KAST, ...inD(D, [...D.kast.from, Math.PI])); if (k){ k.away = inD(D, D.kast.to).slice(0, 2); k.pace = 3; } } if (what === 'aside' && k) k.away = inD(D, [-3.6, 4.4]).slice(0, 2); if (what === 'turn' && k) SFX.whoosh && SFX.whoosh(); },
    step(){ const h = playerPos(), sp = N.kids.find(q => q.K.name === S.speaker) || (S.speaker === SIX && N.who.six ? { m: N.who.six.g } : null), kp = k ? k.g.position : V3(h.x, 0, h.z + 4); lookAll(kp); if (k && !k.away) faceTo(k, sp ? sp.m.position : h); for (const id of ['tove', 'clerk', 'six']) if (N.who[id]) N.who[id].look = V3(kp.x, 1.7, kp.z); N.carry = true; if (S.mine) player.touch = { at: hand(), look: sp ? V3(sp.m.position.x, 1.1, sp.m.position.z) : V3(kp.x, 1.7, kp.z), elbow: 0.5 }; },
    end(){ player.touch = null; N.carry = false; dropWho('kast'); } };
});
sceneBook('roadend', (_, S) => {
  const D = END; stand(D, N.kids); atEase(); lampOn(); N.carry = false; N.lampBy = N.kids.find(q => q.K.id === 'sefa'); const back = V3(D.at.x - 1, 6, D.at.z - 30);
  return { D, A: D.at, act(what){ if (what === 'still'){ shared.stormStill = true; sfx(40, 2.6, 'sine', 0.07, 24); } },
    step(){ const h = playerPos(), sp = N.kids.find(q => q.K.name === S.speaker), sky = S.shot === 'sky'; lookAll(sky ? back : h); for (const id of ['tove', 'clerk', 'six']) if (N.who[id]) N.who[id].look = sky ? back : V3(h.x, 1.7, h.z); if (S.mine) player.touch = { look: sky ? back : sp ? V3(sp.m.position.x, 1.1, sp.m.position.z) : V3(h.x, 1.3, h.z + 3) }; },
    end(){ player.touch = null; } };
});

export function clearRoad(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropAll(); for (const q of N.kids) scene.remove(q.m); for (const L of N.lines || []){ scene.remove(L.A.group, L.B.group, L.strip); L.A.dispose(); L.B.dispose(); L.strip.geometry.dispose(); L.strip.material.dispose(); }
  for (const m of [N.plate, N.lamp && N.lamp.g]) if (m) scene.remove(m); if (N.light) releasePoolLight(N.light); shared.stormStill = false; N = FRESH(); player.touch = null;
}
export function skipRoad(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); player.touch = null; N.lie = 0; N.carry = false; N.plateT = 0; calm(); dropWho('kast'); if (k === 'roadfire'){ N.leg = LAST; N.lead = P.wrecks[LAST] + 1.4; file(true); } else N.up = 1; N.st = 'over'; return true; }
export const roadSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const roadApi = { state: roadState, spot: roadSpot, home, clerk, place, words: () => ({ WORDS, MEET, END }) };   // tests (window.GAME.road)
