# pratiksonal.github.io

Pratik Sonal's portfolio: sculptures drawn in small squares, built to be readable in under a second on slow 4G.

## Stack

- Astro 7, static output, TypeScript in strict mode, no UI framework
- Plain CSS: tokens in `src/styles/global.css`, styles next to the markup they belong to
- WebGL2 for the sculptures, drawn in a worker so scrolling stays smooth
- Hanken Grotesk and Geist Mono, cut down to the characters the site uses

## Getting started

Needs Node 22 (`.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:4321
npm run verify     # types, build, size budget
npm run format     # Prettier
npm run lint       # needs Oxlint: brew install oxlint
```

## Where things live

```
src/
  pages/           index (puts the home page together), work/[id] (case studies), 404,
                   drawings.json (the machines, fetched as the reader gets near)
  components/      one per part of the home page, each with its own styles
  data/            home.ts: projects, machines, jobs; site.ts: name, links, description;
                   drawings.ts: the six machines
  content/work/    one .md per case study; hidden while `draft: true`
  scripts/         home.ts starts everything:
                     stage.ts      which sculpture shows, where, and how it changes
                     plinth.ts     draws the sculptures in a worker
                     figures.ts    the sculptures themselves (shaders)
                     projects.ts, machines.ts, experience.ts    those sections
                     navigation.ts, theme.ts, wheel.ts, clock.ts
                     frame.ts, page.ts    shared by the rest
  styles/          global.css: every page; home.css: shared by the home page's parts;
                   machines.css: sent along with drawings.json
public/            résumé, fonts, favicon
scripts/           check-size.mjs
```

Comments inside the shader strings in `figures.ts` are sent to visitors, so keep notes outside them.

## Budgets

GitHub Actions checks formatting, lint and types, and fails if any of these breaks:

- Lighthouse on mobile: performance 95 or more; accessibility, best practices and SEO 100
- Largest Contentful Paint 1.0 s or less, CLS 0.01 or less, TBT 100 ms or less
- Each HTML page 16 KB or less with Brotli

## Deploy

`npm run deploy` checks and builds the site, then publishes `dist` to the `gh-pages` branch.
