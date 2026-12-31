// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* Room detail reacquisition without re-running live actor/physics publication.
   Scheduler owns occupancy/portal policy. Geometry recipes are cooperative
   generators; every next() restores the caller's world context synchronously. */
import * as THREE from 'three';
import { G,shared,solids,pillars } from '../state.js';
import { solidsChanged } from './collision.js';
import { bakeArenaSteps,joinBaked } from './ink.js';
import { propOwner,dropProps,moveProps } from './camblock.js';
import { DRESS,dressKind } from './dress.js';
import { setSurfaces } from './surface.js';
import { themeFor } from '../data/worlds.js';
import { compileFor } from '../engine/renderer.js';
import { sendSlowly,sendPictures,cardFull } from '../engine/send.js';

const jobs=new Map(), BAKE_CORNERS=12000, SENDS={send:1,finishRaw:1};   // (SENDS: the phases that give the graphics card something)
const swap=(a,b)=>{a.length=0;a.push(...b);};
function scope(owner,ctx,f){
  const old={arenaGroup:shared.arenaGroup,arenaHalf:shared.arenaHalf,arenaHalfZ:shared.arenaHalfZ,arenaLevel:shared.arenaLevel,
    spots:shared.spots,anchors:shared.anchors,hubAnim:shared.hubAnim,groundPools:shared.groundPools,wingDim:shared.wingDim,arenaVault:shared.arenaVault};
  const s=solids.slice(),p=pillars.slice();
  try{
    swap(solids,ctx.solids);swap(pillars,ctx.pillars);
    Object.assign(shared,{arenaGroup:ctx.local,arenaHalf:owner.half,arenaHalfZ:owner.half,arenaLevel:owner.level,
      spots:ctx.spots,anchors:ctx.anchors,hubAnim:ctx.anims,groundPools:ctx.pools,wingDim:ctx.dim,arenaVault:ctx.vault});
    solidsChanged();return f();
  }finally{
    ctx.solids=solids.slice();ctx.pillars=pillars.slice();ctx.spots=shared.spots;ctx.anchors=shared.anchors;ctx.anims=shared.hubAnim;
    ctx.pools=shared.groundPools;ctx.dim=shared.wingDim;ctx.vault=shared.arenaVault;
    swap(solids,s);swap(pillars,p);Object.assign(shared,old);solidsChanged();
  }
}
const bytes=g=>Object.values(g.attributes||{}).reduce((n,a)=>n+(a.array?.byteLength||0),0)+(g.index?.array?.byteLength||0);
const corners=o=>o.geometry?.index?.count||o.geometry?.attributes?.position?.count||0;
function persistent(o,root){for(let p=o;p&&p!==root;p=p.parent)if(p.userData.templePersistent)return true;return false;}
function staticMeshes(owner,group=owner.container){
  const a=[];group.traverse(o=>{if(o.isMesh&&o.userData.baked&&o.geometry&&!o.userData.keepGeo&&!persistent(o,group))a.push(o);});return a;
}
function dispose(list,root){
  const drop=new Set(list),used=new Set(),freed=new Set();let size=0;
  root?.traverse(o=>{if(o.geometry&&!drop.has(o))used.add(o.geometry);});
  for(const o of list){const g=o.geometry;if(g&&!o.userData.keepGeo&&!used.has(g)&&!freed.has(g)){size+=bytes(g);g.dispose();freed.add(g);}o.removeFromParent();}
  return {releasedBytes:size,removedMeshes:list.length,disposedGeometries:freed.size};
}
function discard(group){
  const list=[];group.traverse(o=>{if(o.geometry)list.push(o);});dispose(list,shared.templeRooms?.root||shared.arenaGroup);group.removeFromParent();
}
function withTheme(owner,fn){
  const old=DRESS.kind,T=shared.arenaLevel?themeFor(shared.arenaLevel):null;
  const theme=owner.bakeTheme||owner.theme;
  try{setSurfaces(theme);DRESS.kind=dressKind(theme.floor?.kind,owner.level.layout);return fn();}
  finally{DRESS.kind=old;setSurfaces(T);}
}
/* Put host and its trim in the same bake lot, including siblings linked by
   propOf. Preserve local transforms and hierarchy (dressing hashes positions)
   under the same translated frame and bake into a world-identity parent. */
