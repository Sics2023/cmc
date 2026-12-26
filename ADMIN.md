# The dashboard

Address: `https://cmcpros.in/admin/` (on your own computer: `http://localhost:4321/admin/`)

Sign in with Google, change something, look at it in the preview, press **Save & publish**. It is on the website at once. Nothing has to be built or uploaded again.

What you can change: the hero slider and every other part of the home page, all pages, blog posts, categories and tags, pictures, the menu, footer and pop-ups, and all SEO. Enquiries from the forms arrive under **Enquiries**.

## Switch it on (once)

The dashboard needs the website to run as a **Node.js app** on Hostinger, a **MySQL database**, and a **Google client ID**.

### 1. Make the database

1. hPanel → your website → **Databases** → **Management** → create a MySQL database.
2. Write down the database name, the user name and the password (Hostinger adds something like `u123456789_` in front of both names).

The tables are made by the website on its first start. You don't need to import anything.

### 2. Make the Google client ID

1. Open <https://console.cloud.google.com/> and make a project (any name).
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in the name and your email address, then **Publish app**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
4. Under **Authorised JavaScript origins** add each address you use, without a slash at the end:
   - `https://cmcpros.in`
   - `https://www.cmcpros.in`
   - your Hostinger test address, if you have one
   - `http://localhost` and `http://localhost:4321` (only to try it on your computer)
5. Copy the **Client ID**. It ends in `.apps.googleusercontent.com`. The client secret is not needed.

### 3. Run the website as a Node.js app

hPanel → **Websites → Add website → Node.js web app** → choose the GitHub repository. Then:

| Setting | Value |
| --- | --- |
| Branch | `main` |
| Node version | 22 (or 24) |
| Build command | `npm run build` |
| Start command | `npm start` |
| Entry file | `server.mjs` |

### 4. Environment variables

Add these on Hostinger, never in the code: the GitHub repository is public.

| Name | Value |
| --- | --- |
| `DB_HOST` | `127.0.0.1` |
| `DB_NAME` | the database name |
| `DB_USER` | the database user |
| `DB_PASSWORD` | the database password |
| `GOOGLE_CLIENT_ID` | the client ID from step 2 |
| `ADMIN_EMAILS` | the Google addresses that may sign in, separated by commas |

Optional: `SMTP_USER` and `SMTP_PASSWORD`, a Hostinger mailbox that emails you every enquiry (to the addresses under **Menu & footer → Phone, WhatsApp & email**). With another mail provider also `SMTP_HOST` and `SMTP_PORT`.

Restart the app, open `/admin/`, sign in, and look at **Setup**: every line should be green.

## Good to know

- **Someone new, or someone who leaves:** change `ADMIN_EMAILS` and restart. A removed address is out at once.
- **A mistake:** **History** has every save. "Go back to this" restores the website as it was then. **Original** on a page brings back the text the website was built with.
- **A backup:** History → Download a backup (texts and settings). For everything, pictures and enquiries included, use phpMyAdmin → Export.
- **If the database is down,** the website stays online with the last content; only saving waits.
- **Without the Node.js app** (plain hosting with only the `dist` folder) the website works as before, but without the dashboard.

## The tables in phpMyAdmin

| Table | What is in it |
| --- | --- |
| `cmc_content` | every page, post, SEO entry and setting, one row each, as JSON in `value` |
| `cmc_history` | what each save changed, when, and by whom |
| `cmc_media` | uploaded pictures and PDFs |
| `cmc_enquiries` | messages from the forms |
| `cmc_not_found` | addresses visitors did not find (kept for 90 days) |

You can edit `value` by hand; it shows on the website within half a minute. The dashboard is safer: a missing comma makes the row unreadable, and the original text is shown instead.

## SEO in the dashboard

- **Overview:** a score for the whole website and where to start.
- **Pages & scores:** for each page the score, title, description, main keyword, reading check, canonical address, index / follow, sitemap, extra meta tags, structured data (service, FAQ, product, job, event, video…) and how it looks when shared.
- **Quick edit:** all titles, descriptions and keywords in one list.
- **Site check:** broken links, double titles, pages nothing links to, short pages.
- **Pictures:** pictures without a description (alt text).
- **Redirects** and **404 log:** send old addresses to the right page.
- **Patterns:** titles for new posts, pages and categories.
- **Business, Tracking, Sitemap & robots:** details for Google Maps and search, Search Console, Analytics, Tag Manager, Meta Pixel, robots.txt, IndexNow.

The score is advice based on common rules. A high score does not promise a place in Google.

## For developers

- `src/admin/` the dashboard (Preact) · `server/` sign-in, saving, uploads, enquiries · `server.mjs` the web server
- `npm run build` makes `dist/` (ready-made pages) and `dist-server/` (the same pages as code). The server sends the ready-made ones until something has been saved, and falls back to them if a page fails.
- `npm run dev` without a database keeps changes in `.cms/`. "Try it on this computer" signs you in without Google; that button exists only there.
- Saved documents lie on top of the built-in content in `src/data/`: see `src/lib/content.ts`.
