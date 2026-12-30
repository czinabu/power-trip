// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TESSARIL, THE WELL (data/zone-tessaril.js): the chain lifts up its faces and up the tower, the people with something to say, the families who wait
// on the rim, the prisoners walking their hour in the yard, and the places worth finding. The guards are game/kheldar-watch.js, given Tessaril's own
// rounds and numbers; the lamp is game/tessaril-lamp.js.
//
// Every place here has a height, so whatever you can use is measured in height as well. Nothing here fights and nothing is shared: in a party every
// screen has its own people, and the host's lamp and guards.

import * as THREE from 'three';
import { G, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { startRide } from '../player/ride.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { motes, puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { rng } from '../world/shapes.js';
import { inputKeys } from '../engine/gamepad.js';
import { BEATS, FAMILIES, FOLK, LIFT, MARCH, SHELTERS, SIGHTS, WAITING, WATCH, landY, liftLay } from '../data/zone-tessaril.js';
import { DRESS } from '../data/tessaril-dress.js';
import { castFigure, stepFigure } from './cast.js';
import { BODY, EXTRAS } from './zone-quests.js';
import { startWatch, watchHot, watchNow } from './kheldar-watch.js';
import { beam, inLight, lampNow, setBeam, startLamp, updateLamp } from './tessaril-lamp.js';
import { countNow, startCount, theyLeft, updateCount } from './tessaril-count.js';
import { AFTER, TESSARIL_QUESTS } from '../data/tessaril-quests.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'tessaril', NEAR = 46, REACH = 2.8, TURN = 7, LOOKS = 4, FINE = [0.034, 0.028];
const K = { on: false, root: null, level: null, t: 0, men: [], rows: [], march: [] };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const tessarilNow = () => ({ on: K.on, men: K.men.map(m => ({ id: m.id, x: m.at[0], y: m.y, z: m.at[1], up: !!(m.F && m.F.g.visible) })), folk: K.rows.reduce((n, r) => n + r.at.length, 0), march: K.march.length, ride: player.ride ? player.ride.kind : null, found: Object.keys(zoneMemo(KEY).looks || {}), lamp: lampNow(), watch: watchNow(), count: countNow() });   // (tests)

const WELL = { BEATS, WATCH, kicker: 'TESSARIL', cry: 'klaxon', glare: inLight, beam, setBeam, lost: 'The lamp has gone back to its round. So have they.', found: 'Get under something. The lamp is looking for you.', teach: {
  jedi: () => ['WAIT FOR THE LIGHT TO PASS', 'It goes round once in twenty-one seconds, and it cannot see through stone. Under the walks it is only the guards.'],
  mando: () => ['WAIT FOR THE LIGHT TO PASS', 'It goes round once in twenty-one seconds. A chain lift takes you up a whole face of the well with ' + inputKeys('F') + '.'],
  trooper: () => ['WAIT FOR THE LIGHT TO PASS', 'Twenty-one seconds, all the way round. Move when it has just gone by, and stop behind something before it is back.'] } };

/* ---------------- the lifts ---------------- */
function ride(l, up){
  const p = playerPos(), [fx, fz] = l.foot, [tx, tz] = l.top, time = 0.8 + (l.y1 - l.y0) / (l.tower ? 11 : LIFT.rate);
  startRide({ kind: 'winch', x0: p.x, y0: p.y, z0: p.z, line: V3(fx, l.y1 + 3.4, fz), jump: () => true, off(r, why){ player.moveVel.set(0, 0, 0); if (why === 'done'){ SFX.land(0.25); puff(V3(p.x, p.y + 0.1, p.z), 0x8c94b0, 0.7, 0.3); } },
    step(r, dt, pp){
      const k = r.t / time, e = l.tower ? 0.08 : 0.2, out = smooth(k / e), inn = smooth((k - 1 + e) / e), mid = smooth((k - e * 0.3) / (1 - e * 1.1)), ex = up ? tx : fx, ez = up ? tz : fz;
      pp.x = r.x0 + (fx - r.x0) * out + (ex - fx) * inn; pp.z = r.z0 + (fz - r.z0) * out + (ez - fz) * inn; pp.y = up ? r.y0 + (l.y1 + 0.35 - r.y0) * mid - 0.33 * inn : r.y0 + (l.y0 + 0.02 - r.y0) * mid; return k >= 1;
    } });
  sfx(240, 0.08, 'square', 0.05, 150); SFX.dash();
}

/* ---------------- what F would do from here ---------------- */
for (const k in DRESS) BODY.dress['tessaril:' + k] = DRESS[k];
const ASK = new Set(TESSARIL_QUESTS.map(q => q.giver.body));   // (those are game/zone-quests.js's)
const nextLine = (m) => { const own = m[G.hero], L = theyLeft() && AFTER.say[m.id] ? AFTER.say[m.id] : own ? [own, ...m.say] : m.say, i = m.n++; return L[i % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY || player.ride) return null; const me = playerPos(); let out = null, bd = REACH;
    const near = (x, z, y, r, f) => { if (Math.abs(me.y - y) > 2.4) return; const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const l of liftLay){ const n = l.tower ? 'THE TOWER' : 'THE CHAIN'; near(...l.foot, l.y0, LIFT.reach, () => ({ words: l.tower ? 'TAKE THE CHAIN TO THE LAMP' : 'TAKE ' + n + ' UP', tap: () => ride(l, true) })); near(...l.top, l.y1, LIFT.reach, () => ({ words: 'TAKE THE CHAIN DOWN', tap: () => ride(l, false) })); }
    for (const m of K.men) if (here(m)) near(m.at[0], m.at[1], m.y, REACH, () => ({ words: (m.voice ? 'LISTEN · ' : 'TALK · ') + (theyLeft() && AFTER.names[m.id] || m.who), tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: theyLeft() && AFTER.names[m.id] || m.who, say }, { now: true, talk: true, remote: true }); } }));
    for (const s of SIGHTS) near(s.at[0], s.at[1], s.y ?? landY(...s.at), REACH + 0.6, () => ({ words: s.label, tap: () => look(s) }));
    return out;
  },
  marks: () => K.on && G.zone === KEY ? SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
