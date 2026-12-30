// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KILL CAM (data/killcam.js): a big kill's short cinematic beat. killCam() asks for one where it happens (the last
// foe down: enemies/damage.js; a saber finisher on a duellist: player/jedi/finisher.js; a boss: boss/boss.js,
// boss/finale.js); updateKillCam() runs it each frame on real time and drives the slow motion and the letterbox, and
// engine/camera.js cuts to the shot (KC.lens, KC.look, KC.fov, while KC.w is 1) from the follow rig and back.
// Visual only: it never changes a number in the fight, and it stands down the moment anything is a threat.

import * as THREE from 'three';
import { KILLCAM } from '../data/killcam.js';
import { camera } from './renderer.js';
import { padMove } from './gamepad.js';
import { cameraClearance, sightClear } from '../world/camblock.js';
import { shared, G, enemies, bolts, player, keys, isGunner } from '../state.js';
import { playerPos, fwd } from '../player/helpers.js';
import { coopRun } from '../net/run.js';
import { mood, heroBladeAt, heroBladeHex } from '../fx/mood-light.js';
import { MOOD } from '../data/mood-light.js';
import { allies } from '../allies/squad.js';
import { onSetGroups } from '../game/onset.js';
import { partnerStand } from '../net/partner.js';
import { MUSIC } from '../audio/music.js';
import { landing } from '../boss/stand-clear.js';

const K = KILLCAM;
const now = () => performance.now() / 1000;
const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/* the shot camera.js reads: on or off (w: 1 or 0, a clean cut), where the lens sits, where it looks, its field of view.
   A cut, not a swing: a fast sweep round the fight and back is what made it hard to follow */
export const KC = { w: 0, fov: 0, lens: new THREE.Vector3(), look: new THREE.Vector3() };

let shot = null, lastEnd = -1e9, bars = null, mine = 1, hudDim = false;

// is this hero clear of danger? any hostile close by (further for a shooter), an enemy shot near, a boss still up
function calm(pp, except){
  const S = K.safe;
  for (const e of enemies){
    if (e === except || e.dead || e.converted || !e.group) continue;
    const r = e.t && e.t.ranged ? S.ranged : S.melee;
    if (Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < r) return false;
  }
  for (const b of bolts){
    if (b.friendly || !b.mesh) continue;
    if (b.mesh.position.distanceTo(pp) < S.bolt) return false;
  }
  const B = shared.boss;
  if (B && B !== except && B.hp > 0 && B.state !== 'dying') return false;
  return true;
}

/* WHAT COUNTS AS A BIG KILL — the shot is for the moments that matter, never every kill: a boss, an elite, a champion,
   the Warbringer, a rank IV duellist, a heavy (the brute), or the last foe of the fight */
export const bigFoe = (e) => !!(e && (e === shared.boss || e.boss || e.elite || e.champion || e.warbringer || e.rank === 'master' || (e.t && e.t.heavy)));
// nothing else hostile left and nothing waiting to come in (a co-op guest's puppets never count: the host keeps the waves)
export function lastFoe(e){
  if (!e || e.net || e.converted || G.spawnQueue.length) return false;
  if (shared.boss && shared.boss !== e && shared.boss.hp > 0) return false;
  for (const o of enemies) if (o !== e && !o.dead && !o.t.beast && !o.converted) return false;
  return true;
}
// (a gun's kill is its bolt landing, so the cut on it is on time)
const inHand = () => !isGunner() || player.weapon === 'darksaber' || player.weapon === 'fists' || player.meleeT > 0;
const PICKY = { duel: 1, takedown: 1, flank: 1 };   // the kinds that only fire on a big foe (or a special move)

// is the picture this hero's to give away: in play, and nothing over it. (In a shared fight a boss can turn, or fall, behind their pause or a card)
const watching = () => G.mode === 'play' && !G.cutscene && !G.paused && !G.skillSelect && !G.sbPlan && !G.sbMenu;

