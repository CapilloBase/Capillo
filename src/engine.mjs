import { markets, marketBy } from './markets.mjs'
// Local, fictional session. No network, custody or transaction signing.
// Parameters without an approved value are isolated here for the preview only.
export const SAMPLE = {
  maintenance: 0.05,
  borrow: 0.0001,
  fallback: 0.02,
  weekend: 0.02,
  slippageAtCap: 0.006,
  sharePrice: 1,
  baseline: 25000,
}
export const round = (v) => Math.round(v * 1e6) / 1e6
export function initial(now = Date.now()) {
  const positions = [
    {
      symbol: 'NRVA',
      side: -1,
      size: 120,
      margin: 40,
      entry: 16.96,
      leverage: 3,
      opened: now - 2400000,
    },
    {
      symbol: 'FLNT',
      side: 1,
      size: 80,
      margin: 40,
      entry: 21.91,
      leverage: 2,
      opened: now - 1440000,
    },
  ]
  return {
    cash: 1000,
    pool: SAMPLE.baseline,
    units: 600,
    nav: 1,
    epoch: 843,
    queue: [],
    history: positions
      .map((x) => ({
        at: x.opened,
        symbol: x.symbol,
        action: x.side === 1 ? 'Open long' : 'Open short',
        size: x.size,
        price: x.entry,
        fee: x.size * 0.0008,
      }))
      .reverse(),
    positions,
    watch: ['ABCD', 'NRVA', 'QLNE', 'VYRD', 'FLNT', 'TLLY'],
    orders: [],
    outage: false,
    guardStart: null,
    usedWindow: 0,
    changedAt: now,
    shifts: {},
    elapsed: 0,
    scenario: 'Default',
    claims: [],
    paid: [],
  }
}
export const nowOf = (s) => Date.now() + s.elapsed
export function quoteMarket(s, m) {
  const p = s.positions.find((x) => x.symbol === m.symbol)
  const base = m.symbol === 'NRVA' ? 120 : m.symbol === 'FLNT' ? 80 : 0
  const orig = m.symbol === 'NRVA' ? -1 : 1
  const oi = m.oi - base + (p?.size || 0),
    skew = m.skew - base * orig + (p ? p.size * p.side : 0)
  const status =
    m.cap >= 2000 || m.adv < 2 || m.price < 1
      ? 'Close-only'
      : s.scenario === 'Default'
        ? m.status
        : s.scenario
  const shift = s.shifts[m.symbol] || 0
  const price = round(m.price * (1 + shift / 100))
  const anchor = round(m.anchor * (1 + shift / 100))
  const delayed = isDelayed(s),
    factor = delayed ? 0.5 : 1
  const ceiling = Math.min(s.pool * 0.02, m.adv * 1e4) * factor,
    netMax = s.pool * 0.04 * factor,
    left = Math.max(0, ceiling - oi)
  const maxLev =
    { Open: m.micro ? 3 : 5, Extended: m.micro ? 1.5 : 2.5, Weekend: m.micro ? 1.5 : 2 }[status] || 0
  const guarded = status === 'Open' && s.guardStart != null && nowOf(s) - s.guardStart < 1200000
  const spread =
    {
      Open: guarded ? 0.005 : 0,
      Extended: 0.005,
      Weekend: SAMPLE.weekend,
      Frozen: 0.02,
      Halted: 0.03,
      'Close-only': 0.02,
    }[status] || 0
  const cap = { Open: 0.01, Extended: 0.005, Weekend: 0.0025 }[status] || 0
  return {
    ...m,
    price,
    anchor,
    status,
    change: 100 * ((1 + m.change / 100) * (1 + shift / 100) - 1),
    age: status === 'Frozen' ? 224 : status === 'Weekend' ? 68400 : status === m.status ? m.age : 12,
    oi,
    skew,
    ceiling,
    netMax,
    left,
    delayed,
    guarded,
    maxLev,
    spread,
    limit: Math.max(0, Math.min(s.pool * cap, left)),
    feeRate: m.micro ? 0.0012 : 0.0008,
    position: p,
  }
}
export const board = (s) => markets.map((m) => quoteMarket(s, m))
export const getMarket = (s, sym) => quoteMarket(s, marketBy(sym))
export const borrowed = (m, side) =>
  Math.max(
    m.oi > m.ceiling * 0.8 ? SAMPLE.borrow : 0,
    side * m.skew > 0 ? SAMPLE.borrow * (m.skew / m.netMax) ** 2 : 0,
  )
