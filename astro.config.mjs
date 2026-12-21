import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cmcpros.in',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'never' },
});
