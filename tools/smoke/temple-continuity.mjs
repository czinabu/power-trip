import {chromium} from 'playwright';
import {steppedPage} from '../stepped-page.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const errors=[];
try {
 const page=await steppedPage(browser,'jedi',errors);
 const setup=await page.evaluate(()=>{
 const {G,player,shared}=GAME; T.tough=false; localStorage.setItem('sw_hubwelcome_temple','1');
 const prof=GAME.PROFILE.profileOf('jedi');prof.sides={...prof.sides,'side:ledger-child':1};GAME.APPRENTICE.apprenticeMet('jedi'); GAME.hub.startHub('hall'); shared.opening.stop(); G.mode='play';G.paused=false;G.skillSelect=false;
 document.getElementById('overlay').style.display='none';document.body.classList.remove('in-menu');
 T.step(80); G.xp=17;player.hp=73; player.stam=47;player.force=43;
 window.snap=()=>({wing:G.hubWing,linked:!!G.templeLinked,pos:player.group.position.toArray(),vel:player.vel.toArray(),moving:player.moveVel.toArray(),hp:player.hp,force:player.force,stam:player.stam,xp:G.xp,stance:G.stance,loadout:G.loadout,quest:GAME.hub.welcome.state.rows,level:shared.arenaLevel,arena:shared.arenaGroup.uuid,paused:G.paused,mode:G.mode,hub:G.hub,foes:GAME.enemies.filter(e=>!e.dead).length,home:GAME.hub.home().map(x=>({id:x.P?.id||x.P?.name,at:x.P?.at,figure:x.F?.g?.getWorldPosition(player.group.position.clone()).toArray()})),tavi:GAME.APPRENTICE?.apprenticeNow()?.fig?.position?.toArray()||null,ally:!!GAME.APPRENTICE?.apprenticeNow()?.ally,prompt:document.getElementById('hubp')?.textContent,solids:GAME.solids.length});
 return snap();
 });
 console.log('initial',JSON.stringify(setup));
 const travel=async (dir,startX,z,target)=>{
 await page.evaluate(([dir,startX,z])=>{const {G,player,keys}=GAME;T.put(startX,z);player.moveVel.set(0,0,0);G.yaw=player.faceYaw=dir*Math.PI/2;keys.w=true;},[dir,startX,z]);
 let previous=await page.evaluate(()=>snap()), maxStep=0, transition=null, stops=0;
 for(let i=0;i<(target==='never'?15:50);i++){
 const batch=await page.evaluate(()=>{const a=[];for(let i=0;i<12;i++){__frame();a.push(snap());}return a;});
 for(const cur of batch){const d=Math.hypot(...cur.pos.map((v,j)=>v-previous.pos[j]));maxStep=Math.max(maxStep,d);if(cur.wing!==previous.wing&&!transition)transition={before:previous,after:cur,delta:d};if(cur.paused)stops++;previous=cur;}
 if(previous.wing===target&&!previous.paused&&(!previous.linked||(dir>0?previous.pos[0]>-37:previous.pos[0]<-69)))break;
 await page.waitForTimeout(35);
 }
 await page.evaluate(()=>GAME.keys.w=false);
 return {maxStep,transition,stops,end:previous};
 };
 const linked=setup.linked; let fail=[]; const need=(v,m)=>{console.log((v?'OK: ':'FAIL: ')+m);if(!v)fail.push(m);};
 const blocked=await travel(1,linked?-73:43,15,'never');console.log('wrong-door',JSON.stringify(blocked));need(!blocked.transition&&blocked.end.wing==='hall'&&blocked.end.pos[0]<(linked?-65:48),'off-axis hall walls block crossing');
 await page.evaluate(()=>{GAME.player.hp=70;GAME.G.xp=17;});
 const outward=await travel(1,linked?-73:40,0,'training');console.log('outward',JSON.stringify(outward));need(outward.end.wing==='training'&&(!linked||outward.end.pos[0]>-37),'actual eastbound movement clears the whole corridor into Training');
 if(linked){const side=await page.evaluate(()=>{const {G,player,keys}=GAME;T.put(-48,0);player.moveVel.set(0,0,0);G.yaw=player.faceYaw=0;keys.w=true;T.step(90);keys.w=false;return snap();});console.log('corridor sidewall',JSON.stringify(side));need(side.pos[2]<3.3&&side.wing==='training','corridor side wall physically blocks escape');}
 const station=async(x,z,yaw)=>page.evaluate(([x,z,yaw])=>{const {G,player}=GAME;T.put(x,z,.6);player.moveVel.set(0,0,0);player.vy=0;G.yaw=player.faceYaw=yaw;T.step(25);const before=snap();T.key('f','KeyF');__frame();__frame();const panel=document.getElementById('hubpanel');const out={before,panel:panel?.classList.contains('open'),text:panel?.innerText?.slice(0,160)};if(out.panel)document.querySelector('#hubpanel .hb-x')?.click();G.paused=false;return out;},[x,z,yaw]);
 const tavi=await station(-18,-15.6,Math.PI);console.log('Tavi station',JSON.stringify(tavi));need(tavi.panel&&tavi.before.prompt.includes('TAVI')&&!!tavi.before.tavi&&!tavi.before.ally,'Tavi remains at his peaceful post and opens its panel');
 const training=await station(-6,-16,Math.PI);console.log('training station',JSON.stringify(training));need(training.panel&&training.before.prompt.includes('TRAINING GROUNDS'),'training station opens its existing panel');
 const back=await travel(-1,linked?-34:-30,0,'hall');console.log('return',JSON.stringify(back));need(back.end.wing==='hall'&&(!linked||back.end.pos[0]<-69),'actual westbound movement clears the whole corridor into Hall');
 if(linked)for(const [label,t] of [['outward',outward],['return',back]]){const a=t.transition?.before,b=t.transition?.after;need(!!a&&!!b&&t.maxStep<0.5&&t.stops===0,label+': continuous physics without loading');need(a?.arena===b?.arena&&a?.xp===b?.xp&&Math.abs(a?.hp-b?.hp)<.2,label+': arena, XP and health preserved');need(a?.moving[0]===b?.moving[0]&&a?.stance===b?.stance&&JSON.stringify(a?.loadout)===JSON.stringify(b?.loadout),label+': motion and equipment preserved');need(JSON.stringify(a?.quest)===JSON.stringify(b?.quest)&&b?.foes===0,label+': quest flags preserved and no combat spawned');}
 const map=await station(linked?-116:0,5,Math.PI);console.log('hall map',JSON.stringify(map));need(map.panel&&map.before.prompt.includes('TEMPLE MAP'),'world-offset Hall map opens its actual panel');
 if(linked){const extras=await page.evaluate(()=>{const before=snap();GAME.hub.goWing('training');T.step(55);const after=snap();const route=GAME.navRoute(-73,0,-34,0,0,60000);for(const h of ['jedi','mando','trooper']){localStorage.removeItem('sw_camp_'+h);localStorage.removeItem('sw_camp_ch_'+h);}T.put(0,-33);GAME.G.yaw=GAME.player.faceYaw=Math.PI;GAME.keys.w=true;T.step(40);GAME.keys.w=false;return {before,after,route,lock:snap(),sandbox:GAME.G.sandbox,training:GAME.G.training};});console.log('fast-travel, nav and locked dojo',JSON.stringify(extras));need(extras.after.wing==='training'&&extras.after.arena===extras.before.arena,'linked fast travel retains arena');need(extras.lock.hub&&extras.lock.mode==='play'&&!extras.sandbox&&!extras.training,'locked dojo does not launch without earned progress');}
 console.log('errors',JSON.stringify(errors));
 if(fail.length||errors.some(e=>!e.includes('ERR_EMPTY_RESPONSE')))process.exitCode=1;
} finally{await browser.close();}
