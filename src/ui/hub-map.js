// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB MAP (ui/hub-ui.js draws it at the Temple Map, the waystones, the citadel's Facility Map and beacons, the
// covert's map consoles): the hub itself seen from straight above with its roof off. Each room is a photograph of the real one
// (src/assets/hub/<layout>.webp, taken by tools/shots/hub-plans.mjs), to scale, set where its doors lead (data/hub.js: a door on
// a room's north side puts the room it names above it, and so on), north up, as the compass has it, with a passage between
// each two. The arrow is you, where you stand and the way you face; a dot is a station, and the room you point at shows what
// each one is. In co-op a room names who is in it. Every other room is a button: click it, tap it, or move the controller's
// ring onto it and press A, and you travel there. Nothing here is per hub, so a new hub (or room) draws itself; one with no
// picture yet is a plain floor until the tool is run. Drawn in the hero's own look (styles/heroes/hub.css).

import { SIDE_OUT, stationsOf, waysOn } from '../data/hub.js';
import { planSpan } from '../data/hub-plan.js';
import { svgIcon } from './icons.js';
import { nice } from './hub-cards.js';

const PICS = import.meta.glob('../assets/hub/*.webp', { eager: true, query: '?inline', import: 'default' });
export const roomPic = (level) => PICS['../assets/hub/' + level.layout + '.webp'];

const GAP = 9;      // metres of passage between two rooms (their walls are in their pictures)
const DOOR = 9;     // ...and how wide it is
const WAY = 11;     // a way out on foot (a wing's `out`): how far its stair is drawn past the wall
const SHIP = 1.9;   // a ship is a tenth of a hall: drawn this much over scale, so it can be read and pressed
const FLOOR = { ty: '#8f897b', mf: '#8a5f45', ac: '#5c5068', km: '#7f8d98' };   // the passages' floors, each hub's own

/* what a station is, as an icon (ui/icons.js), by what it does */
const ACT_ICON = { council: 'table', quests: 'call', raid: 'gate', shuttle: 'ship', ship: 'ship', training: 'target', sparring: 'sabers', proving: 'waves', duel: 'sabers',
  honours: 'cup', codex: 'book', profile: 'user', records: 'list', forge: 'forge', deeds: 'cup', keeps: 'heart', bounties: 'dice', galaxy: 'compass', helm: 'helm', depart: 'ship', travel: 'map' };
export const stationIcon = (s) => svgIcon(ACT_ICON[s.act] || 'spark');
// the stations worth showing: a waystone only says "you can open this map here"
export const mapStations = (Wg) => stationsOf(Wg).filter(s => s.act !== 'travel');

/* where every room sits, in metres (x east, z south, as the world has them): a walk out from the start room, door by door */
const cache = new Map();
export function mapLayout(Hb){
  if (cache.has(Hb)) return cache.get(Hb);
  const scale = (id) => Hb.wings[id].level.layout.startsWith('sh') ? SHIP : 1, half = (id) => planSpan(Hb.wings[id].level) / 2 * scale(id);
  const at = { [Hb.start]: [0, 0] }, links = [], todo = [Hb.start];
  const clear = (x, z, h) => Object.keys(at).every(o => Math.abs(at[o][0] - x) >= half(o) + h || Math.abs(at[o][1] - z) >= half(o) + h);
  while (todo.length){
    const id = todo.shift(), [cx, cz] = at[id];
    for (const [side, to] of Object.entries(Hb.wings[id].doors || {})){
      if (!Hb.wings[to]) continue;
      if (!links.some(l => l.a === to && l.b === id)) links.push({ a: id, b: to });
      if (at[to]) continue;
      const [ox, oz] = SIDE_OUT[side]; let d = half(id) + GAP + half(to);
      while (!clear(cx + ox * d, cz + oz * d, half(to))) d += GAP;
      let x = cx + ox * d, z = cz + oz * d;
      // (a room with a second door, onto one already placed: moved out along this passage until that door lines up too, so rooms
      // that join in a square are drawn as one)
      for (const [s2, t2] of Object.entries(Hb.wings[to].doors || {})){
        if (t2 === id || !at[t2] || !SIDE_OUT[s2][0] === !ox) continue;
        const x2 = ox ? at[t2][0] : x, z2 = ox ? z : at[t2][1];
        if ((x2 - x) * ox + (z2 - z) * oz >= 0 && clear(x2, z2, half(to))) [x, z] = [x2, z2];
      }
      at[to] = [x, z]; todo.push(to);
    }
  }
  // (a room no door reaches, like a hub's ship whose ramp leads out into one: against a wall of the room it leads to, sliding
  // along it until there is space, else east of everything, so it still has a button)
  for (const id of Hb.order){
    if (at[id]) continue;
    const to = Object.values(Hb.wings[id].doors || {}).find(t => at[t]), h = half(id); let by = null;
    for (let o = 0; to && !by && o < half(to) + h - 8; o += 2) for (const k of [o, -o]) for (const [ox, oz] of [[1, 0], [-1, 0], [0, -1], [0, 1]]){
      const d = half(to) + GAP + h, x = at[to][0] + ox * d + oz * k, z = at[to][1] + oz * d + ox * k;
      if (!by && clear(x, z, h + 4)) by = [x, z];
    }
    at[id] = by || [Math.max(...Object.keys(at).map(o => at[o][0] + half(o))) + GAP + h, 0];
    if (by) links.push({ a: to, b: id, ramp: true });
  }
  const way = (id, i, s) => waysOn(Hb.wings[id]).some(o => SIDE_OUT[o.side][i] === s) ? WAY : 0;   // (room for the stair)
  const edge = (i, s) => Math[s < 0 ? 'min' : 'max'](...Object.keys(at).map(id => at[id][i] + s * (half(id) + way(id, i, s))));
  const x0 = edge(0, -1), z0 = edge(1, -1), w = edge(0, 1) - x0, h = edge(1, 1) - z0;
  // in per cent of the plan: a room's left, top, width and height, and a spot in it (metres from its middle)
  const box = (id) => ({ x: (at[id][0] - half(id) - x0) / w * 100, y: (at[id][1] - half(id) - z0) / h * 100, w: 2 * half(id) / w * 100, h: 2 * half(id) / h * 100 });
  const spot = (id, x, z) => { const r = at[id] ? id : Hb.start, k = scale(r); return { x: (at[r][0] + x * k - x0) / w * 100, y: (at[r][1] + z * k - z0) / h * 100 }; };
  const L = { at, links, x0, z0, w, h, half, box, spot };
  cache.set(Hb, L);
  return L;
}

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pc = (v) => (+v.toFixed(3)) + '%';
const put = (x, y, w, h) => 'left:' + pc(x) + ';top:' + pc(y) + (w == null ? '' : ';width:' + pc(w) + ';height:' + pc(h));

