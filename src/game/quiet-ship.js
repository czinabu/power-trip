// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET SHIP, played (data/quiet-ship.js has the mission, the numbers and the words; the ship is world/arenas/recuts/quiet-ship.js, and
// hands over its fields and lamps as shared.quiet). Two objectives of its own:
//   nine      three cells of children to bring to the ramp. A child walks while the blade is out and nobody is near; a lit blade, or a
//             guard, and it runs back the way it came and gets down. They are not on the field as far as a foe is concerned
//   counted   the foot of the ramp, and one of them with a question
//
// They stand in the cells from the start, behind the field, so you have seen them before you are asked to do anything about them.

import { G, shared, player, enemies, solids } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian } from '../enemies/civilian.js';
import { sfx, S as SFX } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, commsBusy, commsSpeaker, dropComms } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import { QUIET_ID, WALK as W, HUD, WORDS, RAMP_SCENE } from '../data/quiet-ship.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){}, open: () => false };
export function bindQuietShip(api){ API = { ...API, ...api }; }
const STILL = 0.0009;   // (under what cowers the arms, and enough that nobody scratches their head in a scene: enemies/idle.js)
const TAG = 'quiet', P = CUT_SPOTS.quiet;
const FRESH = () => ({ on: false, kids: [], blocks: [], fields: null, mark: null, markAt: null, lit: 0, calmT: 9, aboard: 0, fights: 0, told: false, feared: false, half: false, brave: 0, st: '', t: 0, nag: 0 });
let N = FRESH();
export const quietState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const bladeOut = () => !player.unlit && !player.holstered;
const foeNear = (x, z, r) => enemies.some(e => !e.dead && !e.converted && Math.hypot(e.group.position.x - x, e.group.position.z - z) < r);

/* ---------- the way from each cell to the ramp: a line, and how far along it ---------- */
const lines = P.ways.map(pts => { let d = 0; const at = pts.map((p, i) => d += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); return { pts, at, len: d }; });
export function alongWay(b, d, side, out){
  const L = lines[b]; d = Math.max(0, Math.min(L.len, d)); let i = 0; while (i < L.at.length - 2 && L.at[i + 1] < d) i++;
  const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], l = L.at[i + 1] - L.at[i] || 1, k = (d - L.at[i]) / l, dx = (bx - ax) / l, dz = (bz - az) / l;
  out.x = ax + (bx - ax) * k - dz * side; out.z = az + (bz - az) * k + dx * side; out.yaw = Math.atan2(dx, dz); return out;
}
const _q = { x: 0, z: 0, yaw: 0 };
const fronts = P.blocks.map(([x, z, ry]) => [x + Math.sin(ry) * 1.8, z + Math.cos(ry) * 1.8]);   // where you stand and hold a hand out
const rampY = (x, z) => Math.abs(x) < 1.6 && z < P.ramp[1] ? Math.min(1.3, (P.ramp[1] - z) * 0.37) : groundAt(x, z, 0.6);
function child(K, i){
  const m = makeEvacuee('youngling', K.seed), [bx, bz, ry] = P.blocks[K.block], n = i % 3, c = Math.cos(ry), s = Math.sin(ry), x = (n - 1) * 1.15 + 0.5, z = -2.3 + (n === 1 ? 0 : 0.35);
  m.rotation.order = 'YXZ'; m.userData.noBake = true; m.traverse(q => { if (q.isMesh) q.castShadow = true; });
  const at = { x: bx + x * c + z * s, z: bz - x * s + z * c };
  m.position.set(at.x, 0, at.z); m.rotation.y = ry + (n - 1) * -0.4; scene.add(m);
  return { K, m, at, n, anim: {}, cower: 1, d: 0, peak: 0, out: 0, gone: false, side: (n - 1) * W.side, wait: 0 };
}
function reset(){
  for (const q of N.kids) scene.remove(q.m);
  N.kids = NINE.map(child); N.blocks = P.blocks.map(() => ({ called: false, sent: false })); N.aboard = 0; N.fights = 0; N.half = false; N.brave = 0;
}
// a field, down for good
function drop(i){
  const F = N.fields[i]; if (!F || F.down) return; F.down = true;
  for (const m of F.meshes) m.visible = false;
  for (const s of F.solids){ const k = solids.indexOf(s); if (k >= 0) solids.splice(k, 1); }
  const [x, z] = P.blocks[i]; sfx(220, 0.5, 'sawtooth', 0.05, 60); SFX.knock(V3(x, 1.5, z), 'metal', 0.5);
}

