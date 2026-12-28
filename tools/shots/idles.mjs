// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// IDLES (testing only): everyone who isn't you, standing about, on a plain floor, posed by the game's own code.
//   npx vite --port 5181 &   then   node tools/shots/idles.mjs <out-dir> [cast|folk|foes|squad|civ|<names, comma separated>...]
//   HOW=sheet (the default) shoots each row from the front and the side · HOW=film writes SECS seconds of frames at FPS
//   MOVE=<ids of small moves, data/idles.js> holds everyone who can do it in the middle of it · AIM=1 squares foes up to the lens
//   BLOCK=<R,L,H,Lo> with AIM=1: blocking a cut on that line (guard, guardL, guardH, guardLo: just its guard; ready: squared up out of reach) · a duellist's form after a colon (acolyte:soresu)
//   REST=<n> everyone in the nth way they have of holding a weapon at rest (data/idles.js RESTS)
//   SPOT=<s> with HOW=film: foes and squad see somebody to fight that far in
//   PAGE=<n> only that page of a row, PER figures to each · ZOOM=<times> closer, on the hands and the face
//   URL=<another dev server> CHROMIUM=<a chromium> WARM=<s stood first> TURN=<rad>
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const E = process.env, out = path.resolve(process.argv[2] || 'shots/idles'), rows = process.argv.slice(3), film = E.HOW === 'film';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(E.W || 1400), height: +(E.H || 560) } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((E.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=none');
await page.waitForFunction(() => window.__ready, null, { timeout: 200000 });
await page.evaluate(async () => {
  const at = p => import(/* @vite-ignore */ p);
  const [cast, { CAST }, { FOLK_LOOKS, folkFigure }, mesh, { ENEMY_TYPES }, civ, upper, gait, { SQUAD }, { camera, composer, renderer, hemi }] = await Promise.all(['game/cast', 'data/cast', 'data/temple-folk', 'enemies/mesh', 'data/enemies', 'enemies/civilian', 'enemies/upper', 'enemies/gait', 'data/allies', 'engine/renderer'].map(n => at('/src/' + n + '.js')));
  const { easeWeaponHome: home } = await at('/src/enemies/damage.js'), idles = await at('/src/data/idles.js').catch(() => null), stage = hemi.parent;
  // (the same chances every time, so two builds can be laid side by side)
  let sd = 7; Math.random = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const fig = (F, name) => ({ name, g: F.g, o: F, step: dt => cast.stepFigure(F, dt) });
  const trooper = (name, g, o) => ({ name, g, o, step: dt => { if (window.__block !== undefined && o.t && window.__aim) fight(o, g, dt); else if (home && o.state === 'chase' && g.userData.weaponArm && !g.userData.saber) home(g, dt); gait.updateLegs(o, g, dt, 'ground'); upper.updateUpper(o, g, dt, window.__aim ? { x: g.position.x, y: 0, z: 20 } : null); } });
  // BLOCK=<R L H Lo, or 'guard'>: a duellist's guard, or its weapon out to meet a cut on that line (enemies/duel.js guardPose)
  const { guardArm, updateStance } = await at('/src/enemies/foestance.js'), { GUARD_POSE, BLOCK_POSE } = await at('/src/data/duel.js'), { G } = await at('/src/state.js');
  const fight = (o, g, dt) => {
    const blk = !/^(guard|ready)/.test(window.__block), line = blk ? window.__block : window.__block === 'ready' ? 'ready' : window.__block.slice(5) || 'R', u = g.userData;
    if (blk && u.shotLine !== line) o.hitIn = 0.2; u.shotLine = blk ? line : null;
    o.arcFlash = Math.max(0, (o.arcFlash || 0) - dt * 4); if (o.hitIn > 0 && (o.hitIn -= dt) <= 0) o.arcFlash = 0.6;   // (the blow lands on it)
    o.group = g; o.blockLine = blk ? line : null; o.blockAt = G.gt; o.guard = line; if (blk && o.arcFlash === 0.6) o.shieldAt = G.gt;
    if (o.ff) updateStance(o, dt, true, line);
    const p = guardArm(o, blk ? BLOCK_POSE : GUARD_POSE, line, blk), k = 1 - Math.exp(-dt * (blk ? 26 : 9)), a = u.staff || u.weaponArm; if (!a) return;
    const [x, z] = u.staff ? [p[1], p[0]] : p; a.rotation.x += (x - a.rotation.x) * k; a.rotation.z += (z - a.rotation.z) * k;
  };
  const foe = s => { const [n, ff] = s.split(':'), F = plain(n); if (ff){ F.o.ff = ff; F.name = s; } return F; };
  const plain = n => trooper(n, mesh.buildEnemyMesh(ENEMY_TYPES[n], { seed: 3, wear: 0.1 }), { t: ENEMY_TYPES[n], state: 'chase', atEase: !window.__aim });
  const folk = ([n, i]) => { const L = FOLK_LOOKS[n], target = cast.heroFigure(folkFigure(n, i)); target.group.scale.setScalar(L.scale || 1);
    return fig({ g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, walk: null, talk: false, look: null, t: i, gest: 0, turn: 0, sort: n, seed: i, child: (L.scale || 1) < 0.8, helmet: n === 'clan' }, n + ' ' + i); };
  const mates = () => ['trooper', 'jedi', 'mando'].flatMap(h => (SQUAD.roster[h] || []).slice(0, 3)).map(m => trooper(m.name, mesh.buildEnemyMesh({ scale: 1, ...m }), { t: m, state: 'move', atEase: true }));
  const SETS = {
    cast: () => Object.keys(CAST).filter(n => CAST[n].kind === 'hero').map(n => fig(cast.makeFigure(n, 0, 0, 0), n)),
    folk: () => Object.entries(FOLK_LOOKS).flatMap(([n, L]) => L.looks.map((_, i) => [n, i])).map(folk),
    foes: () => Object.keys(ENEMY_TYPES).filter(n => !ENEMY_TYPES[n].beast).map(foe),
    squad: mates,
    civ: () => Object.keys(civ.CIV_LOOKS).flatMap(k => civ.CIV_LOOKS[k].looks.map((_, i) => { const g = civ.buildCivilian(k, i); return trooper(k + ' ' + i, g, {}); })),
  };
  const one = n => CAST[n] ? fig(cast.makeFigure(n, 0, 0, 0), n) : ENEMY_TYPES[n.split(':')[0]] ? foe(n) : FOLK_LOOKS[n.split(' ')[0]] ? folk([n.split(' ')[0], +n.split(' ')[1] || 0]) : null;
  let L = [];
  window.__row = (names, { warm, move, aim, turn, per, page, zoom, rest }) => {
    for (const F of L) stage.remove(F.g);
    window.__aim = aim; sd = 7;
    L = (SETS[names] ? SETS[names]() : names.split(',').map(one)).filter(Boolean);
    const all = L.length; for (const F of L) F.g.parent && F.g.parent.remove(F.g);
    L = L.slice(page * per, page * per + per);
    L.forEach((F, i) => { stage.add(F.g); F.g.position.set((i - (L.length - 1) / 2) * 1.25, 0, 0); F.g.rotation.y = turn; F.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); });
    if (rest != null) for (const F of L){ F.step(1 / 30); const T = F.o.idling && F.o.idling.T; if (T && T.list){ T.own = T.list[rest % T.list.length]; T.next = 1e9; } }
    for (let i = 0; i < warm * 30; i++) for (const F of L) F.step(1 / 30);
    if (move && idles) for (const F of L){ const I = F.o.idling, m = I && [...idles.FOE_MOVES, ...idles.FOE_READY, ...idles.CAST_MOVES].filter(m => m.id === move).at(F.o.kind === 'hero' ? -1 : 0); if (m){ I.m = m; I.t = 0; I.k = 1; I.flip = 1; for (let i = 0; i < m.dur * 15; i++) F.step(1 / 30); } }
    camera.fov = 24; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    const d = Math.max(3.5 / 2 / Math.tan(0.21), (per * 1.25) / 2 / Math.tan(0.21) / camera.aspect); camera.position.set(0, 1.6, d); camera.lookAt(0, 1.32, 0); if (zoom > 1){ camera.position.set(0, 1.75, d / zoom); camera.lookAt(0, 1.7, 0); }
    return [all, L.map(F => F.name)];
  };
  window.__spot = () => { window.__aim = true; for (const F of L) if (F.o.state) F.o.atEase = false; };
  window.__snap = (dt, turn) => { G.gt += dt; for (const F of L){ if (turn != null) F.g.rotation.y = turn; const n = Math.max(1, Math.round(dt * 30)); if (dt > 0) for (let i = 0; i < n; i++) F.step(dt / n); } composer.render(); return renderer.domElement.toDataURL('image/jpeg', 0.88); };
});
const save = (n, u) => writeFileSync(path.join(out, n + '.jpg'), Buffer.from(u.split(',')[1], 'base64')), per = +(E.PER || 8);
const lines = (E.BLOCK || '').split(','), cyc = film && lines.length > 1;   // (a film goes through the lines one after another, back to the guard between them)
for (const block of cyc ? [lines[0]] : lines) for (const move of (E.MOVE || '').split(',')) for (const r of rows.length ? rows : ['cast', 'folk', 'squad', 'foes', 'civ']) for (let p = 0, all = 1; p * per < all; p++){
  if (E.PAGE && p !== +E.PAGE - 1){ all = 1e9; if (p > +E.PAGE - 1) break; continue; }
  const o = { warm: +(E.WARM || 4), move, aim: !!E.AIM, turn: +(E.TURN || 0), rest: E.REST ? +E.REST : null, zoom: +(E.ZOOM || 1), per, page: p }, tag = (block && block + '-') + (move && move + '-') + r.split(',')[0].replace(/\W+/g, '-') + (p ? '-' + (p + 1) : '');
  const got = await page.evaluate(([n, q, b]) => { window.__block = b; return window.__row(n, q); }, [r, o, block || undefined]); all = got[0]; console.log(tag, got[1].join(' | '));
  if (film){ const fps = +(E.FPS || 12), n = (+(E.SECS || 6)) * fps; for (let i = 0; i < n; i++){ if (E.SPOT && i === Math.round(E.SPOT * fps)) await page.evaluate(() => window.__spot()); save(tag + '-' + String(i).padStart(4, '0'), await page.evaluate(([d, b]) => { if (b) window.__block = b; return window.__snap(d); }, [1 / fps, cyc && (i / fps % 1.2 < 0.6 ? 'guard' : lines[Math.floor(i / fps / 1.2) % lines.length])])); } if (E.ONE) break; }
  else { save(tag + '-front', await page.evaluate(() => window.__snap(0))); save(tag + '-side', await page.evaluate(() => window.__snap(0, 1.25))); }
}
await browser.close();
