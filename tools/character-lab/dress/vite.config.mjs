// The game, served as it is, plus the lab's own pages: GAME=<a checkout of the game with node_modules> <game>/node_modules/.bin/vite --config <this file> --port 5181
// Nothing in the game's folder is written; the lab's modules import the game's by their own addresses, so both share one copy.
import { readFileSync } from 'node:fs';
const root = process.env.GAME || '/tmp/run/main';
export default { root, server: { fs: { strict: false }, hmr: false, watch: null }, resolve: { dedupe: ['three'] }, define: { __BUILD_LABEL__: JSON.stringify('lab ' + JSON.parse(readFileSync(root + '/package.json', 'utf8')).version) } };
