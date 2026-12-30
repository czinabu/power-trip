// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE COUNT (data/tessaril-quests.js): what is only done on Tessaril.
//
//   · THE HORN goes every so often, always: every lamp in the well goes out, and lights again in its turn once round (world/zones/tessaril-sets.js COUNT).
//   · THE BOWLS (the `count` step): F at a marked door swaps the man inside for a bowl under his leak. A full bowl answers for him; one that is not full
//     yet when its lamp is due does not, and somebody comes to look. Whoever is let out walks in the footsteps of the hero who did it (`lead`).
//   · THE CRANK (the `crank` step): the lamp looks where you look. People run from blind to blind below; keep it off them, and keep it moving.
//   · THE ORDERS: a board on each step, and the guards who have read it get up and go.
//   · THE NIGHT THEY ALL LEAVE (the `night` step): one clock; everything on it is a sum of the time. Then the horn, and a full prison with nobody in it.
//
// CO-OP: the host keeps all of it and says how it stands (`tc`, a few times a second); what happens once goes out as `tcw`, and what a guest does
// comes to the host as `tcf`.

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players } from '../player/players.js';
import { navNearestOpen, navRoute } from '../enemies/nav.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { unaware } from '../enemies/patrol.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { bark } from '../fx/barks.js';
import { puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { COUNT, WELL, answersAt } from '../world/zones/tessaril-sets.js';
import { cellLay, doorLay } from '../world/zones/tessaril-kit.js';
import { AFTER, BARS, BOARDS, CRANK, COUNTS, DROID, HIDE, LINE, MARCH_OFF, NIGHT, RUN, RUNS } from '../data/tessaril-quests.js';
import { landY, rampLay } from '../data/zone-tessaril.js';
import { EXTRAS, STEPS, questStep } from './zone-quests.js';
import { fewerBeats, raiseIt, watchHot } from './kheldar-watch.js';
import { handLamp, inLight, lampNow } from './tessaril-lamp.js';
import { zoneMemo } from './profile.js';
import { comms } from './story.js';

const KEY = 'tessaril', PI = Math.PI, LOOKS = 2, CROWD = 150, CLOSE = 18, FINE = [0.034, 0.028], COARSE = [0.09, 0.06], NCELL = cellLay.length - 1, LAST = NCELL;   // (the last cell is the ending's own)
const C = { on: false, t: 0, root: null, step: null, c: 60, period: COUNTS.idle, cells: [], line: [], trail: new Map(), crank: null, runs: null, night: null, roads: null, folk: null, gang: [], open: 0, sent: 0, look: 0 };
const host = () => net.role !== 'guest' || !connected(), mySlot = () => net.status === 'connected' ? net.slot : 0;
const finished = (id) => !!(zoneMemo(KEY).quests || {})[id];
export const theyLeft = () => C.on && (finished('full') || C.over);
export const countNow = () => ({ c: C.c, period: C.period, cells: C.cells.map(q => q.st), fill: C.cells.map(q => q.fill), line: C.line.map(m => ({ x: m.x, y: m.y, z: m.z, slot: m.slot })), crank: C.crank && { ...C.crank }, runs: C.runs && C.runs.map(r => ({ k: r.k, d: r.d, mode: r.mode, lit: r.lit, end: r.end, at: r.at })), night: C.night && { ...C.night }, gone: theyLeft(), gang: C.gang.length, folk: C.used || 0, roads: C.roads ? C.roads.filter(Boolean).map(r => r.len) : [] });   // (tests)
export const setCount = (c) => { C.c = c; };   // (tests)
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r2 = (n) => Math.round(n * 100) / 100;
const heroAt = (slot) => { for (const P of players) if ((P.local ? mySlot() : P.slot) === slot) return P.pos; return null; };
const party = () => players.filter(P => P.local || P.here).map(P => P.pos);
const far = (x, z) => Math.min(...party().map(p => Math.hypot(p.x - x, p.z - z)));
const drop = (e) => { const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } };
const pickOne = (l) => l[Math.random() * l.length | 0];
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'tcw', k }); }
const say = (who, line) => comms({ who, say: line }, { now: true, talk: true });   // (the host's comms go to every screen: game/story.js)

/* a road through the well: [x, z] corners → { at(d) → [x, z, yaw], len } */
function road(pts){
  const seg = []; let len = 0; for (let i = 1; i < pts.length; i++){ const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.01){ seg.push({ a, b, l, d: len, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }); len += l; } }
  return { len, at(d){ d = clamp(d, 0, len); let s = seg[0]; for (const q of seg){ if (q.d > d) break; s = q; } const k = (d - s.d) / s.l; return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k, s.yaw]; } };
}
/* from place to place on foot. Each leg is short, so none of them is a long look at the map */
function walkRoad(stops){
  const out = { x: 0, z: 0 }, open = ([x, z]) => navNearestOpen(x, z, 0, 5, out) ? [out.x, out.z] : [x, z], S = stops.map(open), pts = [S[0]], marks = [0]; let len = 0;
  for (let i = 1; i < S.length; i++){ const w = navRoute(...S[i - 1], ...S[i], 0, 260000) || [S[i]]; for (const q of w){ len += Math.hypot(q[0] - pts.at(-1)[0], q[1] - pts.at(-1)[1]); pts.push(q); } marks.push(len); }
  return Object.assign(road(pts), { marks });
}

