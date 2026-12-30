// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CON (data/kheldar-quests.js): what is only done in Khel Dar.
//
//   · FOLLOW a man who stops and looks round (a quest's `tail` step). He sees you if you move, or if you are on his heels.
//   · PICK A POCKET from behind (a `pocket` step, and any officer on a beat who has not noticed you). An officer's purse is money.
//   · A HUNTER (a `hunter` step, or one put on you after the soldiers have lost you) walks up, names a price, and waits. Pay with a purse
//     and they go home. Do not, and it is a fight, and half way through it they think again, once.
//   · THE FALL (the `fall` step): the governor is taken up the light in front of everybody. One clock, and everything on it is a sum of the
//     time, so each screen puts it on for itself. What it leaves behind (no ship, rain on the market, the low town dry) stays that way.
//
// CO-OP: the host keeps all of it and says how it stands (`kc`, a few times a second); a guest's F is sent to the host (`kcf`).

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { bladeLit, toggleBlade } from '../player/holster.js';
import { groundAt, segBlockedTall } from '../world/collision.js';
import { navClearance, navRoute } from '../enemies/nav.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { unaware } from '../enemies/patrol.js';
import { kheldarTurn } from '../world/zones/kheldar-sets.js';
import { partnerStand } from '../net/partner.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { namedDress } from '../data/named-looks.js';
import { DRESS } from '../data/kheldar-dress.js';
import { AFTER, GOVERNOR, HUNTER, HUNTERS, INSPECTOR, LIFT, PURSE, SHOW, TAIL } from '../data/kheldar-quests.js';
import { castFigure, stepFigure } from './cast.js';
import { EXTRAS, STEPS, WORK_STEP, questStep } from './zone-quests.js';
import { zoneTier } from './zone-fights.js';
import { alsoEye, fewerBeats, onLost, watchHot } from './kheldar-watch.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'kheldar', PI = Math.PI;
const C = { on: false, t: 0, root: null, purses: 0, picked: new Set(), mark: null, F: null, hunter: null, due: 0, rest: 0, show: null, cast: null, drain: 0, wet: 0, sent: 0, taught: false, hands: 0, vel: [], step: null, over: false };
const host = () => net.role !== 'guest' || !connected();
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
export const sheIsGone = () => C.on && (finished('fall') || C.over);
export const hushed = () => C.on && C.show && C.show.t > 0 && C.show.t < SHOW.rain ? { x: SHOW.dais[0], z: SHOW.dais[1], r: SHOW.hush, lx: SHOW.lift[0], lz: SHOW.lift[1] } : null;   // (the crowd stops to listen: game/kheldar.js)
export const conNow = () => ({ purses: C.purses, mark: C.mark && { mode: C.mark.mode, x: C.mark.x, z: C.mark.z, yaw: C.mark.yaw, v: C.mark.v, s: C.mark.s }, hunter: C.hunter && { id: C.hunter.id, mode: C.hunter.mode, nid: C.hunter.nid }, show: C.show ? C.show.t : null, drain: C.drain, gone: sheIsGone() });   // (tests)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp01 = (v) => Math.max(0, Math.min(1, v)), ease = (u) => u * u * (3 - 2 * u);
const nearest = (H, x, z) => H.reduce((b, h, i) => { const d = Math.hypot(h.x - x, h.z - z); return d < b.d ? { d, h, i } : b; }, { d: 1e9, h: null, i: 0 });
const party = () => [playerPos(), ...(net.role === 'host' && connected() ? partnerStand().map(P => P.pos) : [])];
const behind = (yaw, x, z, me) => Math.hypot(me.x - x, me.z - z) < LIFT.reach && Math.abs(wrap(Math.atan2(me.x - x, me.z - z) - yaw)) > LIFT.side;
const free = () => !player.downed && !G.cutscene && player.hp > 0;

