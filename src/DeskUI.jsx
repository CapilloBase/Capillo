import { useContext, createContext, useState } from 'react'
import { Star, ChevronRight, Info, Check, AlertTriangle, ArrowUpRight } from 'lucide-react'
import { Asset } from './Assets.jsx'
import { State, Ticker } from './Visuals.jsx'
import { Dialog } from './Shared.jsx'
import { num, signed, markets } from './markets.mjs'
import { capacity, getMarket, nowOf, initial, advance } from './engine.mjs'
export const Desk = createContext(null)
export const useDesk = () => useContext(Desk)
export const sideClass = (x) => (x > 0 ? 'up' : x < 0 ? 'down' : '')
export const money = (n, d = 2) => '$' + num(n, d)
export const shortTime = (t) =>
  new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
export const age = (t) =>
  t >= 3600
    ? Math.floor(t / 3600) + 'h'
    : t > 180
      ? Math.floor(t / 60) + 'm ' + Math.floor(t % 60) + 's'
      : t + 's'
export function Action({ href, children, kind = '', ...rest }) {
  const T = href ? 'a' : 'button'
  return (
    <T href={href} className={'action ' + kind} {...rest}>
      {children}
    </T>
  )
}
export function Datum({ label, children, hint, onClick }) {
  return (
    <div className="datum">
      <span title={hint}>{label}</span>
      {onClick ? (
        <button type="button" onClick={onClick}>
          {children}
          <ChevronRight size={15} />
        </button>
      ) : (
        <strong>{children}</strong>
      )}
    </div>
  )
}
export function Stat({ label, children, caption }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{children}</strong>
      {caption && <small>{caption}</small>}
    </div>
  )
}
export function Favorite({ m }) {
  const { s, commit } = useDesk(),
    yes = s.watch.includes(m.symbol)
  return (
    <button
      className={'icon favorite ' + (yes ? 'chosen' : '')}
      title={yes ? 'Unpin ' + m.symbol : 'Pin ' + m.symbol}
      aria-label={(yes ? 'Unpin ' : 'Pin ') + m.symbol}
      aria-pressed={yes}
      onClick={(e) => {
        e.stopPropagation()
        commit(
          { ...s, watch: yes ? s.watch.filter((k) => k !== m.symbol) : [...s.watch, m.symbol] },
          m.symbol + (yes ? ' removed from watchlist' : ' added to watchlist'),
        )
      }}
    >
      <Star size={16} fill={yes ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Tabs({ items, active, set, label, kind = '' }) {
  return (
    <div className={'deskTabs ' + kind} role="group" aria-label={label}>
      {items.map((it, i) => {
        const [name, count] = Array.isArray(it) ? it : [it]
        return (
          <button type="button" key={name} aria-pressed={active === name} onClick={() => set(name)}>
            {name}
            {count !== undefined && <small>{count}</small>}
          </button>
        )
      })}
    </div>
  )
}
export function Notice({ children, error, success }) {
  const Icon = error ? AlertTriangle : success ? Check : Info
  return (
    <div
      className={'infoBox ' + (error ? 'warn' : success ? 'good' : '')}
      role={error ? 'alert' : undefined}
    >
      <Icon size={16} />
      <div>{children}</div>
    </div>
  )
}
export function Blank({ children, action }) {
  return (
    <div className="blank">
      <span>{children}</span>
      {action}
    </div>
  )
}
export function Field({
  value,
  set,
  placeholder = '0.00',
  label = 'Margin',
  max,
  unit = 'USDC',
  suffix,
}) {
  return (
    <label className="inputBox">
      <span>
        {label}
        {suffix && <span>{suffix}</span>}
      </span>
      <span className="numBox">
        <input
          aria-label={label}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => {
            let val = e.target.value.replace(',', '.')
            if (/^\d{0,8}(\.\d{0,6})?$/.test(val)) set(val)
          }}
          placeholder={placeholder}
        />
        {max !== undefined && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              set(String(Math.max(0, max)))
            }}
          >
            Max
          </button>
        )}
        {unit === 'USDC' ? <Asset /> : <span>{unit}</span>}
      </span>
    </label>
  )
}
export function Meter({ value, max = 100, negative = false }) {
  return (
    <div className={'meter ' + (negative ? 'negative' : '')}>
      <div style={{ width: Math.max(0, Math.min(100, (value / (max || 1)) * 100)) + '%' }} />
    </div>
  )
}
export function Help({ label, go }) {
  return (
    <button className="hintButton" title={label} onClick={go} aria-label={label}>
      <Info size={14} />
    </button>
  )
}
export function HeaderRow({ title, children, sub }) {
  return (
    <div className="viewHead">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  )
}
export function MarketDetails({ symbol, close }) {
  const { s } = useDesk(),
    m = getMarket(s, symbol)
  const room = s.outage ? 0 : Math.max(capacity(s, m, 1), capacity(s, m, -1))
  return (
    <Dialog title={symbol + ' · Price & limits'} tag={m.name} close={close}>
      <div className="flexLine">
        <Ticker market={m} compact />
        <State state={m.status} />
      </div>
      <div className="details">
        <Datum label="Mark price">
          {money(m.price, 4)} · {age(m.age)} old
        </Datum>
        <Datum label="Anchor">
          {['Frozen', 'Weekend', 'Halted'].includes(m.status) ? 'Last observed · ' : ''}
          {money(m.anchor, 4)}
        </Datum>
        <Datum label="Market cap">
          {money(m.cap, 0)}M · {m.micro ? 'Micro' : 'Small'}
          {m.price < 5 ? ' · Sub-$5' : ''}
        </Datum>
        <Datum label="20-session average volume">{money(m.adv, 1)}M / day</Datum>
        <Datum label="Price checks">
          {m.status === 'Weekend'
            ? 'Held mark'
            : m.status === 'Halted'
              ? 'Paused'
              : m.status === 'Frozen'
                ? 'Stale'
                : 'Simulated · in band'}
        </Datum>
        <Datum label="Open interest">
          {num(m.oi, 2)} / {num(m.ceiling, 2)} USDC
        </Datum>
        <Meter value={m.oi} max={m.ceiling} />
        <Datum label="Net skew">{signed(m.skew, 2)} USDC</Datum>
        <Datum label="Maximum new position">
          {m.delayed || s.outage ? 'Paused' : m.position ? 'Position open' : num(room, 2) + ' USDC'}
        </Datum>
        <Datum label="Leverage limit">{m.maxLev ? m.maxLev + '×' : 'No opens'}</Datum>
        <Datum label="Extra spread">{num(m.spread * 100)}%</Datum>
      </div>
      <Notice>
        {m.status === 'Weekend'
          ? 'The last regular-session mark is held. Only borrow can cause liquidation.'
          : m.status === 'Frozen'
            ? 'Neither price is fresh in this example. An exit pays no gain and realizes any loss.'
            : m.status === 'Halted'
              ? 'This sample market has paused. Positions can be reduced with a wider spread.'
              : m.status === 'Close-only'
                ? 'New positions are blocked. Existing positions may be reduced.'
                : 'Both prices are simulated. The design calls for independently operated signers, which may still rely on the same underlying price source.'}
      </Notice>
      <div className="dialogActions">
        <Action href="/docs/prices">
          Price checks <ArrowUpRight size={15} />
        </Action>
        <Action kind="primary" onClick={close}>
          Done
        </Action>
      </div>
    </Dialog>
  )
}
export function Settings({ close, symbol }) {
  const { s, commit, modal } = useDesk()
  const [key, setKey] = useState(symbol)
  const [draft, put] = useState(() => advance(s, 0))
  const m = getMarket(draft, key),
    held = ['Frozen', 'Weekend', 'Halted'].includes(m.status)
  const [time, setTime] = useState(0)
  const setShift = (n) => !held && put({ ...draft, shifts: { ...draft.shifts, [key]: Number(n) } })
  function apply() {
    let next = advance(
      { ...draft, ...(s.usedWindow !== draft.usedWindow ? { changedAt: nowOf(s) } : {}) },
      time,
    )
    commit(next, 'Demo settings updated')
    close()
  }
  return (
    <Dialog title="Demo settings" tag="Local simulation" close={close}>
      <p>
        Change the sample session, move a price, or test an exit when quotes stop. No wallet or real
        funds are involved.
      </p>
      <div className="formPair">
        <label>
          Session
          <select
            aria-label="Session"
            value={draft.scenario}
            onChange={(e) => put({ ...draft, scenario: e.target.value })}
          >
            {['Default', 'Open', 'Extended', 'Weekend', 'Frozen', 'Halted', 'Close-only'].map((n) => (
              <option key={n} value={n}>
                {n === 'Default' ? 'By market' : n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Advance time
          <select aria-label="Advance time" value={time} onChange={(e) => setTime(+e.target.value)}>
            {[
              [0, 'Keep time'],
              [1, '1 minute'],
              [60, '1 hour'],
              [1440, '1 day'],
              [4380, '73 hours'],
            ].map(([n, t]) => (
              <option key={n} value={n}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="priceSlide">
        <div className="flexLine">
          <select aria-label="Market to move" value={key} onChange={(e) => setKey(e.target.value)}>
            {markets.map((m) => (
              <option key={m.symbol}>{m.symbol}</option>
            ))}
          </select>
          <strong>
            {money(m.price, 4)}{' '}
            <span className={sideClass(draft.shifts[key] || 0)}>
              {signed(draft.shifts[key] || 0, 1)}%
            </span>
          </strong>
        </div>
        <input
          className="slide"
          type="range"
          disabled={held}
          min={-15}
          max={15}
          step={0.5}
          aria-label="Price change"
          value={draft.shifts[key] || 0}
          onChange={(e) => setShift(e.target.value)}
        />
        <div className="quick">
          {[-10, -5, 0, 5, 10].map((n) => (
            <button key={n} disabled={held} onClick={() => setShift(n)}>
              {n ? signed(n, 0) + '%' : 'Reset'}
            </button>
          ))}
        </div>
      </div>
      {held && (
        <Notice>This scenario holds the last mark. Choose Open to change the sample price.</Notice>
      )}
      {m.status === 'Open' && (
        <label className="checkLine">
          <input
            type="checkbox"
            checked={draft.guardStart != null}
            onChange={(e) => put({ ...draft, guardStart: e.target.checked ? nowOf(draft) : null })}
          />{' '}
          Apply the 20-minute opening guard
        </label>
      )}
      <label className="checkLine">
        <input
          type="checkbox"
          checked={draft.outage}
          onChange={(e) => put({ ...draft, outage: e.target.checked })}
        />{' '}
        Simulate a quote service outage
      </label>
      <label className="checkLine">
        <input
          type="checkbox"
          checked={!!draft.usedWindow}
          onChange={(e) => put({ ...draft, usedWindow: e.target.checked ? s.pool * 0.02 : 0 })}
        />{' '}
        Use up this hour’s gain allowance
      </label>
      <div className="dialogActions">
        <Action onClick={() => modal({ kind: 'reset' })}>Reset demo</Action>
        <Action kind="primary" onClick={apply}>
          Apply settings
        </Action>
      </div>
    </Dialog>
  )
}
export function ConfirmReset({ close }) {
  const { commit } = useDesk()
  return (
    <Dialog title="Reset this demo?" close={close}>
      <p>
        This clears positions, activity, pending requests, watchlist changes and sample prices on this
        browser. You’ll start again with 1,000 USDC available and 600 Well shares.
      </p>
      <div className="dialogActions">
        <Action onClick={close}>Keep session</Action>
        <Action
          kind="danger"
          onClick={() => {
            commit(initial(), 'Demo reset')
            close()
          }}
        >
          Reset demo
        </Action>
      </div>
    </Dialog>
  )
}
