// POWER TRIP (testing only). Real input-directed saber path in the crosshair's view plane.
// DIST=<index.html> node tools/shots/saber-aim-path.mjs <out.json> [forms]
// BASELINE=<json> GATE=1 checks identical timing, targeted flat slope and grip contact; CAPTURE=<dir> records matched stills.
import {chromium} from 'playwright';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=process.argv[2]||'saber-aim-path.json',forms=(process.argv[3]||'niman,djemso').split(',');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
const p=await browser.newPage({viewport:{width:500,height:420}});
p.on('pageerror',e=>console.error(e.message));
await p.addInitScript(()=>{
 let vt=0,q=[];performance.now=()=>vt;requestAnimationFrame=f=>{q.push(f);return q.length;};cancelAnimationFrame=()=>{};
 const frame=ms=>{vt+=ms;const run=q;q=[];for(const cb of run)cb(vt);return run.length;};
 const pump=setInterval(()=>frame(1000/60),16);window.__hold=()=>clearInterval(pump);window.__step=()=>frame(1000/60);
 for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_asktrain:'1',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_sandbox_map:'room'}))localStorage.setItem(k,v);
 Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('test','NotSupportedError'));
});
await p.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href+'?jedi');
await p.waitForFunction(()=>window.GAME?.G,null,{timeout:90000});
await p.evaluate(()=>{const {G}=GAME;G.hero='jedi';GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;G.skillSelect=false;});
for(let i=0;i<60&&!(await p.evaluate(()=>GAME.G.mode==='play'&&!GAME.G.sbMenu&&!GAME.G.paused&&!GAME.G.skillSelect));i++){
 await p.evaluate(()=>{for(const s of ['#goText','#trainNo','#forms [data-go]','#sbclose','#sbdone']){const x=document.querySelector(s);if(x&&x.offsetParent)x.click();}});
 await p.waitForTimeout(500);
}
await p.waitForTimeout(1500);
const data=await p.evaluate(([forms,capture])=>{
 const {G,player:h,gfx,R}=GAME,V=h.group.position.constructor;
 const render=gfx.renderer.render.bind(gfx.renderer),draw=gfx.composer.render.bind(gfx.composer);gfx.composer.render=()=>{};gfx.renderer.render=()=>{};window.__hold();GAME.shared.lockFallback=true;G.saberAssist='off';
 const key=(k,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true}));
 const mouse=on=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,bubbles:true}));
 const step=()=>{h.lastHurt=G.gt;h.stam=999;h.force=999;h.hp=Math.max(h.hp,999);if(!window.__step())throw Error('no game frame queued');};
 const reset=(pitch,allowFlick)=>{for(const k of ['w','a','s','d','Shift'])key(k,false);mouse(false);GAME.sandboxClear();GAME.solids.length=0;G.sandboxGod=true;h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=pitch;h.queuedAtk=false;h.cutStr=null;h.lastCut=null;h.lastAtkEnd=-99;h._spinT=1e9;G.cutMouse=!!allowFlick;for(let i=0;i<75;i++)step();};
 const axis=()=>{GAME.aim.heroAim();const o=GAME.aim.lastAim.o.clone(),d=GAME.aim.lastAim.d.clone().normalize(),pos=h.group.position,dh=Math.hypot(d.x,d.z),right=new V(d.z,0,-d.x).normalize(),up=new V().crossVectors(d,right).normalize(),t0=((pos.x-o.x)*d.x+(pos.z-o.z)*d.z)/(dh*dh),at=o.clone().addScaledVector(d,t0+2/dh);at.y=Math.max(pos.y+.35,Math.min(pos.y+2.7,at.y));return {o,d,right,up,at};};
 const coords=(v,A)=>{const v0=v.clone().sub(A.at);return [v0.dot(A.right),v0.dot(A.up),v0.dot(A.d)];};
 const sample=()=>{
  const sw=h.atkT>0?h.swing:null;if(!sw?.anim)return null;
  const A=axis(),B=new V(),T=new V(),read=()=>{GAME.duel.bladeSegment(B,T); const root=h.saberBladeRoot||h.saberHand, off=h.saberHand.position.clone();off.x*=-1;const grip=h.rig.armL.wr.localToWorld(off).distanceTo(root.localToWorld(new V(0,-.15,0)));return {base:coords(B,A),tip:coords(T,A),baseWorld:B.toArray(),tipWorld:T.toArray(),grip};};
  h.group.updateMatrixWorld(true);const shown=read(),S=h._inertia,save=[];
  if(S&&S.rig===h.rig)for(const t of S.tracks){if(!t.has)continue;save.push([t.node,t.node.quaternion.clone(),t.pos?t.node.position.clone():null]);t.node.rotation.copy(t.raw);if(t.pos)t.node.position.copy(t.rawP);}
  h.group.updateMatrixWorld(true);const raw=read();
  for(const [j,q,v] of save){j.quaternion.copy(q);if(v)j.position.copy(v);}h.group.updateMatrixWorld(true);
  return {k:sw.t/sw.dur,at:sw.at,app:!!sw.applied,ang:sw.pat.ang,id:sw.pat.id,dir:sw.dir,h:sw.h,flick:sw.flick,spin:!!sw.spin,
   two:!!sw.anim.two,wind:sw.anim.wind,ts:sw.anim.ts,tf:sw.anim.tf,shown,raw,aim:A.at.toArray(),o:A.o.toArray(),d:A.d.toArray(),pitch:G.pitch,yaw:G.yaw,pose:h.group.position.toArray(),steer:sw.anim.steer?.hand?.toArray()};
 };
 const shot=()=>{gfx.renderer.render=render;draw();gfx.renderer.render=()=>{};return gfx.renderer.domElement.toDataURL('image/jpeg',.94);}; const res={};let sd=7;Math.random=()=>((sd=sd*16807%2147483647)/2147483647);
 for(const form of forms){GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;res[form]={};
  const cases=[['left',['a'],.2],['right',['d'],.2],['down-left',['w','a'],.2],['up-left',['s','a'],.2],['high-left',['a'],-.08],['low-left',['a'],.58],['flick-left',[],.2,[-65,0]],['flick-left-small-rise',[],.2,[-65,-7]],['flick-diagonal',[],.2,[-65,-65]]];
  for(const [name,keys,pitch,flick] of cases){
   reset(pitch,flick);const before=axis();
   for(const k of keys)key(k,true);
   if(flick)document.dispatchEvent(new MouseEvent('mousemove',{movementX:flick[0],movementY:flick[1],bubbles:true}));
   const startYaw=G.yaw,startPitch=G.pitch;
   mouse(true);
   const rows=[];
   for(let f=0;f<60;f++){if(f===2)for(const k of keys)key(k,false);if(f===3)mouse(false);step();const v=sample();if(v){if(capture&&['left','right'].includes(name)&&[12,20,28].includes(f))v.img=shot();rows.push({...v,f});}}
   if(rows.length<5||new Set(rows.map(r=>r.k)).size<5||!rows.some(r=>r.app))throw Error(form+' '+name+' has no advancing cut');
   res[form][name]={rows,startYaw,startPitch,beforeAim:before.at.toArray()};
  }
 }
 return res;
},[forms,!!process.env.CAPTURE]); if(process.env.CAPTURE){mkdirSync(process.env.CAPTURE,{recursive:true});for(const [form,C] of Object.entries(data))for(const [name,{rows}] of Object.entries(C))for(const r of rows){if(r.img)writeFileSync(path.join(process.env.CAPTURE,form+'-'+name+'-'+r.f+'.jpg'),Buffer.from(r.img.split(',')[1],'base64'));delete r.img;}}
writeFileSync(out,JSON.stringify(data,null,2));
const fit=(p)=>{
 if(p.length<3)return {n:p.length,angle:null};
 let mx=0,my=0;for(const v of p){mx+=v[0];my+=v[1];}mx/=p.length;my/=p.length;
 let cov=0,varx=0;for(const v of p){cov+=(v[0]-mx)*(v[1]-my);varx+=(v[0]-mx)**2;}
 return {n:p.length,angle:Math.atan2(cov,varx)*180/Math.PI,xSpan:Math.max(...p.map(v=>v[0]))-Math.min(...p.map(v=>v[0])),
   ySpan:Math.max(...p.map(v=>v[1]))-Math.min(...p.map(v=>v[1]))};
};
const sub=(a,b)=>a.map((v,j)=>v-b[j]),add=(a,b,k)=>a.map((v,j)=>v+b[j]*k),lerp=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k),len=a=>Math.hypot(...a);
function dirlerp(a,b,u){
 const na=len(a),nb=len(b),x=a.map(v=>v/na),y=b.map(v=>v/nb),dot=Math.max(-1,Math.min(1,x.reduce((n,v,i)=>n+v*y[i],0))),th=Math.acos(dot),s=Math.sin(th);
 return ((s>1e-4)?x.map((v,j)=>(v*Math.sin((1-u)*th)+y[j]*Math.sin(u*th))/s):lerp(x,y,u)).map(v=>v*(na+(nb-na)*u));
}
// Where the actual blade segment crosses the aimed depth plane (z=0), not just
// the tip's height or a fictional long line. Sweep adjacent sampled segments
// at 20 substeps, then fit the crossing path within 50 cm of the crosshair.
const front=(rows,kind)=>{
 const a=rows.filter(r=>r.k>=r.wind&&r.k<=r.tf),out=[];
 for(let i=1;i<a.length;i++){
  const p=a[i-1][kind],q=a[i][kind];
  for(let n=0;n<=20;n++){
   const u=n/20,b=lerp(p.base,q.base,u),v=dirlerp(sub(p.tip,p.base),sub(q.tip,q.base),u);
   if(Math.abs(v[2])<1e-6)continue;
   const t=-b[2]/v[2];if(t<0||t>1)continue;
   out.push(add(b,v,t));
  }
 }
 const near=out.filter(v=>Math.abs(v[0])<.5),min=out.reduce((m,v)=>Math.min(m,Math.hypot(v[0],v[1])),Infinity);
 return {...fit(near),miss:Number.isFinite(min)?min:null};
};
const all=(D)=>Object.fromEntries(Object.entries(D).map(([form,C])=>[form,Object.fromEntries(Object.entries(C).map(([name,{rows}])=>[name,{tip:fit(rows.filter(r=>r.k>=r.wind&&r.k<=r.tf).map(r=>r.shown.tip)),raw:front(rows,'raw'),shown:front(rows,'shown')}]))]));
const summary=all(data),fmt=v=>Number.isFinite(v)?v.toFixed(1):'n/a';
writeFileSync(out.replace(/\.json$/i,'')+'-metrics.json',JSON.stringify(summary,null,2));
for(const [form,C] of Object.entries(data))for(const [name,{rows}] of Object.entries(C)){
 const r=rows[0],M=summary[form][name];
 console.log(form,name,'angle='+r.ang,'h='+r.h,'flick='+r.flick,'spin='+r.spin,'tipSlope='+fmt(M.tip.angle),
  'front-plane raw/shown='+fmt(M.raw.angle)+'/'+fmt(M.shown.angle),'nearest front-plane point cm='+fmt(M.shown.miss===null?null:M.shown.miss*100));
}
if(process.env.BASELINE){
 const old=JSON.parse(readFileSync(process.env.BASELINE,'utf8')),B=all(old);
 const timing=rows=>JSON.stringify(rows.map(r=>[r.f,+r.k.toFixed(5),r.app,r.id,r.ang==null?null:+r.ang.toFixed(3),r.dir,r.h,r.flick,r.spin]));
 for(const [form,C] of Object.entries(data)){
  for(const [name,{rows}] of Object.entries(C)){
   if(timing(rows)!==timing(old[form]?.[name]?.rows||[]))throw Error(form+' '+name+' attack path timing/input id changed');
   const a=summary[form][name].shown,b=B[form][name].shown;
   console.log('COMPARE',form,name,'front-plane slope',fmt(b.angle),'->',fmt(a.angle),'miss cm',fmt(b.miss*100),'->',fmt(a.miss*100));
   if(process.env.GATE==='1'&&['left','right','high-left'].includes(name)){
    if(a.angle==null||Math.abs(a.angle)>Math.abs(b.angle)*.8)throw Error(form+' '+name+' neither materially leveled');
    if(a.miss>b.miss+.035)throw Error(form+' '+name+' crosshair targeting worsened');
   }
   if(process.env.GATE==='1'&&['down-left','up-left','low-left','flick-left','flick-left-small-rise','flick-diagonal'].includes(name)&&Math.abs(a.angle-b.angle)>3)throw Error(form+' '+name+' untargeted cut changed');
   const firm=rows.filter(r=>r.two&&r.raw.grip<.05), prior=old[form][name].rows.filter(r=>r.two&&r.raw.grip<.05);
   if(process.env.GATE==='1'&&firm.length&&prior.length){
    const median=arr=>arr.map(r=>r.raw.grip).sort((a,b)=>a-b)[Math.floor(arr.length/2)];
    if(firm.length<prior.length*.85||median(firm)>median(prior)+.015||firm.some(r=>r.shown.grip-r.raw.grip>.02))throw Error(form+' '+name+' hilt contact degraded');
   }
  }
 }
}
}finally{await browser.close();}
