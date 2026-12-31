// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SOLDIERS OF KHEL DAR, who are looking for somebody and hope it is not you (data/zone-kheldar.js BEATS, WATCH). They walk the same
// streets every night (enemies/patrol.js) and a hero who only walks past is one more face in the rain. Run, light a blade, leave the ground,
// shoot, or stand in a man's way, and he starts to look; look long enough and he shouts, and then his patrol, every other near it and the
// district's own (game/zone-fights.js ALARM) are after you, until nobody has had sight of you for a while and they give you up.
//
// CO-OP: the host owns every soldier and what each hero has given away. A hero's own screen says what they are doing (`wd`, a few times a
// second), and the host's snapshot says how it is going (watchSnap: each hero's meter, whether it is up, who has not noticed anything).

import { G, enemies, player, isGunner } from '../state.js';
import { V3 } from '../utils.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { unaware } from '../enemies/patrol.js';
import { groundAt, segBlockedTall } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { inputKeys } from '../engine/gamepad.js';
import { players, targetable } from '../player/players.js';
import { playerPos } from '../player/helpers.js';
import { bladeLit, toggleBlade } from '../player/holster.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { eventAll } from '../audio/events.js';
import { net, on, send, connected } from '../net/session.js';
import { workHeld, workInfo } from './handwork.js';
import { ALARM, zoneTier } from './zone-fights.js';
import { ordersFor, under } from './war.js';
import * as KHELDAR from '../data/zone-kheldar.js';

/* Another zone may have its own (the trappers of Thane: game/thane.js): its rounds and numbers, and what it says */
const PORT = { ...KHELDAR, kicker: 'KHEL DAR', lost: 'One more face in the rain.', teach: { jedi: () => ['WALK. DO NOT RUN.', inputKeys('Q') + ' to walk. Keep the blade on your belt and they look straight through you.'],
  mando: () => ['KEEP YOUR FEET ON THE GROUND', 'Walk past them and they let you be. Fly, shoot or stand in their way and they will not.'], trooper: () => ['WALK LIKE ONE OF THEM', 'Do not sprint and do not shoot, and nobody looks twice at one more helmet.'] } };
let CFG = PORT, WATCH = PORT.WATCH;
const W = { on: false, beats: [], did: new Map(), seen: new Map(), hot: 0, t: 0, look: 0, sent: 0, taught: false, net: null, was: false, el: null, key: '', at: null, last: null };
const slotOf = (P) => P.local ? (net.status === 'connected' ? net.slot : 0) : P.slot;
const meter = () => G.coopGuest ? (W.net && W.net.v[net.slot]) || 0 : W.seen.get(0) || 0;
export const watchHot = () => G.coopGuest ? !!(W.net && W.net.h) : W.hot > 0;
export const lastSeen = () => watchHot() ? W.last || W.at : null;   // (where one of you was last seen)
export const troubleAt = () => watchHot() ? W.at : null;   // (where the crowd runs from: game/kheldar.js)
export const watchNow = () => ({ on: W.on, hot: W.hot, meter: meter(), out: W.beats.filter(b => b.foes.length).length, calm: enemies.filter(unaware).length, all: enemies.filter(e => e.beat != null && !e.dead).length, doing: doing() });   // (tests)

export const onLost = (fn) => { W.over = fn; };   // (the host's: they have given you up)
export const fewerBeats = (keep) => { for (const b of W.beats) if (!keep.includes(b.i)) b.rest = 1e9; };   // (the rest of them stay in tonight)
export function startWatch(onNow, cfg = PORT){
  CFG = cfg; WATCH = cfg.WATCH;
  Object.assign(W, { on: onNow, hot: 0, t: 0, look: 0, sent: 0, taught: false, net: null, was: false, key: '', at: null, last: null }); W.did.clear(); W.seen.clear(); W.heard = false; W.tick = -1;
  W.beats = onNow ? CFG.BEATS.map((b, i) => ({ path: b.path, foesOf: under(b.foes), i, foes: [], rest: 0 })) : []; ALARM.on = false; show();
}

/* what this hero is doing that a soldier would look at */
function doing(){
  const p = playerPos(), v = Math.hypot(player.vel.x, player.vel.z), gun = isGunner();
  return { r: player.sprinting || v > 9 ? 1 : 0, b: bladeLit() ? 1 : 0, a: p.y - groundAt(p.x, p.z, p.y + 0.5) > 1.4 ? 1 : 0, l: player.firing || (gun && G.gt - (player.lastShotT ?? -9) < 0.4) || player.atkT > 0 ? 1 : 0, w: hands() ? 1 : 0 };
}
// …and with your hands in something that is not yours (a quest's quiet work: data/kheldar-quests.js)
const hands = () => { const id = workInfo().at; return !!id && id.startsWith('zq:') && workHeld(id); };
on('wd', (m) => { if (W.on && net.role === 'host') W.did.set(m.from, m); });

