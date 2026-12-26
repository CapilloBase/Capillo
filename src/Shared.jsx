import WalletButton from './Wallet.jsx'
import { useState, useEffect, useRef } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { Logo } from './Mark.jsx'
export function Btn({ children, href, tone = '', className = '', ...props }) {
  const T = href ? 'a' : 'button'
  return (
    <T className={'btn ' + tone + ' ' + className} href={href} {...props}>
      {children}
      <ArrowRight size={14} strokeWidth={2} />
    </T>
  )
}
export const links = [
  ['Platform', '/#platform'],
  ['Markets', '/markets'],
  ['Fees', '/docs/fees'],
  ['Roadmap', '/#roadmap'],
  ['Docs', '/docs'],
]
export function Header({ plain = false }) {
  const [open, setOpen] = useState(false),
    [stick, setStick] = useState(plain || scrollY > 48)
  const trigger = useRef(null)
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && open) {
        setOpen(false)
        trigger.current.focus()
      }
    }
    function scroll() {
      setStick(plain || scrollY > 48)
    }
    addEventListener('keydown', key)
    addEventListener('scroll', scroll, { passive: true })
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('scroll', scroll)
    }
  }, [open, plain])
  return (
    <header
      className={
        'siteHeader ' + (open ? 'expanded ' : '') + (stick ? 'stuck ' : '') + (plain ? 'plain' : '')
      }
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <Logo />
      <button
        ref={trigger}
        className="menu"
        onClick={() => setOpen(!open)}
        aria-controls="main-nav"
        aria-expanded={open}
        aria-label={open ? 'Close menu' : 'Open menu'}
      >
        {open ? <X /> : <span />}
      </button>
      <nav id="main-nav" onClick={() => setOpen(false)}>
        {links.map(([name, path]) => (
          <a href={path} key={name}>
            {name}
          </a>
        ))}
      </nav>
      <WalletButton onShow={() => setOpen(false)} />
      <Btn href="/trade" tone="frost">
        Open terminal
      </Btn>
    </header>
  )
}
export function useMotion() {
  const [on, set] = useState(false)
  useEffect(() => {
    let q = matchMedia('(prefers-reduced-motion: reduce)')
    const run = () => set(!q.matches && !document.hidden)
    run()
    q.addEventListener('change', run)
    document.addEventListener('visibilitychange', run)
    return () => {
      q.removeEventListener('change', run)
      document.removeEventListener('visibilitychange', run)
    }
  }, [])
  return on
}
export { Dialog } from './Dialog.jsx'
