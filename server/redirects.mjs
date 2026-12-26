// Old addresses. The same rules as tools/htaccess.mjs, for when the Node server answers instead of Apache.
const FIXED = [
  [/^\/(sitemap|wp-sitemap.*)\.xml$/, () => '/sitemap_index.xml'], [/^\/(comments\/)?feed\/?$/, () => '/feed.xml'], [/^\/(.+)\/feed\/?$/, (m) => `/${m[1]}/`],
  [/^\/author\//, () => '/blog/'], [/^\/(blog|category\/.+|tag\/.+)\/page\/[0-9]+\/?$/, (m) => `/${m[1]}/`],
];
const slash = (p) => (/\/$|\.\w+$/.test(p) ? p : `${p}/`);
export function redirectFor(path, base, docs) {
  for (const [r, to] of FIXED) { const m = r.exec(path); if (m) return to(m); }
  const p = slash(path), own = docs.redirects ?? {};
  if (p in own) { if (own[p] && own[p] !== p) return own[p]; } else if (base[p]) return base[p];
  // a page or post that was given a new address in the dashboard
  const m = /^\/([a-z0-9/-]+)\/$/.exec(p);
  if (m) for (const kind of ['page/', 'post/']) { const d = docs[kind + m[1]]; if (d && !d.gone && d.slug && d.slug !== m[1]) return `/${d.slug}/`; }
  return p !== path ? p : null;
}
