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
| Colours, fonts, shadows | `src/styles/theme.css` (pink, sky and violet), `src/styles/v3.css` (cards, collages, presenter, heroes; loaded last) |
| Code-drawn UI mockups | `src/components/Mockup.astro`, `src/styles/mockup.css` |
| Home page guide robot | `src/components/Robot.astro` |
| 3D scenes | `public/v2/`, rendered with Blender from `tools/scenes.py` + `tools/scenes-pink.py` |
| 3D icons (transparent) | `public/v2/i/`, rendered with Blender from `tools/icons3d.py` |
| 3D compositions (fallback pictures) | `public/v2/k/`, rendered with Blender from `tools/comps3d.py` |
| Stock photos and cut-outs | `public/v2/s/`, `public/v2/c/`; all CC0 from Wikimedia Commons, sources in `tools/photo-sources.json` |

URLs match the current site, so existing links and search rankings carry over.

## Before going live: connect the forms

Copy `.env.example` to `.env` and set `PUBLIC_FORM_ENDPOINT` to any service that accepts a JSON POST (Formspree, FormSubmit, your CRM, your own API). Until then, a form opens the visitor's email app with the message filled in and addressed to dipeeka@cmcpros.in.
