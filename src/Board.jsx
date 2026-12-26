import { useState } from 'react'
import {
  Search,
  X,
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  Info,
} from 'lucide-react'
import { num, signed } from './markets.mjs'
import { board, capacity } from './engine.mjs'
import { Ticker, Spark, State } from './Visuals.jsx'
import { useDesk, age, Action, Tabs, Favorite, sideClass, money, Blank, Meter } from './DeskUI.jsx'
import './markets.css'
const categories = ['All markets', 'Small cap', 'Micro cap', 'Sub-', 'Watchlist']
const headings = [
  ['Market', 'symbol'],
  ['Mark price', 'price'],
  ['24h change', 'change'],
  ['24h trend', ''],
  ['Open interest', 'oi'],
  ['Capacity left', 'left'],
  ['Max position', 'max'],
  ['Session', 'status'],
]
export default function Markets() {
  const { s, modal } = useDesk()
  const [term, search] = useState(''),
    [tab, select] = useState('All markets'),
    [filter, sess] = useState('All sessions'),
    [page, flip] = useState(0)
  const [sort, order] = useState(''),
    [direction, dir] = useState(1)
  const rows = board(s)
    .map((m) => ({ ...m, max: s.outage ? 0 : Math.max(capacity(s, m, 1), capacity(s, m, -1)) }))
    .filter(
      (m) =>
        (m.name + ' ' + m.symbol).toLowerCase().includes(term.trim().toLowerCase()) &&
        (filter === 'All sessions' || m.status === filter),
    )
    .filter(
      (m) =>
        tab === 'All markets' ||
        (tab === 'Watchlist'
          ? s.watch.includes(m.symbol)
          : tab === 'Small cap'
            ? !m.micro && m.cap < 2000
            : tab === 'Micro cap'
              ? m.micro
              : tab === 'Sub-$5'
                ? m.price < 5
                : m.max > 0),
    )
  if (sort)
    rows.sort(
      (a, b) =>
        direction *
        (typeof a[sort] === 'number' ? a[sort] - b[sort] : a[sort].localeCompare(b[sort])),
    )
  const count = 8,
    pages = Math.ceil(rows.length / count),
    index = Math.max(0, Math.min(pages - 1, page)),
    first = index * count,
    last = Math.min(first + count, rows.length)
  const reset = () => {
    search('')
    sess('All sessions')
    select('All markets')
    order('')
    flip(0)
  }
  function change(set, val) {
    set(val)
    flip(0)
  }
  return (
    <div className="boardView">
      <div className="viewHead">
        <div className="marketTitle">
          <h1>Markets</h1>
          <span className="sampleLabel">Sample data</span>
        </div>
        <a className="textLink" href="/docs/markets">
          Listing rules <ArrowUpRight size={14} />
        </a>
      </div>
      <div className="boardTools">
        <Tabs
          label="Market category"
          items={['All markets', 'Small cap', 'Micro cap', 'Sub-$5', 'Watchlist']}
          active={tab}
          set={(v) => change(select, v)}
        />
        <div>
          <label className="searchBox">
            <Search size={15} />
            <input
              aria-label="Filter markets"
              value={term}
              placeholder="Filter markets"
              onChange={(e) => change(search, e.target.value)}
            />
            {term && (
              <button className="icon" aria-label="Clear filter" onClick={() => change(search, '')}>
                <X size={14} />
              </button>
            )}
          </label>
          <select
            className="smallCategory"
            aria-label="Market category"
            value={tab}
            onChange={(e) => change(select, e.target.value)}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Filter by session"
            value={filter}
            onChange={(e) => change(sess, e.target.value)}
          >
            {['All sessions', 'Open', 'Extended', 'Weekend', 'Halted', 'Frozen', 'Close-only'].map(
              (st) => (
                <option key={st}>{st}</option>
              ),
            )}
          </select>
        </div>
      </div>
      <div className="marketGrid" role="table" aria-label="Perpetual markets">
        <div className="marketLine headerLine" role="row">
          {headings.map(([title, k], i) => {
            const Sort = sort !== k ? ChevronsUpDown : direction === 1 ? ArrowUp : ArrowDown
            return (
              <div
                key={title}
                role="columnheader"
                aria-sort={
                  k && sort === k ? (direction === 1 ? 'ascending' : 'descending') : undefined
                }
              >
                {k ? (
                  <button
                    aria-label={'Sort by ' + title}
                    onClick={() => {
                      dir(sort === k ? -direction : ['symbol', 'status'].includes(k) ? 1 : -1)
                      order(k)
                      flip(0)
                    }}
                  >
                    {title}
                    <Sort size={13} />
                  </button>
                ) : (
                  title
                )}
              </div>
            )
          })}
          <div role="columnheader">
            <span className="srOnly">Details</span>
          </div>
        </div>
        {rows.slice(first, last).map((m) => (
          <div key={m.symbol} className="marketLine" role="row">
            <div role="cell">
              <Favorite m={m} />
              <a className="marketTarget" href={'/trade/' + m.symbol}>
                <Ticker market={m} compact />
              </a>
            </div>
            <div role="cell">
              {money(m.price)}
              <small>{age(m.age)} old</small>
            </div>
            <div role="cell" className={sideClass(m.change)}>
              {signed(m.change)}%
            </div>
            <div role="cell">
              <Spark market={m} />
            </div>
            <div role="cell" data-label="Open interest">
              {num(m.oi, m.oi % 1 ? 2 : 0)} <em>USDC</em>
              <Meter value={m.oi} max={m.ceiling} />
            </div>
            <div role="cell" data-label="Capacity">
              {num(m.left, m.left % 1 ? 2 : 0)} <em>USDC</em>
            </div>
            <div role="cell" data-label="Max size">
              {m.max ? num(m.max, m.max % 1 ? 2 : 0) : '—'}
              {m.max > 0 && <em> USDC</em>}
            </div>
            <div role="cell">
              <State state={m.status} />
            </div>
            <div role="cell">
              <button
                title={'View ' + m.symbol + ' price and limits'}
                className="icon"
                aria-label={m.symbol + ' price and limits'}
                onClick={() => modal({ kind: 'details', symbol: m.symbol })}
              >
                <Info size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {rows.length === 0 ? (
        <Blank action={<Action onClick={reset}>Reset filters</Action>}>
          {tab === 'Watchlist' && !s.watch.length
            ? 'Pin a market to add it to your watchlist.'
            : 'No markets match these filters.'}
        </Blank>
      ) : (
        <div className="boardBottom">
          <span>
            {first + 1}–{last} of {rows.length} markets
          </span>
          <div>
            <button
              className="icon"
              aria-label="Previous page"
              disabled={!index}
              onClick={() => flip(index - 1)}
            >
              <ChevronLeft size={17} />
            </button>
            {Array.from({ length: pages }, (_, i) => (
              <button className="icon" aria-pressed={i === index} key={i} onClick={() => flip(i)}>
                {i + 1}
              </button>
            ))}
            <button
              className="icon"
              aria-label="Next page"
              disabled={index + 1 >= pages}
              onClick={() => flip(index + 1)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
