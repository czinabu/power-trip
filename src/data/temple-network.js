// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Linked temple poses share absolute scene coordinates. Room metadata is separate
// from the scene key, and versioned independently so a legacy room-local pose
// or an incompatible layout is never drawn in the wrong coordinate system.
import { linkedHub, linkedWing } from './temple-link.js';

export const TEMPLE_LINK_WORLD = 'hub:temple:linked';
export const TEMPLE_LINK_VERSION = 1;
export const TEMPLE_STREAM_PAIR_WORLD='hub:temple:streamed-pair';
export const TEMPLE_STREAM_WORLD='hub:temple:streamed';
export const TEMPLE_STREAM_VERSION=2;
const isLinkedWorld=w=>w===TEMPLE_LINK_WORLD||w===TEMPLE_STREAM_WORLD||w===TEMPLE_STREAM_PAIR_WORLD;
const streamFor=w=>w===TEMPLE_STREAM_WORLD?'full':w===TEMPLE_STREAM_PAIR_WORLD?'pair':null;
const linkWorld=g=>g?.templeStream==='full'?TEMPLE_STREAM_WORLD:g?.templeStream==='pair'?TEMPLE_STREAM_PAIR_WORLD:TEMPLE_LINK_WORLD;
const linkVersion=w=>streamFor(w)?TEMPLE_STREAM_VERSION:TEMPLE_LINK_VERSION;
const roomOf = wing => 'hub:temple:' + wing;
const scopeOf = (wing,w=TEMPLE_LINK_WORLD) => w + ':v' + linkVersion(w) + ':' + wing;

export function worldFor(g){
  if (linkedHub(g)) return linkWorld(g);
  return g.zone ? 'zone:' + g.zone : g.hub ? 'hub:' + g.hubId + ':' + g.hubWing : g.sandbox ? 'sandbox' : g.training ? 'training' : g.mission ? 'mission:' + g.missionId
    : g.endless ? 'survival:' + g.arenaRot : 'campaign:' + g.levelIdx;
}
// Duels remain a room's activity (challenge list, spectators, PVP visual bolts),
// even when walking to its adjacent rooms no longer leaves the shared scene.
export const roomWorldFor = g => linkedHub(g) ? scopeOf(g.hubWing,linkWorld(g)) : worldFor(g);
export const linkedPoseRoom = g => linkedHub(g) ? { hv: linkVersion(linkWorld(g)), hw: g.hubWing } : {};

export function poseLocation(m){
  const world = typeof m.w === 'string' ? m.w : '';
  if (!isLinkedWorld(world)) return { world, room: world, roomScope: world, compatible: true };
  if (m.hv !== linkVersion(world) || typeof m.hw !== 'string' || !linkedWing(m.hw,{templeStream:streamFor(world)}) || ![m.x,m.y,m.z,m.yaw].every(Number.isFinite)){
    // A different absolute layout can't safely be translated from a room name alone.
    return { world: 'hub:temple:incompatible', room: '', roomScope: '', compatible: false };
  }
  return { world, room: roomOf(m.hw), roomScope: scopeOf(m.hw,world), compatible: true };
}

// The old non-hub rendering rule is retained; any hub/zone boundary instead
// requires the exact scene key. Linked fellow players may be one corridor away.
export function peerVisible(here, there, built, connected, playing, mode){
  const hubbed = /^(hub|zone):/.test(here) || /^(hub|zone):/.test(there);
  return !!(built && connected && playing && mode !== 'menu' && (!hubbed || here === there));
}
export const linkedFrameChanged = (before, after) => before !== after && (isLinkedWorld(before) || isLinkedWorld(after));
// Keep existing room-local floating labels/chips; across walls, use the temple
// map's room labels rather than draw a name through the next wing's wall.
export const peerTagHere = (here, roomScope, otherScope) => !isLinkedWorld(here) || roomScope === otherScope;
