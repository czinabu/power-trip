// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VORRAN, THE SHIPYARD (data/zone-vorran.js): the clock the yard runs on, the lifts and whoever is standing on one, the cages, the people, the
// places worth finding, and the wardens on her decks.
//
//   · A LIFT is only a floor that moves: stand on it and you go where it goes (carry), jump off whenever you like. Nobody is asked to press anything.
//   · A POST of wardens keeps to its own deck. It hears nothing: it knows of you when one of them sees you, or when one of them is hit.
//     The next deck never knows. Over the edge they go all the way down (enemies/footing.js).
//
// In a party the host owns the wardens and the clock (game/kheldar-watch.js carries it, as it does Vell's); every screen has its own people.

import * as THREE from 'three';
import { G, asSix, enemies, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { startRide } from '../player/ride.js';
import { allies } from '../allies/squad.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { damageEnemy } from '../enemies/damage.js';
import { unaware } from '../enemies/patrol.js';
import { groundAt, segBlockedTall } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { motes, puff } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { rng } from '../world/shapes.js';
import { CLOCK, CUT, DECK, FOLK, HER, LIFT, LIFTS, POST, POSTS, SIGHTS, YARDMEN, cages, liftAt, onDeck } from '../data/zone-vorran.js';
import { DRESS } from '../data/vorran-dress.js';
import { AFTER, VORRAN_QUESTS } from '../data/vorran-quests.js';
import { stepVorran } from '../world/zones/vorran-sets.js';
import { castFigure, stepFigure } from './cast.js';
import { launchNow, ridingIs, shiftOver, startLaunch, updateLaunch } from './vorran-launch.js';
import { BODY, EXTRAS } from './zone-quests.js';
import { startWatch } from './kheldar-watch.js';
import { leanList } from './lineups.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'vorran', NEAR = 46, REACH = 2.8, TURN = 7, LOOKS = 4, FINE = [0.034, 0.028];
const K = { on: false, root: null, level: null, t: 0, men: [], rows: [], lift: null, was: [], posts: [], look: 0, stray: 0 }, O = {};
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const vorranNow = () => ({ on: K.on, t: CLOCK.t, lift: K.lift, lifts: LIFTS.map(c => { const o = liftAt(c, CLOCK.t); return { id: c.id, x: o.x, y: o.y, z: o.z, left: o.left, k: o.k, up: o.up }; }), men: K.men.map(m => ({ id: m.id, x: m.at[0], y: m.y, z: m.at[1], up: !!(m.F && m.F.g.visible) })), folk: K.rows.reduce((n, r) => n + r.at.length, 0),
  posts: K.posts.map(p => ({ id: p.id, out: p.foes.length, calm: p.foes.filter(unaware).length, rest: p.rest })), ride: player.ride ? player.ride.kind : null, launch: launchNow(), sights: sights().map(s => ({ id: s.id, at: s.at, y: s.y })), found: Object.keys(zoneMemo(KEY).looks || {}) });   // (tests)

const YARD = { BEATS: [], WATCH: { rest: 60, cap: {}, cool: 1, word: 0, drain: 1, reach: 0, range: 0, clear: 0, drop: 0 }, kicker: 'VORRAN', beam: () => CLOCK.t, setBeam: (v) => { if (Math.abs(v - CLOCK.t) > 0.12) CLOCK.t = v; }, teach: {
  jedi: () => ['STAND ON WHAT IS BEING LIFTED', 'The cranes never stop. Step onto a plate when it touches the ground, and it takes you up to her.'],
  mando: () => ['STAND ON WHAT IS BEING LIFTED', 'The cranes never stop. Step onto a plate when it touches the ground. It saves fuel.'],
  trooper: () => ['STAND ON WHAT IS BEING LIFTED', 'The cranes never stop. Step onto a plate when it touches the ground. Your squad will find the stairs.'] } };

/* ---------------- the lifts ---------------- */
/* is somebody whose feet are at p standing on the load that is at o? */
const aboard = (p, o, c, vy = 0) => vy < 0.5 && Math.abs(p.x - o.x) < (c.hx || LIFT.hx) + 0.35 && Math.abs(p.z - o.z) < (c.hz || LIFT.hz) + 0.35 && p.y > o.y - 0.7 && p.y < o.y + 0.45;
function lifts(){
  const me = playerPos(), was = K.was; K.lift = null;
  LIFTS.forEach((c, i) => {
    const o = liftAt(c, CLOCK.t, O), w = was[i]; if (CLOCK.t < c.bare || c.stop != null && CLOCK.t > c.stop + 0.2){ was[i] = null; return; } if (!w){ was[i] = { x: o.x, y: o.y, z: o.z, still: o.left > 0 }; return; }
    const dx = o.x - w.x, dy = o.y - w.y, dz = o.z - w.z, far = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 6;   // (a guest's clock put right: nobody is thrown across the yard for it)
    if (!far){
      if (!player.ride && player.hp > 0 && aboard(me, w, c, player.vy)){ me.x += dx; me.z += dz; me.y = Math.max(me.y + dy, o.y); player.groundY = o.y; player.grounded = true; player.vy = Math.min(0, player.vy); K.lift = c.id; }
      for (const a of allies) if (!a.net && aboard(a.group.position, w, c)){ const p = a.group.position; p.x += dx; p.z += dz; p.y = o.y; }
    }
    const still = o.left > 0; if (still !== w.still){ const d = Math.hypot(me.x - o.x, (me.y - o.y) * 0.6, me.z - o.z); if (d < 34){ const v = 0.09 * (1 - d / 34); sfx(still ? 74 : 110, still ? 0.3 : 0.5, 'sawtooth', v, still ? 46 : 160); if (still) puff(V3(o.x, o.y + 0.05, o.z), 0xb8a898, 1.4, 0.5); } }
    w.x = o.x; w.y = o.y; w.z = o.z; w.still = still;
  });
}
/* a squad left behind took the stairs: once you have been standing up there for a moment they come up behind you */
function strays(dt){
  const me = playerPos(); if (K.lift || player.ride || !player.grounded || me.y < 6 || G.coopGuest){ K.stray = 0; return; }
  const lost = allies.filter(a => !a.net && a.state !== 'down' && Math.abs(a.group.position.y - me.y) > 3.5 && (!a.ord || a.ord.kind === 'follow') && !(a.group.position.y > me.y && LIFTS.length && Math.hypot(a.group.position.x - me.x, a.group.position.z - me.z) < 6)); if (!lost.length){ K.stray = 0; return; } if ((K.stray += dt) < 2.2) return; K.stray = 0;
  lost.forEach((a, i) => { for (let k = 0; k < 14; k++){ const t = G.yaw + Math.PI + (k % 2 ? 1 : -1) * ((k >> 1) * 0.42 + i * 0.3), r = 2.6 + (k % 3) * 0.9, x = me.x + Math.sin(t) * r, z = me.z + Math.cos(t) * r; if (Math.abs(groundAt(x, z, me.y + 0.4) - me.y) > 0.3 || segBlockedTall(me.x, me.z, x, z, me.y + 1.2) || allies.some(b => b !== a && Math.hypot(b.group.position.x - x, b.group.position.z - z) < 1.1 && Math.abs(b.group.position.y - me.y) < 2)) continue; a.group.position.set(x, me.y, z); a.mv.x = a.mv.z = 0; a.legs = null; a.rt = null; break; } });
}

/* ---------------- the cages ---------------- */
function cage(c, up){
  const p = playerPos(), [fx, fz] = c.foot, [tx, tz] = c.top, h = c.y1 - c.y0, time = 1.1 + h / 13, y1 = c.y1 + 0.02;
  startRide({ kind: 'winch', x0: p.x, y0: p.y, z0: p.z, line: V3(fx, c.y1 + 4, fz), jump: () => true, off(r, why){ player.moveVel.set(0, 0, 0); if (why === 'done'){ SFX.land(0.25); puff(V3(p.x, p.y + 0.1, p.z), 0xa8a098, 0.7, 0.3); } },
    step(r, dt, pp){
      const k = r.t / time, out = smooth(k / 0.16), inn = smooth((k - 0.84) / 0.16), mid = smooth((k - 0.05) / 0.82), ex = up ? tx : fx, ez = up ? tz : fz, sx = fx, sz = fz;
      pp.x = r.x0 + (sx - r.x0) * out + (ex - sx) * inn; pp.z = r.z0 + (sz - r.z0) * out + (ez - sz) * inn; pp.y = up ? r.y0 + (y1 + 0.4 - r.y0) * mid - 0.4 * inn : r.y0 + (c.y0 + 0.02 - r.y0) * mid; return k >= 1;
    } });
  sfx(300, 0.06, 'square', 0.05, 180); SFX.dash();
}

/* ---------------- what F would do from here ---------------- */
for (const k in DRESS) BODY.dress['vorran:' + k] = DRESS[k];
const ASK = new Set(VORRAN_QUESTS.map(q => q.giver.body)), gone = () => HER.at === 'gone';   // (those who ask for something are game/zone-quests.js's)
const sights = () => gone() ? SIGHTS.map(s => { const n = AFTER.sights[s.id]; return !n ? s : typeof n === 'string' ? { ...s, line: n, byHero: null } : { ...s, ...n, byHero: null }; }) : SIGHTS;
const nextLine = (m) => { const own = m[asSix() && m.six ? 'six' : G.hero], L = gone() && AFTER.say[m.id] ? AFTER.say[m.id] : own ? [own, ...m.say] : m.say; return L[m.n++ % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY || player.ride) return null; const me = playerPos(); let out = null, bd = REACH;
    const near = (x, z, y, r, f) => { if (Math.abs(me.y - y) > 2.4) return; const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const c of cages()){ near(...c.foot, c.y0, 2.6, () => ({ words: 'TAKE THE CAGE UP · ' + c.to, tap: () => cage(c, true) })); near(...c.top, c.y1, 2.6, () => ({ words: 'TAKE THE CAGE DOWN', tap: () => cage(c, false) })); }
    for (const m of K.men) near(m.at[0], m.at[1], m.y, REACH, () => ({ words: 'TALK · ' + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }));
    for (const s of sights()) near(s.at[0], s.at[1], s.y || 0, REACH + 0.6, () => ({ words: s.label, tap: () => look(s) }));
    return out;
  },
  marks: () => K.on && G.zone === KEY ? sights().filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[asSix() && s.byHero.six ? 'six' : G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], (s.y || 0) + 1, s.at[1]), 0xffd8a0, 18, 1.2); }
  showBanner(s.title, s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND' : 'VORRAN' });
}

