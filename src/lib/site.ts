import { profile } from '@/data/profile'

// Canonical origin. Set NEXT_PUBLIC_SITE_URL to your production domain (e.g. https://ralphjenrey.dev).
// On Vercel, the production domain is picked up automatically if the variable is not set.
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

export const siteUrl = resolveSiteUrl()
export const siteName = profile.name
export const siteTitle = `${profile.name} · ${profile.role}`
export const siteDescription =
  'Ralph Jenrey Loquellano is a full-stack product and mobile engineer building with TypeScript, Next.js, React Native, Flutter and Supabase, from schema to store release.'

export const abs = (path = '/') => new URL(path, siteUrl).toString()