/* ---------------- the beats ---------------- */
const near = (b, H) => Math.min(...H.map(h => Math.min(...b.path.map(([x, z]) => Math.hypot(h.x - x, h.z - z)))));
function sendOut(b, first){
  const path = b.flip ? b.path.slice().reverse() : b.path, [a, c] = path, l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l, was = G.waveTotal; G.waveTotal = zoneTier(a[0], a[1]);
  const k = first ? Math.random() * 0.7 : 0;   // (as you land they are already somewhere along it)
  const wide = ordersFor().apart ? 2.6 : 0.8;   // (told to walk further apart: game/war.js)
  b.foes = b.foesOf.map((type, i) => {
    const side = b.foesOf.length < 2 ? 0 : i === 2 ? 0 : i % 2 ? wide : -wide, back = i >= 2 ? 1.9 : 0, ox = uz * side, oz = -ux * side, d = Math.max(0, k * l - back);
    const x = a[0] + ux * d + ox, z = a[1] + uz * d + oz; spawnEnemy(type, V3(x, 0, z), { pack: 'b' + b.i, packN: b.foesOf.length, quiet: true });
    const e = enemies[enemies.length - 1]; e.state = 'chase'; e.st = 0; e.beat = b.i; e.group.position.set(x, groundAt(x, z, 2), z); e.group.rotation.y = Math.atan2(ux, uz);
    e.patrol = { pts: path.map(p => [p[0] + ox, p[1] + oz]), k: 1, dir: 1, wait: back ? 0.9 : 0, pause: 4, spd: 1.45, face: null, sweep: 0.5, period: 7, look: null, alert: false };
    return e;
  });
  G.waveTotal = was;
}
const drop = (e) => { const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } };
function keep(H){
  let out = 0; const first = W.t < 1.2;
  for (const b of W.beats){
    if (!b.foes.length){ b.rest = Math.max(0, b.rest - 0.5); continue; }
    b.foes = b.foes.filter(e => !e.dead && enemies.includes(e));
    if (!b.foes.length){ b.rest = WATCH.rest; continue; }
    if (b.foes.every(e => H.every(h => Math.hypot(h.x - e.group.position.x, h.z - e.group.position.z) > WATCH.drop))){ b.foes.forEach(drop); b.foes = []; continue; }
    out += b.foes.length;
  }
  if (W.hot > 0) return;   // (nobody goes out for a stroll in the middle of it: the district's own come instead)
  const cap = WATCH.cap[qualityLevel()] || WATCH.cap.medium;
  const next = W.beats.filter(b => !b.foes.length && b.rest <= 0).map(b => [near(b, H), b]).filter(([d, b]) => d < WATCH.reach && out + b.foesOf.length <= cap
    && (first || [false, true].some(f => { const q = b.path.at(f ? -1 : 0), ok = H.every(h => Math.hypot(h.x - q[0], h.z - q[1]) > WATCH.clear || segBlockedTall(h.x, h.z, q[0], q[1], 2)); if (ok) b.flip = f; return ok; }))).sort((p, q) => p[0] - q[0])[0];
  if (next) sendOut(next[1], first);
}

