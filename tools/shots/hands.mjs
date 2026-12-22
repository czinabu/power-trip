// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HANDS (testing only): one hero's hand close up from five sides, a row for each curl, on the model lab's figures:
//   npx vite --port 5181 &   CHROMIUM=<chrome> node tools/shots/hands.mjs <port> <jedi|mando|trooper> <out.jpg> [curls] [R|L]
//   curls: a comma list, 0 an open palm .. 1 closed; with an s (1s) the weapon is in the hand too
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
const [port,hero,out,curls='0,0.35,1,1s',side='R']=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:480,height:480}}); p.on('pageerror',e=>console.log('ERR',e.message));
for(let i=0;i<3;i++){ await p.goto(`http://localhost:${port}/tools/model-lab.html?hero=${hero}`); try{ await p.waitForFunction(()=>window.LAB&&LAB.figs.length,null,{timeout:35000}); break;}catch(e){console.log('retry')} }
const url=await p.evaluate(async([curls,side,hero])=>{
  const {THREE,figs,scene,camera,curlHand}=LAB; const {renderer,composer}=await import('/src/engine/renderer.js'); renderer.setAnimationLoop(null);
  const W=480,V=[['palm',[-1,0,0]],['front',[0,0,1]],['back',[1,0,0]],['rear',[0,0,-1]],['tips',[-.5,-1,.35]]],cs=curls.split(',');
  const cv=document.createElement('canvas'); cv.width=W*V.length; cv.height=W*cs.length; const g=cv.getContext('2d');
  const f=figs[hero==='jedi'?1:0], f0=figs[0], s=side==='R'?1:-1;
  figs.forEach(x=>x.group.visible=false);
  const key=new THREE.DirectionalLight(0xffffff,1.6); scene.add(key,key.target); scene.background=new THREE.Color(0x59626e); scene.fog=null;
  const pre=x=>{ for(const a of ['armL','armR']){ x.rig[a].sh.rotation.set(0,0,(a==='armR'?1:-1)*1.2); x.rig[a].el.rotation.set(-0.15,0,0); } x.saberHand.rotation.set(0,0,0); if(x.rifleMesh&&x.rifleMesh.userData.restQ) x.rifleMesh.quaternion.copy(x.rifleMesh.userData.restQ); if(x.saberHand.userData.restQ) x.saberHand.quaternion.copy(x.saberHand.userData.restQ); x.blade.light.intensity=0; x.saberHand.traverse(o=>{ if(o.isMesh&&o.material&&(o.material.blending===2||o.material.type==='MeshBasicMaterial'&&o.material.transparent)) o.visible=false; }); }; pre(f); pre(f0);
  if(f.blade) for(const k in f.blade) if(f.blade[k]&&f.blade[k].isMesh) f.blade[k].visible=false;
  for(let r=0;r<cs.length;r++){ const saber=cs[r].endsWith('s'), c=parseFloat(cs[r]); const F=saber?f:f0; F.group.visible=true;
    const wr=F.rig['arm'+side].wr, h=wr.userData.hands.find(h=>h.body); h.curl=-1; h.hold=saber?'hilt':hero==='jedi'?'fist':'grip'; curlHand(h,c); F.group.updateMatrixWorld(true);
    for(let i=0;i<V.length;i++){ const d=new THREE.Vector3(...V[i][1]).normalize(); d.x*=s;
      const at=wr.localToWorld(new THREE.Vector3(0,-0.11,0.01)), e=wr.localToWorld(new THREE.Vector3(0,-0.11,0.01).add(d.multiplyScalar(1.15)));
      const up=new THREE.Vector3(0,1,0).applyQuaternion(wr.getWorldQuaternion(new THREE.Quaternion())); camera.up.copy(i===4?new THREE.Vector3(0,0,1).applyQuaternion(wr.getWorldQuaternion(new THREE.Quaternion())):up);
      camera.fov=20; camera.near=.05; camera.position.copy(e); camera.lookAt(at); camera.updateProjectionMatrix(); key.position.copy(e).add(new THREE.Vector3(.5,1.2,.3)); key.target.position.copy(at); key.target.updateMatrixWorld(); composer.render(); g.drawImage(renderer.domElement,i*W,r*W,W,W); }
    F.group.visible=false; }
  return cv.toDataURL('image/jpeg',.9); },[curls,side,hero]);
writeFileSync(out,Buffer.from(url.split(',')[1],'base64')); await b.close();
