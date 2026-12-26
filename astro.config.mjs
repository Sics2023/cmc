import { defineConfig } from 'astro/config';
import devAdmin from './tools/dev-admin.mjs';
import htaccess, { redirects } from './tools/htaccess.mjs';

// while developing, pages are made on request, so changes in the dashboard show at once; `npm run build` writes ready-made pages
const dev = process.argv.includes('dev');

export default defineConfig({
  site: 'https://cmcpros.in',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'never' },
  ...(dev ? { output: 'server', session: { driver: 'null' } } : { redirects }),
  integrations: [htaccess(), devAdmin()],
  vite: { server: { watch: { ignored: ['**/.cms/**', '**/dist-server/**'] } } },
});
