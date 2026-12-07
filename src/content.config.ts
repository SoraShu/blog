import { defineCollection } from "astro:content";
import { glob, file } from "astro/loaders";
import { z } from "astro/zod";
import { CONTENT_BLOG_PATH, CONTENT_FRIENDS_PATH } from "@/config/site.config";

const blog = defineCollection({
  // Keep both source files available for URL collision checks, including .md and .mdx siblings.
  loader: glob({ pattern: "**/*.{md,mdx}", base: CONTENT_BLOG_PATH, generateId: ({ entry }) => entry }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    slug: z.string().optional(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string().min(1)).default([]),
    draft: z.boolean().default(false),
    cover: z.string().optional(),
    author: z.string().optional(),
    aiGenerated: z.enum(["translate", "write"]).optional(),
  }),
});

const friends = defineCollection({
  loader: file(CONTENT_FRIENDS_PATH),
  schema: z.object({
    name: z.string(),
    url: z.string().url(),
    avatar: z.string().optional(),
    description: z.string().optional(),
  }),
});

export const collections = { blog, friends };
