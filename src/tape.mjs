// Deterministic, synthetic OHLC and volume. All intervals aggregate the same
// underlying session tape. Nothing in this file calls a market-data service.
import { markets, series } from './markets.mjs'
const tickers = markets.map((m) => m.symbol),
  tokens = Object.fromEntries(markets.map((m) => [m.symbol, m]))
const priceRound = (x) => Math.round(x * 10000) / 10000
export const intervals = { '1m': 1, '5m': 5, '15m': 15, '1h': 60, '1D': 390 }
const minutes = 390
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const compactNumber = (n) => compact.format(n)
export function fmtTime(row, full = false) {
  const h = 570 + row.min
  const time = [Math.floor(h / 60), h % 60].map((i) => String(i).padStart(2, '0')).join(':')
  return row.daily ? row.day : full ? row.day + ' · ' + time + ' ET' : time
}
function random(seed) {
  let n = seed | 0 || 1
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}
const dayList = []
for (let i = 0; dayList.length < 152; i++) {
  const d = new Date(Date.UTC(2026, 11, 18 - i))
  if (d.getUTCDay() > 0 && d.getUTCDay() < 6)
    dayList.push(d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }))
}
function combine(bars, daily = false) {
  return {
    min: bars[0].min,
    day: bars[0].day,
    daily,
    open: bars[0].open,
    high: Math.max(...bars.map((b) => b.high)),
    low: Math.min(...bars.map((b) => b.low)),
    close: bars.at(-1).close,
    volume: bars.reduce((a, b) => a + b.volume, 0),
  }
}
// Build a session in reverse date order from the known next open. Seeded
// Brownian bridges add intrabar movement while keeping both endpoints fixed.
function sliceDay(k, day, close) {
  const seed = (tickers.indexOf(k) + 1) * 3853 + day * 19991
  const rand = random(seed)
  const walk = [0]
  for (let i = 0; i < minutes; i++) walk.push(walk[i] + rand() + rand() + rand() - 1.5)
  const wave = day ? null : series(tokens[k], 145, 1)
  const first = wave ? wave[0] : close / (1 + (rand() - 0.51) * 0.049)
  const result = []
  const depth = (tokens[k].adv * 1e6) / tokens[k].price / minutes / 1.84
  let prev = priceRound(first)
  for (let j = 1; j <= minutes; j++) {
    const progress = j / minutes,
      step = progress * 144
    const left = Math.min(143, Math.floor(step))
    const center = wave
      ? wave[left] + (wave[left + 1] - wave[left]) * (step - left)
      : first + (close - first) * progress
    const bridge = (walk[j] - progress * walk.at(-1)) * (day ? 0.00145 : 0.00063)
    const last = j === minutes ? close : priceRound(center * (1 + bridge))
    const range = Math.abs(last - prev) / center
    const vol = Math.round(
      depth * (rand() * 0.82 + 0.36) * (1 + Math.cos(progress * Math.PI * 2) * 0.26 + range * 270),
    )
    result.push({
      day: dayList[day],
      min: j - 1,
      open: prev,
      close: last,
      high: priceRound(Math.max(prev, last) + center * rand() * 0.00068),
      low: priceRound(Math.min(prev, last) - center * rand() * 0.00068),
      volume: vol,
    })
    prev = last
  }
  return result
}
export function buildTape(k, interval) {
  const unit = intervals[interval]
  if (!unit || !Object.hasOwn(tokens, k)) throw Error('Unknown symbol or interval')
  const list = []
  let close = tokens[k].price
  const daily = unit === minutes
  for (let i = 0; list.length < (daily ? 146 : 240); i++) {
    const bars = sliceDay(k, i, close)
    close = bars[0].open
    const part = []
    for (let a = 0; a < minutes; a += unit) part.push(combine(bars.slice(a, a + unit), daily))
    list.unshift(...part)
  }
  let ema = list[0].close
  return list.map((row) => {
    ema += (2 / 21) * (row.close - ema)
    return { ...row, ema }
  })
}
export function updateTape(tape, price, tick) {
  // Only the still-open bar changes when the demo clock advances.
  const bars = tape.slice(),
    last = bars.at(-1)
  bars[bars.length - 1] = {
    ...last,
    high: Math.max(price, last.high),
    low: Math.min(price, last.low),
    close: price,
    ema: last.ema + (2 / 21) * (price - last.close),
    volume: last.volume + tick * 17,
  }
  return bars
}
export const sessionStats = (tape) => combine(tape.slice(-minutes))