export function capacity(s, m, side) {
  if (!m.maxLev || m.position || m.delayed) return 0
  const global =
    s.pool * 0.2 -
    board(s)
      .filter((x) => x.symbol !== m.symbol)
      .reduce((t, x) => t + Math.abs(x.skew), 0)
  return round(Math.max(0, Math.min(m.limit, Math.min(global, m.netMax) - m.skew * side)))
}
export function preview(s, sym, side, margin, leverage) {
  const m = getMarket(s, sym),
    size = round(margin * leverage),
    max = capacity(s, m, side)
  const impact = ((m.skew + (side * size) / 2) * SAMPLE.slippageAtCap) / m.netMax
  const entry = m.price * (1 + impact + m.spread * side)
  const fee = round(size * m.feeRate),
    total = round(margin + fee)
  const liq = entry * (1 - side * (1 / leverage - SAMPLE.maintenance))
  const after = { ...m, oi: m.oi + size, skew: m.skew + side * size }
  let error = ''
  if (m.symbol !== sym) error = 'Unknown market'
  else if (s.outage) error = 'Quote service unavailable'
  else if (m.delayed) error = 'Withdrawals pending over 72h'
  else if (!m.maxLev) error = m.status + ' · New positions paused'
  else if (m.position) error = 'Close your existing ' + m.symbol + ' position first'
  else if (
    !Number.isFinite(size) ||
    !Number.isFinite(margin) ||
    margin < 0.01 ||
    ![-1, 1].includes(side)
  )
    error = 'Enter at least 0.01 USDC'
  else if (!Number.isFinite(leverage) || leverage < 1 || leverage > m.maxLev)
    error = 'Outside the session leverage limit'
  else if (size > max) error = 'Above available capacity'
  else if (total > s.cash) error = 'Insufficient demo balance'
  return {
    symbol: sym,
    side,
    size,
    margin,
    leverage,
    entry,
    fee,
    total,
    liq,
    impact,
    spread: m.spread,
    max,
    borrow: borrowed(after, side),
    error,
  }
}
function record(s, item, at = nowOf(s)) {
  return [{ ...item, at }, ...s.history].slice(0, 200)
}
export function openPosition(s, order) {
  const { symbol, side, margin, leverage } = order
  const q = preview(s, symbol, side, margin, leverage)
  if (q.error) throw Error(q.error)
  const p = { symbol, side, margin, leverage, entry: q.entry, size: q.size, opened: nowOf(s) }
  return {
    ...s,
    cash: round(s.cash - q.total),
    positions: [p, ...s.positions],
    history: record(s, {
      symbol,
      action: side === 1 ? 'Open long' : 'Open short',
      size: q.size,
      price: q.entry,
      fee: q.fee,
    }),
  }
}
export const pnl = (p, m) => (m.price / p.entry - 1) * p.size * p.side
export function closing(s, symbol, percent, direct = false, time = nowOf(s)) {
  const m = getMarket(s, symbol),
    p = m.position
  if (m.symbol !== symbol || !p || !Number.isFinite(percent) || percent <= 0 || percent > 100)
    throw Error('Choose an open position and a valid size')
  const size = round((p.size * percent) / 100),
    margin = round((p.margin * percent) / 100)
  if (size < 0.000001 || margin < 0.000001) throw Error('Increase the reduction amount')
  const spread = direct ? Math.max(SAMPLE.fallback, m.spread) : m.spread
  const impact = direct ? 0 : ((m.skew - (p.side * size) / 2) * SAMPLE.slippageAtCap) / m.netMax
  const price = m.price * (1 + impact - spread * p.side)
  const delta = (price / p.entry - 1) * size * p.side
  const fast = time - p.opened < 60000,
    stale = m.status === 'Frozen'
  const gross = Math.min(delta, stale ? 0 : fast ? 0.0025 * size : Infinity)
  const borrow = (size * borrowed(m, p.side) * Math.max(0, time - p.opened)) / 3600000
  const fee = round(size * m.feeRate + borrow)
  const used =
    ((time - s.changedAt < 3600000 ? s.usedWindow : 0) || 0) +
    s.paid.filter((x) => x.at > time - 3600000).reduce((t, x) => x.amount + t, 0)
  const allowed = Math.max(0, 0.02 * s.pool - used)
  const net = round(Math.max(-margin, gross - fee))
  const deferred = round(Math.max(0, net - allowed))
  const credit = round(Math.max(0, margin + net - deferred))
  return {
    symbol,
    percent,
    direct,
    size,
    margin,
    spread,
    impact,
    price,
    fee,
    net,
    credit,
    fast,
    stale,
    deferred,
    gross,
    borrow,
    blocked: Math.floor(time / 1000) <= Math.floor(p.opened / 1000),
  }
}
export function closePosition(s, q) {
  const x = closing(s, q.symbol, q.percent, q.direct)
  if (s.outage && !x.direct) throw Error('Quotes unavailable. Use Exit at mark instead.')
  if (x.blocked) throw Error('Wait for the next second before closing.')
  const m = getMarket(s, x.symbol),
    p = m.position
  const remainder = { ...p, margin: round(p.margin - x.margin), size: round(p.size - x.size) }
  const paid = s.paid.filter((a) => a.at > nowOf(s) - 3600000)
  const claims = s.claims.slice()
  if (x.net > 0) paid.push({ amount: x.net - x.deferred, at: nowOf(s) })
  if (x.deferred > 0) claims.push({ amount: x.deferred, symbol: x.symbol, due: nowOf(s) + 3600000 })
  return {
    ...s,
    cash: round(s.cash + x.credit),
    paid,
    claims,
    positions: s.positions
      .map((a) => (a === p ? remainder : a))
      .filter((a) => a.size > 0 && a.margin > 0),
    history: record(s, {
      action: x.direct ? 'Exit at mark' : x.percent === 100 ? 'Close' : 'Trim',
      symbol: x.symbol,
      price: x.price,
      size: x.size,
      fee: x.fee,
      pnl: x.net,
      returned: x.credit,
      deferred: x.deferred,
    }),
  }
}
export function requestWell(s, kind, amount) {
  if (!Number.isFinite(amount) || amount < 0.01 || !['Deposit', 'Withdraw'].includes(kind))
    throw Error('Enter an amount of at least 0.01')
  const deposit = kind === 'Deposit'
  if (
    deposit &&
    s.pool + s.queue.filter((q) => q.kind === 'Deposit').reduce((t, q) => t + q.amount, 0) + amount >
      SAMPLE.baseline
  )
    throw Error('The 25,000 USDC deposit cap has been reached')
  if (amount > (deposit ? s.cash : s.units)) throw Error('Insufficient available balance')
  const item = {
    kind,
    amount,
    atNav: s.nav || 1,
    id: s.epoch + '-' + nowOf(s) + '-' + s.queue.length,
    at: nowOf(s),
  }
  return {
    ...s,
    queue: [...s.queue, item],
    cash: deposit ? round(s.cash - amount) : s.cash,
    units: deposit ? s.units : round(s.units - amount),
  }
}
export function cancelDeposit(s, id) {
  const item = s.queue.find((q) => q.id === id && q.kind === 'Deposit')
  if (!item) return s
  return { ...s, queue: s.queue.filter((q) => q !== item), cash: round(s.cash + item.amount) }
}
// Sample settlement. The demo operator chooses the next mark and cash available to withdrawals.
export function settle(s, nav = s.nav || 1, fill = 1) {
  const prior = s.nav || 1
  if (
    !Number.isFinite(nav) ||
    nav < 0.25 ||
    nav > 2 ||
    !Number.isFinite(fill) ||
    fill <= 0 ||
    fill > 1
  )
    throw Error('Choose a valid sample settlement')
  let result = { ...s, pool: round((s.pool / prior) * nav), nav, queue: [], epoch: s.epoch + 1 }
  for (const req of s.queue) {
    const { kind, amount } = req,
      deposit = kind === 'Deposit'
    const price = deposit ? Math.max(req.atNav || prior, nav) : Math.min(req.atNav || prior, nav)
    const qty = deposit
      ? round(amount / price)
      : Math.min(amount, Math.max(0.000001, round(amount * fill)))
    const cash = deposit ? amount : round(qty * price)
    if (!deposit && qty < amount) result.queue.push({ ...req, amount: round(amount - qty) })
    result.pool = round(result.pool + (deposit ? cash : -cash))
    if (deposit) result.units = round(result.units + qty)
    else result.cash = round(result.cash + cash)
    result.history = record(result, {
      symbol: 'WELL',
      size: cash,
      shares: qty,
      action: kind,
      price,
      fee: 0,
    })
  }
  return result
}
export function advance(s, minutes) {
  if (!Number.isFinite(minutes) || minutes < 0) throw Error('Invalid time increment')
  const next = { ...s, elapsed: s.elapsed + minutes * 60000 }
  if (nowOf(next) - next.changedAt >= 3600000) next.usedWindow = 0
  if (next.guardStart != null && nowOf(next) - next.guardStart >= 1200000) next.guardStart = null
  const due = s.claims.filter((x) => x.due <= nowOf(next))
  next.claims = s.claims.filter((x) => !due.includes(x))
  due.forEach((x) => {
    next.cash = round(next.cash + x.amount)
    next.history = record(next, { action: 'Claim paid', symbol: x.symbol, size: x.amount, fee: 0 })
  })
  return next
}