const here = (m) => !theyLeft() || AFTER.stay.includes(m.id);   // (the rest have gone home)
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], (s.y ?? landY(...s.at)) + 1, s.at[1]), 0xd8e6ff, 18, 1.2); }
  showBanner(s.title, theyLeft() && AFTER.sights[s.id] || s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND' : 'TESSARIL' });
}

/* ---------------- the ones who wait, and the ones who walk ---------------- */
const COATS = [0xa08878, 0x7c8c9c, 0x9c7c5c, 0x6c7c78, 0xa89878], GREYS = [0xffffff, 0xe4e6f0, 0xd0d4e4];
/* the families: in twos and threes about the shelters and the two fires, nobody in anybody's way */
function waiting(){
  const R = rng(4100), out = [], fires = [[WAITING[0], WAITING[1] - 1], [WAITING[0] + 26, WAITING[1] + 6]];
  for (let i = 0; i < 700 && out.length < FAMILIES; i++){
    const fire = R() < 0.55, [cx, cz] = fire ? fires[R() * 2 | 0] : SHELTERS[R() * SHELTERS.length | 0], a = R() * 6.283, r = fire ? 2.5 + R() * 0.9 : 0.9 + R() * 0.8, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r + (fire ? 0 : 0.6);
    if (out.some(p => Math.hypot(p.x - x, p.z - z) < 1.3) || FOLK.some(m => Math.hypot(m.at[0] - x, m.at[1] - z) < 2.6)) continue;
    out.push({ x, y: landY(x, z), z, yaw: Math.atan2(cx - x, cz - z) + (fire ? 0 : Math.PI), sit: fire && R() < 0.5, look: R() * LOOKS | 0, k: R() * 10, size: R() < 0.24 ? 0.7 : 0.94 + R() * 0.1, tone: COATS[R() * COATS.length | 0] });
  }
  return out;
}
const LOOP = (() => { const p = MARCH.pts, seg = p.map((a, i) => { const b = p[(i + 1) % p.length]; return { a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }), len = seg.reduce((n, s) => n + s.l, 0); return { len, at(d){ d = ((d % len) + len) % len; for (const s of seg){ if (d <= s.l){ const k = d / s.l; return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k]; } d -= s.l; } return p[0]; } }; })();
const man = (m) => { const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], m.y, m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; };

