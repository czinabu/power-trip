// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Actual built-game Tavi; physical floor/ledge colliders and normal squad loop.
import fs from 'node:fs';
import {launchSimBrowser} from '../sim-browser.mjs';
import {steppedPage} from '../stepped-page.mjs';
const browser=await launchSimBrowser(),errors=[],cases=['ascent','descent','gap','flat','blocked','tiny','high','hold','combat'],out=[];
try{
 const page=await steppedPage(browser,'jedi',errors);await page.setViewportSize({width:960,height:540});
 await page.evaluate(()=>{
  const {G,player,enemies,solids}=GAME,profile=GAME.PROFILE.profileOf('jedi');profile.sides={...(profile.sides||{}),'side:ledger-child':1};
  GAME.APPRENTICE.apprenticeMet('jedi');T.need(GAME.APPRENTICE.takeApprentice('jedi'),'take Tavi failed');GAME.startSandbox();G.mode='play';G.paused=false;T.step(60);T.need(T.until(()=>GAME.APPRENTICE.apprenticeNow().ally,300),'Tavi absent');
  const a=GAME.APPRENTICE.apprenticeNow().ally;window.__tavi=a;window.__squad=GAME.squad.allies;window.__solids=solids.slice();window.__pit=GAME.shared.pit;window.__fixtures=[];
  for(let i=__squad.length-1;i>=0;i--)if(__squad[i]!==a){const m=__squad[i];m.group.parent?.remove(m.group);m.tag?.parent?.remove(m.tag);m.bar?.parent?.remove(m.bar);__squad.splice(i,1)}
  T.clear();G.spawnQueue.length=0;T.step(120);
  window.__box=(x,z,hx,hz,h,extra={})=>({x,z,hx,hz,h,box:true,...extra});
  // Real scene mesh matching the physical test collider, for the user review stills.
  let seedMesh=null;GAME.gfx.scene.traverse(o=>{if(o.isMesh&&o.material?.color&&o.geometry?.attributes?.position&&(!seedMesh||o.geometry.type==='BoxGeometry'))seedMesh=o;});
  window.__showBox=c=>{if(!seedMesh)return;const B=seedMesh.geometry.constructor,M=seedMesh.constructor,m=seedMesh.material.clone();m.color.setHex(c.live?0x813b2b:0x54687b);for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','lightMap'])m[k]=null;
    const geo=seedMesh.geometry.type==='BoxGeometry'?new B(c.hx*2,c.h-(c.y0||0),c.hz*2):(()=>{const g=seedMesh.geometry.clone(),A=g.attributes.position.constructor,sy=(c.h-(c.y0||0))/2,x=c.hx,z=c.hz;const v=[[-x,-sy,-z],[x,-sy,-z],[x,sy,-z],[-x,sy,-z],[-x,-sy,z],[x,-sy,z],[x,sy,z],[-x,sy,z]],faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]],coords=[];for(const f of faces)for(const i of [f[0],f[1],f[2],f[0],f[2],f[3]])coords.push(...v[i]);for(const k of Object.keys(g.attributes))g.deleteAttribute(k);g.setIndex(null);g.clearGroups();g.setAttribute('position',new A(new Float32Array(coords),3));g.computeVertexNormals();g.computeBoundingSphere();return g;})();const o=new M(geo,m);o.position.set(c.x,(c.h+(c.y0||0))/2,c.z);o.castShadow=o.receiveShadow=true;GAME.gfx.scene.add(o);__fixtures.push(o);};
  window.__setup=name=>{
   const a=__tavi;for(const e of T.live()){e.hp=1;e.hpFloor=0;e.champion=false;}T.clear();G.spawnQueue.length=0;T.step(100);
   for(const m of __fixtures){m.parent?.remove(m);m.geometry.dispose();m.material.dispose();}__fixtures.length=0;
   solids.splice(0,solids.length,...__solids);GAME.shared.pit=__pit;GAME.shared.doors=[];
   let start={x:0,y:0,z:-3.5},hero={x:0,y:2.3,z:2.35},blocks=[__box(0,2,3.8,2.6,2.3)];
   if(name==='descent'){start={x:0,y:2.3,z:1.6};hero={x:0,y:0,z:-4.8};}
   if(name==='flat'){blocks=[];hero={x:3.2,y:0,z:2.2};}
   if(name==='gap'){blocks=[];start={x:0,y:0,z:-3.5};hero={x:0,y:0,z:3.9};GAME.shared.pit={x:0,z:0,r:2};}
   if(name==='blocked')blocks.push(__box(0,-1.9,GAME.shared.arenaHalf,.25,2.5,{live:true}));
   if(name==='tiny')blocks=[__box(0,2,.65,.65,2.3)];
   if(name==='high'){blocks=[__box(0,2,3.8,2.6,6)];hero.y=6;}
   blocks.forEach(c=>{solids.push(c);__showBox(c)});T.need(__fixtures.length===blocks.length,'visible fixture mesh unavailable');if(name==='blocked')GAME.shared.doors=[{solid:blocks[1],open:false}];GAME.nav.buildNav();
   Object.assign(a,{ord:{kind:'follow'},mark:null,target:null,seekT:0,rush:null,padawanFlank:null,padawanShared:null,padawanFlankActive:false,catchJump:null,catchTry:0,catchLevel:null,rt:null,eng:null,fall:null,dodge:null});
   Object.assign(a.hb,{air:0,vy:0,applied:0,traverse:null,flipAt:G.gt+999});Object.assign(a.hb.S.state,{grounded:true,flip:null,atkT:0,swing:null});
   a.group.position.set(start.x,start.y,start.z);a.mv.x=a.mv.z=0;a.hp=a.maxHp;player.lockTarget=null;G.squadFocus=null;G.yaw=0;T.put(hero.x,hero.z,hero.y);player.grounded=true;
   if(name==='hold')a.ord={kind:'hold',at:a.group.position.clone()};
   if(name==='combat'){
     a.ord={kind:'hold',at:a.group.position.clone()};GAME.spawnEnemy('acolyte',a.group.position.clone().set(1.8,0,-2.9),{});const e=enemies.at(-1);e.hp=e.maxHp=3000;T.need(T.until(()=>e.state!=='spawn',300),'foe did not spawn');e.group.position.set(1.8,0,-2.9);e.mv={x:0,z:0};e.state='chase';a.group.position.set(start.x,start.y,start.z);a.mv.x=a.mv.z=0;a.ord={kind:'follow'};a.catchJump=null;a.catchTry=0;a.hb.traverse=null;a.hb.air=a.hb.vy=a.hb.applied=0;a.hb.S.state.grounded=true;a.hb.S.state.flip=null;a.target=e;a.seekT=99;window.__fight=e;
   }else window.__fight=null;
   window.__jumpFixture={name,start,hero,blocks};
  };
 });
 for(const name of cases){if(process.env.CASES&&!new RegExp(process.env.CASES).test(name))continue;
  await page.evaluate(name=>__setup(name),name);
  const result=await page.evaluate(()=>{
   const a=__tavi,{G,player}=GAME,{name,hero,blocks}=__jumpFixture;let prev=a.group.position.clone(),maxY=prev.y,minY=prev.y,active=0,launch=0,land=0,clip=0,maxStep=0,level=0,last=false,armed=0,rows=[],boot=false;
   const run=window.__stepJumpTest=(frames)=>{for(let i=0;i<frames;i++){
     T.put(hero.x,hero.z,hero.y);player.grounded=true;player.hp=100;a.hp=a.maxHp;T.step(1);
     const p=a.group.position,j=!!a.catchJump;if(j&&!last)launch++;if(!j&&last)land++;last=j;if(j)active++;
     maxY=Math.max(maxY,p.y);minY=Math.min(minY,p.y);maxStep=Math.max(maxStep,p.distanceTo(prev));prev.copy(p);
     if(Math.abs(p.y-hero.y)<.35&&Math.hypot(p.x-hero.x,p.z-hero.z)<4)level++;
     const r=.7*a.t.scale-.07;for(const c of blocks){const dx=Math.max(0,Math.abs(p.x-c.x)-c.hx),dz=Math.max(0,Math.abs(p.z-c.z)-c.hz);if(Math.hypot(dx,dz)<r&&p.y<c.h-.06&&p.y+1.8>(c.y0||-1e6))clip++;}
     armed+=a.hb.S.state.atkT>0;
     if(i%15===0)rows.push({i,x:p.x,y:p.y,z:p.z,j,air:!a.hb.S.state.grounded,vy:a.hb.S.state.vy,order:a.ord.kind,reverse:!!a.catchJump?.reverse,target:a.target===__fight});
     if(j&&!boot&&p.y>1.4){boot=true;window.__mid={x:p.x,y:p.y,z:p.z};}
   }};
   run(360);const p=a.group.position;return {name,launch,land,active,maxY,minY,clip,maxStep,level,final:[p.x,p.y,p.z],distance:Math.hypot(p.x-hero.x,p.z-hero.z),armed,damage:__fight?3000-__fight.hp:0,order:a.ord.kind,rows};
  });
  out.push(result);console.log(JSON.stringify({...result,rows:undefined}));fs.writeFileSync(process.argv[2]||'tavi-force-jump.json',JSON.stringify(out,null,2));
 }
 // Optional actual drawn before/mid/landing stills. Draw directly from the
 // game's meshes and camera; no illustration stand-in or video synthesis.
 if(process.env.CAPTURE){
  await page.evaluate(()=>{__setup('ascent');document.getElementById('overlay').style.display='none';document.body.classList.remove('in-menu');for(const id of ['banner','runsummary','hud','menu']){const n=document.getElementById(id);if(n)n.style.display='none';}});
  const shot=async label=>{await page.evaluate(()=>{const a=__tavi,p=a.group.position;__drawn(()=>{const {camera,gfx}=GAME;gfx.renderer.setSize(960,540);camera.position.set(10,6,-4);camera.lookAt(0,1.5,0.4);camera.updateMatrixWorld();gfx.renderer.render(gfx.scene,camera);});});await page.screenshot({path:`${process.env.CAPTURE}-${label}.png`});};
  await shot('start');let mid=false;for(let i=0;i<150;i++){const state=await page.evaluate(()=>{const {hero}=__jumpFixture;T.put(hero.x,hero.z,hero.y);GAME.player.grounded=true;T.step(1);return {on:!!__tavi.catchJump,y:__tavi.group.position.y};});if(!mid&&state.on&&state.y>1.7){mid=true;await shot('air');}if(mid&&!state.on){await shot('land');break;}}
 }
 console.log('browser errors:',errors);if(errors.some(e=>!e.includes('Failed to load resource: net::ERR_EMPTY_RESPONSE')))process.exitCode=1;
}finally{await browser.close()}
