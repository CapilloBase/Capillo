import { useState } from 'react'
import { ArrowUpRight, Check, ChevronRight, Trophy } from 'lucide-react'
import { State, Ticker } from './Visuals.jsx'
import { num, signed } from './markets.mjs'
import { board, totals } from './engine.mjs'
import {
  useDesk,
  Stat,
  age,
  Action,
  Tabs,
  Datum,
  Notice,
  Blank,
  HeaderRow,
  Meter,
  sideClass,
  money,
} from './DeskUI.jsx'
const waterfall = [
  ['Market debt', 'New positions stop in the affected market.'],
  ['Buffer Fund', 'Draw the reserve. Target balance is 10% of pool value.'],
  ['First-Loss Layer', 'Apply the team’s junior bond.'],
  ['Well depositors', 'Absorb the shortfall through a lower share value.'],
  ['Auto-deleveraging', 'Reduce positions only in the affected market.'],
]
function LimitsTable() {
  const { s, modal } = useDesk()
  return (
    <section className="panel">
      <div className="panelHead">
        <h2>Market exposure</h2>
        <a className="textLink" href="/docs/limits">
          How caps work <ArrowUpRight size={14} />
        </a>
      </div>
      <div className="panelScroll">
        <table className="dataTable">
          <thead>
            <tr>
              {['Market', 'Open interest', 'Launch ceiling', 'Used', 'Net skew', 'Session', ''].map(
                (k) => (
                  <th key={k}>{k}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {board(s).map((m) => (
              <tr key={m.symbol}>
                <td>
                  <a href={'/trade/' + m.symbol}>
                    <Ticker market={m} compact />
                  </a>
                </td>
                <td>{num(m.oi)} USDC</td>
                <td>{num(m.ceiling)} USDC</td>
                <td>
                  <div className="tableMeter">
                    <Meter value={m.oi} max={m.ceiling} negative={m.oi > m.ceiling} />
                    {num((m.oi / m.ceiling) * 100, 1)}%
                  </div>
                </td>
                <td className={sideClass(m.skew)}>{signed(m.skew)}</td>
                <td>
                  <State state={m.status} />
                </td>
                <td>
                  <button
                    className="icon"
                    aria-label={m.symbol + ' details'}
                    onClick={() => modal({ kind: 'details', symbol: m.symbol })}
                  >
                    <ChevronRight size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
export function Ledger() {
  const { s } = useDesk(),
    t = totals(s)
  const [gap, set] = useState('25%'),
    loss = (t.net * parseInt(gap)) / 100
  const cap = s.pool * 0.2
  return (
    <div className="deskPage">
      <HeaderRow title="Ledger" sub="Pool exposure, reserves and stress scenarios.">
        <Action href="/well">
          The Well <ArrowUpRight size={15} />
        </Action>
      </HeaderRow>
      <div className="statsPanel panel">
        <Stat label="Pool value" caption={'Epoch #' + s.epoch}>
          {money(s.pool)}
        </Stat>
        <Stat label="Gross open interest" caption="Across 10 sample markets">
          {money(t.oi)}
        </Stat>
        <Stat
          label="Absolute net exposure"
          caption={num((t.net / cap) * 100, 1) + '% of the global limit'}
        >
          {money(t.net)}
        </Stat>
        <Stat label="Net limit" caption="20% of the Well">
          {money(cap)}
        </Stat>
      </div>
      <div className="pairGrid">
        <section className="panel stressBox">
          <div className="flexLine">
            <h2>Price gap stress</h2>
            <Tabs items={['10%', '25%', '50%']} active={gap} set={set} label="Price shock" />
          </div>
          <div>
            <div className="equityTitle">−{money(loss)}</div>
            <p>{num((loss / s.pool) * 100)}% of the Well at current exposure</p>
          </div>
          <div className="details">
            <Datum label="Before the shock">{money(s.pool)}</Datum>
            <Meter value={100} />
            <Datum label="After the shock">{money(s.pool - loss)}</Datum>
            <Meter value={s.pool - loss} max={s.pool} />
          </div>
          <p>
            Every price moves {gap} against the pool’s net position at once. This simple sensitivity
            check excludes fees, liquidations and reserve draws.
          </p>
        </section>
        <section className="panel reserveBox">
          <div className="flexLine">
            <h2>Reserve coverage</h2>
            <span className="sampleLabel">Unseeded example</span>
          </div>
          <div className="details">
            <Datum label="Buffer Fund">
              {money(0)} / {money(s.pool * 0.1)}
            </Datum>
            <Meter value={0} />
            <Datum label="Team bond">{money(0)}</Datum>
            <Datum label="Deferred claims in this account">{money(t.claims, 4)}</Datum>
            <Datum label="Accounts with realized losses">No live data</Datum>
          </div>
          <Notice>Either reserve could start at zero. No funding amounts have been confirmed.</Notice>
          <a className="textLink" href="/docs/risks">
            Read about loss exposure <ArrowUpRight size={14} />
          </a>
        </section>
      </div>
      <LimitsTable />
      <div className="pairGrid">
        <section className="panel lossList">
          <div className="panelHead">
            <h2>Loss order</h2>
          </div>
          {waterfall.map(([name, desc], i) => (
            <div className="lossItem" key={i}>
              <span>{i + 1}</span>
              <div>
                <strong>{name}</strong>
                <p>{desc}</p>
              </div>
            </div>
          ))}
        </section>
        <section className="panel feeList">
          <div className="panelHead">
            <h2>Proposed fee split</h2>
            <a className="textLink" href="/docs/fees">
              Fees <ArrowUpRight size={14} />
            </a>
          </div>
          <div>
            <p>The split applies after any referral rebate of up to 10%.</p>
            <div className="compositionBar">
              {[80, 10, 5, 5].map((v, i) => (
                <i
                  key={i}
                  style={{
                    flex: v,
                    background: ['var(--chart)', '#6eabff', '#8fd0bc', '#d6a04b'][i],
                  }}
                />
              ))}
            </div>
            <div className="details">
              {[
                ['Well and reserves', '80%'],
                ['Treasury', '10%'],
                ['Locker discounts · held', '5%'],
                ['Burn · held', '5%'],
              ].map(([k, v]) => (
                <Datum key={k} label={k}>
                  {v}
                </Datum>
              ))}
            </div>
            <Notice>No token yet. Any contract address is fake.</Notice>
          </div>
        </section>
      </div>
    </div>
  )
}
export function Status() {
  const { s, modal } = useDesk(),
    [view, set] = useState('All markets')
  const rows = board(s),
    paused = rows.filter((m) => !m.maxLev || m.delayed || s.outage)
  const data =
    view === 'All markets'
      ? rows
      : view === 'Opens paused'
        ? paused
        : rows.filter((m) => !paused.includes(m))
  return (
    <div className="deskPage">
      <HeaderRow title="Market status" sub="Sample market states and listing checks.">
        <Action onClick={() => modal({ kind: 'settings' })}>Change scenario</Action>
      </HeaderRow>
      <div className="statsPanel panel">
        <Stat label="Open for new positions" caption="Before account limits">
          {rows.length - paused.length} / {rows.length}
        </Stat>
        <Stat label="Opens paused" caption="Reductions allowed">
          {paused.length}
        </Stat>
        <Stat label="Quote service" caption="Simulated response">
          <span className={s.outage ? 'down' : 'up'}>{s.outage ? 'Offline' : 'Available'}</span>
        </Stat>
        <Stat label="Protocol" caption="No live contracts">
          Pre-launch
        </Stat>
      </div>
      <section className="panel">
        <div className="panelHead wrapHeader">
          <h2>Listing checks</h2>
          <Tabs
            items={['All markets', 'Can open', 'Opens paused']}
            active={view}
            set={set}
            label="Status filter"
          />
        </div>
        <div className="panelScroll">
          <table className="dataTable">
            <thead>
              <tr>
                {['Market', 'Status', 'Mark age', 'Market cap', '20-day ADV', 'Details', ''].map(
                  (k) => (
                    <th key={k}>{k}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.symbol}>
                  <td>
                    <a href={'/trade/' + m.symbol}>
                      <Ticker market={m} compact />
                    </a>
                  </td>
                  <td>
                    <State state={m.status} />
                  </td>
                  <td>{age(m.age)}</td>
                  <td>{money(m.cap, 0)}M</td>
                  <td>{money(m.adv, 1)}M</td>
                  <td>
                    {s.outage
                      ? 'No quote'
                      : m.delayed
                        ? 'Withdrawal backlog'
                        : m.cap >= 2000
                          ? 'Above $2B'
                          : m.status === 'Halted'
                            ? 'Trading halt'
                            : m.status === 'Frozen'
                              ? 'Stale prices'
                              : m.status === 'Weekend'
                                ? 'Held mark'
                                : m.status === 'Close-only'
                                  ? 'Reductions only'
                                  : m.status === 'Extended'
                                    ? 'Reduced limits'
                                    : 'Within sample limits'}
                  </td>
                  <td>
                    <button
                      className="icon"
                      aria-label={m.symbol + ' status details'}
                      onClick={() => modal({ kind: 'details', symbol: m.symbol })}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.length && <Blank>No matching markets in this scenario.</Blank>}
      </section>
      <div className="pairGrid">
        <section className="panel textPanel">
          <h2>Price verification</h2>
          <p>
            Before launch, the team needs to verify feed coverage, redistribution rights and how each
            price maps to a US listing. The listing check also requires current, manually reviewed
            market data.
          </p>
          <a className="textLink" href="/docs/status">
            View launch gates <ArrowUpRight size={14} />
          </a>
        </section>
        <section className="panel textPanel">
          <h2>Incidents and filings</h2>
          <p>
            There is no production incident record or live filings feed in this demo. The proposed
            status page would link market events to their supporting reports.
          </p>
          <a className="textLink" href="/docs/sessions">
            Check session rules <ArrowUpRight size={14} />
          </a>
        </section>
      </div>
    </div>
  )
}
const weeks = [
  [
    ['Juniper', 106, 6.42, 2],
    ['Cobalt', 95, 7.5, 1],
    ['Ash', 84, 4.73, 1],
    ['Cedar', 76, 5.22, 0],
    ['Indigo', 69, 3.85, 0],
  ],
  [
    ['Indigo', 114, 8.3, 2],
    ['Ash', 99, 7.48, 2],
    ['Cedar', 82, 6.9, 0],
    ['Juniper', 80, 4.32, 1],
    ['Cobalt', 71, 3.66, 0],
  ],
]
export function Notches() {
  const { s } = useDesk()
  const [week, set] = useState('Week 1')
  const fees = s.history.filter((e) => e.symbol !== 'WELL').reduce((a, e) => a + e.fee, 0)
  return (
    <div className="deskPage">
      <HeaderRow title="Notches" sub="Phase 2 preview · Weekly activity points.">
        <Action href="/docs/notches">
          Scoring rules <ArrowUpRight size={15} />
        </Action>
      </HeaderRow>
      <div className="accountGrid notchGrid">
        <section className="panel boardExamples">
          <div className="panelHead wrapHeader">
            <h2>Notch Board</h2>
            <Tabs active={week} set={set} label="Example week" items={['Week 1', 'Week 2']} />
          </div>
          <div className="panelScroll">
            <table className="dataTable">
              <thead>
                <tr>
                  {['Rank', 'Sample account', 'Fees', 'Referrals', 'Notches'].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks[week === 'Week 1' ? 0 : 1].map(([name, n, fee, r], i) => (
                  <tr key={name}>
                    <td>{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <span className="mockName">
                        <i
                          style={{
                            background: ['#2468f5', '#20a98a', '#f7ac36', '#836ae3', '#626b7a'][i],
                          }}
                        />
                        {name}
                      </span>
                    </td>
                    <td>{money(fee)}</td>
                    <td>{r}</td>
                    <td>
                      <strong>{n}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Illustrative ranks and points. Scoring weights are still open.</p>
        </section>
        <section className="panel pointsPanel">
          <Trophy size={27} />
          <h2>Your demo activity</h2>
          <div className="details">
            <Datum label="Total costs recorded">{num(fees, 4)} USDC</Datum>
            <Datum label="Verified referrals">0</Datum>
            <Datum label="Official points">Unissued</Datum>
          </div>
          <Notice>
            Weekly scores would use eligible fees and referrals who actually trade. Raw volume carries
            no weight. Round trips under a minute are excluded.
          </Notice>
        </section>
      </div>
      <Notice>Notches carry no token claim. No token yet. Any contract address is fake.</Notice>
    </div>
  )
}
