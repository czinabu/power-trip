// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST ORDER (the Marshal, once, at the last of his bar) — he gives it again, at full strength, and it takes your whole squad.
//   THE ORDER   his arm goes up, and the signal goes out over everyone (at the relay, through the spire). His own men drop where they
//               stand: it burns their chips out. Yours are walked off across the floor, and turn their guns on you
//   YOUR SQUAD  a line of light runs from his hand to each man he holds. Get to one and stay by him a moment, and he shakes it off,
//               and turns his gun on the Marshal. Each one you win back takes a share of what is left of his bar
//   YOU         in the ARC trooper's own story, it reaches for you last (boss/order-reach.js), and the Captain it never takes at all
//   THE END     all of them back: they raise their guns together and bring him to his knees, and the last blow is yours
//               (boss/last-blow.js)
// Nobody is stuck in it: go down, and the nearest of them breaks out of it to get you up; after `most` s he has nothing left and lies
// open, and the fight goes on. With no squad there to turn he makes his last stand instead (boss/marshal.js). The numbers are
// data/marshal-order.js.
//
// CO-OP: the host's move, as his squad is the host's (allies/squad.js). Either hero can win a man back, and every screen shows it
// ('lo', through hooks.fin).

import * as THREE from 'three';
import { G, shared, player, enemies, bolts } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { ORDER as c } from '../data/marshal-order.js';
import { CLEAR } from '../data/stand-clear.js';
import { MARSHAL_BOSS } from '../data/bosses.js';
import { scene } from '../engine/renderer.js';
import { allies, reinforceSquad } from '../allies/squad.js';
import { players } from '../player/players.js';
import { turnTo, hudSay } from './finale.js';
import { rightArm, signalGlow, batonGlow, sendPulse } from './marshal.js';
import { offArmOut } from './free-arm.js';
import { handAt } from './vexis.js';
import { cutClear } from './stand-clear.js';
import { stageCam, stagedOn, killCamKind, lensSees } from '../engine/killcam.js';
import { spotBlocked, spotInHazard, groundAt } from '../world/collision.js';
import { navLineClear, navRoute } from '../enemies/nav.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { storyBeat } from '../game/story.js';
import { hooks } from '../net/run.js';
import { reachFits, reachMine, reachBegin, reachFrame, reachDrop, standRound, standDown } from './order-reach.js';
import { REACH } from '../data/order-reach.js';
import { reply, onReply } from '../game/story-wire.js';
import { S } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';

const VIOLET = MARSHAL_BOSS.signalColor, FREED = 0x7bffae;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const r2 = n => Math.round(n * 100) / 100;
const up = a => a.state !== 'down';

/* the order going on, on this screen, or null
     e: him (or the puppet of him) · host: this screen runs him · at: 'wind' | 'hold' | 'reach' | 'volley' | 'spent' · age: s of that · sent: the ring is out
     men: [{ i: which of the squad, a: him, to: { x, z } where it walks him, k: 0..1 of the way to shaking it off, on: it has him, free, fx }]
     hp0: his bar as it began (host) · next: s to his next ring (host) */
let T = null;

/* ---------------- WHERE it walks them ----------------
   spots spread round him, as far from you and from each other as the floor allows, each with a way to it */
function spots(e, n, y){
  const q = e.group.position, all = [], he = players.filter(p => p.here && !p.down);
  const hx = shared.arenaHalf - 1.6, hz = (shared.arenaHalfZ || shared.arenaHalf) - 1.6;
  for (const r of c.ring) for (let i = 0; i < 24; i++){
    const a = i * Math.PI / 12, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r;
    if (Math.abs(x) > hx || Math.abs(z) > hz || spotBlocked(x, z, 0.9) || spotInHazard(x, z, 1) || Math.abs(groundAt(x, z, y + 0.6) - y) > 0.4) continue;
    all.push({ x, z });
  }
  const out = [];
  while (out.length < n && all.length){
    let best = -1, top = -1e9;
    all.forEach((s, i) => {
      const other = out.length ? Math.min(...out.map(o => flat(o, s))) : 9, you = he.length ? Math.min(...he.map(p => flat(p.pos, s))) : 9;
      const n = Math.min(other, 9) * 1.2 + Math.min(you, 9) - (other < c.apart ? 8 : 0) - (you < c.far ? 6 : 0) + i * 1e-4;
      if (n > top){ top = n; best = i; }
    });
    const s = all.splice(best, 1)[0], from = he[0] ? he[0].pos : q;
    if (navLineClear(from.x, from.z, s.x, s.z, 0, 0.6) || navRoute(from.x, from.z, s.x, s.z, 0)) out.push(s);   // (one you can get to)
  }
  return out;
}