/* ---------------- the horn ---------------- */
const counting = () => C.c < COUNT.first + COUNT.round;
function horn(){
  C.c = 0; const me = playerPos(); event('horn', V3(me.x * 0.7, 40, me.z * 0.7), {}); sfx(110, 1.8, 'sawtooth', 0.05, 104); C.tick = 0;
}
function clock(dt){
  C.c += dt; if (C.c >= C.period && !C.night && host()) all('horn');
  WELL.count.value = C.c; if (counting() && C.c > COUNT.first){ C.tick -= dt; if (C.tick <= 0){ C.tick = 0.16; const a = (C.c - COUNT.first) / COUNT.round * PI * 2 + COUNT.from, me = playerPos(); sfx(620 + (Math.random() * 60), 0.03, 'square', 0.006 + 0.016 * Math.max(0, Math.cos(wrap(a - Math.atan2(me.x, me.z)))), 480); } }   // (plates, a long way round, and then right beside you)
}

/* ---------------- the cells ---------------- */
/* st: 0 shut, with him in it · 1 open, and a bowl filling · 2 the bowl is full */
const fresh = () => cellLay.map((q) => ({ st: 0, fill: 0, slot: 0, dark: false, asked: false, q, G: null }));
function swap(i, slot){   // the host's
  const c = C.cells[i]; if (!c || c.st) return; if (i === LAST ? !(C.night && C.night.t > 0 && !C.over) : !(C.step && C.step.kind === 'count')) return;
  all('swap', { i, slot });
}
function cells(dt){
  for (const [i, c] of C.cells.entries()){
    if (c.st === 1 && (c.fill += dt / COUNTS.fill) >= 1){ c.fill = 1; c.st = 2; c.dark = false; if (Math.hypot(playerPos().x - c.q.x, playerPos().z - c.q.z) < 24) sfx(520, 0.06, 'square', 0.05, 300); }
    const due = answersAt(c.q.x, c.q.z); if (C.c < due){ c.asked = false; continue; } if (c.asked) continue; c.asked = true; if (!c.st || C.c > due + 1) continue;
    if (c.st === 1){ c.dark = true; if (host() && i !== LAST){ const [x, z] = c.q.spot; all('word', { a: 'ONE DID NOT ANSWER', b: 'Cell ' + c.q.n + '. The bowl was not full yet, and somebody is coming to look.', s: 3.4 }); raiseIt({ group: { position: V3(x, landY(x, z), z) } }, { x, z }); } }
    else if (!C.told && C.step && C.step.kind === 'count'){ C.told = true; showBanner('IT ANSWERED', 'There is nobody in there, and it answered.', 2.6, { kicker: 'TESSARIL' }); }
  }
}
const left = () => Math.max(0, C.period - C.c);
STEPS.count = {
  begin(s){ C.step = s; C.period = COUNTS.busy; if (host()){ C.c = Math.min(C.c, COUNTS.busy - COUNTS.first); if (counting()) C.c = COUNT.first + COUNT.round; } C.told = false; C.line = []; C.cells = fresh(); C.sent = 0; }, end(){ C.step = null; C.period = COUNTS.idle; },
  step: (dt, H, s) => C.cells.filter((c, i) => i < NCELL && c.st === 2).length >= s.n && C.c > COUNT.first + COUNT.round, guest(){},
  words(s){ const n = C.cells.filter((c, i) => i < NCELL && c.st).length, l = Math.ceil(left()); return counting() ? 'THE COUNT. DO NOT OPEN ANYTHING' : (n >= s.n ? 'WAIT FOR THE BOWLS TO FILL' : (l < COUNTS.fill - 1 ? 'WAIT FOR THE HORN · ' : s.task + ' · HORN IN ') + l + ' S') + ' · ' + n + ' / ' + s.n; },
  marks: () => C.cells.flatMap((c, i) => i < NCELL && !c.st ? [{ x: c.q.spot[0], z: c.q.spot[1], kind: 'obj' }] : []),
};
STEPS.lead = {
  begin(s){ C.step = s; if (!C.line.length) for (let i = 0; i < NCELL; i++) join(i, 0); }, end(){ C.step = null; C.line = []; C.trail.clear(); },
  step: (dt, H, s) => H.some(h => Math.hypot(h.x - s.at[0], h.z - s.at[1]) < s.r) && !watchHot(), guest(){},
  words: (s) => watchHot() ? 'LOSE THEM FIRST. DO NOT LEAD THEM THERE' : s.task, marks: (s) => [{ x: s.at[0], z: s.at[1], kind: 'obj' }],
};
/* he walks where you walked */
function join(i, slot){ const q = cellLay[i], [x, z] = q.spot; C.line.push({ slot, x, y: landY(x, z), z, yaw: 0, k: i * 0.31, tone: i, idle: 9 }); }
function walkLine(dt){
  if (C.line.length && theyLeft() && !questStep('full')) C.line = [];   // (he has gone down to the boats)
  if (!C.line.length) return; const seen = new Map();
  for (const P of players){ const s = P.local ? mySlot() : P.slot, T = C.trail.get(s) || C.trail.set(s, []).get(s), l = T[0], p = P.pos; if (!l || Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) > 0.4){ if (l && Math.hypot(p.x - l.x, p.z - l.z) > 14) T.length = 0; T.unshift({ x: p.x, y: p.y, z: p.z }); if (T.length > 90) T.pop(); } }
  for (const m of C.line){
    const n = seen.get(m.slot) || 0, T = C.trail.get(m.slot) || C.trail.get(0) || []; seen.set(m.slot, n + 1); const at = heroAt(m.slot) || playerPos(); let want = LINE.back + n * LINE.gap, a = { x: at.x, y: at.y, z: at.z }, to = null;
    for (const b of T){ const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (l >= want){ const k = want / l; to = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; break; } want -= l; a = b; }
    if (!to) to = T.length > 1 ? a : null; if (!to){ m.go = 0; continue; }
    const dx = to.x - m.x, dy = to.y - m.y, dz = to.z - m.z, l = Math.hypot(dx, dy, dz), v = Math.min(l, dt * (LINE.speed + Math.max(0, l - 3) * 1.4)); m.go = v / Math.max(dt, 1e-3);
    if (l > 0.02){ m.x += dx / l * v; m.y += dy / l * v; m.z += dz / l * v; if (v > dt * 0.3 && Math.hypot(dx, dz) > 0.05) m.yaw += wrap(Math.atan2(dx, dz) - m.yaw) * Math.min(1, dt * 9); } m.k += v / 1.5; if (m.go < 0.4) m.yaw += wrap(Math.atan2(at.x - m.x, at.z - m.z) - m.yaw) * Math.min(1, dt * 4);
  }
}

