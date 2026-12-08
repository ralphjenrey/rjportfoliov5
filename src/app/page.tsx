import Link from 'next/link'
import { Ask } from '@/components/Ask'
import { Footer } from '@/components/Footer'
import { Icon } from '@/components/Icon'
import { JsonLd } from '@/components/JsonLd'
import { experience, profile, projects, skills, getProject } from '@/data/profile'
import { homeGraph } from '@/lib/schema'

export default function Home() {
  return (
    <div className="col">
      <JsonLd data={homeGraph()} />

      <header className="hero" id="top">
        <p className="eyebrow">Application Engineer at KUROFUNE · {profile.location}</p>
        <h1>{profile.name}</h1>
        <p className="role">{profile.role}</p>
        <p className="hero-tag">{profile.tagline}</p>
        <div className="cta">
          <Link className="btn btn-primary press" href="/work">See my work<Icon name="chevron-right" /></Link>
          <a className="btn btn-tinted press" href={`mailto:${profile.email}`}><Icon name="mail" />Email me</a>
        </div>
      </header>

      <Ask />

      <section className="section" id="about" aria-labelledby="about-h">
        <div className="section-head"><h2 id="about-h">About</h2></div>
        <p className="prose">{profile.summary}</p>
      </section>

      <section className="section" id="work" aria-labelledby="work-h">
        <div className="section-head">
          <h2 id="work-h">Selected work</h2>
          <Link href="/work">All case studies</Link>
        </div>
        <ul className="list glass">
          {projects.map((p) => (
            <li key={p.slug}>
              <Link className="list-link" href={`/work/${p.slug}`}>
                <span className="list-body">
                  <strong>{p.title}</strong>
                  <span>{p.summary}</span>
                </span>
                <span className="list-meta">{p.kind}</span>
                <Icon name="chevron-right" className="i chev" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="experience" aria-labelledby="exp-h">
        <div className="section-head"><h2 id="exp-h">Experience</h2></div>
        <p className="lede">The freelance and part-time roles were concurrent client engagements, so some dates overlap.</p>
        <div className="roles glass">
          {experience.map((r, i) => (
            <details key={r.id} className="role" open={i === 0}>
              <summary>
                <h3>{r.title}</h3>
                <span className="org">{r.org}</span>
                <span className="when">{r.dates} · {r.meta}</span>
                <Icon name="chevron-right" className="i chev" />
              </summary>
              <div className="role-body">
                <ul>{r.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
                {r.projects && (
                  <div className="src-chips">
                    {r.projects.map((slug) => {
                      const p = getProject(slug)
                      return p ? (
                        <Link key={slug} className="src-chip press" href={`/work/${slug}`}>
                          <Icon name="document" />{p.title} case study
                        </Link>
                      ) : null
                    })}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="section" id="skills" aria-labelledby="skills-h">
        <div className="section-head"><h2 id="skills-h">Skills</h2></div>
        <div className="skill-groups">
          {skills.map((g) => (
            <div key={g.group}>
              <h3>{g.group}</h3>
              <ul className="tags">{g.items.map((s) => <li key={s} className="tag">{s}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="education" aria-labelledby="edu-h">
        <div className="section-head"><h2 id="edu-h">Education & certifications</h2></div>
        <p className="prose"><strong>{profile.education.degree}</strong></p>
        <p className="lede">{profile.education.school}, {profile.education.city} · {profile.education.honors}</p>
        <ul className="list glass" style={{ marginTop: 16 }}>
          {profile.certifications.map((c) => (
            <li key={c.url}>
              <a className="list-link" href={c.url} target="_blank" rel="noopener">
                <span className="list-body"><strong>{c.name}</strong><span>{c.issuer} certification</span></span>
                <span className="list-meta">Verify</span>
                <Icon name="chevron-right" className="i chev" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" id="contact" aria-labelledby="contact-h">
        <div className="section-head"><h2 id="contact-h">Contact</h2></div>
        <div className="contact-card glass">
          <h3>Let’s build something.</h3>
          <p>Open to product, mobile and full-stack roles and projects. Email is the fastest way to reach me.</p>
          <div className="cta" style={{ marginTop: 0 }}>
            <a className="btn btn-primary press" href={`mailto:${profile.email}`}><Icon name="mail" />{profile.email}</a>
          </div>
        </div>
        <ul className="list glass with-tiles" style={{ marginTop: 12 }}>
          <li>
            <a className="list-link" href={profile.links.linkedin} target="_blank" rel="noopener me">
              <span className="tile" aria-hidden="true"><Icon name="person" /></span>
              <span className="list-body"><strong>LinkedIn</strong><span>Ralph Jenrey Loquellano</span></span>
              <Icon name="chevron-right" className="i chev" />
            </a>
          </li>
          <li>
            <a className="list-link" href={profile.links.github} target="_blank" rel="noopener me">
              <span className="tile" aria-hidden="true"><Icon name="code" /></span>
              <span className="list-body"><strong>GitHub</strong><span>@ralphjenrey</span></span>
              <Icon name="chevron-right" className="i chev" />
            </a>
          </li>
          <li>
            <a className="list-link" href={`tel:${profile.phone}`}>
              <span className="tile" aria-hidden="true"><Icon name="globe" /></span>
              <span className="list-body"><strong>Phone</strong><span>{profile.phoneDisplay}</span></span>
              <Icon name="chevron-right" className="i chev" />
            </a>
          </li>
        </ul>
      </section>

      <Footer />
    </div>
  )
}