// who goes to which: the way that has them walk the least between them
function shortest(men, at){
  let best = null, top = 1e9;
  const go = (left, got, d) => {
    if (d >= top) return;
    if (!left.length){ top = d; best = got; return; }
    const p = men[got.length].group.position;
    left.forEach((s, k) => go(left.filter((_, j) => j !== k), [...got, s], d + (s ? flat(p, s) : 0)));
  };
  go(at, [], 0);
  return best;
}

/* ---------------- HIS SIDE (the host, or a solo fight) ---------------- */
const net = (e, s, extra) => { if (hooks.fin) hooks.fin({ k: 'lo', n: e.nid, s, ...extra }); };
const squad = () => allies.filter(a => !a.net && a.group && !a.def.own);   // (own: his mind is his own, data/allies.js CAPTAIN)
export const lastOrder = {
  id: 'lastOrder', once: true, alone: true,   // (alone: nobody else is sent in while it runs, game/mission.js)
  // (he never reaches for it himself: it is what the blow that takes him to its share of his bar brings on, boss/finale.js lastMoves)
  can: () => false,
  able: () => squad().length > 0,
  start(e, C, M){
    e.hyper = true;
    reinforceSquad();   // (the ones who are down as well: it gets them up)
    const men = squad().filter(up), at = spots(e, men.length, e.group.position.y);
    M.hp = e.hp;
    while (at.length < men.length) at.push(null);   // (no floor for one of them anywhere: he turns where he stands)
    const list = shortest(men, at).map((s, i) => [allies.indexOf(men[i]), r2(s ? s.x : men[i].group.position.x), r2(s ? s.z : men[i].group.position.z)]);
    dropHisMen(e);
    begin(e, list, true); net(e, 'on', { m: list });
  },
  update(e, C, M, dt){
    if (!T || T.e !== e) return true;
    turnTo(e, C, dt, T.at === 'hold' ? 2 : 4);
    if (T.at === 'wind'){
      e.hpFloor = Math.min(M.hp, e.hp);
      if (T.age >= c.send && !T.sent){ sendIt(); net(e, 'send'); }
      if (T.age >= c.wind) stage('hold');
      return false;
    }
    if (T.at === 'hold') return hold(e, C, M, dt);
    if (T.at === 'reach'){   // (the troopers of the party, each on their own screen, until every one of them has said no)
      e.hpFloor = Math.min(e.hp, share(0));
      if (T.back >= players.filter(p => p.here && !p.down && p.trooper).length || T.age > REACH.most + REACH.after + 4){ standDown(squad()); volley(); net(e, 'volley'); }
      return false;
    }
    if (T.at === 'volley'){
      e.hpFloor = 2; e.hp = Math.max(2, Math.min(e.hp, share(0) * (1 - ss(0.3, c.volley, T.age))));
      if (T.age < c.volley) return false;
      e.hp = 1; T.done = true; net(e, 'done'); return true;   // (and he goes down on his knees: boss/finale.js DEFEAT)
    }
    M.open = true;
    return T.age > c.open;
  },
  end(e){
    e.kneel = 0; e.legMode = null;
    if (!T || T.e !== e) return;
    e.hpFloor = 1;
    if (!T.done) net(e, 'off');
    orderDrop();
  },
};
// his own men, where they stand: nobody is left on the floor but the two of you and your squad. (In the sandbox you put them there: they stay)
function dropHisMen(e){
  if (G.sandbox) return;
  G.spawnQueue.length = 0;
  for (const o of enemies) if (o !== e && !o.dead && !o.converted){
    o.dead = true; o.state = 'fade'; o.st = 0.6; hideIndicators(o);
    burst(V3(o.group.position.x, 1.6, o.group.position.z), VIOLET, 10, 4, 3, 0.7);
  }
  clearShots();
}
function clearShots(){ for (const b of bolts) if (!b.friendly) b.life = 0; }
// what is left of his bar with so many of them still his: the last of it is what your squad takes, all together
const share = (left) => Math.max(2, Math.ceil(T.hp0 * (left + 1) / (T.men.length + 2)));
const heldMen = () => T.men.filter(m => m.on && !m.free);
function hold(e, C, M, dt){
  const left = heldMen(), here = players.filter(p => p.here && !p.down);
  // his bar can only fall as far as the men you have won back have taken it
  e.hpFloor = share(left.length);
  // you are down: the nearest of them breaks out of it, and comes for you
  const fell = players.find(p => p.here && p.down);
  if (fell && left.length && !T.men.some(m => m.free && up(m.a))) free(e, left.reduce((a, b) => flat(b.a.group.position, fell.pos) < flat(a.a.group.position, fell.pos) ? b : a));
  for (const m of left){
    if (m.free) continue;   // (he has just broken out of it)
    const a = m.a, p = a.group.position;
    if (!allies.includes(a) || !up(a)){ m.free = true; continue; }   // (gone from the squad: nothing left to hold)
    const by = here.filter(h => flat(h.pos, p) < c.reach && Math.abs(h.pos.y - p.y) < 1.8);
    m.k = clamp(m.k + (by.length ? dt / c.shake : -dt * c.drain / c.shake), 0, 1);
    const on = here.length ? here.reduce((x, y) => flat(y.pos, p) < flat(x.pos, p) ? y : x) : null;
    a.turn.on = on ? on.pos : null; a.turnT = G.gt + 1;
    if (by.length) a.turnFire = Math.max(a.turnFire, 0.5);   // (with your hands on him he isn't firing)
    if (m.k >= 1) free(e, m);
  }
  if (!heldMen().length){
    if (reachFits()){ net(e, 'reach'); clearShots(); reach(); standRound(squad().filter(up)); storyBeat('reach'); } else { volley(); net(e, 'volley'); }
    return false;
  }
  if (T.age > c.most[0] + c.most[1] * T.men.length){ spent(); net(e, 'spent'); return false; }
  // a ring across the floor now and then: jump it or dash it
  if ((T.next -= dt) < c.tell && !T.told){ T.told = true; tellFx('dodge', e.group.position, 2.6, c.tell); S.windup(e.group.position, true); }
  if (T.next <= 0){
    T.next = c.pulse; T.told = false;
    const at = V3(e.group.position.x, 0, e.group.position.z);
    sendPulse(at, { ...MARSHAL_BOSS.moves.signal, dmg: c.pulseDmg, turn: 0 }, true, e);
    if (hooks.fin) hooks.fin({ k: 'pulse', n: e.nid, x: r2(at.x), z: r2(at.z) });
    S.zap(at);
  }
  if ((T.tick = (T.tick || 0) - dt) <= 0){ T.tick = 0.15; net(e, 'k', { m: T.men.map(m => [m.i, r2(m.to.x), r2(m.to.z), m.free ? 1 : r2(m.k), m.free ? 1 : 0]) }); }
  return false;
}
// what a blow on him is worth while it runs (his look's damage)
export const orderArmour = (dmg) => !T || !T.host || T.at === 'spent' ? dmg : T.at === 'hold' ? dmg * c.part : null;   // (nothing lands while it reaches for you)
// a man won back: his gun is on the Marshal from here
function free(e, m){
  const a = m.a, left = heldMen().length - 1;
  a.held = false; a.turnT = 0; a.turn = null; a.mark = e; a.markT = G.gt; a.fireT = 0.1; a.hp = Math.max(a.hp, a.maxHp * 0.5);
  e.hp = Math.min(e.hp, share(left));
  freed(m);
}

