// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB MAP (ui/hub-ui.js draws it at the Temple Map, the waystones, the citadel's Facility Map and beacons, the
// covert's map consoles): the hub's rooms laid out from their doors (data/hub.js: a door on a room's north side puts the
// room it names above it, and so on), north up, as the compass has it. Every room is one tile of the same size with its
// sign (`icon` in data/hub.js) and its name, so the plan reads at a glance rather than to scale. The room you're in is
// filled, with an arrow for the way you face in place of its sign; in co-op a tile names who is in it. Every other room is
// a button: click it, tap it, or move the controller's ring onto it and press A, and you travel there. Nothing here is
// per hub, so a new hub (or room) draws itself. Drawn in the hero's own look (styles/heroes/hub.css).

import { SIDE_OUT } from '../data/hub.js';
import { svgIcon } from './icons.js';
import { nice } from './hub-cards.js';

const TW = 1.62, TH = 1, GAP = 0.3;   // a tile, and the corridor between two, in the plan's own units

const cache = new Map();
export function mapLayout(Hb){
  if (cache.has(Hb)) return cache.get(Hb);
  // where every room sits, in tiles: a walk out from the start room, door by door
  const at = { [Hb.start]: [0, 0] }, links = [], todo = [Hb.start];
  const free = (x, z) => !Object.values(at).some(p => p[0] === x && p[1] === z);
  while (todo.length){
    const id = todo.shift(), [cx, cz] = at[id];
    for (const [side, to] of Object.entries(Hb.wings[id].doors || {})){
      if (!Hb.wings[to]) continue;
      if (!links.some(l => l.a === to && l.b === id)) links.push({ a: id, b: to });
      if (at[to]) continue;
      const [ox, oz] = SIDE_OUT[side]; let k = 1;
      while (!free(cx + ox * k, cz + oz * k)) k++;
      at[to] = [cx + ox * k, cz + oz * k]; todo.push(to);
    }
  }
  // (a room no door reaches, like a hub's ship whose ramp leads out into one: beside the room it leads to, on a side if one
  // is free, else off a corner, else set off to the east of everything, so it still has a button)
  for (const id of Hb.order){
    if (at[id]) continue;
    const to = Object.values(Hb.wings[id].doors || {}).find(t => at[t]);
    const by = to && [[1, 0], [-1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].find(([x, z]) => free(at[to][0] + x, at[to][1] + z));
    at[id] = by ? [at[to][0] + by[0], at[to][1] + by[1]] : [Math.max(...Object.values(at).map(p => p[0])) + 1, 0];
    if (by && (!by[0] || !by[1])) links.push({ a: to, b: id, ramp: true });
  }
  const xs = Object.values(at).map(p => p[0]), zs = Object.values(at).map(p => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs), cols = Math.max(...xs) - x0 + 1, rows = Math.max(...zs) - z0 + 1;
  const w = cols * TW + (cols - 1) * GAP, h = rows * TH + (rows - 1) * GAP;
  // a room's tile, in per cent of the plan: its left, top, width and height
  const box = (id) => ({ x: (at[id][0] - x0) * (TW + GAP) / w * 100, y: (at[id][1] - z0) * (TH + GAP) / h * 100, w: TW / w * 100, h: TH / h * 100 });
  // a spot in a room (metres from its middle), in per cent of the plan
  const spot = (id, x, z) => { const b = box(at[id] ? id : Hb.start), k = Hb.wings[at[id] ? id : Hb.start].level.arena; return { x: b.x + b.w * (0.5 + x / k), y: b.y + b.h * (0.5 + z / k) }; };
  const L = { at, links, w, h, box, spot };
  cache.set(Hb, L);
  return L;
}

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pc = (v) => (+v.toFixed(3)) + '%';

/* the map's markup: `here` the room you're in, `yaw` the way you face, `who(id)` the party members in a room, `idx(id)`
   the panel's option index for a room's button */
export function mapHTML(Hb, here, yaw, who, idx){
  const L = mapLayout(Hb);
  let out = '';
  for (const { a, b, ramp } of L.links){
    const p = L.box(a), q = L.box(b), mx = (o) => o.x + o.w / 2, my = (o) => o.y + o.h / 2;
    const flat = L.at[a][1] === L.at[b][1], up = L.at[a][0] === L.at[b][0];
    if (!flat && !up) continue;
    out += '<i class="hm-hall' + (flat ? '' : ' v') + (ramp ? ' ramp' : '') + '" style="left:' + pc(Math.min(mx(p), mx(q))) + ';top:' + pc(Math.min(my(p), my(q))) + ';' +
      (flat ? 'width:' + pc(Math.abs(mx(p) - mx(q))) : 'height:' + pc(Math.abs(my(p) - my(q)))) + '"></i>';
  }
  for (const id of Hb.order){
    const Wg = Hb.wings[id], b = L.box(id), isHere = id === here, names = who(id);
    const sign = isHere ? '<i class="hm-you" style="transform:rotate(' + Math.round((Math.PI - yaw) * 180 / Math.PI) + 'deg)"></i>' : svgIcon(Wg.icon || 'door');
    out += '<div class="hm-wing' + (isHere ? ' here' : '') + '" data-w="' + id + '"' + (isHere ? '' : ' data-i="' + idx(id) + '"') +
      ' style="left:' + pc(b.x) + ';top:' + pc(b.y) + ';width:' + pc(b.w) + ';height:' + pc(b.h) + '">' +
      '<span class="hm-sign">' + sign + '</span><b class="hm-n">' + esc(nice(Wg.name.replace(/^THE /, ''))) + '</b>' +
      (names.length ? '<span class="hm-who">' + names.map(esc).join(', ') + '</span>' : '') + '</div>';
  }
  return '<div class="hm-map" style="aspect-ratio:' + pc(L.w).slice(0, -1) + '/' + pc(L.h).slice(0, -1) + ';--hm-r:' + (L.w / L.h).toFixed(3) + '">' + out + '</div>';
}
