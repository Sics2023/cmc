# Curiousmind Consulting website

A static site built with [Astro](https://astro.build), GSAP and Lenis. The words come from cmcpros.in; the design, artwork and code are new.

## Run it

```
npm install
npm run dev       # http://localhost:4321
npm run build     # writes the finished site to dist/
npm run preview   # serves dist/
```

`dist/` is plain HTML, CSS and JS, so it can be hosted anywhere (Netlify, Vercel, Cloudflare Pages, cPanel).

## Where things are

| What | Where |
| --- | --- |
| Page text | `src/data/pages.json` |
| Blog posts | `src/data/posts.json` |
| Menu, footer, contact links | `src/lib/data.ts` |
| Colours and artwork per subject | `src/lib/art.ts` |
| Page layouts for each kind of content | `src/components/Section.astro`, chosen in `src/lib/layout.ts` |
| Which image goes where (every image used once, site-wide) | `src/lib/pool.ts` |
| Hero compositions (mockup, cut-out person, photo stacks, full photo) | `src/components/PageHero.astro` |
| Icons and the words that pick them | `src/lib/icons.ts` |
| Two-tone headings | `src/lib/tone.ts` |
| Animated topic scenes (search results, magnifier, growth chart) | `src/components/Scene.astro` |
| Footer live chart and social reactions | `src/scripts/footviz.js` |
| Hero descriptions added for Contact, Blog and archives (not from cmcpros.in) | `src/lib/extra.ts` |
| Home hero slides (people over pastel shapes; slide timing in `src/scripts/trivision.js`) | `src/pages/index.astro` |
| All other motion | `src/scripts/main.js`, `src/scripts/v3.js` (reveals, scroll presenter, typed hero labels) |
| Site images | `public/media/` |
| Brand colours (black, gold, white) | `src/styles/brand.css` (loaded last); `src/middleware.ts` gives each section a black (`dim`) or white (`lit`) ground |
| Poppins (the brand font) | `src/styles/fonts.css` |
| Shadows, layout details | `src/styles/theme.css`, `src/styles/v3.css` (cards, collages, presenter, heroes) |
| Code-drawn UI mockups | `src/components/Mockup.astro`, `src/styles/mockup.css` |
| Home page guide robot | `src/components/Robot.astro` |
| 3D scenes | `public/v2/`, rendered with Blender from `tools/scenes.py` + `tools/scenes-pink.py` |
| 3D icons (transparent) | `public/v2/i/`, rendered with Blender from `tools/icons3d.py` |
| 3D compositions (fallback pictures) | `public/v2/k/`, rendered with Blender from `tools/comps3d.py` |
| Stock photos and cut-outs | `public/v2/s/`, `public/v2/c/`; all CC0 from Wikimedia Commons, sources in `tools/photo-sources.json` |

URLs match the current site, so existing links and search rankings carry over.

## SEO

Everything is in one file, `src/data/seo.json`:

| To change | Edit |
| --- | --- |
| A page's title, description or share picture | `pages` -> the page's address -> `title`, `description`, `image` |
| Keep a page out of Google | add `"noindex": true` to that page |
| Point a page's canonical somewhere else | add `"canonical": "https://..."` to that page |
| Send an old address to a new one (301) | `redirects` |
| Search Console, Bing, Tag Manager, Analytics, Clarity | `site` |
| Address, phone, email, hours, profiles shown to Google | `business` |

A new page or post works without an entry (it uses its own title and description), but it only joins the sitemap once it has one. Update `modified` when a page's content changes.

Built from that file on every build: meta, Open Graph and Twitter tags, schema.org data (`src/lib/seo.ts`), `sitemap_index.xml`, `feed.xml`, `llms.txt` and `.htaccess` (redirects, caching, 404; `tools/htaccess.mjs`). Tracking runs only on cmcpros.in. Share pictures (1200x630) are in `public/og/`.

## Before going live: connect the forms

Copy `.env.example` to `.env` and set `PUBLIC_FORM_ENDPOINT` to any service that accepts a JSON POST (Formspree, FormSubmit, your CRM, your own API). Until then, a form opens the visitor's email app with the message filled in and addressed to dipeeka@cmcpros.in.