/* ---------------- somebody with something worth having: followed, then robbed ---------------- */
// how fast each of the party is moving, from where they were a moment ago
function speeds(H, dt){ H.forEach((h, i) => { const v = C.vel[i] ||= { x: h.x, z: h.z, s: 0 }, now = Math.hypot(h.x - v.x, h.z - v.z) / dt; v.s += (Math.min(12, now) - v.s) * Math.min(1, dt * 7); v.x = h.x; v.z = h.z; }); }
// what he makes of you, a second. how far he sees, and which way he is looking
function eyes(m, H, dt, r){
  let rate = 0;
  H.forEach((h, i) => {
    const d = Math.hypot(h.x - m.x, h.z - m.z), v = C.vel[i] ? C.vel[i].s : 0;
    if (m.mode === 'go' || m.mode === 'warn'){ if (d < TAIL.heel) rate = Math.max(rate, TAIL.on); return; }   // (he can hear feet that close)
    if (d > r || Math.abs(wrap(Math.atan2(h.x - m.x, h.z - m.z) - m.yaw)) > TAIL.fov || segBlockedTall(m.x, m.z, h.x, h.z, 1.7)) return;
    rate = Math.max(rate, (v > TAIL.still ? TAIL.moving * (0.45 + 0.55 * Math.min(1, v / 5)) : 0) + (d < TAIL.near ? TAIL.close : 0));
  });
  m.v = clamp01(m.v + (rate > 0 ? rate : -TAIL.drain) * dt);
}
const LEGS = new Map();
function legs(path){ let L = LEGS.get(path); if (L) return L; let far = 0; L = []; for (let i = 1; i < path.length; i++){ const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az); L.push({ ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, far }); far += l; } L.all = far; LEGS.set(path, L); return L; }
function putOn(m, path){ const L = legs(path), q = L.find(q => m.s <= q.far + q.l) || L[L.length - 1], d = m.s - q.far; m.x = q.ax + q.ux * d; m.z = q.az + q.uz * d; return Math.atan2(q.ux, q.uz); }
const turn = (m, want, dt, k = 5) => { m.yaw += wrap(want - m.yaw) * Math.min(1, dt * k); };
const back = (m, s) => { m.s = [0, ...s.stops].filter(q => q <= m.top + 0.1).pop(); m.n = s.stops.findIndex(q => q > m.s + 0.1); if (m.n < 0) m.n = s.stops.length; m.mode = 'wait'; m.v = m.t = m.away = 0; m.yaw = putOn(m, s.path); };

