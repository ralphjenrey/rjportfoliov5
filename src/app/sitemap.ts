import type { MetadataRoute } from 'next'
import { projects } from '@/data/profile'
import { abs } from '@/lib/site'

// Bump when content in src/data/profile.ts changes, so lastmod stays truthful.
const updated = new Date('2026-12-04')

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: abs('/'), lastModified: updated, changeFrequency: 'monthly', priority: 1 },
    { url: abs('/work'), lastModified: updated, changeFrequency: 'monthly', priority: 0.8 },
    ...projects.map((p) => ({ url: abs(`/work/${p.slug}`), lastModified: updated, changeFrequency: 'yearly' as const, priority: 0.7 })),
  ]
}
