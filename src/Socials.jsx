import { useState, useEffect, useRef, useId } from 'react'
import { socials, socialDestination } from './socials.mjs'

export default function Socials() {
  const [active, set] = useState(null)
  const group = useRef()
  const uid = useId()
  useEffect(() => {
    if (!active) return
    const outside = (e) => {
      if (!group.current?.contains(e.target)) set(null)
    }
    const key = (e) => {
      if (e.key === 'Escape') set(null)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
    }
  }, [active])
  return (
    <div
      ref={group}
      role="group"
      aria-label="Capillo social channels"
      className="footIcons"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(null)
      }}
    >
      {socials.map((item) => {
        const href = socialDestination(item)
        const icon = <img width="17" height="17" src={'/art/' + item.id + '.svg'} alt="" />
        const expanded = active === item.id
        return href ? (
          <a
            key={item.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label + ' (opens in a new tab)'}
          >
            {icon}
          </a>
        ) : (
          <button
            key={item.id}
            type="button"
            aria-expanded={expanded}
            aria-controls={uid}
            aria-label={item.label + ' · Coming soon'}
            onClick={() => set(expanded ? null : item.id)}
          >
            {icon}
          </button>
        )
      })}
      <span id={uid} role="status" className="footHint" hidden={!active}>
        {active ? socials.find((x) => x.id === active)?.label + ' · Coming soon' : ''}
      </span>
    </div>
  )
}
