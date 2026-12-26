import { series } from './markets.mjs'
import {
  ChartCandlestick,
  LayoutGrid,
  Wallet,
  Layers,
  BookOpen,
  Activity,
  Trophy,
  Library,
} from 'lucide-react'

import './visuals.css'
import { Insignia } from './Assets.jsx'
export const icons = [
  LayoutGrid,
  ChartCandlestick,
  Wallet,
  Layers,
  Library,
  Activity,
  Trophy,
  BookOpen,
]
export function Spark({ market: m, color = false }) {
  const values = series(m),
    lo = Math.min(...values),
    scale = 26 / (Math.max(...values) - lo || 1)
  const d = values
    .map(
      (v, i) =>
        (i ? 'L' : 'M') + (2 + i * 1.55).toFixed(1) + ' ' + (30 - (v - lo) * scale).toFixed(1),
    )
    .join('')
  return (
    <svg
      className={'spark ' + (color ? 'blue' : m.change > 0 ? 'up' : 'down')}
      viewBox="0 0 108 34"
      aria-hidden="true"
    >
      <path d={d + 'L106 34H2Z'} fill="currentColor" opacity=".055" />
      <path d={d} stroke="currentColor" fill="none" strokeWidth="1.45" strokeLinejoin="round" />
    </svg>
  )
}
export function Ticker({ market: m, compact = false }) {
  return (
    <span className="ticker">
      <Insignia m={m} />
      <span>
        {m.symbol}
        {!compact && <small>{m.name}</small>}
      </span>
    </span>
  )
}
export function State({ state }) {
  return <span className={'state ' + state.toLowerCase()}>{state}</span>
}
export function PreviewBoard() {
  return (
    <a href="/markets" aria-label="Explore all sample markets" className="previewBoard">
      <img
        src="/art/markets.webp"
        width="1376"
        height="744"
        alt="Capillo markets with prices, position limits and remaining capacity"
        fetchPriority="high"
      />
    </a>
  )
}
