// Second build: the same pages, but made on request, so what the dashboard saves is on the website at once.
// The normal build (astro.config.mjs -> dist/) is unchanged and works on its own on any static hosting.
import { defineConfig } from 'astro/config';
import base from './astro.config.mjs';
const adapter = { name: 'cmc-server', hooks: { 'astro:config:done': ({ setAdapter }) => setAdapter({ name: 'cmc-server', entrypointResolution: 'auto', serverEntrypoint: new URL('./server/entry.mjs', import.meta.url), supportedAstroFeatures: { serverOutput: 'stable', staticOutput: 'stable', hybridOutput: 'stable', sharpImageService: 'stable' } }) } };
export default defineConfig({
  ...base, output: 'server', outDir: './dist-server', publicDir: './server/no-public', cacheDir: './node_modules/.astro-server',
  redirects: {}, adapter: { name: adapter.name, hooks: adapter.hooks }, integrations: [],
  session: { driver: 'null' },
});