/* ---------------- ON EVERY SCREEN ---------------- */
function stage(at){ T.at = at; T.age = 0; }
function begin(e, list, host){
  orderDrop();
  T = { e, host, at: 'wind', age: 0, sent: false, since: 0, jolt: 0, hp0: e.hp, next: c.first, told: false, men: list.map(([i, x, z]) => ({ i, a: allies[i], to: { x, z }, k: 0, on: false, free: false, fx: null })) };
  S.roar(e.group.position); S.windup(e.group.position, true);
  MUSIC.bossBeat(c.wind);   // (the score drops out under it)
  hudSay('THE LAST ORDER');
  if (host) storyBeat('order');
  cutClear(e, CLEAR.turn, () => stageCam('turn', e, hisShot(e)), 'low');
}
// it goes out, and takes each of them as it passes
function sendIt(){
  T.sent = true;
  const p = T.e.group.position;
  sendPulse(V3(p.x, 0, p.z), { spd: c.spd, len: c.len }, false, T.e);
  spawnGroundShock(V3(p.x, 0.1, p.z), VIOLET, 8, 0.5, 1);
  S.boom(p, 1); S.zap(p); hush(0); G.shake = Math.max(G.shake, 0.7);
}
function takes(m){
  m.on = true;
  const a = m.a = allies[m.i]; if (!a){ m.free = true; return; }
  const p = a.group.position;
  burst(V3(p.x, p.y + 1.7, p.z), VIOLET, 14, 4, 3, 0.7);
  if (T.host){ a.held = true; a.turnStuck = 0; a.turnT = G.gt + 1; a.turn = { dmg: c.dmg, every: c.every, to: m.to, src: T.e }; a.turnFire = 1.4 + rand(0, 0.8); a.mark = null; }
}
function freed(m){
  if (m.free) return;
  m.free = true; m.k = 1; dropFx(m);
  const a = m.a; if (!a || !a.group) return;
  const p = a.group.position, n = T.men.filter(x => x.free).length;
  floater(V3(p.x, p.y + 2.5, p.z), 'WITH YOU AGAIN', '#7bffae', 'key');
  bark(a.group, c.words[(n - 1) % c.words.length], { who: a.name, color: '#bfe8ff' });
  burst(V3(p.x, p.y + 1.5, p.z), FREED, 18, 6, 4, 0.8); spawnGroundShock(V3(p.x, p.y + 0.1, p.z), FREED, 3, 0.35, 0.8);
  S.reward && S.reward(1);
  // the line to him snaps back into the Marshal
  const g = T.e.group; T.jolt = 1;
  burst(V3(g.position.x, 1.8 * g.scale.y, g.position.z), VIOLET, 16, 8, 4, 0.8); S.zap(g.position); G.shake = Math.max(G.shake, 0.3);
}
// it has nobody left but you
onReply('reach', () => { if (T) T.back++; });
function reach(){
  for (const m of T.men) if (!m.free) freed(m);
  stage('reach'); T.back = 0; hudSay(reachMine() ? 'THE LAST ORDER' : REACH.partner);
  S.roar(T.e.group.position);
  if (reachMine()) reachBegin(T.e, () => T ? T.men.map(m => m.a).filter(a => a && a.group && up(a)) : [], () => { if (T && T.host) T.back++; else reply('reach', 1); });
}
/* ALL OF THEM: their guns come up together */
function volley(){
  reachDrop();
  for (const m of T.men) if (!m.free) freed(m);
  stage('volley'); hudSay('YOUR SQUAD');
  const e = T.e, g = e.group;
  if (T.host){
    clearShots();
    for (const m of T.men) if (allies.includes(m.a) && up(m.a)){ const a = m.a; a.turnT = G.gt + c.volley; a.turn = { dmg: 0, every: c.volleyEvery, on: g.position, with: true, src: e }; a.turnFire = 0.25 + rand(0, 0.12); }
  }
  G.slowmo = Math.min(G.slowmo, 0.6); G.slowmoT = Math.max(G.slowmoT, 0.4);
  cutClear(e, CLEAR.turn, () => stageCam('volley', e, theirShot(e)), 'low');
}
// ...or not in time: he has nothing left to hold them with
function spent(){
  const e = T.e, p = e.group.position;
  for (const m of T.men) if (!m.free){ if (T.host && m.a){ m.a.held = false; m.a.turnT = 0; m.a.turn = null; } m.free = true; dropFx(m); }
  stage('spent'); hudSay(null);
  if (T.host){ e.hyper = false; e.openUntil = G.gt + c.open; }
  floater(V3(p.x, p.y + 3.2, p.z), 'SPENT', '#ffe27a'); S.stun(p);
}
export function orderDrop(){
  if (!T) return;
  reachDrop(); if (T.host && T.at === 'reach') standDown(squad());
  for (const m of T.men){ dropFx(m); if (T.host && m.a){ m.a.held = false; if (m.a.turn && (m.a.turn.src === T.e)){ m.a.turnT = 0; m.a.turn = null; } } }
  if (!T.host){ T.e.legMode = null; T.e.upperMode = null; T.e.kneel = 0; }
  signalGlow(T.e, 0.35); T.e.group.rotation.x = 0;
  T = null; beams.forEach(b => { b.visible = false; });   // (forEach: a man the signal has not reached yet has no beam, and leaves a gap in the list)
  hudSay(null);
}

