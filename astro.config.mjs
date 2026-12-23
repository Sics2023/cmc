import { defineConfig } from 'astro/config';
import htaccess, { redirects } from './tools/htaccess.mjs';

export default defineConfig({
  site: 'https://cmcpros.in',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'never' },
  redirects,
  integrations: [htaccess()],
});
