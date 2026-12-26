import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Wallet,
  ArrowUpRight,
  ChevronRight,
  ArrowLeft,
  ChevronDown,
  Copy,
  Check,
  LoaderCircle,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { Dialog } from './Dialog.jsx'
import {
  wallets,
  baseReady,
  readAccount,
  validAddress,
  shortAddress,
  watchProviders,
  walletMessage,
  changeNetwork,
  listenWallet,
  preferredWallet,
  rememberWallet,
} from './wallet.mjs'
import './wallet.css'

function WalletLogo({ id, size = 30 }) {
  return <img src={'/art/' + id + '.svg'} alt="" width={size} height={size} />
}
export default function WalletButton({ desk = false, onShow }) {
  const [providers, detect] = useState({})
  const [open, show] = useState(false)
  const [session, setSession] = useState(null)
  const [busy, setBusy] = useState('')
  const [fault, report] = useState('')
  const [missing, help] = useState('')
  const [needsAdd, offer] = useState(false)
  const [copied, copy] = useState(false)
  const rev = useRef(0),
    restoring = useRef(''),
    button = useRef(),
    lock = useRef(false)
  const wallet = wallets.find((x) => x.key === session?.key)
  const install = wallets.find((x) => x.key === missing)
  const onBase = baseReady(session?.chain)
  function stop() {
    rev.current++
    lock.current = false
    setBusy('')
  }
  function clear(message = '') {
    stop()
    rememberWallet(null)
    restoring.current = ''
    setSession(null)
    report(message)
    offer(false)
    help('')
    copy(false)
  }
  function close() {
    if (lock.current) stop()
    help('')
    report('')
    copy(false)
    show(false)
  }
  function openPanel() {
    onShow?.()
    report('')
    help('')
    copy(false)
    window.dispatchEvent(new Event('eip6963:requestProvider'))
    show(true)
  }
  async function connect(key, p, automatic = false) {
    if (lock.current) return
    report('')
    offer(false)
    help('')
    if (!p) {
      help(key)
      return
    }
    const token = ++rev.current
    lock.current = true
    setBusy(automatic ? 'Checking wallet…' : 'Approve in ' + wallets.find((x) => x.key === key).name)
    try {
      const address = await readAccount(p, !automatic)
      if (token !== rev.current) return
      if (!address) {
        clear(automatic ? '' : 'Choose an account in your wallet and try again.')
        return
      }
      const chain = await p.request({ method: 'eth_chainId' })
      if (token !== rev.current) return
      rememberWallet(key)
      setSession({ key, p, address, chain })
    } catch (e) {
      if (token === rev.current) clear(automatic ? '' : walletMessage(e))
    } finally {
      if (token === rev.current) {
        setBusy('')
        lock.current = false
      }
    }
  }
  useEffect(() => {
    const off = watchProviders(window, detect)
    const back = (e) => {
      if (!e.persisted) return
      stop()
      setSession(null)
      restoring.current = ''
      report('')
      help('')
      show(false)
      window.dispatchEvent(new Event('eip6963:requestProvider'))
      window.dispatchEvent(new Event('ethereum#initialized'))
    }
    window.addEventListener('pageshow', back)
    return () => {
      rev.current++
      off()
      window.removeEventListener('pageshow', back)
    }
  }, [])
  useEffect(() => {
    if (missing && providers[missing]) help('')
    if (session || lock.current) return
    const key = preferredWallet()
    if (!key || restoring.current === key || !providers[key]) return
    restoring.current = key
    connect(key, providers[key], true)
  }, [providers, missing])
  useLayoutEffect(() => {
    if (!session) return
    const p = session.p
    let live = true
    const refresh = async () => {
      if (!live || lock.current) return
      const attempt = ++rev.current
      try {
        const address = await readAccount(p)
        if (!live || attempt !== rev.current) return
        if (!address) {
          clear('Your wallet no longer shares an account.')
          return
        }
        const chain = await p.request({ method: 'eth_chainId' })
        if (!live || attempt !== rev.current) return
        setSession((s) => (s?.p === p ? { ...s, address, chain } : s))
        if (baseReady(chain)) {
          offer(false)
          report('')
        }
      } catch {
        if (live && attempt === rev.current) clear('Check your wallet and reconnect.')
      }
    }
    const unlisten = listenWallet(p, {
      accountsChanged: (accounts) => {
        if (!validAddress(accounts?.[0])) {
          clear('Wallet disconnected.')
          return
        }
        if (!lock.current) rev.current++
        copy(false)
        report('')
        setSession((s) => (s?.p === p ? { ...s, address: accounts[0] } : s))
      },
      chainChanged: (chain) => {
        if (!lock.current) rev.current++
        offer(false)
        report('')
        setSession((s) => (s?.p === p ? { ...s, chain } : s))
      },
      disconnect: () => clear('Wallet disconnected.'),
    })
    window.addEventListener('focus', refresh)
    return () => {
      live = false
      unlisten()
      window.removeEventListener('focus', refresh)
    }
  }, [session?.p])
  async function network(mode) {
    if (!session || lock.current) return
    const token = ++rev.current
    lock.current = true
    setBusy(mode === 'check' ? 'Checking network…' : 'Confirm in ' + wallet.name)
    report('')
    try {
      if (mode !== 'check') await changeNetwork(session.p, mode === 'add')
      if (rev.current !== token) return
      const chain = await session.p.request({ method: 'eth_chainId' })
      const address = await readAccount(session.p)
      if (rev.current !== token) return
      if (!address) {
        clear('Reconnect your wallet.')
        return
      }
      setSession((s) => (s ? { ...s, address, chain } : s))
      offer(false)
      if (!baseReady(chain))
        report(
          mode === 'add'
            ? 'Base was added. Switch to Base to finish.'
            : 'Select Base in your wallet, then check again.',
        )
    } catch (e) {
      if (rev.current !== token) return
      if (
        mode === 'switch' &&
        [e?.code, e?.data?.originalError?.code].some((code) => Number(code) === 4902)
      ) {
        offer(true)
        report(
          'Base is missing. Add Base mainnet with chain ID 8453, ETH and the public RPC at mainnet.base.org.',
        )
      } else report(walletMessage(e))
    } finally {
      if (rev.current === token) {
        setBusy('')
        lock.current = false
      }
    }
  }
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(session.address)
      copy(true)
    } catch {
      report('Select and copy the address above.')
    }
  }
  const addr = session && shortAddress(session.address)
  const text = !session ? 'Connect wallet' : onBase ? addr : 'Switch to Base'
  return (
    <>
      <button
        type="button"
        ref={button}
        className={
          'walletLaunch ' +
          (desk ? 'walletDesk' : 'walletSite') +
          (session ? ' isConnected' : '') +
          (session && !onBase ? ' wrongNetwork' : '')
        }
        onClick={openPanel}
        aria-haspopup="dialog"
        aria-label={!session ? text : text + ' · ' + wallet.name + (onBase ? ' on Base' : '')}
        title={text}
      >
        {session ? <WalletLogo id={session.key} size={18} /> : <Wallet size={17} />}
        <span>
          {session ? (
            text
          ) : (
            <>
              Connect<span className="fullWallet"> wallet</span>
            </>
          )}
        </span>
        {session && <ChevronDown size={14} />}
      </button>
      {open &&
        createPortal(
          <Dialog
            title={
              install
                ? 'Get ' + install.name
                : session
                  ? onBase
                    ? 'Wallet connected'
                    : 'Switch to Base'
                  : 'Connect wallet'
            }
            tag="Base mainnet"
            close={close}
          >
            <div className="walletBody">
              {busy ? (
                <div className="walletPending" role="status">
                  <LoaderCircle size={26} />
                  <strong>{busy}</strong>
                  <p>Check your wallet for a pending request.</p>
                  <button className="walletText" onClick={() => stop()}>
                    Cancel
                  </button>
                </div>
              ) : install ? (
                <>
                  <div className="walletHelp">
                    <WalletLogo id={install.key} size={36} />
                    <p>
                      Open this site in a browser with {install.name} enabled, or use the browser
                      inside the {install.name} mobile app.
                    </p>
                  </div>
                  <a
                    className="walletPrimary"
                    href={install.download}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Get {install.name}
                    <ArrowUpRight size={16} />
                  </a>
                  <button
                    className="walletText"
                    onClick={() => {
                      help('')
                      window.dispatchEvent(new Event('eip6963:requestProvider'))
                    }}
                  >
                    <ArrowLeft size={15} /> Back to wallets
                  </button>
                </>
              ) : session ? (
                <>
                  <div className="walletIdentity">
                    <div>
                      <WalletLogo id={session.key} size={29} />
                      <strong>{wallet.name}</strong>
                      <span className={'walletChain ' + (onBase ? 'ok' : '')}>
                        {onBase ? (
                          <>
                            <img src="/art/base.svg" alt="" width="13" height="13" />
                            Base
                          </>
                        ) : (
                          'Other network'
                        )}
                      </span>
                    </div>
                    <div>
                      <code>{session.address}</code>
                      <button
                        className="icon"
                        onClick={copyAddress}
                        aria-label={copied ? 'Address copied' : 'Copy address'}
                      >
                        {copied ? <Check size={17} /> : <Copy size={17} />}
                      </button>
                    </div>
                  </div>
                  {!onBase ? (
                    <>
                      <p>Select Base mainnet (8453) in {wallet.name} to finish connecting.</p>
                      <button
                        className="walletPrimary"
                        onClick={() => network(needsAdd ? 'add' : 'switch')}
                      >
                        <img alt="" src="/art/base.svg" height="16" width="16" />
                        {needsAdd ? 'Add Base' : 'Switch to Base'}
                      </button>
                      <button className="walletText" onClick={() => network('check')}>
                        Check network again
                      </button>
                    </>
                  ) : (
                    <>
                      <p>
                        Your public address is connected. The trading workspace still uses simulated
                        funds.
                      </p>
                      <button className="walletPrimary" onClick={close}>
                        Done
                      </button>
                    </>
                  )}
                  <button className="walletSecondary" onClick={() => clear()}>
                    <LogOut size={16} />
                    Disconnect
                  </button>
                  <p className="walletFine">
                    Disconnect ends this tab’s session. Manage site permissions in {wallet.name}.
                  </p>
                </>
              ) : (
                <>
                  <p>Choose a wallet to share your public address on Base.</p>
                  <div className="walletList">
                    {wallets.map((w) => (
                      <button key={w.key} onClick={() => connect(w.key, providers[w.key])}>
                        <WalletLogo id={w.key} />
                        <strong>{w.name}</strong>
                        <span>{providers[w.key] ? 'Detected' : 'Get wallet'}</span>
                        <ChevronRight size={17} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {fault && (
                <p className="walletFault" role="alert">
                  {fault}
                </p>
              )}
              {!session && !busy && (
                <div className="walletPrivacy">
                  <ShieldCheck size={18} />
                  <p>No signing or transfers. Demo balances stay separate from your wallet.</p>
                </div>
              )}
            </div>
          </Dialog>,
          button.current?.closest('.desk') ?? document.body,
        )}
    </>
  )
}
