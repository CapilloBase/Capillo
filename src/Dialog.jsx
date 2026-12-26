import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
export function Dialog({ title, children, close, wide = false, tag }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    const prior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = prior
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBox">
        <div className="dialogHead">
          <div>
            {tag && <small>{tag}</small>}
            <h2>{title}</h2>
          </div>
          <button className="icon" aria-label="Close dialog" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

import './dialog.css'
