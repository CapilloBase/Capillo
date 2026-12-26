import WalletButton from './Wallet.jsx'
import { Portfolio } from './Portfolio.jsx'
import { Well } from './Well.jsx'
import { Ledger, Status, Notches } from './Protocol.jsx'
import './accounts.css'
import Markets from './Board.jsx'
import React, { useState, useEffect, useRef } from 'react'
import {
  Menu,
  PanelLeft,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Check,
  Sun,
  Moon,
  Coins,
  X,
} from 'lucide-react'
import { Logo, Mark } from './Mark.jsx'
import { Asset } from './Assets.jsx'
import { Ticker, State, icons } from './Visuals.jsx'
import { Dialog } from './Shared.jsx'
import {
  Desk,
  useDesk,
  Settings,
  ConfirmReset,
  MarketDetails,
  Favorite,
  Action,
  Tabs,
  Blank,
  sideClass,
  Datum,
  Notice,
  money,
} from './DeskUI.jsx'
import { paths, markets, marketBy, num, signed } from './markets.mjs'
import { initial, board, totals, advance } from './engine.mjs'
import Trade, { TradeModal } from './Trade.jsx'

import './desk.css'
const storage = 'capillo:desk:2'
const read = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def
  } catch {
    return def
  }
}
const store = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const groups = ['Workspace', null, null, 'Liquidity', null, 'Protocol', null, null]
const groupOf = (i) => (i < 3 ? 'Workspace' : i < 5 ? 'Liquidity' : 'Protocol')
function Navigator({ ix, tiny, hide }) {
  const { s } = useDesk()
  return (
    <aside className="rail">
      <div className="railHead">
        {tiny ? (
          <a className="compactLogo" href="/" aria-label="Capillo home">
            <Mark size={25} />
          </a>
        ) : (
          <Logo />
        )}
        {hide && (
          <button className="icon" aria-label="Close navigation" onClick={hide}>
            <X size={19} />
          </button>
        )}
      </div>
      <nav aria-label="Application">
        {paths.map(([label, url], i) => {
          const Icon = icons[i]
          return (
            <React.Fragment key={url}>
              {groups[i] && <div className="navGroup">{groups[i]}</div>}
              <a
                href={url}
                title={label}
                aria-current={ix === i ? 'page' : undefined}
                aria-label={label}
              >
                <Icon size={17} />
                <span>{label}</span>
                {i === 7 && <ArrowUpRight size={14} />}
              </a>
            </React.Fragment>
          )
        })}
      </nav>
      <div className="railBottom">
        <a className="railBalance" href="/portfolio" title={num(s.cash) + ' USDC available'}>
          <Asset label={false} size={20} />
          <span>
            <small>Demo balance</small>
            {num(s.cash)} USDC
          </span>
        </a>
      </div>
    </aside>
  )
}
function Picker({ close }) {
  const { s, symbol } = useDesk()
  const [term, set] = useState(''),
    [tab, choose] = useState('All markets')
  const rows = board(s).filter(
    (m) =>
      (tab === 'All markets' ||
        (tab === 'Watchlist'
          ? s.watch.includes(m.symbol)
          : tab === 'Can open'
            ? m.maxLev && !m.delayed && m.left > 0 && !m.position && !s.outage
            : tab === 'Micro cap'
              ? m.micro
              : !m.micro && m.cap < 2000)) &&
      (m.symbol + ' ' + m.name).toLowerCase().includes(term.trim().toLowerCase()),
  )
  return (
    <Dialog title="Choose a market" wide close={close}>
      <label className="searchBox">
        <Search size={17} />
        <input
          autoFocus
          aria-label="Search markets"
          placeholder="Ticker or company"
          value={term}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && rows.length) location.assign('/trade/' + rows[0].symbol)
          }}
        />
        {term && (
          <button className="icon" aria-label="Clear search" onClick={() => set('')}>
            <X size={16} />
          </button>
        )}
      </label>
      <Tabs
        items={['All markets', 'Watchlist', 'Can open', 'Small cap', 'Micro cap']}
        active={tab}
        set={choose}
        label="Filter markets"
      />
      <div className="pickerList">
        {rows.map((m) => (
          <div key={m.symbol}>
            <Favorite m={m} />
            <a href={'/trade/' + m.symbol} aria-current={symbol === m.symbol ? 'true' : undefined}>
              <Ticker market={m} />
              <State state={m.status} />
              <span>
                {money(m.price)}
                <small className={sideClass(m.change)}>{signed(m.change)}%</small>
              </span>
              <ChevronRight size={15} />
            </a>
          </div>
        ))}
        {!rows.length && (
          <Blank>
            {tab === 'Watchlist' && !s.watch.length
              ? 'Pin markets with the star beside each ticker.'
              : 'No matching markets.'}
          </Blank>
        )}
      </div>
    </Dialog>
  )
}
function Account({ close }) {
  const { s, modal } = useDesk(),
    t = totals(s)
  return (
    <Dialog title="Demo account" tag="This browser only" close={close}>
      <div className="stat">
        <span>Estimated value</span>
        <strong>{money(t.value)}</strong>
      </div>
      <div className="details">
        <Datum label="Available USDC">{num(s.cash, 4)}</Datum>
        <Datum label="Isolated margin">{num(t.locked)}</Datum>
        <Datum label="Unrealized P&L">
          <span className={sideClass(t.gain)}>{signed(t.gain)}</span>
        </Datum>
        <Datum label="Well share value">{num(s.units * (s.nav || 1))}</Datum>
        <Datum label="In queue">{num(t.waiting)}</Datum>
        <Datum label="Deferred gains">{num(t.claims, 4)}</Datum>
      </div>
      <Notice>
        These balances are simulated. Connecting a wallet only shares your address and network. Your
        wallet balance stays separate.
      </Notice>
      <div className="dialogActions">
        <Action onClick={() => modal({ kind: 'settings' })}>Demo settings</Action>
        <Action href="/portfolio" kind="primary">
          Portfolio <ArrowRight size={15} />
        </Action>
      </div>
    </Dialog>
  )
}
function DeskHead({ ix, tiny, collapse, dark, toggle, showNav }) {
  const { s, modal } = useDesk()
  const Theme = dark ? Sun : Moon
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'
  return (
    <header className="deskTop">
      <div className="crumb">
        <button
          className="icon deskOnly"
          onClick={collapse}
          aria-label={tiny ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelLeft size={18} />
        </button>
        <button className="icon mobileOnly" aria-label="Open navigation" onClick={showNav}>
          <Menu size={20} />
        </button>
        <a className="mobileBrand" href="/" aria-label="Capillo home">
          <Mark size={22} />
        </a>
        <span>{groupOf(ix)}</span>
        <ChevronRight size={13} />
        <strong>{paths[ix][0]}</strong>
      </div>
      <div className="deskActions">
        <button
          className="finder"
          title="Search markets"
          aria-keyshortcuts="Meta+K Control+K /"
          onClick={() => modal({ kind: 'picker' })}
        >
          <Search size={16} />
          <span>Search markets</span> <kbd>{shortcut}</kbd>
        </button>
        <button
          className="icon themeButton"
          title={dark ? 'Light mode' : 'Dark mode'}
          aria-label={dark ? 'Light mode' : 'Dark mode'}
          onClick={toggle}
        >
          <Theme size={18} />
        </button>
        <span className="rule"></span>
        <button className="network" onClick={() => modal({ kind: 'network' })}>
          <Asset name="Base" size={15} />
          <ChevronDown size={13} />
        </button>
        <button
          className="demoSettings"
          onClick={() => modal({ kind: 'settings' })}
          aria-label="Demo settings"
        >
          <SlidersHorizontal size={15} /> Demo
        </button>
        <button
          className="accountButton"
          aria-label={'Demo account, ' + num(s.cash) + ' USDC'}
          title="Demo account"
          onClick={() => modal({ kind: 'account' })}
        >
          <Coins size={16} />
          <span>{num(s.cash)}</span>
          <ChevronDown size={14} />
        </button>
        <WalletButton desk />
      </div>
    </header>
  )
}
export default function Workspace({ path }) {
  const section = path[0] === 'dashboard' ? 'trade' : path[0],
    ix = Math.max(
      0,
      paths.findIndex(([, url]) => url === '/' + section),
    )
  const Page = [Markets, Trade, Portfolio, Well, Ledger, Status, Notches][ix]
  const [s, set] = useState(() => {
    const prior = read(storage, null)
    const fresh =
      prior &&
      Array.isArray(prior.orders) &&
      Array.isArray(prior.watch) &&
      Number.isFinite(prior.cash) &&
      Number.isFinite(prior.pool)
        ? advance(prior, 0)
        : initial()
    store(storage, fresh)
    return fresh
  })
  const [tiny, shrink] = useState(() => read('capillo:rail', false)),
    [dark, theme] = useState(() => read('capillo:dark', false))
  const [popup, modal] = useState(null),
    [message, tell] = useState(''),
    [drawer, nav] = useState(false)
  const timer = useRef(),
    mobile = useRef()
  const symbol = marketBy(path[1]?.toUpperCase()).symbol
  const alert = (msg) => {
    clearTimeout(timer.current)
    tell(msg)
    timer.current = setTimeout(() => tell(''), 3600)
  }
  const commit = (next, msg) => {
    set(next)
    if (!store(storage, next)) alert('Storage unavailable. Changes last on this page only.')
    else if (msg) alert(msg)
  }
  const close = () => modal(null)
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector('dialog[open],.enlarged')) return
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
        (e.key === '/' && !e.target.matches('textarea,input,select'))
      ) {
        e.preventDefault()
        modal({ kind: 'picker' })
      }
    }
    const sync = (e) => {
      if (e.key === storage && e.newValue) {
        set(read(storage, initial()))
        modal(null)
      }
    }
    const restore = (e) => {
      if (e.persisted) set(advance(read(storage, initial()), 0))
    }
    addEventListener('keydown', key)
    addEventListener('storage', sync)
    addEventListener('pageshow', restore)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('storage', sync)
      removeEventListener('pageshow', restore)
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    if (drawer) {
      mobile.current?.showModal()
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [drawer])
  useEffect(() => {
    if (s.claims.length) {
      const id = setInterval(() => {
        const next = advance(s, 0)
        if (next.claims.length < s.claims.length) commit(next, 'Deferred gain paid')
      }, 2000)
      return () => clearInterval(id)
    }
  }, [s])
  const toggle = () => {
    theme(!dark)
    store('capillo:dark', !dark)
  }
  const collapse = () => {
    shrink(!tiny)
    store('capillo:rail', !tiny)
  }
  const props = { s, commit, modal, alert, symbol, dark, toggle, close }
  return (
    <Desk.Provider value={props}>
      <div className={'desk ' + (tiny ? 'tiny ' : '') + (dark ? 'dark ' : '') + 'page-' + section}>
        <a className="skip" href="#workspace">
          Skip to workspace
        </a>
        <div className="fixedRail">
          <Navigator ix={ix} tiny={tiny} />
        </div>
        <div className="deskMain">
          <DeskHead
            ix={ix}
            tiny={tiny}
            collapse={collapse}
            dark={dark}
            toggle={toggle}
            showNav={() => nav(true)}
          />
          <main id="workspace">
            <Page key={section} symbol={symbol} />
          </main>
          <div className="deskFooter">
            <span>
              <span className="dot" />
              Simulated prices &amp; balances
            </span>
            <a href="/docs/risks">
              Risk guide <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        {drawer && (
          <dialog
            aria-label="Navigation"
            ref={mobile}
            className="mobileDrawer"
            onCancel={() => nav(false)}
            onClick={(e) => {
              if (e.target === mobile.current) nav(false)
            }}
          >
            <Navigator ix={ix} hide={() => nav(false)} />
          </dialog>
        )}
        {popup?.kind === 'picker' ? (
          <Picker close={close} />
        ) : popup?.kind === 'details' ? (
          <MarketDetails symbol={popup.symbol || symbol} close={close} />
        ) : popup?.kind === 'settings' ? (
          <Settings close={close} symbol={popup.symbol || symbol} />
        ) : popup?.kind === 'reset' ? (
          <ConfirmReset close={close} />
        ) : popup?.kind === 'account' ? (
          <Account close={close} />
        ) : popup?.kind === 'network' ? (
          <Dialog title="Network" close={close}>
            <div className="details">
              <Datum label="Target network">
                <Asset name="Base" />
              </Datum>
              <Datum label="Chain ID">8453</Datum>
              <Datum label="Settlement">
                <Asset />
              </Datum>
            </div>
            <Notice>
              Connect MetaMask or Phantom on Base to display your address. Trading and balances stay
              simulated. No transactions are sent.
            </Notice>
            <Action href="/docs/status">
              Launch status <ArrowUpRight size={15} />
            </Action>
          </Dialog>
        ) : (
          popup && <TradeModal item={popup} close={close} />
        )}
        {message && (
          <div className="toast" role="status">
            <Check size={16} />
            {message}
            <button aria-label="Dismiss message" onClick={() => tell('')}>
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </Desk.Provider>
  )
}
import './controls.css'