export function isDelayed(s) {
  return s.queue.some((x) => x.kind === 'Withdraw' && nowOf(s) - x.at > 72 * 3600000)
}
export const orderSide = (side) => (side === 1 ? 'Long' : 'Short')
export function totals(s) {
  const rows = board(s)
  const oi = rows.reduce((n, m) => n + m.oi, 0),
    net = rows.reduce((n, m) => n + Math.abs(m.skew), 0)
  const locked = s.positions.reduce((n, p) => n + p.margin, 0)
  const gain = s.positions.reduce(
    (n, p) => n + Math.max(-p.margin, pnl(p, getMarket(s, p.symbol))),
    0,
  )
  const waiting = s.queue.reduce(
    (n, q) => n + (q.kind === 'Deposit' ? q.amount : q.amount * Math.min(q.atNav || 1, s.nav || 1)),
    0,
  )
  const claims = s.claims.reduce((n, c) => n + c.amount, 0)
  const value = round(s.cash + locked + gain + s.units * (s.nav || 1) + waiting + claims)
  return { oi, net, locked, gain, value, claims, waiting }
}
export function queueOrder(s, draft) {
  const { type, symbol, threshold, side, margin, leverage } = draft
  if (!['Limit', 'Stop'].includes(type) || !Number.isFinite(threshold) || threshold <= 0)
    throw Error('Invalid trigger')
  const q = preview(s, symbol, side, margin, leverage)
  if (q.error) throw Error(q.error)
  if (s.orders.length >= 20) throw Error('Cancel an order before adding another')
  const item = {
    type,
    symbol,
    threshold,
    side,
    margin,
    leverage,
    at: nowOf(s),
    id: nowOf(s) + '-' + s.orders.length,
  }
  return { ...s, orders: [item, ...s.orders] }
}
export const cancelOrder = (s, id) => ({ ...s, orders: s.orders.filter((x) => x.id !== id) })
export function crossed(s, order) {
  const { price } = getMarket(s, order.symbol)
  return (price - order.threshold) * order.side * (order.type === 'Limit' ? -1 : 1) >= -1e-8
}
export function fillOrder(s, order) {
  const pending = s.orders.find((o) => o.id === order.id)
  if (!pending || !crossed(s, pending)) throw Error('Trigger has not been reached')
  const q = preview(s, pending.symbol, pending.side, pending.margin, pending.leverage)
  if (pending.type === 'Limit' && (q.entry - pending.threshold) * pending.side > 1e-8)
    throw Error('The fill would exceed the limit')
  return cancelOrder(openPosition(s, pending), pending.id)
}