/* a frame of it, on every screen (boss/marshal-finale.js) */
const _h = new THREE.Vector3(), _t = new THREE.Vector3(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export function orderFrame(e, dt){
  if (!T || T.e !== e) return;
  T.age += dt; T.jolt = Math.max(0, T.jolt - dt * 3);
  const g = e.group;
  if (!T.host){ e.upperMode = 'off'; e.legMode = T.at === 'spent' ? 'off' : null; if (T.at === 'wind' && T.age > c.wind) T.at = 'hold'; }
  pose(e, dt);
  if (T.sent){
    T.since += dt;
    for (const m of T.men) if (!m.on){ const a = allies[m.i]; if (!a || flat(a.group.position, g.position) < 1.5 + T.since * c.spd) takes(m); }
  }
  handAt(e, _h);
  const k = T.at === 'wind' ? ss(0.2, c.send, T.age) : T.at === 'hold' || T.at === 'reach' ? 0.55 + 0.1 * Math.sin(G.gt * 9) - 0.4 * T.jolt : 0;
  signal(k);
  let left = 0;
  T.men.forEach((m, i) => { if (m.on && !m.free){ left++; mark(m, i, dt); } });
  if (T.at === 'hold'){
    if (left !== T.said){ T.said = left; hudSay(left ? 'GET TO YOUR SQUAD · ' + left + ' LEFT' : 'YOUR SQUAD'); }
    if (Math.random() < dt * 14) burst(_h, VIOLET, 1, 3, 2, 0.5);
  } else if (T.at === 'wind'){
    if (Math.random() < dt * 40 * k) burst(_h, VIOLET, 1, 3, 2, 0.6);
    if (T.sent) G.shake = Math.max(G.shake, 0.15);
  } else if (T.at === 'reach'){
    reachFrame(dt); if (!T) return;
    players.filter(p => p.here && !p.down && p.trooper).forEach((p, i) => beam(12 + i, _h, _t.set(p.pos.x, p.pos.y + 1.9, p.pos.z), 0.05 + 0.03 * Math.sin(G.gt * 23), T.at === 'reach' ? 0.9 : 0));
    if (Math.random() < dt * 20) burst(_h, VIOLET, 1, 3, 2, 0.5);
  } else if (T.at === 'volley'){
    for (let i = 12; i < 16; i++) if (beams[i]) beams[i].visible = false;
    if (T.age > 0.3 && Math.random() < dt * 22){ const at = V3(g.position.x + rand(-0.4, 0.4), rand(0.8, 2) * g.scale.y, g.position.z + rand(-0.4, 0.4)); burst(at, 0x4aa8ff, 4, 6, 3, 0.6); T.jolt = Math.max(T.jolt, 0.8); }
  }
}
// his body: the arm goes up with the signal in it, and stays up; each man won back jolts it; the squad's fire walks him back on his heels; spent, on a knee
function pose(e, dt){
  const g = e.group, t = T.age, j = T.jolt;
  if (T.at === 'wind'){ const k = ss(0, 0.8, t); offArmOut(e, 0.3 * k, 1.55 * k, dt, 9); rightArm(e, -0.3, dt); g.rotation.x = -0.14 * k; signalGlow(e, k); batonGlow(e, 0.2); }
  else if (T.at === 'hold' || T.at === 'reach'){ offArmOut(e, 0.3 + 0.3 * j, 1.55 - 0.7 * j, dt, 12); rightArm(e, -0.3 + 0.3 * j, dt); g.rotation.x = -0.1 + 0.3 * j; signalGlow(e, 1 - 0.7 * j); batonGlow(e, 0.2); }
  else if (T.at === 'volley'){ const k = ss(0.25, 0.6, t); offArmOut(e, 0.2, 0.25 * (1 - k), dt, 8); rightArm(e, 0.5 * k, dt); g.rotation.x = -0.12 * k - 0.1 * j * k; g.rotation.z = 0.06 * Math.sin(G.gt * 31) * k; signalGlow(e, (1 - k) * Math.random()); batonGlow(e, 0.1); }
  else { e.kneel = 0.7 * ss(0, 0.4, t) * (1 - ss(c.open - 0.5, c.open, t)); e.legMode = 'off'; g.rotation.x = 0.3 * e.kneel; signalGlow(e, 0); batonGlow(e, 0.15); }
}

/* ---------------- THE LIGHT OF IT ----------------
   a shaft from his hand up into the sky (or to the top of the relay's spire, and up from there), and a line to each man he holds */
const beams = [];
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0);
function beam(i, a, b, w, o){
  let m = beams[i];
  if (!m){ m = beams[i] = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 4; m.frustumCulled = false; }
  if (m.parent !== scene) scene.add(m);
  m.visible = o > 0.01; m.position.copy(a);
  _d.subVectors(b, a); const l = _d.length() || 1;
  m.quaternion.setFromUnitVectors(UP, _d.divideScalar(l)); m.scale.set(w, l, w); m.material.opacity = o;
}
function signal(k){
  const M = shared.signalMast, w = 0.06 + 0.1 * k + (T.at === 'wind' && T.sent ? 0.25 * Math.exp(-(T.age - c.send) * 5) : 0);
  if (M){ beam(0, _h, _t.set(M.x, M.y, M.z), w, 0.75 * k); beam(1, _t.clone(), V3(M.x, M.y + 60, M.z), w * 6, 0.5 * k); }
  else { beam(0, _h, _t.set(_h.x, _h.y + 60, _h.z), w * 1.6, 0.7 * k); beam(1, _h, _t, w * 5, 0.16 * k); }
}
const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), ringGeo = new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2);
const flatMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
// a man he holds: the ring you have to be in, filling as he shakes it off, a shaft over him to find him by, and the line to him
function mark(m, i, dt){
  const a = m.a = allies[m.i] || m.a; if (!a || !a.group) return;
  const p = a.group.position;
  if (!m.fx){
    const g = m.fx = new THREE.Group(), ring = new THREE.Mesh(ringGeo, flatMat(VIOLET, 0.9)), disc = new THREE.Mesh(discGeo, flatMat(FREED, 0.45));
    const shaft = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    ring.scale.setScalar(c.reach); shaft.scale.set(0.35, 12, 0.35); shaft.position.y = 2.4; disc.position.y = 0.01;
    g.add(ring, disc, shaft); g.userData = { ring, disc, shaft }; scene.add(g);
  }
  const f = m.fx.userData; m.shown = (m.shown || 0) + (m.k - (m.shown || 0)) * Math.min(1, dt * 14);
  m.fx.position.set(p.x, p.y + 0.07, p.z);
  f.disc.visible = m.shown > 0.02; f.disc.scale.setScalar(Math.max(0.001, c.reach * m.shown));
  f.ring.material.color.setHex(m.k > 0 ? FREED : VIOLET); f.shaft.material.opacity = 0.16 + 0.06 * Math.sin(G.gt * 5 + i);
  beam(2 + i, _h, _t.set(p.x, p.y + 1.75 * (a.t.scale || 1), p.z), 0.022 + 0.012 * Math.sin(G.gt * 17 + i * 2) + 0.02 * m.k, 0.85);
}
function dropFx(m){
  const i = T.men.indexOf(m); if (beams[2 + i]) beams[2 + i].visible = false;
  if (m.fx){ scene.remove(m.fx); m.fx.children.forEach(o => o.material.dispose()); m.fx = null; }
}

