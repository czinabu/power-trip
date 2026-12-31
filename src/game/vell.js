// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VELL, THE STORM SEA (data/zone-vell.js): the clock the whole sea runs on, the great wave and what it does to whoever is in its way, the ladders up
// the ship and the light, the people with something to say, the village, and the places worth finding. The guards are game/kheldar-watch.js, given
// Vell's own rounds; the boats are speeder/free.js, on water.
//
// Every place here has a height, so whatever you can use is measured in height as well. Nothing here fights and nothing is shared but the clock: in a
// party every screen has its own people, and the host's sea and guards. Taking the prison ship is game/vell-ship.js.

import * as THREE from 'three';
import { G, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { startRide } from '../player/ride.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { motes, puff } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { rng } from '../world/shapes.js';
import { BEATS, CLOCK, COTTAGES, FOLK, LADDERS, SIGHTS, VILLAGERS, WATCH, dryY, tollZ } from '../data/zone-vell.js';
import { AFTER, VELL_QUESTS } from '../data/vell-quests.js';
import { DRESS } from '../data/vell-dress.js';
import { stepVell } from '../world/zones/vell-sets.js';
import { castFigure, stepFigure } from './cast.js';
import { BODY, EXTRAS } from './zone-quests.js';
import { startWatch, watchHot, watchNow } from './kheldar-watch.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';
import { clearWakes, stepWakes } from '../fx/wake.js';
import { quayWet, startTide, tideNow, tollDue, updateTide } from './vell-tide.js';
import { sheIsHome, startShip, updateShip } from './vell-ship.js';

const KEY = 'vell', NEAR = 46, REACH = 2.8, TURN = 7, LOOKS = 4, FINE = [0.034, 0.028], CLIMB = 5.4;
const K = { on: false, root: null, level: null, t: 0, men: [], rows: [] };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const vellNow = () => ({ on: K.on, t: CLOCK.t, toll: tollZ(), men: K.men.map(m => ({ id: m.id, x: m.at[0], y: m.y, z: m.at[1], up: !!(m.F && m.F.g.visible) })), folk: K.rows.reduce((n, r) => n + r.at.length, 0), ride: player.ride ? player.ride.kind : null, found: Object.keys(zoneMemo(KEY).looks || {}), watch: watchNow(), tide: tideNow(), low: K.rows.reduce((n, r) => n + r.at.filter(p => p.y < 13 && !(p.s > 6)).length, 0) });   // (tests)

const SHIPS = { BEATS, WATCH, teachWhen: () => !player.ride && BEATS.some(b => Math.hypot(b.path[0][0] - playerPos().x, b.path[0][1] - playerPos().z) < 75), kicker: 'VELL', cry: 'klaxon', beam: () => CLOCK.t, setBeam: (v) => { if (Math.abs(v - CLOCK.t) > 0.12) CLOCK.t = v; }, lost: 'They have gone back to their round. It is too wet to look for long.', found: 'Get behind something, or over the side.', teach: {
  jedi: () => ['THEY LOOK AT THE SEA', 'They watch for boats, not for you. Come up on the side they are walking away from.'],
  mando: () => ['THEY LOOK AT THE SEA', 'They watch for boats, not for you. The cranes and the cell blocks are high, and nobody up there looks down.'],
  trooper: () => ['THEY LOOK AT THE SEA', 'Their backs are to the rail most of the way round. Move when they turn, and keep a crate between you.'] } };

/* ---------------- the ladders ---------------- */
function climb(l, up){
  const p = playerPos(), [fx, fz] = l.foot, [tx, tz] = l.top, h = l.y1 - l.y0, time = 0.7 + h / (l.tower ? 9 : CLIMB);
  startRide({ kind: 'winch', x0: p.x, y0: p.y, z0: p.z, line: V3(l.tower ? fx : (fx + tx) / 2, l.y1 + 3, l.tower ? fz - 0.8 : fz), jump: () => true, off(r, why){ player.moveVel.set(0, 0, 0); if (why === 'done'){ SFX.land(0.25); puff(V3(p.x, p.y + 0.1, p.z), 0x9aa8a8, 0.7, 0.3); } },
    step(r, dt, pp){
      const k = r.t / time, e = l.tower ? 0.08 : 0.24, out = smooth(k / e), inn = smooth((k - 1 + e) / e), mid = smooth((k - e * 0.3) / (1 - e * 1.1)), sx = fx, sz = fz, ex = up ? tx : fx, ez = up ? tz : fz;
      pp.x = r.x0 + (sx - r.x0) * out + (ex - sx) * inn; pp.z = r.z0 + (sz - r.z0) * out + (ez - sz) * inn; pp.y = up ? r.y0 + (l.y1 + 0.4 - r.y0) * mid - 0.38 * inn : r.y0 + (l.y0 + 0.02 - r.y0) * mid; return k >= 1;
    } });
  SFX.dash();
}

/* ---------------- what F would do from here ---------------- */
for (const k in DRESS) BODY.dress['vell:' + k] = DRESS[k];
const ASK = new Set(VELL_QUESTS.map(q => q.giver.body));   // (those are game/zone-quests.js's)
const nextLine = (m) => { const own = m[G.hero], L = sheIsHome() && AFTER.say[m.id] ? AFTER.say[m.id] : own ? [own, ...m.say] : m.say; return L[m.n++ % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY || player.ride) return null; const me = playerPos(); let out = null, bd = REACH;
    const near = (x, z, y, r, f) => { if (Math.abs(me.y - y) > 2.4) return; const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const l of LADDERS){ near(...l.foot, l.y0, 2.4, () => ({ words: l.up, tap: () => climb(l, true) })); near(...l.top, l.y1, 2.4, () => ({ words: l.down, tap: () => climb(l, false) })); }
    for (const m of K.men) near(m.at[0], m.at[1], m.y, REACH, () => ({ words: (m.voice ? 'LISTEN · ' : 'TALK · ') + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }));
    for (const s of SIGHTS) near(s.at[0], s.at[1], s.y ?? dryY(...s.at), REACH + 0.6, () => ({ words: s.label, tap: () => look(s) }));
    return out;
  },
  marks: () => K.on && G.zone === KEY ? SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], (s.y ?? dryY(...s.at)) + 1, s.at[1]), 0xffe6b8, 18, 1.2); }
  showBanner(s.title, sheIsHome() && AFTER.sights[s.id] || s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND' : 'VELL' });
}