function lotsFor(raw,root,origin){
  const children=[...raw.children],parent=children.map((_,i)=>i),idx=new Map(children.map((o,i)=>[o,i]));
  const top=o=>{while(o?.parent&&o.parent!==raw)o=o.parent;return idx.get(o);};
  const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
  for(let i=0;i<children.length;i++)children[i].traverse(o=>{const j=top(o.userData.propOf);if(j!=null)parent[find(j)]=find(i);});
  const components=new Map();children.forEach((o,i)=>{const k=find(i);if(!components.has(k))components.set(k,[]);components.get(k).push(o);});
  const lots=[];let local=null,n=0;
  for(const group of components.values()){
    let cost=0;for(const o of group)o.traverse(q=>{cost+=corners(q);});
    if(!local||n+cost>BAKE_CORNERS&&n>0){
      const lot=new THREE.Group();local=new THREE.Group();local.position.copy(origin);lot.add(local);root.add(lot);lots.push(lot);n=0;
    }
    for(const o of group)local.add(o);n+=cost;
  }
  return lots;
}
/* All of a room goes to the graphics card before its gate opens: its programs are asked for, then its shapes sent a few
   at a time and its signs one by one. Left to the room's first sight, that was 20 to 30 MB in one frame. */
function* toCard(roots){
  for(const o of roots){compileFor(o,false);yield;}
  for(const o of roots){yield* sendSlowly(o);yield* sendPictures(o);}
}
export const ready=owner=>!owner.detailReleased&&!jobs.has(owner);
export function acquire(owner,makeRaw=owner.makeRaw){
  if(jobs.has(owner)||!owner.detailReleased)return false;
  if(typeof makeRaw!=='function')throw Error('Room detail recipe required');
  const local=new THREE.Group(),stage=new THREE.Group();
  stage.name='Rebuilt static room detail';stage.userData.noBake=true;
  const ctx={local,solids:[],pillars:[],spots:[],anchors:null,anims:[],pools:null,dim:null,vault:false};
  jobs.set(owner,{ctx,stage,makeRaw,cold:!!owner.initialBuild,phase:'recipe',timings:[],bakedMeshes:0});
  return true;
}
export function cancel(owner){
  const j=jobs.get(owner);if(!j)return false;
  jobs.delete(owner);dropProps(owner);discard(j.ctx.local);discard(j.stage);if(j.cold)owner.cancelCold?.(j.ctx);return true;
}
export function release(owner){
  const S=shared.templeRooms;
  if(!S||S.rooms[S.active]===owner||S.rooms[G.hubWing]===owner||owner.detailReleased||jobs.has(owner))return false;
  const out=dispose(staticMeshes(owner),S.root);dropProps(owner);
  owner.detail?.removeFromParent();owner.detail=null;owner.detailReleased=true;
  return out;
}
function one(owner,j){
  if(j.phase==='recipe'){
    const r=scope(owner,j.ctx,()=>{if(!j.it)j.it=j.makeRaw(j.ctx);return j.it.next();});
    if(r.done)j.phase=j.cold?'finishRaw':'partition';
  }else if(j.phase==='finishRaw'){
    const done=scope(owner,j.ctx,()=>{
      if(owner.finishRawSteps){if(!j.finishIt)j.finishIt=owner.finishRawSteps(j.ctx);return j.finishIt.next().done;}
      owner.finishRaw?.(j.ctx);return true;
    });
    if(done)j.phase='partition';
  }else if(j.phase==='partition'){
    // The recipe's collision/animation lists are scratch only, never published.
    j.lots=lotsFor(j.ctx.local,j.stage,owner.local.position);
    if(!j.cold){j.ctx.anchors=j.ctx.anims=j.ctx.spots=j.ctx.pools=null;j.ctx.solids=j.ctx.pillars=[];}
    j.phase='bake';
  }else if(j.phase==='bake'){
    if(j.bakeIt||j.lots.length){
      if(!j.bakeIt)j.bakeIt=bakeArenaSteps(j.lots.shift(),(owner.bakeTheme||owner.theme).ink??.045,false,!!(owner.bakeTheme||owner.theme).surf);
      propOwner(owner);
      try{
        const r=j.bakeIt.next();if(r.value==='mesh')j.stagedPropsChanged=true;
        if(r.done){j.bakedMeshes+=r.value.meshes;j.bakeIt=null;}
        else j.atom=r.value;
      }finally{propOwner(null);}
    }else j.phase='trim';
  }else if(j.phase==='trim'){
    // Non-baked duplicates (signs, live rings, bulbs, NPCs, floor) remain
    // resident in the real room; discard only the reconstructed scratch copies.
    if(j.cold){
      // Restore all surviving non-baked scene roots into a stable room-local
      // frame. Their animation base coordinates remain authored/local.
      j.ctx.local.position.copy(owner.local.position);j.ctx.local.updateMatrixWorld(true);
      j.stage.updateMatrixWorld(true);
      for(const lot of j.stage.children)for(const o of [...lot.children])if(!o.userData.baked)j.ctx.local.attach(o);
    }else{
      const stale=[];j.stage.traverse(o=>{if(o.geometry&&!o.userData.baked)stale.push(o);});
      dispose(stale,shared.templeRooms?.root||shared.arenaGroup);
    }
    j.joins=joinBaked(j.stage);j.phase='join';
  }else if(j.phase==='join'){
    if(j.joins.length)j.joins.shift()();else{
      j.bounds=[];j.stage.traverse(o=>{if(o.isMesh&&!o.geometry.boundingSphere)j.bounds.push(o.geometry);});j.phase='bounds';
    }
  }else if(j.phase==='bounds'){
    if(j.bounds.length)j.bounds.pop().computeBoundingSphere();else{j.send=toCard(j.cold?[j.stage,j.ctx.local]:[j.stage]);j.phase='send';}
  }else if(j.phase==='send'){
    if(j.send.next().done)j.phase='publish';
  }else if(j.phase==='publish'){
    if(!staticMeshes(owner,j.stage).length)throw Error('No static geometry rebuilt');
    if(j.cold){
      // All static assets are ready before the caller atomically publishes
      // numeric physics/actor records. Callback is responsible for those.
      owner.publishCold?.(j.ctx);
      owner.local.updateMatrixWorld(true);
      for(const o of [...j.ctx.local.children])owner.local.attach(o);
      owner.initialBuild=false;
    }
    owner.container.add(j.stage);owner.detail=j.stage;owner.detailReleased=false;moveProps(owner,new THREE.Matrix4());
    owner.detailTiming={steps:j.timings,meshes:j.bakedMeshes};jobs.delete(owner);
  }
}
export function step(owner,deadline=performance.now()+3){
  const j=jobs.get(owner);if(!j)return ready(owner);
  const next=()=>{
    const phase=j.phase,start=performance.now();j.atom=null;one(owner,j);
    j.timings.push({phase,atom:j.atom,at:start,ms:performance.now()-start});
  };
  try{
    do{
      // One contiguous bake slice shares a theme lookup. The theme is
      // always restored before returning to the live game; rebuilding its
      // color map thousands of times per room only creates GC pressure.
      if(j.phase==='bake')withTheme(owner,()=>{
        do{next();}while(jobs.has(owner)&&j.phase==='bake'&&performance.now()<deadline);
      });
      else next();
    }while(jobs.has(owner)&&performance.now()<deadline&&!(SENDS[j.phase]&&cardFull()));
  }catch(e){cancel(owner);throw e;}
  // Camera props registered while the detached bake yields must never block
  // the live player. Hide them once per scheduler slice, not per mesh.
  if(j.stagedPropsChanged&&jobs.has(owner)){moveProps(owner,null);j.stagedPropsChanged=false;}
  return ready(owner);
}
export const streamPhase=owner=>jobs.get(owner)?.phase||(ready(owner)?'ready':'released');
export const streamStats=owner=>{const j=jobs.get(owner);return j?{phase:j.phase,steps:j.timings.slice()}:{phase:ready(owner)?'ready':'released',...owner.detailTiming};};

// Called before an entire hub is torn down, including detached in-flight geometry.
export function cancelRoomStreams(rooms){for(const owner of Object.values(rooms?.rooms||{}))cancel(owner);}