/* ---------------- the crank ---------------- */
STEPS.crank = {
  begin(s){ C.step = s; C.crank = { slot: null, a: lampNow().a, still: 0, strikes: 0 }; C.runs = RUNS.map(r => ({ r, R: null, k: 0, d: 0, mode: 'wait', lit: 0, end: false, t: 0 })); C.sent = 0; }, end(){ C.step = null; C.crank = null; C.runs = null; handLamp(null); },
  step(dt){ const K = C.crank; if (!C.runs.every(r => r.R)) return false;
    if (K.slot != null){ const p = heroAt(K.slot); if (!p || Math.hypot(p.x - CRANK.at[0], p.z - CRANK.at[1]) > CRANK.leave || Math.abs(p.y - CRANK.y) > 2 || watchHot()) K.slot = null; }
    if (K.slot == null){ K.still = 0; return false; }
    // it may hang for a moment. It may not stop
    const L = lampNow(); K.still = Math.max(0, K.still + (Math.abs(L.w) < CRANK.slow ? dt : -dt * 2.4)); if (K.still > CRANK.still){ K.still = 0; strike('IT STOPPED', 'They have rung up to ask why. Keep it moving.'); }
    for (const r of C.runs) runOne(r, dt, L.a); return C.runs.every(r => r.end); },
  guest(dt){ for (const r of C.runs || []) if (r.R && r.mode === 'run') r.d = Math.min(r.d + RUN.speed * dt, r.R.marks[r.k + 1] ?? r.R.len); },
  words(s){ const K = C.crank, n = C.runs ? C.runs.filter(r => r.end).length : 0; return !K || K.slot == null ? 'Take the crank, up beside the lamp' : (K.still > CRANK.warn ? 'KEEP IT MOVING' : C.runs.some(r => r.lit > 0) ? 'IT IS ON THEM. MOVE IT' : 'LOOK AWAY FROM THE PEOPLE RUNNING') + ' · ' + n + ' / ' + RUNS.length + ' away'; },
  marks: () => !C.crank || C.crank.slot == null ? [{ x: CRANK.at[0], z: CRANK.at[1], kind: 'obj' }] : (C.runs || []).filter(r => r.at && !r.end).map(r => ({ x: r.at[0], z: r.at[1], kind: 'obj' })),
};
function strike(a, b){ C.crank.strikes++; C.sent = 0; if (C.crank.strikes >= CRANK.strikes){ C.crank.strikes = 0; C.crank.slot = null; all('word', { a: 'THEY ARE COMING UP TO SEE', b: 'Give it a moment, and take the crank again.', s: 3 }); raiseIt({ group: { position: V3(CRANK.at[0], CRANK.y, CRANK.at[1]) } }, { x: CRANK.at[0], z: CRANK.at[1] }); } else all('word', { a, b, s: 2.4 }); }
/* one lot of them, on the host: they wait behind something, and go when the light is well past */
function runOne(r, dt, a){
  if (r.end) return; r.t += dt; if (r.t < r.r.go) return; const [x, z] = r.at || r.R.at(r.d), off = Math.abs(wrap(Math.atan2(x, z) - a)), lit = r.mode === 'run' && !!inLight({ x, y: landY(x, z), z });
  if (r.mode === 'wait'){ if ((r.rest = (r.rest ?? 1) - dt) <= 0 && off > CRANK.gap){ r.mode = 'run'; r.lit = 0; } return; }
  if (r.mode === 'back'){ r.d = Math.max(r.R.marks[r.k], r.d - RUN.speed * 1.2 * dt); if (r.d <= r.R.marks[r.k]){ r.mode = 'wait'; r.rest = 1.4; } return; }
  if (lit){ if ((r.lit += dt) >= CRANK.touch){ r.lit = 0; r.mode = 'back'; strike('IT FELL ON THEM', r.r.name[0] + r.r.name.slice(1).toLowerCase() + ' has gone back behind something. Try again.'); } return; }   // (they drop where they are, and hope)
  r.lit = Math.max(0, r.lit - dt); r.d += RUN.speed * dt; const next = r.R.marks[r.k + 1] ?? r.R.len;
  if (r.d >= next){ r.d = next; r.k++; if (r.k >= r.R.marks.length - 1){ r.end = true; all('word', { a: r.r.name + ' IS AWAY', b: 'Seven more who were never here.', s: 2 }); } else { r.mode = 'wait'; r.rest = 0.7; } }
}