/* ---------------- the village ---------------- */
const COATS = [0xc08a4a, 0x7c8c9c, 0xa87c5c, 0x6c8078, 0xb0a078], CALM = [-60, 372];
/* about their doors, the fire and the nets, in twos and threes; when the horn goes they all look the same way */
function village(){
  const R = rng(5200), out = [], spots = [[-72, 372, 2.6, 1], [-60, 366, 2, 0], [-68, 398, 2.4, 0], [-52, 399, 2.4, 0], [-30, 388, 2, 0], [-95, 392, 2, 0], ...COTTAGES.map(([x, z, , hz]) => [x, z + (z < 370 ? 1 : -1) * (hz + 1.4), 1.3, 0])];
  for (let i = 0; i < 900 && out.length < VILLAGERS; i++){
    const [cx, cz, d, fire] = spots[R() * spots.length | 0], a = R() * 6.283, r = fire ? 2.4 + R() * 0.9 : d * (0.4 + R() * 0.6), x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    if (dryY(x, z) !== dryY(cx, cz) || out.some(p => Math.hypot(p.x - x, p.z - z) < 1.3) || FOLK.some(m => Math.hypot(m.at[0] - x, m.at[1] - z) < 2.6) || COTTAGES.some(([u, v, hx, hz]) => Math.abs(u - x) < hx + 0.5 && Math.abs(v - z) < hz + 0.5)) continue;
    out.push({ x, y: dryY(x, z), z, yaw: Math.atan2(cx - x, cz - z), sit: !!fire && R() < 0.5, look: R() * LOOKS | 0, k: R() * 10, size: R() < 0.2 ? 0.7 : 0.94 + R() * 0.1, tone: COATS[R() * COATS.length | 0] });
  }
  return out;
}
/* when the bell goes, whoever is down on the quay walks up off it, and comes down again when he has gone by */
const WAYS = [-94.5, -26.5];   // (the two ramps up from it: x)
function wayUp(p, i){ const x = WAYS.reduce((a, b) => Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a), o = (i % 3 - 1) * 1.6, pts = [[p.x, p.z], [x + o, 390], [x + o, 372.5], [x + o * 2 + (i % 2 ? 3 : -3), 369.5 + (i % 4) * 0.9]]; let l = 0; return pts.map((q, k) => { if (k) l += Math.hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]); return [...q, l]; }); }
function along(P, s){ let k = 1; while (k < P.length - 1 && P[k][2] < s) k++; const a = P[k - 1], b = P[k], u = clamp((s - a[2]) / Math.max(0.01, b[2] - a[2]), 0, 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[0] - a[0], b[1] - a[1])]; }
const man = (m) => { const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], m.y, m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; };