/* ---------------- THE SHOTS ---------------- */
// low, before him, looking up at him with his arm in the air (at the relay, the spire over his head)
const _l = new THREE.Vector3();
function hisShot(e){
  const V = c.view, q = e.group.position, x = q.x, z = q.z, M = shared.signalMast, pp = player.group.position;
  const face = M ? Math.atan2(x - M.x, z - M.z) : Math.atan2(pp.x - x, pp.z - z), top = 1.7 * e.group.scale.y;
  let best = null;
  for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) for (const b of V.back) for (const s of V.side) if (!best){
    const a = face + o, ux = Math.sin(a), uz = Math.cos(a);
    _l.set(x + ux * b + uz * s, q.y + V.up, z + uz * b - ux * s);
    if (players.some(p => { const d = Math.hypot(p.pos.x - _l.x, p.pos.z - _l.z); return p.here && (d < 1.2 || (d < b && Math.abs(Math.sin(Math.atan2(p.pos.x - _l.x, p.pos.z - _l.z) - Math.atan2(x - _l.x, z - _l.z))) * d < 0.9 && (p.pos.x - _l.x) * (x - _l.x) + (p.pos.z - _l.z) * (z - _l.z) > 0)); })) continue;   // (a hero in the way of him)
    if (lensSees(_l, x, q.y + top, z) && lensSees(_l, x, q.y + top + 1.2, z)) best = { ux, uz, b, s };
  }
  return (k, a, KC) => {
    if (!best || !T || T.at === 'volley') return false;
    const b = best.b - V.in * ss(0, 1, k);
    KC.lens.set(x + best.ux * b + best.uz * best.s, q.y + V.up, z + best.uz * b - best.ux * best.s);
    KC.look.set(q.x, q.y + V.look[0] + (V.look[1] - V.look[0]) * ss(0.1, 0.75, k), q.z); KC.fov = V.fov;
    return true;
  };
}
// over the shoulder of whichever of them has the clearest view of him, the others' fire coming in from the sides
function theirShot(e){
  const V = c.past, q = e.group.position;
  let best = null, top = -1e9;
  for (const m of T.men){
    if (!m.a || !m.a.group || !up(m.a)) continue;
    const p = m.a.group.position, d = flat(p, q); if (d < 3) continue;
    const ux = (q.x - p.x) / d, uz = (q.z - p.z) / d;
    for (const s of [1, -1]){
      _l.set(p.x - ux * V.back + uz * V.side * s, p.y + V.up, p.z - uz * V.back - ux * V.side * s);
      if (!lensSees(_l, q.x, q.y + 1.6, q.z) || players.some(h => h.here && flat(h.pos, _l) < 7 && ((h.pos.x - _l.x) * ux + (h.pos.z - _l.z) * uz) / (flat(h.pos, _l) || 1) > 0.7)) continue;   // (it is their shot: no hero in it, near enough to fill it)
      const n = -Math.abs(d - 8);
      if (n > top){ top = n; best = { p: p.clone(), ux, uz, s, fov: clamp(Math.atan(2.1 / (d + V.back)) * 360 / Math.PI, 28, V.fov) }; }
    }
  }
  return (k, a, KC) => {
    if (!best || !(T ? T.at === 'volley' : e.beaten || (e.fin && e.fin.over))) return false;   // (on through his fall)
    const b = V.back - 0.35 * k;
    KC.lens.set(best.p.x - best.ux * b + best.uz * V.side * best.s, best.p.y + V.up, best.p.z - best.uz * b - best.ux * V.side * best.s);
    KC.look.set(q.x, q.y + V.look - 0.5 * (e.kneel || 0), q.z); KC.fov = best.fov;
    return true;
  };
}

