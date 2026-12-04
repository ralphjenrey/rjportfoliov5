import Link from 'next/link'
import { profile } from '@/data/profile'

export function Footer() {
  return (
    <footer className="footer">
      <span>© 2026 {profile.name}</span>
      <span>
        <Link href="/work">Work</Link> · <a href={profile.links.linkedin} target="_blank" rel="noopener">LinkedIn</a> · <a href={profile.links.github} target="_blank" rel="noopener">GitHub</a>
      </span>
    </footer>
  )
}