ridingIs(() => K.lift);

/* ---------------- the wardens ---------------- */
const ON = (p, h) => h.y > DECK[p.deck].y - 2 && h.y < DECK[p.deck].y + 8;   // (up on that deck with them, or in the air over it)
const mid = (p) => [(p.in[0] + p.in[2]) / 2, (p.in[1] + p.in[3]) / 2];
const away = (p, h) => Math.hypot(h.x - mid(p)[0], (h.y - DECK[p.deck].y) * 2, h.z - mid(p)[1]);
const drop = (e) => { const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } };
const free = (e) => ['ragdoll', 'knockdown', 'getup', 'grasped', 'leap', 'fade', 'stasis'].includes(e.state);
function send(p){
  const d = DECK[p.deck], was = G.waveTotal, list = leanList(p.foesOf, { duels: p.tier >= 2 }); G.waveTotal = p.tier; p.calmT = 0;
  p.foes = list.map((type, i) => {
    const [x, z] = p.at[i % p.at.length], end = [[0, 7], [0, -7], [6, 0], [-6, 0]].map(([a, b]) => [x + a, z + b]).filter(q => onDeck(d, q[0], q[1], 1.4) && q[0] > p.in[0] && q[0] < p.in[2] && q[1] > p.in[1] && q[1] < p.in[3] && !segBlockedTall(x, z, q[0], q[1], d.y + 1.2)), to = end[i % Math.max(1, end.length)];
    spawnEnemy(type, V3(x, d.y, z), { pack: 'd' + p.id, packN: list.length, quiet: true }); const e = enemies[enemies.length - 1];
    Object.assign(e, { state: 'chase', st: 0, post: p.id, high: true, okX: x, okZ: z }); e.group.position.set(x, d.y, z); e.group.rotation.y = to ? Math.atan2(to[0] - x, to[1] - z) : 0;
    e.patrol = { pts: to ? [[x, z], to] : [[x, z]], k: to ? 1 : 0, dir: 1, wait: i * 0.8, pause: 4, spd: 1.4, face: null, sweep: 0.7, period: 7, look: null, alert: false }; return e;
  });
  G.waveTotal = was;
}
/* that deck has heard something it was not meant to: whoever is on it comes for you, and if there is nobody, somebody is sent (`more`: whoever is there) */
export function deckHears(deck, more){
  const H = players.filter(P => P.local || P.here).map(P => P.pos), p = K.posts.filter(p => p.deck === deck).sort((a, b) => Math.min(...H.map(h => away(a, h))) - Math.min(...H.map(h => away(b, h))))[0]; if (!p || HER.at !== 'whole') return false;
  if (!p.foes.length){ if (p.rest > 0 && !more) return false; send(p); p.rest = 0; } rouse(p); return true;
}
/* nobody of theirs is up there any more */
export function emptyDecks(){ for (const p of K.posts){ p.foes.forEach(drop); p.foes = []; } }
const rouse = (p) => { const e = p.foes.find(unaware); if (!e) return; for (const o of p.foes) if (o.patrol){ o.patrol.alert = true; o.patrol.look = null; if (!o.dead && !free(o)) o.state = 'chase'; } const g = e.group.position; floater(V3(g.x, g.y + 2.4, g.z), '!', '#ff5a40'); };
function sees(e, h){
  const g = e.group.position, dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz); if (d > POST.see) return false; if (d > 6){ const a = Math.atan2(dx, dz) - e.group.rotation.y; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.25) return false; }
  return !segBlockedTall(g.x, g.z, h.x, h.z, g.y + 1.6);
}
function wardens(dt){
  const H = players.filter(P => P.local ? player.hp > 0 && !player.downed && !(G.zoneFallT > 0) : targetable(P)).map(P => P.pos); let tick = false; if ((K.look -= dt) <= 0){ K.look = 0.4; tick = true; }
  if (tick && H.length && HER.at === 'whole'){   // who is out: the nearest posts, as many of them as this computer carries
    const cap = { low: 7, medium: 10, high: 14 }[qualityLevel()] || 10, near = K.posts.map(p => [Math.min(...H.map(h => away(p, h))), p]).sort((a, b) => a[0] - b[0]); let n = 0;
    for (const [d, p] of near){ const fits = n + p.foesOf.length <= cap; if (p.foes.length){ if (d > POST.drop || !fits && p.foes.every(unaware) && !H.some(h => ON(p, h))){ p.foes.forEach(drop); p.foes = []; continue; } n += p.foesOf.length; } else if (p.rest > 0) p.rest -= 0.4; else if (fits && d < POST.near){ send(p); n += p.foesOf.length; } }
  }
  for (const p of K.posts){
    if (!p.foes.length) continue; const d = DECK[p.deck], live = p.foes.filter(e => !e.dead && enemies.includes(e));
    if (live.length < p.foes.length || live.some(e => e.hp < e.maxHp - 0.01 || free(e) && !e.over)) rouse(p); p.foes = live; if (!live.length){ p.rest = POST.rest; continue; }
    const here = H.filter(h => ON(p, h)), calm = live.some(unaware);
    if (tick && calm && live.some(e => unaware(e) && here.some(h => sees(e, h)))) rouse(p);
    if (!calm && !here.length){ if ((p.calmT += dt) > 7){ p.calmT = 0; for (const e of live) if (e.patrol && !free(e)){ e.patrol.alert = false; e.patrol.wait = 1; e.maxHp = Math.min(e.maxHp, Math.max(1, e.hp)); } } } else p.calmT = 0;   // (they have lost you, and they did not hear where you went)
    for (const e of live){
      const g = e.group.position, low = g.y < d.y - 1.2;
      if (!e.over && low){   // over the edge
        e.over = true; if (!free(e)){ const vx = e.skid ? e.skid.x : g.x - e.okX, vz = e.skid ? e.skid.z : g.z - e.okZ, l = Math.hypot(vx, vz) || 1, v = clamp(l, 3, 9); g.y = d.y - 0.3; e.skid = null; e.state = 'knockdown'; e.st = 3; e.vel.set(vx / l * v, 0.5, vz / l * v); }
      }
      if (e.over){ if (g.y < d.y - POST.fall || g.y < 0.1){ floater(V3(g.x, d.y + 1, g.z), 'OVER THE SIDE', '#ffd27a'); damageEnemy(e, 9999, V3(e.vel.x, 0, e.vel.z), 2); } continue; }
      if (free(e) || e.skid) continue;
      if (onDeck(d, g.x, g.z, 0.7)){ e.okX = g.x; e.okZ = g.z; } else { if (onDeck(d, g.x, e.okZ, 0.7)) g.z = e.okZ; else if (onDeck(d, e.okX, g.z, 0.7)) g.x = e.okX; else { g.x = e.okX; g.z = e.okZ; } e.okX = g.x; e.okZ = g.z; g.y = d.y; }
    }
  }
}

