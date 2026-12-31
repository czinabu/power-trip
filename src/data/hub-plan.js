// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB MAP'S SCALE: how much ground each room's picture on the map covers (src/assets/hub/<layout>.webp, a photograph of the
// room from straight above with its roof off). The map (ui/hub-map.js) and the camera that takes the pictures
// (tools/shots/hub-plans.mjs) both read it, so what is drawn over a picture lands where it stands in the room.

// the picture's side, in arenas: the room and its walls, by how thick each hub builds them
const WALLS = { ty: 1.1, mf: 1.15, ac: 1.12, km: 1.17, sh: 1.12 };
export const planSpan = (level) => level.arena * (WALLS[level.layout.slice(0, 2)] || 1.1);
// how high the roof is cut away, in metres (a ship's cabin is low)
export const planCut = (level) => level.layout.startsWith('sh') ? 2.6 : level.layout === 'acLong' ? 4.4 : 9;   // (the long room's roof is low)