/* ---------------- CO-OP: a partner's screen (boss/finale.js finaleNet) ---------------- */
export function orderNet(m, e){
  if (m.k !== 'lo' || !e) return;
  if (m.s === 'on'){ begin(e, m.m, false); return; }
  if (m.s === 'k' && (!T || T.e !== e)){ T = null; begin(e, m.m, false); T.sent = true; stage('hold'); for (const q of T.men) q.on = true; }   // (this browser came in in the middle of it)
  if (!T || T.e !== e) return;
  if (m.s === 'send') sendIt();
  else if (m.s === 'reach') reach();
  else if (m.s === 'k'){ if (T.at === 'wind') stage('hold'); m.m.forEach(([, , , k, f], i) => { const q = T.men[i]; if (!q) return; q.on = true; q.k = k; if (f && !q.free){ q.a = allies[q.i] || q.a; freed(q); } }); }
  else if (m.s === 'volley') volley();
  else if (m.s === 'spent') spent();
  else if (m.s === 'done' || m.s === 'off') orderDrop();
}
// is the shot of them still up as he falls? Then he falls in it (his look's `fall`: boss/finale.js)
export const theirFall = () => stagedOn() && killCamKind() === 'volley';
// tests and the scripted heroes (tools/): how it stands
export const orderInfo = () => T && { at: T.at, t: T.age, sent: T.sent, men: T.men.map(m => ({ i: m.i, x: m.a && m.a.group ? m.a.group.position.x : m.to.x, z: m.a && m.a.group ? m.a.group.position.z : m.to.z, k: m.k, on: m.on, free: m.free })) };
orderInfo.now = () => T;   // (the thing itself: tools/smoke/coop-marshal.mjs holds it up)