/* ---------------- everybody who works here ---------------- */
const COATS = [0xffffff, 0xd8d0c4, 0xe8c8a8, 0xb8c0c8, 0xc8b8a4]   /* (overalls, more or less washed) */;
const WORK = [[-9, 180, 0], [-24, 112, 0], [13, 104, 0], [-149.6, 201, 0], [-150, 184, 0], [-130, 160, 0], [-112, 170, 0], [-72, 112, 0], [-84, 34, 0], [122, 142, 0], [128, 106, 0], [-10, 30, 0], [9, 4, 0], [-9, -66, 0], [10, -108, 0], [106, -60, 0], [-13, 41, 27], [12, 40, 27], [-27, 26, 37], [22, 34, 37], [-20, 24, 47], [8, 27, 47], [-10, 20, 57]];
const WALKS = [[[4, 196], [4.4, 74]], [[-4.4, 60], [-4, 190]], [[-20, 147], [-120, 151]], [[8, 151], [92, 131]], [[-87, 74], [-91, -30]], [[110, 84], [110, 24]], [[-60, -38], [60, -38]], [[3.4, 40], [3.4, -130]]];
/* …and once she is somebody's house */
const MOVED = [[-24, 9, 37], [25, -4, 37], [5, 24, 37], [14, -29, 37], [6, 29, 37], [-23, 12, 47], [20, 22, 47], [-1, -29, 47], [-6, 21, 47], [2, -12, 57], [9, 19, 57], [5, 8, 57], [-149.6, 201, 0], [-150, 184, 0], [-130, 160, 0], [13, 104, 0], [-14, -80, 0], [12, -130, 0], [128, 106, 0]];
const idle = (p) => shiftOver() && (p.y > 0 || Math.abs(p.x) < 48 && p.z < CUT + 34);   // (the bell has gone: off her, and out from under her)
/* where everybody is now (game/vorran-launch.js, when she has gone) */
export function moveFolk(){ if (!K.on) return; const all = yardmen(); for (const r of K.rows) for (const p of r.at){ const q = all.shift(); if (!q) break; Object.assign(p, { w: null, now: undefined }, q, { look: p.look, tone: p.tone }); } }
function yardmen(){ const KNOTS = gone() ? MOVED : WORK;
  const R = rng(8112), out = []; for (let i = 0; i < YARDMEN; i++){ const base = { look: R() * LOOKS | 0, k: R() * 10, size: 0.94 + R() * 0.1, tone: COATS[R() * COATS.length | 0] }; if (i % 4 === 3){ const w = WALKS[(i >> 2) % WALKS.length]; out.push({ ...base, w, l: Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), s: R(), x: w[0][0], z: w[0][1], y: 0 }); continue; }
    for (let q = 0; q < 40; q++){ const [cx, cz, y] = KNOTS[(i + (q >> 2)) % KNOTS.length], a = R() * 6.283, r = 1 + R() * 1.6, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (Math.abs(groundAt(x, z, y + 0.6) - y) > 0.1 || segBlockedTall(cx, cz, x, z, y + 1) || out.some(p => Math.hypot(p.x - x, p.z - z) < 1.2 && Math.abs(p.y - y) < 3) || [...FOLK, ...sights()].some(m => Math.abs((m.y || 0) - y) < 3 && Math.hypot(m.at[0] - x, m.at[1] - z) < 2.4)) continue; out.push({ ...base, x, y, z, yaw: Math.atan2(cx - x, cz - z) }); break; } }
  return out;
}
const man = (m) => { const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], m.y, m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; };

