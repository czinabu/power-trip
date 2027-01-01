import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { wholeState } from './tools/whole-state.mjs';

// Build label shown on the main menu so co-op players can check they run the same build:
// package.json version (the desktop release build passes its own release number) plus the short commit hash (Vercel's env var, else git, else omitted).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
let hash = (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7);
if (!hash) { try { hash = execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { hash = ''; } }
const BUILD_LABEL = 'v' + (process.env.POWER_TRIP_VERSION || pkg.version) + (hash ? ' · ' + hash : '');

// The new man's files (src/player/model/newman/bin) stay beside the page on the web, under names of their own for each version: a visit
// loads the 2 MB its player wears and not all 9, and a tab left open over a new version never gets files its game doesn't know.
const manBeside = {
  name: 'new-man-beside', enforce: 'post',
  config({ build }){
    build.assetsInlineLimit = (file) => !file.endsWith('.bin');
    build.rollupOptions.output.assetFileNames = (a) => (a.names[0] || '').endsWith('.bin') ? 'newman/[name]-[hash][extname]' : '[name]-[hash][extname]';
  },
};

// `npm run build` writes ONE self-contained dist/index.html (all JS + CSS inlined),
// so the built game still opens with a double-click, no server needed.
export default defineConfig({
  define: { __BUILD_LABEL__: JSON.stringify(BUILD_LABEL) },
  plugins: [wholeState(fileURLToPath(new URL('./src', import.meta.url))), viteSingleFile(), process.env.VERCEL && manBeside],
  build: { target: 'es2022' },
});
