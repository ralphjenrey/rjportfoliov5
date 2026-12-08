'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/Icon'
import { experience, profile, projects, skills, type Project } from '@/data/profile'
import type { IconName } from '@/lib/icons'

/* Agent UI over the résumé data (src/data/profile.ts).
   Answers come from Gemini via /api/ask (the key stays on the server). The local planner
   picks the tool rows, source links and the contact sheet, and supplies a fallback answer
   if Gemini can't be reached. Asking to get in touch opens an approval sheet before Mail. */

type Tool = { icon: IconName; label: string; detail: string; done: boolean; open: boolean }
type SourceLink = { href: string; label: string; external?: boolean }
type Turn = {
  id: number
  q: string
  thinking: 'running' | 'done'
  thinkOpen: boolean
  tools: Tool[]
  text: string
  streaming: boolean
  links: SourceLink[]
  thoughtFor: number
  fallback: boolean
}
type Plan = { thought: string; tools: Omit<Tool, 'done' | 'open'>[]; answer: string; links: SourceLink[]; contact?: boolean }

const suggestions = [
  'What has he built with React Native?',
  'Show me payment integration work',
  'Where has he worked?',
  'How can I reach him?',
]

const has = (q: string, re: RegExp) => re.test(q)
const projectLink = (p: Project): SourceLink => ({ href: `/work/${p.slug}`, label: p.title })
const allSkills = skills.flatMap((g) => g.items.map((s) => ({ group: g.group, skill: s })))
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.+#/ ]/g, ' ')

