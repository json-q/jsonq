import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import netlify from "@astrojs/netlify";
import sitemap from "@astrojs/sitemap";
import {
  transformerNotationDiff,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, svgoOptimizer } from "astro/config";
import { loadEnv } from "vite";
import config from "./astro-paper.config";
import { rehypeInlineToc } from "./src/plugins/rehypeInlineToc";
import { rehypeTableWrapper } from "./src/plugins/rehypeTableWrapper";
import { transformerFileName } from "./src/utils/transformers/fileName";

// Only optimize image in netlify
const isNetlify = process.env.IN_NETLIFY !== "false";

// .env vars are not auto-loaded into `import.meta.env` while evaluating
// astro-paper.config.ts from the config loader, so load them explicitly.
// https://github.com/withastro/astro/issues/12667
const env = loadEnv(process.env.NODE_ENV || "", process.cwd(), "");

// https://astro.build/config
export default defineConfig({
  site: env.PUBLIC_SITE_URL || config.site.url,
  integrations: [mdx(), sitemap()],
  devToolbar: {
    enabled: false,
  },
  markdown: {
    // rehypeInlineToc replaces remark-toc + remark-collapse: a "## Table of contents"
    // heading still renders as a collapsed list, but no longer enters the outline,
    // so it can't show up in the layout TOC (features.toc).
    // rehypeHeadingIds must come first: it assigns heading ids and, because unified
    // runs a plugin only once, is also where Astro collects `headings`.
    // rehypeTableWrapper lets wide tables scroll inside the post on small screens.
    processor: unified({
      rehypePlugins: [rehypeHeadingIds, rehypeInlineToc, rehypeTableWrapper],
    }),
    shikiConfig: {
      // For more themes, visit https://shiki.style/themes
      themes: { light: "min-light", dark: "night-owl" },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerFileName({ style: "v2", hideDot: false }),
        transformerNotationHighlight(),
        transformerNotationWordHighlight(),
        transformerNotationDiff({ matchAlgorithm: "v3" }),
      ],
    },
  },
  image: {
    responsiveStyles: true,
  },
  vite: {
    plugins: [tailwindcss()],
  },
  experimental: {
    svgOptimizer: svgoOptimizer(),
  },
  adapter: process.env.NODE_ENV !== "development" && isNetlify ? netlify() : undefined,
});
