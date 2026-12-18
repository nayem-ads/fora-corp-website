import { defineConfig } from 'astro/config';

// Public URL used for canonical links, Open Graph and the sitemap.
// Set SITE_URL in Railway once the custom domain is live, e.g. https://www.example.com
// Railway also exposes RAILWAY_PUBLIC_DOMAIN, used as a fallback.
// Railway does not expose its domain at build time, so production falls back to the live URL.
const site =
  process.env.SITE_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null) ||
  (process.env.RAILWAY_ENVIRONMENT || process.env.NODE_ENV === 'production'
    ? 'https://fora-corp-website-production.up.railway.app'
    : 'http://localhost:8080');

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // Keep every stylesheet and script as an external file so the
    // Content-Security-Policy can stay strict (no 'unsafe-inline').
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
  devToolbar: { enabled: false },
});
