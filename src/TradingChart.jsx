import { useState, useMemo, useRef, useId, useEffect, useEffectEvent } from 'react'
import {
  CandlestickChart,
  ChartSpline,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  MoveRight,
} from 'lucide-react'
import { buildTape, updateTape, fmtTime, compactNumber, intervals } from './tape.mjs'
import { num as format } from './markets.mjs'
import './chart.css'
const mark = (v) => '$' + format(v, 4)

import { clamp as cap, viewport, zoomAround, rescale, minBars } from './viewport.mjs'
const pos = 'var(--bull)',
  neg = 'var(--bear)',
  accent = 'var(--chart)'
const point = (x, y) => x.toFixed(2) + ' ' + y.toFixed(2)
const line = (bars, x, y, key) =>
  bars.map((r, i) => (i ? 'L' : 'M') + point(x(i), y(r[key]))).join(' ')
function Tool({ name, Icon, on, trigger, children, disabled }) {
  return (
    <button
      title={name}
      type="button"
      aria-label={Icon ? name : undefined}
      aria-pressed={on}
      onClick={trigger}
      disabled={disabled}
    >
      {Icon ? <Icon size={16} strokeWidth={1.65} /> : children}
    </button>
  )
}
export default function TradingChart({ market, orders = [], tick = 0 }) {
  const el = useRef(null),
    frame = useRef(null),
    drag = useRef(null),
    points = useRef(new Map()),
    lastTap = useRef(null)
  const [[width, height], measure] = useState([695, 345])
  const [interval, switchTime] = useState('5m'),
    [style, select] = useState('candles')
  const [ema, toggleEMA] = useState(true),
    [volume, toggleVol] = useState(true),
    [bands, showBand] = useState(false)
  const [offset, shift] = useState(0),
    [count, zoom] = useState(null),
    [cursor, inspect] = useState(null),
    [full, expand] = useState(false),
    [manual, adjust] = useState(null)
  const id = 'area' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const { symbol, price, position, anchor } = market
  const source = useMemo(() => buildTape(symbol, interval), [symbol, interval])
  const tape = useMemo(() => updateTape(source, price, tick), [source, price, tick])
  useEffect(() => {
    const observer = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect
      if (w > 0 && h > 0) measure([Math.floor(w), Math.floor(h)])
    })
    observer.observe(el.current)
    return () => observer.disconnect()
  }, [])
  const reset = () => {
    adjust(null)
    drag.current = null
    points.current.clear()
    zoom(null)
    shift(0)
    inspect(null)
  }
  useEffect(() => {
    reset()
  }, [symbol, interval])
  useEffect(() => {
    if (!full) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const old = document.activeElement
    const handler = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        expand(false)
      }
      if (e.key === 'Tab') {
        const controls = [
          ...frame.current.querySelectorAll('button:not(:disabled),[tabindex="0"]'),
        ].filter((c) => c.offsetHeight)
        if (e.shiftKey && document.activeElement === controls[0]) {
          e.preventDefault()
          controls.at(-1)?.focus()
        } else if (!e.shiftKey && document.activeElement === controls.at(-1)) {
          e.preventDefault()
          controls[0]?.focus()
        }
      }
    }
    frame.current.focus()
    document.addEventListener('keydown', handler, true)
    return () => {
      document.body.style.overflow = original
      document.removeEventListener('keydown', handler, true)
      old?.focus({ preventScroll: true })
    }
  }, [full])
  const compact = width < 540,
    sm = width < 355
  const range = viewport(tape.length, count ?? (compact ? 42 : 72), offset)
  const screenCount = range.count,
    maxCount = tape.length
  const bars = tape.slice(range.start, range.end)
  const n = bars.length,
    highlight = cap(cursor?.i ?? n - 1, 0, n - 1),
    bar = bars[highlight]
  const wire = style === 'wire'
  const top = 18,
    plotWidth = Math.max(80, width - (price >= 1000 ? 72 : compact ? 53 : 64))
  const plotHeight = height - 29,
    base = plotHeight - (volume ? Math.round(height * 0.175) : 6)
  const w = plotWidth / (screenCount + 1.75)
  const x = (i) => (i + range.shift) * w
  const recent = position && { side: position.side === 1 ? 'Long' : 'Short', fill: position.entry }
  const levels = orders
    .filter((p) => p.symbol === symbol && Math.abs(p.threshold / price - 1) < 0.08 && !offset)
    .slice(0, 3)
  const displayEntry = recent && !offset && Math.abs(recent.fill / price - 1) < 0.07
  const prices = bars.flatMap((r) => (ema ? [r.high, r.low, r.ema] : [r.high, r.low]))
  if (bands) prices.push(anchor)
  if (displayEntry) prices.push(recent.fill)
  levels.forEach((p) => prices.push(p.threshold))
  const low = Math.min(...prices),
    high = Math.max(...prices),
    pad = Math.max(0.00012 * price, (high - low) * 0.088)
  const axis = manual ?? { center: (high + low) / 2, span: high - low + pad * 2 }
  const hi = axis.center + axis.span / 2,
    lo = hi - axis.span
  const y = (v) => top + ((hi - v) / (hi - lo)) * (base - top)
  const maxV = Math.max(...bars.map((b) => b.volume))
  const last = bars.at(-1)
  const closePath = line(bars, x, y, 'close')
  const rows = compact ? 5 : 6,
    columns = compact ? 4 : 6
  const num = (p) => p.toFixed(price < 10 ? 4 : 3)
  const limit = Math.max(0, tape.length - screenCount)
  const screen = { count: screenCount, offset: range.offset, length: tape.length }
  const scroll = (d) => {
    shift(cap(d, 0, limit))
    inspect(null)
  }
  function place(view) {
    zoom(view.count)
    shift(view.offset < 0.00001 ? 0 : view.offset)
    inspect(null)
  }
  function zoomBy(amount) {
    place(zoomAround(screen, screenCount + amount, range.offset ? 0.5 : 1))
  }
  const at = (e) => {
    const rect = el.current.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  const zone = ({ x, y }) => (x > plotWidth ? 'price' : y > plotHeight ? 'time' : 'plot')
  const heightPx = Math.max(1, base - top)
  const fraction = (p) => cap(p.x / plotWidth, 0, 1)
  const ordinate = (p) => cap((p.y - top) / heightPx, 0, 1)
  function showPoint(p) {
    if (zone(p) !== 'plot') return inspect(null)
    inspect({ i: cap(Math.round(p.x / w - range.shift), 0, n - 1), y: cap(p.y, top, base) })
  }
  function wheel(e) {
    const point = at(e)
    const scale = e.deltaMode === 0 ? 1 : e.deltaMode === 1 ? 16 : heightPx
    const dy = e.deltaY * scale,
      dx = e.deltaX * scale
    if (!dy && !dx) return
    e.preventDefault()
    if (zone(point) === 'price') {
      adjust(rescale(axis, Math.exp(cap(dy * 0.0025, -0.4, 0.4)), ordinate(point), price))
      inspect(null)
    } else if (e.shiftKey || Math.abs(dx) > Math.abs(dy)) {
      scroll(range.offset - (dx || dy) / w)
    } else {
      const f = Math.exp(cap(dy * (e.ctrlKey ? 0.009 : 0.0023), -0.42, 0.42))
      place(zoomAround(screen, screenCount * f, fraction(point)))
    }
  }
  const wheelHandler = useEffectEvent(wheel)
  useEffect(() => {
    const node = el.current
    const handler = (e) => wheelHandler(e)
    node.addEventListener('wheel', handler, { passive: false })
    return () => node.removeEventListener('wheel', handler)
  }, [])
  function pointerStart(e) {
    if (e.button !== 0 || points.current.size >= 2) return
    const p = at(e)
    points.current.set(e.pointerId, p)
    e.currentTarget.setPointerCapture(e.pointerId)
    const [a, b] = points.current.values()
    drag.current = { screen, axis, origin: a, kind: zone(p), step: w }
    if (b) {
      drag.current = {
        screen,
        axis,
        kind: 'pinch',
        origin: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        distance: Math.max(8, Math.hypot(b.x - a.x, b.y - a.y)),
      }
      inspect(null)
    } else showPoint(p)
  }
  function pointer(e) {
    const p = at(e),
      d = drag.current
    const changeCursor = (style) => {
      if (e.currentTarget.style.cursor !== style) e.currentTarget.style.cursor = style
    }
    if (!d) {
      changeCursor(zone(p) === 'price' ? 'ns-resize' : zone(p) === 'time' ? 'ew-resize' : 'crosshair')
      showPoint(p)
      return
    }
    if (!points.current.has(e.pointerId)) return
    points.current.set(e.pointerId, p)
    const [a, b] = points.current.values()
    if (d.kind === 'pinch') {
      if (!b) return
      const dist = Math.max(8, Math.hypot(b.x - a.x, b.y - a.y))
      place(
        zoomAround(
          d.screen,
          (d.screen.count * d.distance) / dist,
          fraction(d.origin),
          fraction({ x: (a.x + b.x) / 2 }),
        ),
      )
      return
    }
    const dx = a.x - d.origin.x,
      dy = a.y - d.origin.y
    if (Math.hypot(dx, dy) < 3 && !d.moved) return
    d.moved = true
    inspect(null)
    if (d.kind === 'price') {
      changeCursor('ns-resize')
      adjust(rescale(d.axis, Math.exp((dy * 2) / heightPx), 0.5, price))
    } else if (d.kind === 'time') {
      changeCursor('ew-resize')
      place(zoomAround(d.screen, d.screen.count * Math.exp((2 * dx) / plotWidth)))
    } else {
      changeCursor('grabbing')
      scroll(d.screen.offset + dx / d.step)
      if (!d.manual && Math.abs(dy) > Math.max(4, Math.abs(dx) * 0.08)) d.manual = true
      if (d.manual) {
        const { span, center } = d.axis
        adjust({ span, center: cap(center + (span * dy) / heightPx, span / 2, price * 2.5) })
      }
    }
  }
  function pointerEnd(e) {
    if (!points.current.delete(e.pointerId)) return
    const d = drag.current
    drag.current = null
    e.currentTarget.style.cursor = ''
    if (e.type === 'pointercancel' || d?.kind === 'pinch') {
      points.current.clear()
      inspect(null)
      return
    }
    if (e.pointerType === 'touch' && d && !d.moved) {
      const tap = lastTap.current,
        p = at(e),
        time = performance.now()
      if (tap && time - tap.time < 330 && Math.hypot(tap.x - p.x, tap.y - p.y) < 24) {
        reset()
        lastTap.current = null
      } else lastTap.current = { ...p, time }
    }
  }
  function keys(e) {
    const k = e.key
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        '0',
        '=',
        'Home',
        'End',
        'Escape',
        '+',
        '-',
        'PageUp',
        'PageDown',
      ].includes(k)
    )
      return
    e.preventDefault()
    if (k === 'Escape') {
      inspect(null)
      return
    }
    if (k === '0') return reset()
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      adjust(rescale(axis, k === 'ArrowUp' ? 0.83 : 1.2, 0.5, price))
      return
    }
    if (k === '+' || k === '-' || k === '=') {
      zoomBy(k === '-' ? 10 : -10)
      return
    }
    if (k === 'PageUp' || k === 'PageDown') {
      scroll(offset + (k === 'PageUp' ? 1 : -1) * Math.floor(n / 2))
      return
    }
    const next = k === 'Home' ? 0 : k === 'End' ? n - 1 : highlight + (k === 'ArrowLeft' ? -1 : 1)
    if ((next < 0 && offset < limit) || (next >= n && offset > 0))
      scroll(offset + (next < 0 ? 1 : -1))
    inspect({ i: cap(next, 0, n - 1) })
  }
  const target = cap(cursor?.y ?? y(bar.close), top, base)
  const focusValue = hi - ((target - top) / (base - top)) * (hi - lo)
  const ticks = Array.from({ length: columns }, (_, i) => Math.round(((n - 1) * i) / (columns - 1)))
  const priceY = y(last.close)
  const fullName = full ? 'Restore chart' : 'Expand chart'
  return (
    <div
      className={'chartFrame' + (full ? ' enlarged' : '')}
      ref={frame}
      role={full ? 'dialog' : 'region'}
      aria-modal={full || undefined}
      tabIndex={-1}
      aria-label={symbol + ' chart'}
    >
      {full && (
        <div className="row focusTitle">
          <strong>{symbol}</strong> <span>{mark(price)} · Simulated prices</span>
        </div>
      )}
      <div className="plotControls">
        <div>
          {Object.keys(intervals).map((iv) => (
            <Tool name={iv} key={iv} on={interval === iv} trigger={() => switchTime(iv)}>
              {iv}
            </Tool>
          ))}
        </div>
        <div>
          <Tool
            name="Candlesticks"
            Icon={CandlestickChart}
            on={!wire}
            trigger={() => select('candles')}
          />
          <Tool name="Line chart" Icon={ChartSpline} on={wire} trigger={() => select('wire')} />
        </div>
        <div className="indicators">
          <Tool name="20-period exponential average" on={ema} trigger={() => toggleEMA(!ema)}>
            EMA 20
          </Tool>
          <Tool name="Volume" on={volume} trigger={() => toggleVol(!volume)}>
            Vol
          </Tool>
          <Tool name="Reference anchor" on={bands} trigger={() => showBand(!bands)}>
            Anchor
          </Tool>
        </div>
        <div className="rightTools">
          <Tool name={fullName} trigger={() => expand(!full)} Icon={full ? Minimize2 : Maximize2} />
        </div>
      </div>
      <div className="ohlc">
        {['open', 'high', 'low', 'close'].map((key) => (
          <span key={key}>
            {key[0].toUpperCase()}{' '}
            <b className={bar.close >= bar.open ? 'pos' : 'neg'}>{num(bar[key])}</b>
          </span>
        ))}
        {volume && !compact && (
          <span>
            Vol <b>{compactNumber(bar.volume)}</b>
          </span>
        )}
        {ema && !compact && (
          <span>
            EMA <b style={{ color: accent }}>{num(bar.ema)}</b>
          </span>
        )}
      </div>
      <div
        className="tapePlot"
        ref={el}
        data-bars={screenCount.toFixed(3)}
        data-offset={range.offset.toFixed(3)}
        data-scale={manual ? 'manual' : 'auto'}
        data-interval={interval}
        tabIndex={0}
        role="slider"
        aria-label={symbol + ' price chart'}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={highlight}
        aria-valuetext={fmtTime(bar, true) + ' close ' + mark(bar.close)}
        aria-describedby={id + 'keys'}
        onPointerMove={pointer}
        onPointerDown={pointerStart}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
        onLostPointerCapture={pointerEnd}
        onDoubleClick={(e) => {
          if (zone(at(e)) === 'price') adjust(null)
          else reset()
        }}
        onContextMenu={(e) => {
          if (e.nativeEvent.pointerType === 'touch') e.preventDefault()
        }}
        onPointerLeave={() => {
          if (!drag.current) inspect(null)
        }}
        onBlur={() => inspect(null)}
        onKeyDown={keys}
      >
        <span id={id + 'keys'} className="srOnly">
          Drag to pan. Scroll or pinch to zoom, or drag either axis to change its scale. Double-click
          to reset. Left and right arrows inspect prices. Page keys pan. Plus and minus zoom. Up and
          down rescale price. Press 0 to reset.
        </span>
        <svg width={width} height={height} aria-hidden="true" fill="none">
          <defs>
            <clipPath id={id + 'price'}>
              <rect width={plotWidth} height={base + 5} />
            </clipPath>
            <clipPath id={id}>
              <rect width={plotWidth} height={plotHeight} />
            </clipPath>
            <linearGradient id={id + 'color'} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor={accent} stopOpacity={wire ? 0.15 : 0} />
              <stop offset="1" stopColor={accent} stopOpacity="0" />
            </linearGradient>
            <path id={id + 'trace'} d={closePath} />
          </defs>
          {Array.from({ length: rows }, (_, i) => {
            const v = hi - ((hi - lo) * i) / (rows - 1),
              Y = y(v)
            return (
              <g key={i}>
                <path d={'M0 ' + Y + 'H' + plotWidth} stroke="var(--ink)" opacity=".085" />
                <text x={width - 3} y={Y + 4} textAnchor="end">
                  {num(v)}
                </text>
              </g>
            )
          })}
          {ticks.map((col, i) => (
            <g key={i}>
              <path d={'M' + x(col) + ' 0V' + plotHeight} stroke="var(--ink)" opacity=".075" />
              <text
                textAnchor={i === 0 ? 'start' : i === columns - 1 ? 'end' : 'middle'}
                x={x(col)}
                y={height - 8}
              >
                {interval === '1h' || interval === '1D' ? bars[col].day : fmtTime(bars[col])}
              </text>
            </g>
          ))}
          <g clipPath={'url(#' + id + ')'}>
            <g clipPath={'url(#' + id + 'price)'}>
              {bands && (
                <g>
                  <path
                    d={'M0 ' + y(anchor) + 'H' + plotWidth}
                    stroke="#a1640f"
                    opacity=".9"
                    strokeDasharray="4 4"
                  />
                  <text x="6" y={y(anchor) - 5} style={{ fill: '#b2761d' }}>
                    Anchor {num(anchor)}
                  </text>
                </g>
              )}
              <path
                d={closePath + ' L' + point(x(n - 1), base) + ' L' + point(x(0), base) + ' Z'}
                fill={'url(#' + id + 'color)'}
              />
              <g stroke={accent} strokeWidth=".65" opacity={wire ? 0.19 : 0}>
                {Array.from({ length: wire ? 14 : 0 }, (_, i) => {
                  const s = (i + 1) / (wire ? 15 : 1)
                  return (
                    <use
                      key={i}
                      href={'#' + id + 'trace'}
                      opacity={(1 - s * 0.91) * (wire ? 0.74 : 0.53)}
                      transform={
                        'matrix(' +
                        (1 - s * 0.23) +
                        ',0,0,' +
                        (1 - s) +
                        ',' +
                        s * 0.115 * plotWidth +
                        ',' +
                        s * base +
                        ')'
                      }
                    />
                  )
                })}
              </g>
              {wire ? (
                <>
                  <path
                    d={closePath}
                    stroke="var(--chart)"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <rect x={x(n - 1) - 4} y={priceY - 4} width="8" height="8" fill={accent} />
                </>
              ) : (
                bars.map((b, i) => {
                  const color = b.close >= b.open ? pos : neg,
                    X = x(i),
                    W = Math.max(1, w * 0.66)
                  return (
                    <g key={i}>
                      <path
                        d={'M' + X + ' ' + y(b.high) + 'V' + y(b.low)}
                        stroke={color}
                        strokeWidth={w < 4 ? 0.8 : 1.1}
                      />
                      <rect
                        x={X - W / 2}
                        width={W}
                        y={y(Math.max(b.open, b.close))}
                        height={Math.max(1.15, Math.abs(y(b.close) - y(b.open)))}
                        rx={w > 6 ? 0.65 : 0}
                        fill={color}
                      />
                    </g>
                  )
                })
              )}
              {ema && (
                <path
                  d={line(bars, x, y, 'ema')}
                  stroke={accent}
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                  opacity=".84"
                />
              )}
            </g>
            {volume &&
              bars.map((b, i) => {
                const h = ((plotHeight - base - 12) * b.volume) / maxV
                return (
                  <rect
                    key={i}
                    x={x(i) - w * 0.35}
                    width={w * 0.7}
                    y={plotHeight - h}
                    height={h}
                    fill={b.close >= b.open ? pos : neg}
                    opacity=".37"
                  />
                )
              })}
            <path
              stroke={accent}
              opacity=".7"
              strokeDasharray="4 4"
              d={'M0 ' + priceY + 'H' + plotWidth}
            />
            {levels.map((p, i) => {
              const y1 = y(p.threshold)
              if (
                y1 < 8 ||
                y1 > base + 4 ||
                levels.slice(0, i).some((q) => Math.abs(y(q.threshold) - y1) < 19)
              )
                return null
              return (
                <g key={p.id}>
                  <path
                    d={'M0 ' + y1 + 'H' + plotWidth}
                    stroke={accent}
                    opacity=".77"
                    strokeDasharray="2 4"
                  />
                  {!cursor && (
                    <g
                      transform={'translate(' + Math.max(0, plotWidth - 130) + ',' + (y1 - 10) + ')'}
                    >
                      <rect
                        width={128}
                        height={20}
                        fill="var(--paper)"
                        stroke={accent}
                        strokeWidth=".65"
                        rx="3"
                      />
                      <text x={64} y={13.6} textAnchor="middle" style={{ fill: accent }}>
                        {p.type + ' ' + p.side.toLowerCase() + ' ' + num(p.threshold)}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
            {displayEntry && !cursor && (
              <g className="entryMark" style={{ color: recent.side === 'Long' ? pos : neg }}>
                <path
                  d={'M0 ' + y(recent.fill) + 'H' + x(n - 1)}
                  stroke="currentColor"
                  strokeOpacity=".55"
                  strokeDasharray="3 5"
                />
                <rect
                  x="1"
                  y={y(recent.fill) - 10}
                  width={price > 999 ? 100 : 90}
                  height="20"
                  rx="3"
                  fill="var(--paper)"
                  stroke="currentColor"
                  strokeWidth=".75"
                />
                <text x="8" y={y(recent.fill) + 3.5} style={{ fill: 'currentColor' }}>
                  {recent.side} {num(recent.fill)}
                </text>
                <circle
                  cx={x(n - 1)}
                  cy={y(recent.fill)}
                  r="4"
                  stroke="currentColor"
                  fill="var(--paper)"
                  strokeWidth="2"
                />
              </g>
            )}
            {cursor && (
              <path
                d={'M' + x(highlight) + ' 0V' + plotHeight + ' M0 ' + target + 'H' + plotWidth}
                stroke="var(--ink)"
                strokeDasharray="3 4"
                strokeOpacity=".62"
              />
            )}
          </g>
          {priceY > 10 && priceY < base + 8 && (!cursor || Math.abs(priceY - target) > 20) && (
            <g>
              <rect
                x={plotWidth + 1}
                width={width - plotWidth - 1}
                height="20"
                y={priceY - 10}
                rx="4"
                fill="var(--blue)"
              />
              <text x={width - 5} y={priceY + 3.7} textAnchor="end" style={{ fill: '#fff' }}>
                {num(last.close)}
              </text>
            </g>
          )}
          {cursor && (
            <g>
              <rect
                x={plotWidth + 1}
                y={target - 10}
                width={width - plotWidth - 1}
                height="20"
                rx="3"
                fill="#343d4b"
              />
              <text x={width - 5} y={target + 3.7} textAnchor="end" style={{ fill: '#fff' }}>
                {num(focusValue)}
              </text>
              <g
                transform={
                  'translate(' +
                  cap(x(highlight) - 64, 0, plotWidth - 128) +
                  ',' +
                  (height - 24) +
                  ')'
                }
              >
                <rect width="128" height="23" rx="3" fill="#242a38" />
                <text x="64" y="15" textAnchor="middle" style={{ fill: '#fff' }}>
                  {fmtTime(bar, true)}
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>
      <div className="scaleTools">
        <Tool
          name="Zoom out"
          Icon={Minus}
          trigger={() => zoomBy(12)}
          disabled={screenCount >= maxCount}
        />
        <Tool
          name="Zoom in"
          Icon={Plus}
          trigger={() => zoomBy(-12)}
          disabled={screenCount <= minBars}
        />
        <Tool name="Reset chart" Icon={RotateCcw} trigger={reset} />
        {manual && (
          <Tool name="Auto price scale" trigger={() => adjust(null)}>
            Auto
          </Tool>
        )}
        {range.offset > 0 && (
          <Tool
            name="Jump to latest"
            Icon={MoveRight}
            trigger={() => {
              adjust(null)
              scroll(0)
            }}
          />
        )}
      </div>
    </div>
  )
}
