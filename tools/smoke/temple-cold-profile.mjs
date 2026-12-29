// Private solo timing fixture. Real menu and real RAF/W input. Test-only
// clear approach position; no delivered game code or camera/render changes.
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const noDraw=process.env.DRAW==='off';const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 const page=await browser.newPage({viewport:{width:480,height:320}}),errors=[];
 page.on('pageerror',e=>errors.push('page:'+e.message));page.on('console',e=>{if(e.type()==='error')errors.push('console:'+e.text());});
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await page.addInitScript(noDraw=>{
  for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_readcard:'1',sw_hubwelcome_temple:'1',sw_trained_jedi:'1',sw_musvol:'0'}))localStorage.setItem(k,v);
  Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
  window.__long=[];try{new PerformanceObserver(list=>{for(const e of list.getEntries())__long.push({start:e.startTime,duration:e.duration,name:e.name});}).observe({type:'longtask',buffered:true});}catch{}
  const id=setInterval(()=>{
    if(!window.GAME?.gfx)return;clearInterval(id);
    const {composer,renderer}=GAME.gfx;window.__render=[];window.__programOrigins=[];
    const direct=renderer.renderBufferDirect;
    if(!noDraw)renderer.renderBufferDirect=function(...a){
      const n=renderer.info.programs.length,t=performance.now();
      try{return direct.apply(this,a);}
      finally{if(window.__clockTrack&&renderer.info.programs.length>n){
        const mat=a[3],obj=a[4],path=[];for(let o=obj;o&&path.length<8;o=o.parent)path.push(o.name||o.type);
        __programOrigins.push({t,ms:performance.now()-t,material:mat?.name||mat?.type,key:mat?.customProgramCacheKey?.().slice(0,500),path,programs:renderer.info.programs.slice(n).map(p=>({name:p.name,cacheKey:p.cacheKey}))});
      }}
    };
    for(const [name,obj] of [['composer',composer],['renderer',renderer]]) {
      const fn=obj.render;
      obj.render=function(...a){
        if(noDraw)return;
        const t=performance.now(),programs=renderer.info.programs.slice(),geometries=renderer.info.memory.geometries,warm=name==='renderer'&&renderer.getRenderTarget()?.width===1;
        try{return fn.apply(this,a)}finally{if(window.__clockTrack)__render.push({name,warm,t,ms:performance.now()-t,newPrograms:renderer.info.programs.length-programs.length,programs:renderer.info.programs.filter(p=>!programs.includes(p)).map(p=>({name:p.name,cacheKey:p.cacheKey})),newGeometries:renderer.info.memory.geometries-geometries});}
      };
    }
  },20);
 },noDraw);
 const html=resolve(process.env.REVIEW_HTML||'dist/index.html');
 await page.goto(pathToFileURL(html).href,{waitUntil:'domcontentloaded',timeout:150000});
 await page.waitForFunction(()=>window.GAME?.G,null,{timeout:120000});
 await page.locator('#hero-jedi').click();await page.locator('#mode-temple').click();await page.locator('#goText').click();
 await page.waitForFunction(()=>GAME.G.hub&&GAME.G.mode==='play'&&!GAME.G.paused,null,{timeout:120000});
 const start=await page.evaluate(startX=>{
  const S=GAME.shared.templeRooms;if(S.session.ready('training'))throw Error('Training already warm');
  const {player,G}=GAME;window.__root=GAME.shared.arenaGroup;window.__level=GAME.shared.arenaLevel;
  player.group.position.set(startX,0,0);player.vel.set(0,0,0);player.moveVel.set(0,0,0);player.vy=0;G.yaw=player.faceYaw=Math.PI/2;G.xp=17;
  window.__clockFrames=[];window.__clockTrack=true;window.__long.length=0;
  let last=performance.now();const f=t=>{if(!__clockTrack)return;__clockFrames.push({t,now:performance.now(),ready:S.session.ready('training'),dt:t-last,x:player.group.position.x,wing:G.hubWing,paused:G.paused,root:GAME.shared.arenaGroup===__root,level:GAME.shared.arenaLevel===__level,xp:G.xp});last=t;requestAnimationFrame(f);};requestAnimationFrame(f);
  return {at:performance.now(),prewarm:S.prewarm?.elapsed,active:S.active,startX};
 },Number(process.env.START_X||-73));
 await page.keyboard.down('w');
 try{await page.waitForFunction(()=>GAME.G.hubWing==='training'&&GAME.player.group.position.x>-37,null,{timeout:120000,polling:100});}finally{await page.keyboard.up('w');}
 const out=await page.evaluate(()=>{
  __clockTrack=false;
  const S=GAME.shared.templeRooms,steps=S.streamInfo.statuses.training.steps||[],phase={};
  for(const a of steps){const p=phase[a.phase]||(phase[a.phase]={count:0,total:0,max:0});p.count++;p.total+=a.ms;p.max=Math.max(p.max,a.ms);}
  const atoms=steps.map((r,i)=>({...r,i})).sort((a,b)=>b.ms-a.ms).slice(0,30);
  const frames=__clockFrames,d=frames.map(x=>x.dt).filter(x=>x>0).sort((a,b)=>a-b),at=q=>d[Math.min(d.length-1,Math.floor(d.length*q))];
  const meshStats=Object.fromEntries(Object.entries(S.rooms).map(([wing,r])=>{let v=0,i=0,b=0,meshes=0;const hashes=[]; r.container.traverse(o=>{if(o.isMesh&&o.userData.baked){const g=o.geometry;v+=g.attributes.position.count;i+=g.index?.count||g.attributes.position.count;for(const a of Object.values(g.attributes))b+=a.array.byteLength;b+=g.index?.array.byteLength||0;meshes++;const h=(a)=>{let h1=2166136261,h2=3339675911;const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(const x of u){h1=Math.imul(h1^x,16777619);h2=Math.imul(h2+x,1597334677);}return [(h1>>>0).toString(16),(h2>>>0).toString(16)];}; hashes.push([Object.keys(g.attributes).sort().map(k=>[k,h(g.attributes[k].array)]),g.index?h(g.index.array):null,[g.drawRange.start,g.drawRange.count]]);}});return [wing,{v,i,b,meshes,solids:r.records.solids.map(c=>[c.x,c.z,c.h,c.y0,c.hx,c.hz,c.r,c.box,c.auto,c.climbable]),anims:r.anims.length,hashes:hashes.map(JSON.stringify).sort()}] }));
  return {frames,phase,atoms,programOrigins:__programOrigins,gpu:S.streamInfo.statuses.training.gpu??null,render:__render.filter(r=>r.warm||r.ms>12||r.newPrograms||r.newGeometries),meshStats,stats:S.session.stats(),long:__long,median:at(.5),p95:at(.95),p99:at(.99),max:d.at(-1),over100:d.filter(t=>t>100).length,final:frames.at(-1),root:GAME.shared.arenaGroup===__root,level:GAME.shared.arenaLevel===__level,xp:GAME.G.xp};
 });
 console.log(JSON.stringify({start,...out,frames:out.frames,sampleCount:out.frames.length,errors},null,2));
 if(errors.length||!out.root||!out.level||out.xp!==17||out.frames.some(r=>r.paused||!r.root||!r.level)||out.final.wing!=='training')throw Error('Actual solo cold passage failed');
 await page.close();
}finally{await browser.close();}
