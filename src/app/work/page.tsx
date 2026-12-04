import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import { Icon } from '@/components/Icon'
import { JsonLd } from '@/components/JsonLd'
import { projects } from '@/data/profile'
import { breadcrumbs, personSchema } from '@/lib/schema'
import { abs } from '@/lib/site'

const description =
  'Case studies by Ralph Jenrey Loquellano: React Native and Flutter mobile apps, payment integrations, AI automation and zero-downtime deployments.'

export const metadata: Metadata = {
  title: 'Work and case studies',
  description,
  alternates: { canonical: '/work' },
  openGraph: { url: '/work', title: 'Work and case studies', description, type: 'website' },
}

export default function WorkIndex() {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        url: abs('/work'),
        name: 'Work and case studies',
        description,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/work/${p.slug}`), name: p.title })),
        },
      },
      breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Work', path: '/work' }]),
      personSchema(),
    ],
  }
  return (
    <div className="col">
      <JsonLd data={graph} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><Icon name="chevron-right" /><span aria-current="page">Work</span>
      </nav>
      <header className="hero" style={{ paddingTop: 28 }}>
        <h1>Work</h1>
        <p className="hero-tag">Products I’ve built and shipped, from mobile apps in Japan to logistics platforms in Europe. Each case study covers what the product does and what I delivered.</p>
      </header>
      <section className="section" aria-label="Case studies" style={{ paddingTop: 32 }}>
        <ul className="list glass">
          {projects.map((p) => (
            <li key={p.slug}>
              <Link className="list-link" href={`/work/${p.slug}`}>
                <span className="list-body">
                  <strong>{p.title}</strong>
                  <span>{p.summary}</span>
                  <span>{p.period ? `${p.client} · ${p.period}` : p.client}</span>
                </span>
                <Icon name="chevron-right" className="i chev" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Footer />
    </div>
  )
}