/* the map's markup: `here` the room you're in, `me` { x, z, yaw } where you stand and the way you face, `who(id)` the party
   members in a room, `idx(id)` the panel's option index for a room's button; `short` the rooms' short names, for the small
   plan beside a room on M (ui/area-map.js) */
export function mapHTML(Hb, here, me, who, idx, short = false){
  const L = mapLayout(Hb);
  let out = '';
  for (const { a, b, ramp } of L.links){   // the passages, from wall to wall
    const [ax, az] = L.at[a], [bx, bz] = L.at[b], reach = L.half(a) + L.half(b), flat = Math.abs(ax - bx) >= reach, i = flat ? 0 : 1, j = 1 - i, lo = L.at[a][i] < L.at[b][i] ? a : b, hi = lo === a ? b : a;
    const from = L.at[lo][i] + L.half(lo) - 2, len = L.at[hi][i] - L.half(hi) + 2 - from;
    // (across: the middle of the wall they share)
    const mid = (Math.max(L.at[a][j] - L.half(a), L.at[b][j] - L.half(b)) + Math.min(L.at[a][j] + L.half(a), L.at[b][j] + L.half(b))) / 2 - DOOR / 2;
    const [x, z, w, h] = flat ? [from, mid, len, DOOR] : [mid, from, DOOR, len];
    out += '<i class="hm-hall' + (flat ? '' : ' v') + (ramp ? ' ramp' : '') + '" style="' + put((x - L.x0) / L.w * 100, (z - L.z0) / L.h * 100, w / L.w * 100, h / L.h * 100) + '"></i>';
  }
  for (const id of Hb.order) for (const o of waysOn(Hb.wings[id])){   // the ways out on foot: a stair past the wall, and where it goes
    const [ox, oz] = SIDE_OUT[o.side], d = L.half(id) + WAY / 2, x = L.at[id][0] + ox * d, z = L.at[id][1] + oz * d, w = ox ? WAY + 2 : DOOR, h = ox ? DOOR : WAY + 2;
    out += '<i class="hm-hall ramp' + (ox ? '' : ' v') + '" style="' + put((x - w / 2 - L.x0) / L.w * 100, (z - h / 2 - L.z0) / L.h * 100, w / L.w * 100, h / L.h * 100) + '"></i>' +
      '<span class="hm-way" style="' + put((x + (ox ? 0 : DOOR * 0.8) - L.x0) / L.w * 100, (z - L.z0) / L.h * 100) + '">' + esc(nice(o.short)) + '</span>';
  }
  for (const id of Hb.order){
    const Wg = Hb.wings[id], b = L.box(id), isHere = id === here, names = who(id), src = roomPic(Wg.level);
    const inRoom = (x, z) => { const s = L.spot(id, x, z); return put((s.x - b.x) / b.w * 100, (s.y - b.y) / b.h * 100); };
    out += '<div class="hm-wing' + (isHere ? ' here' : '') + '" data-w="' + id + '"' + (isHere ? '' : ' data-i="' + idx(id) + '"') + ' style="' + put(b.x, b.y, b.w, b.h) + '">' +
      (src ? '<img class="hm-pic" alt="" draggable="false" src="' + src + '">' : '') +
      mapStations(Wg).map(s => '<i class="hm-st" style="' + inRoom(s.x, s.z) + '">' + stationIcon(s) + '</i>').join('') +
      (isHere ? '<i class="hm-you" style="' + inRoom(me.x, me.z) + ';transform:rotate(' + Math.round((Math.PI - me.yaw) * 180 / Math.PI) + 'deg)"></i>' : '') +
      '<span class="hm-plate"><b class="hm-n">' + esc(nice((short && Wg.short || Wg.name).replace(/^THE /, ''))) + '</b>' + (names.length ? '<span class="hm-who">' + names.map(esc).join(', ') + '</span>' : '') + '</span></div>';
  }
  const floor = FLOOR[Hb.wings[Hb.start].level.layout.slice(0, 2)] || '#888';
  return '<div class="hm-map" style="aspect-ratio:' + L.w.toFixed(1) + '/' + L.h.toFixed(1) + ';--hm-r:' + (L.w / L.h).toFixed(3) + ';--hm-floor:' + floor + '">' + out + '</div>';
}