const MOVE = ['w', 'a', 's', 'd', ' '];
// PICK THE SHOT — one of the kind's framings that hasn't just been used, on the longest lens that has a clear view of them
// both, from the side the lens is already on (or, failing that, the other). null: nowhere to stand
const recent = [];
const T = new THREE.Vector3(), E = new THREE.Vector3();
function lensSpot(P, ax, az, side, dist, x, y0, z, out){
  const a = P.ang, c = Math.cos(a) * side, n = Math.sin(a);   // square to the pair, swung toward the foe's end (+) or the hero's (-)
  const h = Math.sqrt(Math.max(0.2, dist * dist - (P.up - P.look) ** 2));
  return out.set(x + (-az * c + ax * n) * h, y0 + P.up, z + (ax * c + az * n) * h);
}
// is a partner standing in this shot (and squad: one of your own squad): where the lens would be, or on its line to either of the two?
function peopled(T, pp, ax, az, gap, squad = true){
  const hit = (q) => { if (Math.hypot(q.x - T.x, q.z - T.z) < 1.5) return true;
    for (const g of [0, gap]){ const dx = pp.x + ax * g - T.x, dz = pp.z + az * g - T.z, k = ((q.x - T.x) * dx + (q.z - T.z) * dz) / (dx * dx + dz * dz || 1);
      if (k > 0 && k < 0.93 && Math.hypot(T.x + dx * k - q.x, T.z + dz * k - q.z) < 0.8) return true; }
    return false; };
  return squad && allies.some(a => a.group && a.group.visible && hit(a.group.position)) || partnerStand().some(p => hit(p.pos));
}
/* NOBODY OF YOURS IN FRONT: a squadmate, or whoever of the story is on set, nearer the lens than the two of them is left out of the
   picture while the shot is up. Worked out afresh every frame, and only for the drawing of it (engine/camera.js playLens has them
   back at once), so a scene that takes over never finds one of them missing */
const aside = [];
export function bringBack(){ for (const g of aside) g.visible = true; aside.length = 0; }
function standAside(pp, fp){
  const L = KC.lens, dx = KC.look.x - L.x, dz = KC.look.z - L.z, d = Math.hypot(dx, dz) || 1;
  const along = (q) => ((q.x - L.x) * dx + (q.z - L.z) * dz) / d, off = (q) => Math.abs((q.x - L.x) * dz - (q.z - L.z) * dx) / d;
  const front = Math.min(along(pp), fp ? along(fp) : 1e9) - 0.7, wide = Math.tan(KC.fov * Math.PI / 360) * camera.aspect;
  for (const g of [...allies.map(a => a.group), ...onSetGroups()]){
    if (!g || !g.visible) continue;
    const k = along(g.position);
    if (k > front || k < -0.5 || off(g.position) > Math.max(0, k) * wide + 1.2) continue;   // (beside them, beyond them or out of the frame: they can watch)
    g.visible = false; aside.push(g);
  }
}
/* HOW OPEN THE PICTURE IS, 0..1: the share of it with nothing standing between the lens and where the two of them are. They can be in
   plain sight and the end of a wall, a step or a beam close to the lens still black out a corner of a frame `tall` m high round (x, y, z) */
const FRAME = [-0.85, -0.45, 0, 0.45, 0.85].flatMap(u => [-0.35, 0.3, 0.85].map(v => [u, v]));
export function openShare(T, x, y, z, tall, y0){
  const dx = x - T.x, dz = z - T.z, d = Math.hypot(dx, dz) || 1, w = tall / 2 * camera.aspect;
  return FRAME.filter(([u, v]) => { const px = x - dz / d * u * w, pz = z + dx / d * u * w, py = Math.max(y0 + 0.2, y + v * tall / 2);
    return sightClear(px, py, pz, T.x, T.y, T.z) > 0.98; }).length / FRAME.length;
}
/* HOW WELL A LENS AT T SEES THE TWO OF THEM, 0..1: nothing past the arena's edge, no wall, crate or step in the way of either
   (up, fup: how high on the hero, and on the foe, it has to see), and nobody of yours standing in it (squad: your own squad too;
   boss/last-blow.js picks its view with it) */
