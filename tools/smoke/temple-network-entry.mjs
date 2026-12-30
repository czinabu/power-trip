// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Actual shipped entry + map + save-slot UI, in an isolated browser profile.
// Run after building the continuous temple; no server or live saves required.
import { launchSimBrowser } from '../sim-browser.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const entry=process.env.ENTRY||path.join(root,'dist/index.html');
const browser = await launchSimBrowser(), errors = [];
const page = await browser.newPage({viewport:{width:1040,height:720}});
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
if(process.env.OFFLINE_FONTS) await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await page.addInitScript(()=>{ localStorage.setItem('jpt_quality','low');localStorage.setItem('sw_fullscreen','0');localStorage.setItem('sw_asktrain','1');localStorage.setItem('sw_trained_jedi','1');localStorage.setItem('sw_hubwelcome_temple','1');localStorage.setItem('sw_readcard','1');localStorage.setItem('sw_musvol','0'); Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('smoke test','NotSupportedError')); });
const inHub = async () => page.waitForFunction(()=>GAME.G.mode==='play' && GAME.G.hub && !GAME.G.paused && !GAME.G.cutscene && !GAME.shared.templeRooms?.rooms[GAME.G.hubWing]?.detailReleased, null, {timeout:50000});
const pose = ()=>page.evaluate(()=>{const {G,player}=GAME,p=player.group.position;return {wing:G.hubWing,x:p.x,y:p.y,z:p.z,yaw:G.yaw,face:player.faceYaw,pitch:G.pitch,linked:G.templeLinked};});
const frames=async t=>{const gt=await page.evaluate(()=>GAME.G.gt);await page.waitForFunction(([gt,t])=>GAME.G.gt>gt+t,[gt,t],{timeout:18000});};
const pause=()=>page.evaluate(()=>{document.getElementById('overlay').style.display='flex';GAME.G.paused=true;GAME.setOverlayState('pause');});
const click=sel=>page.locator(sel).evaluate(el=>el.click());
const read=slot=>page.evaluate(slot=>GAME.saves.readSlot(slot),slot);
const near=(a,b,t=0.6)=>Math.hypot(a.x-b.x,a.z-b.z)<t;
let n=0;
function check(ok,what){assert.ok(ok,what);n++;console.log('ok',what);}
try{
  await page.goto(pathToFileURL(entry).href,{timeout:120000});
  await page.waitForFunction(()=>window.GAME && GAME.G,null,{timeout:45000});
  await page.evaluate(()=>{GAME.gfx.composer.render=()=>{};GAME.gfx.renderer.render=()=>{};});
  await click('#hero-jedi'); await click('#mode-temple'); await click('#goText'); await inHub(); await frames(.5);
  const initial=await pose(); check(initial.linked && initial.wing==='hall' && await page.evaluate(()=>GAME.G.templeStream==='full'),'real menu enters linked Hall');
  // The full map shows one room close up; picked in turn on its plan, every room's authored stations
  // must be clickable at their scene positions, not at each room-local origin.
  await page.keyboard.press('m'); await page.waitForSelector('#zonemap.open');
  const marks=await page.evaluate(()=>{const expect=Object.entries(GAME.hub.wings).filter(([w])=>GAME.shared.templeRooms.rooms[w]).flatMap(([w,W])=>W.stations.map(s=>({name:s.name,...GAME.hub.point(w,s.x,s.z)})));const same=t=>t.replace(/^THE /i,'').toUpperCase(),actual=[];for(const w of Object.keys(GAME.shared.templeRooms.rooms)){document.querySelector('#zonemap .hm-wing[data-w="'+w+'"]').click();for(const e of document.querySelectorAll('#zonemap .zm-spot'))actual.push({name:same(e.querySelector('b').textContent),x:+e.dataset.px,z:+e.dataset.pz});}for(const m of expect)m.name=same(m.name);return {expect,actual};});
  check(marks.expect.length>=20 && marks.expect.every(a=>marks.actual.some(b=>a.name===b.name && near(a,b,.001))), 'full area map marks all seven rooms in world coordinates');
  const target=marks.expect.find(m=>m.name==='ARCHIVE TERMINAL');
  await click('#zonemap .hm-wing[data-w="archives"]');
  await page.locator('#zonemap .zm-spot').filter({hasText:target.name}).first().evaluate(el=>el.click());
  const pin=await page.evaluate(()=>{const p=GAME.zoneMap.info().areaPin;return p?{x:p.x,z:p.z}:null;});
  check(pin && near(pin,target,.001),'clicking cold Archives station pins its actual world spot');
  await click('#zonemap [data-x]');
  // The separate photographic Temple Map still expects room-local YOU coords.
  await page.evaluate(()=>{const s=GAME.hub.wings.hall.stations.find(s=>s.id==='map'),q=GAME.hub.point('hall',s.x+1.3,s.z+1.1), {G,player}=GAME;player.group.position.set(q.x,0,q.z);player.vel.set(0,0,0);player.moveVel.set(0,0,0);G.yaw=player.faceYaw=Math.atan2(-1.3,-1.1);});
  await frames(.6); await page.keyboard.press('f'); await page.waitForSelector('#hubpanel.open');
  const marker=await page.evaluate(()=>{const e=document.querySelector('#hubpanel .hm-you');return e && [+parseFloat(e.style.left),+parseFloat(e.style.top)]});
  check(marker && marker.every(x=>Math.abs(x-50)<15),'Temple Map YOU marker remains near the local Hall centre');
  await click('#hubpanel .hb-x');
  // Walk through the true Hall→Archives corridor, with the cold room
  // prepared by the ordinary readiness scheduler. No forced build/warp.
  const walk=async(x,dir,goal,stop)=>{
    await page.evaluate(([x,dir])=>{const {G,player}=GAME;player.group.position.set(x,0,0);player.vel.set(0,0,0);player.moveVel.set(0,0,0);player.vy=0;G.yaw=player.faceYaw=dir*Math.PI/2;},[x,dir]);
    await page.keyboard.down('w');try{await page.waitForFunction(([g,s,d])=>GAME.G.hubWing===g&&GAME.player.group.position.x*d>s*d,[goal,stop,dir],{timeout:45000});}finally{await page.keyboard.up('w');}
  };
  await walk(-159,-1,'archives',-199);
  check(await page.evaluate(()=>GAME.G.hubWing==='archives'&&GAME.shared.templeRooms.rooms.archives.detailReleased===false),'physically entered newly prepared Archives from Hall');
  // Non-default real safe spot in Archives, with camera direction. Choose the test
  // spot from the actual scene's collision; save via the same pause slot UI.
  await page.evaluate(()=>{const {G,player}=GAME,p=GAME.hub.point('archives',9,-17),s=GAME.findClearSpawn(p.x,p.z,1.2);player.group.position.set(s.x,0,s.z);player.vel.set(0,0,0);player.moveVel.set(0,0,0);player.vy=0;G.yaw=player.faceYaw=1.2;G.pitch=.21;});
  await frames(.5); const savedPose=await pose(); const local=await page.evaluate(()=>GAME.hub.local(GAME.player.group.position.x,GAME.player.group.position.z));
  check(!near(savedPose,initial,2),'non-default collision-safe Archives pose chosen');
  await pause(); await click('#saveBtn'); await click('#saves [data-act="save"][data-i="0"]');
  const d=await read(0); check(d && d.v===1 && d.modeSel==='temple' && d.away && d.hubSpot?.v===1 && d.hubSpot.hubId==='temple' && d.hubSpot.wing==='archives' && near(d.hubSpot,local,.001),'real saved slot keeps optional room-local anchor without changing slot version');
  check(d.hubSpot.yaw===savedPose.yaw && d.hubSpot.pitch===savedPose.pitch,'saved camera direction retained');
  await click('#savesclose');
  // Preserve an old slot and a malformed future/corrupt one to check fallback.
  await page.evaluate(d=>{const old={...d};delete old.hubSpot; const bad={...d,hubSpot:{...d.hubSpot,x:1e9}};localStorage.setItem('sw_save_1',JSON.stringify(old));localStorage.setItem('sw_save_2',JSON.stringify(bad));},d);
  const load=async i=>{await pause();await click('#loadBtn');await click(`#saves [data-act="load"][data-i="${i}"]`);await click(`#saves [data-act="load"][data-i="${i}"]`);await page.waitForFunction(()=>GAME.G.mode==='menu'&&GAME.G.modeSel==='temple');await click('#goText');await inHub();await frames(.35);return pose();};
  // Resume and travel into the other connected wing before loading. The slot
  // must choose its saved wing and position, not the current kept menu spot.
  await click('#goText'); await inHub(); await walk(-201,1,'hall',-160); await frames(.25);
  check((await pose()).wing==='hall','physically returned to Hall before loading Archives save');
  const restored=await load(0);
  check(restored.wing==='archives' && near(savedPose,restored,.75) && Math.abs(restored.yaw-savedPose.yaw)<.05 && Math.abs(restored.pitch-savedPose.pitch)<.03,'real Load and Enter restores saved world position, wing and camera');
  for(const i of [1,2]){
    const fallback=await load(i), spawn=await page.evaluate(()=>{const w=GAME.G.hubWing,s=GAME.hub.wings[w].spawn;return GAME.hub.point(w,s[0],s[1]);});
    check(fallback.linked && near(fallback,spawn,4) && !near(fallback,savedPose,2),`${i===1?'legacy':'out of bounds'} anchor uses normal safe room spawn`);
  }
  check(!errors.length,'no page or console errors');
  console.log('Full temple actual map/save entry:',n,'checks passed');
}catch(e){ console.error('FAIL',e.stack||e,errors);process.exitCode=1; }
finally{await browser.close();}
