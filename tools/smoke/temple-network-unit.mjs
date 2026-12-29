// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Pure contract for the actual pose encoding/decoding, room-bound activities,
// and room-local save anchor. No synthetic network claim: actual peers are
// exercised separately once the game build is available.
import assert from 'node:assert/strict';
import { LINK, roomToWorld, worldToRoom, hubPoint, hubLocal, hubHalf } from '../../src/data/temple-link.js';
import { worldFor, roomWorldFor, linkedPoseRoom, poseLocation, TEMPLE_LINK_WORLD, TEMPLE_LINK_VERSION, peerVisible, linkedFrameChanged, peerTagHere } from '../../src/data/temple-network.js';
import { captureHubSpot, normalizeHubSpot } from '../../src/game/hub-save.js';
let n=0;
const eq=(a,b)=>{ assert.deepEqual(a,b); n++; };
const hub=(wing, linked=true, hubId='temple')=>({hub:true,hubId,hubWing:wing,templeLinked:linked,mode:'play',yaw:1.2,pitch:0.18});
const message=(g, pos)=>JSON.parse(JSON.stringify({w:worldFor(g),...linkedPoseRoom(g),x:pos.x,y:pos.y,z:pos.z,yaw:g.yaw}));
for(const wing of Object.keys(LINK)){
  const g=hub(wing), world=roomToWorld(wing,3,-7), p={...world,y:0.2};
  eq(worldFor(g),TEMPLE_LINK_WORLD); eq(linkedPoseRoom(g),{hv:TEMPLE_LINK_VERSION,hw:wing});
  const m=message(g,p), loc=poseLocation(m);
  eq(loc.compatible,true); eq(loc.world,TEMPLE_LINK_WORLD); eq(loc.room,'hub:temple:'+wing); eq(loc.roomScope,roomWorldFor(g));
  eq(worldToRoom(wing,m.x,m.z),{x:3,z:-7}); eq(hubPoint(g,wing,3,-7),world); eq(hubLocal(g,world.x,world.z),{x:3,z:-7}); eq(hubHalf(g,172),LINK[wing].half);
  // The map's authored door edge and safe inner waypoint remain room-relative.
  const edge=hubPoint(g,wing,LINK[wing].half,0), inner=hubPoint(g,wing,LINK[wing].half-3,0); eq(edge.x-inner.x,3);
  const save=captureHubSpot(g,p,0.9); eq(save,{v:1,hubId:'temple',wing,x:3,y:0.2,z:-7,yaw:1.2,pitch:0.18,face:0.9});
  eq(normalizeHubSpot(JSON.parse(JSON.stringify(save))),save); eq(roomToWorld(save.wing,save.x,save.z),world);
  // Invalid/outside and mixed-version data must fall back, never appear in another room.
  eq(normalizeHubSpot({...save,x:LINK[wing].half+0.5}),null); eq(normalizeHubSpot({...save,wing:'ship'}),null); eq(normalizeHubSpot({...save,v:2}),null);
  eq(normalizeHubSpot({...save,yaw:NaN}),null); eq(normalizeHubSpot({...save,x:'3'}),null); eq(normalizeHubSpot({...save,pitch:Infinity}),null);
  eq(poseLocation({...m,hv:2}).compatible,false); eq(poseLocation({...m,hw:'ship'}).compatible,false); eq(poseLocation({...m,x:NaN}).compatible,false); eq(poseLocation({...m,hw:undefined}).compatible,false); eq(poseLocation({...m,hw:[wing]}).compatible,false); eq(normalizeHubSpot({...save,wing:[wing]}),null);
  const old=hub(wing,false); eq(worldFor(old),'hub:temple:'+wing);eq(linkedPoseRoom(old),{}); eq(captureHubSpot(old,p,0.9),null);eq(poseLocation(message(old,{x:3,y:0,z:-7})).room,'hub:temple:'+wing);
  eq(poseLocation(message(old,{x:3,y:0,z:-7})).world===worldFor(g),false); // mixed coordinate systems stay isolated
}
// Linked rooms share scene identity but not duel/spectator/challenge scope.
eq(worldFor(hub('hall')),worldFor(hub('training')));eq(roomWorldFor(hub('hall'))===roomWorldFor(hub('training')),false);
eq(peerVisible(worldFor(hub('hall')),worldFor(hub('training')),true,true,true,'play'),true);
eq(peerVisible(worldFor(hub('hall')),worldFor(hub('training',false)),true,true,true,'play'),false);
eq(peerVisible('campaign:0',worldFor(hub('training')),true,true,true,'play'),false);
eq(peerVisible(worldFor(hub('hall')),'hub:temple:incompatible',true,true,true,'play'),false);
eq(peerVisible(worldFor(hub('hall')),worldFor(hub('training')),true,true,true,'menu'),false);
eq(peerVisible(worldFor(hub('hall')),worldFor(hub('training')),true,false,true,'play'),false);
eq(peerVisible('campaign:0','campaign:1',true,true,true,'play'),true); // unchanged past campaign display behavior
eq(linkedFrameChanged(worldFor(hub('hall')),worldFor(hub('training'))),false);
eq(linkedFrameChanged(worldFor(hub('hall')),worldFor(hub('training',false))),true);
eq(linkedFrameChanged('campaign:0','campaign:1'),false);
eq(peerTagHere(worldFor(hub('hall')),roomWorldFor(hub('hall')),roomWorldFor(hub('training'))),false);
eq(peerTagHere(worldFor(hub('hall')),roomWorldFor(hub('hall')),roomWorldFor(hub('hall'))),true);
eq(captureHubSpot(hub('hall'),{x:-59,y:0,z:0},0),null); // corridor: persisted anchor intentionally absent
for(const g of [hub('ship'),hub('landing'),hub('training',true,'covert'),hub('training',true,'kamino'),{zone:'tython'},{sandbox:true},{training:true},{mission:true,missionId:'example'},{endless:true,arenaRot:2},{levelIdx:3}]){
  // For the current linked subset, other worlds/rooms retain their exact legacy keys
  // and never emit optional linked metadata or an anchor. Later linked wings are tested above.
  if(g.hub && g.hubId==='temple' && LINK[g.hubWing]) continue;
  const expected=g.zone?'zone:'+g.zone:g.hub?'hub:'+g.hubId+':'+g.hubWing:g.sandbox?'sandbox':g.training?'training':g.mission?'mission:'+g.missionId:g.endless?'survival:'+g.arenaRot:'campaign:'+g.levelIdx;
  eq(hubPoint(g,'hall',3,4),{x:3,z:4}); eq(hubLocal(g,3,4),{x:3,z:4}); eq(hubHalf(g,55),55); eq(worldFor(g),expected);eq(roomWorldFor(g),expected);eq(linkedPoseRoom(g),{});eq(captureHubSpot(g,{x:0,y:0,z:0},0),null);
  eq(poseLocation({w:expected}).world,expected);
}
eq(normalizeHubSpot(undefined),null);eq(normalizeHubSpot({}),null);eq(normalizeHubSpot({v:1,hubId:'covert',wing:'training'}),null);
console.log('Temple network and room-save contract:',n,'checks passed');
// Full complex uses its own explicit coordinate protocol. Old pair clients
// and the experimental pair-only stream stay isolated, never false-positioned.
{
 const {TEMPLE_LAYOUT}=await import('../../src/data/temple-layout.js');
 const {TEMPLE_STREAM_WORLD,TEMPLE_STREAM_PAIR_WORLD,TEMPLE_STREAM_VERSION}=await import('../../src/data/temple-network.js');
 const pair={...hub('hall'),templeStream:'pair'};
 for(const wing of Object.keys(TEMPLE_LAYOUT)){
   const g={...hub(wing),templeStream:'full'},r=TEMPLE_LAYOUT[wing],p={x:r.x+2,y:.2,z:r.z-4};
   eq(worldFor(g),TEMPLE_STREAM_WORLD);eq(linkedPoseRoom(g),{hv:TEMPLE_STREAM_VERSION,hw:wing});
   const m=message(g,p);eq(poseLocation(m).compatible,true);eq(poseLocation(m).room,'hub:temple:'+wing);eq(poseLocation(m).roomScope,roomWorldFor(g));
   eq(hubLocal(g,p.x,p.z),{x:2,z:-4});eq(hubPoint(g,wing,2,-4),{x:p.x,z:p.z});
   eq(hubHalf(g,1),r.half);
   const save=captureHubSpot(g,p,.9);eq(save.wing,wing);eq(normalizeHubSpot(save),save);eq(save.x,2);eq(save.z,-4);
   eq(poseLocation({...m,hv:1}).compatible,false);
   eq(peerVisible(worldFor(g),worldFor(pair),true,true,true,'play'),false);
   eq(peerVisible(worldFor(g),worldFor(hub('hall')),true,true,true,'play'),false);
   eq(linkedFrameChanged(worldFor(g),worldFor(pair)),true);
 }
 eq(worldFor(pair),TEMPLE_STREAM_PAIR_WORLD);eq(poseLocation({...message(pair,{x:-116,y:0,z:0}),hw:'forge'}).compatible,false);
}
console.log('Expanded seven-wing network/save contract:',n,'total checks passed');
