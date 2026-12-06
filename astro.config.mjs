// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";
import expressiveCode from "astro-expressive-code";
import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { remarkHugoShortcodes } from "./src/utils/remark-hugo-shortcodes";
import { remarkOptimizeImages } from "./src/utils/remark-optimize-images.mjs";

// https://astro.build/config
export default defineConfig({
  adapter: cloudflare({
    imageService: "compile",
    prerenderEnvironment: "node",
  }),
  session: false,
  compressHTML: true,
  devToolbar: { enabled: process.env.PREVIEW_DRAFTS !== "true" },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  image: {
    // Enable image optimization with responsive layout
    layout: "constrained",
    service: {
      entrypoint: "astro/assets/services/sharp",
      config: {
        limitInputPixels: false,
      },
    },
    // Allow remote images from external sources
    remotePatterns: [
      {
        protocol: "https",
        hostname: "static.pocketcasts.com",
      },
    ],
  },
  site: "https://nheer.com",
  redirects: {
    // The listening page used to live under /podcasts.
    "/podcasts": "/listening",
  },
  integrations: [
    expressiveCode({
      themes: ["tokyo-night", "github-light"],
      themeCssSelector: (theme) => {
        // Use tokyo-night for dark mode, github-light for light mode
        if (theme.name === "tokyo-night") return '[data-theme="dark"]';
        if (theme.name === "github-light") return '[data-theme="light"]';
        return `[data-theme="${theme.name}"]`;
      },
    }),
    mdx(),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkHugoShortcodes, remarkOptimizeImages],
      rehypePlugins: [
        rehypeSlug,
        [
          rehypeAutolinkHeadings,
          {
            behavior: "wrap",
            properties: {
              className: ["anchor-link"],
            },
          },
        ],
      ],
    }),
  },
  i18n: {
    defaultLocale: "en",
    locales: ["en", "de"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    define: {
      __BUILD_TEST_DATA__: JSON.stringify(process.env.SITE_TEST_DATA === "true"),
    },
  },
});
