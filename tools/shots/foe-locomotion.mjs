// POWER TRIP (testing only) - matched gameplay review using the released duel simulator.
// Records 60 Hz simulation, 12 fps review frames, and actual foot-target error.
// DIST=<build/index.html> CHROMIUM=<browser> node tools/shots/foe-locomotion.mjs <out-dir> [foe] [seed]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { launchSimBrowser } from '../sim-browser.mjs';
import { FORM_FAMILY, FAMILIES } from '../../src/data/foe-forms.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const dir=path.resolve(process.argv[2]||'motion-review/capture'), type=process.argv[3]||'duelist', seed=+(process.argv[4]||1);
const secs=+(process.env.SECS||8), hz=60, every=5;
mkdirSync(dir,{recursive:true});
const BOT=readFileSync(path.join(root,'tools/duel-sim/bot.js'),'utf8').replace('__FORM_FAMILY__',JSON.stringify(FORM_FAMILY))
  .replace('__BEATS__',JSON.stringify(Object.fromEntries(Object.entries(FAMILIES).map(([k,f])=>[k,f.beats]))));
const browser=await launchSimBrowser();
try{
 const page=await browser.newPage({viewport:{width:640,height:360}});
 await page.addInitScript(()=>{for(const [k,v] of Object.entries({jpt_quality:'low',sw_fullscreen:'0',sw_camp_jedi:'1',sw_trained_jedi:'1',sw_sandbox_map:'room'}))localStorage.setItem(k,v);Element.prototype.requestPointerLock=function(){return Promise.reject(new DOMException('review','NotSupportedError'));};});
 await page.addInitScript(BOT);
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(pathToFileURL(process.env.DIST||path.join(root,'dist/index.html')).href,{timeout:120000});
 await page.waitForFunction(()=>window.GAME&&GAME.G,null,{timeout:60000});
 await page.evaluate(()=>{const {G}=GAME;G.hero='jedi';GAME.setHero('jedi');GAME.setSandboxMap('room');GAME.startSandbox();G.mode='play';G.paused=false;});
 await page.waitForTimeout(2000);
 await page.evaluate(cfg=>{
  const {composer,renderer}=GAME.gfx, render=composer.render.bind(composer), draw=renderer.render.bind(renderer);
  const noop=()=>{}; composer.render=noop;renderer.render=noop;
  __duelSim.begin(cfg);
  let frame=0;const data=[],V=GAME.player.group.position.constructor;
  window.__sample=(n,film)=>{
   let last=null;
   for(let i=0;i<n;i++){
    if(__duelSim.step(1))return {done:true,last};frame++;
    const e=GAME.enemies.find(e=>!e.dead);if(!e)continue;
    const u=e.group.userData,L=e.legs;e.group.updateMatrixWorld(true);
    const ankle=[];
    for(const [j,k] of ['footL','footR'].entries())if(u[k]&&L?.ank[j]){
      ankle.push({locked:!!L.locks[j],error:u[k].getWorldPosition(new V()).distanceTo(L.ank[j])});
    }
    last={frame,state:e.state,ankle,p:e.group.position.toArray(),yaw:e.group.rotation.y};data.push(last);
   }
   const e=GAME.enemies.find(e=>!e.dead);if(!e||!film)return {last};
   const g=e.group,c=GAME.camera,cp=c.position.clone(),cq=c.quaternion.clone(),fov=c.fov;
   // Camera is restored before the next gameplay tick; no simulation settings change.
   const a=g.rotation.y+.95;c.position.set(g.position.x+Math.sin(a)*5,g.position.y+1.85,g.position.z+Math.cos(a)*5);
   c.lookAt(g.position.x,g.position.y+1.1,g.position.z);c.fov=50;c.updateProjectionMatrix();c.updateMatrixWorld();
   renderer.render=draw;render();const img=renderer.domElement.toDataURL('image/jpeg',.89);renderer.render=noop;
   c.position.copy(cp);c.quaternion.copy(cq);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld();
   return {last,img};
  };
  window.__stats=()=>data;
 },{form:'niman',foes:[{type,form:'niman',rank:'knight',hpMul:12}],depth:9,seed,tmax:secs+1,skill:{parry:.45},fx:[['hpMax','+',4000]]});
 let count=0;
 while(count*every<secs*hz){
   const r=await page.evaluate(([n,film])=>window.__sample(n,film),[every,process.env.CAPTURE!=='0']);
   if(r.img)writeFileSync(path.join(dir,String(count).padStart(4,'0')+'.jpg'),Buffer.from(r.img.split(',')[1],'base64'));
   if(r.done)break;count++;
 }
 const rows=await page.evaluate(()=>window.__stats());
 const errors=rows.flatMap(r=>r.ankle.filter(a=>a.locked).map(a=>a.error)).sort((a,b)=>a-b);
 const summary={type,seed,frames:rows.length,lockedAnkleSamples:errors.length,lockedAnkleP95:errors[Math.floor(errors.length*.95)]??null,rows};
 writeFileSync(path.join(dir,'results.json'),JSON.stringify(summary,null,2));
 console.log(JSON.stringify({...summary,rows:undefined}));
}finally{await browser.close();}