export function startVorran(key){
  K.on = false; K.root = null; K.men = []; K.rows = []; K.posts = []; startLaunch(false); if (key !== KEY) return; startWatch(true, YARD);
  Object.assign(K, { on: true, t: 0, level: shared.arenaLevel, lift: null, was: [], look: 0, stray: 0 }); K.root = new THREE.Group(); K.root.name = 'vorran-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  CLOCK.t = 0; stepVorran(0); K.posts = POSTS.map(p => ({ ...p, foesOf: p.foes, foes: [], rest: 0, calmT: 0 }));
  const all = yardmen(); for (let i = 0; i < LOOKS; i++){ const at = all.filter(p => p.look === i), C = crowdOf(null, Math.max(1, at.length), { body: () => buildCivilian('prisoner', i), id: 'vorran' + i, clips: FOLK_CLIPS, cell: FINE }); at.forEach((p, j) => C.tone(j, p.tone)); K.root.add(C.group); K.rows.push({ C, at }); }
  K.men = FOLK.filter(m => !ASK.has('vorran:' + m.id)).map(m => ({ ...m, y: m.y || 0, F: null, n: 0, talkT: 0 })); startLaunch(true);
}

/* once a frame (game/zone.js) */
export function updateVorran(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return; K.t += dt; CLOCK.t += dt; stepVorran(CLOCK.t); lifts(); strays(dt); if (!G.coopGuest) wardens(dt); updateLaunch(dt);
  const me = playerPos(); let built = false; if ((K.fear = (K.fear || 0) - dt) <= 0){ K.fear = 0.5; const loud = enemies.filter(e => !e.dead && !unaware(e)).map(e => e.group.position); for (const r of K.rows) for (const p of r.at) p.scared = loud.some(g => Math.hypot(g.x - p.x, g.z - p.z) < 13 && Math.abs(g.y - p.y) < 5); }
  for (const r of K.rows){ r.C.step(dt); r.at.forEach((p, i) => { if (idle(p)){ r.C.set(i, p.x, -90, p.z, 0, 'stand', 0, p.size); return; }
    if (p.w){ const T = p.l / 1.35, u = ((K.t / T + p.s * 2) % 2 + 2) % 2, back = u > 1, q = back ? 2 - u : u, [a, b] = p.w; p.x = a[0] + (b[0] - a[0]) * q; p.z = a[1] + (b[1] - a[1]) * q; const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0); r.C.set(i, p.x, 0, p.z, yaw, 'walk', K.t * 1.35 / r.C.look.strides.walk + p.k, p.size); return; }
    const c = (K.t * 0.06 + p.k) % 1, d = Math.hypot(me.x - p.x, me.z - p.z); let yaw = p.yaw; if (d < 4 && Math.abs(me.y - p.y) < 3) yaw = Math.atan2(me.x - p.x, me.z - p.z); p.now ??= yaw; p.now += Math.atan2(Math.sin(yaw - p.now), Math.cos(yaw - p.now)) * Math.min(1, dt * 4);
    r.C.set(i, p.x, p.y, p.z, p.now, p.scared ? 'cower' : c < 0.35 ? 'talk' : c < 0.7 ? 'stand' : 'look', K.t * 0.7 + p.k, p.size); }); r.C.flush(); }
  for (const m of K.men){
    const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z) + Math.max(0, Math.abs(m.y - me.y) - 14);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = (d < TURN && Math.abs(me.y - m.y) < 4) || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}
