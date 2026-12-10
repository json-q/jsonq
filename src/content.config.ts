import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import config from "@/config";

export const BLOG_PATH = "src/blog";

const posts = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
  schema: () =>
    z.object({
      author: z.string().default(config.site.author),
      pubDatetime: z.coerce.date(),
      modDatetime: z.coerce.date().optional().nullable(),
      title: z.string(),
      draft: z.boolean().optional(),
      hideToc: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      description: z.string(),
      // An empty value means "not set", so the site timezone applies.
      timezone: z
        .string()
        .optional()
        .transform((tz) => tz || undefined),
    }),
});

export const collections = { posts };
