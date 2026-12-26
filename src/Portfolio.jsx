import { useState, useMemo } from 'react'
import { ArrowRight, Download } from 'lucide-react'
import { num, signed } from './markets.mjs'
import { totals, getMarket, pnl } from './engine.mjs'
import { buildTape } from './tape.mjs'
import { Asset } from './Assets.jsx'
import { Dialog } from './Shared.jsx'
import { PositionPanel } from './Positions.jsx'
import {
  Action,
  Blank,
  HeaderRow,
  Stat,
  Notice,
  Tabs,
  Datum,
  Help,
  sideClass,
  useDesk,
  money,
} from './DeskUI.jsx'
function balanceSeries(s, period) {
  const t = totals(s),
    n = period === '1D' ? 78 : period === '1W' ? 35 : 23
  const tapes = s.positions.map((p) => {
    let rows = buildTape(p.symbol, period === '1D' ? '5m' : period === '1W' ? '1h' : '1D').slice(-n)
    const mark = getMarket(s, p.symbol).price
    return rows.map((r, i) => ({
      day: r.day,
      minute: r.min,
      value: Math.max(-p.margin, p.side * p.size * ((i === n - 1 ? mark : r.close) / p.entry - 1)),
    }))
  })
  return Array.from({ length: n }, (_, i) => {
    let minute = tapes[0]?.[i].minute + 570,
      day = tapes[0]?.[i].day
    let stamp = Math.floor(minute / 60) + ':' + String(minute % 60).padStart(2, '0')
    return {
      time: period === '1D' ? stamp : period === '1W' ? day + ' · ' + stamp : day,
      value: t.value - t.gain + tapes.reduce((sum, tape) => sum + tape[i].value, 0),
    }
  })
}
function Curve({ s }) {
  const [period, choose] = useState('1D'),
    [focus, inspect] = useState(null),
    [open, set] = useState(false)
  const tape = useMemo(() => balanceSeries(s, period), [s, period])
  const t = totals(s),
    values = tape.map((x) => x.value),
    min = Math.min(...values),
    max = Math.max(...values)
  const x = (i) => (i / (values.length - 1)) * 1000,
    y = (v) => 12 + ((max - v) / (max - min || 1)) * 180
  const last = tape.length - 1,
    i = focus == null ? last : Math.min(last, focus)
  const path = values
    .map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(v).toFixed(2))
    .join('')
  const onPointer = (e) => {
    let bounds = e.currentTarget.getBoundingClientRect()
    inspect(Math.max(0, Math.min(last, Math.round(((e.clientX - bounds.x) / bounds.width) * last))))
  }
  return (
    <section className="panel curvePanel">
      <div className="flexLine">
        <span>
          Estimated account value <Help label="How this chart works" go={() => set(true)} />
        </span>
        <Tabs
          items={['1D', '1W', '1M']}
          active={period}
          set={(v) => {
            choose(v)
            inspect(null)
          }}
          label="Account time range"
        />
      </div>
      <div className="equityTitle">{money(tape[i].value)}</div>
      <div className="equitySub">
        {focus !== null ? (
          tape[i].time
        ) : (
          <>
            <span className={sideClass(t.gain)}>{signed(t.gain)} USDC</span> Unrealized P&amp;L
          </>
        )}
      </div>
      {s.positions.length ? (
        <div className="curveWrap">
          <div
            className="curveGraph"
            onPointerMove={onPointer}
            onPointerDown={onPointer}
            onPointerLeave={() => inspect(null)}
            tabIndex={0}
            role="slider"
            aria-label="Illustrative value at sample prices"
            aria-valuemin="0"
            aria-valuemax={last}
            aria-valuenow={i}
            aria-valuetext={tape[i].time + ' · ' + money(tape[i].value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') inspect(Math.max(0, i - 1))
              if (e.key === 'ArrowRight') inspect(Math.min(last, i + 1))
              if (e.key === 'Escape') inspect(null)
            }}
            onBlur={() => inspect(null)}
          >
            <svg viewBox="0 0 1000 210" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="var(--chart)" stopOpacity=".18" />
                  <stop offset="1" stopColor="var(--chart)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[12, 72, 132, 192].map((v) => (
                <path key={v} d={'M0 ' + v + 'H1000'} stroke="var(--line)" strokeDasharray="4 4" />
              ))}
              <path d={path + 'V210H0Z'} fill="url(#wash)" />
              <path
                d={path}
                fill="none"
                stroke="var(--chart)"
                strokeWidth="1.85"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              {focus !== null && (
                <line
                  x1={x(i)}
                  x2={x(i)}
                  y1="0"
                  y2="210"
                  stroke="var(--muted)"
                  strokeDasharray="4 4"
                />
              )}
            </svg>
            <i style={{ top: y(values[i]) / 2.1 + '%', left: x(i) / 10 + '%' }} />
            {[0, 1, 2, 3].map((k) => (
              <small key={k} style={{ top: (12 + 60 * k) / 2.1 + '%' }}>
                {money(max - ((max - min) * k) / 3)}
              </small>
            ))}
          </div>
          <div className="curveTimes">
            {[0, 1, 2, 3, 4].map((j) => (
              <span key={j}>{tape[Math.round((j * last) / 4)].time.split(' · ')[0]}</span>
            ))}
          </div>
        </div>
      ) : (
        <Blank action={<Action href="/markets">Explore markets</Action>}>
          Open a demo position to see how price moves affect your account.
        </Blank>
      )}
      <p className="curveNote">Current holdings valued at sample prices. Times are in ET.</p>
      {open && (
        <Dialog close={() => set(false)} title="How to read the chart">
          <p>
            Estimated value includes available USDC, isolated margin, unrealized P&amp;L, Well shares,
            pending requests and deferred claims.
          </p>
          <Notice>
            This chart holds your current quantities constant and changes the prices. It illustrates
            exposure. It doesn’t reconstruct your actual trading history or include exit costs.
          </Notice>
          <Action kind="primary" onClick={() => set(false)}>
            Done
          </Action>
        </Dialog>
      )}
    </section>
  )
}
function exportActivity(s) {
  const rows = [
    ['Date UTC', 'Action', 'Market', 'Amount USDC', 'Price USD', 'Fee USDC', 'Realized P&L USDC'],
    ...s.history.map((e) => [
      new Date(e.at).toISOString(),
      e.action,
      e.symbol,
      e.size,
      e.price ?? '',
      e.fee,
      e.pnl ?? '',
    ]),
  ]
  const blob = new Blob([rows.map((row) => row.join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'Capillo-demo-activity.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
export function Portfolio() {
  const { s } = useDesk(),
    t = totals(s),
    nav = s.nav || 1
  const weights = [
    ['Available', s.cash, 'var(--chart)'],
    ['Isolated margin', t.locked, '#83b2ff'],
    ['Well shares', s.units * nav, '#91d4c2'],
    ['Requests', t.waiting, '#fbb766'],
    ['Deferred', t.claims, '#9982e4'],
  ]
  return (
    <div className="deskPage">
      <HeaderRow title="Portfolio">
        <Action onClick={() => exportActivity(s)}>
          <Download size={15} /> Export activity
        </Action>
      </HeaderRow>
      <div className="accountGrid">
        <Curve s={s} />
        <section className="panel balancePanel">
          <div className="flexLine">
            <h2>Balances</h2>
            <Asset />
          </div>
          <Stat label="Available to trade">
            {num(s.cash)} <small>USDC</small>
          </Stat>
          <div className="compositionBar" role="img" aria-label="Balance breakdown">
            {weights.map(([k, v, c]) => v > 0 && <i key={k} style={{ background: c, flex: v }} />)}
          </div>
          <div className="details">
            {weights.map(([k, v, c]) => (
              <Datum
                label={
                  <span>
                    <i style={{ background: c }} className="dot" /> {k}
                  </span>
                }
                key={k}
              >
                {num(v)}
              </Datum>
            ))}
          </div>
          <div className="dialogActions">
            <Action href="/well">The Well</Action>
            <Action href="/trade" kind="primary">
              Trade <ArrowRight size={15} />
            </Action>
          </div>
        </section>
      </div>
      <PositionPanel
        initialTab={
          ['Positions', 'Orders', 'History', 'Claim Desk'].find(
            (t) => t.toLowerCase().replace(' ', '-') === location.hash.slice(1),
          ) || 'Positions'
        }
      />
    </div>
  )
}