/* ---------------- the Warden's orders ---------------- */
const posted = (k) => finished('orders') || (() => { const q = questStep('orders'); return !!q && (q.i > 1 || (q.i === 1 && q.got.includes(k))); })();
const leavers = () => new Set([...BOARDS.flatMap((b, k) => posted(k) ? b.beats : []), ...(theyLeft() ? Array.from({ length: 26 }, (_, i) => i).filter(i => !AFTER.beats.includes(i)) : [])]);
function orders(dt){   // the host's
  if ((C.look -= dt) > 0) return; C.look = 0.5; const L = leavers(); if (L.size !== C.gone){ C.gone = L.size; if (L.size) fewerBeats(Array.from({ length: 26 }, (_, i) => i).filter(i => !L.has(i))); }
  if (L.size) for (const e of enemies) if (e.beat != null && L.has(e.beat) && unaware(e) && !e.quits && !e.dead){
    const g = e.group.position, w = navRoute(g.x, g.z, ...MARCH_OFF.to, 0, 400000); e.quits = true; e.hired = true; const n = C.gang.length; if (n % 3 === 0) all('bark', { n: e.nid, s: pickOne(MARCH_OFF.look) }); e.beat = null; e.zq = null;
    Object.assign(e.patrol, { pts: [[g.x, g.z], ...(w || [[g.x, g.z]])], k: 1, dir: 1, wait: 1.2 + (n % 4) * 0.5, spd: MARCH_OFF.spd, look: null }); C.gang.push({ e, t: 0 }); break;   // (one at a time: a long way to look up)
  }
  for (let i = C.gang.length - 1; i >= 0; i--){ const m = C.gang[i], g = m.e.group.position; if (m.e.dead || !enemies.includes(m.e)){ C.gang.splice(i, 1); continue; } if (!unaware(m.e)) continue; m.t += 0.5; if (Math.hypot(g.x - MARCH_OFF.to[0], g.z - MARCH_OFF.to[1]) < 8 || (far(g.x, g.z) > MARCH_OFF.gone && m.t > 8) || m.t > 120){ drop(m.e); C.gang.splice(i, 1); } }
}

/* ---------------- the night they all leave ---------------- */
const hornAt = () => NIGHT.horn + (finished('bowls') ? NIGHT.ease : 0);
STEPS.night = {
  begin(s){ C.step = s; C.night = { t: 0, said: 0, over: null }; C.period = 1e9; if (C.c < 20) C.c = 20; C.cells = fresh(); C.cells.forEach((c, i) => { if (i < LAST){ c.st = 2; c.fill = 1; } }); C.sent = 0; event('topple', V3(playerPos().x, 6, playerPos().z)); sfx(70, 1.6, 'sawtooth', 0.07, 40); },
  end(){ C.step = null; C.period = COUNTS.idle; handLamp(null); if (C.night && C.night.over != null) C.over = true; else C.night = null; },   // (put aside half way, it has not happened; else the boats still have a way to go)
  step(dt){
    const N = C.night; N.t += dt; const run = (L, t) => { for (; N.said < L.length && t >= L[N.said][0]; N.said++) say(L[N.said][1], L[N.said][2]); };
    if (N.over == null){ run(NIGHT.lines, N.t); if (N.t >= hornAt()){ N.over = 0; N.said = 0; N.late = C.cells[LAST].st !== 2; C.sent = 0; all('horn'); } return false; }
    N.over += dt; run(NIGHT.over, N.over); if (N.late && !N.wrote && N.over > NIGHT.done){ N.wrote = true; say(...NIGHT.late); }
    if (N.over < NIGHT.done + (N.late ? 5 : 0) || C.cells[LAST].st !== 2) return false; C.over = true; all('word', { a: NIGHT.banner[0], b: NIGHT.banner[1], s: 6 }); return true; },
  guest(dt){ const N = C.night; if (N){ N.t += dt; if (N.over != null) N.over += dt; } },
  words(s){ const N = C.night, c = C.cells[LAST]; if (!N) return s.task; if (N.over != null) return c.st ? 'Watch' : 'IT DID NOT ANSWER. PUT THE BOWL DOWN'; const l = Math.max(0, Math.ceil(hornAt() - N.t)); return (c.st === 2 ? 'Watch them go' : c.st ? 'It is filling' : s.task) + ' · HORN IN ' + l + ' S'; },
  marks: () => C.cells[LAST].st ? [] : [{ x: cellLay[LAST].spot[0], z: cellLay[LAST].spot[1], kind: 'obj' }],
};
/* the ways out, worked out one at a time while you are still at the bars */
function roads(){
  const Q = questStep('full'); if (!C.night && !(Q && Q.i < 2)) return; C.roads ||= []; const i = C.roads.length; if (i >= NIGHT.from.length || C.t < (C.nextRoad || 0)) return; C.nextRoad = C.t + 0.5;
  const [at, lvl] = NIGHT.from[i], stops = [at]; for (let l = lvl; l < 4; l++){ const r = rampLay.filter(r => r.i === l).sort((a, b) => cost(at, a) - cost(at, b))[0]; stops.push(inwards(r.foot, -3), inwards(r.head, 3)); } stops.push([0, 196], NIGHT.dock); C.roads.push(walkRoad(stops));
}
const cost = (at, r) => r.s === 's' ? Math.abs(r.t - at[0]) * 0.2 : 1e3 + Math.hypot(r.foot[0] - at[0], r.foot[1] - at[1]);
const inwards = ([x, z], d) => { const u = Math.max(Math.abs(x), Math.abs(z)), k = (u + d) / u; return Math.abs(x) > Math.abs(z) ? [x * k, z] : [x, z * k]; };

