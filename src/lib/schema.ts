import { experience, profile, type Project } from '@/data/profile'
import { abs, siteDescription, siteName, siteUrl } from '@/lib/site'

export const personId = `${siteUrl}/#person`
export const websiteId = `${siteUrl}/#website`

export function personSchema() {
  const current = experience.find((r) => !r.end)
  return {
    '@type': 'Person',
    '@id': personId,
    name: profile.name,
    jobTitle: profile.role,
    description: profile.summary,
    url: abs('/'),
    image: abs('/opengraph-image'),
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Cebu', addressCountry: 'PH' },
    sameAs: [profile.links.linkedin, profile.links.github],
    alumniOf: { '@type': 'CollegeOrUniversity', name: profile.education.school },
    hasCredential: profile.certifications.map((c) => ({
      '@type': 'EducationalOccupationalCredential',
      name: c.name,
      credentialCategory: 'certificate',
      url: c.url,
      recognizedBy: { '@type': 'Organization', name: c.issuer, url: 'https://www.freecodecamp.org' },
    })),
    ...(current ? { worksFor: { '@type': 'Organization', name: current.org } } : {}),
    knowsAbout: ['TypeScript', 'React', 'Next.js', 'React Native', 'Expo', 'Flutter', 'Node.js', 'Laravel', 'PostgreSQL', 'Supabase', 'MongoDB', 'Docker', 'AWS', 'CI/CD', 'Payment integrations', 'Gemini API', 'Generative AI', 'AI agents'],
  }
}

export function homeGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': websiteId, url: abs('/'), name: siteName, description: siteDescription, inLanguage: 'en', publisher: { '@id': personId } },
      { '@type': 'ProfilePage', '@id': `${abs('/')}#profile`, url: abs('/'), name: `${profile.name} portfolio`, isPartOf: { '@id': websiteId }, mainEntity: { '@id': personId }, inLanguage: 'en' },
      personSchema(),
    ],
  }
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  }
}

export function projectGraph(p: Project) {
  const url = abs(`/work/${p.slug}`)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${url}#work`,
        name: p.title,
        headline: p.title,
        description: p.description,
        abstract: p.summary,
        url,
        image: `${url}/opengraph-image`,
        genre: p.kind,
        keywords: p.stack.join(', '),
        author: { '@id': personId },
        creator: { '@id': personId },
        ...(p.client === 'Personal project' ? {} : { sourceOrganization: { '@type': 'Organization', name: p.client } }),
        isPartOf: { '@id': websiteId },
        inLanguage: 'en',
      },
      breadcrumbs([
        { name: 'Home', path: '/' },
        { name: 'Work', path: '/work' },
        { name: p.title, path: `/work/${p.slug}` },
      ]),
      personSchema(),
    ],
  }
}