export function startVell(key){
  K.on = false; K.root = null; K.men = []; K.rows = []; startShip(false); if (key !== KEY) return; startWatch(true, SHIPS);
  Object.assign(K, { on: true, t: 0, level: shared.arenaLevel }); K.root = new THREE.Group(); K.root.name = 'vell-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  const all = village(); for (let i = 0; i < LOOKS; i++){ const at = all.filter(p => p.look === i), C = crowdOf(null, Math.max(1, at.length), { body: () => buildCivilian('townsfolk', i), id: 'thane' + i, clips: FOLK_CLIPS, cell: FINE }); at.forEach((p, j) => C.tone(j, p.tone)); K.root.add(C.group); K.rows.push({ C, at }); }
  K.men = FOLK.filter(m => !ASK.has('vell:' + m.id)).map(m => ({ ...m, y: m.y ?? dryY(...m.at), F: null, n: 0, talkT: 0 })); CLOCK.t = 0; stepVell(0); clearWakes(shared.arenaGroup); startShip(true); startTide();
}

/* once a frame (game/zone.js) */
export function updateVell(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return; K.t += dt; CLOCK.t += dt; stepVell(CLOCK.t); updateTide(dt); updateShip(dt); stepWakes(dt);
  const wet = quayWet(), me = playerPos(), rim = Math.hypot(me.x - CALM[0], me.z - CALM[1]) < 130, hush = watchHot() || tollDue(330); let built = false;
  for (const r of K.rows){
    r.C.group.visible = rim; if (!rim) continue; r.C.step(dt);
    r.at.forEach((p, i) => { if (p.y < 13){   // (one of the quay's)
      p.up ||= wayUp(p, i); const end = p.up.at(-1)[2]; p.s = clamp((p.s || 0) + dt * (wet ? 1.7 : -1.5), 0, end);
      if (p.s > 0){ const [x, z, yaw] = along(p.up, p.s), go = wet ? p.s < end : true; r.C.set(i, x, Math.max(dryY(x, z), 12.4), z, go ? yaw + (wet ? 0 : Math.PI) : Math.PI, go ? 'walk' : 'look', go ? (wet ? 1 : -1) * p.s / r.C.look.strides.walk : K.t * 0.7 + p.k, p.size); return; }
    } const c = (K.t * 0.07 + p.k) % 1, d = Math.hypot(me.x - p.x, me.z - p.z); let yaw = p.yaw; if (hush) yaw = Math.PI; else if (d < 4.5 && !p.sit) yaw = Math.atan2(me.x - p.x, me.z - p.z); p.now ??= yaw; p.now += Math.atan2(Math.sin(yaw - p.now), Math.cos(yaw - p.now)) * Math.min(1, dt * 4);
      r.C.set(i, p.x, p.y, p.z, p.now, p.sit ? (c < 0.7 ? 'sit' : 'nod') : hush ? 'look' : c < 0.35 ? 'talk' : c < 0.75 ? 'stand' : 'look', K.t * 0.7 + p.k, p.size); }); r.C.flush();
  }
  for (const m of K.men){
    if (m.voice) continue; const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z) + Math.max(0, Math.abs(m.y - me.y) - 20);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = (d < TURN && Math.abs(me.y - m.y) < 4) || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}
