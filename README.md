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
| Page layouts for each kind of content | `src/components/Section.astro` |
| Hero billboard (WebGL) | `src/scripts/trivision.js` |
| All other motion | `src/scripts/main.js` |
| Site images | `public/media/` |
| Colours, fonts, shadows | `src/styles/theme.css` (pink, sky and violet; loaded last) |
| Code-drawn UI mockups | `src/components/Mockup.astro`, `src/styles/mockup.css` |
| Home page guide robot | `src/components/Robot.astro` |
| 3D artwork | `public/art/`, rendered with Blender from `tools/scenes.py` + `tools/scenes-pink.py` |

URLs match the current site, so existing links and search rankings carry over.

## Before going live: connect the forms

Copy `.env.example` to `.env` and set `PUBLIC_FORM_ENDPOINT` to any service that accepts a JSON POST (Formspree, FormSubmit, your CRM, your own API). Until then, a form opens the visitor's email app with the message filled in and addressed to dipeeka@cmcpros.in.