/* ---------------- what you see ---------------- */
const TONES = [0xffffff, 0xe4e6f0, 0xf4f6ff, 0xd0d4e4];
/* two of everybody: a fine one for the few beside you, and a plain one for the rest of the three hundred. [look][far] */
function crowd(){ return C.folk ||= Array.from({ length: LOOKS }, (_, i) => [[CLOSE, FINE], [CROWD, COARSE]].map(([n, cell]) => { const K = crowdOf(null, n, { body: () => buildCivilian('prisoner', 'grey' + i), id: 'tessaril' + i, clips: FOLK_CLIPS, cell }); for (let j = 0; j < n; j++) K.tone(j, TONES[(j * 7 + i) % 4]); K.used = 0; C.root.add(K.group); return K; })); }
let used = 0; const person = (x, y, z, yaw, clip, k, s = 1) => { const F = crowd()[used++ % LOOKS], me = playerPos(), K = Math.hypot(me.x - x, me.z - z) < 17 && F[0].used < CLOSE ? F[0] : F[1]; if (K.used < (K === F[0] ? CLOSE : CROWD)) K.set(K.used++, x, y, z, yaw, clip, k, s); };
function people(dt){
  used = 0; if (C.folk) for (const F of C.folk.flat()){ F.step(dt); F.used = 0; } const me = playerPos();
  for (const m of C.line) person(m.x, m.y, m.z, m.yaw, m.go > 3.4 ? 'hurry' : m.go > 0.4 ? 'walk' : watchHot() ? 'cower' : 'stand', m.k, 0.96);
  if ((finished('bowls') && !theyLeft() && !C.night) && Math.hypot(me.x - HIDE.at[0], me.z - HIDE.at[1]) < 90) HIDE.sit.forEach(([x, z], i) => person(x, landY(x, z), z, Math.atan2(204 - x, 26 - z), i % 2 ? 'sit' : 'nod', 0, 0.96));
  for (const r of C.runs || []){ if (!r.R || r.end) continue; const hold = r.mode === 'wait' || r.lit > 0; for (let j = 0; j < r.r.n; j++){ const d = r.d - (r.mode === 'wait' ? 0 : j * RUN.gap), [x, z, yaw] = r.R.at(d), a = j * 2.4, w = r.mode === 'wait' ? 0.5 + j * 0.16 : 0.35, px = x + Math.sin(a) * w, pz = z + Math.cos(a) * w; person(px, landY(px, pz), pz, yaw + (r.mode === 'back' ? PI : 0), hold ? 'cower' : 'hurry', d / 2.2 + j * 0.3, 0.96); } r.at = r.R.at(r.d); }
  const N = C.night; if (N && C.roads && N.t < 260){ C.roads.forEach((R, i) => { for (let j = 0; j < 28; j++){ const d = (N.t - 1.5 - (i % 3)) * NIGHT.speed - j * NIGHT.gap * 1.9; if (d < 0 || d > R.len) continue; const [x, z, yaw] = R.at(d), o = Math.sin(j * 2.3 + i) * NIGHT.side * Math.min(1, d / 6), px = x + Math.cos(yaw) * o, pz = z - Math.sin(yaw) * o, s = 0.92 + (j * 5 % 4) * 0.03; person(px, landY(px, pz), pz, yaw, 'hurry', d / 2.2 + j * 0.37, s * smooth((R.len - d) / 1.5)); } }); }
  C.used = used; if (C.folk) for (const F of C.folk.flat()){ for (let j = F.used; j < (F.was || 0); j++) F.hide(j); F.was = F.used; F.group.visible = F.used > 0; if (F.used) F.flush(); }
}
const M = {};   // (materials, once)
const mats = () => M.lamp ? M : Object.assign(M, { lamp: new THREE.MeshBasicMaterial({ color: 0xeef4ff, toneMapped: false }), out: new THREE.MeshBasicMaterial({ color: 0x14161e }), bad: new THREE.MeshBasicMaterial({ color: 0xff4030, toneMapped: false }), hole: new THREE.MeshBasicMaterial({ color: 0x05060a }), leaf: new THREE.MeshStandardMaterial({ color: 0x3a3c4c, roughness: 0.7, metalness: 0.3 }), tin: new THREE.MeshStandardMaterial({ color: 0xb4bac8, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide }), water: new THREE.MeshBasicMaterial({ color: 0x8cb4e0 }), wood: new THREE.MeshStandardMaterial({ color: 0x5c5046, roughness: 0.9 }), paper: new THREE.MeshBasicMaterial({ color: 0xd8dce4 }), grey: new THREE.MeshBasicMaterial({ color: 0x6c7080 }), red: new THREE.MeshStandardMaterial({ color: 0xa84434, roughness: 0.6 }), brass: new THREE.MeshStandardMaterial({ color: 0xb8944c, roughness: 0.4, metalness: 0.6 }), rope: new THREE.MeshBasicMaterial({ color: 0x9cc0ff, transparent: true, opacity: 0.5 }), hull: new THREE.MeshLambertMaterial({ color: 0x2c3040 }) });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
const faceYaw = (s) => ({ s: PI, n: 0, e: -PI / 2, w: PI / 2 })[s];
/* one of the marked cells: its lamp, a door on its hinge, the dark behind it, a bowl on the plate and a leak over it */
function cellMesh(c){
  const m = mats(), g = new THREE.Group(), q = c.q, leaf = new THREE.Group(), bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.13, 0.17, 14, 1, true), m.tin), wet = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14).rotateX(-PI / 2), m.water), drip = box(0.03, 0.16, 0.03, m.water), lamp = box(0.86, 0.17, 0.16, m.lamp, 0, 2.76, 0.16), hole = box(1.24, 2.2, 0.02, m.hole, 0, 1.16, 0.09);
  leaf.add(box(1.24, 2.2, 0.1, m.leaf, 0.62, 0, 0), box(0.5, 0.1, 0.06, m.tin, 0.62, 0.5, 0.06)); leaf.position.set(-0.62, 1.16, 0.12); const shelf = box(0.7, 0.1, 0.42, m.leaf, 0.2, 0.62, 0.26); bowl.position.set(0.2, 0.76, 0.26); wet.position.set(0.2, 0.7, 0.26);
  g.add(lamp, hole, leaf, shelf, bowl, wet, drip); g.position.set(q.x, q.low, q.z); g.rotation.y = faceYaw(q.s); C.root.add(g); return { g, leaf, bowl, wet, drip, lamp, hole, shelf, open: 0 };
}
function drawCells(dt){
  const me = playerPos(), m = mats();
  for (const [i, c] of C.cells.entries()){
    c.G ||= cellMesh(c); const D = c.G, st = theyLeft() ? 2 : c.st || (finished('bowls') && i < LAST && !(C.step && C.step.kind === 'count') ? 2 : 0), near = Math.hypot(me.x - c.q.x, me.z - c.q.z) < 70, due = answersAt(c.q.x, c.q.z), up = C.c > due && C.c < due + 1.2;
    const want = theyLeft() ? 0.35 : c.st === 1 && c.fill < 0.6 ? 1.5 : 0.12; D.open += ((st ? want : 0) - D.open) * Math.min(1, dt * 5); D.leaf.rotation.y = -D.open; D.hole.visible = D.shelf.visible = D.bowl.visible = st > 0 && near; D.wet.visible = st > 0 && near; const f = st === 2 ? 1 : c.fill; D.wet.position.y = 0.69 + f * 0.13; D.wet.scale.setScalar(0.62 + f * 0.38); D.drip.visible = st > 0 && near; const u = (C.t * 1.6 + i * 0.3) % 1; D.drip.position.set(0.2, 2.1 - u * u * 1.3, 0.26);
    D.lamp.material = c.dark ? m.bad : C.c < due && C.c > COUNT.out ? m.out : m.lamp; D.lamp.scale.setScalar(up && !c.dark ? 1.25 : 1);
  }
}
/* the doors, once every one of them is open: a leaf ajar and the dark behind it, down the whole of the bottom row */
function drawAjar(){
  const N = C.night, k = theyLeft() ? 0.4 : N ? 1.15 * smooth(N.t / 1.2) : 0; if (k === C.ajar) return; C.ajar = k; if (!k){ if (C.doors) C.doors.visible = false; return; }
  const L = doorLay.filter(d => !d.cell); if (!C.doors){ const m = mats(), a = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, 2.2, 0.08).translate(0.62, 0, 0), m.leaf, L.length), b = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, 2.2, 0.02), m.hole, L.length); a.frustumCulled = b.frustumCulled = false; C.doors = new THREE.Group(); C.doors.add(a, b); C.root.add(C.doors); }
  const O = new THREE.Object3D(), [a, b] = C.doors.children; C.doors.visible = true; L.forEach((d, i) => { const y = faceYaw(d.s), s = Math.sin(y), c = Math.cos(y); O.position.set(d.x + s * 0.09, d.low + 1.16, d.z + c * 0.09); O.rotation.set(0, y, 0); O.updateMatrix(); b.setMatrixAt(i, O.matrix); O.position.set(d.x + s * 0.12 - c * 0.62, d.low + 1.16, d.z + c * 0.12 + s * 0.62); O.rotation.y = y - k * (0.7 + (i * 7 % 5) * 0.12); O.updateMatrix(); a.setMatrixAt(i, O.matrix); }); a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
}
/* the boards, the bars, the crank, and a light over each lot of people so that you can find them from up there */
function props(){
  const m = mats(), P = C.props = { sheets: [], bars: [], dots: [] };
  for (const b of BOARDS){ const [x, z] = b.at, y = landY(x, z), g = new THREE.Group(), a = Math.atan2(-x, -z), sheet = box(0.6, 0.8, 0.02, m.paper, 0.1, 1.7, 0.08), old = box(0.5, 0.7, 0.02, m.grey, -0.5, 1.66, 0.07); g.add(box(0.12, 2.5, 0.12, m.wood, -0.95, 1.25, 0), box(0.12, 2.5, 0.12, m.wood, 0.95, 1.25, 0), box(2, 1.3, 0.08, m.wood, 0, 1.7, 0), old, sheet); g.position.set(x - Math.sin(a) * 1.3, y, z - Math.cos(a) * 1.3); g.rotation.y = a; C.root.add(g); P.sheets.push(sheet); }
  for (const b of BARS){ const u = Math.abs(b.x) > Math.abs(b.z), g = new THREE.Group(), y = landY(b.x, b.z), a = u ? (b.x > 0 ? -PI / 2 : PI / 2) : b.z > 0 ? PI : 0, arm = new THREE.Group(); arm.add(box(0.14, 1.9, 0.14, m.red, 0, 0.9, 0), box(0.7, 0.16, 0.16, m.tin, 0, 1.85, 0)); arm.position.y = 0.5; g.add(box(1.5, 0.6, 0.7, m.leaf, 0, 0.3, 0), arm); g.position.set(b.x - Math.sin(a) * 1.3, y, b.z - Math.cos(a) * 1.3); g.rotation.y = a; C.root.add(g); P.bars.push(arm); }
  { const g = new THREE.Group(), w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), m.brass), box(0.8, 0.05, 0.05, m.brass), box(0.05, 0.8, 0.05, m.brass), box(0.06, 0.06, 0.3, m.brass, 0.4, 0, 0.15)); w.position.set(0, 1.15, 0); g.add(box(0.3, 1.1, 0.3, m.leaf, 0, 0.55, -0.16), w); g.position.set(CRANK.at[0] - 1.25, CRANK.y, CRANK.at[1]); g.rotation.y = PI / 2; C.root.add(g); P.wheel = w; }
  for (const _ of RUNS){ const d = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0x9cffb0, toneMapped: false, fog: false, transparent: true, opacity: 0.9, depthTest: false })); d.renderOrder = 9; d.visible = false; C.root.add(d); P.dots.push(d); }
}
function drawProps(){
  const P = C.props, Q = questStep('full'); P.sheets.forEach((s, k) => { s.visible = posted(k); }); P.bars.forEach((b, k) => { const down = theyLeft() || C.night || (Q && (Q.i > 0 || Q.got.includes(k))); b.rotation.x += ((down ? 1.25 : -0.15) - b.rotation.x) * 0.14; }); P.wheel.rotation.z = lampNow().a * 6;
  P.dots.forEach((d, k) => { const r = C.runs && C.runs[k]; d.visible = !!(r && r.at && !r.end && C.crank.slot === mySlot()); if (!d.visible) return; const [x, z] = r.at, y = landY(x, z) + 3.4, me = playerPos(); d.position.set(x, y, z); d.scale.setScalar(Math.hypot(me.x - x, me.z - z, me.y - y) * 0.0105 * (1 + 0.15 * Math.sin(C.t * 5))); d.material.color.setHex(r.lit > 0 || r.mode === 'back' ? 0xff5040 : r.mode === 'run' ? 0x7cffa0 : 0xffd070); });
}
/* nine boats, dark, off the point; and then on the sea, each with one lamp */
function drawBoats(){
  const N = C.night, t = N ? N.t : 0; if (!N || t > 260){ if (C.boats) C.boats.visible = false; return; }
  if (!C.boats){ const m = mats(), g = C.boats = new THREE.Group(), hull = new THREE.CylinderGeometry(3.2, 1.8, 13, 6, 1).rotateX(PI / 2).scale(1, 0.55, 1); for (let i = 0; i < NIGHT.boats; i++){ const b = new THREE.Group(); b.add(new THREE.Mesh(hull, m.hull), box(2.4, 2.4, 3.4, m.hull, 0, 2.2, -2), box(0.5, 0.5, 0.5, m.lamp, 0, 4.4, -2)); g.add(b); } C.root.add(g); }
  C.boats.visible = true; C.boats.children.forEach((b, i) => { const go = Math.max(0, t - 34 - i * 7), x = -30 + (i % 5) * 26 + go * (i % 2 ? 1.4 : -0.8), z = 268 + (i % 3) * 13 + go * 4.2; b.position.set(x, 9 + Math.sin(C.t * 0.9 + i) * 0.4, z); b.rotation.set(Math.sin(C.t * 0.8 + i) * 0.05, go > 0 ? 0 : PI / 2, Math.sin(C.t * 0.6 + i * 2) * 0.07); b.children[2].visible = go > 6; });
}

