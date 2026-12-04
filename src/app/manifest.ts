import type { MetadataRoute } from 'next'
import { profile } from '@/data/profile'
import { siteDescription } from '@/lib/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: profile.name,
    short_name: profile.initials,
    description: siteDescription,
    start_url: '/',
    display: 'standalone',
    background_color: '#f2f2f7',
    theme_color: '#007aff',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  }
}
