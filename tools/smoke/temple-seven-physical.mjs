// Independent actual player-entry, real-clock, physical input smoke. No pose
// teleport, scene replacement, fake room activation, or synthetic frame clock.
import {chromium} from 'playwright';
import {TEMPLE_LAYOUT,TEMPLE_PASSAGES} from '../../src/data/temple-layout.js';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
const html=resolve(process.env.REVIEW_HTML||'dist/index.html'), mode=process.env.TEMPLE_CASE||'all', output=process.env.TEMPLE_RESULT||'temple-seven-physical.json';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const page=await browser.newPage({viewport:{width:960,height:540}}), errors=[], result={mode,html,checks:[],segments:[],rooms:[],errors};
const save=()=>writeFileSync(output,JSON.stringify(result,null,2));
function check(ok,msg,data){result.checks.push({ok:!!ok,msg,data});console.log((ok?'OK: ':'FAIL: ')+msg+(data===undefined?'':' '+JSON.stringify(data)));save();return !!ok;}
function req(ok,msg,data){if(!check(ok,msg,data))throw Error(msg);}
page.on('pageerror',e=>errors.push('page:'+e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await page.addInitScript(()=>{
 for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_hubwelcome_temple:'1',sw_trained_jedi:'1',sw_musvol:'0',sw_readcard:'1'}))localStorage.setItem(k,v);
 Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('isolated QA','NotSupportedError'));
 // Preserve real performance.now(), RAF, physics clock and scheduler budgets.
 const t=setInterval(()=>{const g=window.GAME?.gfx;if(!g?.composer)return;clearInterval(t);g.composer.render=()=>{};g.renderer.render=()=>{};},25);
 window.__qaFrames=[];window.__qaTarget=null;
 let last=null;
 const tick=t=>{if(window.GAME?.G&&window.__qaTrack){const {G,player,shared}=GAME,p=player.group.position;
   const dest=window.__qaTarget;if(dest){const d=Math.hypot(dest.x-p.x,dest.z-p.z);if(d<dest.near)dest.reached=true;else if(!dest.reached)G.yaw=Math.atan2(dest.x-p.x,dest.z-p.z);}
   window.__qaFrames.push({t,dt:last==null?0:t-last,wing:G.hubWing,p:p.toArray(),move:player.moveVel.toArray(),paused:!!G.paused,skill:!!G.skillSelect,mode:G.mode,hub:!!G.hub,xp:G.xp,hp:player.hp,root:shared.arenaGroup===window.__qaRoot,level:shared.arenaLevel===window.__qaLevel});
   last=t;
 }else last=null;requestAnimationFrame(tick);};requestAnimationFrame(tick);
});
const wait=async(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(()=>true,()=>false);
const nap=ms=>page.waitForTimeout(ms);
const pose=()=>page.evaluate(()=>{const {G,player,shared}=GAME,p=player.group.position;return {wing:G.hubWing,hub:G.hub,linked:!!G.templeLinked,mode:G.mode,paused:!!G.paused,skill:!!G.skillSelect,p:p.toArray(),yaw:G.yaw,pitch:G.pitch,hp:player.hp,force:player.force,stam:player.stam,xp:G.xp,stance:G.stance,loadout:G.loadout,quest:GAME.hub.welcome.state.rows,arena:shared.arenaGroup?.uuid,root:shared.arenaGroup===window.__qaRoot,level:shared.arenaLevel===window.__qaLevel,prompt:document.getElementById('hubp')?.classList.contains('on')?document.getElementById('hubp').textContent:'',foes:GAME.enemies.filter(e=>!e.dead).length,tavi:GAME.APPRENTICE?.apprenticeNow()?.fig?.position?.toArray()||null,home:GAME.hub.home().map(o=>({name:o.P?.id||o.P?.name,at:o.P?.at,uuid:o.F?.g?.uuid}))};});
const stats=()=>page.evaluate(()=>{
 const {G,shared,gfx}=GAME,S=shared.templeRooms,rooms={};const sig=c=>[c.x,c.z,c.r,c.h,c.y0,c.hx,c.hz,c.a,c.b,!!c.box,!!c.auto,!!c.climbable,!!c.templeWall,!!c.live,!!c.templeGate];
 for(const [k,r] of Object.entries(S?.rooms||{})){const seen=new Set(),roots=r.container||r.local||r.root, row=rooms[k]={uuid:roots?.uuid,meshes:0,staticMeshes:0,bytes:0,staticBytes:0,triangles:0,solids:r.records?.solids?.map(sig)||[],staticVertices:0,staticIndices:0,anims:r.anims?.length||0,detailReleased:!!r.detailReleased,resident:r.resident??null,ready:r.ready??null};roots?.traverse(o=>{if(!o.isMesh||!o.geometry)return;row.meshes++;const g=o.geometry,b=Object.values(g.attributes||{}).reduce((n,a)=>n+(a.array?.byteLength||0),g.index?.array?.byteLength||0);if(!seen.has(g.uuid)){seen.add(g.uuid);row.bytes+=b;row.triangles+=(g.index?.count||g.attributes?.position?.count||0)/3;}if(o.userData?.baked&&!o.userData.keepGeo){row.staticMeshes++;row.staticBytes+=b;row.staticVertices+=g.attributes?.position?.count||0;row.staticIndices+=g.index?.count||g.attributes?.position?.count||0;}});}
 const seen=new Set();let bytes=0,meshes=0,triangles=0;shared.arenaGroup?.traverse(o=>{if(!o.isMesh||!o.geometry)return;meshes++;const g=o.geometry;if(seen.has(g.uuid))return;seen.add(g.uuid);bytes+=Object.values(g.attributes||{}).reduce((n,a)=>n+(a.array?.byteLength||0),g.index?.array?.byteLength||0);triangles+=(g.index?.count||g.attributes?.position?.count||0)/3;});
 return {wing:G.hubWing,active:S?.active,rooms,detail:window.TEMPLE_OWNER_PROOF?.stats?.()??GAME.hub.residency?.()??S?.session?.stats?.()??null,streamInfo:S?.streamInfo??null,solids:GAME.solids.map(sig),globalCount:GAME.solids.length,identitySame:window.__qaSolidRef?GAME.solids.every((c,i)=>c===window.__qaSolidRef[i]):null,meshBytes:bytes,meshes,triangles,memory:{...gfx.renderer.info.memory},root:shared.arenaGroup?.uuid};
});
const compact=s=>({wing:s.wing,active:s.active,globalCount:s.globalCount,geometryBytes:s.meshBytes,meshes:s.meshes,triangles:s.triangles,renderer:s.memory,detail:s.detail?.stream??s.detail,streamFailures:s.streamInfo?.failures,rooms:Object.fromEntries(Object.entries(s.rooms).map(([k,r])=>[k,{bytes:r.bytes,staticBytes:r.staticBytes,staticMeshes:r.staticMeshes,meshes:r.meshes,solids:r.solids.length,anims:r.anims,detailReleased:r.detailReleased,resident:r.resident,ready:r.ready}]))});
function frameMetrics(rows){let maxStep=0,pauses=0,rootChanges=0,levelChanges=0,stillMs=0,maxStillMs=0,unexpected=[],trans=[];for(let i=0;i<rows.length;i++){const b=rows[i],a=rows[i-1];if(b.paused||b.skill)pauses++;if(!b.root)rootChanges++;if(!b.level)levelChanges++;if(a){const ds=Math.hypot(...b.p.map((v,j)=>v-a.p[j]));maxStep=Math.max(maxStep,ds);stillMs=ds<.015?stillMs+b.dt:0;maxStillMs=Math.max(maxStillMs,stillMs);if(b.wing!==a.wing)trans.push({from:a.wing,to:b.wing,before:a.p,after:b.p,dt:b.dt,moveBefore:a.move,moveAfter:b.move});if(a.xp!==b.xp)unexpected.push([a.xp,b.xp]);}}
 const d=rows.map(x=>x.dt).filter(n=>n>0).sort((a,b)=>a-b),at=q=>d[Math.min(d.length-1,Math.floor(q*d.length))]||0;return {frames:rows.length,medianMs:at(.5),p95Ms:at(.95),p99Ms:at(.99),maxFrameMs:d.at(-1)||0,over50:d.filter(v=>v>50).length,over100:d.filter(v=>v>100).length,maxStep,maxStillMs,pauses,rootChanges,levelChanges,unexpectedXp:unexpected,transitions:trans};}
async function walk(x,z,tag,{near=1.25,timeout=30000}={}){
 const before=await pose();await page.evaluate(({x,z,near})=>{window.__qaFrames=[];window.__qaTarget={x,z,near,reached:false,root:GAME.shared.arenaGroup,hub:GAME.G.hub};window.__qaTrack=true;GAME.G.yaw=Math.atan2(x-GAME.player.group.position.x,z-GAME.player.group.position.z);}, {x,z,near});
 await page.keyboard.down('w');let reached=false;try{reached=await wait(()=>window.__qaTarget.reached||GAME.shared.arenaGroup!==window.__qaTarget.root||GAME.G.hub!==window.__qaTarget.hub,null,timeout);}finally{await page.keyboard.up('w');}
 const rows=await page.evaluate(()=>{window.__qaTrack=false;window.__qaTarget=null;return window.__qaFrames;});const end=await pose();const m=frameMetrics(rows),record={tag,target:[x,z],before,end,reached,...m};result.segments.push(record);save();return record;
}
async function navTo(x,z,tag,near=1.25){
 const p=await pose(), route=await page.evaluate(([x,z])=>{const p=GAME.player.group.position;return GAME.navRoute(p.x,p.z,x,z,0,90000);},[x,z]);
 req(route?.length,tag+' real nav route available',{start:p.p,target:[x,z],route});
 for(let i=0;i<route.length;i++){const [a,b]=route[i],s=await pose();if(Math.hypot(a-s.p[0],b-s.p[2])<near)continue;const r=await walk(a,b,tag+':'+i,{near});req(r.reached&&r.end.hub&&!r.pauses&&!r.rootChanges&&!r.levelChanges&&!r.transitions.length&&r.maxStep<1.6,tag+' approaches physically without room shift',{target:[a,b],end:r.end.p,frames:r.frames,medianMs:r.medianMs,p95Ms:r.p95Ms,p99Ms:r.p99Ms,maxFrameMs:r.maxFrameMs,over50:r.over50,over100:r.over100,maxStep:r.maxStep,maxStillMs:r.maxStillMs,pauses:r.pauses,rootChanges:r.rootChanges,transitions:r.transitions});}
 return pose();
}
const axisPt=(pass,a)=>pass.axis==='x'?[a,pass.along]:[pass.along,a];
async function traverse(from,to){
 const pass=TEMPLE_PASSAGES.find(p=>p.a===from&&p.b===to||p.a===to&&p.b===from);req(!!pass,'authored connection '+from+'→'+to);
 const dir=pass.a===from?1:-1,entry=axisPt(pass,(dir===1?pass.lo:pass.hi)-dir*8),exit=axisPt(pass,(dir===1?pass.hi:pass.lo)+dir*8);
 req((await pose()).wing===from,'starts in '+from);
 await navTo(...entry,from+'→'+to+' approach');
 const r=await walk(...exit,from+'→'+to+' corridor',{near:1.2,timeout:40000});
 req(r.reached&&r.end.wing===to&&r.transitions.length===1&&r.transitions[0].from===from&&r.transitions[0].to===to&&r.maxStep<1.6&&!r.pauses&&!r.rootChanges&&!r.levelChanges&&!r.unexpectedXp.length,'actual full corridor '+from+'→'+to,{end:r.end.p,transition:r.transitions,maxStep:r.maxStep,maxStillMs:r.maxStillMs,frames:r.frames,medianMs:r.medianMs,p95Ms:r.p95Ms,p99Ms:r.p99Ms,maxFrameMs:r.maxFrameMs,over100:r.over100});
 req(r.before.xp===r.end.xp&&r.before.stance===r.end.stance&&JSON.stringify(r.before.loadout)===JSON.stringify(r.end.loadout)&&JSON.stringify(r.before.quest)===JSON.stringify(r.end.quest)&&r.end.foes===0&&r.end.hp+0.1>=r.before.hp,'equipment, XP, quest and health maintained '+from+'→'+to);
 const q=await stats();result.rooms.push({tag:from+'→'+to,...q});save();console.log('room resource snapshot',JSON.stringify(compact(q)));
 return r;
}
async function station(wing,id,{keepOpen=false}={}){
 const w=await pose();req(w.wing===wing,'station room '+wing);const s=await page.evaluate(([wing,id])=>{const s=GAME.hub.wings[wing].stations.find(s=>s.id===id);if(!s)return null; const p=GAME.hub.point(wing,s.x,s.z);return {name:s.name,act:s.act,x:p.x,z:p.z,r:s.r||3.2};},[wing,id]);req(!!s,'station descriptor '+wing+':'+id);
 const candidates=await page.evaluate(s=>{const p=GAME.player.group.position;return [Math.min(s.r-.65,2.5),Math.max(1.15,s.r*.55),Math.max(1.15,s.r*.70)].flatMap(r=>Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return {x:s.x+Math.sin(a)*r,z:s.z+Math.cos(a)*r};})).filter(q=>GAME.navClearance(q.x,q.z)>.75).map(q=>({...q,route:GAME.navRoute(p.x,p.z,q.x,q.z,0,90000)})).filter(q=>q.route?.length).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));},s);
 req(candidates.length>0,'standable approach '+s.name);
 let found=false;for(const q of candidates.slice(0,3)){await navTo(q.x,q.z,s.name+' approach',.6);await page.evaluate(s=>{const p=GAME.player.group.position;GAME.G.yaw=Math.atan2(s.x-p.x,s.z-p.z);},s);await nap(400);if((await pose()).prompt?.includes(s.name)){found=true;break;}}
 req(found,'actual F prompt '+s.name);await page.keyboard.down('f');await nap(250);await page.keyboard.up('f');const panel=s.act==='codex'?'codex':'hubpanel', close=s.act==='codex'?'#cxclose':'#hubpanel .hb-x';req(await wait(id=>document.getElementById(id)?.classList.contains('open'),panel,5000),'actual F panel '+s.name,await pose());if(!keepOpen){await page.locator(close).click();req(await wait(id=>!document.getElementById(id).classList.contains('open')&&!GAME.G.skillSelect&&!GAME.G.paused,panel,6000),'closes '+s.name);}
}
function circuit(){const used=new Set(),stack=['hall'],out=[];while(stack.length){const v=stack.at(-1),p=TEMPLE_PASSAGES.find(p=>(p.a===v||p.b===v)&&!used.has(v+':'+(p.a===v?p.b:p.a)));if(!p){out.push(stack.pop());continue;}const n=p.a===v?p.b:p.a;used.add(v+':'+n);stack.push(n);}return out.reverse();}
try{
 console.log('opening exact',html);await page.goto(pathToFileURL(html).href+(process.env.REVIEW_QUERY||''),{waitUntil:'domcontentloaded',timeout:120000});req(await wait(()=>!!window.GAME?.G,null,120000),'actual game boot');
 await page.evaluate(()=>{GAME.setHero('jedi');const p=GAME.PROFILE.profileOf('jedi');p.sides={...p.sides,'side:ledger-child':1};GAME.APPRENTICE.apprenticeMet('jedi');});
 if(await page.isVisible('#review-begin'))await page.locator('#review-begin').click();else{
 for(let i=0;i<12&&!await page.isVisible('#goText');i++){if(await page.isVisible('#hero-jedi'))await page.locator('#hero-jedi').click({timeout:2000}).catch(()=>{});if(await page.isVisible('#mode-temple'))await page.locator('#mode-temple').click({timeout:2000}).catch(()=>{});await nap(300);}
 req(await page.isVisible('#goText'),'actual menu play visible');await page.locator('#goText').click();}
 req(await wait(()=>GAME.G.hub&&GAME.G.hubWing==='hall'&&GAME.G.mode==='play'&&!GAME.G.paused&&!GAME.G.skillSelect,null,120000),'actual menu enters linked Hall');
 await page.evaluate(()=>{window.__qaRoot=GAME.shared.arenaGroup;window.__qaLevel=GAME.shared.arenaLevel;window.__qaSolidRef=GAME.solids.slice();GAME.G.xp=17;GAME.player.hp=73;});
 const entry=await pose(), initial=await stats();result.entry=entry;result.rooms.push({tag:'entry',...initial});req(entry.linked,'linked common world active');console.log('initial resources',JSON.stringify(compact(initial)));
 req(initial.rooms.hall&&initial.rooms.training,'both room ownership registries present');
 if(mode==='focused'){
  req(!process.env.REVIEW_QUERY&&await page.evaluate(()=>GAME.G.templeStream==='full'&&Object.keys(GAME.shared.templeRooms.rooms).length===7),'actual default menu enables seven wings without experimental query');
  req(initial.detail?.stream?.resident?.length===1||initial.detail?.resident?.length===1,'fresh entry retains only active detailed Hall',compact(initial));
  await station('hall','map');await traverse('hall','training');await station('training','grounds');req(!!(await pose()).tavi,'actual Training Tavi figure');await station('training','apprentice');await traverse('training','hall');await traverse('hall','archives');await station('archives','terminal');await traverse('archives','hall');await traverse('hall','council');await traverse('council','landing');await station('landing','shuttle');await traverse('landing','council');await traverse('council','hall');
  const H=TEMPLE_LAYOUT.hall;await navTo(H.x,H.z-H.half+8,'Tython door approach');const before=await pose();await walk(H.x,H.z-H.half-7,'physical Hall exterior exit',{near:.5,timeout:45000});req(await wait(()=>GAME.G.zone==='tython'&&!GAME.G.hub&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'default full Temple exits to actual separate current Tython',await pose());
  const outside=await pose();req(!outside.linked&&outside.arena!==before.arena&&outside.p[1]>17,'current exterior maintains separate scene and elevated stair',outside);
  req(await page.evaluate(()=>GAME.solids.some(c=>c.terrain==='tython')),'merged V6 real Tython terrain collision retained');
  await page.evaluate(()=>{window.__qaRoot=GAME.shared.arenaGroup;window.__qaLevel=GAME.shared.arenaLevel;});
  const down=await walk(0,129,'actual V6 south staircase descent',{near:.8,timeout:40000});req(down.reached&&down.end.p[1]<1&&!down.pauses&&!down.rootChanges,'actual walk down retained V6 southern staircase',down.end.p);
  const anchors=[[ -45,126],[-86,76],[-118,60],[-116,12],[-121,-48],[-127,-80],[64,60],[114,96],[126,106],[114,72],[104,-100],[2,-136]];const routes=await page.evaluate(anchors=>{const p=GAME.player.group.position;return anchors.map(([x,z])=>!!GAME.navRoute(p.x,p.z,x,z,1,90000));},anchors);req(routes.every(Boolean),'unchanged 12 merged V6 Tython nav targets at 90k',routes);
  const up=await walk(0,176,'actual V6 south staircase ascent',{near:.7,timeout:45000});req(up.reached&&up.end.p[1]>17&&!up.pauses&&!up.rootChanges,'actual W back up retained V6 stair',up.end.p);await walk(0,185,'physical return through exterior Hall door',{near:.5,timeout:45000});req(await wait(()=>GAME.G.hub&&GAME.G.hubWing==='hall'&&GAME.G.templeStream==='full'&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'actual Tython return restores full default Hall',await pose());
 }else if(mode==='pair'||mode==='pair-baseline'){
  await station('hall','map');await traverse('hall','training');await station('training','grounds');
  await navTo(...(()=>{const a=TEMPLE_LAYOUT.training;return[a.x+21,a.z+8];})(),'move deep into training to permit Hall release');
  await nap(3500);const dormant=await stats();result.rooms.push({tag:'hall dormant',...dormant});console.log('dormant',JSON.stringify(compact(dormant)));
  if(mode==='pair')req(dormant.rooms.hall.staticBytes<initial.rooms.hall.staticBytes||dormant.rooms.hall.detailReleased||dormant.rooms.hall.resident===false,'Hall actual detail residency released without forced test API');else console.log('baseline Hall residency',JSON.stringify(compact(dormant)));
  await traverse('training','hall');await station('hall','map');const back=await stats();result.rooms.push({tag:'hall rebuilt',...back});console.log('reacquired',JSON.stringify(compact(back)));
  req(back.rooms.hall.staticVertices===initial.rooms.hall.staticVertices&&back.rooms.hall.staticIndices===initial.rooms.hall.staticIndices,'Hall reacquires original static vertex and index counts (batch count may differ)' );
  req(JSON.stringify(back.rooms.hall.solids)===JSON.stringify(initial.rooms.hall.solids),'Hall owned physical collision values unchanged across release/reacquire');
  req(back.globalCount===initial.globalCount&&JSON.stringify(back.solids.filter(c=>!c.at(-1)))===JSON.stringify(initial.solids.filter(c=>!c.at(-1))),'global physical records neither duplicated nor lost across reacquire (gate state may change)');
 }else if(mode==='exits'){
  const resetRoot=()=>page.evaluate(()=>{window.__qaRoot=GAME.shared.arenaGroup;window.__qaLevel=GAME.shared.arenaLevel;window.__qaSolidRef=GAME.solids.slice();GAME.G.xp=17;});
  await traverse('hall','council');await traverse('council','landing');await station('landing','shuttle',{keepOpen:true});
  const landRoot=(await pose()).arena;const board=page.locator('#hubpanel .hb-o').filter({hasText:'BOARD THE DAWNREACH'});req(await board.count()===1,'actual Dawnreach board option');await board.click();req(await wait(()=>GAME.G.hub&&GAME.G.hubWing==='ship'&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'boards separate Dawnreach');const ship=await pose();req(!ship.linked&&ship.arena!==landRoot,'Dawnreach separate arena');
  await resetRoot();const ramp=await page.evaluate(()=>GAME.shared.arenaHalf);await walk(0,ramp+4,'Dawnreach physical exit ramp',{near:.5,timeout:15000});req(await wait(()=>GAME.G.hub&&GAME.G.hubWing==='landing'&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'walks down actual Dawnreach ramp to linked Landing');req((await pose()).linked&&(await pose()).arena!==ship.arena,'Dawnreach exit restores linked temple arena');
  await resetRoot();await traverse('landing','council');await traverse('council','forge');await traverse('forge','training');
  const t=TEMPLE_LAYOUT.training;await navTo(t.x,t.z-t.half+9,'dojo door approach');const before=await pose();await walk(t.x,t.z-t.half-5,'locked dojo physical door attempt',{near:.5,timeout:8000});const locked=await pose();req(locked.hub&&locked.wing==='training'&&locked.arena===before.arena&&await page.evaluate(()=>!GAME.G.sandbox),'dojo stays locked on fresh fixture');
  await navTo(t.x,t.z-t.half+12,'back off locked dojo');await page.evaluate(()=>localStorage.setItem('sw_camp_jedi','1'));await walk(t.x,t.z-t.half-5,'unlocked dojo physical entrance',{near:.5,timeout:15000});req(await wait(()=>GAME.G.sandbox&&!GAME.G.hub&&GAME.G.mode==='play'&&!GAME.G.paused&&!GAME.G.skillSelect,null,120000),'unlocked actual dojo launches separate arena');const dojo=await pose();req(dojo.arena!==locked.arena&&!dojo.linked,'dojo own arena distinct');
  await resetRoot();const d=await page.evaluate(()=>({...GAME.shared.roomDoor}));req(Number.isFinite(d.x)&&Number.isFinite(d.z),'actual dojo return door');await walk(d.x,d.z+4,'actual dojo return',{near:.5,timeout:30000});req(await wait(()=>GAME.G.hub&&GAME.G.hubWing==='training'&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'dojo returns to linked Training');await resetRoot();await traverse('training','hall');
  const h=TEMPLE_LAYOUT.hall;await navTo(h.x,h.z-h.half+8,'Tython door approach');const room=(await pose()).arena;await walk(h.x,h.z-h.half-5,'actual Tython exit',{near:.5,timeout:20000});req(await wait(()=>GAME.G.zone==='tython'&&!GAME.G.hub&&GAME.G.mode==='play'&&!GAME.G.paused,null,120000),'physical Hall door leads to separate Tython');const exterior=await pose();req(!exterior.linked&&exterior.arena!==room,'Tython remains independent arena');
 }else{
  const cycle=circuit();req(cycle.length===TEMPLE_PASSAGES.length*2+1&&cycle.at(-1)==='hall','all eight links cover both directions',cycle);
  const ids={hall:'map',training:'grounds',archives:'terminal',trophies:'deeds',council:'table',forge:'bench',landing:'shuttle'},visited=new Set();
  for(let i=0;i<cycle.length;i++){const w=cycle[i];if(!visited.has(w)){await station(w,ids[w]);if(w==='training'){const q=await pose();req(!!q.tavi,'Tavi actual peaceful figure present in Training',q.tavi);await station(w,'apprentice');}visited.add(w);}if(i+1<cycle.length)await traverse(w,cycle[i+1]);}
  req(visited.size===7,'all seven wings accessible and actual station interactions verified');
  // Whole area map, every primary station's authored point, not a duplicate local marker.
  await page.keyboard.press('m');req(await wait(()=>document.getElementById('zonemap').classList.contains('open'),null,4000),'real world map opens');
  const marks=await page.evaluate(ids=>{const same=t=>t.replace(/^THE /i,'').toUpperCase(),expected=Object.entries(ids).map(([w,id])=>{const s=GAME.hub.wings[w].stations.find(s=>s.id===id);return {name:same(s.name),...GAME.hub.point(w,s.x,s.z)};});const actual=[];for(const w of Object.keys(ids)){document.querySelector('#zonemap .hm-wing[data-w="'+w+'"]').click();for(const e of document.querySelectorAll('#zonemap .zm-spot'))actual.push({name:same(e.querySelector('b').textContent),x:+e.dataset.px,z:+e.dataset.pz});}return {expected,actual};},ids);
  req(marks.expected.every(a=>marks.actual.some(b=>a.name===b.name&&Math.hypot(a.x-b.x,a.z-b.z)<.001)),'all seven map station marks are actual world coordinates',marks);
  await page.locator('#zonemap [data-x]').click();
 }
 req(!errors.length,'zero console and page exceptions',errors);
 console.log('PASSED',result.checks.length,'strict checks');
}catch(e){result.error=String(e);console.error(result.error);process.exitCode=1;}
finally{save();await browser.close();}
