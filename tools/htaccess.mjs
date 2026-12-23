// Writes dist/.htaccess after each build: real 301 redirects, one address per page, caching, 404 page.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const redirects = JSON.parse(readFileSync(new URL('../src/data/seo.json', import.meta.url), 'utf8')).redirects;
export default () => ({ name: 'cmc-htaccess', hooks: { 'astro:build:done': ({ dir }) => {
  const rules = Object.entries(redirects).map(([a, b]) => `RewriteRule ^${a.replace(/^\/|\/$/g, '').replace(/[.]/g, '\\.')}/?$ ${b} [R=301,L]`).join('\n');
  writeFileSync(fileURLToPath(new URL('.htaccess', dir)), `# Made by tools/htaccess.mjs from src/data/seo.json. Edit those, not this file.
ErrorDocument 404 /404.html
Options -Indexes
DirectoryIndex index.html

<IfModule mod_rewrite.c>
RewriteEngine On
# one address: https, without www
RewriteCond %{HTTP_HOST} ^www\\.cmcpros\\.in$ [NC]
RewriteRule ^(.*)$ https://cmcpros.in/$1 [R=301,L]
RewriteCond %{HTTP_HOST} ^cmcpros\\.in$ [NC]
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !=https
RewriteRule ^(.*)$ https://cmcpros.in/$1 [R=301,L]
# WordPress addresses
RewriteRule ^sitemap\\.xml$ /sitemap_index.xml [R=301,L]
RewriteRule ^wp-sitemap.*\\.xml$ /sitemap_index.xml [R=301,L]
RewriteRule ^(comments/)?feed/?$ /feed.xml [R=301,L]
RewriteRule ^(.+)/feed/?$ /$1/ [R=301,L]
RewriteRule ^author/ /blog/ [R=301,L]
RewriteRule ^(blog|category/.+|tag/.+)/page/[0-9]+/?$ /$1/ [R=301,L]
${rules}
</IfModule>

<IfModule mod_headers.c>
# keep the hostinger test address out of Google
SetEnvIfNoCase Host "hostingersite\\.com$" CMC_TEST
Header set X-Robots-Tag "noindex, nofollow" env=CMC_TEST
Header set X-Content-Type-Options "nosniff"
Header set Referrer-Policy "strict-origin-when-cross-origin"
<FilesMatch "\\.(webp|jpg|png|svg|woff2)$">
Header set Cache-Control "public, max-age=2592000"
</FilesMatch>
<FilesMatch "\\.(html|xml|txt)$">
Header set Cache-Control "public, max-age=0, must-revalidate"
</FilesMatch>
</IfModule>

<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript application/json application/xml application/rss+xml image/svg+xml
</IfModule>
AddType image/webp .webp
`);
} } });
