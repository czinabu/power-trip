// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE AREA MAPS: the open zone's minimap and full map (ui/zone-map.js) taken everywhere it is easy to lose your way,
// for every hero, solo or in a co-op party, on any screen:
//   · a story mission's or a campaign chapter's map (a raid's and a challenge's too) at least AREA_MAP.minWidth across,
//     and a battle map; a small arena is all on screen anyway, and survival, the training grounds and the sandbox go
//     without (their rooms are small, and the sandbox's own panel and battle setup have the view);
//   · every wing of every hub (the temple, the citadel, the covert, the ships). There the full map is a photograph of the room.
// This file says where the maps are up and what they carry; ui/zone-map.js draws both kinds, and ui/area-map-art.js
// draws a room's plan from its collision. The marks are the compass's own (ui/compass.js compassMarks), so the two always
// agree: the live objective in gold (its other parts fainter), a hub's stations and its doors with the wing each leads to,
// the boss and any lane about to send a wave in red, your squad, the co-op party in their seats' colours, and the
// waypoint you set on the full map (game/area-pin.js). Settings · MINIMAP turns the corner map off here as in a zone.

import { G, shared, player } from '../state.js';
import { HUBS, SIDE_OUT, stationsOf, waysOn } from '../data/hub.js';
import { linkedHub, linkedWing, hubPoint, hubLocal, hubHalf } from '../data/temple-link.js';
import { planSpan } from '../data/hub-plan.js';
import { mapHTML, roomPic, stationIcon } from './hub-map.js';
import { nice } from './hub-cards.js';
import { compassMarks } from './compass.js';
import { missionChecklist } from '../game/mission.js';
import { calmTarget } from '../game/aftermath.js';
import { allies } from '../allies/squad.js';
import { partnerStand, partnerWorlds } from '../net/partner.js';
import { seatCss } from './coop-marks.js';
import { areaPin } from '../game/area-pin.js';
import { playerPos } from '../player/helpers.js';
import { pad } from '../engine/gamepad.js';

export const AREA_MAP = {
  minWidth: 60,     // m: a story map at least this wide (or this deep) gets the maps
  share: 0.72,      // the minimap reaches this share of the room's half width from the hero...
  range: [22, 40],  // ...held to this many metres
};

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const half = () => Math.max(shared.arenaHalf || 0, shared.arenaHalfZ || 0);

// this room has the maps (not an open zone: that is ui/zone-map.js's own)
export function areaMapHere(){
  if (G.mode !== 'play' || G.zone || G.endless || G.training || G.sandbox || !shared.arenaLevel) return false;
  if (G.hub) return true;
  if (!(G.mission || G.chapter >= 0)) return false;
  return !!shared.arenaBig || half() * 2 >= AREA_MAP.minWidth;
}
// m from the hero to the minimap's edge
export const areaRange = () => Math.max(AREA_MAP.range[0], Math.min(AREA_MAP.range[1], hubHalf(G, half()) * AREA_MAP.share));

const hub = () => HUBS[G.hubId] || HUBS.temple;
const wing = () => { const H = hub(); return H.wings[G.hubWing] || H.wings[H.start]; };
const short = (t) => String(t || '').replace(/^THE /, '');

/* the marks the minimap and the full map carry: the compass's, the squad added. { x, z, kind, label?, col?, boss? } */
export function areaMarks(){
  const out = compassMarks().filter(m => m.kind !== 'ally');   // (the party is drawn on its own, with its facing)
  for (const a of allies){
    if (!a.group || a.state === 'down') continue;
    out.push({ x: a.group.position.x, z: a.group.position.z, kind: 'mate' });
  }
  return out;
}

/* ---------------- a hub's rooms ----------------
   At home the full map is one room, close up: its photograph from above (the Temple Map's own, ui/hub-map.js) with its
   stations and doors named on it, and beside it a small plan of the whole hub. Pick a room there to look into it. A
   waypoint goes anywhere in the room you're in; where the rooms are one connected place (the temple), in any of them. */