/* ---------- every frame of the mission ---------- */
export function updateQuietShip(dt, def, i){
  if (!def || def.id !== QUIET_ID || !shared.quiet) return;
  if (!N.on){ N.on = true; N.fields = shared.quiet.fields.map(f => ({ ...f, down: false })); reset(); }
  for (let b = 0; b < 3; b++) if (API.open(b)) drop(b);
  N.lit += ((N.fields.some(f => f.down) ? 1 : 0.35) - N.lit) * Math.min(1, dt * 2);
  const a = N.lit * (0.55 + 0.45 * Math.sin(G.gt * 3.6)); for (const m of shared.quiet.alarm) m.scale.setScalar(0.94 + 0.12 * a);
  if (shared.quiet.alarm[0]) shared.quiet.alarm[0].material.color.setRGB(0.35 + 0.65 * a, 0.08 + 0.1 * a, 0.06 + 0.07 * a);
  if (!(dt > 0)) return;
  const h = playerPos(), lit = bladeOut(); N.calmT = lit ? 0 : N.calmT + dt;
  for (const q of N.kids) if (!q.gone) stepChild(q, dt, h, lit, i);
}
function stepChild(q, dt, h, lit, i){
  const p = q.m.position, B = N.blocks[q.K.block], dh = Math.hypot(h.x - p.x, h.z - p.z), foes = foeNear(p.x, p.z, W.foe), brave = q.K.id === 'wen' && N.brave;
  let cower = 1, moving = false, face = null;
  if (i === 1 && B.called){
    const scared = foes || (lit && dh < W.fear && N.nag < W.patience);
    if (scared && !brave){
      q.wait = W.calm;
      if (q.d > Math.max(0, q.peak - W.flee)){ q.d -= W.back * dt; moving = true; cower = 0.25; }
    } else if (foes) cower = 0;   // (Wen, standing in the middle of it)
    else if ((q.wait -= dt) > 0) cower = 0.5;
    else {
      cower = 0;
      // (the first of a cell waits for you, the rest for the one in front)
      const lead = N.kids.find(o => o.K.block === q.K.block && o.n === q.n - 1 && !o.gone), room = !lead || lead.d - q.d > W.gap;
      if (dh < W.leash && room){ q.d += W.speed * (dh > W.leash * 0.6 ? 0.6 : 1) * dt; q.peak = Math.max(q.peak, q.d); moving = true; }
    }
    alongWay(q.K.block, q.d, q.side, _q);
    q.out = Math.min(1, q.out + dt * 0.8);   // (off the back wall and onto the way out)
    const x = q.at.x + (_q.x - q.at.x) * q.out, z = q.at.z + (_q.z - q.at.z) * q.out;
    if (moving || q.out < 1) face = Math.atan2(x - p.x, z - p.z);
    p.x = x; p.z = z;
    if (!moving && cower < 0.9) face = Math.atan2(h.x - p.x, h.z - p.z);
    if (q.d >= lines[q.K.block].len){ q.gone = true; q.m.visible = false; aboard(q); return; }
  } else if (dh < 9 && !lit && N.fields[q.K.block].down) cower = 0.55;
  q.cower += Math.max(-dt * 1.6, Math.min(dt * 3, cower - q.cower));
  if (face != null) q.m.rotation.y = turn(q.m.rotation.y, face, dt * 8);
  p.y += (rampY(p.x, p.z) - p.y) * Math.min(1, dt * 14);
  animateCivilian(q.m, q.anim, dt, false, q.cower);
}
function aboard(){
  N.aboard++; sfx(620 + N.aboard * 40, 0.12, 'sine', 0.035);
  if (N.aboard >= 5 && !N.half){ N.half = true; say(WORDS.half, { now: false }); }
}

