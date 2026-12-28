// FREEBLOCK=../freeblock-redesign npx --prefix ../freeblock-redesign vite build -c tools/freeblock-film/vite.config.mjs
import { resolve } from 'node:path';

const here = import.meta.dirname, site = resolve(process.env.FREEBLOCK || resolve(here, '../../../freeblock-redesign'));

export default {
  root: here,
  resolve: { alias: { freeblock: resolve(site, 'src'), three: resolve(site, 'node_modules/three'), n8ao: resolve(site, 'node_modules/n8ao') } },
  publicDir: false,
  build: { outDir: resolve(here, '../../public'), emptyOutDir: false, target: 'es2022', lib: { entry: resolve(here, 'film.js'), formats: ['es'], fileName: () => 'freeblock-film.js' } },
};