STEPS.tail = {
  begin(s){ C.step = s; C.mark = { who: s.who, body: 'bursar', x: s.path[0][0], z: s.path[0][1], yaw: 0, s: 0, top: 0, n: 0, mode: 'wait', v: 0, t: 0, away: 0 }; C.mark.yaw = putOn(C.mark, s.path); },
  end: dropMark,
  step(dt, H, s){
    const m = C.mark, N = nearest(H, m.x, m.z); m.t += dt;
    if (m.mode === 'bolt'){ m.s = Math.min(legs(s.path).all, m.s + TAIL.bolt * dt); turn(m, putOn(m, s.path), dt); if (m.t > TAIL.bolts) back(m, s); return false; }
    if (m.mode === 'wait'){ if (N.d < TAIL.start && !watchHot()){ m.mode = 'go'; m.t = 0; } return false; }
    eyes(m, H, dt, TAIL.seen);
    if (m.v >= 1 || watchHot()){ m.mode = 'bolt'; m.t = m.v = 0; say(m.who, watchHot() ? 'Troopers! ...No. No, no, no. Not tonight.' : 'You. You were behind me at the pumps.'); word('HE RAN', 'He will be back where he last stopped, once he has got his breath.'); return false; }
    m.away = N.d > TAIL.far ? m.away + dt : 0; if (m.away > TAIL.lost){ word('YOU LOST HIM', 'Go back to where he last stopped.'); back(m, s); return false; }
    if (m.mode === 'go'){
      m.s += TAIL.pace * dt; m.top = Math.max(m.top, m.s); turn(m, putOn(m, s.path), dt); if (m.s >= legs(s.path).all) return true;
      if (m.n < s.stops.length && m.s >= s.stops[m.n]){ m.mode = 'warn'; m.t = 0; m.n++; }
    } else if (m.mode === 'warn'){ m.s += TAIL.pace * 0.35 * dt; putOn(m, s.path); if (m.t > TAIL.warn){ m.mode = 'look'; m.t = 0; m.base = m.yaw + PI; } }
    else { turn(m, m.base + Math.sin(m.t * 2.1) * 0.5, dt, 7); if (m.t > TAIL.look){ m.mode = 'go'; m.t = 0; } }
    return false;
  },
  guest(){},
  words: () => { const m = C.mark; return !m ? '' : m.mode === 'warn' ? 'He is slowing down. Stand still' : m.mode === 'look' ? 'He is looking. Do not move' : m.mode === 'bolt' ? 'He saw you. Let him go' : m.mode === 'wait' ? 'Find the bursar' : ''; },
  marks: () => C.mark ? [{ x: C.mark.x, z: C.mark.z, kind: 'obj' }] : [],
};
STEPS.pocket = {
  begin(s){ C.step = s; C.took = false; C.mark = { who: s.who, body: s.who === 'THE DOORMAN' ? 'doorman' : 'bursar', x: s.at[0], z: s.at[1], yaw: s.face, face: s.face, mode: 'stand', v: 0, t: 0 }; },
  end: dropMark,
  step(dt, H, s){
    const m = C.mark; if (C.took){ if (s.purse) purse(s.purse); word('', s.got, 4.5); return true; }
    m.t += dt; if (m.mode === 'sour'){ turn(m, m.base, dt); if (m.t > 5){ m.mode = 'stand'; m.t = 0; } return false; }
    turn(m, m.face + Math.sin(m.t / LIFT.turn * PI * 2) * LIFT.sweep, dt, 4); eyes(m, H, dt, 6);
    if (m.v >= 1){ const N = nearest(H, m.x, m.z); m.mode = 'sour'; m.t = m.v = 0; m.base = Math.atan2(N.h.x - m.x, N.h.z - m.z); say(m.who, 'Do you mind? Stand somewhere else.'); }
    return false;
  },
  guest(){}, words: (s) => C.mark && C.mark.mode === 'sour' ? 'He is watching you. Give him a moment' : s.task,
  marks: (s) => [{ x: s.at[0], z: s.at[1], kind: 'obj' }],
};
function dropMark(){ C.mark = null; C.step = null; if (C.F){ C.root && C.root.remove(C.F.g); C.F = null; } }
function drawMark(dt){
  const m = C.mark; if (!m) return; const me = playerPos(), d = Math.hypot(m.x - me.x, m.z - me.z);
  if (!C.F){ if (d > 60) return; const F = C.F = castFigure(m.who, DRESS[m.body], { scene: true, empty: true }); F.g.position.set(m.x, groundAt(m.x, m.z, 3), m.z); C.root.add(F.g); }
  const g = C.F.g; g.visible = d < 70; if (!g.visible) return;
  const k = host() ? 1 : Math.min(1, dt * 9); g.position.x += (m.x - g.position.x) * k; g.position.z += (m.z - g.position.z) * k; g.rotation.y += wrap(m.yaw - g.rotation.y) * k;
  C.F.walking = m.mode === 'go' || m.mode === 'warn' || m.mode === 'bolt'; C.F.look = null; if (d < 45) stepFigure(C.F, C.F.walking && m.mode === 'bolt' ? dt * 1.8 : dt);
}
alsoEye(() => { const m = C.on && C.mark; return m && m.v > 0.02 ? { v: m.v, t: m.v > 0.6 ? 'HE KNOWS' : 'HE FEELS WATCHED' } : null; });

/* ---------------- purses ---------------- */
function purse(n){ C.purses = Math.min(PURSE.most, C.purses + n); C.sent = 0; }
const officer = () => { if (!C.on || watchHot()) return null; const me = playerPos(); return enemies.find(e => e.type === 'officer' && unaware(e) && !C.picked.has(e.nid) && behind(e.group.rotation.y, e.group.position.x, e.group.position.z, me)) || null; };
function robbed(nid){ if (C.picked.has(nid) || C.purses >= PURSE.most) return; C.picked.add(nid); purse(1); }
const jingle = () => { sfx(1320, 0.07, 'triangle', 0.05, 1760); sfx(1760, 0.1, 'triangle', 0.04, 2200); };
function teach(){ if (C.taught) return; const me = playerPos(); if (enemies.some(e => e.type === 'officer' && unaware(e) && Math.hypot(e.group.position.x - me.x, e.group.position.z - me.z) < 11)){ C.taught = true; showBanner(...PURSE.tip, 5, { kicker: 'KHEL DAR' }); } }

