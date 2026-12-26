import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import TradingChart from './TradingChart.jsx'
import { Ticker, State } from './Visuals.jsx'
import { Asset } from './Assets.jsx'
import { Dialog } from './Shared.jsx'
import { markets, num, signed } from './markets.mjs'
import {
  SAMPLE,
  orderSide,
  getMarket,
  preview,
  openPosition,
  pnl,
  borrowed,
  queueOrder,
} from './engine.mjs'
import {
  useDesk,
  age,
  Favorite,
  Action,
  Tabs,
  Notice,
  Datum,
  Field,
  sideClass,
  money,
} from './DeskUI.jsx'
import { PositionPanel, Exit, Receipt, PendingReview } from './Positions.jsx'
import './trade.css'
function Watchlist({ m }) {
  const { s, modal } = useDesk()
  const line = useRef(),
    [left, canLeft] = useState(false),
    [right, canRight] = useState(false)
  const update = () => {
    const e = line.current
    if (e) {
      canLeft(e.scrollLeft > 4)
      canRight(e.scrollWidth - e.offsetWidth - e.scrollLeft > 4)
    }
  }
  useEffect(() => {
    const e = line.current,
      obs = new ResizeObserver(update)
    obs.observe(e)
    const sel = e.querySelector('[aria-current="page"]')
    if (sel && sel.offsetLeft + sel.clientWidth > e.clientWidth)
      e.scrollLeft = sel.offsetLeft + sel.clientWidth - e.clientWidth
    update()
    return () => obs.disconnect()
  }, [s.watch])
  const move = (d) =>
    line.current.scrollBy({
      left: d * line.current.clientWidth * 0.7,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  return (
    <section className="watchlist panel" aria-label="Watchlist">
      <button
        className="watchSearch"
        aria-label="Watchlist, search and pin markets"
        onClick={() => modal({ kind: 'picker' })}
      >
        <Star size={16} />
        <span>Watchlist</span>
        <ChevronDown size={13} />
      </button>
      {left && (
        <button aria-label="Previous pinned markets" className="scrollWatch" onClick={() => move(-1)}>
          <ChevronLeft size={16} />
        </button>
      )}
      <div ref={line} className="watchLine scrollLine" onScroll={update}>
        {s.watch.map((k) => {
          const t = getMarket(s, k)
          return (
            <a
              aria-current={k === m.symbol ? 'page' : undefined}
              className="watchItem"
              key={k}
              href={'/trade/' + k}
            >
              <Ticker market={t} compact />
              <span className={sideClass(t.change)}>{signed(t.change)}%</span>
            </a>
          )
        })}
        {!s.watch.length && (
          <button className="textLink" onClick={() => modal({ kind: 'picker' })}>
            Pin a market
          </button>
        )}
      </div>
      {right && (
        <button className="scrollWatch" aria-label="Next pinned markets" onClick={() => move(1)}>
          <ChevronRight size={16} />
        </button>
      )}
      <button
        className="addWatch"
        aria-label="Add to watchlist"
        title="Pin markets"
        onClick={() => modal({ kind: 'picker' })}
      >
        <Plus size={17} />
      </button>
    </section>
  )
}
function Instrument({ m }) {
  const { modal, s } = useDesk()
  const details = () => modal({ kind: 'details' })
  return (
    <section className="marketPane panel">
      <div className="instrument">
        <div className="instrumentKey">
          <button
            onClick={() => modal({ kind: 'picker' })}
            title="Change market"
            aria-label={'Change market, ' + m.symbol}
          >
            <Ticker market={m} compact />
            <ChevronDown size={15} />
          </button>
          <Favorite m={m} />
          <span>
            {m.micro ? 'Micro cap' : m.cap >= 2000 ? 'Above cap' : 'Small cap'}
            {m.price < 5 ? ' · Sub-$5' : ''}
          </span>
        </div>
        <button className="instrumentMark" onClick={details} title="Why this mark?">
          <strong>{money(m.price, 2)}</strong>
          <span className={sideClass(m.change)}>
            {m.change > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {signed(m.change)}%
          </span>
        </button>
        <button className="miniStat" onClick={details}>
          <span>Mark age</span>
          <strong>{age(m.age)} ago</strong>
        </button>
        <button className="miniStat" onClick={details}>
          <span>Open interest</span>
          <strong>{money(m.oi)}</strong>
        </button>
        <button className="miniStat" onClick={details}>
          <span>Capacity left</span>
          <strong>{money(m.left)}</strong>
        </button>
        <button className="miniStat" onClick={details}>
          <span>Session</span>
          <State state={m.status} />
        </button>
      </div>
      <TradingChart
        market={m}
        orders={s.orders.map((o) => ({ ...o, side: orderSide(o.side) }))}
        tick={Math.floor(s.elapsed / 60000)}
      />
      <div className="chartFoot">
        <button onClick={details}>
          <Info size={14} /> Why this mark?
        </button>
        <span>
          Anchor <b>{money(m.anchor, 4)}</b>
        </span>
        <span>
          Net skew <b className={sideClass(m.skew)}>{signed(m.skew, 0)} USDC</b>
        </span>
        <i />
        <button onClick={() => modal({ kind: 'settings' })}>
          <SlidersHorizontal size={14} /> <span>Simulation</span>
        </button>
      </div>
    </section>
  )
}
function Lever({ max, value, set }) {
  const n = max >= 3 ? 1 : 0.5,
    ticks = Array.from({ length: Math.round((max - 1) / n) + 1 }, (_, i) => 1 + i * n)
  return (
    <div className="lever">
      <div className="flexLine">
        <span>Leverage</span>
        <b>{value}×</b>
      </div>
      <input
        type="range"
        min={1}
        max={max}
        value={value}
        step={n}
        aria-label="Leverage"
        onChange={(e) => set(Number(e.target.value))}
        style={{ '--range': ((value - 1) / (max - 1)) * 100 + '%' }}
      />
      <div>
        {ticks.map((x) => (
          <button type="button" onClick={() => set(x)} key={x} aria-pressed={value === x}>
            {x}×
          </button>
        ))}
      </div>
    </div>
  )
}
function PositionTicket({ m }) {
  const { s, modal } = useDesk(),
    p = m.position,
    delta = pnl(p, m)
  return (
    <>
      <div className="positionHero">
        <span className={'posSide ' + sideClass(p.side)}>
          {orderSide(p.side)} {p.leverage}×
        </span>
        <Ticker market={m} compact />
      </div>
      <div className="positionPnl">
        <span>Unrealized P&amp;L</span>
        <strong className={sideClass(delta)}>
          {signed(delta, 2)} <small>USDC</small>
        </strong>
      </div>
      <div className="details">
        <Datum label="Margin">{num(p.margin)} USDC</Datum>
        <Datum label="Position size">{num(p.size)} USDC</Datum>
        <Datum label="Entry price">{money(p.entry, 4)}</Datum>
        <Datum label="Mark price">{money(m.price, 4)}</Datum>
        <Datum label="Est. liquidation">
          {money(p.entry * (1 - p.side * (1 / p.leverage - SAMPLE.maintenance)), 4)}
        </Datum>
        <Datum label="Borrow / hour">{num(borrowed(m, p.side) * 100, 5)}%</Datum>
      </div>
      <div className="ticketBottom">
        <Notice>
          {s.outage
            ? 'The quote service is offline in this demo. Use Exit at mark.'
            : 'Reduce a percentage of your position or close it in full. A direct exit uses the fallback spread.'}
        </Notice>
        {!s.outage && (
          <Action kind="primary full" onClick={() => modal({ kind: 'exit', symbol: m.symbol })}>
            Trim or close <ArrowRight size={15} />
          </Action>
        )}
        <Action kind="full" onClick={() => modal({ kind: 'exit', symbol: m.symbol, direct: true })}>
          Exit at mark
        </Action>
      </div>
    </>
  )
}
function TradeForm({ m }) {
  const { s, modal } = useDesk()
  const [side, setSide] = useState(1),
    [raw, input] = useState('30'),
    [type, orderType] = useState('Market'),
    [leverage, lev] = useState(3)
  const [target, trigger] = useState(''),
    [show, setShow] = useState(false)
  const max = m.maxLev || 1,
    L = Math.min(leverage, max),
    triggered = type !== 'Market'
  const margin = Number(raw),
    q = preview(s, m.symbol, side, margin, L)
  const limit = Math.floor(100 * Math.min(q.max / L, s.cash / (1 + L * m.feeRate))) / 100
  const invalid = q.error || (triggered && !(+target > 0) ? 'Set a trigger price' : '')
  if (m.position) return <PositionTicket m={m} />
  if (!m.maxLev || s.outage || m.delayed)
    return (
      <div className="pausedTicket">
        <div>
          <div className="pausedIcon">
            <Shield size={23} />
          </div>
          <h2>
            {s.outage ? 'Quotes unavailable' : m.delayed ? 'Withdrawal backlog' : 'Opens paused'}
          </h2>
          <p>
            {s.outage
              ? 'In this scenario the quote service is offline. You can still exit an existing position at the mark.'
              : m.delayed
                ? 'A withdrawal has waited more than 72 hours. Settle the queue before opening another position.'
                : {
                    Halted:
                      'This market is halted. You can reduce an existing position at a wider spread.',
                    Frozen: 'The price is stale. An exit can realize losses but pays no gain.',
                    'Close-only':
                      'This market no longer passes a listing check. Only reductions are allowed.',
                  }[m.status]}
          </p>
        </div>
        <div className="details">
          <Datum label="Market">
            <State state={m.status} />
          </Datum>
          <Datum label="Spread on close">{num(m.spread * 100, 2)}%</Datum>
        </div>
        <Action kind="full primary" onClick={() => modal({ kind: s.outage ? 'settings' : 'picker' })}>
          {s.outage ? 'Demo settings' : 'Change market'}
          <ArrowRight size={15} />
        </Action>
        <Action kind="full" href={m.delayed ? '/well' : '/portfolio'}>
          {m.delayed ? 'View the Well' : 'Manage positions'}
        </Action>
      </div>
    )
  return (
    <form
      className="tradeForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalid)
          modal({
            kind: 'review',
            order: { symbol: m.symbol, margin, leverage: L, side, type, threshold: +target },
          })
      }}
    >
      <div className="sidePicker">
        <button type="button" aria-pressed={side === 1} onClick={() => setSide(1)}>
          <TrendingUp size={17} /> Long
        </button>
        <button type="button" aria-pressed={side === -1} onClick={() => setSide(-1)}>
          <TrendingDown size={17} /> Short
        </button>
      </div>
      <div className="typeRow">
        <Tabs
          items={['Market', 'Limit', 'Stop']}
          active={type}
          set={orderType}
          kind="under"
          label="Order type"
        />
        <a href="/docs/orders" title="Order types" aria-label="Order types">
          <Info size={15} />
        </a>
      </div>
      {triggered && (
        <>
          <Notice>
            Phase 2 preview. A trigger opens a review in this demo. Nothing executes automatically.
          </Notice>
          <Field
            label={type + ' price'}
            value={target}
            set={trigger}
            unit="USD"
            placeholder={num(m.price)}
          />
        </>
      )}
      <Field label="Margin" value={raw} set={input} max={limit} suffix={'Available ' + num(s.cash)} />
      <Lever max={max} value={L} set={lev} />
      <div className="details estimates">
        <Datum label="Position size">{num(q.size)} USDC</Datum>
        <Datum label="Est. entry price">{margin ? money(q.entry, 4) : '—'}</Datum>
        <Datum label="Est. liquidation">{margin ? money(q.liq, 4) : '—'}</Datum>
        <Datum label="Opening fee" onClick={() => setShow(!show)}>
          {num(q.fee, 4)} USDC
        </Datum>
        {show && (
          <>
            <Datum label="Skew impact">{signed(q.impact * side * 100, 4)}%</Datum>
            <Datum label="Session spread">{num(q.spread * 100)}%</Datum>
            <Datum label="Borrow / hour">{num(q.borrow * 100, 5)}%</Datum>
          </>
        )}
      </div>
      <div className="ticketBottom">
        {q.error && (
          <div className="formError" role="alert">
            {q.error}
          </div>
        )}
        <Action kind="primary full" type="submit" disabled={!!invalid}>
          Review {triggered ? type.toLowerCase() + ' order' : orderSide(side).toLowerCase()}{' '}
          <ArrowRight size={16} />
        </Action>
        <div className="ticketCap">
          <ShieldCheck size={14} /> Max position <b>{num(q.max)} USDC</b>
        </div>
      </div>
    </form>
  )
}
function Review({ order: o, close }) {
  const { s, commit } = useDesk()
  const m = getMarket(s, o.symbol),
    q = preview(s, o.symbol, o.side, o.margin, o.leverage)
  const delayed = o.type !== 'Market'
  const [error, fail] = useState('')
  const submit = () => {
    try {
      commit(
        delayed ? queueOrder(s, o) : openPosition(s, o),
        delayed
          ? 'Trigger saved to Orders'
          : o.symbol + ' ' + orderSide(o.side).toLowerCase() + ' opened · ' + num(q.size) + ' USDC',
      )
      close()
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <Dialog
      title={
        delayed
          ? 'Review ' + o.type.toLowerCase() + ' order'
          : 'Review ' + orderSide(o.side).toLowerCase()
      }
      tag="Simulation · Isolated margin"
      close={close}
    >
      <div className="flexLine">
        <Ticker market={m} />
        <span className={'posSide ' + sideClass(o.side)}>
          {orderSide(o.side)} {o.leverage}×
        </span>
      </div>
      {delayed && (
        <Notice>
          Phase 2 preview. You must review the fill after the mark crosses {money(o.threshold, 4)}. No
          funds are reserved.
        </Notice>
      )}
      <div className="details">
        <Datum label="Isolated margin">{num(q.margin)} USDC</Datum>
        <Datum label="Position size">{num(q.size)} USDC</Datum>
        <Datum label={delayed ? 'Current indicative entry' : 'Estimated entry'}>
          {money(q.entry, 5)}
        </Datum>
        <Datum label="Est. liquidation">{money(q.liq, 4)}</Datum>
        <Datum label="Opening fee">
          {num(q.fee, 6)} USDC · {m.feeRate * 10000} bp
        </Datum>
        <Datum label="Skew included in entry">{signed(q.impact * o.side * 100, 4)}%</Datum>
        <Datum label="Session spread">{num(q.spread * 100, 2)}%</Datum>
        <Datum label="Borrow / hour">{num(q.borrow * 100, 5)}%</Datum>
        <div className="totalLine">
          <Datum label="Margin + fee">
            <Asset label={false} /> {num(q.total, 6)} USDC
          </Datum>
        </div>
      </div>
      <Notice>
        Prices are simulated. The estimate uses a 5% maintenance assumption. Each close also incurs a
        fee. A real trade can lose the full margin. <a href="/docs/risks">Read the risks</a>.
      </Notice>
      {(error || q.error) && <Notice error>{error || q.error}</Notice>}
      <div className="dialogActions">
        <Action onClick={close}>Back</Action>
        <Action kind="primary" onClick={submit} disabled={!!q.error}>
          {delayed ? 'Save trigger' : 'Confirm demo ' + orderSide(o.side).toLowerCase()}
        </Action>
      </div>
    </Dialog>
  )
}
export function TradeModal({ item, close }) {
  return item.kind === 'review' ? (
    <Review order={item.order} close={close} />
  ) : item.kind === 'exit' ? (
    <Exit item={item} close={close} />
  ) : item.kind === 'pending' ? (
    <PendingReview order={item.order} close={close} />
  ) : (
    <Receipt entry={item.entry} close={close} />
  )
}
export default function Trade({ symbol }) {
  const { s, modal } = useDesk(),
    m = getMarket(s, symbol)
  return (
    <div className="tradeShell">
      <h1 className="srOnly">{m.symbol} perpetual trading</h1>
      <Watchlist m={m} />
      {m.guarded && (
        <Notice>
          The opening guard adds 0.5% to the spread for the first 20 minutes.{' '}
          <a href="/docs/sessions">Session limits</a>
        </Notice>
      )}
      {m.status === 'Weekend' && (
        <Notice>
          Weekend mode holds the last regular-session mark. The per-wallet allowance is{' '}
          {num(s.pool * 0.0025)} USDC. The sample spread is 2%.{' '}
          <a href="/docs/weekend">Weekend rules</a>
        </Notice>
      )}
      {s.outage && (
        <Notice error>
          Quote outage simulated. Choose Exit at mark to reduce an existing position.
        </Notice>
      )}
      <div className="tradeGrid">
        <Instrument m={m} />
        <section className="orderPane panel" id="order-ticket">
          <div className="ticketHeading">
            <h2>{m.position ? 'Your position' : 'Order ticket'}</h2>
            <button onClick={() => modal({ kind: 'details' })}>
              Isolated <Info size={13} />
            </button>
          </div>
          <TradeForm m={m} />
        </section>
      </div>
      <PositionPanel />
    </div>
  )
}
