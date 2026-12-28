// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOM BETWEEN PEOPLE IN A SCENE (game/blocking.js keepApart) on the BUILT game, stepped by hand with the drawing off:
//   · a duel's entrance, a boss's and a parting scene, started with the hero on the speaker's mark and all round it: on Darth
//     Kharel's dais (its stairs used to leave the hero inside him) and on an ordinary field
//   · somebody brought right up against the hero in the middle of a scene is stood off again
//   · a chapter's opening leaves room to everyone in its cast
//   npm run build && npm run smoke:scene-space        (HERO=mando, ONLY=gate-heart)
import { chromium } from 'playwright';
import { steppedPage } from '../stepped-page.mjs';

const hero = process.env.HERO || 'jedi', errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let ok = false;
try {
  const page = await steppedPage(browser, hero, errors);
  for (const id of (process.env.ONLY || 'gate-heart,refuge').split(',')){
    const r = await page.evaluate((id) => {
      const { G, shared, enemies, cutscene: cs } = GAME, need = T.need, objs = GAME.MISSIONS[id].objectives;
      need(T.start(id, objs.findIndex(o => o.kind === 'duel')) && T.until(() => T.foe(), 900), id + ': its duel never began');
      T.step(5); need(!G.cutscene, id + ': a scene is still up');
      const o = T.M().o, at = o.at, foe = T.foe(), y0 = foe.group.position.y; let n = 0, near = 9;
      const check = (what) => { for (const q of cs.gapsNow()){ near = Math.min(near, q.d / q.need); need(q.d > q.need * 0.88, `${id}, ${what}: ${q.d.toFixed(1)} m from the hero, and it should be ${q.need.toFixed(1)}`); } };
      const end = () => { for (let i = 0; i < 5 && G.cutscene; i++) cs.skipScene(); need(!G.cutscene, id + ': a scene that will not end'); };
      const play = {
        duel: () => cs.playDuelIntro({ mid: 'space-' + n, finale: !!o.finale, foe: o.foe, name: o.name, scale: o.scale, at, line: 'x' }),
        parting: () => cs.playScene('cantor-escape', { mark: at }),
        boss(){ foe.group.position.set(at[0], y0, at[1]); return cs.playBossIntro(); },   // (once a visit)
      };
      for (const e of enemies) if (e !== foe) e.group.position.set(400, 0, 400);
      for (const kind of Object.keys(play)) for (let a = 0; a < 8; a++) for (const d of [0.05, 1.2, 2.6]){
        if (kind === 'boss' && (!o.finale || a || d > 1.3 || d < 1)) continue;
        const x = at[0] + Math.sin(a * Math.PI / 4) * d, z = at[1] + Math.cos(a * Math.PI / 4) * d, where = `${kind}, the hero ${d} m off at ${a * 45}°`;
        foe.group.position.set(at[0] + 12, y0, at[1]); T.put(x, z, 0.8); n++;   // (the scene puts them down on what is under them)
        need(play[kind](), `${id}, ${where}: it did not play`);
        for (let k = 0; k < (kind === 'duel' ? (o.finale ? 225 : 150) : 3); k++){ __frame(); check(where); }   // (duel: until the foe has walked up)
        if (kind === 'parting' && !a){   // somebody ends up on top of the hero in the middle of it
          const q = cs.gapsNow()[0]; T.put(q.at[0] + 0.3, q.at[2], q.at[1]); __frame(); __frame(); check(where + ', pressed');
        }
        end();
      }
      return { n, near: +near.toFixed(2) };
    }, id);
    console.log(id, r.n + ' scenes, the nearest at ' + Math.round(r.near * 100) + '% of its distance');
  }
  const cast = await page.evaluate(() => {
    const { G, cutscene: cs } = GAME, seen = [];
    GAME.gate.start(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'gate-heart'), { fresh: true });
    for (let i = 0; i < 300 && !G.cutscene; i++){ const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); G.skillSelect = false; __frame(); }
    T.need(G.cutscene, 'the chapter has no opening');
    for (let i = 0; i < 1500 && G.cutscene; i++){ __frame(); for (const q of cs.gapsNow()){ if (!seen.includes(q.who)) seen.push(q.who); T.need(q.d > q.need * 0.88, `the opening: ${q.who} is ${q.d.toFixed(1)} m from the hero`); } }
    T.need(seen.length, 'nobody was on set in the opening');
    return seen;
  });
  console.log('opening: room to ' + cast.join(', '));
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
} catch(e){ console.error(e.message || e); }
await browser.close();
console.log(ok ? 'SCENE SPACE: OK' : 'SCENE SPACE: FAILED');
process.exit(ok ? 0 : 1);