/* ---------------- the hunters ---------------- */
const theirs = () => C.hunter && enemies.find(e => e.nid === C.hunter.nid && !e.dead);
const LISTENS = { offer: 1, mull: 1 };
function sendOne(id, H, qid){
  const h = H[Math.random() * H.length | 0], d = HUNTERS[id]; let at = null;
  for (let k = 0; k < 40 && !at; k++){ const a = Math.random() * PI * 2, r = HUNTER.from[0] + Math.random() * (HUNTER.from[1] - HUNTER.from[0]), x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r; if (navClearance(x, z) < 1.1 || (k < 24 && !segBlockedTall(x, z, h.x, h.z, 1.7))) continue; if (navRoute(x, z, h.x, h.z, 0, 5000)) at = { x, z }; }
  if (!at) return false;
  const was = G.waveTotal; G.waveTotal = zoneTier(at.x, at.z); spawnEnemy(d.foe, V3(at.x, 0, at.z), { named: true, plain: true, keep: true, dress: namedDress(d.name), name: d.name }); G.waveTotal = was;
  const e = enemies[enemies.length - 1]; e.callName = d.name; e.hp = e.maxHp = Math.round(e.maxHp * HUNTER.hp); e.t = { ...e.t, dmg: e.t.dmg * HUNTER.dmg }; e.hired = true; if (qid) e.zq = qid; e.state = 'chase'; e.st = 0; e.finUntil = 1e9;
  e.group.position.y = groundAt(at.x, at.z, 2); e.group.rotation.y = Math.atan2(h.x - at.x, h.z - at.z); e.patrol = { pts: [[at.x, at.z]], k: 0, dir: 1, wait: 0, pause: 99, spd: HUNTER.walk, face: null, sweep: 0.2, period: 6, look: null, alert: false };
  C.hunter = { id, nid: e.nid, mode: 'offer', t: 0, near: 0, way: 0, hp: e.hp, q: !!qid }; C.sent = 0; return true;
}
function walkTo(e, x, z, stop){
  const g = e.group.position, d = Math.hypot(x - g.x, z - g.z), P = e.patrol; if (d < stop){ P.pts = [[g.x, g.z]]; P.k = 0; P.look = { x, z, t: 0.8 }; return; }
  const way = navRoute(g.x, g.z, x, z, 0, 5000) || [[x, z]]; P.pts = [[g.x, g.z], ...way]; P.k = 1; P.dir = 1; P.wait = 0; P.look = null;
}
function fight(e){ const h = C.hunter; h.mode = 'fight'; h.t = 0; e.patrol.alert = true; e.patrol.look = null; e.state = 'chase'; C.sent = 0; }
function stepHunter(dt, H){
  const h = C.hunter; if (!h) return; const e = theirs(), d = HUNTERS[h.id];
  if (!e){ C.hunter = null; C.beaten = h.id; C.rest = HUNTER.rest; C.sent = 0; return; }
  const g = e.group.position, N = nearest(H, g.x, g.z); h.t += dt; h.way -= dt;
  if (LISTENS[h.mode]){
    if (e.hp < h.hp - e.maxHp * 0.04) return fight(e);
    if (h.way <= 0){ h.way = 0.7; walkTo(e, N.h.x, N.h.z, h.mode === 'mull' ? 40 : 4.5); }
    if (h.mode === 'offer'){ if (!h.said && N.d < 9){ h.said = true; h.t = 0; say(d.name, d.open); word(d.name, 'PAY THEM WITH A PURSE, OR WAIT FOR THE OTHER THING', 3.4); } if (h.said ? h.t > HUNTER.wait : h.t > 30) fight(e); }
    else if (h.t > HUNTER.mull) fight(e);
  } else if (h.mode === 'fight'){
    if (!h.mulled && e.hp < e.maxHp * HUNTER.think){ h.mulled = true; h.mode = 'mull'; h.t = 0; h.way = 0; h.hp = e.hp; e.finUntil = 0; e.patrol.alert = false; e.state = 'chase'; e.vel.set(0, 0, 0); say(d.name, d.mull); C.sent = 0; }
  } else {   // paid, and off home
    if (h.way <= 0){ h.way = 1.5; const a = Math.atan2(g.x - N.h.x, g.z - N.h.z); let to = null; for (let k = 0; k < 8 && !to; k++){ const b = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = g.x + Math.sin(b) * 16, z = g.z + Math.cos(b) * 16; if (navClearance(x, z) > 0.8) to = [x, z]; } if (to) walkTo(e, to[0], to[1], 1); }
    if (h.t > HUNTER.gone && (N.d > 14 || h.t > HUNTER.gone * 2)){ const i = enemies.indexOf(e); removeEnemy(e); enemies.splice(i, 1); C.hunter = null; C.beaten = h.id; C.rest = HUNTER.rest; }
  }
}
function paid(){ const h = C.hunter, e = theirs(); if (!h || !e || !LISTENS[h.mode] || C.purses < 1) return; C.purses--; h.mode = 'paid'; h.t = h.way = 0; e.quits = true; e.patrol.look = null; e.zq = null; say(HUNTERS[h.id].name, HUNTERS[h.id].paid); word('PAID', 'They never saw you.', 2.4); C.sent = 0; }
STEPS.hunter = {
  begin(s, a){ C.step = s; a.sent = 0; C.beaten = null; }, end(){ C.step = null; },
  step(dt, H, s, a){
    const list = s.fewer && finished(s.fewer[0]) ? s.fewer[1] : s.who;
    if (C.hunter) return false; if (a.sent >= list.length){ a.end = (a.end || 0) + dt; return a.end > 1; }
    if (nearest(H, s.at[0], s.at[1]).d > 45 || watchHot()) return false; if ((a.rest = (a.rest ?? 1.5) - dt) > 0) return false;
    a.rest = 2; if (sendOne(list[a.sent], H, a.id)) a.sent++; return false;
  },
  guest(){}, words(s){ const h = C.hunter; return !h ? s.task : HUNTERS[h.id].name + (LISTENS[h.mode] ? C.purses ? ' will take a purse · you have ' + C.purses : ' wants a purse, and you have none' : h.mode === 'paid' ? ' is going home' : ' wants the price on you'); },
  marks(s){ const e = theirs(); return [e ? { x: e.group.position.x, z: e.group.position.z, kind: 'obj' } : { x: s.at[0], z: s.at[1], kind: 'obj' }]; },
};
// soldiers have lost you: now and then somebody better at it is told
onLost(() => { if (C.on && !sheIsGone() && !C.hunter && C.rest <= 0 && !C.due && !(C.show && C.show.t > 0) && Math.random() < HUNTER.chance) C.due = HUNTER.after[0] + Math.random() * (HUNTER.after[1] - HUNTER.after[0]); });

