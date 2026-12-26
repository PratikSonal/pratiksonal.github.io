# pratiksonal.github.io

Pratik Sonal's portfolio: sculptures drawn in small squares, built to be readable in under a second on slow 4G.

## Stack

- Astro 7, static output, TypeScript in strict mode, no UI framework
- Plain CSS: tokens in `src/styles/global.css`, page styles next to the markup
- WebGL2 for the sculptures, drawn in a worker so scrolling stays smooth
- Hanken Grotesk and Geist Mono, cut down to the characters the site uses

## Getting started

Needs Node 22 (`.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:4321
npm run verify     # types, build, size budget
```

## Where things live

```
src/
  pages/           index (the whole home page), work/[id] (case studies), 404
  data/            site.ts: name, links, description; drawings.ts: the six machines
  content/work/    one .md per case study; hidden while `draft: true`
  scripts/         figures.ts: the sculptures; plinth.ts: draws them in a worker
  styles/          global.css
public/            résumé, fonts, favicon
scripts/           check-size.mjs
```

Comments inside the shader strings in `figures.ts` are sent to visitors, so keep notes outside them.

## Budgets

GitHub Actions fails if any of these breaks:

- Lighthouse on mobile: performance 95 or more; accessibility, best practices and SEO 100
- Largest Contentful Paint 1.0 s or less, CLS 0.01 or less, TBT 100 ms or less
- Each HTML page 14 KB or less with Brotli

## Deploy

`npm run deploy` checks and builds the site, then publishes `dist` to the `gh-pages` branch.
