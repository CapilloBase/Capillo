import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { State, Ticker } from './Visuals.jsx'
import { Dialog } from './Shared.jsx'
import { num, signed } from './markets.mjs'
import {
  SAMPLE,
  orderSide,
  nowOf,
  getMarket,
  preview,
  pnl,
  closing,
  closePosition,
  crossed,
  cancelOrder,
  fillOrder,
  advance,
} from './engine.mjs'
import {
  useDesk,
  shortTime,
  Action,
  Blank,
  Tabs,
  Notice,
  Datum,
  Field,
  sideClass,
  money,
} from './DeskUI.jsx'
export function Exit({ item, close }) {
  const { s, commit } = useDesk(),
    m = getMarket(s, item.symbol),
    p = m.position
  const [pct, amount] = useState(100),
    [direct, route] = useState(item.direct || s.outage),
    [mode, setMode] = useState('Percentage'),
    [raw, input] = useState(''),
    [error, fail] = useState('')
  const [clock, setClock] = useState(() => nowOf(s))
  useEffect(() => {
    let id = setInterval(() => setClock(nowOf(s)), 500)
    return () => clearInterval(id)
  }, [s])
  const percent = mode === 'Percentage' ? pct : Math.round((Number(raw) / (p?.size || 1)) * 1e4) / 100
  if (!p) return null
  const valid = percent >= 0.01 && percent <= 100 && (p.margin * percent) / 100 >= 0.000001
  const q = closing(s, m.symbol, valid ? percent : 100, direct, clock)
  const submit = () => {
    try {
      commit(
        closePosition(s, q),
        m.symbol +
          (q.percent === 100 ? ' closed' : ' reduced') +
          ' · ' +
          num(q.credit, 4) +
          ' USDC returned',
      )
      close()
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <Dialog
      title={direct ? 'Exit at mark' : 'Trim or close'}
      tag={m.symbol + ' · ' + orderSide(p.side) + ' ' + p.leverage + '×'}
      close={close}
    >
      <div className="flexLine">
        <Ticker market={m} />
        <State state={m.status} />
      </div>
      <Tabs
        label="Reduce by"
        items={['Percentage', 'Size']}
        active={mode}
        set={(t) => {
          input(String(Math.round(p.size * pct * 1e4) / 1e6))
          setMode(t)
        }}
        kind="segment"
      />
      {mode === 'Percentage' ? (
        <div className="priceSlide">
          <div className="flexLine">
            Reduce position <strong>{pct}%</strong>
          </div>
          <input
            className="slide"
            type="range"
            aria-label="Close percentage"
            min={1}
            max={100}
            value={pct}
            onChange={(e) => amount(+e.target.value)}
          />
          <div className="quick">
            {[25, 50, 75, 100].map((n) => (
              <button key={n} onClick={() => amount(n)} aria-pressed={n === pct}>
                {n}%
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Field
          label="Size to close"
          max={p.size}
          value={raw}
          set={input}
          suffix={'Up to ' + num(p.size)}
        />
      )}
      <label className="checkLine">
        <input
          type="checkbox"
          checked={direct}
          disabled={s.outage}
          onChange={(e) => route(e.target.checked)}
        />{' '}
        Exit at mark without a quote
      </label>
      {direct && (
        <Notice>
          A direct exit would require ETH on Base. This simulation applies the {num(q.spread * 100)}%
          fallback spread. No gas is charged here.
        </Notice>
      )}
      {valid ? (
        <div className="details">
          <Datum label="Close size">
            {num(q.size, 4)} USDC · {percent}%
          </Datum>
          <Datum label="Exit price">{money(q.price, 5)}</Datum>
          <Datum label="Spread">{num(q.spread * 100)}%</Datum>
          {!direct && <Datum label="Skew impact">{signed(-p.side * q.impact * 100, 4)}%</Datum>}
          <Datum label="Close fee + borrow">{num(q.fee, 6)} USDC</Datum>
          <Datum label="Net P&L">
            <span className={sideClass(q.net)}>{signed(q.net, 5)} USDC</span>
          </Datum>
          {q.deferred > 0 && <Datum label="Deferred gain">{num(q.deferred, 5)} USDC</Datum>}
          <div className="totalLine">
            <Datum label="Returned now">{num(q.credit, 5)} USDC</Datum>
          </div>
        </div>
      ) : (
        <Notice error>Choose a positive size within your position.</Notice>
      )}
      {q.stale ? (
        <Notice error>
          Neither price is fresh. You receive no gain, and any loss still applies. You can wait for a
          fresh mark.
        </Notice>
      ) : (
        q.fast && (
          <Notice>
            In the first 60 seconds a gain is capped at 0.25% of the size closed. After that, the
            hourly allowance still applies.
          </Notice>
        )
      )}
      {q.deferred > 0 && (
        <Notice>
          See the Claim Desk for the portion above this hour’s shared allowance. Your remaining margin
          returns now.
        </Notice>
      )}
      {error && <Notice error>{error}</Notice>}
      <div className="dialogActions">
        <Action onClick={close}>Cancel</Action>
        <Action disabled={!valid || q.blocked} kind="primary" onClick={submit}>
          {q.blocked
            ? 'Wait one second'
            : direct
              ? 'Confirm direct exit'
              : percent === 100
                ? 'Confirm close'
                : 'Confirm trim'}
        </Action>
      </div>
    </Dialog>
  )
}
export function Receipt({ entry: e, close }) {
  return (
    <Dialog title={e.action + ' · ' + e.symbol} tag="Simulation receipt" close={close}>
      <div className="details">
        <Datum label="Time">{new Date(e.at).toLocaleString('en-US')}</Datum>
        <Datum label="Amount">{num(e.size, 4)} USDC</Datum>
        {e.price != null && (
          <Datum label={e.symbol === 'WELL' ? 'Share value' : 'Execution price'}>
            {money(e.price, 5)}
          </Datum>
        )}
        <Datum label="Fees paid">{num(e.fee, 6)} USDC</Datum>
        {e.pnl != null && (
          <Datum label="Net realized P&L">
            <span className={sideClass(e.pnl)}>{signed(e.pnl, 6)} USDC</span>
          </Datum>
        )}
        {e.returned != null && <Datum label="Returned at close">{num(e.returned, 6)} USDC</Datum>}
        {e.deferred > 0 && <Datum label="Deferred gain">{num(e.deferred, 6)} USDC</Datum>}
        {e.shares != null && <Datum label="Well shares">{num(e.shares, 6)}</Datum>}
      </div>
      <Notice>
        This receipt records a change to the local demo balance. There is no transaction on Base.
      </Notice>
      <Action kind="primary" onClick={close}>
        Done
      </Action>
    </Dialog>
  )
}
export function PendingReview({ order: o, close }) {
  const { s, commit, modal } = useDesk(),
    m = getMarket(s, o.symbol)
  const q = preview(s, o.symbol, o.side, o.margin, o.leverage)
  const [error, fail] = useState('')
  const reason =
    q.error ||
    (!crossed(s, o)
      ? 'Waiting for the mark to cross the trigger.'
      : o.type === 'Limit' && (q.entry - o.threshold) * o.side > 1e-8
        ? 'The estimated fill is outside your limit.'
        : '')
  function fill() {
    try {
      commit(fillOrder(s, o), o.symbol + ' demo order filled')
      close()
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <Dialog
      title={o.symbol + ' · ' + o.type + ' ' + orderSide(o.side).toLowerCase()}
      tag="Phase 2 preview"
      close={close}
    >
      <div className="details">
        <Datum label="Trigger">{money(o.threshold, 4)}</Datum>
        <Datum label="Mark">{money(m.price, 4)}</Datum>
        <Datum label="Indicative fill">{money(q.entry, 4)}</Datum>
        <Datum label="Position">
          {num(q.size)} USDC · {q.leverage}×
        </Datum>
        <Datum label="Estimated liquidation">{money(q.liq, 4)}</Datum>
        <Datum label="Opening fee">{num(q.fee, 6)} USDC</Datum>
        <Datum label="Margin + fee">{num(q.total, 6)} USDC</Datum>
      </div>
      <Notice error={!!(error || q.error)}>
        {error || reason || 'The mark crossed the trigger. Confirm to open this simulated position.'}
      </Notice>
      <button className="textLink" onClick={() => modal({ kind: 'settings', symbol: o.symbol })}>
        <SlidersHorizontal size={14} /> Adjust simulated price
      </button>
      <div className="dialogActions">
        <Action
          onClick={() => {
            commit(cancelOrder(s, o.id), 'Trigger cancelled')
            close()
          }}
        >
          Cancel order
        </Action>
        <Action kind="primary" onClick={fill} disabled={!!reason}>
          Confirm demo fill
        </Action>
      </div>
    </Dialog>
  )
}
function Positions() {
  const { s, modal } = useDesk()
  if (!s.positions.length)
    return <Blank action={<Action href="/markets">Explore markets</Action>}>No positions open.</Blank>
  return (
    <div className="panelScroll">
      <table className="dataTable positionTable">
        <thead>
          <tr>
            {[
              'Market',
              'Side',
              'Size',
              'Margin',
              'Entry / mark',
              'Est. liq.',
              'Unrealized P&L',
              'Manage',
            ].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.positions.map((p) => {
            const m = getMarket(s, p.symbol),
              v = pnl(p, m)
            return (
              <tr key={p.symbol}>
                <td data-label="Market">
                  <a href={'/trade/' + m.symbol}>
                    <Ticker market={m} compact />
                  </a>
                </td>
                <td data-label="Side">
                  <span className={'posSide ' + sideClass(p.side)}>
                    {orderSide(p.side)} {p.leverage}×
                  </span>
                </td>
                <td data-label="Size">{money(p.size)}</td>
                <td data-label="Margin">{money(p.margin)}</td>
                <td data-label="Entry / mark">
                  {money(p.entry, 4)} <small>{money(m.price, 4)}</small>
                </td>
                <td data-label="Est. liq.">
                  {money(p.entry * (1 - p.side * (1 / p.leverage - SAMPLE.maintenance)), 4)}
                </td>
                <td data-label="Unrealized P&L">
                  <span className={sideClass(v)}>
                    {signed(v)} <span>({signed((v / p.margin) * 100)}%)</span>
                  </span>
                </td>
                <td>
                  <div className="positionButtons">
                    {!s.outage && (
                      <Action kind="small" onClick={() => modal({ kind: 'exit', symbol: m.symbol })}>
                        Trim / close
                      </Action>
                    )}
                    <Action
                      kind="small"
                      onClick={() => modal({ kind: 'exit', symbol: m.symbol, direct: true })}
                    >
                      Exit at mark
                    </Action>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function History() {
  const { s, modal } = useDesk(),
    [show, more] = useState(8)
  return (
    <>
      <div className="panelScroll">
        <table className="dataTable">
          <thead>
            <tr>
              {['Activity', 'Market', 'Amount', 'Price', 'Fees', 'Net P&L', 'Time', 'Receipt'].map(
                (k) => (
                  <th key={k}>{k}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {s.history.slice(0, show).map((e, i) => (
              <tr key={i}>
                <td>{e.action}</td>
                <td>{e.symbol}</td>
                <td>{num(e.size)} USDC</td>
                <td>{e.price ? money(e.price, 4) : '—'}</td>
                <td>{num(e.fee, 5)}</td>
                <td className={sideClass(e.pnl)}>{e.pnl == null ? '—' : signed(e.pnl, 4)}</td>
                <td title={new Date(e.at).toLocaleString()}>{shortTime(e.at)}</td>
                <td>
                  <Action kind="small" onClick={() => modal({ kind: 'receipt', entry: e })}>
                    View <ChevronRight size={13} />
                  </Action>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show < s.history.length && (
        <button className="moreRows textLink" onClick={() => more(show + 10)}>
          Show more
        </button>
      )}
    </>
  )
}
function Orders() {
  const { s, modal } = useDesk()
  if (!s.orders.length)
    return (
      <Blank
        action={
          <a className="textLink" href="/docs/orders">
            How trigger orders work <ArrowUpRight size={14} />
          </a>
        }
      >
        No pending orders. Try a limit or stop in the Phase 2 preview.
      </Blank>
    )
  return (
    <div className="panelScroll">
      <table className="dataTable">
        <thead>
          <tr>
            {['Market', 'Order', 'Size', 'Trigger', 'Mark', 'State', 'Manage'].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {s.orders.map((o) => (
            <tr key={o.id}>
              <td>
                <a href={'/trade/' + o.symbol}>
                  <Ticker market={getMarket(s, o.symbol)} compact />
                </a>
              </td>
              <td>
                {o.type} · {orderSide(o.side)}
              </td>
              <td>{num(o.leverage * o.margin)} USDC</td>
              <td>{money(o.threshold, 4)}</td>
              <td>{money(getMarket(s, o.symbol).price, 4)}</td>
              <td>{crossed(s, o) ? 'Triggered' : 'Waiting'}</td>
              <td>
                <Action kind="small" onClick={() => modal({ kind: 'pending', order: o })}>
                  Review
                </Action>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Claims() {
  const { s, commit } = useDesk()
  if (!s.claims.length)
    return (
      <Blank
        action={
          <a className="textLink" href="/docs/exits">
            How the gain limit works <ArrowUpRight size={14} />
          </a>
        }
      >
        No deferred gains. Only gains above the hourly allowance appear here.
      </Blank>
    )
  return (
    <>
      {s.claims.map((claim, i) => (
        <div className="claimRow" key={i}>
          <Ticker market={getMarket(s, claim.symbol)} compact />
          <strong>{num(claim.amount, 6)} USDC</strong>
          <span>Due at {shortTime(claim.due)}</span>
        </div>
      ))}
      <div className="claimRow">
        <Action
          kind="small"
          onClick={() => commit(advance(s, 60), 'Claim window advanced by one hour')}
        >
          Advance demo 1 hour
        </Action>
      </div>
    </>
  )
}
export function PositionPanel({ initialTab }) {
  const { s } = useDesk()
  const [tab, set] = useState(initialTab || 'Positions')
  return (
    <section className="panel holdings">
      <div className="positionHead">
        <Tabs
          active={tab}
          set={set}
          kind="under"
          label="Account views"
          items={[
            ['Positions', s.positions.length],
            ['Orders', s.orders.length],
            'History',
            ['Claim Desk', s.claims.length],
          ]}
        />
        {!initialTab && (
          <a className="textLink" href="/portfolio">
            Portfolio <ArrowUpRight size={14} />
          </a>
        )}
      </div>
      {tab === 'Positions' ? (
        <Positions />
      ) : tab === 'Orders' ? (
        <Orders />
      ) : tab === 'History' ? (
        <History />
      ) : (
        <Claims />
      )}
    </section>
  )
}
