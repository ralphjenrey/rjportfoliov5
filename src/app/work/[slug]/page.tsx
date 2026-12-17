import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Footer } from '@/components/Footer'
import { Icon } from '@/components/Icon'
import { JsonLd } from '@/components/JsonLd'
import { experience, getProject, profile, projects } from '@/data/profile'
import { projectGraph } from '@/lib/schema'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = getProject(slug)
  if (!p) return {}
  const url = `/work/${p.slug}`
  return {
    title: `${p.title}: ${p.kind}`,
    description: p.description,
    alternates: { canonical: url },
    openGraph: { type: 'article', url, title: `${p.title} · ${profile.name}`, description: p.description, authors: [profile.name] },
    twitter: { card: 'summary_large_image', title: `${p.title} · ${profile.name}`, description: p.description },
  }
}

function ProjectBreadcrumbs({ title }: { title?: string }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link href="/">Home</Link><Icon name="chevron-right" />
      <Link href="/work">Work</Link>
      {title && <><Icon name="chevron-right" /><span aria-current="page">{title}</span></>}
    </nav>
  )
}

export default function ProjectPage({ params }: Props) {
  return (
    <article className="col">
      <Suspense fallback={
        <>
          <ProjectBreadcrumbs />
          <div className="hero" style={{ paddingTop: 28 }}>
            <p className="hero-tag" role="status">Loading case study…</p>
          </div>
        </>
      }>
        <ProjectContent params={params} />
      </Suspense>
      <Footer />
    </article>
  )
}

async function ProjectContent({ params }: Props) {
  const { slug } = await params
  const p = getProject(slug)
  if (!p) notFound()

  const i = projects.findIndex((x) => x.slug === p.slug)
  const prev = projects[(i - 1 + projects.length) % projects.length]
  const next = projects[(i + 1) % projects.length]
  const role = experience.find((r) => r.projects?.includes(p.slug))
  const streamUrl = p.demo === 'warehouse-stream' ? process.env.WAREHOUSE_STREAM_URL : undefined

  return (
    <>
      <JsonLd data={projectGraph(p)} />
      <ProjectBreadcrumbs title={p.title} />

      <header className="hero" style={{ paddingTop: 28 }}>
        <p className="eyebrow">{p.kind}</p>
        <h1>{p.title}</h1>
        <p className="hero-tag">{p.summary}</p>
        {p.demo === 'warehouse-stream' && (
          streamUrl ? (
            <div className="cta">
              <a className="btn btn-primary press" href={streamUrl}>
                <Icon name="link" /> Open streamed demo
              </a>
            </div>
          ) : <p className="lede">The streamed demo is currently unavailable.</p>
        )}
      </header>

      <dl className="facts glass">
        <div><dt>Client</dt><dd>{p.client}</dd></div>
        {p.period && <div><dt>When</dt><dd>{p.period}</dd></div>}
        {role && <div><dt>Role</dt><dd>{role.title}</dd></div>}
      </dl>

      <section className="section" aria-labelledby="ov-h">
        <div className="section-head"><h2 id="ov-h">Overview</h2></div>
        <p className="prose">{p.overview}</p>
      </section>

      <section className="section" aria-labelledby="del-h">
        <div className="section-head"><h2 id="del-h">What I delivered</h2></div>
        <ul className="plan glass">
          {p.outcomes.map((o) => (
            <li key={o} className="step">
              <span className="check-ring" aria-hidden="true"><Icon name="check" /></span>
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="stack-h">
        <div className="section-head"><h2 id="stack-h">Stack</h2></div>
        <ul className="tags">{p.stack.map((s) => <li key={s} className="tag">{s}</li>)}</ul>
      </section>

      <section className="section" aria-labelledby="more-h">
        <div className="section-head">
          <h2 id="more-h">More work</h2>
          <Link href="/work">All case studies</Link>
        </div>
        <div className="next">
          <Link className="glass press lift" href={`/work/${prev.slug}`}><small>Previous</small><strong>{prev.title}</strong></Link>
          <Link className="glass press lift" href={`/work/${next.slug}`}><small>Next</small><strong>{next.title}</strong></Link>
        </div>
        <div className="cta">
          <a className="btn btn-primary press" href={`mailto:${profile.email}?subject=${encodeURIComponent(`About ${p.title}`)}`}><Icon name="mail" />Talk about a similar project</a>
        </div>
      </section>

    </>
  )
}