/* ---------------- who has noticed whom ---------------- */
// (WATCH.high: nobody looks up. A hero that far over a man's head is not there, for him)
const glare = (h) => CFG.glare ? CFG.glare(h) : 0;   // (is this one standing in a light that is looking for them?)
const over = (p, g) => !!WATCH.high && p.y - g.y > WATCH.high;
function sees(e, p){
  const g = e.group.position, dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz); if (d > WATCH.range || over(p, g)) return 0;
  const off = Math.atan2(dx, dz) - e.group.rotation.y; if (d > 1.6 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > WATCH.fov) return 0;
  return segBlockedTall(g.x, g.z, p.x, p.z, g.y + 1.7) ? 0 : 1 - d / WATCH.range * 0.7;
}
/* e: who has seen you, or, where nobody has but the place itself (`glare`: the lamp of Tessaril, game/tessaril-lamp.js), { group: { position: where you stand } } */
function shout(e, p){
  const g = e.group.position, fresh = W.hot <= 0; W.hot = WATCH.cool; W.at = { x: g.x, z: g.z }; W.last = p ? { x: p.x, z: p.z } : W.at; ALARM.on = true;
  for (const b of W.beats) if (b.i === e.beat || b.foes.some(o => Math.hypot(o.group.position.x - g.x, o.group.position.z - g.z) < WATCH.call)) for (const o of b.foes) if (unaware(o)){ o.patrol.alert = true; o.patrol.look = null; o.state = 'chase'; }
  floater(V3(g.x, g.y + 2.4, g.z), '!', '#ff5a40'); if (fresh) up();
}
function notice(H, dt){
  const O = ordersFor();
  const calm = enemies.filter(e => e.beat != null && unaware(e));
  // hurt one and leave him standing, and he shouts; a man who drops without a sound takes somebody seeing it
  for (const e of calm) if (e.hp < e.maxHp - 0.01){ shout(e, H[0]); return; }
  for (const h of H){
    const f = h.f, any = (WATCH.seen || 0) + f.r * WATCH.run + f.b * WATCH.blade + f.a * WATCH.air + (f.w || 0) * WATCH.hands; let rate = 0, who = null;
    for (const e of calm){
      const d = Math.hypot(e.group.position.x - h.x, e.group.position.z - h.z); if (d > WATCH.range) continue;
      const heard = f.l ? WATCH.loud : 0, close = d < WATCH.close && !over(h, e.group.position) ? WATCH.near : 0; if (!any && !heard && !close) continue;
      const s = heard ? 1 - d / WATCH.range * 0.6 : sees(e, h); if (!s) continue; const r = (any + heard + close) * s * (O.eyes ? O.eyes[f.a ? 1 : 0] : 1); if (r > rate){ rate = r; who = e; }
    }
    if (glare(h)) rate = Math.max(rate, 0) + WATCH.glare;
    const was = W.seen.get(h.slot) || 0, now = rate > 0 ? Math.min(1, was + rate * dt) : Math.max(0, was - WATCH.drain * dt); W.seen.set(h.slot, now);
    if (who && now > 0.25){ if (!who.patrol.look && was <= 0.25) floater(V3(who.group.position.x, who.group.position.y + 2.4, who.group.position.z), '?', '#ffd27a'); who.patrol.look = { x: h.x, z: h.z, t: 1.2 }; }
    if (now >= 1 && (who || glare(h))){ W.seen.set(h.slot, 0); shout(who || { group: { position: h } }, h); return; }
  }
}
// while it is up: it stays up for as long as any of them can see one of you, and runs down once none can
function hunted(H, dt){
  let sight = false; W.look -= dt; if (W.look <= 0){ W.look = 0.4; const lit = H.find(glare); if (lit){ sight = true; W.last = { x: lit.x, z: lit.z }; } else for (const e of enemies){ if (e.dead || e.converted || (e.beat == null && !e.zr) || unaware(e)) continue; const g = e.group.position; const h = H.find(h => Math.hypot(h.x - g.x, h.z - g.z) < WATCH.hunt && !over(h, g) && !segBlockedTall(g.x, g.z, h.x, h.z, g.y + 1.7)); if (h){ sight = true; W.at = { x: g.x, z: g.z }; W.last = { x: h.x, z: h.z }; break; } } if (sight) W.hot = WATCH.cool; }
  ALARM.on = W.hot > WATCH.cool - WATCH.word;   // (nobody new is sent once they have lost sight of you)
  if ((W.hot -= dt) > 0) return;
  W.hot = 0; ALARM.on = false; W.seen.clear(); W.over && W.over();
  for (const e of enemies.slice()) if (!e.dead && (e.zr || (e.beat != null && !unaware(e)))) drop(e);   // (nobody can see them go: that is what it means)
  for (const b of W.beats) if (b.foes.length){ b.foes = b.foes.filter(e => enemies.includes(e)); if (!b.foes.length) b.rest = 12; }
  down();
}

