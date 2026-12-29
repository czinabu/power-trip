// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Experimental room-scoped construction/ownership. Not a streaming switch:
// builders must yield bounded work before automatic unload/rebuild is safe.
import * as THREE from 'three';
import { shared, solids, pillars, G } from '../state.js';
import { solidsChanged } from './collision.js';
import { matterOf } from './matter.js';
import { propOwner, dropProps } from './camblock.js';

function swapList(list,next){list.length=0;list.push(...next);}
export function withRoomBuild(room,run){
 const saved={group:shared.arenaGroup,half:shared.arenaHalf,halfZ:shared.arenaHalfZ,level:shared.arenaLevel,spots:shared.spots,anchors:shared.anchors,anims:shared.hubAnim,pools:shared.groundPools};
 const beforeSolids=solids.slice(), beforePillars=pillars.slice();
 try{
   swapList(solids,[]);swapList(pillars,[]);
   Object.assign(shared,{arenaGroup:room.local,arenaHalf:room.half,arenaHalfZ:room.half,arenaLevel:room.level,spots:[],anchors:null,hubAnim:[],groundPools:null});
   solidsChanged();run();
   return {solids:solids.slice(),pillars:pillars.slice(),spots:shared.spots.slice(),anims:shared.hubAnim||[]};
 }finally{
   swapList(solids,beforeSolids);swapList(pillars,beforePillars);
   Object.assign(shared,{arenaGroup:saved.group,arenaHalf:saved.half,arenaHalfZ:saved.halfZ,arenaLevel:saved.level,spots:saved.spots,anchors:saved.anchors,hubAnim:saved.anims,groundPools:saved.pools});
   solidsChanged();
 }
}
export function installRoomRecords(owner,records,origin){
 for(const list of [records.solids,records.pillars,records.spots])for(const v of list){v.x+=origin.x;v.z+=origin.z;}
 solids.push(...records.solids);pillars.push(...records.pillars);shared.spots.push(...records.spots);solidsChanged();
 owner.records=records;owner.anims=records.anims;owner.solidCount=records.solids.length;
}
function insideRoom(mesh,room){for(let o=mesh;o;o=o.parent)if(o===room.local||o===room.container)return true;return false;}
export function detachRoomAutoSources(rooms){
 // Called after matter naming, before buildNav and bakeArena; no live
 // collider identities are changed. Static generated objects retain only
 // immutable physics values and resolved acoustics, not the source mesh.
 let detached=0;
 for(let i=0;i<solids.length;i++){
   const c=solids[i];
   if(!c.auto||c.live||!c.mesh)continue;
   const owner=Object.values(rooms).find(r=>insideRoom(c.mesh,r));
   if(!owner)continue;
   // Auto-generated records contain only primitive shape fields; fail safe
   // if future builders attach mutable state to a collider.
   if(Object.values(c).some(v=>v!==null&&typeof v==='object'))continue;
   const frozen=Object.freeze({...c,matter:matterOf(c)});
   solids[i]=frozen;
   const a=shared.autoSolids.indexOf(c);if(a>=0)shared.autoSolids[a]=frozen;
   owner.records.solids.push(frozen);owner.solidCount++;detached++;
 }
 solidsChanged();return detached;
}
export function bakeForRoom(room,fn){
 propOwner(room);try{return fn();}finally{propOwner(null);}
}
function bytes(g){let n=0;for(const a of Object.values(g.attributes||{}))n+=a.array?.byteLength||0;return n+(g.index?.array?.byteLength||0);}
export function ownerStats(room){
 let staticBytes=0,staticMeshes=0;room.container.traverse(o=>{if(o.isMesh&&o.userData.baked&&o.geometry&&!o.userData.keepGeo){staticBytes+=bytes(o.geometry);staticMeshes++;}});
 return {staticBytes,staticMeshes,solids:room.records.solids.length,auto:room.records.solids.filter(c=>c.auto).length,autoSources:room.records.solids.filter(c=>c.auto&&c.mesh).length,anims:room.anims.length,detailReleased:!!room.detailReleased};
}
// Diagnostic-only destructive disposal on an inactive, unoccupied room.
// There is intentionally no live scheduler hook yet. The low-detail shell
// is not a substitute for the actual scenery; never enter this room after
// release in this proof. Production needs a bounded acquire adapter first.
export function releaseInactiveStaticProof(wing){
 const S=shared.templeRooms,R=S?.rooms[wing];
 if(!R||S.active===wing||G.hubWing===wing||R.detailReleased)throw Error('Inactive unreleased room required');
 const shell=new THREE.Group();shell.name='Lifecycle proof shell '+wing;shell.userData.noBake=true;shell.userData.passThrough=true;
 const mat=new THREE.MeshStandardMaterial({color:R.theme.pal.wall??0xa89f8c,roughness:.91});
 for(const c of R.records.solids.filter(s=>s.templeWall&&s.box)){
   const y0=c.y0||0,height=c.h-y0;if(height<=0)continue;
   const m=new THREE.Mesh(new THREE.BoxGeometry(c.hx*2,height,c.hz*2),mat);m.position.set(c.x,y0+height/2,c.z);shell.add(m);
 }
 const items=[];R.container.traverse(o=>{if(o.isMesh&&o.userData.baked&&o.geometry&&!o.userData.keepGeo)items.push(o);});
 // Room bake outputs are unique geometry, but check the whole scene to
 // avoid freeing any shared mesh data still in use by another owner.
 const dropSet=new Set(items),other=new Set();S.root.traverse(o=>{if(o.geometry&&!dropSet.has(o))other.add(o.geometry);});
 const freed=new Set();let releasedBytes=0;
 for(const o of items){
   const g=o.geometry;
   if(!other.has(g)&&!freed.has(g)){releasedBytes+=bytes(g);freed.add(g);g.dispose();}
   o.removeFromParent();
 }
 dropProps(R);R.container.add(shell);R.detailReleased=true;
 return {releasedBytes,removedMeshes:items.length,disposedGeometries:freed.size,shellMeshes:shell.children.length,stats:ownerStats(R)};
}
