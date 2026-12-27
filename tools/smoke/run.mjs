// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RUN SMOKE SUITES — several of them, one after another, with the drawing cut to a tenth of the time (tools/smoke/draw-less.mjs).
// Every suite runs even when one fails, and one that is stuck is stopped, so the rest still get their turn. Ends with how long
// each took. GitHub's checks use it (.github/workflows/check.yml).
//   npm run build && node tools/smoke/run.mjs smoke:coop smoke:vexis …
//   DRAW=all draws every frame, as a suite started by hand does · SUITE_MINUTES=20 when a stuck one is stopped
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

const root = fileURLToPath(new URL('../..', import.meta.url)), MINUTES = +(process.env.SUITE_MINUTES || 20);
const scripts = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).scripts, suites = process.argv.slice(2);
const unknown = suites.filter(s => !scripts[s]);
if (!suites.length || unknown.length){ console.error(unknown.length ? 'not in package.json: ' + unknown.join(' ') : 'which suites? node tools/smoke/run.mjs smoke:coop smoke:vexis'); process.exit(1); }
const env = { ...process.env };
if (env.DRAW !== 'all') env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --import ${new URL('./draw-less.mjs', import.meta.url).href}`.trim();

const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`, took = [], bad = [];
for (const s of suites){
  console.log(`::group::${s}`); const t0 = Date.now();
  const ok = await new Promise(done => {
    // (a process group of its own, so that its browsers go with it when it is stopped)
    const p = spawn(scripts[s], { cwd: root, env, shell: true, stdio: 'inherit', detached: true });
    const stuck = setTimeout(() => { console.log(`stopped: still running after ${MINUTES} minutes`); try { process.kill(-p.pid, 'SIGKILL'); } catch(e){} }, MINUTES * 60000);
    p.on('close', code => { clearTimeout(stuck); try { process.kill(-p.pid, 'SIGKILL'); } catch(e){} done(code === 0); });   // (a browser a failed suite left open, too)
  });
  console.log('::endgroup::'); took.push(`${ok ? 'passed' : 'FAILED'} ${clock(Date.now() - t0).padStart(6)}  ${s}`); if (!ok) bad.push(s);
  console.log(took[took.length - 1]);
}
if (suites.length > 1) console.log('\n' + took.join('\n'));
if (bad.length){ console.log(`::error::Failed: ${bad.join(' ')}`); process.exit(1); }
