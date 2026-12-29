// Actual built game E input. Input/pose/guard/recovery matrix. No rendering, disposable virtual-clock sandbox.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { writeFileSync } from 'node:fs';
const browser=await launchSimBrowser(),errors=[],warnings=[],result={},filter=process.env.CONFIGS?.split(',');
const config=[['shiicho','shiicho'],['makashi','makashi'],['soresu','soresu'],['ataru','ataru'],['djemso','djemso'],['shien','shien'],['niman-r','niman',0],['niman-rev','niman',1],['juyo','juyo'],['vaapad','vaapad'],['staff','staff'],['jarkai-rr','jarkai',0],['jarkai-rv','jarkai',1],['jarkai-vv','jarkai',2],['darksaber','darksaber']].filter(x=>!filter||filter.includes(x[0]));
const out=process.argv[2]||'e-melee-matrix.json';
try{for(const hero of ['jedi','mando']){const cfg=config.filter(x=>(x[1]==='darksaber')===(hero==='mando'));if(!cfg.length)continue;
 const page=await steppedPage(browser,hero,errors,async p=>{await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));await p.addInitScript(()=>{localStorage.setItem('sw_sabergrip','regular');localStorage.setItem('sw_dualgrip','0');});});
 const data=await page.evaluate(cfg=>{
  const {G,player:h,enemies}=GAME,V=h.group.position.constructor,R=h.rig;
  G.cutMouse=false;G.saberAssist='off';G.sandboxGod=true;G.unlocked.dash=true;G.finSlow=false;G.finCam=false;
  let sd=77;Math.random=()=>((sd=sd*16807%2147483647)/2147483647);
  const key=(k,on,repeat=false)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{key:k,bubbles:true,repeat}));
  const press=k=>{key(k,true);key(k,false)};
  const mouse=(b,on)=>document.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:b,bubbles:true}));
  const step=(n=1)=>{for(let i=0;i<n;i++){h.hp=999;h.stam=999;h.force=999;h.jet=100;T.step(1);}};
  const until=(fn,n=200)=>{for(let i=0;i<n;i++){if(fn())return i;step();}return fn()?n:-1};
  const release=()=>{for(const k of ['a','d','w','s','Shift','g','e'])key(k,false);mouse(0,false);mouse(2,false)};
  function reset(){release();GAME.sandboxClear();G.spawnQueue.length=0;step(80);h.group.position.set(0,0,0);h.vel.set(0,0,0);h.moveVel.set(0,0,0);h.vy=0;G.yaw=0;G.pitch=.08;h.riposteT=0;h.fluidRip=false;h.lastAtkEnd=-99;h.cutStr=null;h.lastCut=null;h._spinT=1e9;h.focus=0;h.unleashT=0;h.lastHurt=G.gt;G.hitstop=0;G.slowmo=1;G.slowmoT=0;step(10);}
  function spawn(z,type='grunt',guard=false,x=0){GAME.spawnEnemy(type,new V(x,0,z),{});let e=enemies.at(-1);until(()=>e.state!=='spawn',400);e.hp=e.maxHp=5000;e.group.position.set(x,0,z);e.group.rotation.y=Math.PI;e.aiHold=true;e.home={x,z};e.state=guard?'recover':'chase';e.st=guard?4:0;if(!guard){e.dummy=true;e.dp=null;}else {e.posture=Math.max(0,e.dp.posture-1);e.postureAt=G.gt;}return e;}
  const snap=e=>{h.group.updateMatrixWorld(true);const point=n=>n.getWorldPosition(new V()).toArray();return {t:h.kickT||0,kind:h.kickKind||null,max:h.kickMax||0,reply:!!h.kickReply,landed:!!h.spinLanded,riposte:h.riposteT||0,atk:h.atkT||0,guard:!!h.blockHeld,melee:h.meleeT||0,meleeKind:h.meleeKind||null,hp:e?.hp??null,posture:e?.posture??null,opened:e?G.gt<(e.wideUntil||0):false,state:e?.state??null,st:e?.st??null,pos:h.group.position.toArray(),foe:e?.group.position.toArray()??null,wrL:point(R.armL.wr),wrR:point(R.armR.wr),elL:point(R.armL.el),elR:point(R.armR.el),ankL:point(R.legL.ank),ankR:point(R.legR.ank),ch:point(R.chest)}};
  const trace=(e,n=45)=>{const rows=[snap(e)];press('e');rows.push(snap(e));for(let i=0;i<n;i++){step();rows.push(snap(e));}return rows};
  const summary=rows=>{const h0=rows[0].hp, hits=[];let last=h0;for(let i=1;i<rows.length;i++){if(last!=null&&rows[i].hp<last)hits.push({f:i-1,damage:last-rows[i].hp,kind:rows[i].kind,t:rows[i].t,pos:rows[i].pos,foe:rows[i].foe});last=rows[i].hp;}return {accepted:rows.some(x=>x.t>0||x.melee>0),kind:rows.find(x=>x.t>0||x.melee>0)?.kind??null,meleeKind:rows.find(x=>x.melee>0)?.meleeKind??null,damage:h0==null?0:h0-last,hits,opened:rows.some(x=>x.opened||x.state==='stagger'),reply:rows.some(x=>x.reply),recovery:rows.findIndex((x,i)=>i>1&&x.t<=0&&x.melee<=0),max:Math.max(...rows.map(x=>x.t||x.melee)),startAtk:rows[0].atk,postEAtk:rows[1].atk,guardBefore:rows[0].guard,guardAfter:rows[1].guard,move:Math.hypot(...rows.at(-1).pos.map((v,i)=>v-rows[0].pos[i])),finite:rows.every(x=>[...x.pos,...x.wrR,...x.wrL,...x.ankR,...x.ankL,...x.ch].every(Number.isFinite)),rows}};
  const C={};for(const [id,form,grip=0] of cfg){
   if(form==='darksaber'){h.up.darksaber=true;GAME.switchWeapon('darksaber');step(35);if(h.weapon!=='darksaber')throw Error('Darksaber not equipped');}
   else{GAME.setLoadout([form,null,null]);GAME.switchStance(form,true);G.stanceCd=0;step(35);if(form==='niman'){let want=grip?'reverse':'regular';if(G.saberGrip!==want){press('g');step(30)}if(G.saberGrip!==want)throw Error('wrong Niman grip');}if(form==='jarkai'){for(let i=0;i<3&&+(localStorage.getItem('sw_dualgrip')||0)!==grip;i++){press('g');step(30);}if(+(localStorage.getItem('sw_dualgrip')||0)!==grip)throw Error('wrong JarKai grip');}}
   const Q={};
   for(const [name,z] of [['close',.95],['medium',1.65],['long',2.35],['out',4],['behind',-1.2],['whiff',null]]){reset();let e=z==null?null:spawn(z);if(name==='close'&&form!=='darksaber')h.spinLanded=undefined;Q[name]=summary(trace(e));}
   reset();let e=spawn(1.35,'acolyte',true);Q.guard=summary(trace(e));
   reset();e=spawn(1.2);mouse(2,true);step();const incoming=new V(0,0,2),res=GAME.hurtPlayer(20,incoming,false,true,false,{line:'H'});mouse(2,false);Q.parry=summary(trace(e));Q.parry.outcome=res;
   reset();e=spawn(1.2);key('a',true);mouse(0,true);step();mouse(0,false);key('a',false);until(()=>h.atkT>0&&h.swing?.t/h.swing?.dur>.18,100);Q.swing=summary(trace(e));
   reset();e=spawn(1.2);key('d',true);press('Shift');step();key('d',false);Q.evade=summary(trace(e));
   reset();e=spawn(1.2);const rs=[snap(e)];press('e');rs.push(snap(e));for(let i=0;i<12;i++){press('e');step();rs.push(snap(e));}step(35);rs.push(snap(e));Q.spam=summary(rs);
   C[id]=Q;
  }return C;
 },cfg);
 Object.assign(result,data);await page.close();writeFileSync(out,JSON.stringify({result,errors,warnings},null,2));}
}finally{await browser.close();}
for(const [id,Q] of Object.entries(result))console.log(id,JSON.stringify(Object.fromEntries(Object.entries(Q).map(([k,v])=>[k,{kind:v.kind,hit:v.hits.map(x=>[x.f,x.damage]),max:v.max,opened:v.opened,postEAtk:v.postEAtk,reply:v.reply,accepted:v.accepted,outcome:v.outcome,finite:v.finite}]))));
if(errors.length)throw Error(errors.join('\n'));
