// Builds the live page of her head: GAME=<a checkout of the game with node_modules> OUT=<folder> <game>/node_modules/.bin/vite build --config <this file>
// As the page of the man's clothes (../../../cloth/page/): only what draws and moves her comes along, none of the game's models.
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import base from '../../../cloth/page/vite.config.mjs';
const here = dirname(fileURLToPath(import.meta.url)), { build } = base;
export default { ...base, build: { ...build, rollupOptions: { ...build.rollupOptions, input: { page: join(here, 'page.js') } } } };
