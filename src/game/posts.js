// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// POSTS: foes who keep to one floor that is not the ground (the decks of Vorran: game/vorran.js; the insides of the wrecks on Jakku: game/jakku.js).
//
//   · A post hears nothing: it knows of you when one of them sees you, or when one of them is hit. The next floor never knows.
//   · They keep to their own floor. Over the edge of it they go all the way down (enemies/footing.js).
//   · Only the nearest few are out at a time, as many as this computer carries.
//
// makePosts({ list, tune, y(p), on(p, x, z, m), live() }): `list` is the zone's posts { id, in: [x0, z0, x1, z1], foes, tier, at: [[x, z]…] }, `tune` is
// { see, near, drop, rest, fall }, `y` how high a post's floor is, `on` whether a place is on it, m from its edges, `live` whether anybody is up there at all,
// `open(p)` whether there is anybody at that one.

import { G, enemies, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { players, targetable } from '../player/players.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { damageEnemy } from '../enemies/damage.js';
import { unaware } from '../enemies/patrol.js';
import { segBlockedTall } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { floater } from '../fx/floaters.js';
import { leanList } from './lineups.js';
import { ordersFor, under } from './war.js';

const drop = (e) => { const i = enemies.indexOf(e); if (i >= 0){ removeEnemy(e); enemies.splice(i, 1); } };
const free = (e) => ['ragdoll', 'knockdown', 'getup', 'grasped', 'leap', 'fade', 'stasis'].includes(e.state);
const mid = (p) => [(p.in[0] + p.in[2]) / 2, (p.in[1] + p.in[3]) / 2];

export function makePosts({ list, tune: T, y: Y, on, live = () => true, open = () => true }){
  const S = { posts: [], look: 0 };
  const beside = (p, h) => h.y > Y(p) - 2 && h.y < Y(p) + 8;   // (up on that floor with them, or in the air over it)
  const away = (p, h) => Math.hypot(h.x - mid(p)[0], (h.y - Y(p)) * 2, h.z - mid(p)[1]);
  function send(p){
    const y = Y(p), was = G.waveTotal, who = leanList(p.foesOf, { duels: p.tier >= 2 }); G.waveTotal = p.tier; p.calmT = 0;
    p.foes = who.map((type, i) => {
      const [x, z] = p.at[i % p.at.length], end = [[0, 7], [0, -7], [6, 0], [-6, 0]].map(([a, b]) => [x + a, z + b]).filter(q => on(p, q[0], q[1], 1.4) && q[0] > p.in[0] && q[0] < p.in[2] && q[1] > p.in[1] && q[1] < p.in[3] && !segBlockedTall(x, z, q[0], q[1], y + 1.2)), to = end[i % Math.max(1, end.length)];
      spawnEnemy(type, V3(x, y, z), { pack: 'd' + p.id, packN: who.length, quiet: true }); const e = enemies[enemies.length - 1];
      Object.assign(e, { state: 'chase', st: 0, post: p.id, high: true, okX: x, okZ: z }); e.group.position.set(x, y, z); e.group.rotation.y = to ? Math.atan2(to[0] - x, to[1] - z) : 0;
      e.patrol = { pts: to ? [[x, z], to] : [[x, z]], k: to ? 1 : 0, dir: 1, wait: i * 0.8, pause: 4, spd: 1.4, face: null, sweep: 0.7, period: 7, look: null, alert: false }; return e;
    });
    G.waveTotal = was;
  }
  const rouse = (p) => { const e = p.foes.find(unaware); if (!e) return; for (const o of p.foes) if (o.patrol){ o.patrol.alert = true; o.patrol.look = null; if (!o.dead && !free(o)) o.state = 'chase'; } const g = e.group.position; floater(V3(g.x, g.y + 2.4, g.z), '!', '#ff5a40'); };
  function sees(e, h){
    const g = e.group.position, dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz); if (d > T.see) return false; if (d > 6){ const a = Math.atan2(dx, dz) - e.group.rotation.y; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.25) return false; }
    return !segBlockedTall(g.x, g.z, h.x, h.z, g.y + 1.6);
  }
  return {
    start(){ S.posts = list.map(p => ({ ...p, foesOf: under(p.foes, { list: ordersFor().list }), foes: [], rest: 0, calmT: 0 })); S.look = 0; },
    stop(){ S.posts = []; },
    now: () => S.posts.map(p => ({ id: p.id, out: p.foes.length, calm: p.foes.filter(unaware).length, rest: p.rest })),
    /* the floor these are on (`which`: a test of a post) has heard something it was not meant to: whoever is on it comes for you, and if there is nobody, somebody is sent (`more`: whoever is there) */
    hears(which, more){
      const H = players.filter(P => P.local || P.here).map(P => P.pos), p = S.posts.filter(p => which(p) && open(p)).sort((a, b) => Math.min(...H.map(h => away(a, h))) - Math.min(...H.map(h => away(b, h))))[0]; if (!p || !live()) return false;
      if (!p.foes.length){ if (p.rest > 0 && !more) return false; send(p); p.rest = 0; } rouse(p); return true;
    },
    /* nobody of theirs is up there any more */
    empty(){ for (const p of S.posts){ p.foes.forEach(drop); p.foes = []; } },
    update(dt){
      const H = players.filter(P => P.local ? player.hp > 0 && !player.downed && !(G.zoneFallT > 0) : targetable(P)).map(P => P.pos); let tick = false; if ((S.look -= dt) <= 0){ S.look = 0.4; tick = true; }
      if (tick && H.length && live()){   // who is out: the nearest posts, as many of them as this computer carries
        const cap = { low: 7, medium: 10, high: 14 }[qualityLevel()] || 10, near = S.posts.map(p => [Math.min(...H.map(h => away(p, h))), p]).sort((a, b) => a[0] - b[0]); let n = 0;
        for (const [d, p] of near){ if (!open(p)){ p.foes.forEach(drop); p.foes = []; continue; } const fits = n + p.foesOf.length <= cap; if (p.foes.length){ if (d > T.drop || !fits && p.foes.every(unaware) && !H.some(h => beside(p, h))){ p.foes.forEach(drop); p.foes = []; continue; } n += p.foesOf.length; } else if (p.rest > 0) p.rest -= 0.4; else if (fits && d < (p.near || T.near)){ send(p); n += p.foesOf.length; } }
      }
      for (const p of S.posts){
        if (!p.foes.length) continue; const y = Y(p), up = p.foes.filter(e => !e.dead && enemies.includes(e));
        if (up.length < p.foes.length || up.some(e => e.hp < e.maxHp - 0.01 || free(e) && !e.over)) rouse(p); p.foes = up; if (!up.length){ p.rest = T.rest; continue; }
        const here = H.filter(h => beside(p, h)), calm = up.some(unaware);
        if (tick && calm && up.some(e => unaware(e) && here.some(h => sees(e, h)))) rouse(p);
        if (!calm && !here.length){ if ((p.calmT += dt) > 7){ p.calmT = 0; for (const e of up) if (e.patrol && !free(e)){ e.patrol.alert = false; e.patrol.wait = 1; e.maxHp = Math.min(e.maxHp, Math.max(1, e.hp)); } } } else p.calmT = 0;   // (they have lost you, and they did not hear where you went)
        for (const e of up){
          const g = e.group.position, low = g.y < y - 1.2;
          if (!e.over && low){   // over the edge
            e.over = true; if (!free(e)){ const vx = e.skid ? e.skid.x : g.x - e.okX, vz = e.skid ? e.skid.z : g.z - e.okZ, l = Math.hypot(vx, vz) || 1, v = clamp(l, 3, 9); g.y = y - 0.3; e.skid = null; e.state = 'knockdown'; e.st = 3; e.vel.set(vx / l * v, 0.5, vz / l * v); }
          }
          if (e.over){ if (g.y < y - T.fall || g.y < 0.1){ floater(V3(g.x, y + 1, g.z), 'OVER THE SIDE', '#ffd27a'); damageEnemy(e, 9999, V3(e.vel.x, 0, e.vel.z), 2); } continue; }
          if (free(e) || e.skid) continue;
          if (on(p, g.x, g.z, 0.7)){ e.okX = g.x; e.okZ = g.z; } else { if (on(p, g.x, e.okZ, 0.7)) g.z = e.okZ; else if (on(p, e.okX, g.z, 0.7)) g.x = e.okX; else { g.x = e.okX; g.z = e.okZ; } e.okX = g.x; e.okZ = g.z; g.y = y; }
        }
      }
    },
  };
}
