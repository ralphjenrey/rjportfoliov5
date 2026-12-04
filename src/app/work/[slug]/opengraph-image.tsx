import { getProject, profile, projects } from '@/data/profile'
import { ogImage, ogSize } from '@/lib/og'

export const alt = 'Case study by Ralph Jenrey Loquellano'
export const size = ogSize
export const contentType = 'image/png'

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = getProject(slug) ?? projects[0]
  return ogImage({
    eyebrow: `Case study · ${profile.shortName}`,
    title: p.title,
    subtitle: p.kind,
    footer: p.stack.slice(0, 4).join(' · '),
  })
}
