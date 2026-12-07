import { defineConfig } from 'astro/config';

// Published to GitHub Pages from the gh-pages branch (built locally, no Actions minutes).
export default defineConfig({
  site: 'https://selcukozdemir23.github.io',
  base: '/librewake',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
});
