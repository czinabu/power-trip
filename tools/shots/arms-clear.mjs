// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ARMS CLEAR (testing only): does anybody's hand or forearm sink into their own body, belt or robe while they stand, talk,
// walk or listen? The story's cast (data/cast.js), the temple's people (talking, and at their drill or kneeling) and every
// foe, squadmate and civilian, each posed by the game's own code. Every drawn point of the hands and the lower forearms is
// tested against the outline of everything else they wear, a slice of its height at a time; prints how deep the worst
// goes (cm) in each pose, and with a folder shoots each group from the front and the side.
//   npx vite --port 5181 &   then   node tools/shots/arms-clear.mjs [out dir, or '' for no pictures] [cast|folk|temple|foes ...]
//   (URL=<another dev server> CHROMIUM=<a chromium> MOST=<cm: only list what is deeper>)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { installDeep } from './arms-deep.mjs';
import path from 'path';
const out = process.argv[2] ? path.resolve(process.argv[2]) : '', want = process.argv.slice(3), MOST = +(process.env.MOST || 0);
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 640 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=heroes&only=jedi');
await page.waitForFunction(() => window.__ready, null, { timeout: 200000 });
await page.evaluate(installDeep);
await page.evaluate(async () => {
  const at = p => import(/* @vite-ignore */ p);
  const [cast, { CAST }, folk, { FOLK_LOOKS }, { player, G }, ease, acting, mesh, { ENEMY_TYPES }, civ, upper, gait, { SQUAD, MARSHAL }, saber, rnd] = await Promise.all([
    at('/src/game/cast.js'), at('/src/data/cast.js'), at('/src/world/arenas/tython-folk.js'), at('/src/data/temple-folk.js'), at('/src/state.js'), at('/src/player/anim/ease.js'),
    at('/src/player/anim/acting.js'), at('/src/enemies/mesh.js'), at('/src/data/enemies.js'), at('/src/enemies/civilian.js'), at('/src/enemies/upper.js'), at('/src/enemies/gait.js'), at('/src/data/allies.js'), at('/src/data/saber-cast.js'), at('/src/engine/renderer.js')]);
  const stage = window.__items[0].g.parent; stage.remove(window.__items[0].g);
  const { camera, composer, renderer } = rnd;

  const heroArms = window.__heroArms;

  /* ---- who, and how each is stepped ---- */
  const lines = ['I grew up on these steps. I never once wondered what was under the dais.', 'An old Sith gate. A road to Exegol that no fleet can follow, and the Empire has kept it for him.'];
  const talker = (F, name) => ({ name, g: F.g, arms: heroArms(F.target.rig), skip: [F.target.saberHand], poses: { listens: () => { F.talk = false; F.walking = false; }, talks: () => { F.talk = true; }, walks: () => { F.talk = false; F.walking = true; } }, step: dt => cast.stepFigure(F, dt) });
  const SETS = {
    cast: () => Object.keys(CAST).filter(n => CAST[n].kind === 'hero').map(n => talker(cast.makeFigure(n, 0, 0, 0, { scene: true }), n)),
    folk: () => Object.entries(FOLK_LOOKS).flatMap(([n, L]) => L.looks.map((look, i) => { const as = L.as || 'jedi', def = { kind: 'hero', as, look: { [as]: look }, saber: !!L.saber && !L.drawn }, target = cast.heroFigure(def); target.group.scale.setScalar(L.scale || 1);
      return talker({ g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, walk: null, talk: false, look: null, t: i, gest: 0, turn: 0, name: '' }, n + ' ' + (i + 1)); })),
    // the temple's people at their drill, and kneeling
    temple: () => ['jedi', 'mando', 'trooper'].map(as => { const target = cast.heroFigure({ kind: 'hero', as, look: {}, saber: false }), F = { g: target.group, target, kind: 'hero', own: true, scale: 1, walk: null, talk: false, look: null, t: 1, gest: 0, turn: 0, name: '' }; let how, t = 0;
      return { name: as, g: F.g, arms: heroArms(target.rig), skip: [target.saberHand], poses: { drills: () => { how = 'drill'; }, kneels: () => { how = 'kneel'; } }, step: dt => { t += dt; cast.stepFigure(F, dt); if (how === 'drill') folk.drill(F, t, 1.6, 0); else folk.kneel(F); } }; }),
    // every foe, squadmate and civilian: standing, and on the move
    foes: () => {
      const named = (g, n) => { let f; g.traverse(o => { if (o.name === n || o.name === n.replace(':', '')) f = o; }); return f; };
      const list = [...Object.entries(ENEMY_TYPES).map(([n, t]) => [n, mesh.buildEnemyMesh(t, { seed: 3, wear: 0.1 }), t]), ...['jedi', 'mando'].flatMap(s => SQUAD.roster[s].slice(0, 3).map(m => [m.name, mesh.buildEnemyMesh({ scale: 1, ...m }), m])),
        ...saber.CAST_IDS.map(id => [id, mesh.buildEnemyMesh(ENEMY_TYPES.acolyte, { look: id }), ENEMY_TYPES.acolyte]), ...Object.keys(civ.CIV_LOOKS).flatMap(k => civ.CIV_LOOKS[k].looks.map((_, i) => [k + ' ' + (i + 1), civ.buildCivilian(k, i), { model: k }]))];
      return list.map(([name, g, t]) => { const u = g.userData, o = { group: g, g, t, state: 'idle', st: 0 }; let go = false, z = 0;
        const arm = s => s && { sh: s, el: s.children.find(c => c.isBone || c.type === 'Group' || c.type === 'Object3D') || s, fore: 0.38 };
        return { name, g, arms: [arm(u.offArmR || u.weaponArm || named(g, 'arm:R')), arm(u.offArm || named(g, 'arm:L'))].filter(Boolean), skip: [u.saber, u.staff, u.shield], poses: { stands: () => { go = false; }, moves: () => { go = true; } },
          step: dt => { if (go){ z += dt * 3; g.position.z = z; } gait.updateLegs(o, g, dt, 'ground'); upper.updateUpper(o, g, dt, null); } }; });
    },
  };
  window.__sets = Object.keys(SETS);
  window.__run = (set, films) => {
    const L = SETS[set](), res = [], shots = {};
    const gap = 1.25;
    for (const F of L){ F.g.parent && F.g.parent.remove(F.g); stage.add(F.g); F.g.visible = true; F.g.position.set(0, 0, 0); F.g.rotation.y = 0; F.d = {}; }
    for (const pose of Object.keys(L[0].poses)){
      for (const F of L){ F.poses[pose](); let worst = [0, 0]; for (let i = 0; i < 100; i++){ F.step(1 / 60); if (i > 50 && i % 12 === 0){ const d = window.__deep(F.g, F.arms, F.skip); worst = worst.map((w, k) => Math.max(w, d[k] || 0)); } } F.d[pose] = worst; }
      if (films) for (let p = 0; p < L.length; p += 8) for (const [view, turn] of [['front', 0], ['side', 1.2]]){
        L.forEach((F, i) => { const on = i >= p && i < p + 8; F.g.visible = on; F.keep = F.g.position.clone(); if (on){ F.g.position.set((i - p - 3.5) * gap, 0, 0); F.g.rotation.y = turn; } });
        camera.fov = 24; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(0, 1.35, 9.6); camera.lookAt(0, 1.2, 0); composer.render();
        shots[`${set}-${pose}-${p / 8 + 1}-${view}`] = renderer.domElement.toDataURL('image/jpeg', 0.9);
        L.forEach(F => { F.g.position.copy(F.keep); F.g.rotation.y = 0; F.g.visible = true; });
      }
    }
    for (const F of L){ res.push({ name: F.name, d: F.d }); stage.remove(F.g); }
    return { res, shots };
  };
});
for (const set of want.length ? want : await page.evaluate(() => window.__sets)){
  const { res, shots } = await page.evaluate(([s, f]) => window.__run(s, f), [set, !!out]);
  console.log('== ' + set + ' (cm into the body: right, left)');
  for (const { name, d } of res){ if (Math.max(...Object.values(d).flat()) < MOST) continue; console.log(name.padEnd(28) + Object.entries(d).map(([k, w]) => k + ' ' + w.map(x => x.toFixed(1).padStart(4)).join(' ')).join('   ')); }
  for (const [n, jpg] of Object.entries(shots)) writeFileSync(path.join(out, n + '.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
}
await browser.close();
