// The website's pages as a function (built by astro.server.config.mjs into dist-server/).
import { createApp } from 'astro/app/entrypoint';
import seo from '../src/data/seo.json';
export { originals } from '../src/lib/originals';
const app = createApp();
export const render = (request) => app.render(request);
export const redirects = seo.redirects;
