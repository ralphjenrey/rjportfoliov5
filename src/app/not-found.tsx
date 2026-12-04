import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="col">
      <header className="hero">
        <h1>Page not found</h1>
        <p className="hero-tag">That page doesn’t exist, or it moved.</p>
        <div className="cta">
          <Link className="btn btn-primary press" href="/">Go home</Link>
          <Link className="btn btn-tinted press" href="/work">See my work</Link>
        </div>
      </header>
    </div>
  )
}