export function startTessaril(key){
  K.on = false; K.root = null; K.men = []; K.rows = []; K.march = []; startLamp(false); startCount(false); if (key !== KEY) return; startWatch(true, WELL);
  Object.assign(K, { on: true, t: 0, gone: 0, level: shared.arenaLevel }); K.root = new THREE.Group(); K.root.name = 'tessaril-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  K.march = Array.from({ length: MARCH.n }, (_, i) => ({ march: true, d: -i * MARCH.gap, look: i % 2, k: (i * 0.37) % 1, size: 0.9 + (i * 7 % 5) * 0.03, tone: GREYS[i % 3] }));
  const row = (all, n, body, id) => { for (let i = 0; i < n; i++){ const at = all.filter(p => p.look === i), C = crowdOf(null, Math.max(1, at.length), { body: () => body(i), id: id + i, clips: FOLK_CLIPS, cell: FINE }); at.forEach((p, j) => C.tone(j, p.tone)); K.root.add(C.group); K.rows.push({ C, at, march: !!at[0].march }); } };
  row(waiting(), LOOKS, i => buildCivilian('townsfolk', i), 'thane'); row(K.march, 2, i => buildCivilian('prisoner', 'grey' + i), 'tessaril');
  K.men = FOLK.filter(m => !ASK.has('tessaril:' + m.id)).map(m => ({ ...m, y: m.y ?? landY(...m.at), F: null, n: 0, talkT: 0 })); startLamp(true); startCount(true);
}

/* once a frame (game/zone.js) */
export function updateTessaril(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return; updateLamp(dt); updateCount(dt);
  const me = playerPos(); K.t += dt; let built = false; const empty = theyLeft() || (countNow().night && countNow().night.t > 0), stop = watchHot() || countNow().c < 11; K.gone += stop ? 0 : MARCH.speed * dt;   // (they stop where they are, as they have been taught to)
  const yard = Math.hypot(me.x + 14, me.z - 98) < 130, rim = Math.hypot(me.x - WAITING[0], me.z - WAITING[1]) < 130;
  for (const r of K.rows){
    r.C.group.visible = (r.march ? yard : rim) && !empty; if (!r.C.group.visible) continue; r.C.step(dt);
    r.at.forEach((p, i) => {
      if (p.march){ if (!yard){ r.C.hide(i); return; } const d = p.d + K.gone, [x, z] = LOOP.at(d), [u, v] = LOOP.at(d + 0.9); r.C.set(i, x, 14, z, Math.atan2(u - x, v - z), stop ? 'cower' : 'walk', stop ? 0 : K.gone / r.C.look.strides.walk + p.k, p.size); return; }
      if (!rim){ r.C.hide(i); return; } const c = (K.t * 0.07 + p.k) % 1, d = Math.hypot(me.x - p.x, me.z - p.z); let yaw = p.yaw; if (d < 4.5 && !p.sit) yaw = Math.atan2(me.x - p.x, me.z - p.z); p.now ??= yaw; p.now += Math.atan2(Math.sin(yaw - p.now), Math.cos(yaw - p.now)) * Math.min(1, dt * 4);
      r.C.set(i, p.x, p.y, p.z, p.now, p.sit ? (c < 0.7 ? 'sit' : 'nod') : c < 0.35 ? 'talk' : c < 0.75 ? 'stand' : 'look', K.t * 0.7 + p.k, p.size);
    }); r.C.flush();
  }
  for (const m of K.men){
    if (m.voice) continue; if (!here(m)){ if (m.F) m.F.g.visible = false; continue; } const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z) + Math.max(0, Math.abs(m.y - me.y) - 20);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = (d < TURN && Math.abs(me.y - m.y) < 4) || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}