/* ---------- bringing them ---------- */
export const NINE_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.1 * N.aboard, danger: N.kids.some(q => q.wait > 0 && !q.gone) && enemies.length > 0, focus: true }),
  begin(o, s){ s.on = true; N.st = 'nine'; N.t = 0; if (N.kids.some(q => q.d > 0 || q.gone)) reset(); },
  update(o, s, dt){
    N.t += dt; const h = playerPos(), lit = bladeOut();
    if (N.aboard >= NINE.length){ if (N.st === 'nine'){ N.st = 'in'; N.t = 0; say(WORDS.all); setMark(null); } return N.t > 2.2 && !enemies.some(e => !e.dead && !e.converted); }
    const near = N.kids.filter(q => !q.gone && Math.hypot(h.x - q.m.position.x, h.z - q.m.position.z) < W.fear && (N.fields[q.K.block].down));
    // the blade, and what it does to them: said the first time, and shown from then on
    const quiet = near.length && !near.some(q => foeNear(q.m.position.x, q.m.position.z, W.foe));
    N.nag = lit && quiet ? N.nag + dt : quiet || !near.length ? 0 : N.nag;
    if (lit && quiet && !N.told){ N.told = true; showBanner(HUD.tell[0], HUD.tell[1], 3.4, { kicker: 'NINE CHILDREN', key: 'Z' }); }
    if (lit && near.length && !N.feared && !commsBusy()){ N.feared = true; say(WORDS.fear); }
    // the cell nearest you that hasn't been asked yet
    let best = -1, bd = 1e9; N.blocks.forEach((B, b) => { if (B.called) return; const [x, z] = P.blocks[b], d = Math.hypot(h.x - x, h.z - z); if (d < bd){ bd = d; best = b; } });
    if (best >= 0){
      const [x, z] = P.blocks[best], [ax, az] = fronts[best], id = 'nine' + best;
      if (!foeNear(x, z, W.foe) && (!lit || N.nag > W.nag)) offerWork({ id, x: ax, z: az, r: W.r, kind: 'call', what: 'holdhand' });
      if (takeCall(id)){ N.blocks[best].called = true; N.nag = 0; say(WORDS.blocks[best]); player.touch = null; }
    }
    // on the way: the guard comes down on every lot of them, once
    N.blocks.forEach((B, b) => {
      if (!B.called || B.sent) return; const far = Math.max(...N.kids.filter(q => q.K.block === b).map(q => q.peak)) / lines[b].len;
      if (far < W.ambush) return; B.sent = true;
      API.send(W.groups[Math.min(N.fights, W.groups.length - 1)], () => ({ x: (Math.random() - 0.5) * 12, z: -15 + Math.random() * 4 })); N.fights++; SFX.alarm ? SFX.alarm() : sfx(520, 0.5, 'square', 0.05, 380);
    });
    if (N.fights >= 2 && !N.brave){ const w = N.kids.find(q => q.K.id === 'wen'); if (!w.gone && N.blocks[2].called && w.d > 6 && foeNear(w.m.position.x, w.m.position.z, W.foe)){ N.brave = 1; say(WORDS.brave); } }
    // where to go, and why nobody is moving
    const out = N.kids.filter(q => !q.gone && N.blocks[q.K.block].called), foes = out.some(q => foeNear(q.m.position.x, q.m.position.z, W.foe)), alive = enemies.some(e => !e.dead && !e.converted);
    setMark(out.length ? P.ramp : best >= 0 ? fronts[best] : P.ramp); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const status = foes || (out.length && alive) ? HUD.guards : lit && near.length ? HUD.lit : out.length ? (out.every(q => Math.hypot(h.x - q.m.position.x, h.z - q.m.position.z) > W.leash) ? HUD.far : HUD.come) : HUD.call;
    setObjectiveHud({ kicker: N.aboard + ' OF ' + NINE.length + ' ABOARD', title: HUD.title, status, frac: N.aboard / NINE.length });
    return false;
  },
};
function setMark(at){
  if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = null;
  if (at) N.mark = API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.6), API.color(), 1.5));
}

