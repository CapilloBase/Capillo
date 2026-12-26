// Fictional tape for the product preview. All values are examples.
export const markets = [
  ['ABCD', 'Alder Components', 8, 4.82, 320, 40, 'Open', 856, 4.2, '#1654e8'],
  ['NRVA', 'Norva Energy', 16.42, -2.17, 204, -72, 'Open', 1420, 6.9, '#262a32'],
  ['QLNE', 'Quill Networks', 4.83, 6.16, 378, 126, 'Open', 232, 3.6, '#8046d6'],
  ['VYRD', 'Veyard Robotics', 11.26, 1.48, 155, -55, 'Extended', 671, 5.1, '#148677'],
  ['KTRX', 'Kestrel Therapeutics', 2.14, -5.73, 430, -330, 'Halted', 184, 2.9, '#e16c33'],
  ['FLNT', 'Flint Circuits', 21.73, 3.29, 296, 174, 'Open', 1220, 9.2, '#1768b5'],
  ['BRND', 'Bryn Diagnostics', 6.15, -1.21, 267, -81, 'Close-only', 2090, 7.2, '#515571'],
  ['TLLY', 'Tally Machines', 9.97, 2.36, 186, 92, 'Open', 407, 4.8, '#127381'],
  ['ORXN', 'Orixon Labs', 3.72, -3.95, 345, 117, 'Frozen', 219, 3.8, '#bc4862'],
  ['NMBL', 'Nimble Freight', 18.48, 2.78, 193, -17, 'Open', 1690, 11.4, '#373bb1'],
].map(([symbol, name, price, change, oi, skew, status, cap, adv, color], index) => ({
  symbol,
  name,
  price,
  change,
  oi,
  skew,
  status,
  cap,
  adv,
  color,
  index,
  micro: cap < 300,
  anchor: +(price * (index % 2 ? 1.001 : 0.999)).toFixed(3),
  age: status === 'Frozen' ? 224 : status === 'Halted' ? 93 : 4 + index * 3,
}))
export const marketBy = (sym) => markets.find((m) => m.symbol === sym) || markets[0]
export function num(n, d = 2) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}
export const signed = (n, d) => (n > 0 ? '+' : '') + num(n, d)
export function randomSeed(seed) {
  let x = seed + 17
  return () => {
    x = (1664525 * x + 1013904223) >>> 0
    return x / 4294967296
  }
}
export function series(m, count = 68, seed = 1, end = m.price) {
  let rnd = randomSeed(m.index * 826 + seed * 158),
    start = m.price / (1 + m.change / 100)
  let values = [0]
  for (let i = 1; i < count; i++) values.push(values[i - 1] + (rnd() - 0.495) * m.price * 0.013)
  return values.map((v, i) => start + v + ((end - start - values.at(-1)) * i) / (count - 1))
}
export const paths = [
  ['Markets', '/markets'],
  ['Trade', '/trade'],
  ['Portfolio', '/portfolio'],
  ['The Well', '/well'],
  ['Ledger', '/ledger'],
  ['Status', '/status'],
  ['Notches', '/notches'],
  ['Docs', '/docs'],
]
