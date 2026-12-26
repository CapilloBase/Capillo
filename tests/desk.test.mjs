import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  totals,
  preview,
  getMarket,
  openPosition,
  capacity,
  closing,
  closePosition,
  borrowed,
  requestWell,
  cancelDeposit,
  settle,
  advance,
  isDelayed,
  queueOrder,
  crossed,
  fillOrder,
  cancelOrder,
} from '../src/engine.mjs'
import { markets } from '../src/markets.mjs'
import { buildTape, updateTape } from '../src/tape.mjs'
import { zoomAround, viewport, rescale } from '../src/viewport.mjs'
const order = { symbol: 'ABCD', side: 1, leverage: 3, margin: 30 }
const open = () => openPosition(initial(), order)
const moved = (s, pct = 10) => ({ ...s, shifts: { ABCD: pct } })
test('example uses 30 margin, 90 notional and 8 bp', () => {
  const s = initial(),
    q = preview(s, 'ABCD', 1, 30, 3)
  assert.equal(q.error, '')
  assert.equal(q.max, 180)
  assert.equal(q.size, 90)
  assert.equal(q.fee, 0.072)
  assert.equal(q.total, 30.072)
  assert.equal(q.entry, 8.00408)
  const after = openPosition(s, q)
  assert.equal(after.cash, 969.928)
  assert.equal(getMarket(after, 'ABCD').oi, 410)
  assert.equal(getMarket(after, 'ABCD').skew, 130)
  assert.equal(getMarket(after, 'ABCD').left, 90)
  assert.equal(getMarket(s, 'ABCD').oi, 320)
  assert.throws(() => openPosition(after, q), /existing/)
})
test('skew impact rewards reducing imbalance, and crowded use has an hourly floor', () => {
  const s = initial()
  assert(preview(s, 'ABCD', -1, 10, 2).entry > 8)
  assert.equal(borrowed(getMarket(s, 'ABCD'), -1), 0)
  const after = open()
  for (const side of [1, -1]) assert.equal(borrowed(getMarket(after, 'ABCD'), side), 0.0001)
})
test('listing ceiling wins even when session is forced open', () => {
  const s = { ...initial(), scenario: 'Open' }
  assert.equal(getMarket(s, 'BRND').status, 'Close-only')
  assert.equal(capacity(s, getMarket(s, 'BRND'), 1), 0)
  assert.equal(preview(s, 'QLNE', 1, 10, 3).fee, 0.036)
  assert.match(preview(s, 'QLNE', 1, 10, 4).error, /leverage/)
})
test('session-specific leverage, caps and spreads', () => {
  for (const [scenario, small, micro, cap, spread] of [
    ['Open', 5, 3, 250, 0],
    ['Extended', 2.5, 1.5, 125, 0.005],
    ['Weekend', 2, 1.5, 62.5, 0.02],
    ['Halted', 0, 0, 0, 0.03],
    ['Frozen', 0, 0, 0, 0.02],
    ['Close-only', 0, 0, 0, 0.02],
  ]) {
    const s = { ...initial(), scenario },
      a = getMarket(s, 'TLLY')
    assert.equal(a.maxLev, small)
    assert.equal(getMarket(s, 'QLNE').maxLev, micro)
    assert.equal(capacity(s, a, 1), cap)
    assert.equal(a.spread, spread)
    assert.equal(closePosition(s, closing(s, 'NRVA', 100)).positions.length, 1)
  }
})
test('opening guard adds 50 bp and expires after 20 minutes', () => {
  const s = { ...initial(), guardStart: Date.now() }
  assert.equal(getMarket(s, 'ABCD').spread, 0.005)
  assert.equal(getMarket(advance(s, 20), 'ABCD').spread, 0)
})
test('invalid, over-cap and underfunded requests cannot open', () => {
  for (const bad of [
    { margin: -10 },
    { margin: 0 },
    { margin: 1e20 },
    { leverage: 6 },
    { side: 0 },
    { symbol: 'BAD' },
    { margin: NaN },
    { leverage: Infinity },
  ])
    assert.throws(() => openPosition(initial(), { ...order, ...bad }))
  assert.throws(() => openPosition({ ...initial(), cash: 30 }, order), /Insufficient/)
  assert.throws(() => openPosition({ ...initial(), outage: true }, order), /unavailable/)
})
test('same-second and first-minute gain protections', () => {
  const s = moved(open()),
    p = s.positions[0]
  assert(closing(s, 'ABCD', 100, false, p.opened).blocked)
  const q = closing(s, 'ABCD', 100, false, p.opened + 59000)
  assert.equal(q.gross, 0.225)
  assert(closing(s, 'ABCD', 100, false, p.opened + 60000).gross > 8)
})
test('partial close conserves units, proportional margin and OI', () => {
  const s = advance(open(), 2),
    q = closing(s, 'ABCD', 25)
  const after = closePosition(s, q)
  assert.equal(after.positions[0].size, 67.5)
  assert.equal(after.positions[0].margin, 22.5)
  assert.equal(getMarket(after, 'ABCD').oi, 387.5)
  assert.equal(after.history[0].action, 'Trim')
  for (const n of [0, -1, 101, NaN]) assert.throws(() => closing(s, 'ABCD', n))
})
test('stale direct exit settles losses, disallows profit and does not depend on quotes', () => {
  const s = { ...advance(open(), 2), outage: true, scenario: 'Frozen' }
  assert.equal(closing(moved(s), 'ABCD', 100, true).gross, 0)
  assert(closing(moved(s, -10), 'ABCD', 100, true).gross < 0)
  assert.throws(() => closePosition(s, closing(s, 'ABCD', 100)), /Quotes/)
  assert.equal(closePosition(s, closing(s, 'ABCD', 100, true)).positions.length, 2)
})
test('hourly excess becomes a single claim while margin returns immediately', () => {
  const s = { ...advance(moved(open()), 2), usedWindow: 500 }
  const q = closing(s, 'ABCD', 100)
  assert.equal(q.credit, 30)
  assert(q.deferred > 8)
  const after = closePosition(s, q)
  assert.equal(after.claims.length, 1)
  assert.equal(advance(after, 59).claims.length, 1)
  const paid = advance(after, 60)
  assert.equal(paid.claims.length, 0)
  assert.equal(paid.usedWindow, 0)
  assert.equal(paid.cash, advance(paid, 60).cash)
  assert.equal(totals(after).value, totals(paid).value)
})
test('deposit cap and cancellation conserve available USDC', () => {
  const s = initial()
  assert.throws(() => requestWell(s, 'Deposit', 1), /cap/)
  assert.throws(() => requestWell(s, 'Withdraw', 601), /Insufficient/)
  const free = settle(requestWell(s, 'Withdraw', 100))
  const req = requestWell(free, 'Deposit', 100)
  assert.throws(() => requestWell(req, 'Deposit', 0.01), /cap/)
  const id = req.queue[0].id
  assert.equal(cancelDeposit(cancelDeposit(req, id), id).cash, free.cash)
  assert.equal(settle(req).pool, 25000)
  assert.equal(settle(req).units, 600)
})
test('both pool directions use the worse of two values and partial fills remain queued', () => {
  const s = requestWell(initial(), 'Withdraw', 100)
  const a = settle(s, 0.95, 0.5),
    b = settle(s, 1.05)
  assert.equal(a.history[0].size, 47.5)
  assert.equal(a.queue[0].amount, 50)
  assert.equal(b.history[0].size, 100)
  const finish = settle(a, 1.2)
  assert.equal(finish.history[0].size, 50)
  assert.equal(finish.queue.length, 0)
  const d = requestWell({ ...initial(), pool: 20000 }, 'Deposit', 100)
  assert.equal(settle(d, 1.25).units, 680)
  assert.equal(settle(d, 0.75).units, 700)
  assert.throws(() => settle(d, 0.1))
})
test('aged withdrawal halts new positions and shrinks caps until fully settled', () => {
  const s = advance(requestWell(initial(), 'Withdraw', 50), 73 * 60)
  assert(isDelayed(s))
  assert.equal(getMarket(s, 'ABCD').ceiling, 250)
  assert.throws(() => openPosition(s, order), /72h/)
  assert(isDelayed(settle(s, 1, 0.25)))
  assert(!isDelayed(settle(s)))
})
test('an order requires crossing, price protection and explicit execution once', () => {
  const s = queueOrder(initial(), { ...order, type: 'Limit', threshold: 7.8 }),
    o = s.orders[0]
  assert(!crossed(s, o))
  assert.throws(() => fillOrder(s, o), /not been reached/)
  assert.throws(() => fillOrder(moved(s, -2.5), o), /exceed/)
  const filled = fillOrder(moved(s, -5), o)
  assert.equal(filled.orders.length, 0)
  assert.equal(filled.positions[0].symbol, 'ABCD')
  assert.throws(() => fillOrder(filled, o))
  const other = queueOrder(initial(), { ...order, type: 'Stop', side: -1, threshold: 7.7 })
  assert(crossed(moved(other, -5), other.orders[0]))
  assert.equal(cancelOrder(other, other.orders[0].id).orders.length, 0)
})
test('sample tape aggregates correctly and updates only its final bar', () => {
  for (const { symbol, price } of markets) {
    const raw = buildTape(symbol, '1m'),
      five = buildTape(symbol, '5m')
    assert.equal(five.at(-1).close, price)
    assert.equal(five.at(-1).high, Math.max(...raw.slice(-5).map((x) => x.high)))
    assert.equal(five.at(-1).low, Math.min(...raw.slice(-5).map((x) => x.low)))
    assert.equal(
      five.at(-1).volume,
      raw.slice(-5).reduce((n, b) => n + b.volume, 0),
    )
    const tick = updateTape(raw, price * 1.1, 1)
    assert.equal(tick.at(-1).close, price * 1.1)
    assert.equal(raw.at(-1).close, price)
    assert.equal(tick.at(-2), raw.at(-2))
  }
})
test('chart interaction keeps scale, view and pan within bounds', () => {
  const r = viewport(1000, 90, 0)
  assert.equal(r.end, 1000)
  const z = zoomAround({ count: 90, offset: 0, length: 200 }, 54, 0.5)
  assert.equal(z.count, 54)
  assert.equal(z.offset, 18)
  assert.equal(viewport(240, 20, 10000).offset, 220)
  assert(rescale({ span: 2, center: 8 }, 2, 0.5, 8).span === 4)
})