/* ---------- the foot of the ramp ---------- */
export const COUNTED_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'walk'; N.t = 0; setMark(P.ramp); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.st === 'scene'){ if (inHand() !== 'quiet-ramp' && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const h = playerPos(), d = Math.hypot(h.x - P.ramp[0], h.z - P.ramp[1]);
    setObjectiveHud({ kicker: 'NINE ABOARD', title: o.title, status: Math.round(d) + ' M', frac: null });
    if (d > 5.5 || N.t < 0.8) return false;
    setMark(null); setObjectiveHud(null); N.st = 'scene'; N.t = 0; if (!playInHand('quiet-ramp')) N.st = 'over';
    return false;
  },
};
sceneBook('quiet-ramp', (_, S) => {
  const D = RAMP_SCENE, A = { x: D.at.x, y: 0, z: D.at.z, yaw: D.at.yaw }, look = V3(); let going = 0;
  const put = (id, x, z, yaw) => { const q = N.kids.find(k => k.K.id === id); if (!q) return null; scene.remove(q.m); q.m = makeEvacuee('youngling', q.K.seed); scene.add(q.m); q.m.userData.noBake = true; q.m.traverse(o => { if (o.isMesh) o.castShadow = true; });   // (afresh, with their arms down)
     q.m.position.set(A.x + x, rampY(A.x + x, A.z + z), A.z + z); q.m.rotation.y = yaw; return { m: q.m, anim: {}, who: q.K.name }; };
  const wen = put('wen', ...D.wen), rest = [put('sefa', ...D.peek[0]), put('ivo', ...D.peek[1])]; if (!wen) return null;
  return { D, A,
    act(what){ if (what === 'kneel' && S.me) player.kneel = {}; if (what === 'stand' && S.me) player.kneel = null; if (what === 'in') going = 0.01; },
    step(dt){
      if (going){ going += dt; if (going > 0.9){ const p = wen.m.position; wen.m.rotation.y = turn(wen.m.rotation.y, Math.PI, dt * 6); p.z -= W.speed * 0.7 * dt; p.y = rampY(p.x, p.z); if (p.z < P.ramp[1] - 3.4) wen.m.visible = false; } }
      if (going > 1.6) for (const q of rest){ q.m.rotation.y = turn(q.m.rotation.y, Math.PI, dt * 6); q.m.position.z -= W.speed * 0.7 * dt; q.m.position.y = rampY(q.m.position.x, q.m.position.z); if (q.m.position.z < P.ramp[1] - 3.4) q.m.visible = false; }
      for (const q of [wen, ...rest]) if (q.m.visible){ animateCivilian(q.m, q.anim, dt, false, STILL); const hd = q.m.userData.head; if (q.anim.upper){ q.anim.upper.look = 0; q.anim.upper.lookT = 9; } q.m.userData.talk = commsSpeaker() === q.who; if (hd && !going) hd.rotation.x -= (player.kneel ? 0 : 0.16) * (q === wen ? 1 : 0.6); }   // (looking up at you)
      if (S.mine && !going) player.touch = { look: look.set(wen.m.position.x, 1.2, wen.m.position.z), lean: 0 };
    },
    end(){ player.kneel = null; player.touch = null; for (const q of N.kids) q.m.visible = false; },
  };
});

export function clearQuietShip(){
  if (!N.on) return; if (inHand() === 'quiet-ramp') clearInHand();
  dropComms(TAG); setMark(null); for (const q of N.kids) scene.remove(q.m); N = FRESH(); player.touch = null;
}
export function skipQuietShip(kind){
  if (kind === 'counted'){ if (inHand() === 'quiet-ramp') clearInHand(); setMark(null); N.st = 'over'; return true; }
  if (kind !== 'nine') return false;
  for (const q of N.kids){ q.gone = true; q.m.visible = false; } N.aboard = NINE.length; setMark(null); dropComms(TAG); return true;
}
export const quietFrac = (o) => o.kind === 'nine' ? N.aboard / NINE.length : 0;
export const quietSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const quietShipApi = { state: quietState, along: (b, d) => ({ ...alongWay(b, d, 0, {}) }), len: (b) => lines[b].len };   // tests (window.GAME.quietShip)