/* ---------------- F ---------------- */
EXTRAS.push({
  pick(){
    if (!C.on || G.zone !== KEY || !free()) return null; const me = playerPos(), m = C.mark, e = theirs();
    if (e && LISTENS[C.hunter.mode] && C.purses > 0 && Math.hypot(e.group.position.x - me.x, e.group.position.z - me.z) < 4.6) return { words: 'PAY ' + HUNTERS[C.hunter.id].name + ' · 1 OF ' + C.purses, tap(){ jingle(); ask('pay'); } };
    if (m && m.mode === 'stand' && !C.took && !watchHot() && behind(m.yaw, m.x, m.z, me)) return { words: C.step.verb, tap(){ jingle(); ask('lift'); } };
    if (m && m.mode !== 'go' && C.step.kind === 'pocket' && Math.hypot(m.x - me.x, m.z - me.z) < LIFT.reach + 0.7) return { words: 'GET BEHIND HIM', tap(){} };
    if (C.t < C.hands) return { words: 'NOW WALK AWAY', tap(){} };   // (a second press would be a power, a metre from his back)
    const o = C.purses < PURSE.most && officer(); if (o) return { words: PURSE.verb, tap(){ jingle(); floater(V3(me.x, me.y + 2.1, me.z), 'PURSE · ' + Math.min(PURSE.most, C.purses + 1) + ' OF ' + PURSE.most, '#ffd24a'); C.hands = C.t + 1.8; ask('purse', o.nid); } };
    return null;
  },
  marks: () => { const e = C.on && theirs(); return e && !C.hunter.q ? [{ x: e.group.position.x, z: e.group.position.z, kind: 'spot', label: HUNTERS[C.hunter.id].name }] : []; },
});
const ask = (k, n) => { if (host()) act(k, n); else send({ t: 'kcf', k, n }); };
function act(k, n){ if (k === 'pay') paid(); else if (k === 'lift'){ if (C.mark && C.mark.mode === 'stand') C.took = true; } else if (k === 'purse' && enemies.some(e => e.nid === n && e.type === 'officer' && unaware(e))) robbed(n); }
on('kcf', (m) => { if (net.role === 'host' && C.on) act(m.k, m.n); });
WORK_STEP.quiet = () => !watchHot();   // (and on Thane: game/thane-hunt.js)

