import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { loadEnv } from 'vite';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import cloudflare from '@astrojs/cloudflare';

const { values } = parseArgs({
  options: { mode: { type: 'string' } }, strict: false, allowPositionals: true,
});
const mode = values.mode || process.env.NODE_ENV || 'development';
const { SITE_URL } = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'SITE_URL');
const site = new URL(SITE_URL || 'http://localhost:4321');
if (!['http:', 'https:'].includes(site.protocol) || site.href !== site.origin + '/') {
  throw new Error('SITE_URL must be an HTTP(S) origin, without a path, credentials, query or fragment.');
}

export default defineConfig({
  site: site.origin,
  output: 'static',
  build: {
    format: 'preserve',
  },
  i18n: {
    defaultLocale: 'zh-CN',
    locales: ['zh-CN', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  adapter: cloudflare({
    platformProxy: {
      enabled: true,
    },
    // Serve prerendered images from dist without requiring Cloudflare Image Transformations.
    imageService: 'compile',
  }),
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ['astro/container', 'node:fs', 'node:path', 'node:url', 'node:crypto', 'node:fs/promises'],
    },
  },
  integrations: [
    {
      name: 'validate-site-url',
      hooks: {
        'astro:config:setup': ({ command }) => {
          if (command === 'build' && (!SITE_URL || site.hostname === 'yourdomain.com')) {
            throw new Error('Set SITE_URL to the blog origin in the build environment or .env.production.');
          }
        },
      },
    },
    react(),
    mdx(),
    sitemap({
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date(),
      i18n: {
        defaultLocale: 'zh-CN',
        locales: {
          'zh-CN': 'zh-CN',
          'en': 'en',
        },
      },
    }),
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    },
  },
});
