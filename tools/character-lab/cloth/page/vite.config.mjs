// Builds the live page: GAME=<a checkout of the game with node_modules> OUT=<folder> <game>/node_modules/.bin/vite build --config <this file>
// It takes in only what draws him: the game's renderer, materials, ink and saber. Of the game's models only the hilts come along.
import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = process.env.GAME || '/tmp/run/main', here = dirname(fileURLToPath(import.meta.url));
export default {
  root, publicDir: false, logLevel: 'warn', resolve: { dedupe: ['three'] }, define: { __BUILD_LABEL__: '"lab"', __GEAR__: JSON.stringify(readFileSync(join(root, 'src/player/model/gear.glb')).toString('base64')) },
  plugins: [{ name: 'few-models', enforce: 'pre', load(id){ if (/\.(glb|mp3|png|jpg)\?url$/.test(id)) return `export default ${JSON.stringify(/\/gear\.glb/.test(id) ? 'lab-gear.glb' : 'lab-none')}`; } }],
  build: { target: 'es2022', outDir: process.env.OUT || 'dist', emptyOutDir: false, chunkSizeWarningLimit: 9000, rollupOptions: { input: { page: join(here, 'page.js'), worker: join(here, 'worker.js') }, output: { format: 'es', entryFileNames: '[name].js', chunkFileNames: '[name].js' } } },
};