/* ---------------- the fall of the governor ---------------- */
STEPS.fall = {
  begin(s){ C.step = s; C.show = { t: 0, said: 0, run: false }; }, end(){ C.step = null; },
  step(dt, H, s){
    const S = C.show, N = nearest(H, s.at[0], s.at[1]); S.run = N.d < (S.t > 0 ? SHOW.r : 26) && (S.t > SHOW.ship || !watchHot());
    if (S.run) S.t += dt; for (; S.said < SHOW.lines.length && S.t >= SHOW.lines[S.said][0]; S.said++) say(SHOW.lines[S.said][1], SHOW.lines[S.said][2]);
    if (S.t < SHOW.end) return false; S.run = false; word(...SHOW.banner, 5); return true;
  },
  guest(dt){ if (C.show && C.show.run) C.show.t += dt; },
  words: (s) => C.show && C.show.t > 0 ? s.task : s.wait, marks: (s) => C.show && C.show.t > 0 ? [] : [{ x: s.at[0], z: s.at[1], kind: 'obj' }],
};
const [DX, DZ] = SHOW.dais, [LX, LZ] = SHOW.lift, UX = (LX - DX) / Math.hypot(LX - DX, LZ - DZ), UZ = (LZ - DZ) / Math.hypot(LX - DX, LZ - DZ);
const by = (f, s) => [DX + UX * f + UZ * s, DZ + UZ * f - UX * s];   // (m towards the lift from where she stands, m to the side)
const podY = (t) => t < SHOW.down[0] ? null : t < SHOW.down[1] ? 250 * (1 - ease((t - SHOW.down[0]) / (SHOW.down[1] - SHOW.down[0]))) : t < SHOW.up[0] ? 0 : t < SHOW.up[1] ? 250 * ease((t - SHOW.up[0]) / (SHOW.up[1] - SHOW.up[0])) : null;
// who is on, and the marks each walks to: [from second, x, z]; `lift`: comes down (and goes up) on the pod
const PLAN = [
  { who: GOVERNOR, body: 'governor', at: [[0, DX, DZ], [SHOW.lead + 0.8, LX - 0.4, LZ + 0.6]], disc: true, up: true },
  { who: INSPECTOR, body: 'inspector', lift: true, up: true, at: [[0, LX, LZ + 2.2], [SHOW.out, ...by(3.4, 0)], [SHOW.lead, LX + 1.8, LZ - 1.4]] },
  ...[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, k], i) => ({ who: 'TROOPER', body: 'trooper', lift: true, up: true, at: [[0, LX + s * 2.4, LZ + (k ? -2.2 : 0.4)], [SHOW.out + 0.5 + k * 0.7, ...by(k ? 3.2 : 0.6, s * 2.3)], [SHOW.lead + (k ? 0.2 : 1), LX + s * 2.6, LZ + (k ? -2.4 : 1.8)]], i })),
  ...[-1, 1].map(s => ({ who: 'GUARD', body: 'trooper', at: [[0, ...by(-1.6, s * 2.6)]] })),
];
function spot(P, t){
  let [, x, z] = P.at[0], yaw = null, go = false, end = 0;
  for (const [s, bx, bz] of P.at.slice(1)){ if (t < s) break; const d = Math.hypot(bx - x, bz - z), k = Math.min(1, (t - s) * SHOW.pace / (d || 1)); yaw = Math.atan2(bx - x, bz - z); go = k < 1; end = s; x += (bx - x) * k; z += (bz - z) * k; }
  return { x, z, yaw, go, end };
}
function stage(dt){
  const S = C.show; if (!S || !(S.t > 0) && !C.step) return; const me = playerPos(), t = S.t, y = podY(t), far = Math.hypot(me.x - DX, me.z - DZ);
  if (t > SHOW.end && !S.run) S.t += dt;   // (her going carries on once the quest has moved on)
  if (!C.cast){ if (far > 90) return; C.cast = PLAN.map(P => ({ P, F: null })); C.disc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.3, 24), new THREE.MeshStandardMaterial({ color: 0x4a555c })); C.disc.castShadow = true; const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 6, 32).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false })); rim.position.y = 0.1; C.disc.add(rim); C.root.add(C.disc); }
  const lead = SHOW.lead, stood = t < lead ? 0.95 : 0.95 * Math.max(0, 1 - (t - lead) / 0.8); C.disc.position.set(DX, groundAt(DX, DZ, 2) + Math.max(0.16, stood - 0.15 + (t < lead ? Math.sin(C.t * 1.4) * 0.03 : 0)), DZ);
  let built = false;
  for (const A of C.cast){
    const P = A.P, on_ = (!P.lift || y != null) && !(P.up && t > SHOW.up[1]) && t < SHOW.gone;
    if (!A.F){ if (built || (P.lift && t < SHOW.down[0] - 12)) continue; built = true; A.F = castFigure(P.who, DRESS[P.body], { scene: true, empty: P.body !== 'trooper' }); const q = spot(P, t); A.F.g.position.set(q.x, 0, q.z); C.root.add(A.F.g); }
    const F = A.F, g = F.g; g.visible = on_ && far < 110; if (!g.visible) continue; const q = spot(P, t); g.position.x = q.x; g.position.z = q.z; F.walking = q.go;
    const line = SHOW.lines.findLast(l => t >= l[0]), talk = !!line && line[1] === P.who && t - line[0] < 1.5 + line[2].length * 0.055; F.talk = talk;
    const see = q.go ? null : t > SHOW.up[0] && !P.up ? [LX, LZ, 30] : P.body === 'governor' ? t < 9 ? [DX - UX * 9, DZ - UZ * 9] : [LX, LZ] : P.body === 'trooper' && !P.lift ? t < 33 ? [q.x - UX * 9, q.z - UZ * 9] : [DX, DZ] : t > lead ? [LX, LZ + 12] : [DX, DZ];
    if (q.go) g.rotation.y += wrap(q.yaw - g.rotation.y) * Math.min(1, dt * 6); F.look = see ? { x: see[0], z: see[1], y: see[2] } : null;
    if (far < 60) stepFigure(F, dt);
    const lifted = P.disc ? stood : 0, aboard = (P.lift && t < SHOW.out) || (P.up && t > SHOW.up[0]); if (aboard && y != null) g.position.y = y + 0.28; else if (lifted) g.position.y = groundAt(DX, DZ, 2) + lifted;
  }
  // nobody stands under it as it lands
  if (y != null && y < 5 && t < SHOW.down[1] + 1 && !player.downed){ const dx = me.x - LX, dz = me.z - LZ, d = Math.hypot(dx, dz); if (d < 6.4){ const k = Math.min(6.4 - d, dt * 9) / (d || 1); me.x += (d ? dx : 1) * k; me.z += dz * k; } }
  if (y != null && (S.hum = (S.hum || 0) - dt) <= 0 && far < 80 && (t < SHOW.down[1] || t > SHOW.up[0])){ S.hum = 0.9; sfx(70, 1.1, 'sine', 0.05, t < SHOW.up[0] ? 48 : 110); }
  if (t > SHOW.ship && t < SHOW.ship + 34 && (S.eng = (S.eng || 0) - dt) <= 0){ S.eng = 2.4; sfx(34, 3.4, 'sawtooth', 0.05 * (1 - (t - SHOW.ship) / 40), 27); }
}
// how the city stands now: from the clock while she falls, and for good after it
function city(dt){
  const t = C.show ? C.show.t : 0, gone = sheIsGone() && !(C.show && t > 0), dry = finished('pumps') ? 1 : 0; C.drain += Math.max(-1, Math.min(1, dry - C.drain)) * Math.min(1, dt / 9);
  if (C.show && t >= SHOW.end) C.over = true;
  if (C.show && t >= SHOW.gone){ clearCast(); C.show = null; fewerBeats(AFTER.beats); }
  kheldarTurn({ gone: gone ? 1 : clamp01((t - SHOW.ship) / (SHOW.gone - SHOW.ship)), dark: gone ? 1 : clamp01((t - SHOW.dark) / 3), wet: gone ? 1 : clamp01((t - SHOW.rain) / 4), drained: C.drain > 0.995 ? 1 : C.drain, pod: podY(t) });
}
function clearCast(){ if (!C.cast) return; for (const A of C.cast) if (A.F) C.root.remove(A.F.g); C.root.remove(C.disc); C.cast = null; }

