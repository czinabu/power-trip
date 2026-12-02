// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HAND CLIP CHECK (testing only): does the new body's hand (model/body.js, ?body=new) sink into what it holds? Every
// skinned hand vertex, posed, is tested inside each weapon part (ray parity, part by part, the ink hulls left out) in
// each model-lab pose; prints how many are inside, how deep, which finger and which part.
//   npx vite --port 5181 &   then   node tools/shots/hand-clip.mjs <jedi|mando|trooper> [curl] [pistol look]
//   (URL=<the dev server> CHROMIUM=<a chromium>)
import { chromium } from 'playwright';
const hero = process.argv[2] || 'jedi', CURL = +(process.argv[3] || 0), LOOK = process.argv[4] || '';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 300, height: 300 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/model-lab.html?body=new&hero=' + hero);
await page.waitForFunction(() => window.LAB, null, { timeout: 90000 });
console.log(await page.evaluate(([CURL, LOOK]) => {
  const { THREE } = LAB, out = [], names = Object.keys(LAB.POSES).filter(n => LAB.POSES[n].hero === new URLSearchParams(location.search).get('hero'));
  const rc = new THREE.Raycaster(), dirs = [new THREE.Vector3(1, 0.13, 0.07).normalize(), new THREE.Vector3(-0.1, 1, 0.21).normalize(), new THREE.Vector3(0.17, -0.2, 1).normalize()];
  LAB.figs.forEach((f, i) => {
    if (LOOK) for (const g of [f.pistols.L, f.pistols.R]) for (const k in g.userData.looks) g.userData.looks[k].visible = k === LOOK;
    f.group.updateMatrixWorld(true);
    let body = null; f.group.traverse(o => { if (o.isSkinnedMesh && o.visible && o.skeleton.bones.length > 40 && o.material.side !== THREE.BackSide && !(o.parent && o.parent.isSkinnedMesh) && !body) body = o; });
    if (!body) return;
    for (const s of ['R', 'L']){
      const wr = f.rig['arm' + s].wr, h = (wr.userData.hands || []).find(h => h.body);
      if (!h) continue;
      if (CURL && h.curl > 0.9){ LAB.curlHand(h, CURL); f.group.updateMatrixWorld(true); }
      const meshes = [];
      for (const W of [f.saberHand, f.pistols && f.pistols.L, f.pistols && f.pistols.R, f.rifleMesh, f.offSaber && f.offSaber.node].filter(Boolean)) W.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material && o.material.blending !== 2 && !o.material.transparent && o.material.side !== THREE.BackSide && !o.parent.isMesh){ let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) meshes.push(o); } });
      if (!meshes.length){ out.push(`${names[i]} ${s}: empty hand`); continue; }
      // the hand's bones in the body's skeleton: the wrist and the 15 finger joints
      const bones = new Set([wr, ...Object.values(wr.userData.bodyFingers || {})].map(b => body.skeleton.bones.indexOf(b)));
      body.skeleton.update();
      const si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, n = si.count, v = new THREE.Vector3();
      let inside = 0, deep = 0, tested = 0; const whoIn = {};
      for (let k = 0; k < n; k++){
        let w = 0; for (let j = 0; j < 4; j++) if (bones.has(si.getComponent(k, j))) w += sw.getComponent(k, j);
        if (w < 0.6) continue;
        body.getVertexPosition(k, v); body.applyBoneTransform(k, v); v.applyMatrix4(body.matrixWorld);
        tested++;
        let inAll = false, near = 9, hitObj = null;
        for (const m of meshes){   // each part on its own (they overlap: a point inside two would read as outside both)
          let inM = true, nm = 9;
          for (const d of dirs){
            rc.set(v, d); const hits = rc.intersectObject(m, false);
            if (hits.length % 2 === 0){ inM = false; break; }
            nm = Math.min(nm, hits[0].distance);
            rc.set(v, d.clone().negate()); const back = rc.intersectObject(m, false); if (back.length) nm = Math.min(nm, back[0].distance);
          }
          if (inM){ inAll = true; if (nm < 9 && (near === 9 || nm > near)){ near = nm; hitObj = m; } }
        }
        if (inAll){ if (!window._ex){ const bn = b => { const B = body.skeleton.bones[b]; for (const [k, v] of Object.entries(f.rig)) { if (v === B) return k; if (v && v.sh === B) return k + '.sh'; if (v && v.el === B) return k + '.el'; if (v && v.wr === B) return k + '.wr'; } const e = Object.entries(wr.userData.bodyFingers).find(([, g]) => g === B); return e ? e[0] : '?' + b; }; window._ex = 'hit ' + (hitObj ? hitObj.geometry.type + ' @' + f.pistols.L.worldToLocal(hitObj.getWorldPosition(new THREE.Vector3())).toArray().map(x => x.toFixed(3)) + ' par ' + (Object.entries(f.pistols.L.userData.looks).find(([, g]) => g === hitObj.parent)?.[0] || hitObj.parent.type) : '') + ' ' + [0,1,2,3].map(j => bn(si.getComponent(k, j)) + ':' + sw.getComponent(k, j).toFixed(2)).join(' '); } inside++; deep = Math.max(deep, near); let bj = 0, bw = 0; for (let j = 0; j < 4; j++) if (sw.getComponent(k, j) > bw){ bw = sw.getComponent(k, j); bj = si.getComponent(k, j); } const nm = body.skeleton.bones[bj] === wr ? 'palm' : Object.entries(wr.userData.bodyFingers).find(([, g]) => g === body.skeleton.bones[bj])?.[0]; whoIn[nm] = (whoIn[nm] || 0) + 1; let r = hitObj, root = ''; while (r && r !== f.group){ if (r === f.pistols.L) root = 'pistolL'; if (r === f.pistols.R) root = 'pistolR'; if (r === f.rifleMesh) root = 'rifle'; if (r === f.saberHand) root = 'saber'; r = r.parent; } whoIn['@' + root] = (whoIn['@' + root] || 0) + 1; }
      }
      out.push(`${names[i]} ${s}: ${inside} of ${tested} hand vertices inside the weapon, deepest ${(deep * 100).toFixed(1)}cm ${JSON.stringify(whoIn)} e.g. ${window._ex || ''}`); window._ex = null; (0);
    }
  });
  return out.join('\n');
}, [CURL, LOOK]));
await browser.close();
