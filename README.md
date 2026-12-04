# Ralph Jenrey Loquellano: portfolio

Next.js 16.5 (App Router, React 19, Cache Components, React Compiler), styled with the `apple-agent-ui` Liquid Glass skill and built to the `seo` skill (addyosmani/web-quality-skills, MIT).

**Live:** https://rjportfoliov5.vercel.app

## Screenshots

![Home page in light mode, with the glass sidebar and the Ask box](docs/screenshots/home-light.png)

The Ask box answers questions about Ralph with Gemini, grounded in the résumé data:

![Ask box answering "What has he built with AI?" with thinking and tool rows](docs/screenshots/ask.png)

| Dark mode | Case study |
| --- | --- |
| ![Home page in dark mode](docs/screenshots/home-dark.png) | ![AI video story canvas case study in dark mode](docs/screenshots/case-study-dark.png) |

![Experience section with expandable roles](docs/screenshots/experience.png)

| Mobile | Mobile menu |
| --- | --- |
| <img src="docs/screenshots/mobile-light.png" alt="Home page on a phone" width="300"> | <img src="docs/screenshots/mobile-menu-dark.png" alt="Sidebar menu open on a phone, dark mode" width="300"> |

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Edit content

Everything comes from `src/data/profile.ts` (mirrors the résumé). Pages, metadata, sitemap, JSON-LD and the “Ask” agent all read from it. When content changes, bump `updated` in `src/app/sitemap.ts`.

## Ask (Gemini)

The “Ask about my work” box calls `POST /api/ask`, which sends the question plus the résumé data to Gemini on the server. Set in `.env` locally and in your host’s environment variables:

- `GEMINI_KEY` (required): your Gemini API key. Never exposed to the browser.
- `GEMINI_MODEL` (optional): override the first model tried. Default order: `gemini-3.5-flash`, `gemini-3.8-flash`, `gemini-2.5-flash`; slow or failing models are hedged to the next one.

If Gemini is unavailable, the box falls back to the site’s built-in search answer. There is a best-effort rate limit (10 requests per minute per IP, per server instance); add Vercel’s firewall rate limiting if the endpoint gets abused.

## Before going live

1. Add `GEMINI_KEY` to the production environment.
1. Set `NEXT_PUBLIC_SITE_URL` to your domain (e.g. `https://yourdomain.com`). On Vercel, the production domain is used automatically if it’s unset. Canonicals, sitemap, robots and OG URLs depend on it.
2. Verify the domain in Google Search Console, add the token to `metadata.verification` in `src/app/layout.tsx`, and submit `/sitemap.xml`.
3. Validate a case-study URL in the Rich Results Test, and run Lighthouse.

## SEO in this build

- Static HTML for every page; all content is server-rendered (the Ask agent is an extra, not the only way to see content).
- Unique title, description and canonical per page; Open Graph and Twitter cards; generated OG images per page.
- `robots.txt`, `sitemap.xml`, web manifest, SVG/ICO/Apple icons.
- JSON-LD: `WebSite`, `ProfilePage` and `Person` (with `sameAs` LinkedIn and GitHub) on the home page; `CollectionPage` on `/work`; `CreativeWork` and `BreadcrumbList` on each case study.
- One `h1` per page with a logical heading hierarchy, descriptive link text, visible breadcrumbs, `rel="me"` on profile links.
- Security headers (HSTS, nosniff, frame denial, referrer policy).

## Design system

Tokens, glass recipe, fallbacks (no backdrop-filter, reduced transparency, `data-material="flat"`), spring motion and reduced-motion handling live in `src/app/globals.css`. Icons are generated from the skill’s sprite into `src/lib/icons.ts`.