/* ---------------- told to everyone ---------------- */
const say = (who, line) => comms({ who, say: line }, { now: true, talk: true });   // (the host's comms go to every screen: game/story.js)
function word(a, b, t = 3){ showBanner(a, b, t, { kicker: 'KHEL DAR' }); if (net.role === 'host' && connected()) send({ t: 'kcw', a, b, s: t }); }
on('kcw', (m) => { if (net.role === 'guest' && C.on) showBanner(m.a, m.b, m.s, { kicker: 'KHEL DAR' }); });
const r2 = (n) => Math.round(n * 100) / 100;
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; C.sent = C.mark || C.hunter || (C.show && C.show.run) ? 0.12 : 1.5; const m = C.mark, h = C.hunter;
  send({ t: 'kc', p: C.purses, pk: [...C.picked].slice(-24), m: m ? [r2(m.x), r2(m.z), r2(m.yaw), m.mode, r2(m.v)] : null, h: h ? [h.id, h.nid, h.mode, h.q ? 1 : 0] : null, s: C.show ? [r2(C.show.t), C.show.run ? 1 : 0] : null });
}
on('kc', (d) => {
  if (net.role !== 'guest' || !C.on) return; C.purses = d.p; C.picked = new Set(d.pk);
  if (C.mark && d.m){ const [x, z, yaw, mode, v] = d.m; Object.assign(C.mark, { x, z, yaw, mode, v }); }
  C.hunter = d.h ? { id: d.h[0], nid: d.h[1], mode: d.h[2], q: !!d.h[3] } : null;
  if (d.s){ const S = C.show ||= { t: 0, run: false }; if (Math.abs(S.t - d.s[0]) > 0.35) S.t = d.s[0]; S.run = !!d.s[1]; }
});