function searchProjects(q: string) {
  const words = norm(q).split(/\s+/).filter((w) => (w.length > 2 || w === 'ai' || w === 'ui') && !['what', 'has', 'him', 'his', 'with', 'the', 'show', 'built', 'work', 'does', 'any', 'and', 'for', 'about', 'tell'].includes(w))
  return projects
    .map((p) => {
      const hay = norm([p.title, p.kind, p.client, p.summary, p.overview, ...p.stack, ...p.keywords, ...p.outcomes].join(' '))
      const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0)
      return { p, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.p)
}

function plan(raw: string): Plan {
  const q = raw.toLowerCase()

  if (has(q, /contact|reach|hire|email|e-mail|touch|available|talk|call|phone|message him/)) {
    return {
      thought: 'They want to get in touch. Contact details are on the page; I’ll offer to start an email.',
      tools: [{ icon: 'person', label: 'Looking up contact details', detail: `email: ${profile.email}\nlinkedin: found\ngithub: found` }],
      answer: `The fastest way to reach Ralph is email at ${profile.email}. He’s also on LinkedIn and GitHub. Want me to start an email for you?`,
      links: [
        { href: profile.links.linkedin, label: 'LinkedIn', external: true },
        { href: profile.links.github, label: 'GitHub', external: true },
      ],
      contact: true,
    }
  }

  if (has(q, /educat|degree|school|college|universit|stud|certif|freecodecamp|course/)) {
    const e = profile.education
    const certs = profile.certifications
    return {
      thought: 'Education and certifications are listed on the résumé.',
      tools: [{ icon: 'document', label: 'Reading education', detail: `degree: ${e.degree}\nschool: ${e.school}\nhonors: ${e.honors}\ncertifications: ${certs.length}` }],
      answer: `Ralph holds a ${e.degree} from ${e.school} in ${e.city}, graduating ${e.honors}. He also holds freeCodeCamp certifications:\n${certs.map((c) => `• ${c.name}`).join('\n')}`,
      links: certs.map((c) => ({ href: c.url, label: c.name, external: true })),
    }
  }

  if (has(q, /experience|worked|work history|career|job|role|compan|employ|where/)) {
    const lines = experience.map((r) => `• ${r.title}, ${r.org} (${r.dates})`).join('\n')
    return {
      thought: 'Summarize roles from newest to oldest, then point to case studies.',
      tools: [{ icon: 'clock', label: 'Reading experience', detail: `roles: ${experience.length}\nmost recent: ${experience[0].org}` }],
      answer: `Ralph is currently an Application Engineer at KUROFUNE in Japan, building Kurofune Passport. Before and alongside that, he freelanced for clients in Europe, Switzerland and the Philippines:\n${lines}`,
      links: [{ href: '/#experience', label: 'Full experience' }, ...projects.slice(0, 2).map(projectLink)],
    }
  }

  const matchedSkills = allSkills.filter(({ skill }) => {
    const base = skill.toLowerCase().split(/[ (]/)[0]
    return base.length > 1 && new RegExp(`(^|[^a-z0-9])${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(q)
  })
  const matchedProjects = searchProjects(q)

  if (matchedProjects.length) {
    const top = matchedProjects.slice(0, 3)
    const skillLine = matchedSkills.length
      ? ` ${matchedSkills[0].skill} is part of his ${matchedSkills[0].group.toLowerCase()} toolkit.`
      : ''
    return {
      thought: 'Search case studies for matching stack and keywords, then rank by relevance.',
      tools: [
        { icon: 'search', label: 'Searching case studies', detail: `query: “${raw}”\nmatches: ${matchedProjects.length}` },
        { icon: 'document', label: `Reading ${top.length === 1 ? top[0].title : `${top.length} projects`}`, detail: top.map((p) => `${p.title}: ${p.stack.slice(0, 4).join(', ')}`).join('\n') },
      ],
      answer: `${top.length === 1 ? 'One project stands out:' : 'Here are the closest matches:'}\n${top.map((p) => `• ${p.title}: ${p.summary}`).join('\n')}${skillLine}`,
      links: top.map(projectLink),
    }
  }

  if (matchedSkills.length || has(q, /skill|stack|tech|language|framework|tool|know|use/)) {
    if (matchedSkills.length) {
      const s = matchedSkills[0]
      return {
        thought: 'No case study mentions it directly, so check the skills list.',
        tools: [{ icon: 'wrench', label: 'Checking skills', detail: `found: ${s.skill}\ngroup: ${s.group}` }],
        answer: `Yes. ${s.skill} is in Ralph’s ${s.group.toLowerCase()} skills. The résumé doesn’t tie it to a specific case study here, but you can see everything he works with below.`,
        links: [{ href: '/#skills', label: 'All skills' }],
      }
    }
    return {
      thought: 'Give the core stack first, then the breadth.',
      tools: [{ icon: 'wrench', label: 'Checking skills', detail: skills.map((g) => `${g.group}: ${g.items.length}`).join('\n') }],
      answer: 'His core stack is TypeScript, React/Next.js, React Native/Expo, Flutter, Node.js/Laravel and Postgres/Supabase. He ships with Docker, AWS, Nginx and GitHub Actions, tests with Jest and Playwright, and has integrated PayMongo, HitPay, Twilio and Odoo. On the AI side he works with Gemini, OpenAI and Claude, AWS Rekognition, and self-hosted video models on Vast.ai GPUs.',
      links: [{ href: '/#skills', label: 'All skills' }],
    }
  }

  return {
    thought: 'Nothing specific matched. Give a short overview and suggest where to look.',
    tools: [{ icon: 'search', label: 'Searching this site', detail: `query: “${raw}”\nmatches: 0, showing overview` }],
    answer: `I couldn’t find that exactly, so here’s the short version: ${profile.summary.split('. ').slice(0, 2).join('. ')}. Try asking about a technology, a project, or his experience.`,
    links: [{ href: '/work', label: 'All work' }, { href: '/#experience', label: 'Experience' }],
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const reduced = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Spinner() {
  return (
    <svg className="spinner" viewBox="0 0 24 24" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="12" y1="3" x2="12" y2="7" transform={`rotate(${i * 30} 12 12)`} stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity={0.1 + (0.9 * (i + 1)) / 12} />
      ))}
    </svg>
  )
}
function DrawCheck() {
  return (
    <svg className="draw-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Done" role="img">
      <circle className="ring" cx="12" cy="12" r="9" />
      <path className="tick" d="M8 12.5l2.7 2.7L16 9.8" />
    </svg>
  )
}

export function Ask() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(false)
  const taRef = useRef<HTMLTextAreaElement>(null)
  const approveRef = useRef<HTMLAnchorElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)
  const alive = useRef(true)

  // Re-arm on every mount: Strict Mode (dev) mounts, unmounts, then mounts again.
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => {
    if (!sheet) return
    approveRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeSheet() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [sheet])

  const update = (id: number, fn: (t: Turn) => Turn) => {
    if (alive.current) setTurns((ts) => ts.map((t) => (t.id === id ? fn(t) : t)))
  }

  function openSheet() {
    lastFocus.current = document.activeElement as HTMLElement
    setSheet(true)
  }
  function closeSheet() {
    setSheet(false)
    lastFocus.current?.focus()
  }

  async function ask(question: string): Promise<string | null> {
    const history = turns
      .filter((t) => t.text && !t.fallback)
      .flatMap((t) => [{ role: 'user', text: t.q }, { role: 'model', text: t.text }])
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history }),
      })
      if (!res.ok) return null
      const data = await res.json()
      return typeof data.answer === 'string' && data.answer ? data.answer : null
    } catch {
      return null
    }
  }

  async function run(q: string) {
    const text = q.trim()
    if (!text || busy) return
    setBusy(true)
    setInput('')
    if (taRef.current) taRef.current.style.height = 'auto'
    const id = Date.now()
    const p = plan(text)
    const fast = reduced()
    const started = performance.now()
    const pending = ask(text)
    setTurns((ts) => [...ts, { id, q: text, thinking: 'running', thinkOpen: false, tools: [], text: '', streaming: false, links: [], thoughtFor: 1, fallback: false }])

    await wait(fast ? 0 : 900)
    update(id, (t) => ({ ...t, thinking: 'done', thoughtFor: Math.max(1, Math.round((performance.now() - started) / 1000)) }))

    for (const tool of p.tools) {
      update(id, (t) => ({ ...t, tools: [...t.tools, { ...tool, done: false, open: false }] }))
      await wait(fast ? 0 : 750)
      update(id, (t) => ({ ...t, tools: t.tools.map((x) => (x.label === tool.label ? { ...x, done: true } : x)) }))
    }

    const writing: Omit<Tool, 'done' | 'open'> = { icon: 'sparkle', label: 'Writing an answer', detail: 'model: Gemini\nsource: résumé data on this site' }
    update(id, (t) => ({ ...t, tools: [...t.tools, { ...writing, done: false, open: false }] }))
    const reply = await pending
    const answer = reply ?? p.answer
    update(id, (t) => ({
      ...t,
      fallback: !reply,
      tools: t.tools.map((x) => (x.label === writing.label ? { ...x, done: true, detail: reply ? writing.detail : 'Gemini was unavailable, so this answer comes from the site’s built-in search.' } : x)),
    }))

    update(id, (t) => ({ ...t, streaming: true }))
    if (fast) {
      update(id, (t) => ({ ...t, text: answer }))
    } else {
      const words = answer.split(' ')
      for (let i = 1; i <= words.length; i++) {
        update(id, (t) => ({ ...t, text: words.slice(0, i).join(' ') }))
        await wait(28)
      }
    }
    update(id, (t) => ({ ...t, streaming: false, links: p.links }))
    if (alive.current) setBusy(false)
    if (p.contact && alive.current) {
      await wait(fast ? 0 : 350)
      openSheet()
    }
  }

  return (
    <section className="ask" aria-labelledby="ask-h">
      <h2 id="ask-h" className="sr-only">Ask about Ralph’s work</h2>

      <div className="thread" aria-live="polite">
        {turns.map((t) => (
          <div key={t.id} className="thread" style={{ margin: 0 }}>
            <p className="user msg-in">{t.q}</p>
            <div className="agent msg-in">
              <div className="proc glass">
                <div>
                  <button
                    className="row"
                    aria-expanded={t.thinkOpen}
                    onClick={() => update(t.id, (x) => ({ ...x, thinkOpen: !x.thinkOpen }))}
                  >
                    {t.thinking === 'running' ? <Spinner /> : <span className="lead"><Icon name="lightbulb" /></span>}
                    <span className={`name${t.thinking === 'running' ? ' shimmer' : ''}`}>
                      {t.thinking === 'running' ? 'Thinking…' : `Thought for ${t.thoughtFor}s`}
                    </span>
                    <Icon name="chevron-right" className="i chev" />
                  </button>
                  {t.thinkOpen && <div className="detail">{plan(t.q).thought}</div>}
                </div>
                {t.tools.map((tool, i) => (
                  <div key={tool.label} className="slide-up">
                    <button
                      className="row"
                      aria-expanded={tool.open}
                      onClick={() => update(t.id, (x) => ({ ...x, tools: x.tools.map((y, j) => (j === i ? { ...y, open: !y.open } : y)) }))}
                    >
                      <span className="lead"><Icon name={tool.icon} /></span>
                      <span className="name">{tool.label}</span>
                      {tool.done ? <DrawCheck /> : <Spinner />}
                      <Icon name="chevron-right" className="i chev" />
                    </button>
                    {tool.open && <div className="detail">{tool.detail}</div>}
                  </div>
                ))}
              </div>
              {(t.text || t.streaming) && (
                <p className="text">
                  {t.text}
                  {t.streaming && <span className="caret" aria-hidden="true" />}
                </p>
              )}
              {t.links.length > 0 && (
                <div className="src-chips fade-in">
                  {t.links.map((l) =>
                    l.external ? (
                      <a key={l.href} className="src-chip press" href={l.href} target="_blank" rel="noopener">
                        <Icon name="link" />{l.label}
                      </a>
                    ) : (
                      <Link key={l.href} className="src-chip press" href={l.href}>
                        <Icon name="document" />{l.label}
                      </Link>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); run(input) }}
        className={`ai-glow${busy ? ' on' : ''}`}
        style={{ ['--glow-r' as string]: '28px' }}
      >
        <div className="composer glass">
          <label htmlFor="ask-input" className="sr-only">Ask about Ralph’s work</label>
          <textarea
            id="ask-input"
            ref={taRef}
            rows={1}
            value={input}
            placeholder="Ask about my work, stack or experience"
            onChange={(e) => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); run(input) }
            }}
          />
          <button className="send press" type="submit" aria-label="Send" disabled={busy || !input.trim()}>
            <Icon name="send" />
          </button>
        </div>
      </form>
      <p className="ask-note"><Icon name="sparkle" />Answers are generated by Gemini from Ralph’s résumé and can be imperfect.</p>

      {turns.length === 0 && (
        <div className="chips">
          {suggestions.map((s) => (
            <button key={s} type="button" className="chip glass press lift" onClick={() => run(s)} disabled={busy}>{s}</button>
          ))}
        </div>
      )}

      <div className={`scrim${sheet ? ' show' : ''}`} onClick={closeSheet} aria-hidden="true" />
      <div className={`sheet glass glass-strong${sheet ? ' show' : ''}`} role="dialog" aria-modal="true" aria-labelledby="sheet-h" aria-describedby="sheet-p" aria-hidden={!sheet}>
        <p id="sheet-h" className="sheet-title">Open Mail?</p>
        <p id="sheet-p" className="sheet-body">I’ll start a new email to {profile.email}. Nothing is sent until you press Send.</p>
        <div className="btns">
          <a
            ref={approveRef}
            className="btn btn-primary press"
            href={`mailto:${profile.email}?subject=${encodeURIComponent('Hello from your portfolio')}`}
            onClick={() => setSheet(false)}
            tabIndex={sheet ? 0 : -1}
          >
            Start email
          </a>
          <button className="btn btn-plain press" onClick={closeSheet} tabIndex={sheet ? 0 : -1}>Not now</button>
        </div>
      </div>
    </section>
  )
}
