# FORA Restoration — website

Marketing site for FORA Restoration (exterior building restoration, New York City). Built from the Figma
"V4 – Bryant" design (desktop 1440 + mobile 390). Home page first; inner pages follow.

- **Stack:** Astro (static output) + plain CSS. No client framework, no tracking, no third-party scripts.
- **Server:** `server.mjs` — zero-dependency Node static server with strict security headers
  (CSP without `unsafe-inline`, HSTS behind HTTPS, nosniff, frame-deny, referrer and permissions policies),
  path-traversal guard, gzip/brotli, long-cache for hashed assets, `/healthz` endpoint.
- **Forms:** [FormSubmit](https://formsubmit.co) — no API key, no database. Lead notifications are emailed to
  `nayem.adsmanager@gmail.com` (`LEAD_EMAIL` in `src/data/site.ts`), with photo attachments.

## Pages
| Route | Figma |
|---|---|
| `/` | V4 – Bryant / Home (Desktop 19:27, Mobile 29:5) |
| `/thank-you/` | form success page (noindex) |

## Placeholders to replace (client assets)
- Hero film: replace `src/assets/video/hero-desktop.mp4` (768px and wider) or `hero-mobile.mp4` (phones), and save each film's first frame as `src/assets/photos/hero-desktop-frame.jpg` / `hero-mobile-frame.jpg` so the film starts without a jump.
- Team portraits, supplier logos, testimonials, stats (`[00]`), licence / insurance / warranty text, social links:
  every bracketed `[...]` value on the page.

## Local development
```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # outputs dist/
npm start            # serves dist/ on http://localhost:8080 (production server)
npm run check:links  # checks every internal link/image in dist/
```
Requires Node 22.23.4+ (pinned in `.node-version`).

## Deploy on Railway
1. Railway → **New Project → Deploy from GitHub repo** → pick this repo.
2. Railway detects Node automatically. Build command `npm run build`, start command `npm start`
   (both are already the defaults from `package.json`; set them explicitly under *Settings → Deploy* if needed).
3. *Settings → Networking → Generate Domain* (or add the client's custom domain).
4. *Variables* → add `SITE_URL` = the final public URL, e.g. `https://www.yourdomain.com` (no trailing slash),
   then redeploy. It is used for canonical tags, Open Graph, `sitemap.xml` and `robots.txt`.
   If unset, the Railway-generated domain (`RAILWAY_PUBLIC_DOMAIN`) is used.
5. Optional: *Settings → Deploy → Healthcheck Path* = `/healthz`.

## Activate the estimate form (one time)
1. Deploy, open the site and send one test estimate.
2. FormSubmit emails **nayem.adsmanager@gmail.com** an activation link — click it (check spam).
3. From then on every request arrives in that inbox. Optional: FormSubmit then shows a random alias for the
   address; put it in place of `LEAD_EMAIL` (`src/data/site.ts`) so the address isn't in the page source.

Notes: the honeypot field `_honey` filters bots; FormSubmit's CAPTCHA is off (`_captcha=false`) for conversion —
set it to `true` in `src/components/FormHiddenFields.astro` if spam becomes a problem. Photo uploads are limited
client-side to 5 images / 10 MB.

## Editing content
- Business facts (phone, email, address, services, boroughs, nav): `src/data/site.ts`
- Design tokens and type scale: `src/styles/global.css`
- Shared components: `src/components/` · page sections: `src/components/<page>/` · pages: `src/pages/`
- Photos: `src/assets/photos/` (Astro generates AVIF/WebP at build time)