export function seesBoth(T, pp, fp, up = 1.3, fup = 1, squad = true){
  if (Math.abs(T.x) > shared.arenaHalf - 0.6 || Math.abs(T.z) > (shared.arenaHalfZ || shared.arenaHalf) - 0.6) return 0;
  const k = Math.min(cameraClearance(pp.x, pp.y + up, pp.z, T.x, T.y, T.z), sightClear(pp.x, pp.y + up, pp.z, T.x, T.y, T.z),
    cameraClearance(fp.x, pp.y + fup, fp.z, T.x, T.y, T.z), sightClear(fp.x, pp.y + fup, fp.z, T.x, T.y, T.z));
  return k > 0.9 && peopled(T, pp, 0, 0, 0, squad) ? 0.9 : k;
}
function frameShot(D, pp, ax, az, gap, cs, foe){
  const names = (D.shots || Object.keys(K.shots).filter(n => !K.shots[n].only)).filter(n => !(gap > (K.shots[n].far || 1e9)));
  for (let i = names.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  names.sort((a, b) => recent.indexOf(a) - recent.indexOf(b));   // (unused first, then the one used longest ago)
  let best = null, clear = null, open = 0;
  const open1 = 1 - 2 * K.bars, top = D.stands ? K.stands * foe.group.scale.y + Math.max(0, Math.min(1.2, foe.group.position.y - pp.y)) : 0;   // (what the bars leave of the frame · how high he reaches, on a step above them too)
  for (const name of names){
    let P = K.shots[name]; const size = D.size || 1, x = pp.x + ax * gap * P.at, z = pp.z + az * gap * P.at;
    // how much height to take in: enough for both across a frame this wide, too (a phone held upright shows less to the sides)
    const wide = P.fit ? gap + 2.4 * size : 2.4 * size, tall = Math.max(P.tall * size, wide / camera.aspect, (top + 0.2) / open1);
    const up = (D.look || 0) + Math.max(0, Math.min(top - P.look, tall * open1 - P.look - 0.2) - tall * open1 / 2);   // (raised to the top of him, as far as that leaves their feet in it)
    if (up || D.off) P = { ...P, look: P.look + up, ang: D.off ? Math.max(-D.off, Math.min(D.off, P.ang)) : P.ang };
    for (const side of [cs, -cs]) for (const fov of K.lenses){   // (a wider lens on this side before crossing to the other)
      const dist = tall / 2 / Math.tan(fov * Math.PI / 360);
      lensSpot(P, ax, az, side, dist, x, pp.y, z, T);
      if (Math.abs(T.x) > shared.arenaHalf - 0.6 || Math.abs(T.z) > (shared.arenaHalfZ || shared.arenaHalf) - 0.6) continue;
      let k = 1;
      for (const g of [0, gap]){ const qx = pp.x + ax * g, qz = pp.z + az * g;
        k = Math.min(k, cameraClearance(qx, pp.y + 1.2, qz, T.x, T.y, T.z), sightClear(qx, pp.y + 1.2, qz, T.x, T.y, T.z)); }
      if (k > 0.97 && peopled(T, pp, ax, az, gap, !D.always)) k = 0.9;
      if (k > 0.97){
        if (!D.always) return { name, P, fov, side, dist };
        const o = openShare(T, x, pp.y + P.look, z, tall, pp.y);   // (a boss's end: the whole of the picture counts)
        if (o > 0.99) return { name, P, fov, side, dist };
        if (o > open){ open = o; clear = { name, P, fov, side, dist }; }
      }
      else if (k > 0.85 && !best) best = { name, P, fov, side, dist };
    }
  }
  return clear || best;
}
// THE SECOND SHOT (a kind's `then`): the lens low off the hero's shoulder, the fallen one beyond. The side the first shot was
// on comes first, then the other; an angle nearer square if a wall is in the way, and a higher lens if a crate or a step
// would hide the fallen one from down there; of those, the first with the whole picture clear. false: no room for it, so the beat ends
function fallShot(S){
  const D = S.D.then, P0 = K.shots[D.shot], pp = playerPos(), fp = S.foe && S.foe.group && S.foe.group.position;
  if (!fp) return false;
  let ax = fp.x - pp.x, az = fp.z - pp.z; const gap = Math.max(0.6, Math.hypot(ax, az));
  if (Math.hypot(ax, az) > 0.3){ ax /= gap; az /= gap; } else { ax = S.ax; az = S.az; }
  const tall = Math.max(P0.tall, (Math.min(gap, 3) + 2.6) / camera.aspect);
  let best = null, open = -1;
  for (const up of [P0.up, 1.5, 2.3]) for (const side of [S.side, -S.side]) for (const ang of gap > 5 ? [-0.95, -1.15, -0.75, P0.ang] : [P0.ang, -0.7, -0.2, -0.95]) for (const dist of [P0.past, P0.past * 0.7]){
    if (open > 0.99) break;
    const P = { ...P0, ang, up };
    lensSpot(P, ax, az, side, dist, pp.x, pp.y, pp.z, T);
    if (seesBoth(T, pp, fp, 1.3, 1, false) < 0.97) continue;   // (both of them in plain sight)
    const o = openShare(T, pp.x + (fp.x - pp.x) * P0.aim, pp.y + P.look, pp.z + (fp.z - pp.z) * P0.aim, tall, pp.y);
    if (o > open){ open = o; best = { P, side, dist }; }
  }
  if (!best || open < K.open) return false;
  Object.assign(S, best, { name: D.shot, fov: 2 * Math.atan(tall / 2 / best.dist) * 180 / Math.PI, ax, az, fx: fp.x, fz: fp.z, y0: pp.y, second: true,
    from: now(), len: D.dur * (S.coop ? K.coop : 1), held: { ...S.held } });
  for (const k of MOVE) S.held[k] = !!keys[k];
  if (!S.foe.beaten) MUSIC.bossDown();   // the hero's theme answers the fall (a boss still to be finished: once he is, boss/last-blow.js)
  return true;
}
export const killShot = () => shot && { name: shot.name, fov: shot.fov, dist: shot.dist };   // for tests
/* ASK FOR ONE — kind: 'last' | 'duel' | 'takedown' | 'flank' | 'deadeye' | 'boss' | 'blow' | 'spare'; foe: the one that fell (its body is
   framed with the hero); special: a signature move earned it (the trooper's COORDINATED FIRE), so the foe needn't be a big one */
export function killCam(kind, foe, special = false, ahead = null){
  const D = ahead ? { ...K.kinds[kind], ...K.kinds[kind].ahead, ...ahead.frame } : K.kinds[kind];
  if (!D || G.killCam === false || !watching()) return false;
  if (PICKY[kind] && !special && !bigFoe(foe) && !lastFoe(foe)) return false;   // an ordinary kill stays in the normal camera
  if (kind === 'last' && !ahead && inHand()) return false;   // (struck down hand to hand: the view goes to a blow before it lands or not at all, never to what is left after it)
  if (player.zoom) return false;
  if (shot && (shot.D.then || shot.on && shot.end < 0)) return false;   // (a boss's beat is never cut over, nor the shot a finisher is already in)
  const t = now();
  if (!D.always && t - lastEnd < K.cd) return false;
  const pp = playerPos(), fp = foe && foe.group ? landing(foe) : null;   // (a boss the blow is driving back: where he ends up)
  if (!fp || Math.hypot(fp.x - pp.x, fp.z - pp.z) > K.safe.far * (D.always ? 1.6 : 1)) return false;   // (a partner's kill, across the field)
  if (!calm(pp, foe)) return false;
  const coop = !!coopRun.live;
  // the line from the hero to the foe; the lens goes out to the side it's already on, so the view never crosses it
  let ax = fp.x - pp.x, az = fp.z - pp.z, gap = Math.hypot(ax, az);
  if (gap < 0.4){ const f = fwd(); ax = f.x; az = f.z; gap = 0.4; } else { ax /= gap; az /= gap; }
  let cs = Math.sign((camera.position.x - pp.x) * -az + (camera.position.z - pp.z) * ax) || 1;
  const hand = D.hand && foe.group.userData.weaponArm;   // (or, for a kind that shows the foe's weapon, to the side it's on)
  if (hand){ hand.getWorldPosition(T); cs = Math.sign((T.x - fp.x) * -az + (T.z - fp.z) * ax) || cs; }
  const F = frameShot(D, pp, ax, az, gap, cs, foe);
  if (!F) return false;   // boxed in: no room for a shot, so none
  const held = heldNow();
  shot = { kind, D, foe, t0: t, dur: D.dur * (coop ? D.coop ?? K.coop : 1), coop, end: -1, fx: fp.x, fz: fp.z, y0: pp.y, ax, az, ...F, held, on: ahead && ahead.on,
           pad: Math.hypot(padMove.x, padMove.y) > 0.5, swing: player.swing, block: !!player.blockHeld };
  recent.push(F.name); while (recent.length > K.fresh) recent.shift();
  mine = G.slowmo;
  if (!D.always) MUSIC.hit(0.9);   // (a boss's fall has its own: MUSIC.bossFinish)
  return true;
}
/* THE SAME, AHEAD OF THE BLOW: a finishing move that is going to kill gets its shot as it starts, so the picture is there for the blow
   and not for what is left after it (the kind's `ahead`: data/killcam.js). on(): is the move still on its way? The foe's death starts
   the shot's own time; a move that is lost, or that leaves them standing, gives the view straight back. frame: what this one move needs different of the kind's own numbers (shots, size, look) */
export const killAhead = (kind, foe, on, { special = false, frame } = {}) => killCam(kind, foe, special, { on, frame });
const fallen = (e) => e.dead || !!(e.net && e.netKillT === G.gt);   // (a co-op guest's: the host's word for it comes later)
/* A STAGED SHOT (the turns of a boss's fight and his last set piece: boss/vexis-turns.js): the one who asks sets the lens itself.
   frame(k, a, KC): KC.lens, KC.look and KC.fov for this frame, k 0..1 of the way through it and a s since the cut; false: it's over.
   The rest is the kill cam's own: when there can be one at all, the bars, the HUD, the slow motion and what ends it (a `staged`
   kind: only a step, a jump or a dash, once `grace` is up. The buttons you were fighting with don't) */
export function stageCam(kind, foe, frame){
  const D = K.kinds[kind];
  if (!D || !foe || G.killCam === false || !watching() || player.zoom) return false;
  if ((shot && shot.D.then) || !calm(playerPos(), foe) || frame(0, 0, KC) === false) return false;
  shot = { kind, D, foe, frame, t0: now(), dur: D.dur * (coopRun.live ? D.coop ?? K.coop : 1), coop: !!coopRun.live, end: -1, held: heldNow(), pad: Math.hypot(padMove.x, padMove.y) > 0.5, swing: player.swing, block: !!player.blockHeld };
  mine = G.slowmo;
  return true;
}
const heldNow = () => { const h = {}; for (const k of MOVE) h[k] = !!keys[k]; return h; };
// is a staged shot up: the hero's attacks wait for it (engine/input.js)
export const stagedOn = () => !!shot && shot.end < 0 && !!shot.D.staged;
// does a lens at T see the point (x, y, z): nothing past the arena's edge, no wall and no prop in the way
export function lensSees(T, x, y, z){
  if (Math.abs(T.x) > shared.arenaHalf - 0.6 || Math.abs(T.z) > (shared.arenaHalfZ || shared.arenaHalf) - 0.6) return false;
  return Math.min(cameraClearance(x, y, z, T.x, T.y, T.z), sightClear(x, y, z, T.x, T.y, T.z)) > 0.97;
}
// the blow the shot was waiting for has landed (a kind with a `lead`): its time and its slow motion count from here
export function killBeat(){ if (shot && shot.D.lead && !shot.beat) shot.beat = now(); }
export const killCamOn = () => !!shot;
/* A FINISHER IS ON ITS WAY IN ITS SHOT: the foe is beaten and there is nobody else near (calm), so there is nothing to guard against.
   RMB waits for the blow instead of breaking it off (engine/input.js): dropping it would throw the view out to the side and straight back */
export const finishShotOn = () => !!shot && shot.kind === 'duel' && !shot.beat && shot.end < 0 && !!shot.on && shot.on();
export const killCamKind = () => shot ? shot.kind : null;

// the hero's own input, after the grace: a fresh press of a move key, the stick pushed, a new swing, a guard, a scope
function heroActs(S){
  for (const k of MOVE){
    if (!keys[k]) S.held[k] = false;
    else if (!S.held[k]) return true;
  }
  const pm = Math.hypot(padMove.x, padMove.y) > 0.5;
  if (!pm) S.pad = false; else if (!S.pad) return true;
  if (S.D.staged) return player.dashT > 0;
  if (player.swing && player.swing !== S.swing) return true;
  if (player.blockHeld && !S.block) return true;
  if (!player.blockHeld) S.block = false;
  return !!(player.zoom || player.dashT > 0);
}

// how deep the slow motion is `a` seconds in: all the way through the hold, easing back up over the last 40%
const holdOf = (S, a) => 1 - ss((a - S.dur * 0.6) / (S.dur * 0.4));
function stop(fast){
  if (!shot || shot.end >= 0) return;
  const S = shot, t = now();
  S.holdAt = holdOf(S, !S.D.lead ? t - S.t0 : S.beat ? t - S.beat : 0);   // (how deep the slow motion still was: it eases back up from there)
  S.end = t; S.out = fast ? 0.12 : 0.4;   // (the view is back already: this is the slow motion easing out)
}

/* EACH FRAME (engine/camera.js, before anything else): the shot's weight, the lens, the slow motion and the bars */
export function updateKillCam(){
  const S = shot;
  bringBack();
  if (S && S.on && !S.beat && S.end < 0){
    if (fallen(S.foe)){ killBeat(); S.held = heldNow(); S.swing = player.swing; S.block = !!player.blockHeld; }   // (what is down as it lands was for the move)
    else if (!S.on()) stop(true);
  }
  if (!S){ KC.w = 0; setBars(0); return; }
  const t = now(), age = t - S.t0, a = S.D.lead ? (S.beat ? t - S.beat : 0) : age;   // (a: s since the blow; age: since the cut to it)
  // anything that takes the screen or the fight away ends it at once (no blend: the next view owns the lens)
  // (and so does a pause or a card in a shared fight, which runs on behind it: a shot held there would hold up everybody's last blow)
  if (G.mode !== 'play' || G.cutscene || G.sbPlan || (coopRun.live && !watching())){ shot = null; lastEnd = t; KC.w = 0; setBars(0); return; }
  if (G.paused || G.sbMenu || G.skillSelect){ KC.w = 0; setBars(0); if (!S.D.always){ shot = null; lastEnd = t; } return; }   // (a kill's own shot is over with it: come back to, it would be a cut to a kill long done)
  // (a boss's is held: the pause cuts have the lens)
  if (S.end < 0){
    if (!S.second && a >= S.dur && !(S.D.then && fallShot(S))) stop(false);
    else if (S.second && t - S.from >= S.len) stop(false);
    else if (!calm(playerPos(), S.foe) || (player.camKickT != null && player.camKickT > G.gt - 0.05 && age > 0.05)) stop(true);   // a threat: hand back now
    else if (S.D.lead && !S.beat ? age > 4 : a > (S.D.grace || K.grace) && heroActs(S)) stop(true);   // (the blow never came)
  }
  // what fades (the bars, the HUD, the room's light); the view itself is a cut
  const w = S.end < 0 ? ss(age / K.ease) : ss(Math.min(1, (S.end - S.t0) / K.ease)) * (1 - ss((t - S.end) / K.ease));
  if (S.end >= 0 && t - S.end >= S.out){ shot = null; lastEnd = t; KC.w = 0; setBars(0); return; }
  KC.w = S.end < 0 ? 1 : 0;
  if (KC.w && S.foe) for (const k of ['formTag', 'postBar']) if (S.foe[k]) S.foe[k].visible = false;   // (its badge and bar go with the HUD)
  if (S.frame){   // (staged: its own lens)
    if (S.end < 0 && S.frame(Math.min(1, a / S.dur), a, KC) === false){ stop(false); KC.w = 0; }
    if (KC.w) standAside(S.foe.group.position, null);
    slowed(S, a, t); setBars(w, S.end < 0); return;
  }
  // the lens: creeping in, and round a hair
  const P = S.P, D = S.D, k = S.second ? Math.min(1, (t - S.from) / S.len) : Math.min(1, a / S.dur), pp = playerPos();
  // (the foe's body is flung by the blow: the aim follows it a little, so it stays in the shot)
  const fp = S.foe && S.foe.group ? S.foe.group.position : null;
  let fx = S.fx, fz = S.fz;
  if (fp){
    const dx = fp.x - S.fx, dz = fp.z - S.fz, dl = Math.hypot(dx, dz), m = dl > K.follow ? K.follow / dl : 1;
    fx += dx * m; fz += dz * m;
  }
  const x = pp.x + (fx - pp.x) * P.at, z = pp.z + (fz - pp.z) * P.at;
  const rot = (k - 0.5) * K.arc * S.side, c = Math.cos(rot), s = Math.sin(rot), ax = S.ax * c - S.az * s, az = S.ax * s + S.az * c;
  lensSpot(P, ax, az, S.side, S.dist * (1 - K.push * k), x, S.y0, z, KC.lens);
  KC.look.set(x, S.y0 + P.look, z);
  if (P.aim){ KC.look.x += (fx - pp.x) * P.aim; KC.look.z += (fz - pp.z) * P.aim; }
  // (they part as it falls: the angle opens a little to keep the two of them in)
  const wide = P.fit ? (Math.hypot(fx - pp.x, fz - pp.z) + 2.4 * (D.size || 1)) / camera.aspect : 0;
  const need = Math.atan(wide / 2 / S.dist) * 360 / Math.PI;
  KC.fov = Math.max(S.fov, Math.min(60, need));
  if (KC.w) standAside(pp, fp);
  // THE LIGHT — off the hero's blade, in its colour; off the muzzle for a gun's kill
  if (S.end < 0 && !S.second && !D.staged){   // (the second shot is by the room's own light: the fight is over)
    if (heroBladeAt(E)) mood(1, E, heroBladeHex());
    // (up against each other, a wrist blade or a bash, it hangs right on the two of them: turned down, or it burns them out)
    else if (isGunner()) mood(1, E.set(pp.x + S.ax * 0.8, S.y0 + 1.5, pp.z + S.az * 0.8), MOOD.muzzle, Math.max(0.35, Math.min(1, Math.hypot(fx - pp.x, fz - pp.z) / 2.4)));
  }
  slowed(S, a, t);
  setBars(w, S.end < 0);
}
// SLOW MOTION — the whole world slows together (main.js dt), deepest through the hold and easing back out. Not in
// a shared fight: the world there can't be slowed for one hero, and slowing only this one would hand the foes a beat
function slowed(S, a, t){
  if (S.coop || S.second) return;
  const hold = S.end < 0 ? holdOf(S, a) : S.holdAt * (1 - ss((t - S.end) / S.out));
  const sm = 1 - (1 - (S.D.lead && !S.beat ? S.D.lead : S.D.slow)) * hold;
  // (set outright, so it can ease back up; only a deeper dip someone else asked for this frame is kept)
  G.slowmo = G.slowmo < mine - 1e-3 ? Math.min(G.slowmo, sm) : sm;
  G.slowmoT = Math.max(G.slowmoT, 0.04);
  mine = G.slowmo;
}

// the letterbox: two thin black bars that slide in with the shot
// (on: the shot is up, and the HUD is off with the cut; it fades back in after)
function setBars(w, on = false){
  if (!bars){
    if (w <= 0 && !on) return;
    bars = [0, 1].map(i => {
      const d = document.createElement('div');
      d.className = 'kc-bar ' + (i ? 'bot' : 'top');
      const hud = document.getElementById('hud');   // (under the HUD: the bars frame the shot, they never hide a bar of yours)
      if (hud) hud.before(d); else document.body.appendChild(d);
      return d;
    });
  }
  document.body.classList.toggle('killcam', w > 0 || on);   // (the pop-ups outside the HUD hide too: styles/hud.css)
  const h = (K.bars * 100 * w).toFixed(2) + 'vh';
  for (const d of bars) d.style.height = h;
  for (const a of allies) if (a.tag) a.tag.visible = !on && !shared.handsFull;   // (nor the diamonds over the squad, here or in a scene: game/held.js)
  // the HUD steps back for the shot
  const hud = document.getElementById('hud');
  if (hud){ if (w > 0 || on){ hud.style.opacity = (on ? 0 : 1 - w).toFixed(3); hud.style.transition = 'none'; hudDim = true; }
            else if (hudDim){ hud.style.opacity = ''; hud.style.transition = ''; hudDim = false; } }
}
