// @ts-check
import { defineConfig } from "astro/config";

// The site lives at https://omkar-pho.github.io/portfolio/ (a GitHub Pages project site), so every URL sits under /portfolio.
export default defineConfig({
  site: "https://omkar-pho.github.io",
  base: "/portfolio",
  vite: {
    build: {
      // the page script carries three.js (about 600 KB minified, the same file the old page loaded from a CDN)
      chunkSizeWarningLimit: 800,
      // ship the CSS as written: the minifier drops the unprefixed backdrop-filter (so Chrome loses the blur behind
      // panels) and reorders declarations, which breaks fallback pairs. GitHub Pages gzips it anyway.
      cssMinify: false,
    },
  },
});
