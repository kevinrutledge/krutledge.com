# krutledge.com

Static engineering hub, interactive ML/systems evaluation apps, slide decks, and technical writing for Kevin Rutledge.

## Architecture

- **Static export:** Next.js App Router (`output: "export"`, `trailingSlash: true`) deployed as static files to Cloudflare Pages.
- **Data contracts:** Zod schemas in `src/contracts/showcase.ts` validate `public/data/*.json` artifacts and `content/` Markdown frontmatter at test and build time.
- **Visualizations & typography:** Responsive SVG ECharts canvases (`src/components/EChartCanvas.tsx`) paired with `Newsreader`, `Geist`, and `Geist Mono`.
- **Discovery & syndication:** `scripts/generate-artifacts.ts` deterministically emits `/feed.xml`, `/feed.json`, `/llms.txt`, `/llms-full.txt`, and `/sitemap.xml`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Overview with live `HeroPreview`, featured case studies, M.S. CS research, and recent writing |
| `/projects/` & `/projects/[slug]/` | Engineering case studies with trade-offs, architecture, interactive evidence, failure audit, and 6-slide deck (`P` or `?present=1`) |
| `/apps/` & `/apps/[slug]/` | Browser apps (`drive-fleet-reliability`, `job-posting-classifier`, `tagmeme`, `agent-patch-features`, `rey-and-finn-apothecary`) plus external live app link (`ffxiv-chocobo-racing-calculator`) |
| `/writing/`, `/writing/[slug]/`, `/notes/` & `/notes/[slug]/` | Technical essays and field notes with KaTeX math scoped per route |
| `/privacy/` & `/terms/` | Plain language privacy disclosures and content/code licensing terms |

## Deployment Notes (Cloudflare Pages)

- Build command: `npm run build`
- Build output directory: `out`
- Set `NEXT_PUBLIC_CONTACT_EMAIL` in Cloudflare Pages build environment variables to inject the live `mailto:` contact address without storing personal email addresses in Git history (defaults to `hello@example.com` locally and in CI).
- Enable **Cloudflare Fonts** (`Speed > Settings > Content Optimization > Cloudflare Fonts`) so web fonts serve first-party under `/cf-fonts/` without browser requests to Google servers. Leave **Scrape Shield > Email Address Obfuscation** **OFF** on Next.js static exports so Cloudflare does not rewrite SSR/SSG HTML into `/cdn-cgi/l/email-protection` spans (which triggers React hydration error `#418`).

## Local Verification

```bash
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:build
```

Architecture decisions live in `docs/adr/`.
