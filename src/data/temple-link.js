// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// First connected temple section. Training intentionally keeps its original
// coordinates: its lesson mat, apprentice and duel ring all use that datum.
// These are authored local room bounds; the builders' walls are 3m farther out.
import { TEMPLE_LAYOUT, TEMPLE_PASSAGES, linkedRoomAtPosition } from './temple-layout.js';
export const LINK = Object.freeze({
  hall: Object.freeze({ x: -116, z: 0, half: 48 }),
  training: Object.freeze({ x: 0, z: 0, half: 38 }),
});
export const LINK_CORRIDOR = Object.freeze({ x0: -65, x1: -41, z: 0, split: -53, half: 3.1 });
export const LINK_ARENA = Object.freeze({ arena: 344, arenaZ: 112 });
export const FULL_LINK_ARENA=Object.freeze({arena:560,arenaZ:536});
export const linkedLayout = g => g?.templeStream==='full'?TEMPLE_LAYOUT:LINK;
export const linkedPassages = g => g?.templeStream==='full'?TEMPLE_PASSAGES:TEMPLE_PASSAGES.filter(c=>c.a==='hall'&&c.b==='training');
export const linkedWing = (wing,g=null) => Object.prototype.hasOwnProperty.call(linkedLayout(g), wing);
export const linkedHub = g => !!(g && g.hub && g.hubId === 'temple' && g.templeLinked && linkedWing(g.hubWing,g));
export function roomToWorld(wing, x, z,g=null){
  const a=linkedLayout(g)[wing]; return {x:x+(a?.x||0), z:z+(a?.z||0)};
}
export function worldToRoom(wing, x, z,g=null){
  const a=linkedLayout(g)[wing]; return {x:x-(a?.x||0), z:z-(a?.z||0)};
}
export const hubPoint = (g, wing, x, z) => linkedHub(g) && linkedWing(wing,g) ? roomToWorld(wing,x,z,g) : {x,z};
export const hubLocal = (g, x, z) => linkedHub(g) ? worldToRoom(g.hubWing,x,z,g) : {x,z};
export const hubHalf = (g, fallback) => linkedHub(g) ? linkedLayout(g)[g.hubWing].half : fallback;
// A room changes at the middle of its physical corridor, not at an arena edge.
// The rail/wall collision is what prevents crossing elsewhere. The z check
// also ensures an exceptional external displacement isn't a room transition.
export function linkedRoomAt(x,z,current,g=null,y=0){
  if(g?.templeStream)return linkedRoomAtPosition({x,y,z},current,linkedPassages(g));
  if(Math.abs(z-LINK_CORRIDOR.z)>LINK_CORRIDOR.half+.5) return current;
  if(current==='hall' && x>=LINK_CORRIDOR.split+.25) return 'training';
  if(current==='training' && x<=LINK_CORRIDOR.split-.25) return 'hall';
  return current;
}
