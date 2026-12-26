import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ChevronDown,
  Search,
  X,
  Link2,
} from 'lucide-react'
import { Header, Btn } from './Shared.jsx'
import { Foot } from './Sections.jsx'
import { guide, guideUrl, topic } from './guide.mjs'
import './docs.css'
export function NotFound() {
  return (
    <div className="landing guideSite">
      <Header plain />
      <main className="notFound">
        <span className="caption">404</span>
        <h1>Page not found</h1>
        <p>Try the markets board or return to the Capillo homepage.</p>
        <div className="buttons">
          <Btn href="/">Homepage</Btn>
          <Btn href="/markets">Markets</Btn>
        </div>
      </main>
      <Foot />
    </div>
  )
}
const text = (page) => page.slice(2, 5).flat(Infinity).join(' ').toLowerCase()
function GuideNav({ page, opened, onSelect }) {
  const [term, search] = useState('')
  const results = guide.filter((row) => text(row).includes(term.trim().toLowerCase()))
  const [selected, choose] = useState(null)
  const searchRef = useRef(null)
  useEffect(() => {
    if (opened) searchRef.current.focus({ preventScroll: true })
  }, [opened])
  return (
    <div className="guideNav">
      <label>
        <Search size={16} />
        <input
          ref={searchRef}
          value={term}
          onChange={(e) => {
            search(e.target.value)
            choose(null)
          }}
          placeholder="Search guides"
          aria-label="Search guides"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              choose(Math.min((selected ?? -1) + 1, results.length - 1))
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              choose(Math.max(0, (selected ?? 1) - 1))
            }
            if (e.key === 'Enter' && results.length)
              location.assign(guideUrl(results[selected ?? 0][0]))
            if (e.key === 'Escape') {
              search('')
              choose(null)
            }
          }}
        />
        {term && (
          <button
            aria-label="Clear search"
            onClick={() => {
              search('')
              choose(null)
            }}
          >
            <X size={15} />
          </button>
        )}
      </label>
      <nav aria-label="Guide pages">
        {results.map((row, i) => (
          <React.Fragment key={row[0]}>
            {results[i - 1]?.[1] !== row[1] && <strong>{row[1]}</strong>}
            <a
              href={guideUrl(row[0])}
              aria-current={page === row ? 'page' : undefined}
              className={selected === i ? 'docFocus' : ''}
              onClick={onSelect}
            >
              {row[2]}
            </a>
          </React.Fragment>
        ))}
        {!results.length && <p>No guides match. Try “fees” or “margin”.</p>}
      </nav>
    </div>
  )
}
function Table({ rows }) {
  return (
    <div className="guideTable" tabIndex={0} role="region" aria-label={rows[0].join(', ')}>
      <table>
        <thead>
          <tr>
            {rows[0].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(1).map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
const anchor = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+$/, '')
export default function Docs({ path }) {
  const [opened, open] = useState(false)
  const page = topic(path[1] || '')
  const [active, set] = useState('')
  useEffect(() => {
    if (!page) return
    const scroll = () => {
      const headings = Array.from(document.querySelectorAll('.guideArticle h2'))
      const current =
        headings.filter((h) => h.getBoundingClientRect().top < 155).at(-1) ?? headings[0]
      set(current?.id || '')
    }
    scroll()
    addEventListener('scroll', scroll, { passive: true })
    return () => removeEventListener('scroll', scroll)
  }, [page])
  if (!page || path.length > 2) return <NotFound />
  const [slug, group, name, title, intro, blocks, [label, url]] = page
  const index = guide.indexOf(page)
  return (
    <div className="landing guideSite">
      <Header plain />
      <main className="guideBody">
        <button className="guideToggle" aria-expanded={opened} onClick={() => open(!opened)}>
          <BookOpen size={17} /> Guides <ChevronRight size={14} /> {name}
          <ChevronDown size={16} />
        </button>
        <aside className={'guideSide ' + (opened ? 'visible' : '')}>
          <GuideNav page={page} opened={opened} onSelect={() => open(false)} />
        </aside>
        <article className="guideArticle">
          <div className="docBread">
            <a href="/docs">Docs</a>
            <ChevronRight size={14} /> {group}
          </div>
          <h1>{title}</h1>
          <p className="docLead">{intro}</p>
          <div className="docRule" />
          {blocks.map(([heading, ...items]) => (
            <section key={heading}>
              <h2 id={anchor(heading)}>
                <a href={'#' + anchor(heading)}>
                  {heading}
                  <Link2 size={18} />
                </a>
              </h2>
              {items.map((item, i) =>
                typeof item === 'string' ? <p key={i}>{item}</p> : <Table key={i} rows={item} />,
              )}
            </section>
          ))}
          <a className="docGo" href={url}>
            {label} <ArrowUpRight size={17} />
          </a>
          <div className="docArrows">
            {[guide[index - 1], guide[index + 1]].map((next, i) =>
              next ? (
                <a key={i} href={guideUrl(next[0])}>
                  <small>{i ? 'Next' : 'Previous'}</small>
                  <span>
                    {!i && <ArrowLeft size={15} />}
                    {next[2]}
                    {i === 1 && <ArrowRight size={15} />}
                  </span>
                </a>
              ) : (
                <div key={i} />
              ),
            )}
          </div>
        </article>
        <aside className="guideIndex">
          <strong>On this page</strong>
          {blocks.map(([heading]) => (
            <a
              key={heading}
              href={'#' + anchor(heading)}
              aria-current={anchor(heading) === active ? 'location' : undefined}
            >
              {heading}
            </a>
          ))}
          <div>
            <b>Pre-launch</b>Sample data only.
            <br />
            No token yet. Any contract address is fake.
          </div>
        </aside>
      </main>
      <Foot />
    </div>
  )
}
