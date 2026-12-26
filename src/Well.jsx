import { useState } from 'react'
import { ArrowRight, ArrowUpRight, Layers, RefreshCw } from 'lucide-react'
import { Asset } from './Assets.jsx'
import { Dialog } from './Shared.jsx'
import { num, signed } from './markets.mjs'
import { nowOf, requestWell, settle, cancelDeposit, isDelayed, SAMPLE, round } from './engine.mjs'
import {
  useDesk,
  age,
  Stat,
  Action,
  Tabs,
  Field,
  Blank,
  Notice,
  Datum,
  HeaderRow,
  Meter,
  money,
} from './DeskUI.jsx'
function Settlement({ close }) {
  const { s, commit } = useDesk(),
    base = s.nav || 1
  const [shift, setShift] = useState(0),
    [share, setShare] = useState('100%')
  const nav = Math.max(0.25, Math.min(2, round(base * (1 + shift / 100))))
  const next = settle(s, nav, parseInt(share) / 100)
  const hasExit = s.queue.some((q) => q.kind === 'Withdraw')
  return (
    <Dialog title="Next mark" tag="Simulate settlement" close={close}>
      <p>
        Try a change in the Well’s share value. Withdrawals use the lower of the request and
        settlement values. Deposits use the higher value.
      </p>
      <div className="priceSlide">
        <div className="flexLine">
          <span>Next share value</span>
          <strong>{money(nav, 4)}</strong>
        </div>
        <div className="quick">
          {[-10, -5, 0, 5, 10].map((n) => (
            <button key={n} onClick={() => setShift(n)} aria-pressed={shift === n}>
              {n ? signed(n, 0) + '%' : 'Flat'}
            </button>
          ))}
        </div>
      </div>
      {hasExit && (
        <div className="priceSlide">
          <span>Cash available for withdrawals</span>
          <Tabs
            items={['25%', '50%', '75%', '100%']}
            active={share}
            set={setShare}
            label="Withdrawal fill"
            kind="segment"
          />
        </div>
      )}
      <div className="details">
        <Datum label="Next epoch">#{next.epoch}</Datum>
        <Datum label="Pool value">{num(next.pool)} USDC</Datum>
        <Datum label="USDC returned">{num(next.cash - s.cash, 4)}</Datum>
        <Datum label="Shares received">{num(next.units - s.units, 4)}</Datum>
        <Datum label="Requests still pending">{next.queue.length}</Datum>
      </div>
      {next.queue.length > 0 && (
        <Notice>Unfilled shares remain in the queue for the next round.</Notice>
      )}
      <div className="dialogActions">
        <Action onClick={close}>Back</Action>
        <Action
          kind="primary"
          onClick={() => {
            commit(next, 'Epoch #' + next.epoch + ' settled')
            close()
          }}
        >
          Settle requests
        </Action>
      </div>
    </Dialog>
  )
}
function WellTicket({ room }) {
  const { s, commit } = useDesk(),
    [mode, select] = useState(room >= 0.01 ? 'Deposit' : 'Withdraw'),
    [raw, input] = useState('100'),
    [confirm, ask] = useState(false),
    [error, fail] = useState('')
  const deposit = mode === 'Deposit',
    max = deposit ? Math.min(room, s.cash) : s.units,
    amount = Number(raw),
    nav = s.nav || 1
  const message =
    deposit && room < 0.01
      ? 'The demo pool is at its cap. Settle a withdrawal first to make room for a deposit.'
      : amount > max
        ? 'Amount exceeds the available ' + (deposit ? 'USDC or pool capacity.' : 'Well shares.')
        : raw !== '' && amount < 0.01
          ? 'Enter at least 0.01.'
          : ''
  const submit = () => {
    try {
      commit(
        requestWell(s, mode, amount),
        mode === 'Deposit' ? 'Deposit queued' : 'Withdrawal queued',
      )
      ask(false)
      input('')
    } catch (e) {
      fail(e.message)
    }
  }
  return (
    <div className="panel wellTicket">
      <div className="flexLine">
        <h2>New request</h2>
        <Asset />
      </div>
      <Tabs
        items={['Deposit', 'Withdraw']}
        active={mode}
        set={(t) => {
          select(t)
          input('')
          fail('')
        }}
        kind="segment"
        label="Request type"
      />
      <Field
        label={deposit ? 'Deposit amount' : 'Shares to withdraw'}
        value={raw}
        set={input}
        max={round(max)}
        suffix={'Available ' + num(max, 2)}
        unit={deposit ? 'USDC' : 'Shares'}
      />
      <div className="quick">
        {[25, 50, 75, 100].map((n) => (
          <button onClick={() => input(String(round((max * n) / 100)))} key={n}>
            {n}%
          </button>
        ))}
      </div>
      <div className="details">
        <Datum label="Current share value">{money(nav, 4)}</Datum>
        <Datum label="Estimated receipt">
          {deposit ? num(amount / nav, 4) + ' shares' : num(amount * nav, 4) + ' USDC'}
        </Datum>
        <Datum label="Earliest fill">Epoch #{s.epoch + 1}</Datum>
      </div>
      {message ? (
        <Notice error>{message}</Notice>
      ) : (
        <p>
          {deposit
            ? 'Your USDC is set aside until the next mark. You can cancel a pending deposit.'
            : 'The request locks these shares. Withdrawals use free cash and may fill over several rounds.'}
        </p>
      )}
      <Action disabled={!amount || !!message} kind="primary full" onClick={() => ask(true)}>
        Review {deposit ? 'deposit' : 'withdrawal'} <ArrowRight size={15} />
      </Action>
      {confirm && (
        <Dialog
          title={deposit ? 'Review deposit' : 'Review withdrawal'}
          tag="Demo request"
          close={() => ask(false)}
        >
          <div className="details">
            <Datum label="You request">
              {num(amount, 4)} {deposit ? 'USDC' : 'shares'}
            </Datum>
            <Datum label="Value now">{money(nav, 4)} / share</Datum>
            <Datum label="At this price">
              {deposit ? num(amount / nav, 4) + ' shares' : num(amount * nav, 4) + ' USDC'}
            </Datum>
          </div>
          <Notice>
            {deposit
              ? 'The higher share price at request or settlement determines how many shares you receive. Trader gains can reduce the value of your shares.'
              : 'The lower share price at request or settlement determines your payout. Withdrawals cannot be cancelled. A full fill may take more than 72 hours.'}
          </Notice>
          {error && <Notice error>{error}</Notice>}
          <div className="dialogActions">
            <Action onClick={() => ask(false)}>Cancel</Action>
            <Action kind="primary" onClick={submit}>
              {deposit ? 'Queue deposit' : 'Queue withdrawal'}
            </Action>
          </div>
        </Dialog>
      )}
    </div>
  )
}
export function Well() {
  const { s, commit } = useDesk()
  const nav = s.nav || 1,
    waiting = s.queue.filter((x) => x.kind === 'Deposit').reduce((v, q) => v + q.amount, 0)
  const room = Math.max(0, round(SAMPLE.baseline - s.pool - waiting))
  const [open, set] = useState(false)
  return (
    <div className="deskPage">
      <HeaderRow title="The Well" sub="The liquidity pool on the other side of every trade.">
        <Action href="/ledger">
          Ledger <ArrowUpRight size={15} />
        </Action>
      </HeaderRow>
      {isDelayed(s) && (
        <Notice error>
          A withdrawal has waited over 72 hours. New positions are paused and market caps are halved
          until it fills.
        </Notice>
      )}
      <div className="accountGrid">
        <section className="panel wellValue">
          <div className="wellBig">
            <div className="flexLine">
              <span>Pool value · USDC</span>
              <span className="epoch">
                <Layers size={15} /> Epoch #{s.epoch}
              </span>
            </div>
            <div className="equityTitle">{num(s.pool)}</div>
            <div className="wellLimit">
              <Meter value={s.pool + waiting} max={SAMPLE.baseline} />
              <div className="flexLine">
                <span>{num(room)} USDC room</span>
                <span>{num(SAMPLE.baseline, 0)} deposit cap</span>
              </div>
            </div>
          </div>
          <div className="trio">
            <Stat label="Share value">{money(nav, 4)}</Stat>
            <Stat label="My available shares">{num(s.units)}</Stat>
            <Stat label="My share value">{money(s.units * nav)}</Stat>
          </div>
          <div className="wellRisk">
            <h2>What your shares cover</h2>
            <p>
              Trader gains reduce share value. Trading fees and losses can increase it. A price gap
              can exceed both reserves, leaving depositors to absorb losses.
            </p>
            <a className="textLink" href="/docs/well">
              Read the depositor guide <ArrowUpRight size={14} />
            </a>
          </div>
        </section>
        <WellTicket room={room} />
      </div>
      <section className="panel">
        <div className="panelHead">
          <h2>
            Pending requests <small>{s.queue.length}</small>
          </h2>
          {s.queue.length > 0 && (
            <Action kind="small" onClick={() => set(true)}>
              <RefreshCw size={14} /> Simulate next mark
            </Action>
          )}
        </div>
        {!s.queue.length ? (
          <Blank>Requests appear here until they settle at a later mark.</Blank>
        ) : (
          <div className="panelScroll">
            <table className="dataTable">
              <thead>
                <tr>
                  {['Request', 'Amount', 'Share price at request', 'Time in queue', 'Status'].map(
                    (x) => (
                      <th key={x}>{x}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {s.queue.map((q) => (
                  <tr key={q.id}>
                    <td>{q.kind === 'Withdraw' ? 'Withdrawal' : q.kind}</td>
                    <td>
                      {num(q.amount, 4)} {q.kind === 'Deposit' ? 'USDC' : 'shares'}
                    </td>
                    <td>{money(q.atNav || 1, 4)}</td>
                    <td>{age(Math.floor((nowOf(s) - q.at) / 1000))}</td>
                    <td>
                      {q.kind === 'Deposit' ? (
                        <Action
                          kind="small"
                          onClick={() =>
                            commit(cancelDeposit(s, q.id), 'Deposit returned to demo balance')
                          }
                        >
                          Cancel deposit
                        </Action>
                      ) : (
                        'Queued'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Notice>
        Demo share prices change when you simulate the next mark. In the proposed product, pool assets
        and open positions determine the share value. This design is unaudited and the reserves may
        start empty.
      </Notice>
      {open && <Settlement close={() => set(false)} />}
    </div>
  )
}
