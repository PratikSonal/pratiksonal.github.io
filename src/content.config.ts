import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per case study in src/content/work.
const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    org: z.string(),
    order: z.number(),
    metric: z.string(),
    metricLabel: z.string(),
    summary: z.string(),
    tech: z.array(z.string()),
    art: z.string(), // ASCII illustration, kept NDA-safe: never a screenshot
    artLabel: z.string(), // what the illustration shows, for screen readers
    draft: z.boolean().default(false),
  }),
});

export const collections = { work };
