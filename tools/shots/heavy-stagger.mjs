// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A heavy blow on a guard (data/heavy-stagger.js), filmed on the built game: node tools/shots/heavy-stagger.mjs <out dir> [yours,theirs,parry,cutoff]
//   yours: your heavy on its guard · theirs: its heavy on yours · parry: its heavy parried · cutoff: a light cut in first.   Needs ffmpeg
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { execFileSync } from 'child_process';
import { mkdirSync, rmSync } from 'fs';
import path from 'path';
const OUT = path.resolve(process.argv[2] || '.'), SHOTS = (process.argv[3] || 'yours,theirs,parry,cutoff').split(','), errors = [], FPS = 20;
const SAY = { yours: 'Your heavy cut on its guard: it staggers and cannot answer', theirs: 'Its heavy cut on your guard: amber wind-up, then you stagger', parry: 'Its heavy cut parried: its blade is out of the way, and your cut lands', cutoff: 'A quick cut into its wind-up breaks the heavy off' };
const browser = await launchSimBrowser(); mkdirSync(OUT, { recursive: true });
for (const shot of SHOTS){
  const page = await steppedPage(browser, 'jedi', errors); await page.setViewportSize({ width: 640, height: 360 });
  const found = await page.evaluate(([shot, say]) => {
    const { G, player, enemies } = GAME; for (const o of [...enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0; G.aimBlock = false;
    G.loadout = ['niman', null, null]; GAME.switchStance('niman', true); G.stance = 'niman';
    G.sbFoeForm = 'djemso'; G.sbFoeRank = 'knight'; GAME.spawnEnemy('acolyte', T.P().clone().set(0, 0, 3)); const e = window.E = enemies.at(-1); G.sbFoeForm = G.sbFoeRank = null; e.hp = e.maxHp = 1e4; e.gearCd = 1e9; e.home = { x: 0, z: 2.6 };
    for (const id of ['overlay', 'sandbox', 'sbpanel', 'sb-panel', 'banner']){ const el = document.getElementById(id); if (el) el.style.display = 'none'; }
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'body *{visibility:hidden !important} canvas, .shot{visibility:visible !important}' }));
    const d = document.createElement('div'); d.className = 'shot'; d.textContent = say; d.style.cssText = 'position:fixed;left:0;right:0;bottom:12px;text-align:center;font:600 16px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 8px #000;z-index:99999'; document.body.appendChild(d);
    window.FACE = () => { const p = e.group.position; G.yaw = Math.atan2(p.x - T.P().x, p.z - T.P().z); player.stam = 100; };
    window.ACT = { n: 0, yours(){ if (this.n === 10) T.down(); if (this.n === 30) T.up(); }, theirs(){ player.blockHeld = true; },
      parry(){ if (e.state === 'strike' && !e.struck && !this.p){ this.p = 1; player.parryT = 0.3; player.parryOpen = 0.3; } if (this.p && ++this.p === 14){ T.down(); T.up(); } },
      cutoff(){ if (this.n === 8){ GAME.keys.a = true; T.down(); T.up(); } if (this.n === 12) GAME.keys.a = false; } };
    if (shot === 'yours'){ T.until(() => e.state !== 'spawn', 400); e.aiHold = true; e.dp.dodge = 0; T.step(60, FACE); e.group.position.set(0, 0, 2.4); T.put(0, 0); e.posture = 0; return true; }
    return T.until(() => e.plan && e.plan.heavy && e.state === 'windup', 12000, () => { FACE(); e.breath = 1e3; e.posture = 0; e.heavyNext = 0; if (Math.hypot(T.P().x, T.P().z) > 6){ T.put(0, 0); e.group.position.set(0, 0, 3); } });
  }, [shot, SAY[shot]]);
  const tmp = path.join(OUT, '.' + shot); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  for (let i = 0; found && i < 2.2 * FPS; i++){
    await page.evaluate((shot) => {
      T.step(3, () => { FACE(); ACT.n++; ACT[shot](); });
      // from the side, both of them in the picture
      const a = T.P(), b = E.group.position, c = GAME.camera, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, d = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d, bx = (b.x - a.x) / d, bz = (b.z - a.z) / d;
      c.position.set(x + nx * 4.4 - bx * 1.2, 2.1, z + nz * 4.4 - bz * 1.2); c.lookAt(x, 1.35, z); c.updateMatrixWorld(); __drawn(() => GAME.gfx.composer.render());
    }, shot);
    await page.screenshot({ path: path.join(tmp, String(i).padStart(3, '0') + '.png') });
  }
  await page.close(); if (!found){ console.log(shot + ': it never struck a heavy'); continue; }
  const gif = path.join(OUT, shot + '.gif'), src = ['-framerate', String(FPS / 2), '-i', path.join(tmp, '%03d.png')];   // (at half speed)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...src, '-lavfi', 'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif]); console.log(gif);
  if (!process.env.KEEP) rmSync(tmp, { recursive: true, force: true });
}
await browser.close(); for (const e of errors.slice(0, 3)) console.log('page error: ' + e.slice(0, 400));
