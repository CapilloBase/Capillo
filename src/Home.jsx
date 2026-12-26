import { Header, Btn } from './Shared.jsx'
import Sections from './Sections.jsx'
import Field from './Field.jsx'
import { markets, signed } from './markets.mjs'
import { PreviewBoard, Ticker } from './Visuals.jsx'
import './home.css'
function Hero() {
  return (
    <>
      <a className="notice" href="/docs/status">
        Pre-launch preview · Sample data only
      </a>
      <Header />
      <section className="hero patterned">
        <Field />
        <div className="heroWrap">
          <div className="headline">
            <div className="heroTitle">
              <div className="caption">Perpetuals on Base</div>
              <h1>
                Trade US <span className="kept">small-cap</span> perps against one pool.
              </h1>
            </div>
            <div className="heroSide">
              <p>
                Go long or short with USDC. Each market has a limit based on what the pool could lose
                if the price gaps.
              </p>
              <div className="buttons">
                <Btn href="/trade" tone="light">
                  Try the demo
                </Btn>
                <Btn href="/docs" tone="frost">
                  Read the docs
                </Btn>
              </div>
            </div>
          </div>
          <PreviewBoard />
        </div>
      </section>
      <div className="tape">
        <div>
          {[0, 1].map((n) => (
            <div className="strip" aria-hidden={n === 1} key={n}>
              {markets.map((m) => (
                <a key={m.symbol} tabIndex={n ? -1 : 0} href={'/trade/' + m.symbol}>
                  <Ticker market={m} compact />
                  <span className={m.change > 0 ? 'up' : 'down'}>{signed(m.change)}%</span>
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
export default function Home() {
  return (
    <main className="landing">
      <Hero />
      <Sections />
    </main>
  )
}
