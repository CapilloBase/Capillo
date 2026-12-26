import Socials from './Socials.jsx'
import { useState, useEffect, useRef } from 'react'
import {
  ArrowUpRight,
  Plus,
  Check,
  CircleAlert,
  Clock4,
  ShieldCheck,
  Scale,
  ScanLine,
  Layers,
  FileCode2,
  ArrowDownUp,
  ChartCandlestick,
  Wallet,
  Workflow,
  CheckCircle,
} from 'lucide-react'
import { Btn, Dialog, useMotion, links } from './Shared.jsx'
import { Mark, Logo } from './Mark.jsx'
import './sections.css'

function Head({ label, children, sub }) {
  return (
    <div className="sectionHead">
      <div className="caption">{label}</div>
      <h2>{children}</h2>
      {sub && <p>{sub}</p>}
    </div>
  )
}
const benefits = [
  [
    ScanLine,
    'The $2 billion cutoff',
    'A US listing needs a market cap below $2B, a price of at least $1, $2M in average daily volume over 20 sessions and a live anchor feed.',
  ],
  [
    Scale,
    'Limits that move with the pool',
    'In the proposed launch model, a market can hold up to 2% of the Well in open positions. One position can take up to 1%, subject to available room.',
  ],
  [
    Clock4,
    'Three minutes to confirm',
    'In regular trading, liquidation requires a fresh mark and anchor that agree. The position must stay below maintenance for at least 180 seconds across three or more marks.',
  ],
  [
    ShieldCheck,
    'An exit without a quote',
    'If the quote service goes down, you can close directly at the on-chain mark with ETH for gas. A wider spread applies. With both prices stale, an exit pays no gain.',
  ],
]
function Rules() {
  const before = [
    'A price jumps on a thin print',
    'The reference price goes stale',
    'A stock crosses $2B',
    'The quote service stops',
  ]
  const after = [
    'Check the mark against its anchor',
    'Freeze new positions',
    'Allow trims and closes only',
    'Exit at the on-chain mark',
  ]
  return (
    <>
      <section className="block problem" id="about">
        <Head label="The problem">What happens when a small cap gaps?</Head>
        <h3>
          A stock can reopen far from Friday’s close. To size a market, Capillo estimates how much the
          Well could lose if the price moved 50% against it.
        </h3>
        <div className="conveyor">
          {[before, after].map((a, i) => (
            <div key={i} className={i ? 'patterned' : ''}>
              <div>
                {[...a, ...a].map((v, j) => (
                  <span key={j} aria-hidden={j >= 4}>
                    {i ? <CheckCircle /> : <CircleAlert />}
                    {v}
                  </span>
                ))}
              </div>
            </div>
          ))}
          <span className="centerMark">
            <Mark size={58} />
          </span>
        </div>
      </section>
      <section className="block rules">
        <div className="rowTitle">
          <Head label="Market rules">What it takes to open a position</Head>
          <Btn href="/docs/markets">Listing rules</Btn>
        </div>
        <div className="benefits">
          {benefits.map(([I, title, body]) => (
            <div key={title}>
              <h3>
                <I size={24} />
                {title}
              </h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
function How() {
  const items = [
    ['Choose a market', 'Check the session, mark age and room left under the cap.'],
    [
      'Size your trade',
      'Set isolated USDC margin and leverage. Review fees and the liquidation estimate.',
    ],
    [
      'Manage the position',
      'Trim part of the position or close it. A direct exit is available if quotes stop.',
    ],
  ]
  return (
    <section id="how" className="block centered steps">
      <Head label="How it works">From market to position</Head>
      <div className="stepGrid patterned">
        {items.map(([title, body], i) => (
          <div key={i}>
            <span>0{i + 1}</span>
            <div className="stepArt" aria-hidden="true">
              {i === 0 ? (
                <div className="searchArt">
                  <span>ABCD / USDC</span>
                  <i />
                </div>
              ) : i === 1 ? (
                <div className="orb" />
              ) : (
                <div className="artIcons">
                  {[
                    ChartCandlestick,
                    Wallet,
                    ArrowDownUp,
                    Clock4,
                    ShieldCheck,
                    ChartCandlestick,
                    Wallet,
                    ArrowDownUp,
                    Clock4,
                    ShieldCheck,
                  ].map((I, j) => (
                    <span key={j}>
                      <I size={24} />
                    </span>
                  ))}
                </div>
              )}
            </div>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
      <Btn href="/trade/ABCD">Simulate a trade</Btn>
    </section>
  )
}
function Figure({ value, unit, label }) {
  const [n, setN] = useState(value),
    ref = useRef(null),
    motion = useMotion()
  useEffect(() => {
    if (!motion) {
      setN(value)
      return
    }
    let id
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        let start = performance.now()
        const draw = (t) => {
          const p = Math.max(0, Math.min((t - start) / 1050, 1))
          setN(Math.round(value * (1 - (1 - p) ** 3)))
          if (p < 1) id = requestAnimationFrame(draw)
        }
        id = requestAnimationFrame(draw)
      },
      { threshold: 0.35 },
    )
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
    }
  }, [motion, value])
  return (
    <div ref={ref}>
      <strong>
        {n.toLocaleString('en-US')}
        {unit}
      </strong>
      <p>{label}</p>
    </div>
  )
}
function Platform() {
  return (
    <section className="block centered platform" id="platform">
      <Head
        label="The platform"
        sub="The Well takes the other side of every trade. These figures show the proposed launch limits for a fully funded example pool. Actual capacity would depend on exposure and the session."
      >
        How the Well sets
        <br /> market capacity
      </Head>
      <div className="figures">
        <Figure value={25000} label="USDC in the example Well" />
        <Figure value={500} label="USDC per market at most" />
        <Figure value={250} label="USDC per position at most" />
      </div>
      <a href="/trade" className="platformImage patterned" aria-label="Open the trading terminal">
        <img
          src="/art/terminal.webp"
          width="1480"
          height="868"
          loading="eager"
          alt="Illustrative ABCD chart, trade ticket and positions"
        />
      </a>
      <Btn href="/trade">Open terminal</Btn>
    </section>
  )
}
const sessions = [
  [
    'Regular session',
    'Proposed leverage runs up to 3× for micro caps and 5× for small caps. Opening minutes have tighter limits.',
    'Open',
    '/docs/fees',
  ],
  [
    'Extended hours',
    'A fresh anchor allows smaller positions before and after the session, with a wider spread.',
    'Half-size ceiling',
    '/docs/sessions',
  ],
  [
    'Weekend band',
    'Small trades use Friday’s held mark with an extra spread. Price moves alone cannot trigger liquidation.',
    'Held mark',
    '/docs/weekend',
  ],
]
function Sessions() {
  return (
    <section id="sessions" className="block centered sessions">
      <Head label="Trading hours">
        How a market changes
        <br /> after the bell
      </Head>
      <div className="sessionGrid">
        {sessions.map(([title, body, badge, path]) => (
          <a key={title} href={path}>
            <div className="patterned">
              <h3>{title}</h3>
              <p>{body}</p>
              <span>{badge}</span>
            </div>
            <div className="read">Read more</div>
          </a>
        ))}
      </div>
      <Btn href="/docs/sessions">All market states</Btn>
    </section>
  )
}
export const phases = [
  [
    'M0',
    'Verification',
    'Before launch',
    'Check price coverage and usage rights first. If G1 fails, trading cannot open.',
    [
      'G1 · Confirm eligible feeds on chain 4663 and permission to carry the prices to Base.',
      'G2–G3 · Test USDC authorizations and the Base sequencer checks.',
      'G4–G6 · Review code licensing, market coverage and each data source.',
      'G7–G8 · Recheck the name, public claims and Base documentation.',
    ],
    ScanLine,
  ],
  [
    '01',
    'Perpetuals',
    'Proposed launch',
    'The first release would support up to 8–12 eligible names, depending on verified feed coverage.',
    [
      'Build the venue, mark checks, isolated positions and direct exits.',
      'Implement the Well, reserves, fee routing and deferred claims.',
      'Test liquidations, halts, gaps, withdrawal queues and signer outages.',
      'Publish the ledger and market status before opening with small limits.',
    ],
    Layers,
  ],
  [
    '02',
    'Signed orders',
    'Planned',
    'More order types and access tools depend on a stable first phase.',
    [
      'Add limit, stop, take-gain, stop-loss, bracket and time-sliced orders.',
      'Test the courier for signed submissions and the public API and MCP tools.',
      'Introduce the Notch Board. Activity points confer no token claim.',
      'Any $CPLO release needs a separate launch decision.',
    ],
    FileCode2,
  ],
  [
    '03+',
    'New markets',
    'Gated',
    'Each later market type needs its own evidence and safeguards.',
    [
      'Phase 3 · Keep small-cap options in shadow mode until each ticker has two independent price origins.',
      'Phase 4 · Markets pegged to OTCQB or OTCQX names are a separate proposal. No such markets are live.',
      'Timing depends on verification and results from the prior phases.',
    ],
    Workflow,
  ],
]
function Roadmap() {
  const [open, set] = useState(null)
  return (
    <section id="roadmap" className="block roadmap">
      <div className="rowTitle">
        <h2>
          What has to happen
          <br /> before launch
        </h2>
        <p>
          Capillo is in the design stage. The first decision rests on whether enough eligible stocks
          have a usable price feed.
        </p>
      </div>
      <div>
        <div className="caption">Roadmap</div>
        <div className="roadGrid">
          {phases.map(([id, title, state, body, items, I], i) => (
            <button key={id} onClick={() => set(i)}>
              <div className="patterned">
                <I size={30} />
                <strong>{i ? 'Phase ' + id : 'Gate ' + id}</strong>
                <ArrowUpRight size={17} />
              </div>
              <span>{title}</span>
              <small>{state}</small>
            </button>
          ))}
        </div>
      </div>
      {open !== null && (
        <Dialog tag={phases[open][2]} title={phases[open][1]} close={() => set(null)}>
          <p>{phases[open][3]}</p>
          <ol className="gates">
            {phases[open][4].map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ol>
          <div className="switchers">
            {phases.map(([id], i) => (
              <button aria-pressed={open === i} key={i} onClick={() => set(i)}>
                {id}
              </button>
            ))}
          </div>
        </Dialog>
      )}
    </section>
  )
}
const cases = [
  [
    'Open',
    '30 USDC of margin at 3× opens a 90 USDC long. At $8.00, that represents 11.25 units of price exposure.',
    '8.00',
    'Entry price',
    '30 × 3',
  ],
  [
    'Gain',
    'After the first minute, a move to $8.80 puts the long up 9 USDC before fees, spread and borrow costs.',
    '8.80',
    'Mark up 10%',
    '+9',
  ],
  [
    'Loss',
    'If ABCD falls to $7.20 instead, the position loses 9 USDC. That leaves 21 USDC of margin before costs.',
    '7.20',
    'Mark down 10%',
    '−9',
  ],
]
function Study() {
  const [ix, set] = useState(0)
  const [title, body, price, caption, result] = cases[ix]
  return (
    <section id="example" className="block centered study">
      <Head label="Worked example">
        A long position
        <br /> in ABCD
      </Head>
      <div className="studyPanel">
        <div className="caseBody">
          <div className="caption">Illustration · {title}</div>
          <p aria-live="polite">{body}</p>
          <Btn href="/trade/ABCD">Try this trade</Btn>
          <div className="thumbs">
            {cases.map(([label], i) => (
              <button
                key={i}
                aria-label={label + ' example'}
                aria-pressed={ix === i}
                onClick={() => set(i)}
              >
                <img alt="" src={'/art/case-' + i + '.webp'} loading="eager" />
              </button>
            ))}
          </div>
        </div>
        <div
          key={ix}
          className="casePhoto patterned"
          style={{ '--photo': 'url(/art/case-' + ix + '.webp)' }}
        >
          <div>
            <div>
              ABCD · ${price}
              <small>{caption} · Fictional market</small>
            </div>
            <b>{result}</b>
          </div>
        </div>
      </div>
    </section>
  )
}
export const questions = [
  [
    'What do I hold when I trade?',
    'A synthetic perpetual tracks a stock price and settles in USDC. You receive no stock, voting rights or dividends. This demo uses fictional prices and balances.',
  ],
  [
    'Which stocks could qualify?',
    'US-listed companies below $2B in market value, priced at $1 or more, with at least $2M in daily dollar volume averaged over 20 sessions and a verified anchor feed. A failed test makes the market close-only.',
  ],
  [
    'Can the Well lose money?',
    'Yes. Trader gains reduce the value of Well shares. Reserves may start empty, and gaps can exceed the stress assumptions. Withdrawals can take more than 72 hours.',
  ],
  [
    'What if a price feed stops?',
    'A frozen market blocks new positions. Direct exits use the last accepted mark with a wider spread of at least 2%. If both prices are stale, losses apply and gains are withheld. A direct exit requires a functioning chain and ETH for gas.',
  ],
  [
    'Is Capillo live?',
    'No. The design is unaudited and feed access is unverified. No deposits or trades here move real funds. No token yet. Any contract address is fake.',
  ],
]
function FAQ() {
  const [ix, set] = useState(0)
  return (
    <section className="block faq" id="faq">
      <Head label="FAQ">
        Frequently asked
        <br /> questions
      </Head>
      <div>
        {questions.map(([q, a], i) => (
          <div key={i} className={i === ix ? 'question expanded' : 'question'}>
            <button
              aria-expanded={i === ix}
              aria-controls={'answer' + i}
              onClick={() => set(i === ix ? -1 : i)}
            >
              {q}
              <Plus size={22} />
            </button>
            <div id={'answer' + i} className="answer">
              <div>
                <p>{a}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Foot() {
  return (
    <footer className="end">
      <div className="footerBody">
        <div>
          <Logo />
          <p>
            US small-cap perpetuals on Base.
            <br />
            Pre-launch design. Unaudited.
          </p>
          <Socials />
        </div>
        {[
          ['Capillo', [...links, ['FAQ', '/#faq']]],
          [
            'Workspace',
            [
              ['Trade', '/trade'],
              ['Portfolio', '/portfolio'],
              ['The Well', '/well'],
              ['Ledger', '/ledger'],
              ['Notches', '/notches'],
              ['Market status', '/status'],
            ],
          ],
          [
            'Resources',
            [
              ['Risks', '/docs/risks'],
              ['Demo terms', '/docs/terms'],
              ['Privacy', '/docs/privacy'],
            ],
          ],
        ].map(([k, items]) => (
          <div key={k}>
            <strong>{k}</strong>
            {items.map(([l, href]) => (
              <a key={l} href={href}>
                {l}
              </a>
            ))}
          </div>
        ))}
      </div>
      <div className="footNote">
        <span>© 2026 Capillo</span>
        <span>No token yet. Any contract address is fake.</span>
      </div>
    </footer>
  )
}
export default function Sections() {
  return (
    <>
      <Rules />
      <How />
      <Platform />
      <Sessions />
      <Roadmap />
      <Study />
      <FAQ />
      <section className="last patterned">
        <Head label="Capillo demo">See how much room a market has for your trade.</Head>
        <div className="buttons">
          <Btn href="/trade" tone="light">
            Try the demo
          </Btn>
          <Btn href="/docs" tone="frost">
            Read the docs
          </Btn>
        </div>
      </section>
      <Foot />
    </>
  )
}