/* ---------------- what every screen is told ---------------- */
const up = () => { showBanner('THEY HAVE SEEN YOU', CFG.found || 'Fight, or get out of their sight and stay out of it.', 2.6, { kicker: CFG.kicker }); eventAll(CFG.cry || 'klaxon', V3(playerPos().x, 6, playerPos().z), { n: 2 }); };
const down = () => { showBanner('THEY HAVE LOST YOU', CFG.lost, 2.4, { kicker: CFG.kicker }); if (bladeLit() && !(player.atkT > 0) && !player.blockHeld) toggleBlade(); };   // (and the blade goes back on the belt, or the next man along would see it)
const EYE = '<svg viewBox="0 0 32 18" aria-hidden="true"><path d="M1 9C6 2.5 11 1 16 1s10 1.5 15 8c-5 6.5-10 8-15 8S6 15.5 1 9Z"/><circle cx="16" cy="9" r="4.6"/></svg>';
function show(){
  const el = W.el || (W.el = document.getElementById('noticed')); if (!el) return;
  const low = (W.ban || (W.ban = document.getElementById('banner')))?.style.opacity === '1';   // (a place's name is up: under it)
  const eye = !watchHot() ? EYES.reduce((v, fn) => v || fn(), null) : null, hot = W.on && watchHot(), v = W.on ? Math.max(meter(), eye ? Math.max(0.03, eye.v) : 0) : 0, on_ = W.on && G.mode === 'play' && !G.cutscene && (hot || v > 0.02), key = on_ ? (hot ? 'h' : v > 0.6 ? 'w' : 'c') + Math.round(v * 24) + (eye ? eye.t : '') + (low ? 'l' : '') : '';
  if (key === W.key) return; W.key = key; el.classList.toggle('on', on_); if (!on_) return; el.classList.toggle('low', low);
  if (!el.firstChild) el.innerHTML = EYE + '<span></span><i><b></b></i>'; el.dataset.at = hot ? 'hot' : v > 0.6 ? 'wary' : 'calm';
  el.querySelector('span').textContent = hot ? 'HUNTED' : eye && eye.v >= meter() ? eye.t : v > 0.6 ? 'NEARLY SEEN' : 'NOTICED'; el.querySelector('b').style.width = (hot ? 100 : Math.round(v * 100)) + '%';
}

// somebody else who may notice you, shown on the same eye: fn() → { v: 0..1, t: what it says } or null
const EYES = [];
export const alsoEye = (fn) => { EYES.push(fn); };
/* …or one of a quest's own, who has seen you and says so (game/thane-hunt.js) */
export const raiseIt = (e, p) => shout(e, p);

/* once a frame while the zone runs (game/zone.js) */
export function updateWatch(dt){
  if (!W.on || !(dt > 0)) return; W.t += dt;
  if (!W.taught && W.t > 5.5 && (!CFG.teachWhen || CFG.teachWhen())){ W.taught = true; const [a, b] = (CFG.teach[G.hero] || CFG.teach.jedi)(); showBanner(a, b, 5, { kicker: CFG.kicker }); }
  if (G.coopGuest){ if ((W.sent -= dt) <= 0 && connected()){ W.sent = 0.12; send({ t: 'wd', ...doing() }); } show(); return; }
  const me = doing(), H = players.filter(P => P.local ? player.hp > 0 && !player.downed && !(G.zoneFallT > 0) : targetable(P)).map(P => { const slot = slotOf(P); return { x: P.pos.x, y: P.pos.y, z: P.pos.z, slot, f: P.local ? me : W.did.get(slot) || { r: 0, b: 0, a: 0, l: 0 } }; });
  if (H.length){ const s = Math.floor(W.t * 2); if (s !== W.tick){ W.tick = s; keep(H); } if (W.hot > 0) hunted(H, dt); else notice(H, dt); }
  else if (W.hot > 0) hunted([], dt);
  show();
}
/* CO-OP: in every snapshot (net/foes.js) */
const r2 = (n) => Math.round(n * 100) / 100;
export const watchSnap = () => W.on && !G.coopGuest ? { h: W.hot > 0 ? 1 : 0, v: Object.fromEntries([...W.seen].filter(([, v]) => v > 0.01).map(([k, v]) => [k, r2(v)])), c: enemies.filter(e => (e.beat != null || e.hired || e.post) && unaware(e)).map(e => e.nid), at: W.at && W.hot > 0 ? [r2(W.at.x), r2(W.at.z)] : undefined, l: CFG.beam && W.last && W.hot > 0 ? [r2(W.last.x), r2(W.last.z)] : undefined, b: CFG.beam ? CFG.beam() : undefined } : undefined;
export function watchHeard(w){
  if (!W.on || !w) return; W.net = w; if (w.b != null && CFG.setBeam) CFG.setBeam(w.b); W.at = w.at ? { x: w.at[0], z: w.at[1] } : null; W.last = w.l ? { x: w.l[0], z: w.l[1] } : null; const calm = new Set(w.c); for (const e of enemies){ const c = calm.has(e.nid); if (c || e.calm){ e.calm = c; e.atEase = c; } }
  if (!!w.h !== W.was){ const first = !W.heard; W.was = !!w.h; if (!first || w.h) (w.h ? up : down)(); } W.heard = true;
}
