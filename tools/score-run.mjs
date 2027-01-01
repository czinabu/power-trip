// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SCORE WITHOUT A BROWSER: runs the real src/audio/music.js against a clock that only moves when told, with silent stand-ins for
// the instruments, so an hour of play can be read in a second or two. tools/score-hours.mjs plays whole sittings through it.
//   const run = await scoreRun();  run.play(seconds, each)  run.heard  → every phrase that started: { at, where, tune, notes }
import { build } from 'rolldown';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const STUBS = {
  'audio/engine.js': `export const AE = { ready: true, vol: { music: 1 }, bus: { music: null }, noise: {} }; export const bufferOf = () => null, hush = () => {};`,
  'audio/writer.js': `export const write = () => {};`,
  'audio/sfx.js': `export const S = new Proxy({}, { get: () => () => {} });`,
  'audio/saber.js': `export const BLADE_AUDIO = { lock: null };`,
  'audio/orchestra.js': `export const ORCH = { ready: true, pending: false, init(){}, notes: [], note(k, t, f, d, g){ this.notes.push([k, t, f, d, g]); } };`,
  'enemies/patrol.js': `export const unaware = () => false;`,
};
export async function scoreRun(){
  const dir = mkdtempSync(join(tmpdir(), 'score-'));
  const mod = `export { MUSIC } from ${JSON.stringify(root + 'src/audio/music.js')}; export { ORCH } from ${JSON.stringify(root + 'src/audio/orchestra.js')}; export { shared, G, player, enemies } from ${JSON.stringify(root + 'src/state.js')};`;
  await build({ input: 'entry', cwd: root, logLevel: 'silent', platform: 'node',
    plugins: [{ name: 'stubs', resolveId: id => id === 'entry' ? '\0entry' : null,
      load(id){ if (id === '\0entry') return mod; const k = Object.keys(STUBS).find(s => id.replace(/\\/g, '/').endsWith('/src/' + s)); return k ? STUBS[k] : null; } }],
    output: { file: join(dir, 'score.mjs'), format: 'esm', codeSplitting: false } });

  // the browser it expects: a page with nothing on it, a store, a clock. What music.js builds out of the clock makes no sound
  const store = {}, page = { open: false };
  globalThis.window = globalThis;
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
  globalThis.document = { querySelector: () => page.open ? {} : null, getElementById: () => null, addEventListener(){}, createElement: () => ({ getContext: () => null, style: {} }) };
  const later = globalThis.setTimeout, tick = globalThis.setInterval; let loop = null;
  globalThis.setInterval = f => { loop = f; return 0; }; globalThis.setTimeout = f => { f(); return 0; };
  const nothing = () => new Proxy(function(){}, { get: (o, k) => k === Symbol.toPrimitive ? () => 0 : k === 'value' ? 0 : nothing(), set: () => true, apply: () => nothing() });
  const AC = new Proxy({ currentTime: 0, sampleRate: 48000, state: 'running' }, { get: (o, k) => k in o ? o[k] : () => nothing() });
  const { MUSIC, ORCH, shared, G, player, enemies } = await import(pathToFileURL(join(dir, 'score.mjs')).href);
  rmSync(dir, { recursive: true, force: true });
  shared.AC = AC; G.mode = 'menu'; G.hero = 'jedi'; G.chapter = -1; player.group = { position: { x: 0, y: 0, z: 0 } };

  const run = { MUSIC, ORCH, G, player, enemies, shared, page, heard: [], clock: 0,
    place(k, sound){ shared.placeLayout = k; MUSIC.setPlace(k, sound || 'plains'); },
    foes(n, far = 5, o = {}){ enemies.length = 0; for (let i = 0; i < n; i++) enemies.push({ t: {}, hp: 100, maxHp: 100, dp: o.dp ? {} : null, ...o, group: { position: { x: far, y: 0, z: 0 } } }); },
    boss(id, phase = 1){ shared.finale = id ? { hp: 100, maxHp: 100, fin: { def: { id }, phase } } : null; },
    // plays on for `secs`; each(t) may move the game on
    play(secs, each){ const end = run.clock + secs, from = run.clock;
      while (run.clock < end){ run.clock += 0.1; AC.currentTime = run.clock; if (each) each(run.clock - from); MUSIC.updateState(); loop();
        const d = MUSIC.debug();
        if (d.phrase !== run.last || d.section !== run.sec || d.palette !== run.pal){ run.last = d.phrase; run.sec = d.section; run.pal = d.palette;
          const p = run.heard[run.heard.length - 1]; if (p) p.secs = run.clock - p.at;
          run.heard.push({ at: run.clock, section: d.section, palette: d.palette, form: d.form, n: d.at, villain: d.villain, scene: d.section === 'film' ? d.scene : null, hero: d.hero, tune: d.tune, secs: 0, from: ORCH.notes.length }); }
      }
      const p = run.heard[run.heard.length - 1]; if (p) p.secs = run.clock - p.at; },
    done(){ globalThis.setInterval = tick; globalThis.setTimeout = later; } };
  MUSIC.init();
  return run;
}
