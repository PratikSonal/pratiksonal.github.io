// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Change to the custom domain once it is set up on Cloudflare Pages.
  site: 'https://pratiksonal.github.io',
  output: 'static',
  build: {
    // CSS ships inside each HTML file: no render-blocking stylesheet request.
    inlineStylesheets: 'always',
  },
  // Inline the small client bundle too: nothing but the HTML before first paint.
  vite: { build: { assetsInlineLimit: 40 * 1024 } },
  // Prefetching is done by native Speculation Rules in Base.astro: no client JS needed.
});