/* ---------------- F ---------------- */
const act = (k, o) => { const s = mySlot(); if (host()) DO[k](s, o); else send({ ...o, t: 'tcf', k }); };
const DO = {
  swap: (s, { i }) => swap(i | 0, s),
  crank(s, { on: up }){ const K = C.crank; if (!K) return; if (up && K.slot == null && !watchHot()) K.slot = s; else if (!up && K.slot === s) K.slot = null; C.sent = 0; },
  yaw(s, { y }){ if (C.crank && C.crank.slot === s && Number.isFinite(y)) C.crank.a = wrap(y); },
};
EXTRAS.unshift({
  pick(){
    if (!C.on || G.zone !== KEY || player.ride) return null; const me = playerPos();
    if (C.crank && Math.abs(me.y - CRANK.y) < 2){ const d = Math.hypot(me.x - CRANK.at[0], me.z - CRANK.at[1]); if (C.crank.slot === mySlot()) return { words: 'LET GO OF THE CRANK', tap: () => act('crank', { on: false }) }; if (d < CRANK.r && C.crank.slot == null) return watchHot() ? { words: 'WAIT UNTIL THEY STOP LOOKING', tap(){} } : { words: 'TAKE THE CRANK', tap: () => act('crank', { on: true }) }; }
    const night = !!C.night && C.night.t > 0, on_ = C.step && C.step.kind === 'count'; if (on_ || (night && !theyLeft())) for (const [i, c] of C.cells.entries()){
      if (c.st || (i === LAST) !== night) continue; const [x, z] = c.q.spot; if (Math.hypot(me.x - x, me.z - z) > COUNTS.reach || Math.abs(me.y - c.q.low) > 2) continue;
      if (watchHot()) return { words: 'NOT WITH THEM LOOKING FOR YOU', tap(){} }; if (counting() && !night) return { words: 'WAIT FOR HIM TO ANSWER', tap(){} };
      return { words: i === LAST ? 'OPEN IT, AND LEAVE THE LAST BOWL' : left() + answersAt(c.q.x, c.q.z) < COUNTS.fill ? 'OPEN IT · THE BOWL MAY NOT FILL IN TIME' : 'OPEN IT, AND LEAVE A BOWL', tap: () => act('swap', { i }) }; }
    return null;
  },
  marks: () => [],
});