// the room on show, as art the full map can place marks on: { id, pic, x0, z0, size, cx, cz, hx, hz, mine, reach }
// mine: you're in it · reach: its spots are in the world that is loaded, so they have a distance and take a waypoint
export function hubView(id){
  const H = hub(), here = H.wings[G.hubWing] ? G.hubWing : H.start; if (!H.wings[id]) id = here;
  const level = H.wings[id].level, mine = id === here, reach = mine || (linkedHub(G) && linkedWing(id, G));
  const c = reach ? hubPoint(G, id, 0, 0) : { x: 0, z: 0 }, size = planSpan(level), h = level.arena / 2;
  return { id, pic: roomPic(level), x0: c.x - size / 2, z0: c.z - size / 2, size, cx: c.x, cz: c.z, hx: h, hz: h, mine, reach };
}
function roomPanel(pos, V, dist){
  const H = hub(), W = H.wings[V.id], h = V.hx, name = (t) => esc(nice(short(t)));
  // a spot's data for a click and its row beside the map; m: metres from the room's middle to where it is walked to
  const data = (x, z) => V.reach ? ' data-px="' + (V.cx + x) + '" data-pz="' + (V.cz + z) + '"' : '';
  const row = (icon, t, x, z) => '<div class="zm-go' + (V.reach ? '' : ' still') + '"' + data(x, z) + '>' + icon + '<b>' + name(t) + '</b>' + (V.reach ? '<span>' + dist(V.cx + x, V.cz + z) + '</span>' : '') + '</div>';
  let marks = '', rows = '';
  // (two stations almost on one spot, like somebody standing by a ring: their marks are drawn side by side)
  const all = stationsOf(W), apart = (s) => { const i = all.indexOf(s), j = all.findIndex(o => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 5); return j < 0 ? 0 : (i < j ? -1 : 1) * V.size * 0.055; };
  for (const s of all){
    marks += '<span class="zm-spot"' + data(s.x, s.z) + ' style="' + pos(V.cx + s.x + apart(s), V.cz + s.z) + '"><i>' + stationIcon(s) + '</i><b>' + name(s.name) + '</b></span>';
    rows += row(stationIcon(s), s.name, s.x, s.z);
  }
  const outs = Object.entries(W.doors || {}).filter(([, to]) => H.wings[to]).map(([side, to]) => ({ side, t: H.wings[to].short || H.wings[to].name })).concat(waysOn(W).map(o => ({ side: o.side, t: o.short })));
  for (const o of outs){
    const [ox, oz] = SIDE_OUT[o.side], x = ox * (h - 3), z = oz * (h - 3);
    marks += '<span class="zm-door ' + o.side + '"' + data(x, z) + ' style="' + pos(V.cx + ox * h, V.cz + oz * h) + '"><i></i><b>' + name(o.t) + '</b></span>';
    rows += row('<i class="lg door"></i>', o.t, x, z);
  }
  const p = playerPos(), who = (id) => partnerWorlds().filter(q => q.room === 'hub:' + G.hubId + ':' + id).map(q => q.name);
  const side = '<div class="zm-rooms">' + mapHTML(H, G.hubWing, { ...hubLocal(G, p.x, p.z), yaw: player.group.rotation.y }, who, (id) => H.order.indexOf(id), true) + '</div><div class="zm-list">' + rows + '</div>';
  return { kicker: nice(H.name), title: nice(W.name), side, marks, legend: '' };
}

