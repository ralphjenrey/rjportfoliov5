'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Icon } from '@/components/Icon'
import { profile, projects } from '@/data/profile'
import type { IconName } from '@/lib/icons'

const sections: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Overview', icon: 'home' },
  { href: '/work', label: 'Work', icon: 'folder' },
  { href: '/#experience', label: 'Experience', icon: 'clock' },
  { href: '/#skills', label: 'Skills', icon: 'wrench' },
  { href: '/#contact', label: 'Contact', icon: 'mail' },
]

function toggleTheme() {
  const root = document.documentElement
  const dark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches
  const next = dark ? 'light' : 'dark'
  root.dataset.theme = next
  try { localStorage.setItem('theme', next) } catch {}
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const mq = matchMedia('(max-width: 899px)')
    const sync = () => setCompact(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  const current = (href: string) => (href === pathname ? 'page' : undefined)

  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <div className="ambient" aria-hidden="true" />
      <div className="app">
        <aside
          id="sidebar"
          className={`sidebar glass glass-strong${open ? ' open' : ''}`}
          aria-label="Site"
          inert={compact && !open}
          onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setOpen(false) }}
        >
          <Link href="/" className="me">
            <span className="avatar" aria-hidden="true">{profile.initials}</span>
            <span className="me-text">
              <strong>{profile.shortName}</strong>
              <span>Product & mobile engineer</span>
            </span>
          </Link>

          <nav aria-label="Sections" className="nav">
            {sections.map((s) => (
              <Link key={s.href} href={s.href} aria-current={current(s.href)}>
                <Icon name={s.icon} />
                <span>{s.label}</span>
              </Link>
            ))}
          </nav>

          <p className="side-h" id="cs-h">Case studies</p>
          <nav aria-labelledby="cs-h" className="nav">
            {projects.map((p) => (
              <Link key={p.slug} href={`/work/${p.slug}`} aria-current={current(`/work/${p.slug}`)}>
                <Icon name="document" />
                <span>{p.title}</span>
              </Link>
            ))}
          </nav>

          <div className="side-foot">
            <a href={profile.links.linkedin} target="_blank" rel="noopener me">LinkedIn</a>
            <a href={profile.links.github} target="_blank" rel="noopener me">GitHub</a>
          </div>
        </aside>
        <div className={`side-scrim${open ? ' show' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

        <div className="main">
          <div className="scroll-edge" aria-hidden="true" />
          <header className="toolbar">
            <button
              className="icon-btn glass press menu-btn"
              aria-label="Open menu"
              aria-controls="sidebar"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name="sidebar" />
            </button>
            <Link href="/" className="title-pill glass press">{profile.shortName}</Link>
            <button className="icon-btn glass press theme-btn" aria-label="Switch light or dark appearance" onClick={toggleTheme}>
              <Icon name="moon" className="i moon" />
              <Icon name="sun" className="i sun" />
            </button>
          </header>
          <main id="content" tabIndex={-1}>{children}</main>
        </div>
      </div>
    </>
  )
}
