// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Off-screen threat markers.

import { MARKS } from '../fx/marks-palette.js';
import * as THREE from 'three';
import { camera } from '../engine/renderer.js';
import { clamp } from '../utils.js';
import { shared, G, enemies, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { grenades } from '../enemies/grenades.js';
import { localPlayer } from '../player/players.js';
import { quiet } from './quiet.js';
import { shift } from './pixels.js';

/* THREAT AWARENESS — project a world point to screen space; return the on-screen flag, a clamped edge position, and
   the CSS rotation (0°=up, clockwise) for an arrow pointing toward it. Powers the damage arc + off-screen markers. */
const _pv = new THREE.Vector3();
function threatScreen(world){
  _pv.copy(world).project(camera);
  const behind = _pv.z > 1;
  let nx = _pv.x, ny = _pv.y; if (behind){ nx = -nx; ny = -ny; }
  const onScreen = !behind && Math.abs(_pv.x) <= 0.98 && Math.abs(_pv.y) <= 0.98;
  const W = innerWidth, H = innerHeight;
  // off the screen: out along its direction to the edge (one behind the camera projects near the middle, over the hero)
  const out = onScreen ? 1 : Math.max(1, 1 / Math.max(Math.abs(nx), Math.abs(ny), 1e-4));
  const sx = (nx*out*0.5+0.5)*W, sy = (1-(ny*out*0.5+0.5))*H;
  const deg = Math.atan2(sx - W/2, -(sy - H/2)) * 180/Math.PI;
  const m = 48;
  return { onScreen, behind, deg, ex: clamp(sx, m, W-m), ey: clamp(sy, m, H-m) };
}
const _threatMarks = [];
/* A QUIET SCREEN (ui/quiet.js) draws one arrow a direction, the most pressing one there. Every blow winding up keeps its
   arrow; the rest (a sniper, a blast, a lane, the boss) fill up to MOST. New arrivals only get theirs while no foe is in view */
const QUIET = { most: 3, apart: 26 };   // arrows in all · degrees two of them must be apart
const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
function fewer(list){
  const out = [];
  for (const m of list.filter(m => !m.s.onScreen).sort((a, b) => b.rank - a.rank)){
    if (out.some(o => apart(o.s.deg, m.s.deg) < QUIET.apart) || (!m.atk && out.length >= QUIET.most)) continue;
    out.push(m);
  }
  return out;
}
const ARRIVAL_SHOW = 2.6;
// the wind-ups that count as an attack coming in (enemies/ai.js states), and how near a melee foe must be for its to
const ATK_WIND = { windup: 1, gear: 1, cast: 1, lungewind: 1, leapwind: 1 }, ATK_NEAR = 9;   // seconds a new arrival's direction stays marked
export function renderThreats(){
  const wrap = document.getElementById('threats'), dind = document.getElementById('dmgind');
  if (G.mode !== 'play'){ wrap.style.display = 'none'; return; }
  wrap.style.display = '';
  // --- directional DAMAGE indicator: a red arc swung toward whatever last hit you ---
  if ((player.dmgIndT || 0) > 0 && player.hitFrom){
    const s = threatScreen(player.hitFrom);
    dind.style.opacity = Math.min(0.9, player.dmgIndT);
    dind.style.transform = 'rotate(' + s.deg.toFixed(0) + 'deg)';
  } else dind.style.opacity = '0';
  // --- off-screen markers for the genuinely dangerous foes: charging snipers, live bombers, boss/warbringer ---
  const threats = [], pp = playerPos();
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    let col = null, rank = 2;
    if (e.t.sniper && e.aimLine && e.aimLine.visible) col = MARKS.dodgeCss;      // a marksman drawing a bead on you
    else if (e.t.bomber && (e.state === 'fuse' || e.state === 'chase')) col = MARKS.areaCss;   // a saboteur closing in
    else if (e.warbringer){ col = MARKS.foeCss; rank = 1; }
    // INCOMING: any foe out of view winding up a blow or a shot at THIS hero (in co-op, the one it picked: enemies/targets.js)
    // gets a pulsing marker, so a swing from behind or a rifle levelled from the side never lands unannounced
    else if (ATK_WIND[e.state] && (!e.hero || e.hero === localPlayer) && !e.dummy){
      const p = e.group.position, d = Math.hypot(p.x - pp.x, p.z - pp.z);
      if (d < (e.t.ranged ? (e.t.range || 14) + 2 : ATK_NEAR)){ threats.push({ pos: p, col: MARKS.dodgeCss, atk: true, rank: 3 }); continue; }
    }
    if (e.t.beast && e.coming) col = MARKS.areaCss;   // a beast about to come at this hero (beasts/brain.js)
    if (col) threats.push({ pos: e.group.position, col, rank });
  }
  if (shared.boss && shared.boss.hp > 0) threats.push({ pos: shared.boss.group.position, col: MARKS.foeCss, rank: 1 });
  // a live detonator coming down on you out of view: point at its landing mark (enemies/grenades.js)
  for (const n of grenades){
    if (n.friendly || n.vel) continue;
    const m = n.ring.position;
    if (Math.hypot(m.x - pp.x, m.z - pp.z) < n.R + 2.5) threats.push({ pos: m, col: MARKS.areaCss, rank: 2.5 });
  }
  // a hold's lane that's lit: a wave is about to step out of it (game/lanes.js)
  if (shared.incoming) for (const pos of shared.incoming) threats.push({ pos, col: MARKS.dodgeCss, rank: 2 });
  // --- where a SURGE is coming in: one pale marker per direction for foes that arrived in the last few seconds
  // off-screen (the spawn director brings each surge in from one side: world/collision.js edgeSpawn) ---
  const t = G.gt, arrivals = [], few = quiet();
  const inView = few && enemies.some(e => !e.dead && !e.t.beast && !e.converted && !e.dummy && threatScreen(e.group.position).onScreen);
  if (!inView) for (const e of enemies){
    const age = t - (e.born ?? -1e9);
    if (e.dead || e.t.beast || e.converted || e.dummy || !(age >= 0 && age < ARRIVAL_SHOW)) continue;
    const s = threatScreen(e.group.position);
    if (s.onScreen || arrivals.some(a => apart(a.deg, s.deg) < 28)) continue;   // one per direction
    arrivals.push(s);
  }
  let mi = 0;
  const marks = [...threats.map(m => ({ ...m, s: threatScreen(m.pos) })), ...arrivals.map(s => ({ s, col: '#ffe6a8', op: 0.75, rank: 0 }))];
  for (const th of few ? fewer(marks) : marks){
    const s = th.s;
    if (s.onScreen) continue;   // visible already — no marker needed
    let mk = _threatMarks[mi];
    if (!mk){ mk = document.createElement('div'); mk.className = 'threatmark'; mk.innerHTML = '<i></i>'; wrap.appendChild(mk); _threatMarks[mi] = mk; }
    shift(mk, s.ex, s.ey, ' rotate(' + s.deg.toFixed(0) + 'deg)');
    mk.style.color = th.col; mk.style.opacity = th.op || '0.92';
    mk.classList.toggle('atk', !!th.atk);
    mi++;
  }
  for (let i = mi; i < _threatMarks.length; i++){ _threatMarks[i].style.opacity = '0'; _threatMarks[i].classList.toggle('atk', false); }   // (its pulse runs on, unseen, if it is left there)
}