export function startCon(onNow){
  Object.assign(C, { on: onNow, t: 0, hands: 0, had: false, root: null, purses: 0, mark: null, F: null, hunter: null, due: 0, rest: 0, show: null, cast: null, sent: 0, vel: [], step: null, over: false, took: false, beaten: null }); C.picked.clear(); if (!onNow) return;
  C.root = new THREE.Group(); C.root.name = 'kheldar-con'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); C.drain = finished('pumps') ? 1 : 0; if (finished('fall')) fewerBeats(AFTER.beats); city(0);
}
/* once a frame (game/kheldar.js) */
export function updateCon(dt){
  if (!C.on) return; C.t += dt;
  if (host()){
    const H = party(); speeds(H, dt); C.rest = Math.max(0, C.rest - dt);
    if (C.due > 0 && (C.due -= dt) <= 0){ C.due = 0; if (!C.hunter && !watchHot() && !questStep('fall')){ const L = Object.keys(HUNTERS).filter(k => k !== C.beaten); sendOne(L[Math.random() * L.length | 0], H, null); } }
    stepHunter(dt, H);
  }
  if (!C.hunter && C.had && bladeLit() && !watchHot() && !(player.atkT > 0) && !player.blockHeld) toggleBlade(); C.had = !!C.hunter;   // (that is over: the blade goes back on the belt before a soldier sees it)
  if (C.purses < 1) teach(); drawMark(dt); stage(dt); city(dt); tell(dt);
}
