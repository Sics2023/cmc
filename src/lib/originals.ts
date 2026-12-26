/** The website as it was built, one document per page, post and setting. The server puts it into the database (server/mysql.mjs),
 *  so everything can be seen there, and "back to the original" has something to go back to. */
import { BASE_PAGES, BASE_POSTS, BASE_SITE, BASE_TAX } from './data';
import { ARCHIVE_NOTES } from './extra';
import { homeDefaults } from './home';
import { BASE_SEO } from './seo';
export const originals = (): Record<string, unknown> => ({
  home: homeDefaults(), site: { ...BASE_SITE, archive: ARCHIVE_NOTES }, tax: BASE_TAX, seosite: BASE_SEO.site, business: BASE_SEO.business,
  ...Object.fromEntries(BASE_PAGES.filter((p) => p.slug !== 'index').map((p) => [`page/${p.slug}`, p])), ...Object.fromEntries(BASE_POSTS.map((p) => [`post/${p.slug}`, p])),
  ...Object.fromEntries(Object.entries(BASE_SEO.pages).map(([p, s]) => [`seo${p}`, s])),
});