/* ---------------- told to everyone ---------------- */
const HEAR = {
  horn, word({ a, b, s }){ showBanner(a, b, s || 3, { kicker: 'TESSARIL' }); }, bark({ n, s }){ const e = enemies.find(e => e.nid === n && !e.dead); if (e) bark(e.group, s); },
  swap({ i, slot }){ const c = C.cells[i]; if (!c || c.st) return; c.st = 1; c.fill = 0; c.slot = slot; c.asked = C.c < answersAt(c.q.x, c.q.z) ? false : true; const [x, z] = c.q.spot, p = V3(x, c.q.low, z); join(i, slot); SFX.land(0.3); sfx(180, 0.3, 'square', 0.05, 90); puff(p, 0x8c94b0, 0.8, 0.4); if (i === LAST) say('THE SCHOOLTEACHER', 'It is raining. Oh, you did say. ...Is it all of them? Is it really all of them?'); },
};
on('tcw', (m) => { if (net.role === 'guest' && C.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('tcf', (m) => { if (net.role === 'host' && C.on && Object.hasOwn(DO, m.k)) DO[m.k](m.from, m); });
function tell(dt){
  if (net.role !== 'host' || !connected() || (C.sent -= dt) > 0) return; const K = C.crank; C.sent = K ? 0.15 : 0.8;
  send({ t: 'tc', c: r2(C.c), s: C.cells.map(q => [q.st, r2(q.fill), q.slot, q.dark ? 1 : 0]), k: K ? [K.slot, r2(K.still)] : null, r: C.runs ? C.runs.map(r => [r.k, r2(r.d), r.mode, r.lit > 0 ? 1 : 0, r.end ? 1 : 0]) : null, n: C.night ? [r2(C.night.t), C.night.over == null ? null : r2(C.night.over)] : null });
}
on('tc', (d) => {
  if (net.role !== 'guest' || !C.on) return; if (Math.abs(C.c - d.c) > 0.4) C.c = d.c;
  d.s.forEach(([st, fill, slot, dark], i) => { const c = C.cells[i]; if (!c) return; if (st && !c.st && i !== LAST && C.step && (C.step.kind === 'count' || C.step.kind === 'lead') && C.line.length < NCELL) join(i, slot); c.st = st; c.fill = fill; c.dark = !!dark; });
  if (d.k && C.crank){ C.crank.slot = d.k[0]; C.crank.still = d.k[1]; } if (d.r && C.runs) d.r.forEach(([k, at, mode, lit, end], i) => { const r = C.runs[i]; if (Math.abs(r.d - at) > 1.2) r.d = at; Object.assign(r, { k, mode, lit, end: !!end }); });
  if (d.n && C.night){ if (Math.abs(C.night.t - d.n[0]) > 0.4) C.night.t = d.n[0]; C.night.over = d.n[1]; }
});

export function startCount(onNow){
  Object.assign(C, { on: onNow, t: 0, root: null, step: null, c: 30, period: COUNTS.idle, cells: [], line: [], crank: null, runs: null, night: null, roads: null, nextRoad: 0, folk: null, gang: [], gone: 0, look: 0, sent: 0, over: false, doors: null, ajar: 0, boats: null, props: null, used: 0, yawT: 0 }); C.trail.clear(); WELL.count.value = 99; handLamp(null); if (!onNow) return;
  C.root = new THREE.Group(); C.root.name = 'tessaril-count'; C.root.userData.noBake = true; shared.arenaGroup.add(C.root); C.cells = fresh(); props();
}
/* once a frame (game/tessaril.js) */
export function updateCount(dt){
  if (!C.on) return; C.t += dt; clock(dt); cells(dt); walkLine(dt); roads(); if (host()) orders(dt);
  if (C.night && !(C.step && C.step.kind === 'night')){ C.night.t += dt; C.night.over += dt; }
  if (C.runs){ const r = C.runs.find(r => !r.R); if (r && C.t > (C.nextRoad || 0)){ C.nextRoad = C.t + 0.15; const R = rampLay.find(q => q.i === 3 && q.s === r.r.ramp), low = rampLay.find(q => q.i === 2 && q.s === r.r.ramp), s = r.r.stops; r.R = walkRoad([s[0], ...(r.r.low ? [inwards(low.foot, -3), inwards(low.head, 3)] : []), ...s.slice(1), inwards(R.foot, -3), inwards(R.head, 3), r.r.end]); r.at = r.R.at(0); } }
  const K = C.crank; if (K && K.slot != null){ if (K.slot === mySlot()){ K.a = wrap(G.yaw); if (!host() && (C.yawT -= dt) <= 0){ C.yawT = 0.1; send({ t: 'tcf', k: 'yaw', y: r2(K.a) }); } } handLamp(K.a, CRANK.rate); } else if (C.night && C.night.t < 150 && !theyLeft()) handLamp(NIGHT.sea, 0.6); else handLamp(null);
  people(dt); drawCells(dt); drawAjar(); drawProps(); drawBoats(); tell(dt); if (C.night && C.night.t > 260) C.night = null;
}
