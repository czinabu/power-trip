// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE TRAPPERS MEAN TO TAKE YOU ALIVE (data/ways.js trapper). For each hero:
     WAIT    until one of the others has the hero busy: a blow on its way, right by them (or for `eyes.patience` s at the most)
     WHIRL   one of them swings a net round his head, and the ring on the ground is where it will come down
     FALL    it is in the air. Whoever stands in the ring as it lands is caught, one of his own as well as you
     WHISTLE the one in charge puts his fingers to his mouth: two hounds come out of the trees, and they are his. Hit him while he does it and
             they never come. Drop him afterwards and they turn on everybody he worked with
   Modes: w whirling (its number: how far off the ring is, cm) · f the net in the air · c caught in one · s whistling · h his hounds are out */

import { G, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { WAYS } from '../../data/ways.js';
import { BEAST_KIT, isBeast } from '../../data/beasts.js';
import { diffTellMul } from '../../data/difficulty.js';
import { mind, wrong } from '../../beasts/brain.js';
import { scene } from '../../engine/renderer.js';
import { catchHero, netMesh } from '../../player/netted.js';
import { playerPos } from '../../player/helpers.js';
import { tellFx } from '../../fx/tells.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing } from '../../fx/ink.js';
import { S as SFX, sfx } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { groundAt } from '../../world/collision.js';
import { spawnEnemy } from '../spawn.js';
import { navNearestOpen, navRoute } from '../nav.js';
import { duelOf } from '../bubble.js';
import { at, span, flat, wrap, bearing, lost, able, aside, mode, take, ours, release, open, posture, face, teach } from './kit.js';
import { ringMark, discMark } from './marks.js';

const P = WAYS.trapper, N = P.net, W = P.whistle;
const throws = (e) => !e.t.officer && !e.t.heavy && !e.t.sniper && !e.t.shield && !e.t.fly;
const spot = (e, out) => { const p = e.group.position, y = e.group.rotation.y, d = (e.wa || 0) / 100; out.x = p.x + Math.sin(y) * d; out.z = p.z + Math.cos(y) * d; out.y = groundAt(out.x, out.z, p.y + 1.5); return out; };
const letGo = (e, rest) => { if (lost(e)) return; if (e.wayBusy) release(e, rest); if (e.wm) mode(e, ''); };

// whoever has the hero busy right now: one of the others with a turn, or his hounds
const busying = (hp) => enemies.find(o => !o.dead && !o.converted && (o.way === 'trapper' || o.master) && flat(o.group.position, hp) < P.eyes.near && (o.token || o.state === 'windup' || o.state === 'strike' || o.master));
function whirl(S, hp, list, by){
  // (from behind his back, if there is anybody there)
  const off = (e) => by ? -2.5 * Math.abs(wrap(bearing(e.group.position, hp) - bearing(by.group.position, hp))) : 0;
  const C = list.filter(e => throws(e) && e !== by && !e.token && able(e, true) && flat(e.group.position, hp) < N.reach && flat(e.group.position, hp) > N.least && Math.abs(e.group.position.y - hp.y) < 3).sort((a, b) => flat(a.group.position, hp) + aside(a, 6) + off(a) - flat(b.group.position, hp) - aside(b, 6) - off(b));
  if (!C.length) return false;
  S.N = C.slice(0, at(P.most)).map((e, i) => { take(e); mode(e, 'w', Math.round(flat(e.group.position, hp) * 100)); return { e, t: N.tell * diffTellMul() + i * N.apart, T: N.tell * diffTellMul() + i * N.apart, up: true, x: hp.x, z: hp.z }; });
  tellFx('parry', S.N[0].e.group.position, 2.4); return true;
}
function nets(dt, hero, S){
  for (let i = S.N.length - 1; i >= 0; i--){
    const n = S.N[i], e = n.e, hp = hero.pos; if (!ours(e)){ letGo(e, 0.1); S.N.splice(i, 1); continue; }   // (hit out of it: the net drops at his feet)
    n.t -= dt;
    if (n.up){
      if (n.t > N.lock){ n.x = hp.x; n.z = hp.z; } face(e, n, dt, 9); e.wa = Math.round(Math.min(N.reach, Math.hypot(n.x - e.group.position.x, n.z - e.group.position.z)) * 100);
      if (n.t <= 0){ n.up = false; n.t = N.fly; mode(e, 'f', e.wa); }
    } else if (n.t <= 0){
      const q = spot(e, V3(0, 0, 0)); for (const o of enemies) if (o !== e && !o.dead && !isBeast(o) && !o.t.heavy && !o.boss && !o.t.fly && o.way === 'trapper' && flat(o.group.position, q) < N.r){ open(o, N.caught, true); mode(o, 'c', 0, N.caught); }
      open(e, N.open); mode(e, ''); S.N.splice(i, 1);
    }
  }
  if (!S.N.length){ S.N = null; S.cd = span(P.every); }
}

/* ---------- the hounds ---------- */
const ledBy = (e) => enemies.filter(o => o.master === e && !o.dead);
function hounds(e, hero){
  const p = e.group.position, hp = hero.pos, back = Math.atan2(p.x - hp.x, p.z - hp.z), pack = 9000 + e.nid; let q = null;
  for (let k = 0; k < 14 && !q; k++){ const a = back + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4, c = { x: p.x + Math.sin(a) * W.from, z: p.z + Math.cos(a) * W.from }; if (navNearestOpen(c.x, c.z, 0, 4, c) && navRoute(c.x, c.z, p.x, p.z, 0, 2400)) q = c; } q = q || { x: p.x, z: p.z };
  for (let i = 0; i < at(W.n); i++){ const c = { x: q.x + (i ? 1.6 : -1.6), z: q.z }; navNearestOpen(c.x, c.z, 0, 3, c); const o = spawnEnemy('hound', V3(c.x, 0, c.z), { coat: 'dark', pack, packN: at(W.n), quiet: true }); if (!o) continue; o.st = 0; o.state = 'beast'; o.came = true; o.master = e; o.group.rotation.y = back + Math.PI; const M = mind(o); M.home = { x: p.x, z: p.z }; wrong(o, 'hero', hero); }
}
// he is down, or gone over to somebody else: nobody holds them now, and they remember who did
export function freeHounds(){
  for (const o of enemies) if (o.master && !o.dead && (lost(o.master) || o.master.converted || !enemies.includes(o.master))){
    o.master = null; o.freed = true; o.sootheT = 1e9; const M = mind(o); M.tgt = null; M.grudge = null; M.look = 0; M.home = { x: o.group.position.x, z: o.group.position.z };
  }
}
function whistles(dt, hero, S, list, may){
  const e = S.W && S.W.e;
  if (e){ if (!ours(e)){ letGo(e, 0.1); e.whistled = true; S.W = null; return; } face(e, hero.pos, dt, 5); if ((S.W.t -= dt) > 0) return; hounds(e, hero); release(e, 0.4); mode(e, 'h', 0, 1.4); S.W = null; return; }
  if (!may || !BEAST_KIT.in) return; const o = list.find(o => o.t.officer && !o.whistled && able(o, true) && flat(o.group.position, hero.pos) < W.reach); if (!o || enemies.filter(b => b.master && !b.dead).length >= W.most) return;
  if ((S.wcd -= dt) > 0) return; S.wcd = 3; o.whistled = true; take(o); mode(o, 's'); S.W = { e: o, t: W.tell * diffTellMul() };
}

/* ---------- drawn on every screen ---------- */
const CRY = ['NET!', 'DO NOT MARK THE SKIN!', 'I WANT THIS ONE WHOLE!', 'HOLD STILL, YOU!'], Q = V3(0, 0, 0), AIR = []; let n = 0;
function landed(e){   // (where it was thrown at: he has moved on to nothing by now)
  const q = e.netQ, me = playerPos(); burst(V3(q.x, q.y + 0.2, q.z), 0xd8c48c, 12, 5, 2, 0.6); groundRing(V3(q.x, q.y + 0.06, q.z), P.col, N.r, 0.35, 0.8); SFX.land(0.3);
  if (Math.hypot(me.x - q.x, me.z - q.z) < N.r && Math.abs(me.y - q.y) < 1.2) catchHero();
}
export const trapper = {
  fresh: () => ({ cd: P.first, wait: 0, wcd: W.first, N: null, W: null }),
  update(dt, hero, list, S, may){
    whistles(dt, hero, S, list, may && !duelOf(hero));
    if (S.N) return nets(dt, hero, S);
    if (!may || duelOf(hero)){ S.cd = Math.max(S.cd, 1); return; }
    if ((S.cd -= dt) > 0) return;
    const by = busying(hero.pos);
    if (!by && list.length > 1 && (S.wait += dt) < P.eyes.patience) return;
    if (whirl(S, hero.pos, list, by)) S.wait = 0; else S.cd = by ? 0.15 : 0.7;
  },
  enter(e, m, was){
    const g = e.group, p = g.position;
    if (was === 'f' && m !== 'f' && !e.dead && G.gt - (e.netAt || -9) >= N.fly * 0.8) landed(e);
    if (m === 'w'){ teach('trapper'); if (n++ % 2 === 0) bark(g, CRY[(n >> 1) % CRY.length], { color: P.css }); event('whirl', p); }
    else if (m === 'f'){ e.netAt = G.gt; e.netQ = spot(e, V3(0, 0, 0)); sfx(340, 0.3, 'sine', 0.05, 160); }
    else if (m === 'c'){ floater(V3(p.x, p.y + 2.4, p.z), 'CAUGHT IN HIS OWN NET', '#ffe27a', 'key'); burst(V3(p.x, p.y + 1, p.z), 0xd8c48c, 12, 4, 3); SFX.reward(1); }
    else if (m === 's'){ event('whistle', p, {}); bark(g, 'HERE! TO ME!', { color: P.css }); }
    else if (m === 'h'){ SFX.beast({ t: { body: 'hound' }, group: g }, 'howl'); floater(V3(p.x, p.y + 2.5, p.z), 'HIS HOUNDS ARE LOOSE · DROP HIM AND THEY TURN', '#d8f07a', 'key'); }
  },
  pose(e, m, dt, t){
    if (!m){ posture(e, {}); return; }
    const p = e.group.position; posture(e, { raise: m === 'w' ? 0.8 + 0.2 * Math.sin(t * 13) : m === 's' ? 0.45 : 0, stoop: m === 'c' ? 0.8 : 0 });
    if (m === 'w'){ AIR.push([p.x + Math.sin(t * 13) * 0.5, p.y + 1.55, p.z + Math.cos(t * 13) * 0.5, 0.42]); spot(e, Q); ringMark(Q, N.r, P.col); discMark(Q, N.r * Math.min(1, t / (N.tell * diffTellMul())), P.col, 0.3); }
    else if (m === 'f'){ const k = Math.min(1, t / N.fly); Q.copy(e.netQ); ringMark(Q, N.r, 0xffffff); discMark(Q, N.r, P.col, 0.45); AIR.push([p.x + (Q.x - p.x) * k, p.y + (Q.y - p.y) * k + 1.6 * (1 - k) + Math.sin(k * Math.PI) * 2, p.z + (Q.z - p.z) * k, 0.5 + k * N.r * 0.75]); }
    else if (m === 'c') AIR.push([p.x, p.y, p.z, 1]);
    else if (m === 's') ringMark(p, 1 + 0.15 * Math.sin(t * 12), P.col);
  },
  frame(){ AIR.forEach(([x, y, z, k], i) => { const M = POOL[i] || (POOL[i] = netMesh()); if (M.parent !== scene) scene.add(M); M.visible = true; M.position.set(x, y, z); M.scale.set(k, k > 1.2 ? 0.7 : k, k); M.rotation.y = k === 1 ? 0 : G.gt * 9; }); for (let i = AIR.length; i < POOL.length; i++) POOL[i].visible = false; AIR.length = 0; },
};
const POOL = [];
export const netsAway = () => { for (const M of POOL) M.visible = false; };
export const trapInfo = () => ({ led: enemies.filter(o => o.master && !o.dead).length, freed: enemies.filter(o => o.freed && !o.dead).length });   // (tests)