/* ---------------- the full map ---------------- */
// the head, the side and the static marks of the full map (ui/zone-map.js puts them round the art and keeps the live
// marks moving). pos(x, z): a mark's style at that world spot; view: the hub's room on show (hubView)
export function areaPanel(pos, view){
  const L = shared.arenaLevel || {}, p = playerPos();
  const dist = (x, z) => Math.round(Math.hypot(x - p.x, z - p.z)) + ' m';
  let kicker, title, side = '', marks = '';
  if (G.hub) return roomPanel(pos, view, dist);
  const C = missionChecklist();
  kicker = (C && C.kicker) || (G.chapter >= 0 ? 'THE CAMPAIGN' : 'MISSION');
  title = String(L.name || '').replace(/^.*? — /, '');   // (a level's name opens with its mode: "MISSION — THE HIDDEN REFUGE")
  const calm = calmTarget();
  if (C) side = '<div class="zm-h">OBJECTIVES</div><div class="zm-obl">' + C.items.map(it =>
    '<div class="zm-oi' + (it.done ? ' done' : '') + (it.now ? ' now' : '') + '"><b>' + (it.done ? '✓' : it.now ? '◆' : '◇') + '</b><span>' + esc(it.text) + '</span></div>').join('') + '</div>';
  if (calm) side += '<div class="zm-h">THE WAY ON</div><div class="zm-list"><div class="zm-go" data-px="' + calm.x + '" data-pz="' + calm.z + '"><b>WALK ON</b><span>' + dist(calm.x, calm.z) + '</span></div></div>';
  const legend = '<span><i class="lg you"></i>YOU</span>' +
    '<span><i class="lg obj"></i>OBJECTIVE</span><span><i class="lg foe"></i>BOSS</span>' +
    (allies.length ? '<span><i class="lg mate"></i>SQUAD</span>' : '') + (partnerStand().length ? '<span><i class="lg ally"></i>PARTY</span>' : '') +
    '<span><i class="lg pin"></i>WAYPOINT</span>';
  return { kicker, title, side, marks, legend };
}

// the marks that move (redrawn a few times a second while the map is up): the objective and its parts, the boss and
// the lanes, the squad, the party, your waypoint and you
// (a hub's room on show, `view`: a goal or a waypoint beyond it waits at its edge, people elsewhere are on the plan beside it)
export function areaLive(pos, yawCss, view){
  let h = '';
  if (view && !view.reach) return h;
  if (view){
    const at = pos, e = view.size / 2 * 0.97, hold = (v, c) => Math.max(c - e, Math.min(c + e, v));
    pos = (x, z) => at(hold(x, view.cx), hold(z, view.cz));
  }
  const inView = (q) => !view || (Math.abs(q.x - view.cx) <= view.size / 2 && Math.abs(q.z - view.cz) <= view.size / 2);
  for (const m of areaMarks()){
    if (m.kind === 'obj') h += '<i class="zm-obj" style="' + pos(m.x, m.z) + '"></i>';
    else if (m.kind === 'part') h += '<i class="zm-obj part" style="' + pos(m.x, m.z) + '"></i>';
    else if (m.kind === 'threat') h += '<i class="zm-foe' + (m.boss ? ' boss' : '') + '" style="' + pos(m.x, m.z) + '"></i>';
    else if (m.kind === 'mate') h += '<i class="zm-mate" style="' + pos(m.x, m.z) + '"></i>';
  }
  for (const P of partnerStand()) if (inView(P.pos)) h += '<i class="zm-you ally" style="' + pos(P.pos.x, P.pos.z) + ';--c:' + seatCss(P.slot) + ';--a:' + yawCss(P.yaw || 0) + '"><span>' + esc(P.name || '') + '</span></i>';
  const P = areaPin();
  if (P) h += '<i class="zm-wpt" style="' + pos(P.x, P.z) + '"></i>';
  const p = playerPos();
  if (!view || view.mine) h += '<i class="zm-you" style="' + pos(p.x, p.z) + ';--a:' + yawCss(player.group.rotation.y) + '"><span>YOU</span></i>';
  return h;
}
// the waypoint's row on the side
export function areaPinRow(view){
  const P = areaPin(), p = playerPos();
  if (view && !P) return '<div class="zm-tip">' + (!view.reach ? 'Go to this room to set a waypoint in it.' : pad.active ? 'Pick a station or a way out to set a waypoint, or another room to look into it.' : 'Click in the room to set a waypoint, or pick another room to look into it.') + '</div>';
  return P ? '<div class="zm-go zm-clear" data-clear="1"><b>WAYPOINT · ' + Math.round(Math.hypot(P.x - p.x, P.z - p.z)) + ' m</b><span>On your compass and minimap · pick to clear it</span></div>'
           : pad.active ? '' : '<div class="zm-tip">Click anywhere on the map to set a waypoint.</div>';
}
