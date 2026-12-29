// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Optional save-slot anchor, independent of the campaign checkpoint. Store the
// room's own coordinates (not the joint scene's placement), so a later layout
// can move the room without moving a player's saved spot into another room.
import { linkedHub, worldToRoom } from '../data/temple-link.js';
import { TEMPLE_LAYOUT } from '../data/temple-layout.js';

export const HUB_SPOT_VERSION = 1;
export function normalizeHubSpot(raw){
  if (!raw || raw.v !== HUB_SPOT_VERSION || raw.hubId !== 'temple' || typeof raw.wing !== 'string' || !Object.prototype.hasOwnProperty.call(TEMPLE_LAYOUT,raw.wing)) return null;
  const { wing, x, y, z, yaw, face, pitch } = raw, half = TEMPLE_LAYOUT[wing].half;
  if (![x,y,z,yaw,face,pitch].every(Number.isFinite)) return null;
  // Persist an actual room, not the ambiguous middle of a corridor or a wildly
  // displaced/corrupt snapshot. startHub checks floor/collision at restoration.
  if (Math.abs(x)>half || Math.abs(z)>half || y < -1 || y > 20 || Math.abs(pitch)>Math.PI/2 || Math.abs(yaw)>1e6 || Math.abs(face)>1e6) return null;
  return { v:HUB_SPOT_VERSION, hubId:'temple', wing, x, y, z, yaw, face, pitch };
}
export function captureHubSpot(g, pos, face){
  if (!linkedHub(g) || g.mode !== 'play' || !pos) return null;
  const { x,z } = worldToRoom(g.hubWing, pos.x, pos.z,g);
  return normalizeHubSpot({v:HUB_SPOT_VERSION, hubId:'temple', wing:g.hubWing, x, y:pos.y, z, yaw:g.yaw, face, pitch:g.pitch});
}
