// Builds the live page of her clothes: GAME=<a checkout of the game with node_modules> OUT=<folder> <game>/node_modules/.bin/vite build --config <this file>
// As the page of the man's clothes (../../../cloth/page/), whose second thread it shares. first.js is a script of its own: the game's modules are in several files here, and all of them have to come after it.
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import base from '../../../cloth/page/vite.config.mjs';
const here = dirname(fileURLToPath(import.meta.url)), { build } = base;
export default { ...base, build: { ...build, rollupOptions: { ...build.rollupOptions, input: { first: join(here, '../../../cloth/page/first.js'), page: join(here, 'page.js'), worker: build.rollupOptions.input.worker } } } };
